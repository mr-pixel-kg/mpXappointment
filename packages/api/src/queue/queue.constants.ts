export const DEFAULT_JOB_OPTIONS = {
  attempts: 5,
  backoff: {
    type: 'exponential' as const,
    delay: 1000,
  },
  removeOnComplete: {
    age: 24 * 60 * 60, // 24 hours
    count: 1000,
  },
  removeOnFail: {
    age: 7 * 24 * 60 * 60, // 7 days
  },
};

export enum JobPriority {
  HIGH = 1,
  NORMAL = 2,
  LOW = 3,
}

export interface QueueStats {
  waiting: number;
  active: number;
  completed: number;
  failed: number;
  delayed: number;
}

export interface QueueHealthResult {
  status: 'up' | 'down';
  message?: string;
  stats?: QueueStats;
  backlogged?: boolean;
}
