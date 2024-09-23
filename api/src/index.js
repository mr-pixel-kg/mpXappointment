// External imports
const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const bodyParser = require('body-parser');

// Middleware imports
require('./utils/validateEnv');
const {adminAuth} = require("./middlewares/authMiddleware");
const errorHandler = require('./middlewares/errorHandler');
const notFoundHandler = require('./middlewares/notFoundHandler');
console.log("testestes")
// Route imports
const fetchRoute = require('./routes/fetchRoute');
const requestRoute = require('./routes/requestRoute');
const configRoute = require('./routes/configRoute');
const editRoute = require('./routes/editRoute');
const authRoute = require('./routes/authRoute');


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
// Route setup
app.use('/fetch', fetchRoute);
app.use('/edit', adminAuth, editRoute);
app.use('/config', configRoute);
app.use('/request', requestRoute);
app.use('/auth', authRoute);

// Error handlers
app.use(notFoundHandler);
app.use(errorHandler);



// Start the server
const PORT = process.env.API_PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
