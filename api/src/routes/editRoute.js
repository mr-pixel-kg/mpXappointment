const express = require('express');
const router = express.Router();
const multer = require('multer');

const editController = require('../controllers/editController');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: '5MB' } });
const checkSetupModeMiddleware = require("../middlewares/checkSetupModeMiddleware");

router.post('/worker/create',checkSetupModeMiddleware ,upload.single('image'), editController.createWorker);
router.delete('/worker/delete/:id',checkSetupModeMiddleware, editController.deleteWorker);

module.exports = router;