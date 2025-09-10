import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  FormSubmission,
  SubmissionStatus,
} from '../entities/form-submission.entity';
import {
  FormSubmissionDto,
  FormSubmissionResponseDto,
} from '../dto/form-submission.dto';
import { FormDefinitionDto } from '../dto/form-definition.dto';
import { FormsService } from './forms.service';
import { FormValidationService } from './form-validation.service';

export interface ExtractedUser {
  firstName?: string;
  lastName?: string;
  fullName: string;
  email?: string;
  phone?: string;
}

export interface ExtractedAttendee {
  email: string;
  name: string;
  type: 'required' | 'optional' | 'resource';
}

export interface ExtractedAppointmentData {
  user: ExtractedUser;
  email?: string;
  location?: string;
  attendees: ExtractedAttendee[];
  organizerEmail?: string;
  appointmentDate?: string;
  appointmentTime?: string;
  duration?: number;
  serviceType?: string;
  additionalData: Record<string, any>;
}

@Injectable()
export class FormSubmissionService {
  private static readonly EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  private static readonly DEFAULT_USER_NAME = 'User';

  constructor(
    @InjectRepository(FormSubmission)
    private readonly submissionRepository: Repository<FormSubmission>,
    private readonly formsService: FormsService,
    private readonly validationService: FormValidationService,
  ) {}

  async submitForm(
    submissionDto: FormSubmissionDto,
    ip?: string,
    userAgent?: string,
  ): Promise<FormSubmissionResponseDto> {
    try {
      const form = await this.formsService.findByFormId(submissionDto.formId);

      const validationErrors = this.validationService.validateSubmission(
        form.definition,
        submissionDto.values,
      );

      if (validationErrors.length > 0) {
        return {
          success: false,
          errors: validationErrors,
          message: 'Validation failed',
        };
      }

      const submission = this.submissionRepository.create({
        formId: form.id,
        values: submissionDto.values,
        meta: {
          ...submissionDto.meta,
          submittedAt: new Date().toISOString(),
        },
        status: SubmissionStatus.PENDING,
        ip,
        userAgent,
      });

      const savedSubmission = await this.submissionRepository.save(submission);

      return {
        success: true,
        submissionId: savedSubmission.id,
        message: 'Form submitted successfully',
      };
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      throw new BadRequestException('Failed to process form submission');
    }
  }

  async findById(id: string): Promise<FormSubmission> {
    const submission = await this.submissionRepository.findOne({
      where: { id },
      relations: ['form', 'appointment'],
    });

    if (!submission) {
      throw new NotFoundException(`Submission with ID '${id}' not found`);
    }

    return submission;
  }

  async findByForm(formId: string): Promise<FormSubmission[]> {
    const form = await this.formsService.findById(formId);

    return await this.submissionRepository.find({
      where: { formId: form.id },
      order: { createdAt: 'DESC' },
      relations: ['form', 'appointment'],
    });
  }

  async markAsProcessed(id: string): Promise<FormSubmission> {
    const submission = await this.findById(id);
    submission.status = SubmissionStatus.PROCESSED;
    return await this.submissionRepository.save(submission);
  }

  async markAsFailed(id: string, error: string): Promise<FormSubmission> {
    const submission = await this.findById(id);
    submission.status = SubmissionStatus.FAILED;
    submission.processingError = error;
    return await this.submissionRepository.save(submission);
  }

  async updateStatus(
    id: string,
    status: SubmissionStatus,
    metadata?: Record<string, any>,
  ): Promise<FormSubmission> {
    const submission = await this.findById(id);
    submission.status = status;

    if (metadata) {
      submission.meta = {
        ...submission.meta,
        ...metadata,
      };
    }

    if (status === SubmissionStatus.PROCESSED && submission.meta) {
      submission.meta.processedAt = new Date().toISOString();
    }

    return await this.submissionRepository.save(submission);
  }

  extractAppointmentData(
    submission: FormSubmission,
    formDefinition?: FormDefinitionDto,
  ): ExtractedAppointmentData {
    const values = submission.values;
    const user = this.extractUser(values);

    return {
      user,
      email: this.extractEmail(values),
      location: this.extractLocation(values),
      attendees: this.extractAttendees(values, user),
      organizerEmail: this.extractOrganizerEmail(values),
      appointmentDate: this.extractAppointmentDate(values),
      appointmentTime: this.extractAppointmentTime(values),
      duration: this.extractDuration(values),
      serviceType: this.extractServiceType(values),
      additionalData: this.extractAdditionalData(values, formDefinition),
    };
  }

