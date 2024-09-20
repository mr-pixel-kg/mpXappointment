const express = require('express');
const axios = require('axios');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const app = express();

const CLIENT_ID = '996193976994.7754909166661';
const CLIENT_SECRET = '3c8be6afedf71453bc02eb997bcde36f';
const REDIRECT_URI = 'http://127.0.0.1:5001/slack/callback';



const db = new sqlite3.Database('userTokens.db');

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS tokens (
                                                  userId TEXT PRIMARY KEY,
                                                  accessToken TEXT NOT NULL
            )`);
});

app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

app.get('/slack/callback', async (req, res) => {
    const code = req.query.code;

    if (code) {
        try {
            const response = await axios.post('https://slack.com/api/oauth.v2.access', null, {
                params: {
                    client_id: CLIENT_ID,
                    client_secret: CLIENT_SECRET,
                    code: code,
                    redirect_uri: REDIRECT_URI,
                }
            });

            console.log('OAuth Response:', response.data);

            if (response.data.ok) {
                const accessToken = response.data.authed_user.access_token;
                const userId = response.data.authed_user.id;

                if (accessToken) {
                    db.run(`INSERT OR REPLACE INTO tokens (userId, accessToken) VALUES (?, ?)`, [userId, accessToken], (err) => {
                        if (err) {
                            console.error('Error saving token:', err);
                            return res.status(500).send('Internal server error');
                        }

                        console.log(`Stored token for user ${userId}: ${accessToken}`);
                        return res.send(`App installed! Token for user ${userId} is stored.`);
                    });
                } else {
                    console.error('Access token not found in response.');
                    return res.status(400).send('Access token not found in response.');
                }
            } else {
                console.error('Failed to install app:', response.data.error || 'Unknown error');
                return res.status(400).send('Failed to install app: ' + (response.data.error || 'Unknown error'));
            }
        } catch (error) {
            console.error('Error during OAuth process:', error);
            return res.status(500).send('Internal server error');
        }
    } else {
        console.warn('No code provided in the callback.');
        return res.status(400).send('No code provided');
    }
});

const updateStatus = async (userId, statusText, statusEmoji) => {
    db.get(`SELECT accessToken FROM tokens WHERE userId = ?`, [userId], async (err, row) => {
        if (err) {
            console.error(`Error fetching token for user ${userId}:`, err);
            return;
        }

        const token = row ? row.accessToken : null;

        if (token) {
            try {
                const response = await axios.post('https://slack.com/api/users.profile.set', {
                    profile: {
                        status_text: statusText,
                        status_emoji: statusEmoji,
                    }
                }, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });

                console.log(`Update status response for user ${userId}:`, response.data);
            } catch (error) {
                console.error(`Error updating status for user ${userId}:`, error);
            }
        } else {
            console.warn(`No token found for user ${userId}`);
        }
    });
};

setInterval(() => {
    const statusText = 'gfds';
    const statusEmoji = ':smile:';

    db.all(`SELECT userId FROM tokens`, [], (err, rows) => {
        if (err) {
            console.error('Error fetching user IDs:', err);
            return;
        }

        rows.forEach(row => {
            updateStatus(row.userId, statusText, statusEmoji);
        });
    });
}, 60000);

const PORT = 5001;
app.listen(PORT, () => {
    console.log(`Server is running on http://127.0.0.1:${PORT}`);
});
