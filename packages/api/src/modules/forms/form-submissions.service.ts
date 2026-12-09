import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { paginate } from 'nestjs-typeorm-paginate';
import { Repository } from 'typeorm';

import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { CalendarForm } from '../calendars/entities/calendar-form.entity';
import { SlugRedirectsService } from '../redirects/slug-redirects.service';
import { FIELD_NAME_TO_KEY, ReservedFields } from './constants/reserved-fields.constants';
import {
  ExtractedFields,
  FormSubmission,
  SubmissionMetadata,
} from './entities/form-submission.entity';
import { SubmissionStatus } from './enums/submission-status.enum';
import { SchemaValidationService } from './schema-validation/schema-validation.service';
import type { FormSchema } from './schema-validation/form-schema.types';

export interface CreateSubmissionDto {
  data: Record<string, unknown>;
  metadata?: SubmissionMetadata;
}

export interface SubmissionQueryDto {
  page?: number;
  limit?: number;
  status?: SubmissionStatus;
}

@Injectable()
export class FormSubmissionsService {
  private readonly logger = new Logger(FormSubmissionsService.name);

  constructor(
    @InjectRepository(FormSubmission)
    private readonly submissionRepository: Repository<FormSubmission>,
    @InjectRepository(CalendarForm)
    private readonly calendarFormRepository: Repository<CalendarForm>,
    private readonly auditService: AuditService,
    private readonly schemaValidationService: SchemaValidationService,
    private readonly slugRedirectsService: SlugRedirectsService,
  ) {}

  extractReservedFields(data: Record<string, unknown>): ExtractedFields {
    const extracted: ExtractedFields = {};

    for (const [fieldName, key] of Object.entries(FIELD_NAME_TO_KEY)) {
      if (data[fieldName] !== undefined) {
        extracted[key] = data[fieldName];
      }
    }

    return extracted;
  }

  validateRequiredFields(extractedFields: ExtractedFields): void {
    const missingFields: string[] = [];

    if (!extractedFields.startTime) {
      missingFields.push(ReservedFields.START_TIME);
    }
    if (!extractedFields.endTime) {
      missingFields.push(ReservedFields.END_TIME);
    }

    if (missingFields.length > 0) {
      throw new BadRequestException(
        `Missing required fields for appointment: ${missingFields.join(', ')}`,
      );
    }

    const startDate = new Date(extractedFields.startTime!);
    const endDate = new Date(extractedFields.endTime!);

    if (isNaN(startDate.getTime())) {
      throw new BadRequestException(
        `Invalid start time format: ${extractedFields.startTime}. Use ISO8601 format.`,
      );
    }
    if (isNaN(endDate.getTime())) {
      throw new BadRequestException(
        `Invalid end time format: ${extractedFields.endTime}. Use ISO8601 format.`,
      );
    }
    if (startDate >= endDate) {
      throw new BadRequestException('Start time must be before end time');
    }
  }

  async create(calendarFormId: string, dto: CreateSubmissionDto): Promise<FormSubmission> {
    const calendarForm = await this.calendarFormRepository.findOne({
      where: { id: calendarFormId },
      relations: ['calendar', 'calendar.organization', 'form'],
    });

    if (!calendarForm) {
      throw new NotFoundException('Calendar form not found');
    }

    if (!calendarForm.isActive) {
      throw new BadRequestException('This form is not currently accepting submissions');
    }

    const formSchema = calendarForm.form?.schema as FormSchema | null;
    if (formSchema) {
      const validationResult = this.schemaValidationService.validateSubmission(
        formSchema,
        dto.data,
      );

      if (!validationResult.isValid) {
        const errorMessages = validationResult.errors.map((e) => `${e.fieldId}: ${e.message}`);
        throw new BadRequestException({
          message: 'Validation failed',
          errors: validationResult.errors,
          details: errorMessages,
        });
      }
    }

    const extractedFields = this.extractReservedFields(dto.data);
    this.validateRequiredFields(extractedFields);

    const submission = this.submissionRepository.create({
      calendarForm: { id: calendarFormId },
      data: dto.data,
      extractedFields,
      metadata: dto.metadata || null,
      status: SubmissionStatus.SUBMITTED,
      submittedAt: new Date(),
    });

    const saved = await this.submissionRepository.save(submission);

    this.logger.debug(`Form submission created: ${saved.id} for calendar form ${calendarFormId}`);

    this.auditService.log({
      actorType: ActorType.SYSTEM,
      eventType: EventTypes.FORM_SUBMISSION.CREATED,
      resourceType: 'form_submission',
      resourceId: saved.id,
      resourceName: `Submission for ${calendarForm.form.name}`,
      status: AuditStatus.SUCCESS,
      metadata: {
        calendarFormId,
        calendarId: calendarForm.calendar.id,
        formId: calendarForm.form.id,
        extractedFields,
      },
    });

    return saved;
  }

