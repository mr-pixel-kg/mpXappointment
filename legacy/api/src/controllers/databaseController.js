const path = require('path');
const {
    replaceDatabaseFile,
    dropTable,
    commitTransaction,
    readDatabaseFile,
    databaseExists
} = require('../services/databaseService');
const { setupDatabase } = require("../database/setupService");
const setupService = require("../database/setupService");
const logger = require("../utils/logger");

exports.importDb = async (req, res) => {
    try {
        const { file } = req;

        if (!file || !file.buffer) {
            return res.status(400).json({ error: 'No file uploaded or file buffer is missing' });
        }

        try {
            await replaceDatabaseFile(file.buffer);
            res.status(200).json({ message: 'Database file imported successfully' });
        } catch (err) {
            res.status(500).json({ error: 'Failed to replace settings.db file', details: err.message });
        }
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
};

exports.factoryReset = async (req, res) => {
    const { deleteWorkers, deleteSettings } = req.body;

    try {
        if (deleteWorkers) {
            await dropTable('workers');
        }

        if (deleteSettings) {
            await dropTable('config');
        }

        await (async () => {
            try {
                await setupService.setupDatabase();
                logger.custom("green", "SUCCESS", 'Database factory reset was working correctly, database reset');
            } catch (err) {
                logger.error('Database setup failed:', err);
                process.exit(1);
            }
        })();

        await commitTransaction();


        res.status(200).json({ message: 'Factory reset completed successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
};

const formatDate = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hour = String(now.getHours()).padStart(2, '0');
    const minute = String(now.getMinutes()).padStart(2, '0');
    return `${year}_${month}_${day}_${hour}-${minute}`;
};

exports.exportDb = async (req, res) => {
    try {
        if (!databaseExists()) {
            return res.status(404).json({ error: 'Database file not found' });
        }

        try {
            const data = await readDatabaseFile();
            const date = formatDate();
            const filename = `settings-${date}.db`;

            res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
            res.setHeader('Content-Type', 'application/octet-stream');

            res.status(200).send(data);
        } catch (err) {
            res.status(500).json({ error: 'Failed to read database file', details: err.message });
        }
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
};
