export interface QueueDefinition {
  name: string;
  description: string;
}

export const REGISTERED_QUEUES = {
  MAIL: {
    name: 'mail',
    description: 'Email delivery queue',
  },
} as const satisfies Record<string, QueueDefinition>;

export type RegisteredQueueKey = keyof typeof REGISTERED_QUEUES;
