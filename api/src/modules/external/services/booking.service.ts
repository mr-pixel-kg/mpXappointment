import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PinoLogger, InjectPinoLogger } from 'nestjs-pino';
import { DataSource } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { FormsService } from '@/modules/forms/services/forms.service';
import { FormSubmissionService } from '@/modules/forms/services/form-submission.service';
import { AppointmentsService } from '@/modules/appointments/appointments.service';
import { ExternalService } from '../external.service';
import { FormSubmissionDto } from '@/modules/forms/dto/form-submission.dto';
import { SubmissionStatus } from '@/modules/forms/enums/submission-status.enum';
import { CreateAppointmentDto } from '@/modules/appointments/dto/create-appointment.dto';

export class BookingRequestDto {
  @ApiProperty({
    type: FormSubmissionDto,
    description:
      'Form submission data containing user details and appointment timing information',
  })
  @ValidateNested({ message: 'Form submission data is invalid' })
  @Type(() => FormSubmissionDto)
  formSubmission: FormSubmissionDto;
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
  constructor(
    @InjectPinoLogger(BookingService.name)
    private readonly logger: PinoLogger,
    private readonly dataSource: DataSource,
    private readonly formsService: FormsService,
    private readonly formSubmissionService: FormSubmissionService,
    private readonly appointmentsService: AppointmentsService,
    private readonly externalService: ExternalService,
  ) {}

  private extractAppointmentTimes(formData: any[]): {
    start: string;
    end: string;
  } {
    for (const stepData of formData) {
      if (typeof stepData === 'object' && stepData !== null) {
        if (stepData.timeSlot?.start && stepData.timeSlot?.end) {
          return {
            start: stepData.timeSlot.start,
            end: stepData.timeSlot.end,
          };
        }

        if (stepData.date && stepData.duration) {
          const { year, month, day } = stepData.date;
          if (year && month && day) {
            for (const otherStepData of formData) {
              if (otherStepData?.timeSlot?.start) {
                return {
                  start: otherStepData.timeSlot.start,
                  end: otherStepData.timeSlot.end,
                };
              }
            }
          }
        }

        if (stepData.start && stepData.end) {
          return {
            start: stepData.start,
            end: stepData.end,
          };
        }
      }
    }

    throw new BadRequestException(
      'No appointment time information found in form data. Expected fields: timeSlot.start/end, date+duration, or start/end.',
    );
  }

  async createBooking(
    organizationSlug: string,
    calendarSlug: string,
    bookingRequest: BookingRequestDto,
    clientIp?: string,
    userAgent?: string,
  ): Promise<BookingResponseDto> {
    try {
      const calendar = await this.externalService.findCalendarBySlug(
        organizationSlug,
        calendarSlug,
      );
      if (!calendar) throw new NotFoundException('Calendar not found');
      if (!calendar.form?.id)
        throw new BadRequestException(
          'Calendar does not have a form configured',
        );

      const form = await this.formsService.findById(calendar.form?.id);
      if (!form) throw new NotFoundException('Form not found');

      const submissionResponse = await this.formSubmissionService.submitForm(
        calendar.form?.id,
        bookingRequest.formSubmission,
        clientIp,
        userAgent,
      );

      if (submissionResponse.status !== SubmissionStatus.SUBMITTED) {
        this.logger.warn('Form submission failed', {
          status: submissionResponse.status,
          message: submissionResponse.message,
        });
        return {
          success: false,
          errors: [`Form submission failed: ${submissionResponse.message}`],
        };
      }

      const appointmentTimes = this.extractAppointmentTimes(
        bookingRequest.formSubmission.data,
      );

      const appointmentDto: CreateAppointmentDto = {
        start: appointmentTimes.start,
        end: appointmentTimes.end,
        formSubmissionId: submissionResponse.id,
      };

      const appointment = await this.appointmentsService.create(
        calendar.id,
        appointmentDto,
      );

      await this.formSubmissionService.updateStatus(
        submissionResponse.id,
        SubmissionStatus.COMPLETED,
      );

      this.logger.info(
        `Booking created: appointment ${appointment.id} with form submission ${submissionResponse.id}`,
      );

      return {
        success: true,
        appointmentId: appointment.id,
        formSubmissionId: submissionResponse.id,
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
    organizationSlug: string,
    calendarSlug: string,
    from: string,
    to: string,
    slotSize?: number,
  ): Promise<{ start: Date; end: Date }[]> {
    const calendar = await this.externalService.findCalendarBySlug(
      organizationSlug,
      calendarSlug,
    );
    if (!calendar) throw new NotFoundException('Calendar not found');
    return this.externalService.getAvailableSlots(
      calendar.id,
      from,
      to,
      slotSize || 30,
    );
  }
}
