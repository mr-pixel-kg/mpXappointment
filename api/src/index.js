// External imports
const express = require('express');
const morgan = require('morgan')
const cors = require('cors');
const bodyParser = require('body-parser');

// Middleware imports
require('./utils/validateEnv');
const errorHandler = require('./middlewares/errorHandler');
const notFoundHandler = require('./middlewares/notFoundHandler');



// routes imports
const fetchRoute = require('./routes/fetchRoute');
const configRoute = require('./routes/configRoute');
const editRoute = require('./routes/editRoute');

// database
const sqliteService = require("./services/sqliteService");


// table creation
sqliteService.createWorkerTable()
sqliteService.createConfigTable()



// Define express as "app"
const app = express();
app.use(bodyParser.json());

// Middleware
if (process.env.LOG_LEVEL === "normal" || process.env.LOG_LEVEL === "debug") {
  app.use(morgan('dev'));
}

app.use(express.urlencoded({ extended: true }));

app.use(cors({
  origin: '*', // Allow all origins
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
}));

// Routes

app.use("/fetch", fetchRoute);
app.use("/edit", editRoute);
app.use("/config", configRoute);

// Handlers
app.use(errorHandler);
app.use(notFoundHandler);

// Start Server
const PORT = process.env.API_PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
