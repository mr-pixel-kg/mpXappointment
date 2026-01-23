import { Injectable } from '@nestjs/common';
import { HealthCheckError, HealthIndicator, HealthIndicatorResult } from '@nestjs/terminus';

import { QueueRegistry } from '../../queue/queue.registry';
import { QueueService } from '../../queue/queue.service';

@Injectable()
export class QueueHealthIndicator extends HealthIndicator {
  constructor(
    private readonly queueRegistry: QueueRegistry,
    private readonly queueService: QueueService,
  ) {
    super();
  }

  async checkAll(key: string): Promise<HealthIndicatorResult> {
    const queues = this.queueRegistry.getAll();

    if (queues.length === 0) {
      return this.getStatus(key, true, {
        message: 'No queues registered',
        queues: [],
      });
    }

    const results = await Promise.all(
      queues.map(async ({ name, description, queue }) => {
        const health = await this.queueService.getQueueHealth(queue);
        return { name, description, ...health };
      }),
    );

    const allHealthy = results.every((r) => r.status === 'up');

    if (!allHealthy) {
      throw new HealthCheckError(
        'Queue health check failed',
        this.getStatus(key, false, { queues: results }),
      );
    }

    return this.getStatus(key, true, { queues: results });
  }

  async checkOne(key: string, queueName: string): Promise<HealthIndicatorResult> {
    const registered = this.queueRegistry.get(queueName);

    if (!registered) {
      throw new HealthCheckError(
        `Queue '${queueName}' not found`,
        this.getStatus(key, false, {
          message: `Queue '${queueName}' not registered`,
          available: this.queueRegistry.getNames(),
        }),
      );
    }

    const health = await this.queueService.getQueueHealth(registered.queue);

    if (health.status === 'down') {
      throw new HealthCheckError(
        `Queue '${queueName}' is down`,
        this.getStatus(key, false, {
          name: registered.name,
          description: registered.description,
          ...health,
        }),
      );
    }

    return this.getStatus(key, true, {
      name: registered.name,
      description: registered.description,
      ...health,
    });
  }
}
