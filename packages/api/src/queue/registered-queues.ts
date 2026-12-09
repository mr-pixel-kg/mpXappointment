export interface QueueDefinition {
  name: string;
  description: string;
}

export const REGISTERED_QUEUES = {
  MAIL: {
    name: 'mail',
    description: 'Email delivery queue',
  },
  APPOINTMENT_SYNC: {
    name: 'appointment-sync',
    description: 'Calendar plugin sync and notifications for appointment changes',
  },
} as const satisfies Record<string, QueueDefinition>;

export type RegisteredQueueKey = keyof typeof REGISTERED_QUEUES;
