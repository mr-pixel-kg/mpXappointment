import { Injectable, Logger, Inject } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { IMailProvider } from './mail-provider.interface';
import { MailgunProvider } from './mailgun.provider';
import { SmtpProvider } from './smtp.provider';
import mailConfig from '@/config/mail.config';

@Injectable()
export class MailProviderFactory {
  private readonly logger = new Logger(MailProviderFactory.name);

  constructor(
    @Inject(mailConfig.KEY)
    private readonly mailConfiguration: ConfigType<typeof mailConfig>,
  ) {}

  create(): IMailProvider {
    const providerType = this.mailConfiguration.type;

    this.logger.log(`Creating mail provider: ${providerType}`);

    switch (providerType) {
      case 'mailgun':
        return new MailgunProvider(this.mailConfiguration.config as any);
      case 'smtp':
        return new SmtpProvider(this.mailConfiguration.config as any);
      default:
        throw new Error(
          `Unknown mail provider type: ${providerType as string}`,
        );
    }
  }
}
