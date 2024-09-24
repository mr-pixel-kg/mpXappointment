const ews = require('ews-javascript-api');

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
            ews.AppointmentSchema.Subject,
            ews.AppointmentSchema.Start,
            ews.AppointmentSchema.End
        );

        const findResults = await service.FindItems(folderId, calendarView);
        return findResults.Items.some(appointment => now < appointment.End && oneHourLater > appointment.Start);
    } catch (error) {
        console.error('Error checking appointment status:', error);
        return false;
    }
};

module.exports = {
    checkUserAppointmentStatus,
};
