const express = require('express');
const router = express.Router();
const calendarController = require('../controllers/calendarController');

router.post('/appointment', calendarController.addAppointment);

router.delete('/cancel', calendarController.cancelAppointment);


module.exports = router;
