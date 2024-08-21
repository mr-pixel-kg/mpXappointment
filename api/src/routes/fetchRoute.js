const express = require('express');
const router = express.Router();
const workersController = require('../controllers/workersController');

router.get('/workers', workersController.GetWorkers);

module.exports = router;