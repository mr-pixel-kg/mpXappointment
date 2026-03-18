import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ActiveUser } from '../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../auth/interfaces/active-user.interface';
import { CalendarFormsService } from '../calendars/calendar-forms.service';
import type { CalendarForm } from '../calendars/entities/calendar-form.entity';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { BookingLinkPresetQueryDto } from './dto/booking-link-preset-query.dto';
import { BookingLinkPresetResponseDto } from './dto/booking-link-preset-response.dto';
import { CreateBookingLinkPresetDto } from './dto/create-booking-link-preset.dto';
import { PaginatedBookingLinkPresetResponseDto } from './dto/paginated-booking-link-preset-response.dto';
import { UpdateBookingLinkPresetDto } from './dto/update-booking-link-preset.dto';
import { BookingLinkPresetsService } from './booking-link-presets.service';

@ApiTags('Booking Link Presets')
@ApiBearerAuth('access_token')
@Controller()
export class BookingLinkPresetsController {
  constructor(
    private readonly bookingLinkPresetsService: BookingLinkPresetsService,
    private readonly calendarFormsService: CalendarFormsService,
  ) {}

  private async validateCalendarFormScope(
    calendarFormId: string,
    calendarId: string,
  ): Promise<CalendarForm> {
    const calendarForm = await this.calendarFormsService.findById(calendarFormId);
    if (calendarForm.calendar.id !== calendarId) {
      throw new NotFoundException('Calendar form not found');
    }
    return calendarForm;
  }

