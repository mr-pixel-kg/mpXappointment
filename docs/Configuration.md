![configurations.png](assets/configurations.png)

## API

| Environment Variable | Default               | Required | Example               |
|----------------------|-----------------------|----------|-----------------------|
| API_PORT             | -                     | reuqired | 3000                  |
| API_BASE_URL         | http://localhost      |          | http://localhost:3000 |
| API_WEB_URL          | http://localhost:5173 |          |                       |
| API_NODE_ENV         | production            |          |                       |
| API_JWT_SECRET       | testsecret            |          |                       |
| API_JWT_EXPIRES_IN   | 2d                    |          |                       |
| API_DATABASE_LOGGING | false                 |          |                       |
| API_DATABASE_SYNC    | true                  |          |                       |

## Sentry

| Environment Variable            | Default     | Required | Example     |
|---------------------------------|-------------|----------|-------------|
| API_SENTRY_ENVIRONMENT          | development | optional | development |
| API_SENTRY_TRACES_SAMPLE_RATE   | 1.0         | optional | 1.0         |
| API_SENTRY_PROFILES_SAMPLE_RATE | 1.0         | optional | 1.0         |


## Mailgun

| Environment Variable      | Default | Required | Example |
|---------------------------|---------|----------|---------|
| API_MAILGUN_API_KEY       |         |          |         |
| API_MAILGUN_DOMAIN        |         |          |         |
| API_MAILGUN_HOST          |         |          |         |
| API_MAIL_FROM_NAME        |         |          |         |
| API_MAIL_FROM_ADDRESS     |         |          |         |
| API_MAIL_REPLY_TO         |         |          |         |
| API_MAIL_TEMPLATE_DIR     |         |          |         |
| API_MAIL_TEMPLATE_CACHING |         |          |         |


## WEB

| Environment Variable | Default | Required | Example               |
|----------------------|---------|----------|-----------------------|
| WEB_API_URL          |         |          | http://localhost:3000 |
| WEB_BASE_URL         |         |          | http://localhost:5173 |
| WEB_PORT             |         |          | 5173                  |


## PostgreSQL

| Environment Variable | Default | Required | Example        |
|----------------------|---------|----------|----------------|
| DATABASE_PORT        | 5432    | optional | 5432           |
| DATABASE_USERNAME    |         | required | mpxappointment |
| DATABASE_HOST        |         | required | localhost      |
| DATABASE_PASSWORD    |         | required | password123    |
| DATABASE_NAME        |         | required | mpxappointment |


## PgAdmin

| Environment Variable     | Default | Required | Example                  |
|--------------------------|---------|----------|--------------------------|
| PGADMIN_DEFAULT_EMAIL    |         |          | serviceadmin@mr-pixel.de |
| PGADMIN_DEFAULT_PASSWORD |         |          | root                     |
| PGADMIN_PORT             |         |          | 5050                     |


## Minio

| Environment Variable | Default | Required | Example |
|----------------------|---------|----------|---------|
| MINIO_ROOT_USER      |         |          |         |
| MINIO_ROOT_PASSWORD  |         |          |         |
| MINIO_ENDPOINT       |         |          |         |
| MINIO_PORT           |         |          |         |
| MINIO_CONSOLE_PORT   |         |          |         |
| MINIO_USE_SSL        |         |          |         |
| MINIO_BUCKET_NAME    |         |          |         |




| Environment Variable | Default | Required | Example |
|----------------------|---------|----------|---------|
|||||