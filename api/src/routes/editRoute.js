const express = require('express');
const router = express.Router();
const multer = require('multer');

const editController = require('../controllers/editController');
const settingsController = require("../controllers/settingsController");
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: '5MB' } });


router.post('/worker/create', upload.single('image'), editController.createWorker);
router.delete('/worker/delete/:id', editController.deleteWorker);

router.post('/settings', settingsController.setSettings);
module.exports = router;