const express = require('express');
const axios = require('axios');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const ews = require('ews-javascript-api');

const app = express();
const service = new ews.ExchangeService(ews.ExchangeVersion.Exchange2010);

service.Credentials = new ews.WebCredentials(process.env.EMAIL, process.env.PASSWORD);
service.Url = new ews.Uri(process.env.URL);

const fs = require('fs');
const path = './data';

if (!fs.existsSync(path)) {
    fs.mkdirSync(path);
}


const db = new sqlite3.Database('./data/userTokens.db');




db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS tokens (
                                                  userId TEXT PRIMARY KEY,
                                                  accessToken TEXT NOT NULL
            )`);
});


const checkUserAppointmentStatus = async (email) => {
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

const getTokenByUserId = (userId, callback) => {
    db.get(`SELECT accessToken FROM tokens WHERE userId = ?`, [userId], callback);
};

const fetchSlackUserEmail = async (token, userId) => {
    try {
        const response = await axios.get('https://slack.com/api/users.info', {
            params: { user: userId },
            headers: { Authorization: `Bearer ${token}` }
        });

        return response.data.ok ? response.data.user.profile.email : null;
    } catch (error) {
        console.error('Error fetching Slack user email:', error);
        return null;
    }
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
    getTokenByUserId(userId, async (err, row) => {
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
                    console.log(currentStatus)
                    if (currentStatus.statusText === 'Heute in mr. pixel KG (Neumarkt i.d.OPf) ' || currentStatus.statusText === 'Home-Office '){
                        if (currentStatus.statusText !== 'In einem Meeting' || currentStatus.statusEmoji !== ':spiral_calendar_pad:') {
                            await updateStatus(userId, 'In einem Meeting', ':spiral_calendar_pad:');
                        }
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

const updateStatus = async (userId, statusText, statusEmoji) => {
    getTokenByUserId(userId, async (err, row) => {
        if (err || !row) {
            console.error(`Error updating status for user ${userId}: No token found`);
            return;
        }

        const token = row.accessToken;
        try {
            await axios.post('https://slack.com/api/users.profile.set', {
                profile: { status_text: statusText, status_emoji: statusEmoji }
            }, {
                headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
            });
        } catch (error) {
            console.error(`Error updating status for user ${userId}:`, error);
        }
    });
};

const checkAppointmentsPeriodically = async () => {
    try {
        db.all(`SELECT userId FROM tokens`, [], async (err, rows) => {
            if (err) {
                console.error('Error fetching user IDs:', err);
                return;
            }

            await Promise.all(rows.map(row => checkAppointmentAndSetStatus(row.userId)));
        });
    } catch (error) {
        console.error('Error during appointment check:', error);
    } finally {
        setTimeout(checkAppointmentsPeriodically, 10000);
    }
};



app.get('/', async (req, res) => {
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
                    db.run(`INSERT OR REPLACE INTO tokens (userId, accessToken) VALUES (?, ?)`, [userId, accessToken], (err) => {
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


checkAppointmentsPeriodically();


const PORT = process.env.SLACK_PORT || 4000;
app.listen(PORT, () => {
    console.log(`Server is running on ${PORT}`);
});
