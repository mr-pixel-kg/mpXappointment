import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { consola } from 'consola';
import { defineNitroPlugin, useRuntimeConfig } from 'nitropack/runtime';

const logger = consola.withTag('booking:registry');

const HEARTBEAT_INTERVAL_MS = 30_000;
const REGISTER_RETRY_DELAY_MS = 5_000;
const REGISTER_MAX_RETRIES = 3;
const REGISTER_BACKGROUND_RETRY_MS = 60_000;
const INSTANCE_ID_FILE = join(tmpdir(), '.booking-registry-instance-id');

function getOrCreateInstanceId(): string {
  if (existsSync(INSTANCE_ID_FILE)) {
    const id = readFileSync(INSTANCE_ID_FILE, 'utf-8').trim();
    if (id) return id;
  }

  const id = randomUUID();
  try {
    writeFileSync(INSTANCE_ID_FILE, id, 'utf-8');
  } catch (error) {
    logger.warn('Failed to persist instance ID to disk:', error);
  }
  return id;
}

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

  const instanceId = getOrCreateInstanceId();
  const headers: Record<string, string> = {
    'X-Booking-Registry-Secret': config.bookingRegistrySecret as string,
    'Content-Type': 'application/json',
  };

  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  let backgroundRetryTimer: ReturnType<typeof setTimeout> | null = null;

  const register = async (retries = REGISTER_MAX_RETRIES): Promise<boolean> => {
    const body = {
      instanceId,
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
        logger.success('Registered instance', instanceId);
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
    try {
      await globalThis.$fetch(`${apiBaseUrl}/booking-registry/heartbeat`, {
        method: 'POST',
        headers,
        body: { instanceId },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      logger.warn('Heartbeat failed:', message);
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
        body: { instanceId },
      });
      logger.success('Deregistered instance', instanceId);
    } catch (error) {
      logger.warn('Deregistration failed:', error);
    }
  };

  attemptRegistration();

  nitroApp.hooks.hook('close', deregister);
});
