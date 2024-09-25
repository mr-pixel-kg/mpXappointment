const express = require('express');
const axios = require('axios');
const databaseService = require('../services/databaseService');
const {adminAuth} = require("../middlewares/authMiddleware");
const index = require("../index");
const slackService = require("../services/slackService");
const {join} = require("path");
const fs = require("fs");
const router = express.Router();
const multer = require('multer');
const sqlite3 = require('sqlite3').verbose();

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, join(__dirname, '../../data'));
    },
    filename: (req, file, cb) => {
        cb(null, 'userTokens.db');
    }
});

const upload = multer({ storage });


router.get('/', async (req, res) => {
    const code = req.query.code;

    if (code) {
        try {
            const response = await axios.post('https://slack.com/api/oauth.v2.access', null, {
                params: {
                    client_id: process.env.CLIENT_ID,
                    client_secret: process.env.CLIENT_SECRET,
                    code: code,
                    redirect_uri: process.env.REDIRECT_URI,
                }
            });

            if (response.data.ok) {
                const { access_token: accessToken, id: userId } = response.data.authed_user;

                if (accessToken) {
                    databaseService.insertOrUpdateToken(userId, accessToken, (err) => {
                        if (err) return res.status(500).send('Internal server error');
                        return res.send(`App installed! Token for user ${userId} is stored.`);
                    });
                } else {
                    return res.status(400).send('Access token not found in response.');
                }
            } else {
                return res.status(400).send(`Failed to install app: ${response.data.error || 'Unknown error'}`);
            }
        } catch (error) {
            return res.status(500).send('Internal server error');
        }
    } else {
        return res.status(400).send('No code provided');
    }
});

router.delete('/:userId', adminAuth, async (req, res) => {
    const userId = req.params.userId;

    try {
        const tokenRow = await new Promise((resolve, reject) => {
            databaseService.getTokenByUserId(userId, (err, row) => {
                if (err) return reject(err);
                resolve(row);
            });
        });

        const token = tokenRow ? tokenRow.accessToken : null;

        if (token) {
            await slackService.updateStatus(userId, token, '', '');
            const revokeResponse = await axios.post('https://slack.com/api/auth.revoke', null, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                }
            });

            if (!revokeResponse.data.ok) {
                console.log("revoke failed")
            }
        }

        databaseService.deleteTokenByUserId(userId, (err, changes) => {
            if (err) {
                return res.status(500).send('Internal server error');
            }
            if (changes === 0) {
                return res.status(404).send(`No token found for user ${userId}`);
            }
            index.removeUserStatusById(userId)
            return res.send(`Token for user ${userId} has been revoked and deleted.`);
        });
    } catch (error) {
        return res.status(500).send('Internal server error');
    }
});


router.get('/export', adminAuth, (req, res) => {
    const filePath = join(__dirname, '../../data/userTokens.db');

    res.download(filePath, 'userTokens.db', (err) => {
        if (err) {
            return res.status(500).send('Could not download the database file.');
        }
    });
});

router.post('/import', adminAuth, upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).send('No file uploaded.');
    }

    const dbPath = join(__dirname, '../../data/userTokens.db');


    try {
        fs.renameSync(req.file.path, dbPath);
        return res.send('Database file imported successfully.');
    } catch (err) {
        return res.status(500).send('Failed to import the database file.');
    }
});


router.post('/reset', adminAuth, (req, res) => {
    const filePath = join(__dirname, '../../data/userTokens.db');

    if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
    }

    const db = new sqlite3.Database(filePath);

    db.serialize(() => {
        db.run(`CREATE TABLE IF NOT EXISTS tokens (
            userId TEXT PRIMARY KEY,
            accessToken TEXT NOT NULL
        )`, (err) => {
            if (err) {
                console.error("Error creating table:", err);
                return res.status(500).send('Error resetting database.');
            }
        });
    });

    db.close((err) => {
        if (err) {
            console.error("Error closing database:", err);
            return res.status(500).send('Error closing database.');
        }
        return res.send('Database has been reset and initialized.');
    });
});

module.exports = router;
