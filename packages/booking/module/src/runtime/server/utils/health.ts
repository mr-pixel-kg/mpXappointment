import { useNitroApp } from 'nitropack/runtime';

export type HealthCheckStatus = 'ok' | 'error';
export type HealthStatus = 'ok' | 'degraded';

export interface HealthCheck {
  status: HealthCheckStatus;
  message?: string;
}

export interface HealthReport {
  status: HealthStatus;
  checks: Record<string, HealthCheck>;
}

const RENDER_PATH = '/_health/render';
const RENDER_MARKER = 'data-booking-health="ok"';
const CHECK_TIMEOUT_MS = 5000;

function withTimeout<T>(promise: Promise<T>, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`${label} timed out after ${CHECK_TIMEOUT_MS}ms`)),
      CHECK_TIMEOUT_MS,
    );
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function toError(error: unknown, fallback: string): HealthCheck {
  return { status: 'error', message: error instanceof Error ? error.message : fallback };
}

async function checkApi(apiBaseUrl: string): Promise<HealthCheck> {
  try {
    await globalThis.$fetch(`${apiBaseUrl}/health/liveness`, { timeout: CHECK_TIMEOUT_MS });
    return { status: 'ok' };
  } catch (error: unknown) {
    return toError(error, 'API unreachable');
  }
}

async function checkRender(): Promise<HealthCheck> {
  try {
    const response = await withTimeout(
      useNitroApp().localFetch(RENDER_PATH, { headers: { accept: 'text/html' } }),
      'Page render',
    );
    if (response.status !== 200) {
      return { status: 'error', message: `Page render returned HTTP ${response.status}` };
    }
    const html = await response.text();
    if (!html.includes(RENDER_MARKER)) {
      return { status: 'error', message: 'Page render returned incomplete HTML' };
    }
    return { status: 'ok' };
  } catch (error: unknown) {
    return toError(error, 'Page render failed');
  }
}

export async function runHealthChecks(apiBaseUrl: string): Promise<HealthReport> {
  const [api, render] = await Promise.all([checkApi(apiBaseUrl), checkRender()]);
  const checks = { api, render };
  const allOk = Object.values(checks).every((check) => check.status === 'ok');

  return { status: allOk ? 'ok' : 'degraded', checks };
}
