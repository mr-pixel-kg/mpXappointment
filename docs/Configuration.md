# Environment Configuration

This document provides comprehensive documentation for all environment variables used in the mpXappointment application.

## Application URLs & Ports

| Variable   | Default                 | Required | Description                                                             | Example                 |
|------------|-------------------------|----------|-------------------------------------------------------------------------|-------------------------|
| `API_PORT` | `3000`                  | Yes      | Port that the backend API will be exposed on                            | `3000`                  |
| `WEB_PORT` | `8080`                  | Yes      | Port that the frontend will be exposed on                               | `8080`                  |
| `API_URL`  | `http://localhost:3000` | Yes      | The URL where the API is reachable so the frontend knows who to talk to | `http://localhost:3000` |
| `WEB_URL`  | `http://localhost:8080` | Yes      | The URL where the frontend is reachable so the API can put it in emails | `http://localhost:8080` |

## API Core Settings

| Variable                | Default      | Required | Description                                                                                                                                                            | Example                                |
|-------------------------|--------------|----------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------|
| `API_NODE_ENV`          | `production` | No       | Environment mode                                                                                                                                                       | `production`, `development`, `testing` |
| `API_JWT_SECRET`        | `testsecret` | Yes      | Secret key for JWT token signing                                                                                                                                       | `your-secure-secret-key`               |
| `API_JWT_EXPIRES_IN`    | `2d`         | No       | JWT token expiration time                                                                                                                                              | `2d`, `7d`, `24h`                      |
| `API_DATABASE_LOGGING`  | `false`      | No       | Enable detailed logging of TypeORM and database transactions                                                                                                           | `true`, `false`                        |
| `API_DATABASE_SYNC`     | `false`      | No       | **⚠️ DANGER**: Automatically sync PostgreSQL database with current entities. Will remove/add columns instantly and can cause data loss. Only use for local development | `true`, `false`                        |
| `API_FILE_STORAGE_TYPE` | `minio`      | No       | Type of file storage to use                                                                                                                                            | `local`, `minio`                       |

## Database Configuration

| Variable            | Default          | Required | Description                                                                                                                   | Example                 |
|---------------------|------------------|----------|-------------------------------------------------------------------------------------------------------------------------------|-------------------------|
| `DATABASE_HOST`     | `postgres`       | Yes      | **Important**: Use container name (`postgres`) if running API on Docker stack, use `localhost` if running API locally on host | `postgres`, `localhost` |
| `DATABASE_PORT`     | `5432`           | Yes      | PostgreSQL container exposed port                                                                                             | `5432`                  |
| `DATABASE_USERNAME` | `mpxappointment` | Yes      | PostgreSQL username                                                                                                           | `mpxappointment`        |
| `DATABASE_PASSWORD` | `mpxappointment` | Yes      | PostgreSQL password                                                                                                           | `your-secure-password`  |
| `DATABASE_NAME`     | `mpxappointment` | Yes      | Database name that gets created inside the PostgreSQL container                                                               | `mpxappointment`        |

## File Storage

### Storage Type Selection

File storage is controlled by `API_FILE_STORAGE_TYPE` which can be set to `local` or `minio`.

### Local Storage Settings

| Variable                     | Default   | Required | Description                              | Example                       |
|------------------------------|-----------|----------|------------------------------------------|-------------------------------|
| `LOCAL_PATH`                 | `uploads` | No       | Local directory path for file storage    | `uploads`, `/var/app/uploads` |
| `LOCAL_CREATE_IF_NOT_EXISTS` | `true`    | No       | Create the directory if it doesn't exist | `true`, `false`               |

### MinIO Configuration

| Variable              | Default          | Required | Description                        | Example                |
|-----------------------|------------------|----------|------------------------------------|------------------------|
| `MINIO_ENDPOINT`      | `minio`          | Yes      | MinIO server endpoint              | `minio`, `localhost`   |
| `MINIO_PORT`          | `9000`           | Yes      | MinIO server port                  | `9000`                 |
| `MINIO_CONSOLE_PORT`  | `9001`           | Yes      | MinIO console web interface port   | `9001`                 |
| `MINIO_ROOT_USERNAME` | `mpxappointment` | Yes      | MinIO root username                | `mpxappointment`       |
| `MINIO_ROOT_PASSWORD` | `mpxappointment` | Yes      | MinIO root password                | `your-secure-password` |
| `MINIO_USE_SSL`       | `false`          | No       | Use SSL/TLS for MinIO connections  | `true`, `false`        |
| `MINIO_BUCKET_NAME`   | `mpxappointment` | Yes      | MinIO bucket name for file storage | `mpxappointment`       |

