const express = require('express');
const router = express.Router();
const multer = require('multer');
const editController = require('../controllers/editController');

// Configure multer for file uploads
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// Route to create a new worker, requires setup mode and file upload
router.post('/worker/create', upload.single('image'), editController.createWorker);

// Route to delete a worker by ID, requires setup mode
router.delete('/worker/delete/:id', editController.deleteWorker);

// Route to update configurations, requires setup mode
router.post('/config', editController.updateConfigs);


module.exports = router;