  extractUser(values: Record<string, any>): ExtractedUser {
    let firstName = '';
    let lastName = '';
    let fullName = '';
    let email = '';
    let phone = '';

    this.searchInData(values, (key, value) => {
      const lowerKey = key.toLowerCase();
      if (typeof value === 'string' && value.trim()) {
        if (
          lowerKey.includes('fullname') ||
          lowerKey.includes('full_name') ||
          lowerKey === 'name'
        ) {
          fullName = value.trim();
        } else if (
          lowerKey.includes('firstname') ||
          lowerKey.includes('first_name')
        ) {
          firstName = value.trim();
        } else if (
          lowerKey.includes('lastname') ||
          lowerKey.includes('last_name')
        ) {
          lastName = value.trim();
        } else if (lowerKey.includes('email') && this.isValidEmail(value)) {
          email = value.trim().toLowerCase();
        } else if (lowerKey.includes('phone')) {
          phone = value.trim();
        }
      }
    });

    const displayName =
      fullName ||
      (firstName || lastName
        ? `${firstName} ${lastName}`.trim()
        : FormSubmissionService.DEFAULT_USER_NAME);

    return {
      firstName: firstName || undefined,
      lastName: lastName || undefined,
      fullName: displayName,
      email: email || undefined,
      phone: phone || undefined,
    };
  }

  extractEmail(values: Record<string, any>): string | undefined {
    let email: string | undefined;

    this.searchInData(values, (key, value) => {
      const lowerKey = key.toLowerCase();
      if (
        lowerKey.includes('email') &&
        typeof value === 'string' &&
        this.isValidEmail(value)
      ) {
        email = value.trim().toLowerCase();
      }
    });

    return email;
  }

  extractLocation(values: Record<string, any>): string | undefined {
    let location: string | undefined;

    this.searchInData(values, (key, value) => {
      const lowerKey = key.toLowerCase();
      if (
        (lowerKey.includes('location') ||
          lowerKey.includes('address') ||
          lowerKey.includes('venue') ||
          lowerKey.includes('place') ||
          lowerKey === 'appointment_location') &&
        typeof value === 'string' &&
        value.trim()
      ) {
        location = value.trim();
      }
    });

    return location;
  }

  extractAppointmentDate(values: Record<string, any>): string | undefined {
    const dateKeys = [
      'appointment_date',
      'selected_date',
      'date',
      'booking_date',
    ];

    for (const key of dateKeys) {
      if (values[key] && typeof values[key] === 'string') {
        return values[key];
      }
    }

    for (const [key, value] of Object.entries(values)) {
      if (key.toLowerCase().includes('date') && typeof value === 'string') {
        return value;
      }
    }

    return undefined;
  }

  extractAppointmentTime(values: Record<string, any>): string | undefined {
    const timeKeys = [
      'appointment_time',
      'selected_time',
      'time',
      'selected_time_slot',
    ];

    for (const key of timeKeys) {
      if (values[key] && typeof values[key] === 'string') {
        return values[key];
      }
    }

    for (const [key, value] of Object.entries(values)) {
      if (key.toLowerCase().includes('time') && typeof value === 'string') {
        return value;
      }
    }

    return undefined;
  }

  extractDuration(values: Record<string, any>): number | undefined {
    const durationKeys = [
      'service_duration',
      'duration',
      'appointment_duration',
    ];

    for (const key of durationKeys) {
      if (values[key] !== undefined) {
        const duration = Number(values[key]);
        if (!isNaN(duration)) {
          return duration;
        }
      }
    }

    return undefined;
  }

  extractServiceType(values: Record<string, any>): string | undefined {
    const serviceKeys = ['service_type', 'service', 'appointment_type', 'type'];

    for (const key of serviceKeys) {
      if (values[key] && typeof values[key] === 'string') {
        return values[key];
      }
    }

    return undefined;
  }

  extractAttendees(
    values: Record<string, any>,
    user: ExtractedUser,
  ): ExtractedAttendee[] {
    const attendees: ExtractedAttendee[] = [];

    if (user.email) {
      attendees.push({
        email: user.email,
        name: user.fullName,
        type: 'required',
      });
    }

    this.searchInData(values, (key, value) => {
      const lowerKey = key.toLowerCase();
      if (
        lowerKey.includes('attendee') &&
        lowerKey.includes('email') &&
        typeof value === 'string' &&
        this.isValidEmail(value) &&
        value !== user.email
      ) {
        attendees.push({
          email: value.trim(),
          name: value.trim(),
          type: 'optional',
        });
      }
    });

    return attendees;
  }

  extractOrganizerEmail(values: Record<string, any>): string | undefined {
    let organizerEmail: string | undefined;

    this.searchInData(values, (key, value) => {
      const lowerKey = key.toLowerCase();
      if (
        (lowerKey.includes('organizer') || lowerKey.includes('contact')) &&
        lowerKey.includes('email') &&
        typeof value === 'string' &&
        this.isValidEmail(value)
      ) {
        organizerEmail = value.trim();
      }
    });

    return organizerEmail || this.extractEmail(values);
  }

