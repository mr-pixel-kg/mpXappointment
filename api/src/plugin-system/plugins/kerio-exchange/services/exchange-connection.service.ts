import * as ews from 'ews-javascript-api';
import { PluginLogger } from '@/plugin-system/core/interfaces/plugin.interface';
import { KerioExchangeBaseConfig } from '../types/config.types';
import { ExchangeMetrics } from '../types/exchange.types';
import {
  KERIO_CONSTANTS,
  KERIO_ERROR_CODES,
} from '../constants/kerio.constants';

export class ExchangeConnectionService {
  private service?: ews.ExchangeService;
  private config?: KerioExchangeBaseConfig;
  private metrics: ExchangeMetrics = {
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

  constructor(private readonly logger: PluginLogger) {}

  async initialize(config: KerioExchangeBaseConfig): Promise<void> {
    this.config = config;

    try {
      this.metrics.connectionAttempts++;

      this.service = new ews.ExchangeService(ews.ExchangeVersion.Exchange2010);

      this.service.Credentials = new ews.WebCredentials(
        config.username,
        config.password,
      );

      const normalizedUrl = config.serverUrl.endsWith('/EWS/Exchange.asmx')
        ? config.serverUrl
        : `${config.serverUrl}/EWS/Exchange.asmx`;

      this.service.Url = new ews.Uri(normalizedUrl);

      if (config.timeout) {
        this.service.Timeout = config.timeout;
      }

      if (config.customUserAgent) {
        this.service.UserAgent = config.customUserAgent;
      }

      await this.testConnection();

      this.metrics.lastConnectionAt = new Date();
      this.metrics.lastConnectionError = undefined;

      this.logger.info('Exchange connection initialized successfully', {
        serverUrl: normalizedUrl,
        username: config.username,
      });
    } catch (error) {
      this.metrics.connectionFailures++;
      this.metrics.lastConnectionError = error.message;

      this.logger.error('Failed to initialize Exchange connection', error, {
        serverUrl: config.serverUrl,
        username: config.username,
      });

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

      const mailbox = new ews.Mailbox(this.config.username);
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

      this.logger.debug('Connection test successful', { responseTime });

      return true;
    } catch (error) {
      this.metrics.connectionFailures++;
      this.metrics.lastConnectionError = error.message;

      this.logger.error('Connection test failed', error);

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

  getConfig(): KerioExchangeBaseConfig {
    if (!this.config) {
      throw new Error('Config not available. Call initialize() first.');
    }
    return this.config;
  }

  getMetrics(): ExchangeMetrics {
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
    operation: keyof ExchangeMetrics['operationCounts'],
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
    this.logger.info('Cleaning up Exchange connection');
    this.service = undefined;
    this.config = undefined;
    return Promise.resolve();
  }

  isInitialized(): boolean {
    return !!this.service && !!this.config;
  }

  /**
   * Set EWS impersonation for a specific mailbox.
   *
   * IMPORTANT: This method is currently NOT USED by the plugin.
   * The plugin uses delegate access instead (explicit mailbox in FolderId).
   *
   * Two approaches for accessing another user's mailbox in EWS:
   * 1. IMPERSONATION (this method):
   *    - Requires: ApplicationImpersonation role on the authenticated account
   *    - Usage: Set impersonation, then use default FolderId (no mailbox specified)
   *    - Example: service.ImpersonatedUserId = ...; folderId = new FolderId(Calendar);
   *
   * 2. DELEGATE ACCESS (current approach):
   *    - Requires: Delegate permissions on each target mailbox
   *    - Usage: Specify mailbox explicitly in FolderId
   *    - Example: folderId = new FolderId(Calendar, new Mailbox(targetEmail));
   *
   * DO NOT MIX BOTH APPROACHES - this can cause duplicate operations.
   *
   * @param targetMailbox - Email address of the mailbox to impersonate
   */
  setImpersonation(targetMailbox: string): void {
    if (!this.service) {
      throw new Error('Service not initialized. Call initialize() first.');
    }

    if (!this.config) {
      throw new Error('Config not available. Call initialize() first.');
    }

    if (targetMailbox && targetMailbox !== this.config.username) {
      this.service.ImpersonatedUserId = new ews.ImpersonatedUserId(
        ews.ConnectingIdType.SmtpAddress,
        targetMailbox,
      );
      this.logger.debug('Impersonation enabled', { targetMailbox });
    } else {
      this.logger.debug('No impersonation needed (accessing own mailbox)');
    }
  }

  clearImpersonation(): void {
    if (!this.service) {
      throw new Error('Service not initialized. Call initialize() first.');
    }

    this.logger.debug(
      'Impersonation clear requested (will be overridden on next setImpersonation call)',
    );
  }

  async executeWithRetry<T>(
    operation: () => Promise<T>,
    operationType: keyof ExchangeMetrics['operationCounts'],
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
          `Operation ${operationType} failed on attempt ${attempt + 1}/${retries + 1}. Retrying in ${backoffMs}ms`,
          { error: error.message },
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
