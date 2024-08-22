const express = require('express');
const router = express.Router();
const multer = require('multer');

const editController = require('../controllers/editController');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: '5MB' } });


router.post('/worker/create', upload.single('image'), editController.createWorker);
router.delete('/worker/delete/:id', editController.deleteWorker);

module.exports = router;