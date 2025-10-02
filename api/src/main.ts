import 'reflect-metadata';
import './metrics/sentry.instrument';

import { NestFactory, Reflector } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { pastel } from 'gradient-string';
import chalk from 'chalk';
import figlet from 'figlet';
import { ClassSerializerInterceptor, ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { MailProviderType } from '@/mail/providers/mail-provider.interface';
import axios from 'axios';
import * as packageJson from '../package.json';

async function createApp() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);

  // configur app settings
  app.set('trust proxy', 'loopback');
  app.useStaticAssets(
    join(__dirname, '..', 'src', 'mail', 'templates', 'assets'),
    {
      prefix: '/assets/mail',
    },
  );

  // Global pipes and interceptors
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  // cors config
  const corsOrigin = configService.getOrThrow<string>('api.web_url');
  app.enableCors({
    origin: corsOrigin,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders:
      'Content-Type,Authorization,Accept,Origin,X-Requested-With,Key',
    credentials: true,
  });

  // swagger
  const apiUrl = configService.getOrThrow<string>('api.base_url');
  const swaggerConfig = new DocumentBuilder()
    .setTitle('mpXappointment API')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      'token',
    )
    .addServer(apiUrl)
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('doc', app, document, {
    jsonDocumentUrl: 'doc.json',
    yamlDocumentUrl: 'doc.yaml',
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  return app;
}

async function checkMailpitStatus(mailpitUrl: string): Promise<boolean> {
  try {
    await axios.get(mailpitUrl, { timeout: 3000 });
    return true;
  } catch {
    return false;
  }
}

function logStartupInfo(configService: ConfigService) {
  const baseUrl = configService.get<string>('api.base_url');
  const env = configService.get<string>('api.env');
  const version = packageJson.version || 'unknown';

  console.log(
    pastel.multiline(
      figlet.textSync('mpXappointment', {
        font: 'Slant',
      }),
    ),
  );

  if (env !== 'production') {
    console.log(
      chalk.yellow('🚧 Warning: Server is running in development mode!'),
    );
  }

  console.log();
  console.log(chalk.grey('📦  VERSION:  ') + chalk.cyan(version));
  console.log(chalk.grey('⚙️  API:      ') + baseUrl);
  console.log(chalk.grey('📄  DOC:      ') + `${baseUrl}/doc`);
}

async function logMailpitStatus(configService: ConfigService) {
  const mailSmtpHost = configService.get<string>('mail.config.host');
  const mailpitPort = configService.get<string>('MAILPIT_WEB_PORT');
  const mailType = configService.get<MailProviderType>('mail.type');

  if (mailpitPort && mailSmtpHost && mailType === 'smtp') {
    const mailpitUrl = `http://${mailSmtpHost}:${mailpitPort}`;
    const isReachable = await checkMailpitStatus(mailpitUrl);

    const status = isReachable
      ? chalk.green(' ✓')
      : chalk.yellow(' (unreachable)');

    console.log(chalk.grey('📧  MAILPIT:  ') + mailpitUrl + status);
  }
}

async function bootstrap() {
  let app: NestExpressApplication;

  try {
    app = await createApp();
    const configService = app.get(ConfigService);
    const port = configService.getOrThrow<number>('api.port');

    await app.listen(port);

    logStartupInfo(configService);
    await logMailpitStatus(configService);
    console.log(chalk.grey('🚀 ') + chalk.green('Server startup successful!'));

    let isShuttingDown = false;

    const shutdown = async (signal: string) => {
      if (isShuttingDown) {
        console.log(chalk.yellow(`Already shutting down, ignoring ${signal}`));
        return;
      }

      isShuttingDown = true;
      console.log(
        chalk.yellow(`\n${signal} received, shutting down gracefully...`),
      );

      const forceShutdownTimeout = setTimeout(() => {
        console.error(chalk.red('Graceful shutdown timeout, forcing exit'));
        process.exit(1);
      }, 30000);

      try {
        app.enableShutdownHooks();

        await app.close();
        clearTimeout(forceShutdownTimeout);
        console.log(chalk.green('✓ Application closed successfully'));
        process.exit(0);
      } catch (error) {
        clearTimeout(forceShutdownTimeout);
        console.error(chalk.red('Error during shutdown:'), error);
        process.exit(1);
      }
    };

    process.on('SIGTERM', () => {
      shutdown('SIGTERM').catch(console.error);
    });
    process.on('SIGINT', () => {
      shutdown('SIGINT').catch(console.error);
    });
    process.on('SIGHUP', () => {
      shutdown('SIGHUP').catch(console.error);
    });

    process.on('uncaughtException', (error) => {
      console.error(chalk.red('Uncaught Exception:'), error);
      shutdown('uncaughtException').catch(console.error);
    });

    process.on('unhandledRejection', (reason) => {
      console.error(chalk.red('Unhandled Rejection:'), reason);
      shutdown('unhandledRejection').catch(console.error);
    });
  } catch (error) {
    console.error(chalk.red('❌ Server startup failed:'), error);
    process.exit(1);
  }
}

bootstrap().catch((error) => {
  console.error(chalk.red('Unexpected error during bootstrap:'), error);
  process.exit(1);
});
