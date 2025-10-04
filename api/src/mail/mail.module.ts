import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigType } from '@nestjs/config';
import { MailerModule } from '@nestjs-modules/mailer';
import { HandlebarsAdapter } from '@nestjs-modules/mailer/dist/adapters/handlebars.adapter';
import { join } from 'path';
import mailConfig from '@/config/mail.config';
import { MailService } from './mail.service';
import { MailController } from './mail.controller';
import { createSmtpTransport } from './transports/smtp.transport';
import { createMailgunTransport } from './transports/mailgun.transport';

@Global()
@Module({})
export class MailModule {
  static forRoot() {
    const config = mailConfig();
    return {
      module: MailModule,
      imports: [
        ConfigModule.forFeature(mailConfig),
        MailerModule.forRootAsync({
          imports: [ConfigModule.forFeature(mailConfig)],
          inject: [mailConfig.KEY],
          useFactory: (config: ConfigType<typeof mailConfig>) => {
            let transport: any;

            if (config.provider === 'smtp') {
              transport = createSmtpTransport(config.smtp!);
            } else if (config.provider === 'mailgun') {
              transport = createMailgunTransport(config.mailgun!);
            } else {
              throw new Error(`Unsupported mail provider`);
            }

            return {
              transport,
              defaults: {
                from: `"${config.defaults.from.name}" <${config.defaults.from.email}>`,
              },
              template: {
                dir: join(__dirname, 'templates'),
                adapter: new HandlebarsAdapter(),
                options: {
                  strict: false,
                },
              },
              options: {
                partials: {
                  dir: join(__dirname, 'templates', 'layouts'),
                  options: {
                    strict: false,
                  },
                },
              },
            };
          },
        }),
      ],
      controllers: config.templateDev ? [MailController] : [],
      providers: [MailService],
      exports: [MailService],
    };
  }
}
