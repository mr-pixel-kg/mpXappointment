import { ConfigService, registerAs } from '@nestjs/config';

export default registerAs('api', () => {
  const configService = new ConfigService();

  return {
    port: configService.get<string>('API_PORT'),
    env: configService.get<string>('API_NODE_ENV'),
    base_url: configService.get<string>('API_BASE_URL'),
    web_url: configService.get<string>('API_WEB_URL'),
  };
});
