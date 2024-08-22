const express = require('express');
const router = express.Router();
const workersController = require('../controllers/workersController');
const settingsController = require("../controllers/settingsController");

router.get('/workers', workersController.getWorkers);
router.get('/worker/:link', workersController.getWorkerByLink)

router.get('/pfp/:id', workersController.getWorkerPfp);

router.get('/settings', settingsController.getSettings)

module.exports = router;