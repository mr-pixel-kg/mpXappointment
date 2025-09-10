const express = require('express');
const morgan = require('morgan');
const chalk = require('chalk');
const logger = require('./utils/logger');
const figlet = require('figlet');
const bodyParser = require('body-parser');
const Sentry = require('@sentry/node');
const { nodeProfilingIntegration } = require('@sentry/profiling-node');

Sentry.init({

  dsn: process.env.SENTRY_DSN,
  integrations: [
    nodeProfilingIntegration(),
  ],
  tracesSampleRate: 1.0,
  profilesSampleRate: 1.0,
});

const errorHandler = require('./middlewares/errorHandler');
const notFoundHandler = require('./middlewares/notFoundHandler');

const { getUrl } = require('./utils/urlUtils');

const setupService = require('./database/setupService');
const initApp = require("./utils/initApp");

const setupDatabase = async () => {
  try {
    await setupService.setupDatabase();
    logger.custom("yellow", "SQLITE", "Database setup is working correctly")
  } catch (err) {
    logger.error('Database setup failed:', err);
    process.exit(1);
  }
};


const startServer = async () => {
  const app = initApp();
  try {
    app.use(Sentry.Handlers.errorHandler());
  }catch(err) {}

  logger.custom("green", "SUCCESS", "Express setup Completed")


  if (process.env.LOG_LEVEL === 'normal' || process.env.LOG_LEVEL === 'debug') {
    app.use(morgan('dev'));
  }






  // Start the server
  const PORT = process.env.API_PORT || 3000;
  app.listen(PORT, async () => {
    const logo = figlet.textSync('mpXappointment', { horizontalLayout: 'full' });
    console.log(chalk.green(logo, process.env.NODE_ENV_MODE));
    await require('./utils/validateEnv');

    if (process.env.NODE_ENV !== 'prod') {
      logger.custom("grey", "DEV MODE", "You are running in development mode!");
    }

    const apiInfo = await getUrl(process.env.API_URL, `http://localhost:${PORT}`);
    const webInfo = await getUrl(process.env.BASE_URL, `http://host.docker.internal:${process.env.FRONTEND_PORT}`);
    const slackInfo = await getUrl(process.env.VUE_APP_SLACK_API, `http://host.docker.internal:${process.env.SLACK_PORT}`);
    const docsInfo = await getUrl(`${process.env.API_URL}/docs`, `http://localhost:${PORT}/docs`);

    console.log(chalk.cyan('\n-------------------------------------------------------------------------------'));

    console.log(chalk[apiInfo.color](`    API:     ${apiInfo.url}`));
    console.log(chalk[docsInfo.color](`    DOCS:    ${docsInfo.url}`));
    console.log(chalk[webInfo.color](`    WEB:     ${webInfo.url}`));
    console.log(chalk[slackInfo.color](`    SLACK:   ${slackInfo.url}`));

    console.log(chalk.cyan('-------------------------------------------------------------------------------\n'));
  });
  app.use(notFoundHandler);
  app.use(errorHandler);

};

(async () => {
  await setupDatabase();
  await startServer();
})();
