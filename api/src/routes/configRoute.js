const express = require('express');
const router = express.Router();
const configController = require('../controllers/configController');

// Route to get a specific configuration (not rly needed right now)
router.get('/get', configController.getConfig);

// Route to list all configurations
router.get('/list', configController.listConfigs);


module.exports = router;
