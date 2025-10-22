import { Global, Module, OnModuleInit } from '@nestjs/common';
import { PinoLogger, InjectPinoLogger } from 'nestjs-pino';
import { ConfigModule, ConfigType } from '@nestjs/config';
import { MailerModule } from '@nestjs-modules/mailer';
import { HandlebarsAdapter } from '@nestjs-modules/mailer/dist/adapters/handlebars.adapter';
import { I18nService } from 'nestjs-i18n';
import { join } from 'path';
import mailConfig from '@/config/mail.config';
import { MailService } from './mail.service';
import { MailController } from './mail.controller';
import { createSmtpTransport } from './transports/smtp.transport';
import { createMailgunTransport } from './transports/mailgun.transport';

@Global()
@Module({})
export class MailModule implements OnModuleInit {
  private static transportInstance: any;

  constructor(
    @InjectPinoLogger(MailModule.name)
    private readonly logger: PinoLogger,
  ) {}

  async onModuleInit() {
    if (
      MailModule.transportInstance &&
      typeof MailModule.transportInstance.verify === 'function'
    ) {
      const transporterName = MailModule.transportInstance.name || 'Unknown';
      this.logger.info(`Initializing ${transporterName} mail transporter`);

      try {
        this.logger.info('Verifying mail transporter configuration');
        await MailModule.transportInstance.verify();
        this.logger.info(
          'Mail transporter configuration verified successfully',
        );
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
          inject: [mailConfig.KEY, I18nService],
          useFactory: (
            config: ConfigType<typeof mailConfig>,
            i18n: I18nService,
          ) => {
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
                adapter: new HandlebarsAdapter({
                  t: i18n.hbsHelper,
                }),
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
