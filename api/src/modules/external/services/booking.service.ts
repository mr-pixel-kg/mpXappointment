import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { FormsService } from '@/modules/forms/services/forms.service';
import { FormSubmissionService } from '@/modules/forms/services/form-submission.service';
import { AppointmentsService } from '@/modules/appointments/appointments.service';
import { ExternalService } from '../external.service';
import { FormSubmissionDto } from '@/modules/forms/dto/form-submission.dto';
import { SubmissionStatus } from '@/modules/forms/entities/form-submission.entity';
import { CreateAppointmentDto } from '@/modules/appointments/dto/create-appointment.dto';

export class BookingRequestDto {
  @ApiProperty({
    type: FormSubmissionDto,
    description:
      'Form submission data containing user details and booking information',
  })
  @ValidateNested({ message: 'Form submission data is invalid' })
  @Type(() => FormSubmissionDto)
  formSubmission: FormSubmissionDto;

  @ApiProperty({
    description: 'Appointment start time in ISO8601 format',
    example: new Date().toISOString(),
  })
  @IsString({ message: 'Appointment start time must be a string' })
  @IsNotEmpty({ message: 'Appointment start time is required' })
  appointmentStart: string;

  @ApiProperty({
    description: 'Appointment end time in ISO8601 format',
    example: new Date(new Date().getTime() + 30 * 60 * 1000).toISOString(),
  })
  @IsString({ message: 'Appointment end time must be a string' })
  @IsNotEmpty({ message: 'Appointment end time is required' })
  appointmentEnd: string;
}

export class BookingResponseDto {
  @ApiProperty()
  success: boolean;

  @ApiProperty({ required: false })
  appointmentId?: string;

  @ApiProperty({ required: false })
  formSubmissionId?: string;

  @ApiProperty({ required: false })
  confirmationRequired?: boolean;

  @ApiProperty({ type: [String], required: false })
  errors?: string[];
}

@Injectable()
export class BookingService {
  private readonly logger = new Logger(BookingService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly formsService: FormsService,
    private readonly formSubmissionService: FormSubmissionService,
    private readonly appointmentsService: AppointmentsService,
    private readonly externalService: ExternalService,
  ) {}

  async createBooking(
    calendarSlug: string,
    bookingRequest: BookingRequestDto,
    clientIp?: string,
    userAgent?: string,
  ): Promise<BookingResponseDto> {
    try {
      const calendar =
        await this.externalService.findCalendarBySlug(calendarSlug);
      if (!calendar) throw new NotFoundException('Calendar not found');
      if (!calendar.formId)
        throw new BadRequestException(
          'Calendar does not have a form configured',
        );

      const form = await this.formsService.findByFormId(calendar.formId);
      if (!form) throw new NotFoundException('Form not found');

      bookingRequest.formSubmission.formId = calendar.formId;

      const submissionResponse = await this.formSubmissionService.submitForm(
        bookingRequest.formSubmission,
        clientIp,
        userAgent,
      );

      if (!submissionResponse.success) {
        const errorMessages = submissionResponse.errors
          ? submissionResponse.errors.map((e) => `${e.fieldId}: ${e.message}`)
          : ['Form submission validation failed'];
        this.logger.warn('Form validation failed', { errors: errorMessages });
        return { success: false, errors: errorMessages };
      }

      const appointmentDto: CreateAppointmentDto = {
        start: bookingRequest.appointmentStart,
        end: bookingRequest.appointmentEnd,
        formSubmissionId: submissionResponse.submissionId,
      };

      const appointment = await this.appointmentsService.create(
        calendar.id,
        appointmentDto,
      );

      await this.formSubmissionService.updateStatus(
        submissionResponse.submissionId!,
        SubmissionStatus.PROCESSED,
        { appointmentId: appointment.id },
      );

      this.logger.log(
        `Booking created: appointment ${appointment.id} with form submission ${submissionResponse.submissionId}`,
      );

      return {
        success: true,
        appointmentId: appointment.id,
        formSubmissionId: submissionResponse.submissionId,
        confirmationRequired: calendar.confirmationRequired,
      };
    } catch (error) {
      this.logger.error(`Booking failed: ${error.message}`, error.stack);
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new BadRequestException(
        `Booking failed: ${error.message || 'Unknown error'}`,
      );
    }
  }

  async getAvailableSlots(
    calendarSlug: string,
    from: string,
    to: string,
    slotSize?: number,
  ): Promise<{ start: Date; end: Date }[]> {
    const calendar =
      await this.externalService.findCalendarBySlug(calendarSlug);
    if (!calendar) throw new NotFoundException('Calendar not found');
    return this.externalService.getAvailableSlots(
      calendar.id,
      from,
      to,
      slotSize || 30,
    );
  }
}
