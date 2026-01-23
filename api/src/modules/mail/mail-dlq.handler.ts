import { OnQueueEvent, QueueEventsHost, QueueEventsListener } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Queue } from 'bullmq';

import { InjectRegisteredQueue } from '../../queue/decorators/inject-registered-queue.decorator';
import { REGISTERED_QUEUES } from '../../queue/registered-queues';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { AuditService } from '../audit/audit.service';
import type { EmailJobData } from './interfaces/mail-job.interface';

@Injectable()
@QueueEventsListener(REGISTERED_QUEUES.MAIL.name)
export class MailDlqHandler extends QueueEventsHost {
  private readonly logger = new Logger(MailDlqHandler.name);

  constructor(
    @InjectRegisteredQueue('MAIL') private readonly mailQueue: Queue<EmailJobData>,
    private readonly auditService: AuditService,
  ) {
    super();
  }

  @OnQueueEvent('failed')
  async onFailed({
    jobId,
    failedReason,
    prev,
  }: {
    jobId: string;
    failedReason: string;
    prev: string;
  }): Promise<void> {
    const job = await this.mailQueue.getJob(jobId);

    if (!job) {
      this.logger.warn(`Failed job ${jobId} not found in queue`);
      return;
    }

    const maxAttempts = job.opts?.attempts ?? 5;
    const isExhausted = job.attemptsMade >= maxAttempts;

    if (!isExhausted) {
      return;
    }

    const { type, metadata, options } = job.data;

    this.logger.error(
      `Email job moved to DLQ: ${type} to ${Array.isArray(options.to) ? options.to.join(', ') : options.to} after ${job.attemptsMade} attempts. Reason: ${failedReason}`,
    );

    this.auditService.log({
      actorType: ActorType.SYSTEM,
      eventType: EventTypes.MAIL.DEAD_LETTERED,
      resourceType: 'email',
      resourceId: metadata.correlationId,
      correlationId: metadata.correlationId,
      status: AuditStatus.FAILURE,
      errorMessage: failedReason,
      metadata: {
        emailType: type,
        recipient: options.to,
        subject: options.subject,
        attempts: job.attemptsMade,
        jobId: job.id,
        previousState: prev,
        queuedAt: metadata.queuedAt,
        failedAt: new Date().toISOString(),
      },
    });
  }
}
