const express = require('express');
const databaseService = require('./services/databaseService');
const ewsService = require('./services/ewsService');
const slackService = require('./services/slackService');
const slackRoute = require('./routes/slackRoute');

const app = express();

const checkAppointmentAndSetStatus = async (userId) => {
    databaseService.getTokenByUserId(userId, async (err, row) => {
        if (err) {
            console.error('Error fetching token:', err);
            return;
        }

        const token = row ? row.accessToken : null;
        if (token) {
            const email = await slackService.fetchSlackUserEmail(token, userId);
            if (email) {
                const inMeeting = await ewsService.checkUserAppointmentStatus(email);
                const currentStatus = await slackService.fetchCurrentSlackStatus(token);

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
            }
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


