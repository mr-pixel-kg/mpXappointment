import { ConfigService, registerAs } from '@nestjs/config';

export default registerAs('sentry', () => {
  const configService = new ConfigService();

  return {
    dsn: configService.get<string>('API_SENTRY_DSN'),
    environment: configService.get<string>(
      'API_SENTRY_ENVIRONMENT',
      'development',
    ),
    tracesSampleRate: configService.get<number>(
      'API_SENTRY_TRACES_SAMPLE_RATE',
      1.0,
    ),
    profilesSampleRate: configService.get<number>(
      'API_SENTRY_PROFILES_SAMPLE_RATE',
      1.0,
    ),
  };
});
