import * as nodemailer from 'nodemailer';

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  auth?: {
    user: string;
    pass: string;
  };
}

export class SmtpTransport {
  name = 'smtp';
  version = '1.0.0';
  private readonly transporter: nodemailer.Transporter;

  constructor(private readonly config: SmtpConfig) {
    this.transporter = nodemailer.createTransport({
      host: this.config.host,
      port: this.config.port,
      secure: this.config.secure,
      auth: this.config.auth,
    });
  }

  async verify(): Promise<boolean> {
    try {
      await this.transporter.verify();
      return true;
    } catch (error) {
      throw new Error(
        `Failed to verify SMTP connection: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  send(mail: any, callback: (err: Error | null, info?: any) => void): void {
    this.transporter
      .sendMail({
        from: mail.data.from,
        to: mail.data.to,
        subject: mail.data.subject,
        html: mail.data.html,
        text: mail.data.text,
      })
      .then((info) => callback(null, info))
      .catch((error) => callback(error));
  }
}

export function createSmtpTransport(config: SmtpConfig) {
  return new SmtpTransport(config);
}
