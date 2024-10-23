const express = require('express');
const router = express.Router();
const configController = require('../controllers/configController');

/**
 * @swagger
 * tags:
 *   name: Config
 *   description: Configuration API
 */

/**
 * @swagger
 * /config/get/{key}:  # Use path parameter for the key
 *   post:
 *     tags: [Config]
 *     summary: Get specific configuration
 *     description: Retrieve a specific configuration using its key.
 *     parameters:
 *       - in: path
 *         name: key  # Define the key as a path parameter
 *         required: true
 *         schema:
 *           type: string
 *         description: The unique key of the configuration to retrieve
 *     responses:
 *       200:
 *         description: Successfully retrieved configuration
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Config'
 *       404:
 *         description: Configuration not found
 *       500:
 *         description: Server error
 */
router.post('/get/:key', configController.getConfig);


/**
 * @swagger
 * /config/list:
 *   get:
 *     tags: [Config]
 *     summary: List all configurations
 *     description: Retrieve a list of all configurations.
 *     responses:
 *       200:
 *         description: Successfully retrieved configurations
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Config'
 *       500:
 *         description: Server error
 */
router.get('/list', configController.listConfigs);
module.exports = router;
