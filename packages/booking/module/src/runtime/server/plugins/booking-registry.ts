import { randomUUID } from 'node:crypto';
import { consola } from 'consola';
import { defineNitroPlugin, useRuntimeConfig } from 'nitropack/runtime';

import { runHealthChecks, type HealthStatus } from '../utils/health';

const logger = consola.withTag('booking:registry');

const HEARTBEAT_INTERVAL_MS = 30_000;
const REGISTER_RETRY_DELAY_MS = 10_000;
const REGISTER_MAX_RETRIES = 60;
const REGISTER_BACKGROUND_RETRY_MS = 120_000;

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default defineNitroPlugin((nitroApp) => {
  const config = useRuntimeConfig();

  if (!config.bookingRegistryEnabled || !config.bookingRegistrySecret) {
    return;
  }

  const apiBaseUrl = config.apiBaseUrl as string;
  if (!apiBaseUrl) {
    logger.warn('No apiBaseUrl configured, skipping registration');
    return;
  }

  const instanceId = (config.public as Record<string, unknown>).bookingInstanceId as string;
  if (!instanceId) {
    logger.warn('No bookingInstanceId configured, skipping registration');
    return;
  }

  const deploymentId = randomUUID();

  const headers: Record<string, string> = {
    'X-Booking-Registry-Secret': config.bookingRegistrySecret as string,
    'Content-Type': 'application/json',
  };

  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  let backgroundRetryTimer: ReturnType<typeof setTimeout> | null = null;
  let lastReportedStatus: HealthStatus = 'ok';

  const register = async (retries = REGISTER_MAX_RETRIES): Promise<boolean> => {
    const body = {
      instanceId,
      deploymentId,
      organizationSlug: (config.public as Record<string, unknown>).organizationSlug || undefined,
      instanceVersion: (config.public as Record<string, unknown>).appVersion || '0.0.0',
      bookingModuleVersion:
        (config.public as Record<string, unknown>).bookingModuleVersion || '0.0.0',
      baseUrl: (config.public as Record<string, unknown>).siteUrl || '',
    };

    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        await globalThis.$fetch(`${apiBaseUrl}/booking-registry/register`, {
          method: 'POST',
          headers,
          body,
        });
        logger.success('Registered instance', instanceId, '(deployment:', deploymentId + ')');
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        logger.warn(`Registration attempt ${attempt}/${retries} failed:`, message);

        if (attempt < retries) {
          await sleep(REGISTER_RETRY_DELAY_MS);
        }
      }
    }

    logger.error('Registration failed after all retries');
    return false;
  };

  const startHeartbeat = () => {
    if (!heartbeatTimer) {
      heartbeatTimer = setInterval(heartbeat, HEARTBEAT_INTERVAL_MS);
      void heartbeat();
    }
  };

  const attemptRegistration = () => {
    register().then((success) => {
      if (success) {
        startHeartbeat();
      } else {
        backgroundRetryTimer = setTimeout(attemptRegistration, REGISTER_BACKGROUND_RETRY_MS);
      }
    });
  };

  const heartbeat = async (): Promise<void> => {
    const report = await runHealthChecks(apiBaseUrl);

    if (report.status !== lastReportedStatus) {
      if (report.status === 'ok') {
        logger.success('Health checks passing again');
      } else {
        logger.error('Health checks failing:', JSON.stringify(report.checks));
      }
      lastReportedStatus = report.status;
    }

    try {
      await globalThis.$fetch(`${apiBaseUrl}/booking-registry/heartbeat`, {
        method: 'POST',
        headers,
        body: { instanceId, status: report.status, checks: report.checks },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      const is404 =
        error instanceof Error &&
        'statusCode' in error &&
        (error as { statusCode: number }).statusCode === 404;

      if (is404) {
        logger.warn('Heartbeat 404 — instance not found, re-registering...');
        register(1).then((success) => {
          if (success) {
            logger.success('Re-registered after heartbeat 404');
          }
        });
      } else {
        logger.warn('Heartbeat failed:', message);
      }
    }
  };

  const deregister = async (): Promise<void> => {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    if (backgroundRetryTimer) {
      clearTimeout(backgroundRetryTimer);
      backgroundRetryTimer = null;
    }

    try {
      await globalThis.$fetch(`${apiBaseUrl}/booking-registry/deregister`, {
        method: 'POST',
        headers,
        body: { instanceId, deploymentId },
      });
      logger.success('Deregistered instance', instanceId);
    } catch (error) {
      logger.warn('Deregistration failed:', error);
    }
  };

  attemptRegistration();

  nitroApp.hooks.hook('close', deregister);
});
