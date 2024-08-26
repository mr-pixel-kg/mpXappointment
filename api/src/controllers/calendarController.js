const calendarService = require('../services/calendarService');
const brevoService = require("../services/brevoService");
const mailTemplates = require("../utils/mailTemplates");

exports.getAppointments = async (req, res) => {
    const { email } = req.query;

    if (!email) {
        return res.status(400).json({ message: 'Email is required' });
    }

    try {
        const appointments = await calendarService.getAppointments(email);
        return res.status(200).json({ appointments });
    } catch (error) {
        console.error('Error fetching calendar appointments:', error);
        return res.status(500).json({ message: 'Failed to fetch calendar appointments' });
    }
};

exports.addAppointment = async (req, res) => {
    const { date, duration, worker_email, identityInfo } = req.body;
    if (!date || !duration || !worker_email) {
        return res.status(400).json({ message: 'Date, duration, and worker_email are required' });
    }

    try {
        await calendarService.addAppointment(date, duration, worker_email, identityInfo);

        const appointmentDate = new Date(date);
        const formattedDate = appointmentDate.toLocaleDateString('de-DE', { year: 'numeric', month: 'long', day: 'numeric' });
        const formattedTime = appointmentDate.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

        await brevoService.sendEmail(
            identityInfo.email,
            mailTemplates.appointmentSummaryTemplate(`${identityInfo.firstName} ${identityInfo.lastName}`, formattedDate, formattedTime, duration),
            "Termin Vereinbart"
        );
        return res.status(201).json({ message: 'Appointment added successfully' });
    } catch (error) {
        console.error('Error adding appointment:', error);
        return res.status(500).json({ message: 'Failed to add appointment' });
    }
};