  @Post(
    'organizations/:organizationId/calendars/:calendarId/forms/:calendarFormId/booking-link-presets',
  )
  @RequirePermissions(['calendar:presets.manage'])
  @ApiOperation({ summary: 'Create a booking link preset' })
  @ApiParam({ name: 'organizationId', format: 'uuid' })
  @ApiParam({ name: 'calendarId', format: 'uuid' })
  @ApiParam({ name: 'calendarFormId', format: 'uuid' })
  @ApiResponse({ status: 201, type: BookingLinkPresetResponseDto })
  async create(
    @Param('calendarId', ParseUUIDPipe) calendarId: string,
    @Param('calendarFormId', ParseUUIDPipe) calendarFormId: string,
    @Body() dto: CreateBookingLinkPresetDto,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<BookingLinkPresetResponseDto> {
    const calendarForm = await this.validateCalendarFormScope(calendarFormId, calendarId);
    return this.bookingLinkPresetsService.create(calendarForm, dto, activeUser.userId);
  }

  @Get(
    'organizations/:organizationId/calendars/:calendarId/forms/:calendarFormId/booking-link-presets',
  )
  @RequirePermissions(['calendar:presets.read'])
  @ApiOperation({ summary: 'List booking link presets' })
  @ApiParam({ name: 'organizationId', format: 'uuid' })
  @ApiParam({ name: 'calendarId', format: 'uuid' })
  @ApiParam({ name: 'calendarFormId', format: 'uuid' })
  @ApiResponse({ status: 200, type: PaginatedBookingLinkPresetResponseDto })
  async findAll(
    @Param('calendarId', ParseUUIDPipe) calendarId: string,
    @Param('calendarFormId', ParseUUIDPipe) calendarFormId: string,
    @Query() query: BookingLinkPresetQueryDto,
  ): Promise<PaginatedBookingLinkPresetResponseDto> {
    await this.validateCalendarFormScope(calendarFormId, calendarId);
    return this.bookingLinkPresetsService.findAll(calendarFormId, query);
  }

  @Get(
    'organizations/:organizationId/calendars/:calendarId/forms/:calendarFormId/booking-link-presets/:presetId',
  )
  @RequirePermissions(['calendar:presets.read'])
  @ApiOperation({ summary: 'Get a booking link preset' })
  @ApiParam({ name: 'organizationId', format: 'uuid' })
  @ApiParam({ name: 'calendarId', format: 'uuid' })
  @ApiParam({ name: 'calendarFormId', format: 'uuid' })
  @ApiParam({ name: 'presetId', format: 'uuid' })
  @ApiResponse({ status: 200, type: BookingLinkPresetResponseDto })
  @ApiResponse({ status: 404, description: 'Preset not found' })
  async findOne(
    @Param('calendarId', ParseUUIDPipe) calendarId: string,
    @Param('calendarFormId', ParseUUIDPipe) calendarFormId: string,
    @Param('presetId', ParseUUIDPipe) presetId: string,
  ): Promise<BookingLinkPresetResponseDto> {
    await this.validateCalendarFormScope(calendarFormId, calendarId);
    const preset = await this.bookingLinkPresetsService.findOne(presetId, calendarFormId);
    return this.bookingLinkPresetsService.toResponse(preset);
  }

  @Patch(
    'organizations/:organizationId/calendars/:calendarId/forms/:calendarFormId/booking-link-presets/:presetId',
  )
  @RequirePermissions(['calendar:presets.manage'])
  @ApiOperation({ summary: 'Update a booking link preset' })
  @ApiParam({ name: 'organizationId', format: 'uuid' })
  @ApiParam({ name: 'calendarId', format: 'uuid' })
  @ApiParam({ name: 'calendarFormId', format: 'uuid' })
  @ApiParam({ name: 'presetId', format: 'uuid' })
  @ApiResponse({ status: 200, type: BookingLinkPresetResponseDto })
  @ApiResponse({ status: 404, description: 'Preset not found' })
  async update(
    @Param('calendarId', ParseUUIDPipe) calendarId: string,
    @Param('calendarFormId', ParseUUIDPipe) calendarFormId: string,
    @Param('presetId', ParseUUIDPipe) presetId: string,
    @Body() dto: UpdateBookingLinkPresetDto,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<BookingLinkPresetResponseDto> {
    await this.validateCalendarFormScope(calendarFormId, calendarId);
    return this.bookingLinkPresetsService.update(presetId, calendarFormId, dto, activeUser.userId);
  }

  @Post(
    'organizations/:organizationId/calendars/:calendarId/forms/:calendarFormId/booking-link-presets/:presetId/revoke',
  )
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(['calendar:presets.manage'])
  @ApiOperation({ summary: 'Revoke a booking link preset' })
  @ApiParam({ name: 'organizationId', format: 'uuid' })
  @ApiParam({ name: 'calendarId', format: 'uuid' })
  @ApiParam({ name: 'calendarFormId', format: 'uuid' })
  @ApiParam({ name: 'presetId', format: 'uuid' })
  @ApiResponse({ status: 200, type: BookingLinkPresetResponseDto })
  @ApiResponse({ status: 400, description: 'Already revoked' })
  @ApiResponse({ status: 404, description: 'Preset not found' })
  async revoke(
    @Param('calendarId', ParseUUIDPipe) calendarId: string,
    @Param('calendarFormId', ParseUUIDPipe) calendarFormId: string,
    @Param('presetId', ParseUUIDPipe) presetId: string,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<BookingLinkPresetResponseDto> {
    await this.validateCalendarFormScope(calendarFormId, calendarId);
    return this.bookingLinkPresetsService.revoke(presetId, calendarFormId, activeUser.userId);
  }

  @Delete(
    'organizations/:organizationId/calendars/:calendarId/forms/:calendarFormId/booking-link-presets/:presetId',
  )
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(['calendar:presets.manage'])
  @ApiOperation({ summary: 'Delete a booking link preset' })
  @ApiParam({ name: 'organizationId', format: 'uuid' })
  @ApiParam({ name: 'calendarId', format: 'uuid' })
  @ApiParam({ name: 'calendarFormId', format: 'uuid' })
  @ApiParam({ name: 'presetId', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Preset deleted' })
  @ApiResponse({ status: 404, description: 'Preset not found' })
  async remove(
    @Param('calendarId', ParseUUIDPipe) calendarId: string,
    @Param('calendarFormId', ParseUUIDPipe) calendarFormId: string,
    @Param('presetId', ParseUUIDPipe) presetId: string,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<void> {
    await this.validateCalendarFormScope(calendarFormId, calendarId);
    await this.bookingLinkPresetsService.remove(presetId, calendarFormId, activeUser.userId);
  }
}
