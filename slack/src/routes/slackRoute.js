const express = require('express');
const axios = require('axios');
const databaseService = require('../services/databaseService');
const authMiddleware = require('../middlewares/authMiddleware');
const router = express.Router();

const {getLatestUserStatuses} = require('../index');

router.get('/statuses', authMiddleware.adminAuth, async (req, res) => {
    const latestStatuses = await getLatestUserStatuses();

    res.json(latestStatuses);
});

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

module.exports = router;
