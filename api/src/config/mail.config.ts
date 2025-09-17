import { ConfigService, registerAs } from '@nestjs/config';
import { MailProviderType } from '@/mail/providers/mail-provider.interface';
import { MailgunConfig } from '@/mail/providers/mailgun.provider';
import { SmtpConfig } from '@/mail/providers/smtp.provider';
import { MailAddress } from '@/mail/types/mail.types';

export interface MailConfig {
  type: MailProviderType;
  config: MailgunConfig | SmtpConfig;
  defaults: {
    from: MailAddress;
    replyTo?: string;
  };
  template: {
    dir: string;
    adapter: string;
    caching: boolean;
    options: {
      strict: boolean;
    };
  };
}

export default registerAs('mail', (): MailConfig => {
  const configService = new ConfigService();
  const type = configService.get<MailProviderType>(
    'API_MAIL_PROVIDER',
    'mailgun',
  );

  const defaults = {
    from: {
      name: configService.get<string>('API_MAIL_FROM_NAME', 'mpXappointment'),
      email: configService.get<string>('API_MAIL_FROM_ADDRESS')!,
    },
    replyTo:
      configService.get<string>('API_MAIL_REPLY_TO') ||
      configService.get<string>('API_MAIL_FROM_ADDRESS'),
  };

  const template = {
    dir: configService.get<string>(
      'API_MAIL_TEMPLATE_DIR',
      'src/mail/templates',
    ),
    adapter: 'handlebars',
    caching: configService.get<string>('API_MAIL_TEMPLATE_CACHING') !== 'false',
    options: {
      strict: true,
    },
  };

  switch (type) {
    case 'mailgun':
      return {
        type,
        config: {
          apiKey: configService.get<string>('API_MAILGUN_API_KEY')!,
          domain: configService.get<string>('API_MAILGUN_DOMAIN')!,
          host: configService.get<string>(
            'API_MAILGUN_HOST',
            'api.eu.mailgun.net',
          ),
          defaults: {
            from: defaults.from,
          },
        },
        defaults,
        template,
      };

    case 'smtp':
      return {
        type,
        config: {
          host: configService.get<string>('API_SMTP_HOST')!,
          port: configService.get<number>('API_SMTP_PORT', 587),
          secure: configService.get<string>('API_SMTP_SECURE') === 'true',
          auth: (() => {
            const user = configService.get<string>('API_SMTP_USER');
            const pass = configService.get<string>('API_SMTP_PASS');
            return user && pass ? { user, pass } : undefined;
          })(),
          tls: {
            rejectUnauthorized:
              configService.get<string>('API_SMTP_TLS_REJECT_UNAUTHORIZED') !==
              'false',
          },
          defaults: {
            from: defaults.from,
          },
        },
        defaults,
        template,
      };
  }
});
