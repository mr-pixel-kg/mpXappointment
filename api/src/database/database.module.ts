import { Module, Logger } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { join } from 'path';
import * as dns from 'dns';
import { promisify } from 'util';
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => {
        const logger = new Logger('DatabaseModule');
        const lookupAsync = promisify(dns.lookup);

        const host = configService.get<string>('database.host');
        const port = parseInt(
          configService.get<string>('database.port') || '5432',
          10,
        );
        const username = configService.get<string>('database.username');
        const password = configService.get<string>('database.password');
        const database = configService.get<string>('database.name');
        const synchronize = configService.get<boolean>('database.synchronize');
        const logging = configService.get<boolean>('database.logging');

        logger.log('=== DATABASE CONNECTION DEBUG ===');
        logger.log(`Environment Variables:`);
        logger.log(`- DATABASE_HOST: ${process.env.DATABASE_HOST}`);
        logger.log(`- DATABASE_PORT: ${process.env.DATABASE_PORT}`);
        logger.log(`- DATABASE_USERNAME: ${process.env.DATABASE_USERNAME}`);
        logger.log(`- DATABASE_PASSWORD: ${process.env.DATABASE_PASSWORD ? '[SET]' : '[NOT SET]'}`);
        logger.log(`- DATABASE_NAME: ${process.env.DATABASE_NAME}`);

        logger.log(`Configuration Service Values:`);
        logger.log(`- Host: ${host}`);
        logger.log(`- Port: ${port}`);
        logger.log(`- Username: ${username}`);
        logger.log(`- Password: ${password ? '[MASKED]' : '[NOT SET]'}`);
        logger.log(`- Database: ${database}`);
        logger.log(`- Synchronize: ${synchronize}`);
        logger.log(`- Logging: ${logging}`);

        const connectionUrl = `postgres://${username}:${password ? '[MASKED]' : '[NO_PASSWORD]'}@${host}:${port}/${database}`;
        logger.log(`Connection URL: ${connectionUrl}`);

        if (host) {
          try {
            logger.log(`Attempting DNS resolution for host: ${host}`);
            const result = await lookupAsync(host);
            logger.log(`DNS resolution successful: ${host} -> ${result.address} (${result.family})`);
          } catch (error) {
            logger.error(`DNS resolution failed for host: ${host}`);
            logger.error(`DNS Error: ${error.message}`);
          }
        }

        const config = {
          type: 'postgres' as const,
          host,
          port,
          username,
          password,
          database,
          synchronize,
          logging,
          autoLoadEntities: true,
          entities: [__dirname + '/src/modules/**/*.entity{.ts,.js}'],
          migrations: [
            join(__dirname, '/../', 'database/migrations/**/*{.ts,.js}'),
          ],
          migrationsRun: !synchronize,
          extra: {
            connectionTimeoutMillis: 10000,
            idleTimeoutMillis: 30000,
            max: 10,
          },
        };

        logger.log('TypeORM configuration created, attempting connection...');
        return config;
      },
      inject: [ConfigService],
    }),
  ],
})
export class DatabaseModule {}
