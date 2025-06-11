const express = require('express');
const databaseService = require('./services/databaseService');
const ewsService = require('./services/ewsService');
const slackService = require('./services/slackService');
const slackRoute = require('./routes/slackRoute');
const authMiddleware = require('./middlewares/authMiddleware');
const cors = require('cors');
const logger = require('./utils/logger');
const emoji = require('node-emoji');
const Graphemer = require('graphemer').default;

const app = express();
require('./utils/envValidator');

const splitter = new Graphemer();
let latestUserStatuses = [];
const checkAppointmentAndSetStatus = async (userId) => {
    try {
        const allowedStatusTexts = [
            'Heute in mr. pixel KG (Neumarkt i.d.OPf) ',
            'Home-Office',
            'Heute im Homeoffice '
        ];


        const isAppManagedText = (text) => {
            const normalized = (text || '');
            return normalized.endsWith(' ') || allowedStatusTexts.includes(normalized);
        };

        const row = await new Promise((resolve, reject) => {
            databaseService.getTokenByUserId(userId, (err, row) => {
                if (err) return reject(err);
                resolve(row);
            });
        });

        const token = row?.accessToken;
        if (!token) return null;

        const user = await slackService.fetchSlackUserId(token, userId);
        if (!user?.email) return null;

        const {
            hasAppointment,
            wantedEmoji,
            wantedStatusText
        } = await ewsService.checkUserAppointmentStatus(user.email);

        const currentStatus = await slackService.fetchCurrentSlackStatus(token);
        let statusEmoji = ':spiral_calendar_pad:';
        let statusText;

        if (/^:.+?:$/.test(wantedEmoji)) {
            statusEmoji = wantedEmoji;
        } else if (wantedEmoji && splitter.countGraphemes(wantedEmoji) === 1) {
            const converted = emoji.unemojify(wantedEmoji);
            if (converted !== wantedEmoji) statusEmoji = converted;
        }

        if (wantedStatusText) {
            statusText = wantedStatusText + ' ';
        } else {
            statusText = 'In einem Meeting' + ' ';
        }

        const currentText = (currentStatus.statusText || '');
        const currentEmoji = currentStatus.statusEmoji || '';
        const isAppManaged = isAppManagedText(currentText);

        if (hasAppointment) {
            if (isAppManaged && (currentText !== statusText || currentEmoji !== statusEmoji)) {
                logger.info(`Setting Slack status for user ${userId}`);
                await slackService.updateStatus(userId, token, statusText, statusEmoji);
            }
        } else if (isAppManaged) {
            logger.info(`Clearing Slack status for user ${userId}`);
            await slackService.updateStatus(userId, token, '', '');
        } else {
            logger.info(`Skipping status update for user ${userId}; user-managed status detected.`);
        }

        const updatedStatus = await slackService.fetchCurrentSlackStatus(token);

        return {
            userId,
            username: user.real_name || 'unknown',
            email: user.email,
            inMeeting: hasAppointment,
            currentStatusText: updatedStatus.statusText,
            currentStatusEmoji: updatedStatus.statusEmoji,
        };

    } catch (error) {
        logger.error(`Error in checkAppointmentAndSetStatus for ${userId}: ${error}`);
        return null;
    }
};


const checkAppointmentsPeriodically = async () => {
    try {
        const rows = await new Promise((resolve, reject) => {
            databaseService.fetchAllUserIds((err, rows) => {
                if (err) return reject(err);
                resolve(rows);
            });
        });

        const statuses = await Promise.all(rows.map(r => checkAppointmentAndSetStatus(r.userId)));
        latestUserStatuses = statuses.filter(Boolean);
    } catch (error) {
        logger.error('Error during periodic appointment check:', error);
    } finally {
        setTimeout(checkAppointmentsPeriodically, 10_000); // 10 sek
    }
};

exports.removeUserStatusById = (userId) => {
    if (!latestUserStatuses) return;

    const before = latestUserStatuses.length;
    latestUserStatuses = latestUserStatuses.filter(s => s.userId !== userId);
    const after = latestUserStatuses.length;

    if (before > after) {
        logger.info(`User status for ${userId} removed`);
    } else {
        logger.warn(`User status for ${userId} not found`);
    }
};

// CORS config
app.use(cors({
    origin: (origin, cb) => {
        if (!origin || process.env.BASE_URL?.includes(origin)) cb(null, true);
        else cb(new Error('Not allowed by CORS'));
    },
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
}));

app.use('/', slackRoute);

app.get('/statuses', authMiddleware.adminAuth, (req, res) => {
    res.status(200).json(latestUserStatuses);
});

app.post('/reset', authMiddleware.adminAuth, async (req, res) => {
    try {
        await new Promise((resolve, reject) => {
            databaseService.resetDatabase(err => err ? reject(err) : resolve());
        });
        latestUserStatuses = [];
        res.status(200).send('Database reset successfully.');
    } catch (error) {
        logger.error('Failed to reset database:', error);
        res.status(500).send('Reset failed.');
    }
});

const clearAllSlackStatuses = async () => {
    try {
        const rows = await new Promise((resolve, reject) => {
            databaseService.fetchAllUserIds((err, rows) => {
                if (err) return reject(err);
                resolve(rows);
            });
        });

        await Promise.all(rows.map(async ({ userId }) => {
            try {
                const row = await new Promise((resolve, reject) => {
                    databaseService.getTokenByUserId(userId, (err, data) => {
                        if (err) return reject(err);
                        resolve(data);
                    });
                });

                const token = row?.accessToken;
                if (token) {
                    await slackService.updateStatus(userId, token, '', '');
                    logger.info(`Cleared Slack status for user ${userId}`);
                }
            } catch (err) {
                logger.error(`Failed to clear Slack status for user ${userId}:`, err);
            }
        }));

        logger.info('All Slack statuses have been cleared due to RESET_SLACK');
    } catch (err) {
        logger.error('Error clearing Slack statuses on startup:', err);
    }
};
(async () => {
    if (process.env.RESET_SLACK === 'true') {
        await clearAllSlackStatuses();
    }
    await checkAppointmentsPeriodically();
    logger.log('Started Slack sync');
})();

const PORT = process.env.SLACK_PORT || 4000;
app.listen(PORT, () => {
    logger.log(`Server running on port ${PORT}`);
});

//checkAppointmentsPeriodically().then(() => logger.log('Started Slack sync'));
