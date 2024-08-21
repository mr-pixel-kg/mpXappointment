const workersService = require('../services/workersService');
const base64 = require("../utils/base64")

exports.createWorker = async (req, res) => {
    try {
        const { username, email, pfp} = req.body;
        const pfp_base = base64.base64_encoder(pfp)
        await workersService.createWorker( username, email, pfp_base );
        res.json({
            message: 'Successfully created worker',

            workers: workers
        });    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};