import * as Sentry from '@sentry/nestjs';
import { nodeProfilingIntegration } from '@sentry/profiling-node';
import sentryConfig from '@/config/sentry.config';

// Get configuration from the global config system
const config = sentryConfig();

// Only initialize Sentry if DSN is provided
if (config.dsn) {
  Sentry.init({
    dsn: config.dsn,
    environment: config.environment,
    integrations: [nodeProfilingIntegration()],
    tracesSampleRate: config.tracesSampleRate,
    profilesSampleRate: config.profilesSampleRate,
  });
}
