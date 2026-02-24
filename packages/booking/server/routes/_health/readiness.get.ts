export default defineEventHandler(async (event) => {
  const { apiBaseUrl } = useRuntimeConfig();

  const checks: Record<string, { status: string; message?: string }> = {};

  try {
    await $fetch(`${apiBaseUrl}/health/liveness`, { timeout: 3000 });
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
