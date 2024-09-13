const express = require('express');
const router = express.Router();
const multer = require('multer');
const editController = require('../controllers/editController');
const databaseController = require('../controllers/databaseController');

// Configure multer for file uploads
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// Route to create a new worker, requires setup mode and file upload
router.post('/worker/create', upload.single('image'), editController.createWorker);

// Route to delete a worker by ID, requires setup mode
router.delete('/worker/delete/:id', editController.deleteWorker);

router.put('/worker/edit/:id', upload.single('image'), editController.editWorker);


// Route to update configurations, requires setup mode
router.post('/config', editController.updateConfigs);

// replaces settings.db file in root with file in body

router.post('/import', upload.single('file'), databaseController.importDb)

router.post('/reset', databaseController.factoryReset)

router.get('/export', databaseController.exportDb)


module.exports = router;