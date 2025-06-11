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
const INVISIBLE_CHAR = '\u200B';
let latestUserStatuses = [];
const checkAppointmentAndSetStatus = async (userId) => {
    try {
        logger.debug(`Checking appointment and Slack status for userId: ${userId}`);

        const baseManagedStatuses = [
            'Heute in mr. pixel KG (Neumarkt i.d.OPf) ',
            'Home-Office',
            'Heute im Homeoffice '
        ];

        const allowedStatusTexts = baseManagedStatuses;

        const isAppManagedText = (text) => {
            const normalized = (text || '');
            return normalized.endsWith(INVISIBLE_CHAR) || allowedStatusTexts.includes(normalized);
        };

        logger.debug(`Fetching token for userId: ${userId}`);
        const row = await new Promise((resolve, reject) => {
            databaseService.getTokenByUserId(userId, (err, row) => {
                if (err) return reject(err);
                resolve(row);
            });
        });

        const token = row?.accessToken;
        if (!token) {
            logger.warn(`No token found for userId: ${userId}`);
            return null;
        }

        logger.debug(`Fetching Slack user by token for userId: ${userId}`);
        const user = await slackService.fetchSlackUserId(token, userId);
        if (!user?.email) {
            logger.warn(`No email found for Slack userId: ${userId}`);
            return null;
        }

        logger.debug(`Checking appointment status for email: ${user.email}`);
        const { hasAppointment, wantedEmoji, wantedStatusText } = await ewsService.checkUserAppointmentStatus(user.email);

        logger.debug(`Appointment status for ${user.email}: ${hasAppointment}, Emoji: ${wantedEmoji}, Text: ${wantedStatusText}`);
        const currentStatus = await slackService.fetchCurrentSlackStatus(token);

        let statusEmoji = ':spiral_calendar_pad:';
        if (/^:.+?:$/.test(wantedEmoji)) {
            statusEmoji = wantedEmoji;
        } else if (wantedEmoji && splitter.countGraphemes(wantedEmoji) === 1) {
            const converted = emoji.unemojify(wantedEmoji);
            if (converted !== wantedEmoji) {
                logger.debug(`Converted emoji "${wantedEmoji}" to "${converted}"`);
                statusEmoji = converted;
            }
        }

        let statusText;
        if (wantedStatusText?.trim()) {
            const clean = wantedStatusText.trim().replace(INVISIBLE_CHAR, '');
            statusText = clean + INVISIBLE_CHAR;
        } else {
            statusText = 'In einem Meeting' + INVISIBLE_CHAR;
        }

        const currentText = currentStatus.statusText || '';
        const currentEmoji = currentStatus.statusEmoji || '';
        const isAppManaged = isAppManagedText(currentText);

        logger.debug(`Current Slack status for ${user.email}: Text="${currentText}", Emoji="${currentEmoji}", AppManaged=${isAppManaged}`);

        if (hasAppointment) {
            if (isAppManaged && (currentText !== statusText || currentEmoji !== statusEmoji)) {
                logger.info(`Updating Slack status for ${userId}: Text="${statusText}", Emoji="${statusEmoji}"`);
                await slackService.updateStatus(userId, token, statusText, statusEmoji);
            } else {
                logger.debug(`No Slack status update needed for ${userId}`);
            }
        } else if (isAppManaged) {
            logger.info(`Clearing Slack status for user ${userId}`);
            await slackService.updateStatus(userId, token, '', '');
        } else {
            logger.info(`User-managed status detected for ${userId}; skipping update`);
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
        logger.error(`Error in checkAppointmentAndSetStatus for ${userId}:`, error);
        return null;
    }
};
const checkAppointmentsPeriodically = async () => {
    try {
        logger.debug('Fetching all user IDs for appointment check...');
        const rows = await new Promise((resolve, reject) => {
            databaseService.fetchAllUserIds((err, rows) => {
                if (err) return reject(err);
                resolve(rows);
            });
        });

        logger.debug(`Total users fetched: ${rows.length}`);
        const statuses = await Promise.all(rows.map(r => checkAppointmentAndSetStatus(r.userId)));
        latestUserStatuses = statuses.filter(Boolean);
        logger.debug(`Updated statuses for ${latestUserStatuses.length} users.`);
    } catch (error) {
        logger.error('Error during periodic appointment check:', error);
    } finally {
        setTimeout(checkAppointmentsPeriodically, 10_000); // 10 seconds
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

const PORT = process.env.SLACK_PORT || 4000;
app.listen(PORT, () => {
    logger.log(`Server running on port ${PORT}`);
});

checkAppointmentsPeriodically().then(() => logger.log('Started Slack sync'));
