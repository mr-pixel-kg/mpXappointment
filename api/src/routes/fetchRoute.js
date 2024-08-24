const express = require('express');
const router = express.Router();

const workersController = require('../controllers/workersController');
const calendarController = require('../controllers/calendarController');

// Route to get all workers
router.get('/workers', workersController.getWorkers);

// Route to get a specific worker by their unique link
router.get('/worker/:link', workersController.getWorkerByLink);

// Route to get a worker's profile picture by their ID
router.get('/pfp/:id', workersController.getWorkerPfp);

// Route to get appointments
router.get('/calendar', calendarController.getAppointments);

module.exports = router;
