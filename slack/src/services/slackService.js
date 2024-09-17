const { WebClient } = require('@slack/web-api');
const ews = require('ews-javascript-api');

const token = process.env.SLACK_API_KEY;
const client = new WebClient(token);

let usersStore = {};

const service = new ews.ExchangeService(ews.ExchangeVersion.Exchange2010);
service.Credentials = new ews.WebCredentials(process.env.EMAIL, process.env.PASSWORD);
service.Url = new ews.Uri(process.env.URL);

async function fetchAndSaveUsers() {
    try {
        const result = await client.users.list();
        saveUsers(result.members);
    } catch (error) {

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
        return result.user.profile.email;
    } catch (error) {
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

        return hasOngoingAppointment;
    } catch (error) {
        return false;
    }
}

async function getCurrentSlackStatus(userId) {
    try {
        const result = await client.users.profile.get({ user: userId });
        return result.profile.status_text;
    } catch (error) {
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
    } catch (error) {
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
                if (currentStatus !== 'im Termin') {
                    await updateSlackStatus(userId, 'im Termin', ':calendar:');
                }
            } else {
                if (currentStatus === 'im Termin') {
                    await updateSlackStatus(userId, '', '');
                }
            }
        }
    }
}

module.exports = {
    checkAndUpdateUserStatuses
};
