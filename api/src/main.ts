import './tracing';

import 'reflect-metadata';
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
import { Logger } from 'nestjs-pino';

async function createApp() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });
  app.useLogger(app.get(Logger));
  const configService = app.get(ConfigService);

  app.set('trust proxy', 'loopback');

  app.useStaticAssets(
    join(__dirname, '..', 'src', 'mail', 'templates', 'assets'),
    {
      prefix: '/assets/mail',
    },
  );

  app.useStaticAssets(join(__dirname, 'plugin-system', 'plugins'), {
    prefix: '/assets/plugins',
  });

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

function logStartupInfo(configService: ConfigService) {
  const baseUrl = configService.get<string>('api.base_url');
  const env = configService.get<string>('api.env');
  const version = configService.get<string>('api.version', 'unknown');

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

  const semverPattern = /^\d+\.\d+\.\d+/;
  const versionDisplay = semverPattern.test(version) ? `v${version}` : version;

  console.log();
  console.log(chalk.grey('⚙️  API:  ') + baseUrl);
  console.log(chalk.grey('📄  DOC:  ') + `${baseUrl}/doc`);
  console.log(chalk.grey('🏷️  VER:  ') + versionDisplay);
}
async function bootstrap() {
  const app = await createApp();
  const configService = app.get(ConfigService);
  const logger = app.get(Logger);
  const port = configService.getOrThrow<number>('api.port');

  const runSeeds = configService.get<boolean>('api.run_seeds', false);
  if (runSeeds) {
    try {
      const { SeedRunnerService } = await import(
        './database/seeds/seed-runner.service'
      );
      const seedRunner = app.get(SeedRunnerService);
      await seedRunner.runAll();
    } catch (error) {
      logger.error('Failed to run seeds', error);
      console.error(chalk.red('Failed to run seeds:'), error);
    }
  }

  await app.listen(port);

  logStartupInfo(configService);
  console.log(chalk.grey('🚀 ') + chalk.green('Server startup successful!'));
}

bootstrap().catch((error) => {
  console.error(chalk.red('Unexpected error during bootstrap:'), error);
  process.exit(1);
});
