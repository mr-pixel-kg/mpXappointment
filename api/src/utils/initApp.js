const express = require('express');
const loadRoute = require('../utils/routeLoader');

const fetchRoute = require("../routes/fetchRoute");
const {adminAuth} = require("../middlewares/authMiddleware");
const editRoute = require("../routes/editRoute");
const configRoute = require("../routes/configRoute");
const requestRoute = require("../routes/requestRoute");
const authRoute = require("../routes/authRoute");

const initApp = () => {
    const app = express();

    loadRoute(app, '/fetch', fetchRoute);
    loadRoute(app, '/edit', adminAuth, editRoute);
    loadRoute(app, '/config', configRoute);
    loadRoute(app, '/request', requestRoute);
    loadRoute(app, '/auth', authRoute);

    return app;
};

module.exports = initApp;
