import { BullModule } from '@nestjs/bullmq';
import { Global, Logger, Module, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { RedisConfig } from '../config/redis.config';
import { QueueRegistry } from './queue.registry';
import { QueueService } from './queue.service';

@Global()
@Module({
  imports: [
    BullModule.forRootAsync({
      useFactory: (configService: ConfigService) => {
        const redisConfig = configService.getOrThrow<RedisConfig>('redis');
        return {
          connection: {
            host: redisConfig.API_REDIS_HOST,
            port: redisConfig.API_REDIS_PORT,
            db: redisConfig.API_REDIS_DB,
          },
        };
      },
      inject: [ConfigService],
    }),
  ],
  providers: [QueueService, QueueRegistry],
  exports: [BullModule, QueueService, QueueRegistry],
})
export class QueueModule implements OnModuleInit {
  private readonly logger = new Logger(QueueModule.name);

  onModuleInit(): void {
    this.logger.debug('Queue module initialized - BullMQ connection established');
  }
}