## Mail Configuration

### General Mail Settings

| Variable                    | Default                              | Required | Description                          | Example                   |
|-----------------------------|--------------------------------------|----------|--------------------------------------|---------------------------|
| `API_MAIL_PROVIDER`         | `smtp`                               | Yes      | Mail provider to use                 | `smtp`, `mailgun`         |
| `API_MAIL_FROM_NAME`        | `mpXappointment`                     | Yes      | Display name for outgoing emails     | `mpXappointment`          |
| `API_MAIL_FROM_ADDRESS`     | `info@mr-pixel.de`                   | Yes      | From email address                   | `info@yourdomain.com`     |
| `API_MAIL_REPLY_TO`         | `no-reply@system.mpxappointment.app` | Yes      | Reply-to email address               | `no-reply@yourdomain.com` |
| `API_MAIL_TEMPLATE_DIR`     | `src/mail/templates`                 | No       | Directory containing email templates | `src/mail/templates`      |
| `API_MAIL_TEMPLATE_CACHING` | `false`                              | No       | Enable email template caching        | `true`, `false`           |

### SMTP Settings (when API_MAIL_PROVIDER=smtp)

| Variable                           | Default       | Required | Description                                                     | Example                     |
|------------------------------------|---------------|----------|-----------------------------------------------------------------|-----------------------------|
| `API_SMTP_HOST`                    | `mailpit`     | Yes      | SMTP server host (use `localhost` for testing with mailpit)     | `smtp.gmail.com`, `mailpit` |
| `API_SMTP_PORT`                    | `1025`        | Yes      | SMTP server port (587 for TLS, 465 for SSL, 25 for unencrypted) | `587`, `465`, `1025`        |
| `API_SMTP_SECURE`                  | `false`       | No       | Use secure connection (true for port 465, false for others)     | `true`, `false`             |
| `API_SMTP_USER`                    | `mailpituser` | Yes      | SMTP authentication username (any value works with mailpit)     | `your-email@gmail.com`      |
| `API_SMTP_PASS`                    | `mailpitpass` | Yes      | SMTP authentication password (any value works with mailpit)     | `your-app-password`         |
| `API_SMTP_TLS_REJECT_UNAUTHORIZED` | `false`       | No       | Reject self-signed certificates                                 | `true`, `false`             |

### Mailgun Settings (when API_MAIL_PROVIDER=mailgun)

| Variable              | Default | Required | Description                                                        | Example                                    |
|-----------------------|---------|----------|--------------------------------------------------------------------|--------------------------------------------|
| `API_MAILGUN_API_KEY` | -       | Yes      | Mailgun API key from https://app.mailgun.com/settings/api_security | `key-xxxxxxxxxxxxxxxxx`                    |
| `API_MAILGUN_DOMAIN`  | -       | Yes      | The domain after the @ in your email address                       | `yourdomain.com`                           |
| `API_MAILGUN_HOST`    | -       | Yes      | Mailgun API host based on your region                              | `api.eu.mailgun.net`, `api.us.mailgun.net` |

## Monitoring & Observability

### Sentry Configuration

| Variable                          | Default      | Required | Description                                                            | Example                                 |
|-----------------------------------|--------------|----------|------------------------------------------------------------------------|-----------------------------------------|
| `API_SENTRY_DSN`                  | -            | No       | Sentry DSN for error monitoring (optional, recommended for production) | `https://your-dsn@sentry.io/project-id` |
| `API_SENTRY_ENVIRONMENT`          | `production` | No       | Sentry environment identifier                                          | `development`, `staging`, `production`  |
| `API_SENTRY_TRACES_SAMPLE_RATE`   | `1.0`        | No       | Traces sample rate (0.0 to 1.0)                                        | `1.0`, `0.1`                            |
| `API_SENTRY_PROFILES_SAMPLE_RATE` | `1.0`        | No       | Profiles sample rate (0.0 to 1.0)                                      | `1.0`, `0.1`                            |

