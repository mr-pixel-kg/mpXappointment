const express = require('express');
const axios = require('axios');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const app = express();
const ews = require('ews-javascript-api');

const CLIENT_ID = '996193976994.7754909166661';
const CLIENT_SECRET = '3c8be6afedf71453bc02eb997bcde36f';
const REDIRECT_URI = 'https://09c2-2a02-d180-4800-d900-79a3-7459-54fd-af7c.ngrok-free.app/slack/callback';

const service = new ews.ExchangeService(ews.ExchangeVersion.Exchange2010);
service.Credentials = new ews.WebCredentials(process.env.EMAIL, process.env.PASSWORD);
service.Url = new ews.Uri(process.env.URL);

const db = new sqlite3.Database('userTokens.db');

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS tokens (
              userId TEXT PRIMARY KEY,
              accessToken TEXT NOT NULL
            )`);
});


async function checkUserAppointmentStatus(email) {
    try {
        const mailbox = new ews.Mailbox(email);
        const folderId = new ews.FolderId(ews.WellKnownFolderName.Calendar, mailbox);

        const now = new ews.DateTime(new Date());
        const oneHourLater = new ews.DateTime(new Date(Date.now() + 1000));

        const calendarView = new ews.CalendarView(now, oneHourLater);
        calendarView.PropertySet = new ews.PropertySet(
            ews.BasePropertySet.IdOnly,
            ews.AppointmentSchema.Subject,
            ews.AppointmentSchema.Start,
            ews.AppointmentSchema.End
        );

        const findResults = await service.FindItems(folderId, calendarView);
        const hasOngoingAppointment = findResults.Items.some(appointment =>
            now < appointment.End && oneHourLater > appointment.Start
        );

        console.log(`Checked calendar for ${email}. Ongoing appointment: ${hasOngoingAppointment}`);
        return hasOngoingAppointment;
    } catch (error) {
        console.log(error);
        return false;
    }
}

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

            if (response.data.ok) {
                const accessToken = response.data.authed_user.access_token;
                const userId = response.data.authed_user.id;

                if (accessToken) {
                    db.run(`INSERT OR REPLACE INTO tokens (userId, accessToken) VALUES (?, ?)`, [userId, accessToken], (err) => {
                        if (err) {
                            return res.status(500).send('Internal server error');
                        }
                        return res.send(`App installed! Token for user ${userId} is stored.`);
                    });
                } else {
                    return res.status(400).send('Access token not found in response.');
                }
            } else {
                return res.status(400).send('Failed to install app: ' + (response.data.error || 'Unknown error'));
            }
        } catch (error) {
            return res.status(500).send('Internal server error');
        }
    } else {
        return res.status(400).send('No code provided');
    }
});

const updateStatus = async (userId, statusText, statusEmoji) => {
    db.get(`SELECT accessToken FROM tokens WHERE userId = ?`, [userId], async (err, row) => {
        if (err) {
            return;
        }

        const token = row ? row.accessToken : null;

        if (token) {
            try {
                await axios.post('https://slack.com/api/users.profile.set', {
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
            } catch (error) {
                console.error(`Error updating status for user ${userId}:`, error);
            }
        }
    });
};

const fetchSlackUserEmail = async (token, userId) => {
    try {
        const response = await axios.get('https://slack.com/api/users.info', {
            params: { user: userId },
            headers: { Authorization: `Bearer ${token}` }
        });

        if (response.data.ok) {
            return response.data.user.profile.email;
        }
    } catch (error) {
        console.error('Error fetching Slack user email:', error);
    }
    return null;
};
const fetchCurrentSlackStatus = async (token) => {
    try {
        const response = await axios.get('https://slack.com/api/users.profile.get', {
            headers: { Authorization: `Bearer ${token}` }
        });

        if (response.data.ok) {
            return {
                statusText: response.data.profile.status_text,
                statusEmoji: response.data.profile.status_emoji
            };
        }
    } catch (error) {
        console.error('Error fetching Slack user status:', error);
    }
    return { statusText: '', statusEmoji: '' };
};

const checkAppointmentAndSetStatus = async (userId) => {
    db.get(`SELECT accessToken FROM tokens WHERE userId = ?`, [userId], async (err, row) => {
        if (err) {
            console.error('Error fetching token:', err);
            return;
        }

        const token = row ? row.accessToken : null;
        if (token) {
            const email = await fetchSlackUserEmail(token, userId);
            if (email) {
                const inMeeting = await checkUserAppointmentStatus(email);

                const currentStatus = await fetchCurrentSlackStatus(token);

                if (inMeeting) {
                    if (currentStatus.statusText !== 'In einem Meeting' || currentStatus.statusEmoji !== ':spiral_calendar_pad:') {
                        await updateStatus(userId, 'In einem Meeting', ':spiral_calendar_pad:');
                    }
                } else {
                    if (currentStatus.statusText === 'In einem Meeting' && currentStatus.statusEmoji === ':spiral_calendar_pad:') {
                        await updateStatus(userId, '', '');
                    }
                }
            }
        }
    });
};

setInterval(() => {
    db.all(`SELECT userId FROM tokens`, [], (err, rows) => {
        if (err) {
            console.error('Error fetching user IDs:', err);
            return;
        }

        rows.forEach(row => {
            checkAppointmentAndSetStatus(row.userId);
        });
    });
}, 10000);

const PORT = 5001;
app.listen(PORT, () => {
    console.log(`Server is running on http://127.0.0.1:${PORT}`);
});
