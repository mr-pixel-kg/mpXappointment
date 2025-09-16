import { registerAs } from '@nestjs/config';
// TODO refactor to more similar structure like file-stroage.config.ts
export default registerAs('mail', () => ({
  provider: process.env.API_MAIL_PROVIDER || 'mailgun',

  mailgun: {
    apiKey: process.env.API_MAILGUN_API_KEY,
    domain: process.env.API_MAILGUN_DOMAIN,
    host: process.env.API_MAILGUN_HOST || 'api.eu.mailgun.net',
  },

  smtp: {
    host: process.env.API_SMTP_HOST,
    port: parseInt(process.env.API_SMTP_PORT || '587', 10),
    secure: process.env.API_SMTP_SECURE === 'true',
    auth: {
      user: process.env.API_SMTP_USER,
      pass: process.env.API_SMTP_PASS,
    },
    tls: {
      rejectUnauthorized:
        process.env.API_SMTP_TLS_REJECT_UNAUTHORIZED !== 'false',
    },
  },

  defaults: {
    from: {
      name: process.env.API_MAIL_FROM_NAME || 'mpXappointment',
      address: process.env.API_MAIL_FROM_ADDRESS,
    },
    replyTo: process.env.API_MAIL_REPLY_TO || process.env.API_MAIL_FROM_ADDRESS,
  },

  template: {
    dir: process.env.API_MAIL_TEMPLATE_DIR || 'src/mail/templates',
    adapter: 'handlebars',
    caching: process.env.API_MAIL_TEMPLATE_CACHING !== 'false',
    options: {
      strict: true,
    },
  },
}));
