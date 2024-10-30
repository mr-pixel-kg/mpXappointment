const ews = require('ews-javascript-api');
const configService = require('../database/configService');
const bodyGenerator = require('../utils/bodyGenerator');
const crypto = require('crypto');

const generateToken = () => {
    const { v4: uuidv4 } = require('uuid');
    const token = uuidv4();
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    return { token, hash };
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
        ews.AppointmentSchema.Location,
        ews.AppointmentSchema.LegacyFreeBusyStatus
    );

    const findResults = await service.FindItems(folderId, calendarView);


    const appointments = [];

    for (let appointment of findResults.Items) {
        await appointment.Load(new ews.PropertySet(
            ews.AppointmentSchema.Body,
            ews.AppointmentSchema.LegacyFreeBusyStatus,
            ews.AppointmentSchema.Start,
            ews.AppointmentSchema.End
        ));

        const bodyText = appointment.Body ? appointment.Body.Text : null;

        if (bodyText && bodyText.toLowerCase().includes("mpxignore")) {
            continue;
        }

        const appointmentStatus = appointment.LegacyFreeBusyStatus;

        if (appointmentStatus !== ews.LegacyFreeBusyStatus.Free) {
            appointments.push({
                start: appointment.Start.ToISOString(),
                end: appointment.End.ToISOString(),
            });
        }
    }

    return appointments;
};
exports.addAppointment = async (date, duration, worker_email, identityInfo) => {
    if (!date || !duration || !worker_email) {
        throw new Error('Date, duration, and worker_email are required');
    }

    const mailbox = new ews.Mailbox(worker_email);
    const folderId = new ews.FolderId(ews.WellKnownFolderName.Calendar, mailbox);

    const futureLimit = await configService.getConfig('futureLimit');
    const limitDate = new Date();
    limitDate.setDate(limitDate.getDate() + parseInt(futureLimit, 10));
    limitDate.setHours(0, 0, 0, 0);

    const futureMin = await configService.getConfig('futureMin');
    const minDate = new Date();
    minDate.setDate(minDate.getDate() + parseInt(futureMin, 10));
    minDate.setHours(0, 0, 0, 0);

    const startDate = new ews.DateTime(new Date(date));
    const endDate = new ews.DateTime(new Date(date).getTime() + duration * 60000);

    if (startDate > limitDate) {
        throw new Error(`Appointments cannot be booked beyond ${futureLimit} days from today.`);
    }

    if (startDate < minDate) {
        throw new Error(`Appointments cannot be booked behind ${futureMin} days from today.`);
    }

    const workday = await configService.getConfig('workday');
    const lunchBreak = await configService.getConfig('lunchBreak');

    const workdayConfig = JSON.parse(workday);
    const lunchBreakConfig = JSON.parse(lunchBreak);

    const appointmentDate = new Date(date);
    const dayOfWeek = appointmentDate.toLocaleString('en-US', { weekday: 'long' });

    const workdayTimes = workdayConfig[dayOfWeek];
    const lunchBreakTimes = lunchBreakConfig[dayOfWeek];

    if (workdayTimes === "closed") {
        throw new Error('Appointments cannot be booked on this day as it is closed.');
    }

    const [workdayStartStr, workdayEndStr] = workdayTimes.split('-');
    const [lunchBreakStartStr, lunchBreakEndStr] = lunchBreakTimes !== "closed" ? lunchBreakTimes.split('-') : [null, null];

    const workdayStart = new Date(startDate);
    workdayStart.setHours(...workdayStartStr.split(':'), 0, 0);

    const workdayEnd = new Date(startDate);
    workdayEnd.setHours(...workdayEndStr.split(':'), 0, 0);

    const lunchBreakStart = lunchBreakStartStr ? new Date(startDate) : null;
    const lunchBreakEnd = lunchBreakEndStr ? new Date(startDate) : null;

    if (lunchBreakStart) {
        lunchBreakStart.setHours(...lunchBreakStartStr.split(':'), 0, 0);
    }

    if (lunchBreakEnd) {
        lunchBreakEnd.setHours(...lunchBreakEndStr.split(':'), 0, 0);
    }

    const isWithinWorkday = (startDate >= workdayStart && endDate <= workdayEnd);
    if (!isWithinWorkday) {
        throw new Error('Appointment must be within the workday time');
    }

    const isOverlappingLunchBreak = lunchBreakStart && lunchBreakEnd && (startDate < lunchBreakEnd && endDate > lunchBreakStart);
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

    const hasOverlap = await Promise.all(findResults.Items.map(async (appointment) => {
        await appointment.Load(new ews.PropertySet(
            ews.AppointmentSchema.Body,
            ews.AppointmentSchema.LegacyFreeBusyStatus,
            ews.AppointmentSchema.Start,
            ews.AppointmentSchema.End
        ));

        const bodyText = appointment.Body ? appointment.Body.Text : null;
        const appointmentStatus = appointment.LegacyFreeBusyStatus;

        if (bodyText && bodyText.toLowerCase().includes("mpxignore") || appointmentStatus === ews.LegacyFreeBusyStatus.Free) {
            return false;
        }

        return (startDate < appointment.End && endDate > appointment.Start);
    }));

    if (hasOverlap.some(overlap => overlap)) {
        throw new Error('Appointment conflicts with an existing one');

    }




    const { token, hash } = generateToken();
    const appointmentBody = bodyGenerator.generateAppointmentBody({
        Name: `${identityInfo.firstName} ${identityInfo.lastName}`,
        Email: identityInfo.email,
        Informationen: `${identityInfo.additionalInfo}`,
        Token: hash,
    }, token, worker_email);

    const appointment = new ews.Appointment(service);
    appointment.Subject = `Meeting mit ${identityInfo.firstName} ${identityInfo.lastName}`;
    appointment.Body = new ews.MessageBody(
        ews.BodyType.HTML,
        appointmentBody
    );
    appointment.Start = startDate;
    appointment.End = endDate;
    appointment.Location = 'mr. pixel KG';
    await appointment.Save(folderId, ews.SendInvitationsMode.SendToNone);

    return { success: true, message: 'Appointment created successfully', token };
};