  extractAdditionalData(
    values: Record<string, any>,
    _formDefinition?: FormDefinitionDto,
  ): Record<string, any> {
    const standardFields = new Set([
      'full_name',
      'first_name',
      'last_name',
      'email',
      'phone',
      'appointment_date',
      'appointment_time',
      'service_duration',
      'service_type',
      'location',
      'appointment_location',
    ]);

    const additionalData: Record<string, any> = {};

    for (const [key, value] of Object.entries(values)) {
      if (!standardFields.has(key.toLowerCase())) {
        additionalData[key] = value;
      }
    }

    return additionalData;
  }

  generateAppointmentTitle(
    submission: FormSubmission,
    calendarName: string,
  ): string {
    const user = this.extractUser(submission.values);
    const serviceType = this.extractServiceType(submission.values);

    if (serviceType) {
      return `${calendarName} - ${serviceType} - ${user.fullName}`;
    }

    return `${calendarName} - ${user.fullName}`;
  }

  generateAppointmentDescription(
    submission: FormSubmission,
    formDefinition?: FormDefinitionDto,
  ): string {
    const extractedData = this.extractAppointmentData(
      submission,
      formDefinition,
    );

    if (!submission.values || Object.keys(submission.values).length === 0) {
      return 'No additional details provided.';
    }

    let description = 'Appointment Details:\n\n';

    description += `Client: ${extractedData.user.fullName}\n`;
    if (extractedData.user.email) {
      description += `Email: ${extractedData.user.email}\n`;
    }
    if (extractedData.user.phone) {
      description += `Phone: ${extractedData.user.phone}\n`;
    }

    if (extractedData.serviceType) {
      description += `Service: ${extractedData.serviceType}\n`;
    }
    if (extractedData.duration) {
      description += `Duration: ${extractedData.duration} minutes\n`;
    }
    if (extractedData.location) {
      description += `Location: ${extractedData.location}\n`;
    }

    if (Object.keys(extractedData.additionalData).length > 0) {
      description += '\nAdditional Information:\n';
      this.buildDescription(
        extractedData.additionalData,
        '',
        (text) => (description += text),
      );
    }

    return description;
  }

  private searchInData(
    data: any,
    callback: (key: string, value: any, parentName?: string) => void,
    currentName?: string,
  ): void {
    if (typeof data === 'object' && data !== null && !Array.isArray(data)) {
      for (const [key, value] of Object.entries(data)) {
        if (key.toLowerCase().includes('name') && typeof value === 'string') {
          currentName = value;
        }
        callback(key, value, currentName);
        if (typeof value === 'object') {
          this.searchInData(value, callback, currentName);
        }
      }
    }
  }

  private buildDescription(
    data: any,
    prefix: string,
    append: (text: string) => void,
  ): void {
    if (typeof data === 'object' && data !== null) {
      for (const [key, value] of Object.entries(data)) {
        if (value === null || value === undefined || value === '') continue;

        const label = key
          .replace(/([A-Z])/g, ' $1')
          .replace(/^./, (str) => str.toUpperCase())
          .trim();

        if (typeof value === 'object') {
          if (Array.isArray(value)) {
            const items = value
              .filter(
                (item) => item !== null && item !== undefined && item !== '',
              )
              .map((item) =>
                typeof item === 'object' ? JSON.stringify(item) : String(item),
              );
            if (items.length > 0) {
              append(`${prefix}${label}: ${items.join(', ')}\n`);
            }
          } else {
            append(`${prefix}${label}:\n`);
            this.buildDescription(value, prefix + '  ', append);
          }
        } else {
          append(`${prefix}${label}: ${value as string | number | boolean}\n`);
        }
      }
    }
  }

  private isValidEmail(email: string): boolean {
    return (
      email.trim().length > 0 &&
      FormSubmissionService.EMAIL_REGEX.test(email.trim().toLowerCase())
    );
  }

  async getSubmissionStats(formId: string): Promise<{
    total: number;
    pending: number;
    processed: number;
    failed: number;
  }> {
    const form = await this.formsService.findById(formId);

    const [total, pending, processed, failed] = await Promise.all([
      this.submissionRepository.count({ where: { formId: form.id } }),
      this.submissionRepository.count({
        where: { formId: form.id, status: SubmissionStatus.PENDING },
      }),
      this.submissionRepository.count({
        where: { formId: form.id, status: SubmissionStatus.PROCESSED },
      }),
      this.submissionRepository.count({
        where: { formId: form.id, status: SubmissionStatus.FAILED },
      }),
    ]);

    return { total, pending, processed, failed };
  }
}
