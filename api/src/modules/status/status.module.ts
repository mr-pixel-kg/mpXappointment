import { Logger, Module, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { StatusConfig } from '../../config/status.config';
import { STATUS_PROVIDER_TOKEN, StatusProviderType } from './constants/status.constants';
import type { StatusProvider } from './providers/status-provider.interface';
import { UptimeKumaProvider } from './providers/uptime-kuma.provider';
import { StatusController } from './status.controller';
import { StatusService } from './status.service';

export function createStatusProvider(configService: ConfigService): StatusProvider | null {
  const logger = new Logger('StatusProviderFactory');
  const config = configService.getOrThrow<StatusConfig>('status');

  if (!config.API_STATUS_ENABLED) {
    logger.debug('Status provider is disabled');
    return null;
  }

  logger.debug(`Initializing status provider: ${config.API_STATUS_PROVIDER}`);

  switch (config.API_STATUS_PROVIDER) {
    case StatusProviderType.UPTIME_KUMA: {
      return new UptimeKumaProvider({
        baseUrl: config.API_STATUS_UPTIME_KUMA_URL,
        slug: config.API_STATUS_UPTIME_KUMA_SLUG,
        timeout: config.API_STATUS_REQUEST_TIMEOUT,
      });
    }

    default: {
      const unknownProvider: never = config.API_STATUS_PROVIDER;
      throw new Error(
        `Unknown status provider: ${String(unknownProvider)}. Valid options are: ${Object.values(StatusProviderType).join(', ')}`,
      );
    }
  }
}

@Module({
  controllers: [StatusController],
  providers: [
    {
      provide: STATUS_PROVIDER_TOKEN,
      useFactory: createStatusProvider,
      inject: [ConfigService],
    },
    StatusService,
  ],
  exports: [StatusService],
})
export class StatusModule implements OnModuleInit {
  private readonly logger = new Logger(StatusModule.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly statusService: StatusService,
  ) {}

  async onModuleInit() {
    const config = this.configService.get<StatusConfig>('status');

    if (!config?.API_STATUS_ENABLED) {
      this.logger.debug('Status module disabled');
      return;
    }

    const verified = await this.statusService.verifyConnection();
    if (verified) {
      this.logger.debug('Status module initialized successfully');
    } else {
      this.logger.warn('Status provider connection verification failed');
    }
  }
}
