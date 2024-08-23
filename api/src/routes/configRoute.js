const express = require('express');
const router = express.Router();

const configController = require('../controllers/configController');


if (process.env.SETUP_MODE === true) {
    router.post('/edit', configController.updateConfigs);

}

router.get('/get', configController.getConfig);
router.get('/list', configController.listConfigs);

module.exports = router;