## Development & Testing Tools

### PgAdmin Configuration

| Variable                   | Default                    | Required | Description                        | Example                |
|----------------------------|----------------------------|----------|------------------------------------|------------------------|
| `PGADMIN_DEFAULT_EMAIL`    | `serviceadmin@mr-pixel.de` | Yes      | Default email for PgAdmin login    | `admin@yourdomain.com` |
| `PGADMIN_DEFAULT_PASSWORD` | `root`                     | Yes      | Default password for PgAdmin login | `your-secure-password` |
| `PGADMIN_PORT`             | `5050`                     | Yes      | Port for PgAdmin web interface     | `5050`                 |

### Mailpit Configuration (Email Testing)

Mailpit is used for email testing in development environments.

| Variable            | Default | Required | Description                    | Example |
|---------------------|---------|----------|--------------------------------|---------|
| `MAILPIT_SMTP_PORT` | `1025`  | Yes      | SMTP port for Mailpit server   | `1025`  |
| `MAILPIT_WEB_PORT`  | `8025`  | Yes      | Web interface port for Mailpit | `8025`  |

## Environment Setup Examples

### Development Environment (Local API + Web with Infrastructure Stack)

**Description**: API and web running locally (not in Docker), using infrastructure stack in Docker containers.

**How to run**:

```bash
# Start infrastructure (PostgreSQL, MinIO, Mailpit) in Docker
task docker:infra:up

# Start API development server locally
task api:dev

# Start web development server locally
task web:dev
```

**Complete .env file**:

```bash
# Port configuration
API_PORT=3000
WEB_PORT=8080

# Application URLs & Ports
API_URL=http://localhost:3000
WEB_URL=http://localhost:8080

# API Core Settings
API_NODE_ENV=development
API_JWT_SECRET=dev-secret-change-in-production
API_JWT_EXPIRES_IN=2d
API_DATABASE_LOGGING=true
API_DATABASE_SYNC=true
API_FILE_STORAGE_TYPE=local

# Sentry monitoring (disabled for development)
API_SENTRY_DSN=
API_SENTRY_ENVIRONMENT=development
API_SENTRY_TRACES_SAMPLE_RATE=1.0
API_SENTRY_PROFILES_SAMPLE_RATE=1.0

# Mail configuration (using mailpit for testing)
API_MAIL_PROVIDER=smtp
API_MAIL_FROM_NAME=mpXappointment
API_MAIL_FROM_ADDRESS=info@mr-pixel.de
API_MAIL_REPLY_TO=no-reply@system.mpxappointment.app
API_MAIL_TEMPLATE_DIR=src/mail/templates
API_MAIL_TEMPLATE_CACHING=false

# SMTP settings (mailpit container)
API_SMTP_HOST=localhost
API_SMTP_PORT=1025
API_SMTP_SECURE=false
API_SMTP_USER=any-user-for-mailpit
API_SMTP_PASS=any-pass-for-mailpit
API_SMTP_TLS_REJECT_UNAUTHORIZED=false

# Mailgun settings (not used in development)
API_MAILGUN_API_KEY=
API_MAILGUN_DOMAIN=
API_MAILGUN_HOST=

# Database configuration (PostgreSQL in Docker)
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USERNAME=mpxappointment
DATABASE_PASSWORD=mpxappointment
DATABASE_NAME=mpxappointment

# Local storage configuration
LOCAL_PATH=uploads
LOCAL_CREATE_IF_NOT_EXISTS=true

# MinIO configuration (running in Docker, accessible from host)
MINIO_ENDPOINT=localhost
MINIO_PORT=9000
MINIO_CONSOLE_PORT=9001
MINIO_ROOT_USERNAME=mpxappointment
MINIO_ROOT_PASSWORD=mpxappointment
MINIO_USE_SSL=false
MINIO_BUCKET_NAME=mpxappointment

# PgAdmin configuration
PGADMIN_DEFAULT_EMAIL=serviceadmin@mr-pixel.de
PGADMIN_DEFAULT_PASSWORD=root
PGADMIN_PORT=5050

# Mailpit configuration
MAILPIT_SMTP_PORT=1025
MAILPIT_WEB_PORT=8025
```

**Key Notes**:

