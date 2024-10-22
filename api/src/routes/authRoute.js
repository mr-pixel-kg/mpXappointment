const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { adminAuth } = require('../middlewares/authMiddleware');

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Authentication API
 */

/**
 * @swagger
 * components:
 *   securitySchemes:
 *     Token:
 *       type: apiKey
 *       in: header
 *       name: Authorization
 *       description: "Enter your token without the Bearer prefix."
 */



/**
 * @swagger
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Login user
 *     description: Authenticate a user and return a token.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: "#/components/schemas/Admin"
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 token:
 *                   type: string
 *                   description: JWT Token
 *       401:
 *         description: Unauthorized (e.g., invalid credentials)
 *       500:
 *         description: Server error
 */
router.post('/login', authController.login);

/**
 * @swagger
 * /auth/check:
 *   get:
 *     tags: [Auth]
 *     summary: Check authentication status
 *     description: Verify the validity of the current user's session.
 *     parameters:
 *       - in: header
 *         name: Authorization
 *         required: true
 *         schema:
 *           type: string
 *         description: "token to authorize the request. Format: '{token}'"
 *     responses:
 *       200:
 *         description: User is authenticated
 *       401:
 *         description: Unauthorized (e.g., invalid or missing token)
 *       500:
 *         description: Server error
 */
router.get('/check', adminAuth, authController.check);


module.exports = router;
