const sqliteService = require("../services/sqliteService");
const base64 = require("../utils/base64");



exports.createWorker = async (req, res) => {
    try {
        const { file } = req;
        const { link, username, email } = req.body;

        if (!username || !email || !file || !link) {
            return res.status(400).json({ error: 'Required fields are missing' });
        }

        let pfp_base;
        try {
            pfp_base = await base64.encoder(file.buffer);
        } catch (encodingError) {
            return res.status(400).json({ error: 'Failed to encode profile picture' });
        }


        if (!pfp_base) {
            return res.status(400).json({ error: 'Profile picture encoding returned null or undefined' });
        }


        sqliteService.addWorker(link, username, email, pfp_base, (err, lastID) => {
            if (err) {
                return res.status(400).json({ error: 'Email or link Already Exists' });

            } else {
                res.json({
                    message: 'Successfully created worker',
                });
            }
        });



    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
};

exports.deleteWorker = async (req, res) => {
    try {
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({ error: 'Worker ID is required' });
        }

        sqliteService.deleteWorker(id, (err) => {
            if (err) {
                return res.status(400).json({ error: 'Failed to delete worker or worker not found' });
            } else {
                res.json({
                    message: 'Successfully deleted worker',
                });
            }
        });

    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
};
