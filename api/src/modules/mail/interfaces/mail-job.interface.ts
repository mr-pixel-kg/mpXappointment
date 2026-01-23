import type { JobPriority } from '../../../queue/queue.constants';
import type { SendEmailOptions } from './mail.interface';

export interface EmailJobMetadata {
  correlationId: string;
  queuedAt: Date;
}

export interface EmailJobData {
  options: SendEmailOptions;
  type: string;
  priority: JobPriority;
  metadata: EmailJobMetadata;
}

export interface EmailJobResult {
  success: boolean;
  messageId?: string;
  error?: string;
  processedAt: Date;
  attempts: number;
}
