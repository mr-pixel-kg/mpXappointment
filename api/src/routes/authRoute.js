const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const {adminAuth} = require('../middlewares/authMiddleware');

router.post('/login', authController.login);
router.get('/check', adminAuth, authController.check);


module.exports = router;
