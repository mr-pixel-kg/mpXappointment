import { defineEventHandler, setResponseStatus } from 'h3';
import { useRuntimeConfig } from 'nitropack/runtime';

import { runHealthChecks } from '../../utils/health';

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event);
  const report = await runHealthChecks(config.apiBaseUrl as string);

  setResponseStatus(event, report.status === 'ok' ? 200 : 503);

  return {
    status: report.status,
    timestamp: new Date().toISOString(),
    checks: report.checks,
  };
});
