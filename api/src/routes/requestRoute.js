const express = require('express');
const router = express.Router();
const calendarController = require('../controllers/calendarController');


/**
 * @swagger
 * tags:
 *   name: Request
 *   description: Request API for managing appointments
 */


/**
 * @swagger
 * components:
 *   schemas:
 *     AppointmentRequest:
 *       type: object
 *       properties:
 *         date:
 *           type: string
 *           format: date-time
 *           description: "Date and time of the appointment."
 *           example: "2024-10-23T06:30:00.000Z"
 *         duration:
 *           type: integer
 *           description: "Duration of the appointment in minutes."
 *           example: 15
 *         worker_email:
 *           type: string
 *           description: "Email of the worker associated with the appointment."
 *           example: "workers-mail@example.com"
 *         identityInfo:
 *           type: object
 *           properties:
 *             firstName:
 *               type: string
 *               description: "First name of the client."
 *               example: "Max"
 *             lastName:
 *               type: string
 *               description: "Last name of the client."
 *               example: "Musterman"
 *             email:
 *               type: string
 *               description: "Email of the client."
 *               example: "some-mail@example.com"
 *             additionalInfo:
 *               type: string
 *               description: "Any additional information about the client."
 *               example: ""
 */

/**
 * @swagger
 * /request/appointment:
 *   post:
 *     tags: [Request]
 *     summary: Add a new appointment
 *     description: Create a new appointment in the calendar.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AppointmentRequest'
 *     responses:
 *       201:
 *         description: Appointment created successfully
 *       400:
 *         description: Bad request (e.g., missing required fields)
 *       500:
 *         description: Server error
 */





router.post('/appointment', calendarController.addAppointment);

/**
 * @swagger
 * /request/cancel:
 *   delete:
 *     tags: [Request]
 *     summary: Cancel an existing appointment
 *     description: Remove an existing appointment from the calendar using the worker's email and token.
 *     parameters:
 *       - in: query
 *         name: token
 *         required: true
 *         schema:
 *           type: string
 *         description: "Token to authorize the request."
 *       - in: query
 *         name: worker_email
 *         required: true
 *         schema:
 *           type: string
 *         description: "Email of the worker associated with the appointment."
 *     responses:
 *       200:
 *         description: Appointment canceled successfully
 *       404:
 *         description: Appointment not found
 *       500:
 *         description: Server error
 */


router.delete('/cancel', calendarController.cancelAppointment);


module.exports = router;
