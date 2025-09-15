import { ConfigService, registerAs } from '@nestjs/config';

export default registerAs('minio', () => {
  const configService = new ConfigService();

  return {
    endPoint: configService.get<number>('MINIO_ENDPOINT'),
    port: configService.get<string>('MINIO_PORT'),
    rootUser: configService.get<string>('MINIO_ROOT_USER'),
    rootPassword: configService.get<string>('MINIO_ROOT_PASSWORD'),
    useSSL: configService.get<string>('MINIO_USE_SSL') === 'true',
    bucket: configService.get<string>('MINIO_BUCKET_NAME'),
  };
});
