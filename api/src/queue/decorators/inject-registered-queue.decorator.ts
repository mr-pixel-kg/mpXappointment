import { Inject } from '@nestjs/common';
import { getQueueToken } from '@nestjs/bullmq';

import { REGISTERED_QUEUES, RegisteredQueueKey } from '../registered-queues';

export function InjectRegisteredQueue(queueKey: RegisteredQueueKey) {
  const queueDef = REGISTERED_QUEUES[queueKey];
  return Inject(getQueueToken(queueDef.name));
}
