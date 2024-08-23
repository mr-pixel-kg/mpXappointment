const express = require('express');
const router = express.Router();
const workersController = require('../controllers/workersController');
const calController = require('../controllers/calController');

router.get('/workers', workersController.getWorkers);
router.get('/worker/:link', workersController.getWorkerByLink);
router.get('/pfp/:id', workersController.getWorkerPfp);

router.get('/cal', calController.getAvailableAppointments);

module.exports = router;
