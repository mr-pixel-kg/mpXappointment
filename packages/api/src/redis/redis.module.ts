import { Global, Inject, Logger, Module, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

import { RedisConfig } from '../config/redis.config';
import { RedisService } from './redis.service';

const REDIS_CLIENT = Symbol('REDIS_CLIENT');

@Global()
@Module({
  providers: [
    {
      provide: REDIS_CLIENT,
      useFactory: (configService: ConfigService) => {
        const config = configService.getOrThrow<RedisConfig>('redis');

        return new Redis({
          host: config.API_REDIS_HOST,
          port: config.API_REDIS_PORT,
          db: config.API_REDIS_DB,
          lazyConnect: true,
          maxRetriesPerRequest: 3,
          retryStrategy: (times) => {
            if (times > 3) {
              return null;
            }
            return Math.min(times * 200, 2000);
          },
          connectionName: 'mpxappointment-api',
        });
      },
      inject: [ConfigService],
    },
    {
      provide: RedisService,
      useFactory: (redis: Redis) => new RedisService(redis),
      inject: [REDIS_CLIENT],
    },
  ],
  exports: [RedisService],
})
export class RedisModule implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisModule.name);

  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async onModuleInit() {
    await this.redis.connect();
    this.logger.debug('Redis connection established');
  }

  async onModuleDestroy() {
    await this.redis.quit();
    this.logger.debug('Redis connection closed');
  }
}
