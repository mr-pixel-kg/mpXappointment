import { Injectable, Logger } from '@nestjs/common';
import type { Queue } from 'bullmq';

export interface RegisteredQueue {
  name: string;
  description: string;
  queue: Queue;
}

@Injectable()
export class QueueRegistry {
  private readonly logger = new Logger(QueueRegistry.name);
  private readonly queues = new Map<string, RegisteredQueue>();

  register(name: string, description: string, queue: Queue): void {
    if (this.queues.has(name)) {
      this.logger.warn(`Queue '${name}' already registered, skipping`);
      return;
    }
    this.queues.set(name, { name, description, queue });
    this.logger.log(`Queue registered: ${name}`);
  }

  get(name: string): RegisteredQueue | undefined {
    return this.queues.get(name);
  }

  getAll(): RegisteredQueue[] {
    return Array.from(this.queues.values());
  }

  has(name: string): boolean {
    return this.queues.has(name);
  }

  getNames(): string[] {
    return Array.from(this.queues.keys());
  }
}
