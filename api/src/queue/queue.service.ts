import { Injectable, Logger } from '@nestjs/common';
import type { Queue } from 'bullmq';

import type { QueueHealthResult, QueueStats } from './queue.constants';

@Injectable()
export class QueueService {
  private readonly logger = new Logger(QueueService.name);

  async getQueueStats(queue: Queue): Promise<QueueStats> {
    const [waiting, active, completed, failed, delayed] = await Promise.all([
      queue.getWaitingCount(),
      queue.getActiveCount(),
      queue.getCompletedCount(),
      queue.getFailedCount(),
      queue.getDelayedCount(),
    ]);
    return { waiting, active, completed, failed, delayed };
  }

  async isHealthy(queue: Queue): Promise<boolean> {
    try {
      await queue.getJobCounts();
      return true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(`Queue health check failed for ${queue.name}: ${errorMessage}`);
      return false;
    }
  }

  async pause(queue: Queue): Promise<void> {
    await queue.pause();
    this.logger.log(`Queue ${queue.name} paused`);
  }

  async resume(queue: Queue): Promise<void> {
    await queue.resume();
    this.logger.log(`Queue ${queue.name} resumed`);
  }

  async getQueueHealth(queue: Queue): Promise<QueueHealthResult> {
    try {
      const isHealthy = await this.isHealthy(queue);
      if (!isHealthy) {
        return { status: 'down', message: 'Queue not responding' };
      }
      const stats = await this.getQueueStats(queue);
      return {
        status: 'up',
        stats,
        backlogged: stats.waiting > 100,
      };
    } catch (error) {
      return {
        status: 'down',
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}
