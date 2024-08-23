const express = require('express');
const router = express.Router();

const configController = require('../controllers/configController');
const checkSetupModeMiddleware = require("../middlewares/checkSetupModeMiddleware");


router.post('/edit', checkSetupModeMiddleware, configController.updateConfigs);




router.get('/get', configController.getConfig);
router.get('/list', configController.listConfigs);

module.exports = router;