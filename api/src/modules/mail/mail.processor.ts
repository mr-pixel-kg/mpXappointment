import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Job } from 'bullmq';

import type { MailConfig } from '../../config/mail.config';
import { REGISTERED_QUEUES } from '../../queue/registered-queues';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { AuditService } from '../audit/audit.service';
import { MAIL_PROVIDER_TOKEN, MAIL_QUEUE_CONFIG } from './constants/mail.constants';
import type { MailQueueConfig } from './constants/mail.constants';
import type { EmailJobData } from './interfaces/mail-job.interface';
import type { MailProvider } from './providers/mail-provider.interface';

@Processor(REGISTERED_QUEUES.MAIL.name)
export class MailProcessor extends WorkerHost implements OnApplicationBootstrap {
  private readonly logger = new Logger(MailProcessor.name);
  private readonly mailConfig: MailConfig;

  constructor(
    @Inject(MAIL_PROVIDER_TOKEN) private readonly mailProvider: MailProvider,
    @Inject(MAIL_QUEUE_CONFIG) private readonly queueConfig: MailQueueConfig,
    private readonly configService: ConfigService,
    private readonly auditService: AuditService,
  ) {
    super();
    this.mailConfig = this.configService.getOrThrow<MailConfig>('mail');
  }

  onApplicationBootstrap(): void {
    this.worker.concurrency = this.queueConfig.concurrency;
    this.logger.debug(
      `Mail processor configured: concurrency=${this.queueConfig.concurrency}, rateLimit=${this.queueConfig.rateLimitMax}/${this.queueConfig.rateLimitDuration}ms`,
    );
  }

  async process(job: Job<EmailJobData>): Promise<void> {
    const { options, type, metadata } = job.data;
    const startTime = Date.now();

    this.logger.debug(
      `Processing email job: ${type} to ${Array.isArray(options.to) ? options.to.join(', ') : options.to} (attempt ${job.attemptsMade + 1})`,
    );

    try {
      await this.mailProvider.sendEmail(options);

      this.logger.debug(
        `Email sent successfully: ${type} to ${Array.isArray(options.to) ? options.to.join(', ') : options.to}`,
      );

      this.auditService.log({
        actorType: ActorType.SYSTEM,
        eventType: EventTypes.MAIL.SENT,
        resourceType: 'email',
        resourceId: metadata.correlationId,
        correlationId: metadata.correlationId,
        status: AuditStatus.SUCCESS,
        durationMs: Date.now() - startTime,
        metadata: {
          emailType: type,
          recipient: options.to,
          subject: options.subject,
          provider: this.mailConfig.API_MAIL_PROVIDER,
          attempts: job.attemptsMade + 1,
          jobId: job.id,
        },
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const maxAttempts = job.opts?.attempts ?? 5;
      const isLastAttempt = job.attemptsMade + 1 >= maxAttempts;

      this.logger.warn(
        `Email send failed: ${type} to ${Array.isArray(options.to) ? options.to.join(', ') : options.to} - ${errorMessage} (attempt ${job.attemptsMade + 1}/${maxAttempts})`,
      );

      if (isLastAttempt) {
        this.auditService.log({
          actorType: ActorType.SYSTEM,
          eventType: EventTypes.MAIL.FAILED,
          resourceType: 'email',
          resourceId: metadata.correlationId,
          correlationId: metadata.correlationId,
          status: AuditStatus.FAILURE,
          errorMessage,
          durationMs: Date.now() - startTime,
          metadata: {
            emailType: type,
            recipient: options.to,
            subject: options.subject,
            provider: this.mailConfig.API_MAIL_PROVIDER,
            attempts: job.attemptsMade + 1,
            maxAttempts,
            jobId: job.id,
          },
        });
      }

      throw error;
    }
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job<EmailJobData>): void {
    this.logger.debug(`Job ${job.id} completed for ${job.data.type}`);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<EmailJobData> | undefined, error: Error): void {
    if (!job) {
      this.logger.error(`Job failed with no job reference: ${error.message}`);
      return;
    }

    const maxAttempts = job.opts?.attempts ?? 5;
    const isExhausted = job.attemptsMade >= maxAttempts;

    if (isExhausted) {
      this.logger.error(
        `Job ${job.id} exhausted all retries for ${job.data.type}: ${error.message}`,
      );
    } else {
      this.logger.warn(`Job ${job.id} failed for ${job.data.type}, will retry: ${error.message}`);
    }
  }
}
