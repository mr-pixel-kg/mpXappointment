const ews = require('ews-javascript-api');
const {MessageBody} = require("ews-javascript-api");
const escapeHtml = require('escape-html');

const configService = require("../database/configService");

const service = new ews.ExchangeService(ews.ExchangeVersion.Exchange2010);

service.Credentials = new ews.WebCredentials(process.env.EMAIL, process.env.PASSWORD);

service.Url = new ews.Uri(process.env.URL);

exports.getAppointments = async (req, res) => {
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
            start: appointment.Start.ToISOString(),
            end: appointment.End.ToISOString(),
        }));


        return res.status(200).json({ appointments });
    } catch (error) {
        console.error('Error fetching calendar appointments:', error);
        return res.status(500).json({ message: 'Failed to fetch calendar appointments' });
    }
};

exports.addAppointment = async (req, res) => {
    const { date, duration, worker_email, identityInfo} = req.body;


    if (!date || !duration || !worker_email) {
        return res.status(400).json({ message: 'Date, duration, and worker_email are required' });
    }

    try {
        const mailbox = new ews.Mailbox(worker_email);
        const folderId = new ews.FolderId(ews.WellKnownFolderName.Calendar, mailbox);

        const startDate = new ews.DateTime(new Date(date));
        const endDate = new ews.DateTime(new Date(date).getTime() + duration * 60000);

        // fetch configuration times
        const workday = await configService.getConfig('workday');
        const lunchBreak = await configService.getConfig('lunchBreak');

        // Split string into start and end times and adjust to the same date as startDate
        const [workdayStartStr, workdayEndStr] = workday.split('-');
        const [lunchBreakStartStr, lunchBreakEndStr] = lunchBreak.split('-');

        const workdayStart = new Date(startDate);
        workdayStart.setHours(...workdayStartStr.split(':'), 0, 0);

        const workdayEnd = new Date(startDate);
        workdayEnd.setHours(...workdayEndStr.split(':'), 0, 0);

        const lunchBreakStart = new Date(startDate);
        lunchBreakStart.setHours(...lunchBreakStartStr.split(':'), 0, 0);

        const lunchBreakEnd = new Date(startDate);
        lunchBreakEnd.setHours(...lunchBreakEndStr.split(':'), 0, 0);


        // Validate if the appointment is within the workday
        const isWithinWorkday = (startDate >= workdayStart && endDate <= workdayEnd);
        if (!isWithinWorkday) {
            return res.status(400).json({ message: 'Appointment must be within the workday time' });
        }

        // Validate if the appointment does not overlap with lunch break
        const isOverlappingLunchBreak = (startDate < lunchBreakEnd && endDate > lunchBreakStart);
        if (isOverlappingLunchBreak) {
            return res.status(400).json({ message: 'Appointment must be outside a lunch break' });
        }


        // Create a CalendarView for checking overlapping appointments
        const calendarView = new ews.CalendarView(startDate, endDate);

        calendarView.PropertySet = new ews.PropertySet(
            ews.BasePropertySet.IdOnly,
            ews.AppointmentSchema.Subject,
            ews.AppointmentSchema.Start,
            ews.AppointmentSchema.End
        );

        const findResults = await service.FindItems(folderId, calendarView);

        // Check for overlapping appointments
        const hasOverlap = findResults.Items.some(appointment =>
            (startDate < appointment.End && endDate > appointment.Start)
        );

        if (hasOverlap) {
            return res.status(409).json({ message: 'Appointment conflicts with an existing one' });
        }

        const htmlBody = `<p>Meeting details:</p>
                          <p>Name: ${identityInfo.firstName} ${identityInfo.lastName}<br>
                          Email: ${identityInfo.email}<br>
                          Email: ${identityInfo.additionalInfo}<br>
                          <p>Erstellt durch mpXappointment</p>`;
        const escapedHtmlBody = escapeHtml(htmlBody);

        // If no overlap, proceed to create the appointment
        const appointment = new ews.Appointment(service);
        appointment.Subject = `Meeting mit ${identityInfo.firstName} ${identityInfo.lastName}`;
        appointment.Body = new ews.MessageBody(
            ews.BodyType.HTML,
            escapedHtmlBody
        );
        appointment.Start = startDate;
        appointment.End = endDate;
        appointment.Location = `Mr. Pixel KG`;
        //appointment.RequiredAttendees.Add();
        await appointment.Save(folderId);

        return res.status(201).json({ message: 'Appointment added successfully' });
    } catch (error) {
        console.error('Error adding appointment:', error);
        return res.status(500).json({ message: 'Failed to add appointment' });
    }
};
