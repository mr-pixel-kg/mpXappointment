import * as dotenv from 'dotenv';
import { resolve } from 'path';
import Sentry, { nestIntegration } from '@sentry/nestjs';
import { nodeProfilingIntegration } from '@sentry/profiling-node';

dotenv.config({ path: resolve(process.cwd(), '../.env') });

const sentryDsn = process.env.API_SENTRY_DSN;
const environment = process.env.NODE_ENV || 'development';

Sentry.init({
  dsn: sentryDsn,
  environment,
  integrations: [nestIntegration(), nodeProfilingIntegration()],
  debug: process.env.API_SENTRY_DEBUG === 'true',
  tracesSampleRate: 1.0,
  profilesSampleRate: 1.0,
});
