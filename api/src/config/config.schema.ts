import Joi from 'joi';

const baseConfigSchema = Joi.object({
  // App Configuration
  API_PORT: Joi.number().required(),
  API_URL: Joi.string().default('http://localhost'),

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

  // Mail Configuration
  API_MAIL_PROVIDER: Joi.string().valid('mailgun', 'smtp').default('mailgun'),

  // Common Mail Configuration
  API_MAIL_FROM_NAME: Joi.string().default('mpXappointment'),
  API_MAIL_FROM_ADDRESS: Joi.string().email().required(),
  API_MAIL_REPLY_TO: Joi.string().email().optional(),
  API_MAIL_TEMPLATE_DIR: Joi.string().default('src/mail/templates'),
  API_MAIL_TEMPLATE_CACHING: Joi.string().default('true'),
  API_MAIL_TEMPLATE_DEV: Joi.boolean().default(false),

  // Mailgun Configuration
  API_MAILGUN_API_KEY: Joi.when('API_MAIL_PROVIDER', {
    is: 'mailgun',
    then: Joi.string().required(),
    otherwise: Joi.optional(),
  }),
  API_MAILGUN_DOMAIN: Joi.when('API_MAIL_PROVIDER', {
    is: 'mailgun',
    then: Joi.string().domain().required(),
    otherwise: Joi.optional(),
  }),
  API_MAILGUN_HOST: Joi.when('API_MAIL_PROVIDER', {
    is: 'mailgun',
    then: Joi.string().default('api.eu.mailgun.net'),
    otherwise: Joi.optional(),
  }),

  // SMTP Configuration
  API_SMTP_HOST: Joi.when('API_MAIL_PROVIDER', {
    is: 'smtp',
    then: Joi.string().required(),
    otherwise: Joi.optional(),
  }),
  API_SMTP_PORT: Joi.when('API_MAIL_PROVIDER', {
    is: 'smtp',
    then: Joi.number().min(1).max(65535).default(587),
    otherwise: Joi.optional(),
  }),
  API_SMTP_SECURE: Joi.when('API_MAIL_PROVIDER', {
    is: 'smtp',
    then: Joi.boolean().default(false),
    otherwise: Joi.optional(),
  }),
  API_SMTP_USER: Joi.when('API_MAIL_PROVIDER', {
    is: 'smtp',
    then: Joi.string().optional(),
    otherwise: Joi.optional(),
  }),
  API_SMTP_PASS: Joi.when('API_MAIL_PROVIDER', {
    is: 'smtp',
    then: Joi.string().optional(),
    otherwise: Joi.optional(),
  }),
  API_SMTP_TLS_REJECT_UNAUTHORIZED: Joi.when('API_MAIL_PROVIDER', {
    is: 'smtp',
    then: Joi.boolean().default(true),
    otherwise: Joi.optional(),
  }),

  // opentelemetry
  OTEL_EXPORTER_OTLP_ENDPOINT: Joi.string()
    .uri()
    .default('http://localhost:4318'),
  OTEL_SERVICE_NAME: Joi.string().default('mpxappointment-api'),
  OTEL_SERVICE_VERSION: Joi.string().default('1.0.0'),
  OTEL_SERVICE_NAMESPACE: Joi.string().default('backend'),
  OTEL_TRACES_SAMPLER_ARG: Joi.number().min(0).max(1).default(1.0),

  // File Storage Configuration
  API_FILE_STORAGE_TYPE: Joi.string().valid('minio', 'local').required(),

  // Local Storage Configuration
  LOCAL_PATH: Joi.when('API_FILE_STORAGE_TYPE', {
    is: 'local',
    then: Joi.string().required(),
    otherwise: Joi.optional(),
  }),
  LOCAL_CREATE_IF_NOT_EXISTS: Joi.when('API_FILE_STORAGE_TYPE', {
    is: 'local',
    then: Joi.boolean().default(true),
    otherwise: Joi.optional(),
  }),

  // MinIO Storage Configuration
  MINIO_ENDPOINT: Joi.when('API_FILE_STORAGE_TYPE', {
    is: 'minio',
    then: Joi.string().required(),
    otherwise: Joi.optional(),
  }),
  MINIO_PORT: Joi.when('API_FILE_STORAGE_TYPE', {
    is: 'minio',
    then: Joi.number().required(),
    otherwise: Joi.optional(),
  }),
  MINIO_ROOT_USERNAME: Joi.when('API_FILE_STORAGE_TYPE', {
    is: 'minio',
    then: Joi.string().required(),
    otherwise: Joi.optional(),
  }),
  MINIO_ROOT_PASSWORD: Joi.when('API_FILE_STORAGE_TYPE', {
    is: 'minio',
    then: Joi.string().required(),
    otherwise: Joi.optional(),
  }),
  MINIO_USE_SSL: Joi.when('API_FILE_STORAGE_TYPE', {
    is: 'minio',
    then: Joi.boolean().default(false),
    otherwise: Joi.optional(),
  }),
  MINIO_BUCKET_NAME: Joi.when('API_FILE_STORAGE_TYPE', {
    is: 'minio',
    then: Joi.string().required(),
    otherwise: Joi.optional(),
  }),
});

export const configValidate = baseConfigSchema;
