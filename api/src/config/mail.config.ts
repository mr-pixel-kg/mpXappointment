import { ConfigService, registerAs } from '@nestjs/config';
import { SmtpConfig } from '@/mail/transports/smtp.transport';
import { MailgunConfig } from '@/mail/transports/mailgun.transport';

export type MailProviderType = 'smtp' | 'mailgun';

export interface MailConfig {
  provider: MailProviderType;
  smtp?: SmtpConfig;
  mailgun?: MailgunConfig;
  templateDev: boolean;
  defaultLocale: string;
  defaults: {
    from: {
      name: string;
      email: string;
    };
  };
}

export default registerAs('mail', (): MailConfig => {
  const configService = new ConfigService();
  const provider = configService.get<MailProviderType>(
    'API_MAIL_PROVIDER',
    'smtp',
  );

  const defaults = {
    from: {
      name: configService.get<string>('API_MAIL_FROM_NAME', 'mpXappointment'),
      email: configService.get<string>(
        'API_MAIL_FROM_ADDRESS',
        'noreply@example.com',
      ),
    },
  };

  const templateDev =
    configService.get<string>('API_MAIL_TEMPLATE_DEV') === 'true';

  const defaultLocale = configService.get<string>(
    'API_MAIL_DEFAULT_LOCALE',
    'en',
  );

  const config: MailConfig = {
    provider,
    templateDev,
    defaultLocale,
    defaults,
  };

  if (provider === 'smtp') {
    const host = configService.get<string>('API_SMTP_HOST');
    const port = configService.get<number>('API_SMTP_PORT', 587);
    const secure = configService.get<string>('API_SMTP_SECURE') === 'true';
    const user = configService.get<string>('API_SMTP_USER');
    const pass = configService.get<string>('API_SMTP_PASS');

    if (!host) {
      throw new Error('API_SMTP_HOST is required when using SMTP provider');
    }

    config.smtp = {
      host,
      port,
      secure,
      auth: user && pass ? { user, pass } : undefined,
    };
  } else if (provider === 'mailgun') {
    const apiKey = configService.get<string>('API_MAILGUN_API_KEY');
    const domain = configService.get<string>('API_MAILGUN_DOMAIN');
    const host = configService.get<string>(
      'API_MAILGUN_HOST',
      'api.eu.mailgun.net',
    );

    if (!apiKey) {
      throw new Error(
        'API_MAILGUN_API_KEY is required when using Mailgun provider',
      );
    }
    if (!domain) {
      throw new Error(
        'API_MAILGUN_DOMAIN is required when using Mailgun provider',
      );
    }

    config.mailgun = {
      apiKey,
      domain,
      host,
    };
  } else {
    throw new Error(`Unsupported mail provider`);
  }

  return config;
});
