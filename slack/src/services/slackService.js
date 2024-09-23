const { WebClient } = require('@slack/web-api');
const ews = require('ews-javascript-api');

const token = process.env.SLACK_API_KEY;
const client = new WebClient(token);

let usersStore = {};

const service = new ews.ExchangeService(ews.ExchangeVersion.Exchange2010);
service.Credentials = new ews.WebCredentials(process.env.EMAIL, process.env.PASSWORD);
service.Url = new ews.Uri(process.env.URL);

function formatTimestamp() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

function logError(error) {
    const timestamp = formatTimestamp();
    if (process.env.LOG_LEVEL === 'debug') {
        console.error(`[${timestamp}] ERROR: ${error}`);
    } else if (process.env.LOG_LEVEL === 'normal') {
        console.log(`[${timestamp}] ERROR: There was an error.`);
    }
}

function logMessage(message) {
    const timestamp = formatTimestamp();
    if (process.env.LOG_LEVEL === 'silent') {
        if (message === 'Slack status update process completed...') {
            console.log(`[${timestamp}] ${message}`);
        }
    } else if (process.env.LOG_LEVEL === 'debug' || process.env.LOG_LEVEL === 'normal') {
        console.log(`[${timestamp}] ${message}`);
    }
}

async function fetchAndSaveUsers() {
    try {
        const result = await client.users.list();
        saveUsers(result.members);
        logMessage("Fetched and saved users from Slack.");

        for (const user of result.members) {
            const userId = user.id;

            if (!user.token || !(await isTokenValid(user.token))) {
                logMessage(`Token missing or invalid for user ${userId}. Revoking access.`);
                await revokeUserToken(userId);
            }
        }
    } catch (error) {
        logError(error);
    }
}

async function isTokenValid(token) {
    try {
        const authTestResponse = await client.auth.test({
            token: token
        });
        return authTestResponse.ok;
    } catch (error) {
        logError(error);
        return false;
    }
}

async function revokeUserToken(userId) {
    try {
        await client.auth.revoke({
            user: userId
        });
        logMessage(`Revoked token for user ${userId}.`);
    } catch (error) {
        logError(error);
    }
}

function saveUsers(usersArray) {
    usersArray.forEach(user => {
        const userId = user.id;
        usersStore[userId] = user;
    });
}

async function getUserEmail(userId) {
    try {
        const result = await client.users.info({ user: userId });
        logMessage(`Fetched email for user ${userId}: ${result.user.profile.email}`);
        return result.user.profile.email;
    } catch (error) {
        logError(error);
        return null;
    }
}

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

        logMessage(`Checked calendar for ${email}. Ongoing appointment: ${hasOngoingAppointment}`);
        return hasOngoingAppointment;
    } catch (error) {
        logError(error);
        return false;
    }
}

async function getCurrentSlackStatus(userId) {
    try {
        const result = await client.users.profile.get({ user: userId });
        logMessage(`Fetched current Slack status for user ${userId}: ${result.profile.status_text}`);
        return result.profile.status_text;
    } catch (error) {
        logError(error);
        return null;
    }
}

async function updateSlackStatus(userId, statusText, statusEmoji) {
    try {
        await client.users.profile.set({
            user: userId,
            profile: {
                status_text: statusText,
                status_emoji: statusEmoji,
                status_expiration: 0
            }
        });
        logMessage(`Updated Slack status for user ${userId} to "${statusText}" with emoji "${statusEmoji}".`);
    } catch (error) {
        logError(error);
    }
}

async function checkAndUpdateUserStatuses() {
    await fetchAndSaveUsers();
    for (const userId in usersStore) {
        const email = await getUserEmail(userId);

        if (email) {
            const hasAppointment = await checkUserAppointmentStatus(email);
            const currentStatus = await getCurrentSlackStatus(userId);

            if (hasAppointment) {
                if (currentStatus === 'Heute in mr. pixel KG (Neumarkt i.d.OPf)' || currentStatus === 'Home-Office' || currentStatus === 'Im Urlaub' || currentStatus === 'Kurz nicht da' || currentStatus === 'Mittagspause') {
                    if (currentStatus !== 'In einem Meeting'){
                        await updateSlackStatus(userId, 'In einem Meeting', ':spiral_calendar_pad:');
                    }
                }
            } else {
                if (currentStatus === 'In einem Meeting') {
                    await updateSlackStatus(userId, '', '');
                }
            }
        }
    }
    logMessage("Slack status update process completed...")
}

module.exports = {
    checkAndUpdateUserStatuses
};
