const workerService = require('./workerService');
const configService = require('./configService');
const logger = require("../utils/logger");

exports.setupDatabase = async () => {
    try {
        await workerService.createWorkerTable();
        await configService.createConfigTable();
        await configService.initializeDefaultConfigs();
    } catch (err) {
        logger.error('Error setting up database:', err.message);
        throw err;
    }
};
