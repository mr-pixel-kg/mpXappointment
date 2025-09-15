import { registerAs } from '@nestjs/config';

export default registerAs('mail', () => ({
  mailgun: {
    apiKey: process.env.API_MAILGUN_API_KEY,
    domain: process.env.API_MAILGUN_DOMAIN,
    host: process.env.API_MAILGUN_HOST || 'api.eu.mailgun.net',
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
