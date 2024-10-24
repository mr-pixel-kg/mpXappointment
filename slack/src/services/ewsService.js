const ews = require('ews-javascript-api');
const logger = require('../utils/logger')
const service = new ews.ExchangeService(ews.ExchangeVersion.Exchange2010);

service.Credentials = new ews.WebCredentials(process.env.EMAIL, process.env.PASSWORD);
service.Url = new ews.Uri(process.env.URL);

const checkUserAppointmentStatus = async (email) => {
    try {
        const mailbox = new ews.Mailbox(email);
        const folderId = new ews.FolderId(ews.WellKnownFolderName.Calendar, mailbox);
        const now = new ews.DateTime(new Date());
        const oneHourLater = new ews.DateTime(new Date(Date.now() + 1000));
        const calendarView = new ews.CalendarView(now, oneHourLater);

        calendarView.PropertySet = new ews.PropertySet(
            ews.BasePropertySet.IdOnly,
            ews.AppointmentSchema.Subject
        );

        const findResults = await service.FindItems(folderId, calendarView);

        for (let appointment of findResults.Items) {
            await appointment.Load(new ews.PropertySet(
                ews.AppointmentSchema.Start,
                ews.AppointmentSchema.End,
                ews.AppointmentSchema.Body,
                ews.AppointmentSchema.LegacyFreeBusyStatus,
            ));
            const bodyText = appointment.Body ? appointment.Body.Text : null;
            if (bodyText && bodyText.toLowerCase().includes("mpxignore")) {
                continue;
            }

            const appointmentStatus = appointment.LegacyFreeBusyStatus;

            if (appointmentStatus === ews.LegacyFreeBusyStatus.Free) {
                continue;
            }



            if (appointment.Start && appointment.End && now < appointment.End && oneHourLater > appointment.Start) {
                return true;
            }
        }

        return false;
    } catch (error) {
        logger.error('Error checking appointment status: ' + error);
        return false;
    }
};

module.exports = {
    checkUserAppointmentStatus,
};
