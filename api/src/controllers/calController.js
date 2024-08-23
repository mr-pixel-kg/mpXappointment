const ews = require('ews-javascript-api');

const service = new ews.ExchangeService(ews.ExchangeVersion.Exchange2010);
service.Credentials = new ews.WebCredentials(process.env.USERNAME, process.env.PASSWORD);
service.Url = new ews.Uri(process.env.URL);

const getAvailableAppointments = async (req, res) => {
    const { email } = req.query;

    if (!email) {
        return res.status(400).json({ message: 'Email is required' });
    }

    try {
        const mailbox = new ews.Mailbox(email);
        const folderId = new ews.FolderId(ews.WellKnownFolderName.Calendar, mailbox);


        const startDate = new ews.DateTime(new Date());

        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + 30);

        const endDate = new ews.DateTime(futureDate);

        const calendarView = new ews.CalendarView(startDate, endDate);
        calendarView.PropertySet = new ews.PropertySet(
            ews.BasePropertySet.IdOnly,
            ews.AppointmentSchema.Subject,
            ews.AppointmentSchema.Start,
            ews.AppointmentSchema.End,
            ews.AppointmentSchema.Location
        );


        const findResults = await service.FindItems(folderId, calendarView);


        const appointments = findResults.Items.map(appointment => ({
            subject: appointment.Subject,
            start: appointment.Start.ToISOString(),
            end: appointment.End.ToISOString(),
            location: appointment.Location ? appointment.Location.DisplayName : ''
        }));


        return res.status(200).json({ appointments });
    } catch (error) {
        console.error('Error fetching calendar appointments:', error);
        return res.status(500).json({ message: 'Failed to fetch calendar appointments' });
    }
};

module.exports = {
    getAvailableAppointments
};
