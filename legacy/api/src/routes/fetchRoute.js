const express = require('express');
const router = express.Router();
const workersController = require('../controllers/workersController');
const calendarController = require('../controllers/calendarController');

/**
 * @swagger
 * tags:
 *   name: Fetch
 *   description: Fetch API
 */

/**
 * @swagger
 * /fetch/workers:
 *   get:
 *     tags: [Fetch]
 *     summary: Get all workers
 *     description: Retrieve a list of all workers.
 *     responses:
 *       200:
 *         description: Successfully retrieved list of workers
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: "#/components/schemas/Worker"
 *       500:
 *         description: Server error
 */

router.get('/workers', workersController.getWorkers);

/**
 * @swagger
 * /fetch/worker/{link}:
 *   get:
 *     tags: [Fetch]
 *     summary: Get a specific worker by their unique link
 *     description: Retrieve details of a specific worker using their unique link.
 *     parameters:
 *       - in: path
 *         name: link
 *         required: true
 *         schema:
 *           type: string
 *         description: Unique link for the worker
 *     responses:
 *       200:
 *         description: Successfully retrieved worker details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Worker"
 *       404:
 *         description: Worker not found
 *       500:
 *         description: Server error
 */
router.get('/worker/:link', workersController.getWorkerByLink);

/**
 * @swagger
 * /fetch/pfp/{id}:
 *   get:
 *     tags: [Fetch]
 *     summary: Get a worker's profile picture by their ID
 *     description: Retrieve the profile picture of a specific worker using their ID.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Unique identifier for the worker
 *     responses:
 *       200:
 *         description: Successfully retrieved profile picture
 *         content:
 *           application/octet-stream:
 *             schema:
 *               type: string
 *               format: binary
 *       404:
 *         description: Worker not found
 *       500:
 *         description: Server error
 */

router.get('/pfp/:id', workersController.getWorkerPfp);
/**
 * @swagger
 * /fetch/calendar/{id}:
 *   get:
 *     tags: [Fetch]
 *     summary: Get appointments
 *     description: Retrieve a list of appointments.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Unique identifier for the worker
 *     responses:
 *       200:
 *         description: Successfully retrieved list of appointments
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   start:
 *                     type: string
 *                     format: date-time
 *                     description: Start date and time of the appointment
 *                   end:
 *                     type: string
 *                     format: date-time
 *                     description: End date and time of the appointment
 *       404:
 *         description: Appointments not found
 *       500:
 *         description: Server error
 */

router.get('/calendar', calendarController.getAppointments);

module.exports = router;
