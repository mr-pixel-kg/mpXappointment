import Joi from 'joi';

const baseConfigSchema = Joi.object({
  // App Configuration
  API_PORT: Joi.number().required(),
  API_BASE_URL: Joi.string().default('http://localhost'),

  // JWT Configuration
  API_JWT_SECRET: Joi.string().required(),
  API_JWT_EXPIRES_IN: Joi.string().required(),

  // Database Configuration
  DATABASE_PORT: Joi.number().default(5432),
  DATABASE_USERNAME: Joi.string().required(),
  DATABASE_HOST: Joi.string().required(),
  DATABASE_PASSWORD: Joi.string().required(),
  DATABASE_NAME: Joi.string().required(),
  API_DATABASE_LOGGING: Joi.boolean().required().default(false),
  API_DATABASE_SYNC: Joi.boolean().required().default(false),

  // Mailgun Configuration
  API_MAILGUN_API_KEY: Joi.string().required(),
  API_MAILGUN_DOMAIN: Joi.string().domain().required(),
  API_MAILGUN_HOST: Joi.string().default('api.eu.mailgun.net'),
  API_MAIL_FROM_NAME: Joi.string().default('mpXappointment'),
  API_MAIL_FROM_ADDRESS: Joi.string().email().required(),
  API_MAIL_REPLY_TO: Joi.string().email().optional(),
  API_MAIL_TEMPLATE_DIR: Joi.string().default('src/mail/templates'),

  // Sentry Configuration
  API_SENTRY_DSN: Joi.string().optional(),
  API_SENTRY_ENVIRONMENT: Joi.string().default('development'),
  API_SENTRY_TRACES_SAMPLE_RATE: Joi.number().min(0).max(1).default(1.0),
  API_SENTRY_PROFILES_SAMPLE_RATE: Joi.number().min(0).max(1).default(1.0),

  // File Storage Configuration
  API_FILE_STORAGE_TYPE: Joi.string().valid('minio', 'local').required(),

  // Local Storage Configuration
  API_FILE_STORAGE_LOCAL_PATH: Joi.when('API_FILE_STORAGE_TYPE', {
    is: 'local',
    then: Joi.string().required(),
    otherwise: Joi.optional(),
  }),
  API_FILE_STORAGE_LOCAL_CREATE_IF_NOT_EXISTS: Joi.when(
    'API_FILE_STORAGE_TYPE',
    {
      is: 'local',
      then: Joi.boolean().default(true),
      otherwise: Joi.optional(),
    },
  ),

  // MinIO Storage Configuration
  API_FILE_STORAGE_MINIO_ENDPOINT: Joi.when('API_FILE_STORAGE_TYPE', {
    is: 'minio',
    then: Joi.string().required(),
    otherwise: Joi.optional(),
  }),
  API_FILE_STORAGE_MINIO_PORT: Joi.when('API_FILE_STORAGE_TYPE', {
    is: 'minio',
    then: Joi.number().required(),
    otherwise: Joi.optional(),
  }),
  API_FILE_STORAGE_MINIO_ACCESS_KEY: Joi.when('API_FILE_STORAGE_TYPE', {
    is: 'minio',
    then: Joi.string().required(),
    otherwise: Joi.optional(),
  }),
  API_FILE_STORAGE_MINIO_SECRET_KEY: Joi.when('API_FILE_STORAGE_TYPE', {
    is: 'minio',
    then: Joi.string().required(),
    otherwise: Joi.optional(),
  }),
  API_FILE_STORAGE_MINIO_USE_SSL: Joi.when('API_FILE_STORAGE_TYPE', {
    is: 'minio',
    then: Joi.boolean().default(false),
    otherwise: Joi.optional(),
  }),
  API_FILE_STORAGE_MINIO_BUCKET: Joi.when('API_FILE_STORAGE_TYPE', {
    is: 'minio',
    then: Joi.string().required(),
    otherwise: Joi.optional(),
  }),
});

export const configValidate = baseConfigSchema;
