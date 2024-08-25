const express = require('express');
const router = express.Router();
const calendarController = require('../controllers/calendarController');

router.post('/appointment', calendarController.addAppointment);



module.exports = router;
