// External imports
const express = require('express');
const morgan = require('morgan');
const chalk = require('chalk');
const logger = require('./utils/logger');
const figlet = require('figlet');
const bodyParser = require('body-parser');

// Middleware imports
require('./utils/validateEnv');
const errorHandler = require('./middlewares/errorHandler');
const notFoundHandler = require('./middlewares/notFoundHandler');

// Route imports
const { getUrl } = require('./utils/urlUtils');

// Initialize database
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
  // Create Express app
  const app = initApp();
  app.use(bodyParser.json()); // For parsing application/json
  app.use(bodyParser.urlencoded({ extended: true })); // For parsing application/x-www-form-urlencoded
  logger.custom("green", "SUCCESS", "Express setup Completed")


  if (process.env.LOG_LEVEL === 'normal' || process.env.LOG_LEVEL === 'debug') {
    app.use(morgan('dev'));
  }





  // Error handlers
  app.use(notFoundHandler);
  app.use(errorHandler);

  // Start the server
  const PORT = process.env.API_PORT || 3000;
  app.listen(PORT, async () => {
    const logo = figlet.textSync('mpXappointment', { horizontalLayout: 'full' });
    console.log(chalk.green(logo, process.env.NODE_ENV_MODE));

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
};

(async () => {
  await setupDatabase();
  await startServer();
})();
