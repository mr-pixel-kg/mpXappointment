const workersService = require('../services/workersService');
const base64 = require("../utils/base64")

exports.createWorker = async (req, res) => {
    try {
        const { file } = req;
        const { username, email } = req.body;
        console.log(username, email, file);
        const pfp_base = await base64.encoder(file.buffer)
        if (!pfp_base) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        await workersService.createWorker( username, email, pfp_base );


    res.json({
            message: 'Successfully created worker',

            workers: workers
        });    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};