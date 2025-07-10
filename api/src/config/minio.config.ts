import { ConfigService, registerAs } from '@nestjs/config';

export default registerAs('minio', () => {
  const configService = new ConfigService();

  return {
    endPoint: configService.get<number>('MINIO_ENDPOINT'),
    port: configService.get<string>('MINIO_PORT'),
    accessKey: configService.get<string>('MINIO_ACCESS_KEY'),
    secretKey: configService.get<string>('MINIO_SECRET_KEY'),
    useSSL: configService.get<string>('MINIO_USE_SSL') === 'true',
    bucket: configService.get<string>('MINIO_BUCKET_NAME'),
  };
});
