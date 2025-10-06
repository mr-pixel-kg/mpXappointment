import Mailgun from 'mailgun.js';
import FormData from 'form-data';

export interface MailgunConfig {
  apiKey: string;
  domain: string;
  host: string;
}

export class MailgunTransport {
  name = 'mailgun';
  version = '1.0.0';
  private readonly client: ReturnType<Mailgun['client']>;

  constructor(private readonly config: MailgunConfig) {
    const mailgun = new Mailgun(FormData);
    this.client = mailgun.client({
      username: 'api',
      key: this.config.apiKey,
      url: `https://${this.config.host}`,
    });
  }

  async verify(): Promise<boolean> {
    try {
      await this.client.domains.get(this.config.domain);
      return true;
    } catch (error) {
      throw new Error(
        `Failed to verify Mailgun connection: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  send(mail: any, callback: (err: Error | null, info?: any) => void): void {
    const to = Array.isArray(mail.data.to) ? mail.data.to : [mail.data.to];

    this.client.messages
      .create(this.config.domain, {
        from: String(mail.data.from || ''),
        to: to.map(String),
        subject: String(mail.data.subject || ''),
        html: String(mail.data.html || ''),
        text: String(mail.data.text || ''),
      })
      .then((result) =>
        callback(null, {
          messageId: result.id,
          response: result.message,
        }),
      )
      .catch((error) => callback(error));
  }
}

export function createMailgunTransport(config: MailgunConfig) {
  return new MailgunTransport(config);
}
