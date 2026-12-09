import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

import { Public } from '../auth/decorators/public.decorator';
import { AppointmentsService } from '../appointments/appointments.service';
import { AppointmentStatus } from '../appointments/enums/appointment-status.enum';
import { Appointment } from '../appointments/entities/appointment.entity';
import { CancelAppointmentDto } from '../appointments/dto/cancel-appointment.dto';
import { orderedGroupMembers, resolveGroupTitle } from '../appointments/utils/group-members';
import { BookingLinkPresetsService } from '../booking-link-presets/booking-link-presets.service';
import { ResolvedBookingLinkPresetDto } from '../booking-link-presets/dto/resolved-booking-link-preset.dto';
import { CalendarAvailabilityService } from '../calendar-availability/calendar-availability.service';
import { FormSubmissionsService } from '../forms/form-submissions.service';
import { resolveSchedulingPolicy } from './utils/resolve-scheduling-policy';
import { PublicAvailabilityQueryDto } from './dto/public-availability-query.dto';
import { PublicAvailabilityResponseDto } from './dto/public-availability-response.dto';
import {
  PublicDayAvailabilityQueryDto,
  PublicDayAvailabilityResponseDto,
} from './dto/public-day-availability.dto';
import {
  PublicAppointmentGroupDto,
  PublicAppointmentResponseDto,
  PublicBookingFormResponseDto,
  PublicBookingSubmissionResponseDto,
  PublicBookingSubmitDto,
} from './dto/public-booking.dto';

@ApiTags('Public Booking')
@Controller('public/book')
@Public()
export class PublicBookingController {
  private readonly logger = new Logger(PublicBookingController.name);

  constructor(
    private readonly formSubmissionsService: FormSubmissionsService,
    private readonly appointmentsService: AppointmentsService,
    private readonly availabilityService: CalendarAvailabilityService,
    private readonly bookingLinkPresetsService: BookingLinkPresetsService,
  ) {}

  private toPublicAppointmentResponse(appointment: Appointment): PublicAppointmentResponseDto {
    return {
      id: appointment.id,
      calendarName: appointment.calendar?.name ?? '',
      start: appointment.start,
      end: appointment.end,
      timeKind: appointment.timeKind,
      startDate: appointment.startDate,
      endDate: appointment.endDate,
      status: appointment.status,
      attendeeInfo: appointment.attendeeInfo,
      confirmedAt: appointment.confirmedAt,
      cancelledAt: appointment.cancelledAt,
      group: this.toPublicGroup(appointment),
    };
  }

  private toPublicGroup(appointment: Appointment): PublicAppointmentGroupDto | null {
    const title = resolveGroupTitle(appointment);
    if (!title) {
      return null;
    }

    return {
      title,
      memberNames: orderedGroupMembers(appointment)
        .map((member) => member.calendar?.name)
        .filter((name): name is string => Boolean(name)),
    };
  }

