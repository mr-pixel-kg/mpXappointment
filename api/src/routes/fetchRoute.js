const express = require('express');
const router = express.Router();
const workersController = require('../controllers/workersController');

router.get('/workers', workersController.getWorkers);
router.get('/pfp', workersController.getWorkerPfp);

router.get('/pfp/:id', workersController.getWorkerPfp);

module.exports = router;