const ews = require('ews-javascript-api');
const configService = require('../database/configService');
const bodyGenerator = require('../utils/bodyGenerator');

const service = new ews.ExchangeService(ews.ExchangeVersion.Exchange2010);
service.Credentials = new ews.WebCredentials(process.env.EMAIL, process.env.PASSWORD);
service.Url = new ews.Uri(process.env.URL);

exports.getAppointments = async (email) => {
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

    return findResults.Items.map(appointment => ({
        start: appointment.Start.ToISOString(),
        end: appointment.End.ToISOString(),
    }));
};

exports.addAppointment = async (date, duration, worker_email, identityInfo) => {
    if (!date || !duration || !worker_email) {
        throw new Error('Date, duration, and worker_email are required');
    }

    const mailbox = new ews.Mailbox(worker_email);
    const folderId = new ews.FolderId(ews.WellKnownFolderName.Calendar, mailbox);

    const startDate = new ews.DateTime(new Date(date));
    const endDate = new ews.DateTime(new Date(date).getTime() + duration * 60000);

    // Fetch configuration times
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
        throw new Error('Appointment must be within the workday time');
    }

    // Validate if the appointment does not overlap with lunch break
    const isOverlappingLunchBreak = (startDate < lunchBreakEnd && endDate > lunchBreakStart);
    if (isOverlappingLunchBreak) {
        throw new Error('Appointment must be outside a lunch break');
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
        throw new Error('Appointment conflicts with an existing one');
    }

    const appointmentBody = bodyGenerator.generateAppointmentBody({
        Name: `${identityInfo.firstName} ${identityInfo.lastName}`,
        Email: identityInfo.email,
        Informationen: `${identityInfo.additionalInfo}`,
    });

    // Create the appointment
    const appointment = new ews.Appointment(service);
    appointment.Subject = `Meeting mit ${identityInfo.firstName} ${identityInfo.lastName}`;
    appointment.Body = new ews.MessageBody(
        ews.BodyType.HTML,
        appointmentBody
    );
    appointment.Start = startDate;
    appointment.End = endDate;
    appointment.Location = `Mr. Pixel KG`;
    await appointment.Save(folderId);
};
