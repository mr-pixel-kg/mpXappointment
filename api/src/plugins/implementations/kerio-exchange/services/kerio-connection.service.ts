import { Logger } from '@nestjs/common';
import * as ews from 'ews-javascript-api';
import { KerioConfig, KerioMetrics } from '../types/kerio.types';
import {
  KERIO_CONSTANTS,
  KERIO_ERROR_CODES,
} from '../constants/kerio.constants';

export class KerioConnectionService {
  private readonly logger = new Logger(KerioConnectionService.name);
  private service?: ews.ExchangeService;
  private config?: KerioConfig;
  private metrics: KerioMetrics = {
    connectionAttempts: 0,
    connectionFailures: 0,
    operationCounts: {
      create: 0,
      update: 0,
      delete: 0,
      fetch: 0,
      availability: 0,
    },
    errorRate: 0,
    averageResponseTime: 0,
  };

  async initialize(config: KerioConfig): Promise<void> {
    this.config = config;

    try {
      this.metrics.connectionAttempts++;

      this.service = new ews.ExchangeService(ews.ExchangeVersion.Exchange2010);

      this.service.Credentials = new ews.WebCredentials(
        config.username,
        config.password,
      );

      this.service.Url = new ews.Uri(config.serverUrl);

      if (config.timeout) {
        this.service.Timeout = config.timeout;
      }

      if (config.customUserAgent) {
        this.service.UserAgent = config.customUserAgent;
      }

      await this.testConnection();

      this.metrics.lastConnectionAt = new Date();
      this.metrics.lastConnectionError = undefined;

      this.logger.log('Kerio Exchange connection initialized successfully');
    } catch (error) {
      this.metrics.connectionFailures++;
      this.metrics.lastConnectionError = error.message;

      this.logger.error(
        `Failed to initialize Kerio Exchange connection: ${error.message}`,
      );
      throw new Error(
        `${KERIO_ERROR_CODES.CONNECTION_FAILED}: ${error.message}`,
      );
    }
  }

  async testConnection(): Promise<boolean> {
    if (!this.service || !this.config) {
      throw new Error('Service not initialized');
    }

    try {
      this.metrics.connectionAttempts++;
      const startTime = Date.now();

      const mailbox = new ews.Mailbox(
        this.config.targetMailbox || this.config.username,
      );
      const folderId = new ews.FolderId(
        ews.WellKnownFolderName.Calendar,
        mailbox,
      );

      const calendarView = new ews.CalendarView(
        new ews.DateTime(new Date()),
        new ews.DateTime(new Date(Date.now() + 1000)),
      );
      calendarView.MaxItemsReturned = 1;

      await this.service.FindItems(folderId, calendarView);

      const responseTime = Date.now() - startTime;
      this.updateResponseTime(responseTime);

      this.metrics.lastConnectionAt = new Date();
      this.metrics.lastConnectionError = undefined;

      return true;
    } catch (error) {
      this.metrics.connectionFailures++;
      this.metrics.lastConnectionError = error.message;

      this.logger.error(`Connection test failed: ${error.message}`);

      if (
        error.message.includes('Unauthorized') ||
        error.message.includes('401')
      ) {
        throw new Error(
          `${KERIO_ERROR_CODES.AUTHENTICATION_FAILED}: Invalid credentials`,
        );
      } else if (
        error.message.includes('Forbidden') ||
        error.message.includes('403')
      ) {
        throw new Error(
          `${KERIO_ERROR_CODES.MAILBOX_ACCESS_DENIED}: Access denied to mailbox`,
        );
      } else if (error.message.includes('timeout')) {
        throw new Error(
          `${KERIO_ERROR_CODES.TIMEOUT_ERROR}: Connection timeout`,
        );
      }

      throw new Error(
        `${KERIO_ERROR_CODES.CONNECTION_FAILED}: ${error.message}`,
      );
    }
  }

  getService(): ews.ExchangeService {
    if (!this.service) {
      throw new Error('Service not initialized. Call initialize() first.');
    }
    return this.service;
  }

  getConfig(): KerioConfig {
    if (!this.config) {
      throw new Error('Config not available. Call initialize() first.');
    }
    return this.config;
  }

  getMetrics(): KerioMetrics {
    const totalOperations = Object.values(this.metrics.operationCounts).reduce(
      (sum, count) => sum + count,
      0,
    );

    this.metrics.errorRate =
      totalOperations > 0
        ? (this.metrics.connectionFailures / totalOperations) * 100
        : 0;

    return { ...this.metrics };
  }

  incrementOperationCount(
    operation: keyof KerioMetrics['operationCounts'],
  ): void {
    this.metrics.operationCounts[operation]++;
  }

  recordError(error: string): void {
    this.metrics.connectionFailures++;
    this.metrics.lastConnectionError = error;
  }

  private updateResponseTime(responseTime: number): void {
    const currentAverage = this.metrics.averageResponseTime || 0;
    const totalOperations = Object.values(this.metrics.operationCounts).reduce(
      (sum, count) => sum + count,
      0,
    );

    this.metrics.averageResponseTime =
      totalOperations > 0
        ? (currentAverage * (totalOperations - 1) + responseTime) /
          totalOperations
        : responseTime;
  }

  cleanup(): Promise<void> {
    this.logger.log('Cleaning up Kerio Exchange connection');
    this.service = undefined;
    this.config = undefined;
    return Promise.resolve();
  }

  isInitialized(): boolean {
    return !!this.service && !!this.config;
  }

  async executeWithRetry<T>(
    operation: () => Promise<T>,
    operationType: keyof KerioMetrics['operationCounts'],
    maxRetries?: number,
  ): Promise<T> {
    const retries =
      maxRetries ??
      this.config?.maxRetries ??
      KERIO_CONSTANTS.DEFAULT_MAX_RETRIES;
    const startTime = Date.now();

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        this.incrementOperationCount(operationType);
        const result = await operation();

        const responseTime = Date.now() - startTime;
        this.updateResponseTime(responseTime);

        return result;
      } catch (error) {
        const isLastAttempt = attempt === retries;

        if (isLastAttempt) {
          this.recordError(error.message);
          throw error;
        }

        const backoffMs = Math.min(1000 * Math.pow(2, attempt), 10000);
        this.logger.warn(
          `Operation ${operationType} failed on attempt ${attempt + 1}/${retries + 1}. Retrying in ${backoffMs}ms. Error: ${error.message}`,
        );

        await this.sleep(backoffMs);
      }
    }

    throw new Error('Unexpected error in executeWithRetry');
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
