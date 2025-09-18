import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FormSubmission } from '../entities/form-submission.entity';
import {
  FormSubmissionDto,
  FormSubmissionResponseDto,
} from '../dto/form-submission.dto';
import { SubmissionStatus } from '../enums/submission-status.enum';
import { FormsService } from './forms.service';
import { FormValidationService } from './form-validation.service';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';

@Injectable()
export class FormSubmissionService {
  constructor(
    @InjectRepository(FormSubmission)
    private readonly submissionRepository: Repository<FormSubmission>,
    @InjectRepository(Calendar)
    private readonly calendarRepository: Repository<Calendar>,
    private readonly formsService: FormsService,
    private readonly validationService: FormValidationService,
  ) {}

  async submitForm(
    formId: string,
    submissionDto: FormSubmissionDto,
    ip?: string,
    userAgent?: string,
  ): Promise<FormSubmissionResponseDto> {
    const form = await this.formsService.findById(formId);

    if (!form.isPublished || !form.isActive) {
      throw new BadRequestException('Form is not available for submissions');
    }

    const validationResult = this.validationService.validateSubmission(
      form,
      submissionDto.data,
    );

    if (!validationResult.isValid) {
      throw new BadRequestException({
        message: 'Validation failed',
        errors: validationResult.errors,
      });
    }

    const submission = this.submissionRepository.create({
      form: form,
      data: submissionDto.data,
      metadata: {
        ip,
        userAgent,
        ...submissionDto.metadata,
      },
      status: SubmissionStatus.SUBMITTED,
      submittedAt: new Date(),
    });

    const savedSubmission = await this.submissionRepository.save(submission);

    return {
      id: savedSubmission.id,
      formId: savedSubmission.form.id,
      status: savedSubmission.status,
      message: form.settings?.successMessage || 'Form submitted successfully!',
    };
  }

  async findSubmissionsByForm(formId: string): Promise<FormSubmission[]> {
    return this.submissionRepository.find({
      where: { form: { id: formId } },
      order: { submittedAt: 'DESC' },
      relations: ['form'],
    });
  }

  async findById(id: string): Promise<FormSubmission> {
    const submission = await this.submissionRepository.findOne({
      where: { id },
      relations: ['form'],
    });

    if (!submission) {
      throw new NotFoundException(`Submission with ID '${id}' not found`);
    }

    return submission;
  }

  async getSubmissionStats(formId: string): Promise<{
    total: number;
    submitted: number;
    completed: number;
    failed: number;
    calendarAssignments: number;
  }> {
    const submissions = await this.submissionRepository.find({
      where: { form: { id: formId } },
      select: ['status'],
    });

    const stats = {
      total: submissions.length,
      submitted: 0,
      completed: 0,
      failed: 0,
      calendarAssignments: 0,
    };

    submissions.forEach((submission) => {
      stats.submitted++;

      switch (submission.status) {
        case SubmissionStatus.COMPLETED:
          stats.completed++;
          break;
        case SubmissionStatus.FAILED:
          stats.failed++;
          break;
      }
    });

    const calendarCount = await this.getCalendarAssignmentCount(formId);
    stats.calendarAssignments = calendarCount;

    return stats;
  }

  async updateSubmissionStatus(
    id: string,
    status: SubmissionStatus,
  ): Promise<FormSubmission> {
    const submission = await this.findById(id);
    submission.status = status;
    return this.submissionRepository.save(submission);
  }

  async updateStatus(
    id: string,
    status: SubmissionStatus,
  ): Promise<FormSubmission> {
    return this.updateSubmissionStatus(id, status);
  }

  extractAppointmentData(submission: FormSubmission): any {
    const data = submission.data as any[];
    const extractedData: any = {};

    data.forEach((stepData) => {
      if (typeof stepData === 'object' && stepData !== null) {
        if (stepData.date) extractedData.date = stepData.date;
        if (stepData.time) extractedData.time = stepData.time;
        if (stepData.firstName) extractedData.firstName = stepData.firstName;
        if (stepData.lastName) extractedData.lastName = stepData.lastName;
        if (stepData.email) extractedData.email = stepData.email;
        if (stepData.phone) extractedData.phone = stepData.phone;
        if (stepData.appointmentType)
          extractedData.appointmentType = stepData.appointmentType;
        if (stepData.department) extractedData.department = stepData.department;
        if (stepData.notes) extractedData.notes = stepData.notes;
        if (stepData.message) extractedData.message = stepData.message;
      }
    });

    return extractedData;
  }

  generateAppointmentTitle(
    submission: FormSubmission,
    _calendarName?: string,
  ): string {
    const extractedData = this.extractAppointmentData(submission);

    let title = 'Appointment';

    if (extractedData.appointmentType) {
      title = extractedData.appointmentType;
    }

    if (extractedData.firstName || extractedData.lastName) {
      const name =
        `${extractedData.firstName || ''} ${extractedData.lastName || ''}`.trim();
      if (name) {
        title += ` - ${name}`;
      }
    }

    if (extractedData.department) {
      title += ` (${extractedData.department})`;
    }

    return title;
  }

  generateAppointmentDescription(submission: FormSubmission): string {
    const extractedData = this.extractAppointmentData(submission);
    const descriptionParts: string[] = [];

    if (extractedData.email) {
      descriptionParts.push(`Email: ${extractedData.email}`);
    }

    if (extractedData.phone) {
      descriptionParts.push(`Phone: ${extractedData.phone}`);
    }

    if (extractedData.notes || extractedData.message) {
      const notes = extractedData.notes || extractedData.message;
      descriptionParts.push(`Notes: ${notes}`);
    }

    const otherFields: string[] = [];
    Object.keys(extractedData).forEach((key) => {
      if (
        ![
          'date',
          'time',
          'firstName',
          'lastName',
          'email',
          'phone',
          'appointmentType',
          'department',
          'notes',
          'message',
        ].includes(key)
      ) {
        const value = extractedData[key];
        if (value && typeof value === 'string') {
          otherFields.push(`${key}: ${value}`);
        }
      }
    });

    if (otherFields.length > 0) {
      descriptionParts.push(...otherFields);
    }

    return descriptionParts.join('\n');
  }

  private async getCalendarAssignmentCount(formId: string): Promise<number> {
    const count = await this.calendarRepository.count({
      where: { form: { id: formId } },
    });
    return count;
  }
}
