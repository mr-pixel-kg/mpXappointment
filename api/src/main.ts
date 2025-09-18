import './metrics/sentry.instrument';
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
import { MailProviderType } from '@/mail/providers/mail-provider.interface';
import axios from 'axios';

async function server() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.set('trust proxy', 'loopback');
  app.useStaticAssets(
    join(__dirname, '..', 'src', 'mail', 'templates', 'assets'),
    {
      prefix: '/assets/mail',
    },
  );
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  const configService = app.get(ConfigService);
  const corsOrigin: string = configService.getOrThrow('api.web_url');
  const apiUrl: string = configService.getOrThrow('api.base_url');
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  const config = new DocumentBuilder()
    .setTitle('mpXappointment API')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      'token',
    )
    .addServer(apiUrl)
    .build();

  app.enableCors({
    origin: corsOrigin,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders:
      'Content-Type,Authorization,Accept,Origin,X-Requested-With,Key',
    credentials: true,
  });
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('doc', app, document, {
    jsonDocumentUrl: 'doc.json',
    yamlDocumentUrl: 'doc.yaml',
    swaggerOptions: {
      persistAuthorization: true,
    },
  });
  const port: number = configService.getOrThrow('api.port');

  await app.listen(port);

  return app;
}

server()
  .then((app) => {
    const configService = app.get(ConfigService);
    const base_url = configService.get<string>('api.base_url');
    const env = configService.get<string>('api.env');
    const mail_smtp_host = configService.get<string>('mail.config.host');
    const mailpit_port = configService.get<string>('MAILPIT_WEB_PORT');
    const mail_type = configService.get<MailProviderType>('mail.type');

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
    console.log(chalk.grey('⚙️ API: ') + `    ${base_url}`);
    console.log(chalk.grey('📄 DOC: ') + `    ${base_url}/doc`);
    if (mailpit_port && mail_smtp_host && mail_type === 'smtp') {
      const mailpitUrl = `http://${mail_smtp_host}:${mailpit_port}`;

      axios
        .get(mailpitUrl)
        .then(() => {
          console.log(
            chalk.grey('📧 MAILPIT: ') + mailpitUrl + chalk.green(' ✓'),
          );
          console.log(
            chalk.grey('🚀 ') + chalk.green('Server startup successful!'),
          );
        })
        .catch(() => {
          console.log(
            chalk.grey('📧 MAILPIT: ') +
              mailpitUrl +
              chalk.yellow(' (unreachable)'),
          );
          console.log(
            chalk.grey('🚀 ') + chalk.green('Server startup successful!'),
          );
        });
    } else {
      console.log(
        chalk.grey('🚀 ') + chalk.green('Server startup successful!'),
      );
    }
  })
  .catch((err) => {
    console.error(chalk.red('❌ Server startup failed:'), err);
    process.exit(1);
  });
