const express = require('express');
const router = express.Router();
const multer = require('multer');
const editController = require('../controllers/editController');
const databaseController = require('../controllers/databaseController');
const {adminAuth} = require("../middlewares/authMiddleware");

// Configure multer for file uploads
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// Route to create a new worker, requires setup mode and file upload
router.post('/worker/create', adminAuth, upload.single('image'), editController.createWorker);

// Route to delete a worker by ID, requires setup mode
router.delete('/worker/delete/:id', editController.deleteWorker);

router.put('/worker/edit/:id', adminAuth, upload.single('image'), editController.editWorker);


// Route to update configurations, requires setup mode
router.post('/config', adminAuth, editController.updateConfigs);

// replaces settings.db file in root with file in body

router.post('/import', adminAuth, upload.single('file'), databaseController.importDb)

router.post('/reset', adminAuth, databaseController.factoryReset)

router.get('/export', adminAuth, databaseController.exportDb)


module.exports = router;