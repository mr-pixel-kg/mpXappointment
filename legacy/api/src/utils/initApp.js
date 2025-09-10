const express = require('express');
const loadRoute = require('../utils/routeLoader');

const fetchRoute = require("../routes/fetchRoute");
const {adminAuth} = require("../middlewares/authMiddleware");
const editRoute = require("../routes/editRoute");
const configRoute = require("../routes/configRoute");
const requestRoute = require("../routes/requestRoute");
const authRoute = require("../routes/authRoute");
const cors = require("cors");
const bodyParser = require("body-parser");
const notFoundHandler = require("../middlewares/notFoundHandler");
const errorHandler = require("../middlewares/errorHandler");
const setupSwagger = require("./swagger");
const initApp = () => {
    const app = express();
    app.use(bodyParser.urlencoded({ extended: false }))

    app.use(bodyParser.json())
    const allowedOrigins = [
        process.env.BASE_URL,
        `http://host.docker.internal:${process.env.FRONTEND_PORT}`,
        "http://host.docker.internal",
        "http://host.docker.internal:8080",
        "http://localhost",
        `http://localhost:${process.env.FRONTEND_PORT}`,
        "http://localhost:8080",
        process.env.API_URL
    ];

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


    setupSwagger(app);


    loadRoute(app, '/fetch', fetchRoute);
    loadRoute(app, '/edit', editRoute);
    loadRoute(app, '/config', configRoute);
    loadRoute(app, '/request', requestRoute);
    loadRoute(app, '/auth', authRoute);
    app.use(notFoundHandler);
    app.use(errorHandler);
    return app;
};

module.exports = initApp;
