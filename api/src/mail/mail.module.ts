import { Global, Module, OnModuleInit, Logger, Inject } from '@nestjs/common';
import { ConfigModule, ConfigType } from '@nestjs/config';
import { MailerModule } from '@nestjs-modules/mailer';
import { HandlebarsAdapter } from '@nestjs-modules/mailer/dist/adapters/handlebars.adapter';
import { I18nService } from 'nestjs-i18n';
import { join } from 'path';
import * as Handlebars from 'handlebars';
import mailConfig from '@/config/mail.config';
import { MailService } from './mail.service';
import { MailController } from './mail.controller';
import { createSmtpTransport } from './transports/smtp.transport';
import { createMailgunTransport } from './transports/mailgun.transport';
import { registerHandlebarsI18nHelpers } from '@/i18n/handlebars-helpers';

@Global()
@Module({})
export class MailModule implements OnModuleInit {
  private static transportInstance: any;
  private readonly logger = new Logger(MailModule.name);

  constructor(@Inject(I18nService) private readonly i18nService: I18nService) {}

  async onModuleInit() {
    this.logger.log('Registering Handlebars i18n helpers');
    registerHandlebarsI18nHelpers(Handlebars, this.i18nService);

    if (
      MailModule.transportInstance &&
      typeof MailModule.transportInstance.verify === 'function'
    ) {
      const transporterName = MailModule.transportInstance.name || 'Unknown';
      this.logger.log(`Initializing ${transporterName} mail transporter`);

      try {
        this.logger.log('Verifying mail transporter configuration');
        await MailModule.transportInstance.verify();
        this.logger.log('Mail transporter configuration verified successfully');
      } catch (error) {
        this.logger.error('Mail transporter verification failed', error);
        throw new Error(
          `Mail transporter verification failed: ${error instanceof Error ? error.message : 'Unknown error'}. Please check your mail configuration.`,
        );
      }
    }
  }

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

            MailModule.transportInstance = transport;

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
