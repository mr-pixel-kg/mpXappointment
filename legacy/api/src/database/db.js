const sqlite3 = require('sqlite3')
const { open } = require('sqlite');
const path = require('path');
const logger = require("../utils/logger");

const filepath = path.resolve(__dirname, '../../data/settings.db');

// Utility function to open a database connection
const openDb = async () => {
    try {
        return await open({
            filename: filepath,
            driver: sqlite3.Database
        });
    } catch (error) {
        logger.error('Error establishing connection with SQLite:', error.message);
        throw error;
    }
};

// Promisify SQLite methods directly
const runAsync = async (db, sql, params) => {
    return db.run(sql, params);
};
const getAsync = async (db, sql, params) => {
    return db.get(sql, params);
};
const allAsync = async (db, sql, params) => {
    return db.all(sql, params);
};

module.exports = {
    openDb,
    runAsync,
    getAsync,
    allAsync
};
