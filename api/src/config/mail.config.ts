import { registerAs } from '@nestjs/config';

export default registerAs('mail', () => ({
  mailgun: {
    apiKey: process.env.MAILGUN_API_KEY,
    domain: process.env.MAILGUN_DOMAIN,
    host: process.env.MAILGUN_HOST || 'api.eu.mailgun.net',
  },
  defaults: {
    from: {
      name: process.env.MAIL_FROM_NAME || 'mpXappointment',
      address: process.env.MAIL_FROM_ADDRESS,
    },
    replyTo: process.env.MAIL_REPLY_TO || process.env.MAIL_FROM_ADDRESS,
  },
  template: {
    dir: process.env.MAIL_TEMPLATE_DIR || 'src/mail/templates',
    adapter: 'handlebars',
    caching: process.env.MAIL_TEMPLATE_CACHING !== 'false',
    options: {
      strict: true,
    },
  },
}));