- API and web run locally with hot-reload for development
- Database host is `localhost` since API connects from host to Docker container
- MinIO endpoint is `localhost` since API connects from host to Docker container
- SMTP host is `localhost` since API connects from host to mailpit container
- File storage type is `local` for faster development
- Database sync is enabled for automatic schema updates during development

### Local Deployment Test (Full Production-like Stack)

**Description**: Complete application stack running in Docker containers, representing how it works in production.

**How to run**:

```bash
# Start complete production stack
task docker:prod:up

# Access application at http://localhost:8080
# Access mailpit at http://localhost:8025
# Access MinIO console at http://localhost:9001
# Access PgAdmin at http://localhost:5050
```

**Complete .env file**:

```bash
# Port configuration
API_PORT=3000
WEB_PORT=8080

# Application URLs & Ports
API_URL=http://localhost:3000
WEB_URL=http://localhost:8080

# API Core Settings
API_NODE_ENV=production
API_JWT_SECRET=production-secret-change-this
API_JWT_EXPIRES_IN=2d
API_DATABASE_LOGGING=false
API_DATABASE_SYNC=false
API_FILE_STORAGE_TYPE=minio

# Sentry monitoring (configure for production monitoring)
API_SENTRY_DSN=
API_SENTRY_ENVIRONMENT=production
API_SENTRY_TRACES_SAMPLE_RATE=1.0
API_SENTRY_PROFILES_SAMPLE_RATE=1.0

# Mail configuration (using mailpit for testing, but could be mailgun)
API_MAIL_PROVIDER=smtp
API_MAIL_FROM_NAME=mpXappointment
API_MAIL_FROM_ADDRESS=info@mr-pixel.de
API_MAIL_REPLY_TO=no-reply@system.mpxappointment.app
API_MAIL_TEMPLATE_DIR=src/mail/templates
API_MAIL_TEMPLATE_CACHING=false

# SMTP settings (mailpit container)
API_SMTP_HOST=mailpit
API_SMTP_PORT=1025
API_SMTP_SECURE=false
API_SMTP_USER=mailpituser
API_SMTP_PASS=mailpitpass
API_SMTP_TLS_REJECT_UNAUTHORIZED=false

# Mailgun settings (for production mail delivery)
API_MAILGUN_API_KEY=your-mailgun-api-key
API_MAILGUN_DOMAIN=yourdomain.com
API_MAILGUN_HOST=api.eu.mailgun.net

# Database configuration (PostgreSQL container)
DATABASE_HOST=postgres
DATABASE_PORT=5432
DATABASE_USERNAME=mpxappointment
DATABASE_PASSWORD=secure-production-password
DATABASE_NAME=mpxappointment

# Local storage configuration (not used when using MinIO)
LOCAL_PATH=uploads
LOCAL_CREATE_IF_NOT_EXISTS=true

# MinIO configuration (running in Docker)
MINIO_ENDPOINT=minio
MINIO_PORT=9000
MINIO_CONSOLE_PORT=9001
MINIO_ROOT_USERNAME=mpxappointment
MINIO_ROOT_PASSWORD=secure-minio-password
MINIO_USE_SSL=false
MINIO_BUCKET_NAME=mpxappointment

# PgAdmin configuration
PGADMIN_DEFAULT_EMAIL=serviceadmin@mr-pixel.de
PGADMIN_DEFAULT_PASSWORD=secure-pgadmin-password
PGADMIN_PORT=5050

# Mailpit configuration
MAILPIT_SMTP_PORT=1025
MAILPIT_WEB_PORT=8025
```

**Key Notes**:

- All services run in Docker containers using container names for communication
- Database host is `postgres` (container name) for inter-container communication
- MinIO endpoint is `minio` (container name) for inter-container communication
- SMTP host is `mailpit` (container name) for inter-container communication
- File storage type is `minio` for production-like object storage
- Database sync is disabled to prevent accidental data loss
- Change passwords and secrets for actual production deployment
- For real production, switch mail provider to `mailgun` and configure API keys

## Security Notes

- **Never commit real secrets**: Always use placeholder values in `.env.example`
- **JWT Secret**: Use a strong, randomly generated secret in production
- **Database Password**: Use strong passwords for production databases
- **Database Sync**: Never enable `API_DATABASE_SYNC=true` in production as it can cause data loss