  @Get('appointment/confirm/:token')
  @ApiOperation({ summary: 'Get appointment' })
  @ApiParam({ name: 'token', description: 'Confirmation token' })
  @ApiResponse({
    status: 200,
    description: 'Appointment details',
    type: PublicAppointmentResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Invalid token' })
  async getByConfirmationToken(
    @Param('token') token: string,
  ): Promise<PublicAppointmentResponseDto> {
    const appointment = await this.appointmentsService.getByConfirmationToken(token);
    return this.toPublicAppointmentResponse(appointment);
  }

  @Post('appointment/confirm/:token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Confirm appointment' })
  @ApiParam({ name: 'token', description: 'Confirmation token' })
  @ApiResponse({
    status: 200,
    description: 'Appointment confirmed',
    type: PublicAppointmentResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Token expired or already used' })
  @ApiResponse({ status: 404, description: 'Invalid token' })
  async confirmByToken(@Param('token') token: string): Promise<PublicAppointmentResponseDto> {
    const appointment = await this.appointmentsService.confirmByToken(token);
    return this.toPublicAppointmentResponse(appointment);
  }

  @Get('appointment/cancel/:token')
  @ApiOperation({ summary: 'Get appointment' })
  @ApiParam({ name: 'token', description: 'Cancellation token' })
  @ApiResponse({
    status: 200,
    description: 'Appointment details',
    type: PublicAppointmentResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Invalid token' })
  async getByCancellationToken(
    @Param('token') token: string,
  ): Promise<PublicAppointmentResponseDto> {
    const appointment = await this.appointmentsService.getByCancellationToken(token);
    const response = this.toPublicAppointmentResponse(appointment);
    response.policy = resolveSchedulingPolicy(
      appointment.calendar,
      appointment.formSubmission?.calendarForm ?? null,
    );
    return response;
  }

  @Post('appointment/cancel/:token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel appointment' })
  @ApiParam({ name: 'token', description: 'Cancellation token' })
  @ApiBody({ type: CancelAppointmentDto, required: false })
  @ApiResponse({
    status: 200,
    description: 'Appointment cancelled',
  })
  @ApiResponse({ status: 400, description: 'Token expired or already used' })
  @ApiResponse({ status: 404, description: 'Invalid token' })
  async cancelByToken(
    @Param('token') token: string,
    @Body() dto: CancelAppointmentDto,
  ): Promise<void> {
    await this.appointmentsService.cancelByToken(token, dto.reason);
  }

  @Get('resolve-preset/:token')
  @ApiOperation({ summary: 'Resolve a booking link preset token' })
  @ApiParam({ name: 'token' })
  @ApiResponse({ status: 200, type: ResolvedBookingLinkPresetDto })
  @ApiResponse({ status: 400, description: 'Token expired, revoked, or usage limit reached' })
  @ApiResponse({ status: 404, description: 'Invalid or unknown token' })
  async resolvePreset(@Param('token') token: string): Promise<ResolvedBookingLinkPresetDto> {
    return this.bookingLinkPresetsService.resolvePresetPayload(token);
  }

  @Get(':calendarFormId/availability/days')
  @ApiOperation({ summary: 'Get day-granularity availability' })
  @ApiParam({ name: 'calendarFormId', description: 'Calendar Form ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Per-day availability',
    type: PublicDayAvailabilityResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid parameters or date range' })
  @ApiResponse({ status: 404, description: 'Calendar form not found' })
  async getDayAvailability(
    @Param('calendarFormId', ParseUUIDPipe) calendarFormId: string,
    @Query() query: PublicDayAvailabilityQueryDto,
  ): Promise<PublicDayAvailabilityResponseDto> {
    return this.availabilityService.getPublicDayAvailability(calendarFormId, query);
  }

  @Get(':orgSlug/:calendarSlug/:calendarFormSlug')
  @ApiOperation({ summary: 'Get booking form' })
  @ApiParam({ name: 'orgSlug', description: 'Organization slug' })
  @ApiParam({ name: 'calendarSlug', description: 'Calendar slug' })
  @ApiParam({ name: 'calendarFormSlug', description: 'Calendar-form relation slug' })
  @ApiResponse({
    status: 200,
    description: 'Booking form details with schema',
    type: PublicBookingFormResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Booking form not found' })
  @ApiResponse({ status: 400, description: 'Booking form not available' })
  async getBookingFormBySlug(
    @Param('orgSlug') orgSlug: string,
    @Param('calendarSlug') calendarSlug: string,
    @Param('calendarFormSlug') calendarFormSlug: string,
  ): Promise<PublicBookingFormResponseDto> {
    const calendarForm = await this.formSubmissionsService.getCalendarFormBySlug(
      orgSlug,
      calendarSlug,
      calendarFormSlug,
    );

    return {
      id: calendarForm.id,
      slug: calendarForm.slug,
      organization: {
        slug: calendarForm.calendar.organization.slug,
      },
      calendar: {
        id: calendarForm.calendar.id,
        name: calendarForm.calendar.name,
        slug: calendarForm.calendar.slug,
        description: calendarForm.calendar.description,
        avatarUrl: calendarForm.calendar.avatar?.url ?? null,
      },
      confirmationRequired: calendarForm.confirmationRequired,
      form: {
        id: calendarForm.form.id,
        name: calendarForm.form.name,
        description: calendarForm.form.description,
        schema: calendarForm.form.schema,
        browserTitle: calendarForm.form.browserTitle ?? null,
        faviconUrl: calendarForm.form.favicon?.url ?? null,
        stepper: calendarForm.form.stepper,
      },
    };
  }

  @Get(':calendarFormId/availability')
  @ApiOperation({ summary: 'Get time slots' })
  @ApiParam({ name: 'calendarFormId', description: 'Calendar Form ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Available time slots',
    type: PublicAvailabilityResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid parameters or date range' })
  @ApiResponse({ status: 404, description: 'Calendar form not found' })
  async getAvailability(
    @Param('calendarFormId', ParseUUIDPipe) calendarFormId: string,
    @Query() query: PublicAvailabilityQueryDto,
  ): Promise<PublicAvailabilityResponseDto> {
    return this.availabilityService.getPublicAvailability(calendarFormId, query);
  }

  @Get(':calendarFormId')
  @ApiOperation({ summary: 'Get booking form' })
  @ApiParam({ name: 'calendarFormId', description: 'Calendar Form ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Booking form details with schema',
    type: PublicBookingFormResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Booking form not found' })
  @ApiResponse({ status: 400, description: 'Booking form not available' })
  async getBookingForm(
    @Param('calendarFormId', ParseUUIDPipe) calendarFormId: string,
  ): Promise<PublicBookingFormResponseDto> {
    const calendarForm =
      await this.formSubmissionsService.getCalendarFormForPublicAccess(calendarFormId);

    return {
      id: calendarForm.id,
      slug: calendarForm.slug,
      organization: {
        slug: calendarForm.calendar.organization.slug,
      },
      calendar: {
        id: calendarForm.calendar.id,
        name: calendarForm.calendar.name,
        slug: calendarForm.calendar.slug,
        description: calendarForm.calendar.description,
        avatarUrl: calendarForm.calendar.avatar?.url ?? null,
      },
      confirmationRequired: calendarForm.confirmationRequired,
      form: {
        id: calendarForm.form.id,
        name: calendarForm.form.name,
        description: calendarForm.form.description,
        schema: calendarForm.form.schema,
        browserTitle: calendarForm.form.browserTitle ?? null,
        faviconUrl: calendarForm.form.favicon?.url ?? null,
        stepper: calendarForm.form.stepper,
      },
    };
  }

  @Post(':calendarFormId')
  @ApiOperation({ summary: 'Submit booking' })
  @ApiParam({ name: 'calendarFormId', description: 'Calendar Form ID', format: 'uuid' })
  @ApiBody({ type: PublicBookingSubmitDto })
  @ApiResponse({
    status: 201,
    description: 'Booking submitted successfully',
    type: PublicBookingSubmissionResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid submission data' })
  @ApiResponse({ status: 404, description: 'Booking form not found' })
  @ApiResponse({ status: 409, description: 'Time slot conflict' })
  async submitBooking(
    @Param('calendarFormId', ParseUUIDPipe) calendarFormId: string,
    @Body() dto: PublicBookingSubmitDto,
    @Req() request: Request,
  ): Promise<PublicBookingSubmissionResponseDto> {
    const metadata = {
      ...dto.metadata,
      ip: request.ip,
      userAgent: request.headers['user-agent'],
    };

    const calendarForm =
      await this.formSubmissionsService.getCalendarFormForPublicAccess(calendarFormId);

    const submission = await this.formSubmissionsService.create(calendarFormId, {
      data: dto.data,
      metadata,
    });

    const bookingInstanceId =
      metadata.bookingInstanceId && typeof metadata.bookingInstanceId === 'string'
        ? metadata.bookingInstanceId
        : undefined;

    const presetToken =
      metadata.presetToken && typeof metadata.presetToken === 'string'
        ? metadata.presetToken
        : undefined;

    const result = await this.appointmentsService.createFromSubmission(
      calendarForm,
      submission,
      bookingInstanceId,
    );

    if (presetToken) {
      try {
        await this.bookingLinkPresetsService.consumeUse(presetToken);
      } catch (error) {
        this.logger.error(`Failed to consume preset use for token ${presetToken}`, error);
      }
    }

    return {
      submissionId: submission.id,
      appointmentId: result.appointment?.id || null,
      status:
        result.appointment?.status === AppointmentStatus.CONFIRMED
          ? AppointmentStatus.CONFIRMED
          : AppointmentStatus.PENDING,
      message: result.message,
      confirmationToken: result.confirmationToken,
      cancellationToken: result.cancellationToken,
    };
  }
}
