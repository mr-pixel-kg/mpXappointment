const express = require('express');
const router = express.Router();
const multer = require('multer');
const editController = require('../controllers/editController');
const databaseController = require('../controllers/databaseController');
const { adminAuth } = require("../middlewares/authMiddleware");

// Configure multer for file uploads
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

/**
 * @swagger
 * tags:
 *   name: Edit
 *   description: Edit API for editing Workers and Config. **Authentication required**
 */


/**
 * @swagger
 * /edit/worker/create:
 *   post:
 *     tags: [Edit]
 *     summary: Create a new worker
 *     description: Create a new worker by uploading their information and profile picture.
 *     security:
 *        - Token: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               link:
 *                 type: string
 *                 description: "A unique link identifier for the worker."
 *                 example: "unique-worker-link"
 *               username:
 *                 type: string
 *                 description: "The username of the worker."
 *                 example: "worker.username"
 *               email:
 *                 type: string
 *                 description: "The worker's email address."
 *                 example: "worker@example.com"
 *               role:
 *                 type: string
 *                 description: "The worker's role in the system."
 *                 example: "Manager"
 *               image:
 *                 type: string
 *                 format: binary
 *                 description: "Profile picture of the worker."
 *     responses:
 *       201:
 *         description: Worker created successfully
 *       400:
 *         description: Bad request
 *       500:
 *         description: Server error
 */
router.post('/worker/create', adminAuth, upload.single('image'), editController.createWorker);


/**
 * @swagger
 * /edit/worker/delete/{id}:
 *   delete:
 *     tags: [Edit]
 *     summary: Delete a worker by ID
 *     description: Delete a worker by their unique ID.
 *     security:
 *       - Token: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: The unique ID of the worker to delete.
 *     responses:
 *       200:
 *         description: Worker deleted successfully
 *       404:
 *         description: Worker not found
 *       500:
 *         description: Server error
 */
router.delete('/worker/delete/:id', editController.deleteWorker);

/**
 * @swagger
 * /edit/worker/edit/{id}:
 *   put:
 *     tags: [Edit]
 *     summary: Edit a worker by ID
 *     description: Update the information and profile picture of a worker by their unique ID.
 *     security:
 *       - Token: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: The unique ID of the worker to edit.
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               link:
 *                 type: string
 *                 description: "A unique link identifier for the worker."
 *                 example: ""
 *               username:
 *                 type: string
 *                 description: "The username of the worker."
 *                 example: ""
 *               email:
 *                 type: string
 *                 description: "The worker's email address."
 *                 example: ""
 *               role:
 *                 type: string
 *                 description: "The worker's role in the system."
 *                 example: ""
 *               image:
 *                 type: string
 *                 format: binary
 *                 description: "Updated profile picture of the worker."
 *     responses:
 *       200:
 *         description: Worker updated successfully
 *       404:
 *         description: Worker not found
 *       500:
 *         description: Server error
 */
router.put('/worker/edit/:id', adminAuth, upload.single('image'), editController.editWorker);

/**
 * @swagger
 * /edit/config:
 *   post:
 *     tags: [Edit]
 *     summary: Update configurations
 *     description: Update key-value configuration settings.
 *     security:
 *       - Token: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               key:
 *                 type: string
 *                 description: "The configuration key."
 *                 example: ""
 *               value:
 *                 type: string
 *                 description: "The configuration value."
 *                 example: ""
 *     responses:
 *       200:
 *         description: Configurations updated successfully
 *       500:
 *         description: Server error
 */
router.post('/config', adminAuth, editController.updateConfigs);

/**
 * @swagger
 * /edit/import:
 *   post:
 *     tags: [Edit]
 *     summary: Import database
 *     description: Upload a new database file to replace the current one.
 *     security:
 *        - Token: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: "The new database file to upload."
 *     responses:
 *       200:
 *         description: Database imported successfully
 *       500:
 *         description: Server error
 */
router.post('/import', adminAuth, upload.single('file'), databaseController.importDb);

/**
 * @swagger
 * /edit/reset:
 *   post:
 *     tags: [Edit]
 *     summary: Factory reset the system
 *     description: Perform a factory reset of the system, deleting all data.
 *     security:
 *       - Token: []
 *     responses:
 *       200:
 *         description: System reset successfully
 *       500:
 *         description: Server error
 */
router.post('/reset', adminAuth, databaseController.factoryReset);

/**
 * @swagger
 * /edit/export:
 *   get:
 *     tags: [Edit]
 *     summary: Export database
 *     description: Export the current database file.
 *     security:
 *       - Token: []
 *     responses:
 *       200:
 *         description: Database exported successfully
 *       500:
 *         description: Server error
 */
router.get('/export', adminAuth, databaseController.exportDb);

module.exports = router;
