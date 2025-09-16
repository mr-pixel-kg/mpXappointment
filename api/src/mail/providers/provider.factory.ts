import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IMailProvider, MailProviderType } from './mail-provider.interface';
import { MailgunProvider, MailgunConfig } from './mailgun.provider';
import { SmtpProvider, SmtpConfig } from './smtp.provider';
import { MailAddress } from '../types/mail.types';

@Injectable()
export class MailProviderFactory {
  private readonly logger = new Logger(MailProviderFactory.name);

  constructor(private readonly configService: ConfigService) {}

  create(): IMailProvider {
    const providerType = this.configService.get<MailProviderType>(
      'mail.provider',
      'mailgun',
    );

    this.logger.log(`Creating mail provider: ${providerType}`);

    switch (providerType) {
      case 'mailgun':
        return this.createMailgunProvider();
      case 'smtp':
        return this.createSmtpProvider();
      default:
        throw new Error(
          `Unknown mail provider type: ${providerType as string}`,
        );
    }
  }

  private createMailgunProvider(): IMailProvider {
    const config: MailgunConfig = {
      apiKey: this.configService.getOrThrow<string>('mail.mailgun.apiKey'),
      domain: this.configService.getOrThrow<string>('mail.mailgun.domain'),
      host: this.configService.get<string>('mail.mailgun.host'),
      defaults: {
        from: this.getDefaultFrom(),
      },
    };

    return new MailgunProvider(config);
  }

  private createSmtpProvider(): IMailProvider {
    const config: SmtpConfig = {
      host: this.configService.getOrThrow<string>('mail.smtp.host'),
      port: this.configService.get<number>('mail.smtp.port', 587),
      secure: this.configService.get<boolean>('mail.smtp.secure', false),
      auth: this.getSmtpAuth(),
      tls: {
        rejectUnauthorized: this.configService.get<boolean>(
          'mail.smtp.tls.rejectUnauthorized',
          true,
        ),
      },
      defaults: {
        from: this.getDefaultFrom(),
      },
    };

    return new SmtpProvider(config);
  }

  private getSmtpAuth() {
    const user = this.configService.get<string>('mail.smtp.auth.user');
    const pass = this.configService.get<string>('mail.smtp.auth.pass');

    if (user && pass) {
      return { user, pass };
    }

    return undefined;
  }

  private getDefaultFrom(): MailAddress {
    return {
      name: this.configService.get<string>(
        'mail.defaults.from.name',
        'mpXappointment',
      ),
      email: this.configService.getOrThrow<string>(
        'mail.defaults.from.address',
      ),
    };
  }
}
