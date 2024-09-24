const express = require('express');
const databaseService = require('./services/databaseService');
const ewsService = require('./services/ewsService');
const slackService = require('./services/slackService');
const slackRoute = require('./routes/slackRoute');
let chalk;

(async () => {
    chalk = (await import('chalk')).default;
})();

const app = express();

const checkAppointmentAndSetStatus = async (userId) => {
    try {
        const row = await new Promise((resolve, reject) => {
            databaseService.getTokenByUserId(userId, (err, row) => {
                if (err) return reject(err);
                resolve(row);
            });
        });

        const token = row ? row.accessToken : null;
        if (token) {
            const user = await slackService.fetchSlackUserId(token, userId);

            let userData = {
                userId: userId,
                username: "unknown",
                email: "unknown",
                inMeeting: "unknown",
                currentStatusText: "unknown",
                currentStatusEmoji: "unknown",
            };

            if (user && user.email) {
                const inMeeting = await ewsService.checkUserAppointmentStatus(user.email);
                const currentStatus = await slackService.fetchCurrentSlackStatus(token);

                userData = {
                    userId: userId,
                    username: user.real_name,
                    email: user.email,
                    inMeeting: inMeeting,
                    currentStatusText: currentStatus.statusText,
                    currentStatusEmoji: currentStatus.statusEmoji,
                };

                if (inMeeting) {
                    if (currentStatus.statusText === 'Heute in mr. pixel KG (Neumarkt i.d.OPf) ' || currentStatus.statusText === 'Home-Office' || currentStatus.statusText === 'Heute im Homeoffice ') {
                        if (currentStatus.statusText !== 'In einem Meeting' || currentStatus.statusEmoji !== ':spiral_calendar_pad:') {
                            await slackService.updateStatus(userId, token, 'In einem Meeting', ':spiral_calendar_pad:');
                        }
                    }
                } else {
                    if (currentStatus.statusText === 'In einem Meeting' && currentStatus.statusEmoji === ':spiral_calendar_pad:') {
                        await slackService.updateStatus(userId, token, '', '');
                    }
                }
                return userData;
            }
            return userData;
        }
    } catch (error) {
        console.error('Error in checkAppointmentAndSetStatus:', error);
    }
    return null;
};

const checkAppointmentsPeriodically = async () => {
    try {
        const rows = await new Promise((resolve, reject) => {
            databaseService.fetchAllUserIds((err, rows) => {
                if (err) return reject(err);
                resolve(rows);
            });
        });

        const userStatuses = await Promise.all(rows.map(row => checkAppointmentAndSetStatus(row.userId)));

        const filteredStatuses = userStatuses.filter(status => status !== null);

        const coloredStatuses = filteredStatuses.map(status => ({
            ...status,
            inMeeting: status.inMeeting ? chalk.green(status.inMeeting) : chalk.red(status.inMeeting)
        }));

        console.table(coloredStatuses);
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

checkAppointmentsPeriodically().then(() => console.log("Started synchronization"));
