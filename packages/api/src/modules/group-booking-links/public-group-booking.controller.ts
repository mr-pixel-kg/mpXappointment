import { Body, Controller, Get, Param, Post, Query, Req } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

import { Public } from '../auth/decorators/public.decorator';
import { PublicAvailabilityResponseDto } from '../calendars/dto/public-availability-response.dto';
import { PublicBookingSubmitDto } from '../calendars/dto/public-booking.dto';
import {
  PublicGroupAvailabilityQueryDto,
  PublicGroupBookingResponseDto,
  PublicGroupBookingSubmissionResponseDto,
} from './dto/public-group-booking.dto';
import { GroupBookingLinksService } from './group-booking-links.service';
import { GroupAvailabilityService } from './services/group-availability.service';
import { GroupBookingService } from './services/group-booking.service';

@ApiTags('Public Group Booking')
@Controller('public/group-book')
@Public()
export class PublicGroupBookingController {
  constructor(
    private readonly linksService: GroupBookingLinksService,
    private readonly groupAvailabilityService: GroupAvailabilityService,
    private readonly groupBookingService: GroupBookingService,
  ) {}

  @Get(':token/availability')
  @ApiOperation({ summary: 'Get time slots when every calendar of a group booking link is free' })
  @ApiParam({ name: 'token' })
  @ApiResponse({ status: 200, type: PublicAvailabilityResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid parameters, date range or slot duration' })
  @ApiResponse({ status: 404, description: 'Group booking link not found' })
  async getAvailability(
    @Param('token') token: string,
    @Query() query: PublicGroupAvailabilityQueryDto,
  ): Promise<PublicAvailabilityResponseDto> {
    return this.groupAvailabilityService.getPublicAvailability(token, query);
  }

  @Get(':token')
  @ApiOperation({ summary: 'Get a group booking link with its booking form' })
  @ApiParam({ name: 'token' })
  @ApiResponse({ status: 200, type: PublicGroupBookingResponseDto })
  @ApiResponse({ status: 404, description: 'Group booking link not found' })
  async getGroupBooking(@Param('token') token: string): Promise<PublicGroupBookingResponseDto> {
    const link = await this.linksService.findActiveByToken(token);
    return this.linksService.toPublicResponse(link);
  }

  @Post(':token')
  @ApiOperation({ summary: 'Book an appointment with every calendar of a group booking link' })
  @ApiParam({ name: 'token' })
  @ApiBody({ type: PublicBookingSubmitDto })
  @ApiResponse({ status: 201, type: PublicGroupBookingSubmissionResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid submission data, time range or duration' })
  @ApiResponse({ status: 404, description: 'Group booking link not found' })
  @ApiResponse({ status: 409, description: 'Time slot no longer available' })
  @ApiResponse({ status: 503, description: 'Availability could not be verified' })
  async submitGroupBooking(
    @Param('token') token: string,
    @Body() dto: PublicBookingSubmitDto,
    @Req() request: Request,
  ): Promise<PublicGroupBookingSubmissionResponseDto> {
    return this.groupBookingService.book(token, dto, {
      ip: request.ip,
      userAgent: request.headers['user-agent'],
    });
  }
}
