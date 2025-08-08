import Joi from 'joi';

export const configValidate = Joi.object({
  // App Configuration
  APP_PORT: Joi.number().required(),
  APP_BASE_URL: Joi.string().default('http://localhost'),

  // JWT Configuration
  JWT_SECRET: Joi.string().required(),
  JWT_EXPIRES_IN: Joi.string().required(),

  // Database Configuration
  DATABASE_PORT: Joi.number().default(5432),
  DATABASE_USERNAME: Joi.string().required(),
  DATABASE_HOST: Joi.string().required(),
  DATABASE_PASSWORD: Joi.string().required(),
  DATABASE_NAME: Joi.string().required(),
  DATABASE_LOGGING: Joi.boolean().required().default(false),
  DATABASE_SYNC: Joi.boolean().required().default(false),

  // Minio Configuration
  MINIO_ENDPOINT: Joi.string().required(),
  MINIO_PORT: Joi.number().default(9000),
  MINIO_ACCESS_KEY: Joi.string().required(),
  MINIO_SECRET_KEY: Joi.string().required(),
  MINIO_BUCKET_NAME: Joi.string().required(),
  MINIO_USE_SSL: Joi.boolean().default(false),

  // Mailgun Configuration
  MAILGUN_API_KEY: Joi.string().required(),
  MAILGUN_DOMAIN: Joi.string().domain().required(),
  MAILGUN_HOST: Joi.string().default('api.eu.mailgun.net'),
  MAIL_FROM_NAME: Joi.string().default('mpXappointment'),
  MAIL_FROM_ADDRESS: Joi.string().email().required(),
  MAIL_REPLY_TO: Joi.string().email().optional(),
  MAIL_TEMPLATE_DIR: Joi.string().default('src/mail/templates'),
});
