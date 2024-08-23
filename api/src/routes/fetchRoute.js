const express = require('express');
const router = express.Router();
const workersController = require('../controllers/workersController');
const calController = require('../controllers/calController');

// Define routes
router.get('/workers', workersController.getWorkers);
router.get('/worker/:link', workersController.getWorkerByLink);
router.get('/pfp/:id', workersController.getWorkerPfp);

// GET route to get available appointments by email
router.get('/cal', calController.getAvailableAppointments);

module.exports = router;
