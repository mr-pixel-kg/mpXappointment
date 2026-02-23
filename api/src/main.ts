process.env.DOTENV_CONFIG_QUIET = 'true';

import { Logger, LogLevel, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder } from '@nestjs/swagger';
import { apiReference } from '@scalar/nestjs-api-reference';
import { useContainer } from 'class-validator';
import type { Request, Response } from 'express';
import { dump as yamlDump } from 'js-yaml';

import { AppModule } from './app.module';
import { createRbacSwaggerDocument } from './common/swagger';
import type { AppConfig, LogLevel as AppLogLevel } from './config/app.config';
import type { SwaggerConfig } from './config/swagger.config';

import * as packageJson from '../package.json';

function getLogLevels(level: AppLogLevel): LogLevel[] {
  const levels: LogLevel[] = ['error', 'warn', 'log', 'debug', 'verbose'];
  const index = levels.indexOf(level);
  return levels.slice(0, index + 1);
}

async function bootstrap() {
  const logLevel = (process.env.API_LOG_LEVEL as AppLogLevel) || 'log';

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: getLogLevels(logLevel),
  });

  useContainer(app.select(AppModule), { fallbackOnErrors: true });

  app.enableShutdownHooks();

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidUnknownValues: true,
    }),
  );

  const configService = app.get(ConfigService);
  const appConfig = configService.getOrThrow<AppConfig>('app');

  app.enableCors({
    origin: true,
    methods: '*',
    allowedHeaders: '*',
    exposedHeaders: ['Content-Disposition'],
    credentials: true,
  });

  const swaggerConfig = configService.getOrThrow<SwaggerConfig>('swagger');

  if (swaggerConfig.API_SWAGGER_ENABLED) {
    const config = new DocumentBuilder()
      .setTitle('mpXappointment API')
      .setVersion(packageJson.version)
      .addBearerAuth(
        {
          description: 'Used for refreshing the access_token',
          name: 'refresh_token',
          type: 'http',
        },
        'refresh_token',
      )
      .addBearerAuth(
        {
          description: 'Used to access as user',
          name: 'access_token',
          type: 'http',
        },
        'access_token',
      )
      .setLicense('MIT', 'https://github.com/mr-pixel-kg/mpxappointment')
      .setContact('Sebastian Stepper', '', 'sebastian-stepper@gmx.de')
      .build();

    const document = createRbacSwaggerDocument(app, config, {
      rbacOptions: {
        includeInDescription: true,
      },
    });

    app.use(`/${swaggerConfig.API_SWAGGER_PATH}.json`, (_req: Request, res: Response) => {
      res.json(document);
    });

    app.use(`/${swaggerConfig.API_SWAGGER_PATH}.yaml`, (_req: Request, res: Response) => {
      res.setHeader('Content-Type', 'text/yaml');
      res.send(yamlDump(document));
    });

    app.use(
      `/${swaggerConfig.API_SWAGGER_PATH}`,
      apiReference({
        theme: 'purple',
        layout: 'modern',
        metaData: {
          title: 'mpXappointment API',
          description: 'mpXappointment API Documentation',
        },
        hideClientButton: true,
        showSidebar: true,
        operationTitleSource: 'summary',
        persistAuth: true,
        isEditable: true,
        isLoading: true,
        showDeveloperTools: 'never',
        hideModels: true,
        documentDownloadType: 'both',
        hideTestRequestButton: false,
        hideSearch: false,
        showOperationId: false,
        hideDarkModeToggle: false,
        withDefaultFonts: true,
        defaultOpenAllTags: false,
        expandAllModelSections: false,
        expandAllResponses: false,
        orderSchemaPropertiesBy: 'alpha',
        orderRequiredPropertiesFirst: true,
        content: document,
      }),
    );

    Logger.log(
      `API documentation available at: http://localhost:${appConfig.API_PORT}/${swaggerConfig.API_SWAGGER_PATH}`,
      'Bootstrap',
    );
  }

  const port = appConfig.API_PORT;

  Logger.log(`Starting mpXappointment API on port ${port}`, 'Bootstrap');
  Logger.log(`Version: ${packageJson.version}`, 'Bootstrap');

  await app.listen(port, '0.0.0.0');

  Logger.log(`Application is running on: ${await app.getUrl()}`, 'Bootstrap');
}

void bootstrap();
