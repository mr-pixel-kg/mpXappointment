const express = require('express');
const router = express.Router();
const editController = require('../controllers/editController');

router.post('/edit/worker/create', editController.createWorker);

module.exports = router;