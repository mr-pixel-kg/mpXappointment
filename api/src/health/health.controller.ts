import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  DiskHealthIndicator,
  HealthCheck,
  HealthCheckService,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';

import { Public } from '../modules/auth/decorators/public.decorator';
import { MailHealthIndicator } from './indicators/mail.indicator';
import { RedisHealthIndicator } from './indicators/redis.indicator';
import { StorageHealthIndicator } from './indicators/storage.indicator';

@ApiTags('Health')
@Controller('health')
@Public()
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly db: TypeOrmHealthIndicator,
    private readonly disk: DiskHealthIndicator,
    private readonly storageIndicator: StorageHealthIndicator,
    private readonly mailIndicator: MailHealthIndicator,
    private readonly redisIndicator: RedisHealthIndicator,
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
      () => this.redisIndicator.isHealthy('redis'),
      () => this.disk.checkStorage('disk', { path: '/', thresholdPercent: 0.9 }),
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
}
