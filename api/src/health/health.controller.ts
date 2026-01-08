import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  DiskHealthIndicator,
  HealthCheck,
  HealthCheckService,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';

import { Public } from '../modules/auth/decorators/public.decorator';
import { MailHealthIndicator } from './indicators/mail.indicator';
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
  ) {}

  @Get()
  @HealthCheck()
  check() {
    return this.health.check([
      () => this.db.pingCheck('database', { timeout: 3000 }),
      () => this.storageIndicator.isHealthy('storage'),
      () => this.mailIndicator.isHealthy('mail'),
      () => this.disk.checkStorage('disk', { path: '/', thresholdPercent: 0.9 }),
    ]);
  }

  @Get('liveness')
  @HealthCheck()
  liveness() {
    return this.health.check([]);
  }

  @Get('readiness')
  @HealthCheck()
  readiness() {
    return this.health.check([
      () => this.db.pingCheck('database', { timeout: 3000 }),
      () => this.storageIndicator.isHealthy('storage'),
    ]);
  }

  @Get('database')
  @HealthCheck()
  database() {
    return this.health.check([() => this.db.pingCheck('database', { timeout: 3000 })]);
  }

  @Get('storage')
  @HealthCheck()
  storage() {
    return this.health.check([() => this.storageIndicator.isHealthy('storage')]);
  }

  @Get('mail')
  @HealthCheck()
  mail() {
    return this.health.check([() => this.mailIndicator.isHealthy('mail')]);
  }
}
