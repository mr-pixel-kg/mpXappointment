const path = require('path');
const fs = require('fs');
const {setupDatabase} = require("../database/setupService");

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


const sqlite3 = require('sqlite3').verbose();
const dbPath = path.join(__dirname, '../../settings.db');

exports.factoryReset = async (req, res) => {
    const { deleteWorkers, deleteSettings } = req.body;

    try {
        const db = new sqlite3.Database(dbPath);

        db.serialize(() => {
            db.run("BEGIN TRANSACTION");

            if (deleteWorkers) {
                db.run("DROP TABLE IF EXISTS workers", (err) => {
                    if (err) {
                        return res.status(500).json({ error: 'Failed to drop workers table', details: err.message });
                    }
                });
            }

            if (deleteSettings) {
                db.run("DROP TABLE IF EXISTS config", (err) => {
                    if (err) {
                        return res.status(500).json({ error: 'Failed to drop settings table', details: err.message });
                    }
                });
            }

            db.run("COMMIT", (err) => {
                if (err) {
                    return res.status(500).json({ error: 'Failed to commit transaction', details: err.message });
                }
                setupDatabase()

                res.status(200).json({ message: 'Factory reset completed successfully' });
            });
        });
        await db.close();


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

exports.exportDb = (req, res) => {
    try {
        const dbPath = path.join(__dirname, '../../settings.db');

        if (!fs.existsSync(dbPath)) {
            return res.status(404).json({ error: 'Database file not found' });
        }

        fs.readFile(dbPath, (err, data) => {
            if (err) {
                return res.status(500).json({ error: 'Failed to read database file', details: err.message });
            }

            const date = formatDate();
            const filename = `settings-${date}.db`;

            res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
            res.setHeader('Content-Type', 'application/octet-stream');

            res.status(200).send(data);
        });
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
};
