const ews = require('ews-javascript-api');
const configService = require('../database/configService');
const bodyGenerator = require('../utils/bodyGenerator');

const generateToken = () => {
    const { v4: uuidv4 } = require('uuid');
    return uuidv4();
};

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
        // id: appointment.Id.UniqueId,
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

    const workday = await configService.getConfig('workday');
    const lunchBreak = await configService.getConfig('lunchBreak');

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

    const isWithinWorkday = (startDate >= workdayStart && endDate <= workdayEnd);
    if (!isWithinWorkday) {
        throw new Error('Appointment must be within the workday time');
    }

    const isOverlappingLunchBreak = (startDate < lunchBreakEnd && endDate > lunchBreakStart);
    if (isOverlappingLunchBreak) {
        throw new Error('Appointment must be outside a lunch break');
    }

    const calendarView = new ews.CalendarView(startDate, endDate);
    calendarView.PropertySet = new ews.PropertySet(
        ews.BasePropertySet.IdOnly,
        ews.AppointmentSchema.Subject,
        ews.AppointmentSchema.Start,
        ews.AppointmentSchema.End
    );

    const findResults = await service.FindItems(folderId, calendarView);

    const hasOverlap = findResults.Items.some(appointment =>
        (startDate < appointment.End && endDate > appointment.Start)
    );

    if (hasOverlap) {
        throw new Error('Appointment conflicts with an existing one');
    }

    const token = generateToken();

    const appointmentBody = bodyGenerator.generateAppointmentBody({
        Name: `${identityInfo.firstName} ${identityInfo.lastName}`,
        Email: identityInfo.email,
        Informationen: `${identityInfo.additionalInfo}`,
        // Token: token,
    });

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
    return { success: true, message: 'Appointment created successfully' };


};

exports.cancelAppointment = async (token, worker_email) => {
    if (!token || !worker_email) {
        console.error('Token and worker email are required');
        throw new Error('Token and worker email are required');
    }

    try {
        const mailbox = new ews.Mailbox(worker_email);
        const folderId = new ews.FolderId(ews.WellKnownFolderName.Calendar, mailbox);

        const startDate = new ews.DateTime(new Date());
        const endDate = new ews.DateTime(new Date().setDate(new Date().getDate() + 30));
        const calendarView = new ews.CalendarView(startDate, endDate);
        calendarView.PropertySet = new ews.PropertySet(
            ews.BasePropertySet.IdOnly,
            ews.AppointmentSchema.Subject,
            ews.AppointmentSchema.Start,
            ews.AppointmentSchema.End
        );

        const findResults = await service.FindItems(folderId, calendarView);

        if (!findResults.Items.length) {
            console.error('No appointments found in the specified range');
            throw new Error('No appointments found');
        }

        let found = false;
        let deletedAppointmentId = null;

        for (const appointmentItem of findResults.Items) {
            try {
                const appointment = await service.BindToItem(appointmentItem.Id, new ews.PropertySet(
                    ews.AppointmentSchema.Subject,
                    ews.AppointmentSchema.Body
                ));

                const bodyText = appointment.Body ? appointment.Body.Text : '';
                const tokenRegex = /Token:\s*([\w-]+)/;
                const match = bodyText.match(tokenRegex);
                const storedToken = match ? match[1] : null;


                if (storedToken === token) {
                    await appointment.Delete(ews.DeleteMode.HardDelete);
                    deletedAppointmentId = appointment.Id.UniqueId;
                    found = true;
                    break;
                }
            } catch (err) {
                console.error(`Error binding to appointment ${appointmentItem.Id.UniqueId}: ${err.message}`);
            }
        }

        if (!found) {
            console.error('Appointment with the given token not found');
            throw new Error('Appointment with the given token not found');
        }

        const verifyResults = await service.FindItems(folderId, calendarView);
        const stillExists = verifyResults.Items.some(item => item.Id.UniqueId === deletedAppointmentId);

        if (stillExists) {
            console.error('Appointment still exists after deletion');
            throw new Error('Appointment still exists after deletion');
        }


        return { success: true, message: 'Appointment canceled successfully' };

    } catch (error) {
        console.error('Error canceling appointment:', error.message);
        throw new Error(`Error canceling appointment: ${error.message}`);
    }
};
