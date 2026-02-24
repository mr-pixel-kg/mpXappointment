import type { JobPriority } from '../queue.constants';

export interface BaseJobMetadata {
  correlationId: string;
  queuedAt: Date;
  jobType: string;
}

export interface BaseJobData<
  TPayload = unknown,
  TMetadata extends BaseJobMetadata = BaseJobMetadata,
> {
  payload: TPayload;
  type: string;
  priority: JobPriority;
  metadata: TMetadata;
}
