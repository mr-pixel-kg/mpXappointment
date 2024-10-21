// External imports
const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const chalk = require('chalk');
chalk.level = 3;
const logger = require('./utils/logger')
const figlet = require('figlet');
// Middleware imports
require('./utils/validateEnv');
const {adminAuth} = require("./middlewares/authMiddleware");
const errorHandler = require('./middlewares/errorHandler');
const notFoundHandler = require('./middlewares/notFoundHandler');

// Route imports
const fetchRoute = require('./routes/fetchRoute');
const requestRoute = require('./routes/requestRoute');
const configRoute = require('./routes/configRoute');
const editRoute = require('./routes/editRoute');
const authRoute = require('./routes/authRoute');
const { getUrl } = require('./utils/urlUtils');


// Initialize database
const setupService = require('./database/setupService');
const initApp = require("./utils/initApp");

(async () => {
  try {
    await setupService.setupDatabase();
    logger.info('Database setup is working correctly');
  } catch (err) {
    logger.error('Database setup failed:', err);
    process.exit(1);
  }
})();

// Create Express app
const app = initApp();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));


if (process.env.LOG_LEVEL === 'normal' || process.env.LOG_LEVEL === 'debug') {
  app.use(morgan('dev'));
}

const allowedOrigins = [process.env.BASE_URL, `http://host.docker.internal:${process.env.FRONTEND_PORT}`, "http://host.docker.internal", "http://localhost", `http://localhost:${process.env.FRONTEND_PORT}`];
app.use(cors({
  origin: (origin, callback) => {
    if (allowedOrigins.includes(origin) || !origin) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
}));


// Error handlers
app.use(notFoundHandler);
app.use(errorHandler);



// Start the server
const PORT = process.env.API_PORT || 3000;
app.listen(PORT,  async () => {
  const logo = figlet.textSync('mpXappointment', { horizontalLayout: 'full' });
  console.log(chalk.green(logo))

  if (process.env.NODE_ENV !== 'prod') {
    logger.custom("grey", "DEV MODE", "You are running in development mode!");
  }

  const apiInfo = await getUrl(process.env.API_URL, `http://localhost:${PORT}`);
  const webInfo = await getUrl(process.env.BASE_URL, `http://host.docker.internal:${process.env.FRONTEND_PORT}`);
  const docsInfo = await getUrl(`${process.env.API_URL}/docs`, `http://localhost:${PORT}/docs`);

  console.log(chalk.cyan('\n------------------------------------------------------'));

  console.log(chalk[apiInfo.color](`    API:   ${apiInfo.url}`));
  console.log(chalk[docsInfo.color](`    DOCS:  ${docsInfo.url}`));
  console.log(chalk[webInfo.color](`    WEB:   ${webInfo.url}`));

  console.log(chalk.cyan('------------------------------------------------------\n'));
});