  async findById(submissionId: string): Promise<FormSubmission> {
    const submission = await this.submissionRepository.findOne({
      where: { id: submissionId },
      relations: ['calendarForm', 'calendarForm.calendar', 'calendarForm.form'],
    });

    if (!submission) {
      throw new NotFoundException('Submission not found');
    }

    return submission;
  }

  async findByCalendarFormPaginated(calendarFormId: string, query: SubmissionQueryDto) {
    const { page = 1, limit = 20, status } = query;

    const queryBuilder = this.submissionRepository
      .createQueryBuilder('submission')
      .where('submission.calendarFormId = :calendarFormId', { calendarFormId });

    if (status) {
      queryBuilder.andWhere('submission.status = :status', { status });
    }

    queryBuilder.orderBy('submission.submittedAt', 'DESC');

    const result = await paginate<FormSubmission>(queryBuilder, { page, limit });

    return {
      items: result.items,
      meta: {
        itemCount: result.meta.itemCount,
        totalItems: result.meta.totalItems,
        itemsPerPage: result.meta.itemsPerPage,
        totalPages: result.meta.totalPages,
        currentPage: result.meta.currentPage,
      },
    };
  }

  async updateStatus(
    submissionId: string,
    status: SubmissionStatus,
    userId?: string,
  ): Promise<FormSubmission> {
    const submission = await this.findById(submissionId);
    const oldStatus = submission.status;

    submission.status = status;
    const updated = await this.submissionRepository.save(submission);

    this.auditService.log({
      actorId: userId,
      actorType: userId ? ActorType.USER : ActorType.SYSTEM,
      eventType: EventTypes.FORM_SUBMISSION.STATUS_UPDATED,
      resourceType: 'form_submission',
      resourceId: submissionId,
      status: AuditStatus.SUCCESS,
      changes: {
        status: { old: oldStatus, new: status },
      },
    });

    return updated;
  }

  async delete(submissionId: string, userId: string): Promise<void> {
    const submission = await this.findById(submissionId);

    await this.submissionRepository.delete(submissionId);

    this.logger.debug(`Form submission deleted: ${submissionId}`);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.FORM_SUBMISSION.DELETED,
      resourceType: 'form_submission',
      resourceId: submissionId,
      status: AuditStatus.SUCCESS,
      metadata: {
        calendarFormId: submission.calendarForm?.id,
      },
    });
  }

  async getCalendarFormForPublicAccess(calendarFormId: string): Promise<CalendarForm> {
    const calendarForm = await this.calendarFormRepository.findOne({
      where: { id: calendarFormId },
      relations: ['calendar', 'calendar.organization', 'form'],
    });

    if (!calendarForm) {
      throw new NotFoundException('Booking form not found');
    }

    if (!calendarForm.isActive) {
      throw new BadRequestException('This booking form is not currently available');
    }

    if (!calendarForm.calendar.isActive) {
      throw new BadRequestException('This calendar is not currently accepting bookings');
    }

    return calendarForm;
  }

  async getCalendarFormBySlug(
    orgSlug: string,
    calendarSlug: string,
    calendarFormSlug: string,
  ): Promise<CalendarForm> {
    const relations = ['calendar', 'calendar.organization', 'form'];

    let calendarForm = await this.calendarFormRepository.findOne({
      where: {
        slug: calendarFormSlug,
        calendar: {
          slug: calendarSlug,
          organization: {
            slug: orgSlug,
          },
        },
      },
      relations,
    });

    if (!calendarForm) {
      const redirectedId = await this.slugRedirectsService.resolveCalendarFormId(
        orgSlug,
        calendarSlug,
        calendarFormSlug,
      );
      if (redirectedId) {
        calendarForm = await this.calendarFormRepository.findOne({
          where: { id: redirectedId },
          relations,
        });
      }
    }

    if (!calendarForm) {
      throw new NotFoundException('Booking form not found');
    }

    if (!calendarForm.isActive) {
      throw new BadRequestException('This booking form is not currently available');
    }

    if (!calendarForm.calendar.isActive) {
      throw new BadRequestException('This calendar is not currently accepting bookings');
    }

    return calendarForm;
  }
}
