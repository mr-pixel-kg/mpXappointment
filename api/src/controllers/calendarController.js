const calendarService = require('../services/calendarService');
const brevoService = require("../services/brevoService");
const mailTemplates = require("../utils/mailTemplates");
const workerService = require("../database/workerService");
const {getWorkerByLink} = require("./workersController");
const logger = require("../utils/logger");

exports.getAppointments = async (req, res) => {
    const { email } = req.query;

    if (!email) {
        return res.status(400).json({ message: 'Email is required' });
    }

    try {
        const appointments = await calendarService.getAppointments(email);
        return res.status(200).json({ appointments });
    } catch (error) {
        return res.status(500).json({ message: 'Failed to fetch calendar appointments' });
    }
};

exports.addAppointment = async (req, res) => {
    const { date, duration, worker_email, identityInfo } = req.body;
    if (!date || !duration || !worker_email || !identityInfo) {
        return res.status(400).json({ message: 'Date, duration, and worker_email are required' });
    }

    try {
        let token;
        try {
            const result = await calendarService.addAppointment(date, duration, worker_email, identityInfo);
            token = result.token;
        } catch (error) {
            logger.error(error)
            await calendarService.cancelAppointment(token, worker_email);
            return res.status(500).json({ message: 'Failed to add appointment to the calendar' });
        }

        let worker;
        try {
            worker = await workerService.getByEmail(worker_email);
            if (!worker) {
                return res.status(404).json({ message: 'Worker not found' });
            }
        } catch (error) {
            await calendarService.cancelAppointment(token, worker_email);
            return res.status(500).json({ message: 'Failed to retrieve worker information' });
        }

        const appointmentDate = new Date(date);

        try {
            await brevoService.sendEmail(
                identityInfo.email,
                mailTemplates.appointmentSummaryTemplate(
                    `${identityInfo.firstName} ${identityInfo.lastName}`,
                    appointmentDate,
                    duration,
                    token,
                    worker
                ),

                "Termin Vereinbart"
            );

            await brevoService.sendEmail(
                worker.email,
                mailTemplates.appointmentSummaryWorkerTemplate(
                    `${identityInfo.firstName} ${identityInfo.lastName}`,
                    appointmentDate,
                    duration,
                    token,
                    worker,
                    identityInfo.additionalInfo
                ),

                "Neuer Termin"
            );
        } catch (error) {
            await calendarService.cancelAppointment(token, worker_email);
            return res.status(500).json({ message: 'Failed to send confirmation email' });
        }

        return res.status(201).json({ message: 'Appointment added successfully' });
    } catch (error) {
        logger.error(error)

        return res.status(500).json({ message: 'Failed to add appointment due to an unexpected error' });
    }
};


exports.cancelAppointment = async (req, res) => {
    const { token, worker_email } = req.query;

    if (!token) {
        return res.status(400).json({ message: 'Cancellation token is required' });
    }

    try {
        const result = await calendarService.cancelAppointment(token, worker_email);
        if (result.success) {
            await brevoService.sendEmail(
                result.identity_mail,
                mailTemplates.appointmentCancellationTemplate(result.identity_name, await workerService.getByEmail(worker_email), new Date()),
                "Termin Stornieren"
            );
            await brevoService.sendEmail(
                worker_email,
                mailTemplates.appointmentCancellationWorkerTemplate(result.identity_name, await workerService.getByEmail(worker_email), new Date()),
                "Termin Stornieren"
            );
            return res.status(200).json({ message: 'Appointment canceled successfully' });
        } else {
            return res.status(404).json({ message: 'Appointment not found' });
        }
    } catch (error) {
        logger.error('Error canceling appointment:', error);
        return res.status(500).json({ message: 'Failed to cancel appointment' });
    }
};