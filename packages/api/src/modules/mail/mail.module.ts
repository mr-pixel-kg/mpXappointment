import { BullModule, InjectQueue } from '@nestjs/bullmq';
import { forwardRef, Global, Logger, Module, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';

import { MailTemplatesModule } from '../mail-templates/mail-templates.module';

import { MailConfig } from '../../config/mail.config';
import { QueueConfig } from '../../config/queue.config';
import { QueueRegistry } from '../../queue/queue.registry';
import { REGISTERED_QUEUES } from '../../queue/registered-queues';
import {
  MAIL_PROVIDER_TOKEN,
  MAIL_QUEUE_CONFIG,
  MailProviderType,
} from './constants/mail.constants';
import type { MailQueueConfig } from './constants/mail.constants';
import { MailDlqHandler } from './mail-dlq.handler';
import { MailProcessor } from './mail.processor';
import { MailService } from './mail.service';
import type { MailProvider } from './providers/mail-provider.interface';
import { ResendMailProvider } from './providers/resend.provider';
import { SmtpMailProvider } from './providers/smtp.provider';
import { TemplateEngineModule } from './template-engine/template-engine.module';

export function createMailProvider(configService: ConfigService): MailProvider {
  const logger = new Logger('MailProviderFactory');
  const mailConfig = configService.getOrThrow<MailConfig>('mail');

  logger.debug(`Initializing mail provider: ${mailConfig.API_MAIL_PROVIDER}`);

  switch (mailConfig.API_MAIL_PROVIDER) {
    case MailProviderType.SMTP: {
      return new SmtpMailProvider({
        host: mailConfig.API_SMTP_HOST,
        port: mailConfig.API_SMTP_PORT,
        secure: mailConfig.API_SMTP_SECURE,
        auth:
          mailConfig.API_SMTP_USER && mailConfig.API_SMTP_PASS
            ? { user: mailConfig.API_SMTP_USER, pass: mailConfig.API_SMTP_PASS }
            : undefined,
        from: {
          name: mailConfig.API_MAIL_FROM_NAME,
          address: mailConfig.API_MAIL_FROM_ADDRESS,
        },
      });
    }

    case MailProviderType.RESEND: {
      if (!mailConfig.API_RESEND_API_KEY) {
        throw new Error(
          'Resend API key is required when using Resend provider. Set API_RESEND_API_KEY environment variable.',
        );
      }

      return new ResendMailProvider({
        apiKey: mailConfig.API_RESEND_API_KEY,
        from: {
          name: mailConfig.API_MAIL_FROM_NAME,
          address: mailConfig.API_MAIL_FROM_ADDRESS,
        },
      });
    }

    default: {
      const unknownProvider: never = mailConfig.API_MAIL_PROVIDER;
      throw new Error(
        `Unknown mail provider: ${String(unknownProvider)}. Valid options are: ${Object.values(MailProviderType).join(', ')}`,
      );
    }
  }
}

@Global()
@Module({
  imports: [
    forwardRef(() => MailTemplatesModule),
    TemplateEngineModule,
    BullModule.registerQueueAsync({
      name: REGISTERED_QUEUES.MAIL.name,
      useFactory: (configService: ConfigService) => {
        const mailConfig = configService.getOrThrow<MailConfig>('mail');
        const queueConfig = configService.getOrThrow<QueueConfig>('queue');

        return {
          defaultJobOptions: {
            attempts:
              mailConfig.API_MAIL_QUEUE_MAX_RETRIES ?? queueConfig.API_QUEUE_DEFAULT_RETRIES,
            backoff: {
              type: 'exponential',
              delay:
                mailConfig.API_MAIL_QUEUE_INITIAL_DELAY ??
                queueConfig.API_QUEUE_DEFAULT_BACKOFF_DELAY,
            },
            removeOnComplete: { age: 24 * 60 * 60, count: 1000 },
            removeOnFail: { age: 7 * 24 * 60 * 60 },
          },
          limiter: {
            max: mailConfig.API_MAIL_QUEUE_RATE_LIMIT_MAX,
            duration: mailConfig.API_MAIL_QUEUE_RATE_LIMIT_DURATION,
          },
        };
      },
      inject: [ConfigService],
    }),
  ],
  providers: [
    {
      provide: MAIL_PROVIDER_TOKEN,
      useFactory: createMailProvider,
      inject: [ConfigService],
    },
    {
      provide: MAIL_QUEUE_CONFIG,
      useFactory: (configService: ConfigService): MailQueueConfig => {
        const mailConfig = configService.getOrThrow<MailConfig>('mail');
        return {
          concurrency: mailConfig.API_MAIL_QUEUE_CONCURRENCY,
          rateLimitMax: mailConfig.API_MAIL_QUEUE_RATE_LIMIT_MAX,
          rateLimitDuration: mailConfig.API_MAIL_QUEUE_RATE_LIMIT_DURATION,
        };
      },
      inject: [ConfigService],
    },
    MailService,
    MailProcessor,
    MailDlqHandler,
  ],
  exports: [MailService],
})
export class MailModule implements OnModuleInit {
  private readonly logger = new Logger(MailModule.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly mailService: MailService,
    private readonly queueRegistry: QueueRegistry,
    @InjectQueue(REGISTERED_QUEUES.MAIL.name) private readonly mailQueue: Queue,
  ) {}

  async onModuleInit() {
    this.queueRegistry.register(
      REGISTERED_QUEUES.MAIL.name,
      REGISTERED_QUEUES.MAIL.description,
      this.mailQueue,
    );

    const mailConfig = this.configService.get<MailConfig>('mail');

    if (!mailConfig?.API_MAIL_VERIFY_CONNECTION) {
      this.logger.debug('Mail connection verification skipped');
      return;
    }

    const verified = await this.mailService.verifyConnection();
    if (verified) {
      this.logger.debug('Mail module initialized successfully');
    } else {
      this.logger.warn('Mail connection verification failed');
    }
  }
}
