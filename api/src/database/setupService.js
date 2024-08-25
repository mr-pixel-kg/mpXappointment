const workerService = require('./workerService');
const configService = require('./configService');

exports.setupDatabase = async () => {
    try {
        await workerService.createWorkerTable();
        await configService.createConfigTable();
        await configService.initializeDefaultConfigs();
    } catch (err) {
        console.error('Error setting up database:', err.message);
        throw err;
    }
};
