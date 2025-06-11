const express = require('express');
const cors = require('cors');
const emoji = require('node-emoji');
const Graphemer = require('graphemer').default;

const databaseService = require('./services/databaseService');
const ewsService = require('./services/ewsService');
const slackService = require('./services/slackService');
const slackRoute = require('./routes/slackRoute');
const authMiddleware = require('./middlewares/authMiddleware');
const logger = require('./utils/logger');
require('./utils/envValidator');

const app = express();
const splitter = new Graphemer();

let latestUserStatuses = [];

const ALLOWED_TEXTS = [
    'Heute in mr. pixel KG (Neumarkt i.d.OPf)',
    'Home-Office',
    'Heute im Homeoffice'
];

const isAppManagedText = (text) => {
    return ALLOWED_TEXTS.includes(text || '');
};

const normalizeEmoji = (emojiInput) => {
    if (/^:.+?:$/.test(emojiInput)) return emojiInput;
    if (splitter.countGraphemes(emojiInput) === 1) {
        const converted = emoji.unemojify(emojiInput);
        return converted !== emojiInput ? converted : ':spiral_calendar_pad:';
    }
    return ':spiral_calendar_pad:';
};

const checkAppointmentAndSetStatus = async (userId) => {
    try {
        const row = await new Promise((resolve, reject) => {
            databaseService.getTokenByUserId(userId, (err, data) => err ? reject(err) : resolve(data));
        });

        const token = row?.accessToken;
        if (!token) return null;

        const user = await slackService.fetchSlackUserId(token, userId);
        if (!user?.email) return null;

        const { hasAppointment, wantedEmoji, wantedStatusText } = await ewsService.checkUserAppointmentStatus(user.email);
        const currentStatus = await slackService.fetchCurrentSlackStatus(token);

        const statusEmoji = normalizeEmoji(wantedEmoji || '');
        const statusText = wantedStatusText || 'In einem Meeting';
        const isAppManaged = isAppManagedText(currentStatus.statusText);

        if (hasAppointment) {
            if (isAppManaged && (currentStatus.statusText !== statusText || currentStatus.statusEmoji !== statusEmoji)) {
                logger.info(`Updating Slack status for user ${userId}`);
                await slackService.updateStatus(userId, token, statusText, statusEmoji);
            }
        } else if (isAppManaged) {
            logger.info(`Clearing Slack status for user ${userId}`);
            await slackService.updateStatus(userId, token, '', '');
        } else {
            logger.info(`Skipping user-managed status for ${userId}`);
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
        logger.error(`Error checking appointment for ${userId}: ${error.message}`);
        return null;
    }
};

const checkAppointmentsPeriodically = async () => {
    try {
        const users = await new Promise((resolve, reject) => {
            databaseService.fetchAllUserIds((err, rows) => err ? reject(err) : resolve(rows));
        });

        const statuses = await Promise.all(users.map(u => checkAppointmentAndSetStatus(u.userId)));
        latestUserStatuses = statuses.filter(Boolean);
    } catch (err) {
        logger.error('Periodic check failed:', err);
    } finally {
        setTimeout(checkAppointmentsPeriodically, 10_000);
    }
};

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
        logger.error('Database reset failed:', error);
        res.status(500).send('Reset failed.');
    }
});

exports.removeUserStatusById = (userId) => {
    const initialLength = latestUserStatuses.length;
    latestUserStatuses = latestUserStatuses.filter(s => s.userId !== userId);

    if (latestUserStatuses.length < initialLength) {
        logger.info(`Removed user status for ${userId}`);
    } else {
        logger.warn(`No status found for user ${userId}`);
    }
};

const PORT = process.env.SLACK_PORT || 4000;
app.listen(PORT, () => {
    logger.log(`Server running on port ${PORT}`);
});

checkAppointmentsPeriodically().then(() => logger.log('Started Slack sync'));
