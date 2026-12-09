import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  DiskHealthIndicator,
  HealthCheck,
  HealthCheckService,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';

import { Public } from '../modules/auth/decorators/public.decorator';
import { PluginIdEnum } from '../modules/plugins/constants/plugin.constants';
import { BookingHealthIndicator } from './indicators/booking.indicator';
import { BookingRegistryHealthIndicator } from './indicators/booking-registry.indicator';
import { MailHealthIndicator } from './indicators/mail.indicator';
import { PluginHealthIndicator } from './indicators/plugin.indicator';
import { QueueHealthIndicator } from './indicators/queue.indicator';
import { RedisHealthIndicator } from './indicators/redis.indicator';
import { StatusHealthIndicator } from './indicators/status.indicator';
import { StorageHealthIndicator } from './indicators/storage.indicator';

@ApiTags('Health')
@Controller('health')
@Public()
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly db: TypeOrmHealthIndicator,
    private readonly disk: DiskHealthIndicator,
    private readonly bookingIndicator: BookingHealthIndicator,
    private readonly bookingRegistryIndicator: BookingRegistryHealthIndicator,
    private readonly storageIndicator: StorageHealthIndicator,
    private readonly mailIndicator: MailHealthIndicator,
    private readonly queueIndicator: QueueHealthIndicator,
    private readonly redisIndicator: RedisHealthIndicator,
    private readonly pluginIndicator: PluginHealthIndicator,
    private readonly statusIndicator: StatusHealthIndicator,
  ) {}

  @Get()
  @HealthCheck()
  @ApiOperation({ summary: 'Health Check' })
  @ApiResponse({ status: 200, description: 'Health check result' })
  check() {
    return this.health.check([
      () => this.db.pingCheck('database', { timeout: 3000 }),
      () => this.storageIndicator.isHealthy('storage'),
      () => this.mailIndicator.isHealthy('mail'),
      () => this.queueIndicator.checkAll('queues'),
      () => this.redisIndicator.isHealthy('redis'),
      () => this.disk.checkStorage('disk', { path: '/', thresholdPercent: 0.9 }),
      () => this.pluginIndicator.checkAll('plugins'),
      () => this.bookingIndicator.isReady('booking'),
    ]);
  }

  @Get('liveness')
  @HealthCheck()
  @ApiOperation({ summary: 'Liveness' })
  @ApiResponse({ status: 200, description: 'Liveness probe result' })
  liveness() {
    return this.health.check([]);
  }

  @Get('readiness')
  @HealthCheck()
  @ApiOperation({ summary: 'Readiness' })
  @ApiResponse({ status: 200, description: 'Readiness probe result' })
  readiness() {
    return this.health.check([
      () => this.db.pingCheck('database', { timeout: 3000 }),
      () => this.storageIndicator.isHealthy('storage'),
      () => this.bookingIndicator.isAlive('booking'),
    ]);
  }

  @Get('database')
  @HealthCheck()
  @ApiOperation({ summary: 'Database Health' })
  @ApiResponse({ status: 200, description: 'Database health check result' })
  database() {
    return this.health.check([() => this.db.pingCheck('database', { timeout: 3000 })]);
  }

  @Get('storage')
  @HealthCheck()
  @ApiOperation({ summary: 'Storage Health' })
  @ApiResponse({ status: 200, description: 'Storage health check result' })
  storage() {
    return this.health.check([() => this.storageIndicator.isHealthy('storage')]);
  }

  @Get('mail')
  @HealthCheck()
  @ApiOperation({ summary: 'Mail Health' })
  @ApiResponse({ status: 200, description: 'Mail service health check result' })
  mail() {
    return this.health.check([() => this.mailIndicator.isHealthy('mail')]);
  }

  @Get('redis')
  @HealthCheck()
  @ApiOperation({ summary: 'Redis Health' })
  @ApiResponse({ status: 200, description: 'Redis health check result' })
  redis() {
    return this.health.check([() => this.redisIndicator.isHealthy('redis')]);
  }

  @Get('queue')
  @HealthCheck()
  @ApiOperation({ summary: 'All Queues Health' })
  @ApiResponse({ status: 200, description: 'All queues health check result' })
  queue() {
    return this.health.check([() => this.queueIndicator.checkAll('queues')]);
  }

  @Get('queue/:name')
  @HealthCheck()
  @ApiOperation({ summary: 'Specific Queue Health' })
  @ApiResponse({ status: 200, description: 'Queue health check result' })
  @ApiResponse({ status: 503, description: 'Queue not found or unhealthy' })
  queueByName(@Param('name') name: string) {
    return this.health.check([() => this.queueIndicator.checkOne('queue', name)]);
  }

  @Get('plugins')
  @HealthCheck()
  @ApiOperation({ summary: 'All Plugins Health' })
  @ApiResponse({ status: 200, description: 'All plugins health check result' })
  plugins() {
    return this.health.check([() => this.pluginIndicator.checkAll('plugins')]);
  }

  @Get('plugins/:pluginId')
  @HealthCheck()
  @ApiOperation({ summary: 'Specific Plugin Health' })
  @ApiParam({ name: 'pluginId', enum: PluginIdEnum })
  @ApiResponse({ status: 200, description: 'Plugin health check result' })
  @ApiResponse({ status: 503, description: 'Plugin not found or unhealthy' })
  pluginById(@Param('pluginId') pluginId: PluginIdEnum) {
    return this.health.check([() => this.pluginIndicator.checkOne('plugin', pluginId)]);
  }

  @Get('booking')
  @HealthCheck()
  @ApiOperation({ summary: 'Booking Health' })
  @ApiResponse({
    status: 200,
    description: 'Booking pages render and the booking app reaches the API',
  })
  @ApiResponse({ status: 503, description: 'Booking app unreachable or its readiness checks fail' })
  booking() {
    return this.health.check([() => this.bookingIndicator.isReady('booking')]);
  }

  @Get('booking-registry')
  @HealthCheck()
  @ApiOperation({ summary: 'Booking Registry Health' })
  @ApiResponse({ status: 200, description: 'Booking registry health check result' })
  bookingRegistry() {
    return this.health.check([() => this.bookingRegistryIndicator.isHealthy('booking-registry')]);
  }

  @Get('status-provider')
  @HealthCheck()
  @ApiOperation({ summary: 'Status Provider Health' })
  @ApiResponse({ status: 200, description: 'Status provider health check result' })
  statusProvider() {
    return this.health.check([() => this.statusIndicator.isHealthy('status-provider')]);
  }
}
