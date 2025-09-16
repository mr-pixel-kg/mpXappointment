import { registerAs } from '@nestjs/config';
import { ConfigService } from '@nestjs/config';

export default registerAs('jwt', () => {
  const configService = new ConfigService();

  return {
    secret: configService.get<string>('API_JWT_SECRET'),
    expiresIn: configService.get<string>('API_JWT_EXPIRES_IN'),
  };
});
