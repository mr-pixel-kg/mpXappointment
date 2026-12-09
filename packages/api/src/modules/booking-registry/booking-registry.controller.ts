import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { Public } from '../auth/decorators/public.decorator';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { BookingRegistryService } from './booking-registry.service';
import { BookingInstanceHeartbeatDto } from './dto/booking-instance-heartbeat.dto';
import { BookingInstanceQueryDto } from './dto/booking-instance-query.dto';
import { BookingInstanceResponseDto } from './dto/booking-instance-response.dto';
import { DeregisterBookingInstanceDto } from './dto/deregister-booking-instance.dto';
import { RegisterBookingInstanceDto } from './dto/register-booking-instance.dto';
import { BookingRegistryGuard } from './guards/booking-registry.guard';

@ApiTags('Booking Registry')
@Controller('booking-registry')
export class BookingRegistryController {
  constructor(private readonly bookingRegistryService: BookingRegistryService) {}

  @Post('register')
  @Public()
  @UseGuards(BookingRegistryGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Register Booking Instance' })
  @ApiResponse({ status: 200, description: 'Instance registered successfully' })
  @ApiResponse({ status: 400, description: 'Invalid organizationSlug' })
  @ApiResponse({ status: 401, description: 'Invalid registry secret' })
  @ApiResponse({ status: 503, description: 'Registry is disabled' })
  async register(@Body() dto: RegisterBookingInstanceDto) {
    const instance = await this.bookingRegistryService.register(dto);
    return { success: true, instanceId: instance.instanceId };
  }

  @Post('heartbeat')
  @Public()
  @UseGuards(BookingRegistryGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Send Instance Heartbeat' })
  @ApiResponse({ status: 200, description: 'Heartbeat received' })
  @ApiResponse({ status: 404, description: 'Instance not found' })
  async heartbeat(@Body() dto: BookingInstanceHeartbeatDto) {
    await this.bookingRegistryService.heartbeat(dto.instanceId, dto.status, dto.checks);
    return { success: true, instanceId: dto.instanceId };
  }

  @Post('deregister')
  @Public()
  @UseGuards(BookingRegistryGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Deregister Booking Instance' })
  @ApiResponse({ status: 200, description: 'Instance deregistered' })
  @ApiResponse({ status: 404, description: 'Instance not found' })
  async deregister(@Body() dto: DeregisterBookingInstanceDto) {
    await this.bookingRegistryService.deregister(dto.instanceId, dto.deploymentId);
    return { success: true, instanceId: dto.instanceId };
  }

  @Get()
  @ApiBearerAuth('access_token')
  @RequirePermissions(['global:admin.provision'])
  @ApiOperation({ summary: 'List All Booking Instances' })
  @ApiResponse({ status: 200, description: 'Paginated list of booking instances' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  async findAll(@Query() query: BookingInstanceQueryDto) {
    return this.bookingRegistryService.findAll(query);
  }

  @Get('stats')
  @ApiBearerAuth('access_token')
  @RequirePermissions(['global:admin.provision'])
  @ApiOperation({ summary: 'Get Booking Instance Statistics' })
  @ApiResponse({ status: 200, description: 'Instance count by status' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  async getStats() {
    return this.bookingRegistryService.getStats();
  }

  @Get(':id')
  @ApiBearerAuth('access_token')
  @RequirePermissions(['global:admin.provision'])
  @ApiOperation({ summary: 'Get Booking Instance by ID' })
  @ApiParam({ name: 'id', description: 'Booking Instance ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Booking instance details',
    type: BookingInstanceResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Instance not found' })
  async findById(@Param('id', ParseUUIDPipe) id: string) {
    return this.bookingRegistryService.findById(id);
  }

  @Patch(':id/decommission')
  @ApiBearerAuth('access_token')
  @RequirePermissions(['global:admin.provision'])
  @ApiOperation({ summary: 'Decommission Booking Instance' })
  @ApiParam({ name: 'id', description: 'Booking Instance ID', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Instance decommissioned' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Instance not found' })
  async decommission(@Param('id', ParseUUIDPipe) id: string) {
    await this.bookingRegistryService.decommission(id);
    return { success: true };
  }
}
