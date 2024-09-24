const express = require('express');
const databaseService = require('./services/databaseService');
const ewsService = require('./services/ewsService');
const slackService = require('./services/slackService');
const slackRoute = require('./routes/slackRoute');

const app = express();

const userStatusMap = new Map();

const checkAppointmentAndSetStatus = async (userId) => {
    userStatusMap.set(userId, { syncing: true, inMeeting: false, currentStatus: 'Checking...' });

    databaseService.getTokenByUserId(userId, async (err, row) => {
        if (err) {
            console.error('Error fetching token:', err);
            userStatusMap.set(userId, { syncing: false, inMeeting: false, currentStatus: 'Error fetching token' });
            return;
        }

        const token = row ? row.accessToken : null;
        if (token) {
            const email = await slackService.fetchSlackUserEmail(token, userId);
            if (email) {
                const inMeeting = await ewsService.checkUserAppointmentStatus(email);
                const currentStatus = await slackService.fetchCurrentSlackStatus(token);

                userStatusMap.set(userId, {
                    syncing: false,
                    inMeeting: inMeeting,
                    currentStatus: currentStatus.statusText,
                });


                if (inMeeting) {
                    if (currentStatus.statusText === 'Heute in mr. pixel KG (Neumarkt i.d.OPf) ' || currentStatus.statusText === 'Home-Office') {
                        if (currentStatus.statusText !== 'In einem Meeting' || currentStatus.statusEmoji !== ':spiral_calendar_pad:') {
                            await slackService.updateStatus(userId, token, 'In einem Meeting', ':spiral_calendar_pad:');
                        }
                    }
                } else {
                    if (currentStatus.statusText === 'In einem Meeting' && currentStatus.statusEmoji === ':spiral_calendar_pad:') {
                        await slackService.updateStatus(userId, token, '', '');
                    }
                }
            } else {
                userStatusMap.set(userId, { syncing: false, inMeeting: false, currentStatus: 'No email found' });
            }
        } else {
            userStatusMap.set(userId, { syncing: false, inMeeting: false, currentStatus: 'No token found' });
        }
    });
};

const checkAppointmentsPeriodically = async () => {
    try {
        databaseService.fetchAllUserIds(async (err, rows) => {
            if (err) {
                console.error('Error fetching user IDs:', err);
                return;
            }

            await Promise.all(rows.map(row => checkAppointmentAndSetStatus(row.userId)));

            console.clear();
            console.table(Array.from(userStatusMap.entries()).map(([userId, status]) => ({ userId, ...status })));
        });
    } catch (error) {
        console.error('Error during appointment check:', error);
    } finally {
        setTimeout(checkAppointmentsPeriodically, 10000);
    }
};

app.use('/', slackRoute);

const PORT = process.env.SLACK_PORT || 4000;
app.listen(PORT, () => {
    console.log(`Server is running on ${PORT}`);
});

checkAppointmentsPeriodically().then(r =>
    console.log("Started synchronization")
);
