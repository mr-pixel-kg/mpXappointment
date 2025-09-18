import {
  PostgreSqlContainer,
  StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';

let container: StartedPostgreSqlContainer;

module.exports = async () => {
  container = await new PostgreSqlContainer('postgres:17-alpine').start();

  // set environment variables for TypeORM
  process.env.DATABASE_HOST = container.getHost();
  process.env.DATABASE_PORT = String(container.getPort());
  process.env.DATABASE_USERNAME = container.getUsername();
  process.env.DATABASE_PASSWORD = container.getPassword();
  process.env.DATABASE_NAME = container.getDatabase();

  // todo: do not use sync, execute migrations instead
  //process.env.API_DATABASE_SYNC = 'false';

  /*const redis = await new GenericContainer('redis:5.0.3-alpine')
    .withExposedPorts(6379)
    .withWaitStrategy(Wait.forLogMessage('Ready to accept connections'))
    .start();*/

  // Share container handle for teardown
  (global as any).__PG_CONTAINER__ = container;
};
