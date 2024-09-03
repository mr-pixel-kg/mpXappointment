const path = require('path');
const fs = require('fs');

exports.importDb = async (req, res) => {
    try {
        const { file } = req;

        if (!file || !file.buffer) {
            return res.status(400).json({ error: 'No file uploaded or file buffer is missing' });
        }

        const targetPath = path.join(__dirname, '../../settings.db');

        try {
            fs.writeFileSync(targetPath, file.buffer);
            res.status(200).json({ message: 'Database file imported successfully' });
        } catch (err) {
            res.status(500).json({ error: 'Failed to replace settings.db file', details: err.message });
        }
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
};
