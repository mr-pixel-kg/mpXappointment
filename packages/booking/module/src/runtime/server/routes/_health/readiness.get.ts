import { defineEventHandler, setResponseStatus } from 'h3';
import { useRuntimeConfig } from 'nitropack/runtime';

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event);
  const apiBaseUrl = config.apiBaseUrl as string;

  const checks: Record<string, { status: string; message?: string }> = {};

  try {
    await globalThis.$fetch(`${apiBaseUrl}/health/liveness`, { timeout: 3000 });
    checks.api = { status: 'ok' };
  } catch (error: unknown) {
    checks.api = {
      status: 'error',
      message: error instanceof Error ? error.message : 'API unreachable',
    };
  }

  const allOk = Object.values(checks).every((c) => c.status === 'ok');

  setResponseStatus(event, allOk ? 200 : 503);

  return {
    status: allOk ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    checks,
  };
});
