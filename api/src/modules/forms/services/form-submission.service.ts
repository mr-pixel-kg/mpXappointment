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

@Injectable()
export class FormSubmissionService {
  constructor(
    @InjectRepository(FormSubmission)
    private readonly submissionRepository: Repository<FormSubmission>,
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
      formId: form.id,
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
      formId: form.id,
      status: savedSubmission.status,
      message: form.settings?.successMessage || 'Form submitted successfully!',
    };
  }

  async findSubmissionsByForm(formId: string): Promise<FormSubmission[]> {
    return this.submissionRepository.find({
      where: { formId },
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
    draft: number;
    submitted: number;
    processing: number;
    completed: number;
  }> {
    const submissions = await this.submissionRepository.find({
      where: { formId },
      select: ['status'],
    });

    const stats = {
      total: submissions.length,
      draft: 0,
      submitted: 0,
      processing: 0,
      completed: 0,
    };

    submissions.forEach((submission) => {
      switch (submission.status) {
        case SubmissionStatus.DRAFT:
          stats.draft++;
          break;
        case SubmissionStatus.SUBMITTED:
          stats.submitted++;
          break;
        case SubmissionStatus.PROCESSING:
          stats.processing++;
          break;
        case SubmissionStatus.COMPLETED:
          stats.completed++;
          break;
      }
    });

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

  async deleteSubmission(id: string): Promise<void> {
    const submission = await this.findById(id);
    await this.submissionRepository.remove(submission);
  }

  async saveDraft(
    formId: string,
    submissionDto: FormSubmissionDto,
    ip?: string,
    userAgent?: string,
  ): Promise<FormSubmissionResponseDto> {
    const form = await this.formsService.findById(formId);

    const submission = this.submissionRepository.create({
      formId: form.id,
      data: submissionDto.data,
      metadata: {
        ip,
        userAgent,
        ...submissionDto.metadata,
      },
      status: SubmissionStatus.DRAFT,
    });

    const savedSubmission = await this.submissionRepository.save(submission);

    return {
      id: savedSubmission.id,
      formId: form.id,
      status: savedSubmission.status,
      message: 'Draft saved successfully',
    };
  }

  async updateDraft(
    submissionId: string,
    submissionDto: FormSubmissionDto,
  ): Promise<FormSubmissionResponseDto> {
    const submission = await this.findById(submissionId);

    if (submission.status !== SubmissionStatus.DRAFT) {
      throw new BadRequestException('Can only update draft submissions');
    }

    submission.data = submissionDto.data;
    submission.metadata = {
      ...submission.metadata,
      ...submissionDto.metadata,
    };

    const savedSubmission = await this.submissionRepository.save(submission);

    return {
      id: savedSubmission.id,
      formId: submission.form.id,
      status: savedSubmission.status,
      message: 'Draft updated successfully',
    };
  }

  async submitDraft(submissionId: string): Promise<FormSubmissionResponseDto> {
    const submission = await this.findById(submissionId);

    if (submission.status !== SubmissionStatus.DRAFT) {
      throw new BadRequestException('Can only submit draft submissions');
    }

    const form = await this.formsService.findById(submission.formId);

    const validationResult = this.validationService.validateSubmission(
      form,
      submission.data,
    );

    if (!validationResult.isValid) {
      throw new BadRequestException({
        message: 'Validation failed',
        errors: validationResult.errors,
      });
    }

    submission.status = SubmissionStatus.SUBMITTED;
    submission.submittedAt = new Date();

    const savedSubmission = await this.submissionRepository.save(submission);

    return {
      id: savedSubmission.id,
      formId: form.id,
      status: savedSubmission.status,
      message: form.settings?.successMessage || 'Form submitted successfully!',
    };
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
}
