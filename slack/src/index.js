const express = require('express');
const databaseService = require('./services/databaseService');
const ewsService = require('./services/ewsService');
const slackService = require('./services/slackService');
const slackRoute = require('./routes/slackRoute');
const authMiddleware = require('./middlewares/authMiddleware');
const cors = require('cors');
const {adminAuth} = require("./middlewares/authMiddleware");
const app = express();
require('./utils/envValidator');
const logger = require('./utils/logger');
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

                            const newStatus = await slackService.fetchCurrentSlackStatus(token);

                            userData = {
                                userId: userId,
                                username: user.real_name,
                                email: user.email,
                                inMeeting: inMeeting,
                                currentStatusText: newStatus.statusText,
                                currentStatusEmoji: newStatus.statusEmoji,
                            }


                        }
                    }
                } else {
                    if (currentStatus.statusText === 'In einem Meeting' && currentStatus.statusEmoji === ':spiral_calendar_pad:') {
                        await slackService.updateStatus(userId, token, '', '');

                        const newStatus = await slackService.fetchCurrentSlackStatus(token);

                        userData = {
                            userId: userId,
                            username: user.real_name,
                            email: user.email,
                            inMeeting: inMeeting,
                            currentStatusText: newStatus.statusText,
                            currentStatusEmoji: newStatus.statusEmoji,
                        }

                    }
                }

                return userData;

            }

            return userData;

        }
    } catch (error) {
        logger.error('Error in checkAppointmentAndSetStatus:', error);
    }
    return null;
};
let latestUserStatuses;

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

        //console.table(filteredStatuses);
        latestUserStatuses = filteredStatuses;

    } catch (error) {
        logger.error('Error during appointment check:', error);
    } finally {
        setTimeout(checkAppointmentsPeriodically, 10000);
    }
};

exports.removeUserStatusById = (userId) => {
    if (!latestUserStatuses) {
        logger.warn('latestUserStatuses is not initialized or is empty.');
        return;
    }

    const initialLength = latestUserStatuses.length;
    latestUserStatuses = latestUserStatuses.filter(status => status.userId !== userId);

    if (latestUserStatuses.length < initialLength) {
        logger.log(`User status for user ID ${userId} has been removed.`);
    } else {
        logger.warn(`No user status found for user ID ${userId}.`);
    }
};



const allowedOrigins = [process.env.BASE_URL];
app.use(cors({
    origin: (origin, callback) => {
        if (allowedOrigins.includes(origin) || !origin) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
}));

app.use('/', slackRoute);

app.get('/statuses', authMiddleware.adminAuth, (req, res) => {
    res.status(200).json(latestUserStatuses);
})

const PORT = process.env.SLACK_PORT || 4000;
app.listen(PORT, () => {
    logger.log(`Server is running on ${PORT}`);
});

app.post('/reset', adminAuth, async (req, res) => {
    try {
        await new Promise((resolve, reject) => {
            databaseService.resetDatabase((err) => {
                if (err) return reject(err);
                resolve();
            });
        });

        latestUserStatuses = [];

        return res.status(200).send('Database has been reset successfully.');
    } catch (error) {
        logger.error('Error resetting the database:', error);
        return res.status(500).send('Failed to reset the database.');
    }
});



checkAppointmentsPeriodically().then(() => logger.log("Started synchronization"));
