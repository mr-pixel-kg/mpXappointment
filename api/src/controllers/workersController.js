const workersService = require('../services/workersService');

exports.GetWorkers = async (req, res) => {
    try {
        const workers = await workersService.getWorkersNames()
        res.json({
            message: 'Successfully fetching workers',

            workers: workers
        });    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};