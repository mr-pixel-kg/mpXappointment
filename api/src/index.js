// External imports
const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const bodyParser = require('body-parser');

// Middleware imports
require('./utils/validateEnv');
const checkSetupModeMiddleware = require("./middlewares/checkSetupModeMiddleware");
const errorHandler = require('./middlewares/errorHandler');
const notFoundHandler = require('./middlewares/notFoundHandler');

// Route imports
const fetchRoute = require('./routes/fetchRoute');
const requestRoute = require('./routes/requestRoute');
const configRoute = require('./routes/configRoute');
const editRoute = require('./routes/editRoute');


// Initialize database
const setupService = require('./database/setupService');

(async () => {
  try {
    await setupService.setupDatabase();
    console.log('Database setup is working correctly');
  } catch (err) {
    console.error('Database setup failed:', err);
    process.exit(1);
  }
})();

// Create Express app
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));


if (process.env.LOG_LEVEL === 'normal' || process.env.LOG_LEVEL === 'debug') {
  app.use(morgan('dev'));
}

const allowedOrigins = [process.env.BASE_URL];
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
// Add headers before the routes are defined
app.use(function (req, res, next) {

  // Website you wish to allow to connect
  res.setHeader('Access-Control-Allow-Origin', 'http://localhost:3030');

  // Request methods you wish to allow
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, PATCH, DELETE');

  // Request headers you wish to allow
  res.setHeader('Access-Control-Allow-Headers', 'X-Requested-With,content-type');

  // Set to true if you need the website to include cookies in the requests sent
  // to the API (e.g. in case you use sessions)
  res.setHeader('Access-Control-Allow-Credentials', true);

  // Pass to next layer of middleware
  next();
});
// Route setup
app.use('/fetch', fetchRoute);
app.use('/edit', checkSetupModeMiddleware, editRoute);
app.use('/config', configRoute);
app.use('/request', requestRoute);

// Error handlers
app.use(notFoundHandler);
app.use(errorHandler);

// Start the server
const PORT = process.env.API_PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