exports.cancelAppointment = async (token, worker_email) => {
    if (!token || !worker_email) {
        throw new Error('Token and worker email are required');
    }

    try {
        const futureLimit = await configService.getConfig('futureLimit');
        const limitDate = new Date();
        limitDate.setDate(limitDate.getDate() + parseInt(futureLimit, 10));

        const mailbox = new ews.Mailbox(worker_email);
        const folderId = new ews.FolderId(ews.WellKnownFolderName.Calendar, mailbox);

        const startDate = new ews.DateTime(new Date());
        const endDate = new ews.DateTime(limitDate);
        const calendarView = new ews.CalendarView(startDate, endDate);
        calendarView.PropertySet = new ews.PropertySet(
            ews.BasePropertySet.IdOnly,
            ews.AppointmentSchema.Subject,
            ews.AppointmentSchema.Start,
            ews.AppointmentSchema.End
        );

        const findResults = await service.FindItems(folderId, calendarView);

        if (!findResults.Items.length) {
            throw new Error('No appointments found');
        }

        let found = false;
        let identity_mail = null;
        let identity_name = null;
        let deletedAppointmentId = null;

        for (const appointmentItem of findResults.Items) {
            try {
                const appointment = await service.BindToItem(appointmentItem.Id, new ews.PropertySet(
                    ews.AppointmentSchema.Subject,
                    ews.AppointmentSchema.Body
                ));

                const bodyText = appointment.Body ? appointment.Body.Text : '';
                if (!bodyText) {
                    continue;
                }

                const tokenHashRegex = /Token:\s*([\da-fA-F]{64})/;
                const match = bodyText.match(tokenHashRegex);
                const storedHash = match ? match[1] : null;

                const hash = crypto.createHash('sha256').update(token).digest('hex');

                if (storedHash === hash) {
                    const emailRegex = /Email:\s*(.+)/;
                    const nameRegex = /Name:\s*(.+)/;

                    const emailMatch = bodyText.match(emailRegex);
                    const nameMatch = bodyText.match(nameRegex);

                    if (emailMatch && nameMatch) {
                        identity_mail = emailMatch[1].trim();
                        identity_name = nameMatch[1].trim();
                    }

                    await appointment.Delete(ews.DeleteMode.HardDelete);
                    deletedAppointmentId = appointment.Id.UniqueId;
                    found = true;
                    break;
                }
            } catch (err) {
                continue;
            }
        }

        if (!found) {
            return { success: false, message: 'Appointment with the given token not found' };
        }

        const verifyResults = await service.FindItems(folderId, calendarView);
        const stillExists = verifyResults.Items.some(item => item.Id.UniqueId === deletedAppointmentId);

        if (stillExists) {
            return { success: false, message: 'Appointment still exists after deletion' };
        }

        return { success: true, message: 'Appointment canceled successfully', identity_mail, identity_name };

    } catch (error) {
        throw new Error(`Error canceling appointment: ${error.message}`);
    }
};
