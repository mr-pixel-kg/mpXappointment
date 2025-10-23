import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Query,
  Post,
  Body,
  Req,
} from '@nestjs/common';
import { PinoLogger, InjectPinoLogger } from 'nestjs-pino';
import { Request } from 'express';
import {
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiBody,
  ApiResponse,
} from '@nestjs/swagger';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { ExternalService } from '@/modules/external/external.service';
import { Auth } from '@/modules/auth/decorators/auth.decorator';
import { AuthType } from '@/modules/auth/enums/auth-type.enum';
import { TimeSegmentsService } from '@/modules/time-segments/time-segments.service';
import { CalendarIcon } from '@/modules/calendars/entities/calendar-icon.entity';
import { FormsService } from '@/modules/forms/services/forms.service';
import { Form } from '@/modules/forms/entities/form.entity';
import {
  BookingService,
  BookingRequestDto,
  BookingResponseDto,
} from './services/booking.service';

@Controller('external')
@Auth(AuthType.None)
export class ExternalController {
  constructor(
    @InjectPinoLogger(ExternalController.name)
    private readonly logger: PinoLogger,
    private readonly externalService: ExternalService,
    private readonly timeSegmentsService: TimeSegmentsService,
    private readonly formsService: FormsService,
    private readonly bookingService: BookingService,
  ) {}

  @Get('organization/:organizationSlug')
  @ApiOperation({ summary: 'Get organization by slug for external booking' })
  @ApiParam({
    name: 'organizationSlug',
    description: 'Organization slug identifier',
  })
  async getOrganization(
    @Param('organizationSlug') organizationSlug: string,
  ): Promise<Organization> {
    return await this.externalService.getOrganizationBySlug(organizationSlug);
  }

  @Get('calendar/:organizationSlug/:calendarSlug')
  @ApiOperation({ summary: 'Get calendar by slug for external booking' })
  @ApiParam({
    name: 'organizationSlug',
    description: 'Organization slug identifier',
  })
  @ApiParam({ name: 'calendarSlug', description: 'Calendar slug identifier' })
  async getCalendar(
    @Param('organizationSlug') organizationSlug: string,
    @Param('calendarSlug') calendarSlug: string,
  ): Promise<{
    id: string;
    name: string;
    slug: string;
    description: string;
    isActive: boolean;
    icon: CalendarIcon | undefined;
    form?: Form | undefined;
  }> {
    const calendar = await this.externalService.findCalendarBySlug(
      organizationSlug,
      calendarSlug,
    );

    let form: Form | undefined;

    this.logger.debug(
      `Calendar ${calendar.slug} has form: ${calendar.form?.id || 'none'}`,
    );

    if (calendar.form?.id) {
      try {
        form = await this.formsService.findById(calendar.form?.id);
        this.logger.debug(
          `Found form ${form.id} for calendar ${calendar.slug}`,
        );
      } catch (error) {
        this.logger.warn(
          `Form ${calendar.form?.id} not found for calendar ${calendar.slug}: ${error.message}`,
        );
      }
    } else {
      this.logger.debug(`Calendar ${calendar.slug} has no form assigned`);
    }

    return {
      id: calendar.id,
      name: calendar.name,
      slug: calendar.slug,
      description: calendar.description,
      isActive: calendar.isActive,
      icon: calendar.icon,
      form,
    };
  }

  @Get('id-to-slug')
  async getIdToSlug(
    @Query('calendarId') calendarId: string,
    @Query('organizationId') organizationId: string,
  ) {
    if (!calendarId || !organizationId) {
      throw new BadRequestException(
        'calendarId and organizationId are required',
      );
    }

    return this.externalService.idToSlug(calendarId, organizationId);
  }

  @Get('calendar/:organizationSlug/:calendarSlug/slots')
  @ApiOperation({ summary: 'Get available time slots for a calendar' })
  @ApiParam({
    name: 'organizationSlug',
    type: 'string',
    required: true,
    description: 'Organization SLUG',
    example: 'my-org',
  })
  @ApiParam({
    name: 'calendarSlug',
    type: 'string',
    required: true,
    description: 'Calendar SLUG',
    example: 'mycalendar',
  })
  @ApiQuery({
    name: 'from',
    type: 'string',
    required: true,
    description: 'Start datetime (ISO format)',
    example: new Date(Date.now()).toISOString(),
  })
  @ApiQuery({
    name: 'to',
    type: 'string',
    required: true,
    description: 'End datetime (ISO format)',
    example: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  })
  @ApiQuery({
    name: 'slotSize',
    type: 'number',
    required: false,
    description: 'Slot size in minutes (must match calendar allowed values)',
    example: 30,
  })
  async getAvailableSlots(
    @Param('organizationSlug') organizationSlug: string,
    @Param('calendarSlug') calendarSlug: string,
    @Query('from') from: string,
    @Query('to') to: string,
    @Query('slotSize') slotSize?: string,
  ): Promise<{ start: Date; end: Date }[]> {
    const slotSizeMinutes = slotSize ? parseInt(slotSize, 10) : 30;

    const calendar = await this.externalService.findCalendarBySlug(
      organizationSlug,
      calendarSlug,
    );

    return this.timeSegmentsService.getAvailableSlots(
      calendar.id,
      from,
      to,
      slotSizeMinutes,
    );
  }

  @Post('calendar/:organizationSlug/:calendarSlug/book')
  @ApiOperation({
    summary: 'Create a booking with form submission and appointment',
    description:
      'Complete booking flow: submits form data and creates appointment atomically',
  })
  @ApiParam({
    name: 'organizationSlug',
    type: 'string',
    required: true,
    description: 'Organization SLUG',
    example: 'my-org',
  })
  @ApiParam({
    name: 'calendarSlug',
    type: 'string',
    required: true,
    description: 'Calendar SLUG',
    example: 'mycalendar',
  })
  @ApiBody({
    type: BookingRequestDto,
    description: 'Booking request with form data and appointment times',
  })
  @ApiResponse({
    status: 201,
    description: 'Booking created successfully',
    type: BookingResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid booking data or time slot unavailable',
  })
  @ApiResponse({
    status: 404,
    description: 'Calendar or form not found',
  })
  async createBooking(
    @Param('organizationSlug') organizationSlug: string,
    @Param('calendarSlug') calendarSlug: string,
    @Body() bookingRequest: BookingRequestDto,
    @Req() request: Request,
  ): Promise<BookingResponseDto> {
    const clientIp =
      request.ip ||
      (request.headers['x-forwarded-for'] as string) ||
      request.socket.remoteAddress;

    const userAgent = request.headers['user-agent'];

    return this.bookingService.createBooking(
      organizationSlug,
      calendarSlug,
      bookingRequest,
      clientIp,
      userAgent,
    );
  }
}
