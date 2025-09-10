
/**
 * @swagger
 * components:
 *   schemas:
 *     Admin:
 *       type: object
 *       properties:
 *         username:
 *           type: string
 *           description: "The username of the admin."
 *           example: "AdminUser"
 *         password:
 *           type: string
 *           format: password
 *           description: "The password of the admin."
 *           example: "AdminPassword"
 *       required:
 *         - username
 *         - password
 */



/**
 * @swagger
 * components:
 *   schemas:
 *     Worker:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           readOnly: true
 *           description: "The unique identifier for the worker."
 *         link:
 *           type: string
 *           description: "A unique link identifier for the worker."
 *           example: "worker123"
 *         username:
 *           type: string
 *           description: "The username of the worker."
 *           example: "johndoe"
 *         email:
 *           type: string
 *           description: "The worker's unique email address."
 *           example: "johndoe@example.com"
 *         profile_picture:
 *           type: string
 *           format: binary
 *           description: "URL to the worker's profile picture."
 *         role:
 *           type: string
 *           description: "The worker's role in the system."
 *           example: "admin"
 *       required:
 *         - link
 *         - username
 *         - email
 *         - role
 */

exports.createWorkersTableSql = `
    CREATE TABLE IF NOT EXISTS workers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        link TEXT UNIQUE NOT NULL,
        username TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        profile_picture TEXT,
        role TEXT NOT NULL
    )`;


/**
 * @swagger
 * components:
 *   schemas:
 *     Config:
 *       type: object
 *       properties:
 *         key:
 *           type: string
 *           description: Unique key for the configuration
 *         value:
 *           type: string
 *           description: Value associated with the configuration key
 */

exports.createConfigTableSql = `
    CREATE TABLE IF NOT EXISTS config (
        key TEXT PRIMARY KEY,
        value TEXT
    )`;

exports.deleteConfigTableSql = `
    DROP TABLE IF EXISTS config`;

exports.deleteWorkersTableSql = `
    DROP TABLE IF EXISTS workers`;
