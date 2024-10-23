const { openDb, runAsync, getAsync, allAsync } = require('./db');
const TableSql = require('../utils/TablesSql');
const logger = require("../utils/logger");

// Utility function to handle database operations
const handleDbOperation = async (operation) => {
    const db = await openDb();
    try {
        return await operation(db);
    } catch (err) {
        logger.error('Database operation error:', err.message);
        throw err;
    } finally {
        await db.close();
    }
};

// Create workers table
exports.createWorkerTable = async () => {
    await handleDbOperation(async (db) => {
        await runAsync(db, TableSql.createWorkersTableSql);
        logger.custom("yellow", "SQLITE", 'Workers table created successfully');
    });
};

// Add a worker
exports.addWorker = async (link, username, email, profilePicture = null, role) => {
    return handleDbOperation(async (db) => {
        const checkEmailSql = `SELECT COUNT(*) AS count FROM workers WHERE email = ?`;
        const emailRow = await getAsync(db, checkEmailSql, [email]);

        if (emailRow.count > 0) {
            throw new Error('Email already exists');
        }

        const checkLinkSql = `SELECT COUNT(*) AS count FROM workers WHERE link = ?`;
        const linkRow = await getAsync(db, checkLinkSql, [link]);

        if (linkRow.count > 0) {
            throw new Error('Link already exists');
        }

        const insertSql = `INSERT INTO workers(link, username, email, profile_picture, role) VALUES(?, ?, ?, ?, ?)`;
        const result = await runAsync(db, insertSql, [link, username, email, profilePicture, role]);
        logger.custom("yellow", "SQLITE", `A row has been inserted with rowid ${result.lastID}`);
        return result.lastID;
    });
};


exports.editWorker = async (id, updateData, pfp_base) => {
    return handleDbOperation(async (db) => {
        const { link, username, email, role } = updateData;

        const fields = [];
        const values = [];

        if (link) {
            fields.push('link = ?');
            values.push(link);
        }
        if (username) {
            fields.push('username = ?');
            values.push(username);
        }
        if (email) {
            fields.push('email = ?');
            values.push(email);
        }
        if (pfp_base) {
            fields.push('profile_picture = ?');
            values.push(pfp_base);
        }
        if (role) {
            fields.push('role = ?');
            values.push(role);
        }

        if (fields.length === 0) {
            throw new Error('No fields to update');
        }

        values.push(id);

        const updateSql = `UPDATE workers SET ${fields.join(', ')} WHERE id = ?`;
        const result = await runAsync(db, updateSql, values);

        logger.custom("yellow", "SQLITE", `Row(s) updated: ${result.changes}`);
        if (result.changes === 0) {
            throw new Error('No worker updated, possibly invalid ID');
        }
    });
};


// Delete a worker
exports.deleteWorker = async (id) => {
    return handleDbOperation(async (db) => {
        const deleteSql = `DELETE FROM workers WHERE id = ?`;
        const result = await runAsync(db, deleteSql, [id]);
        logger.custom("yellow", "SQLITE", `Row deleted: ${result.changes}`);
        if (result.changes === 0) {
            throw new Error('Worker not found or already deleted');
        }
    });
};

// Get all workers
exports.getAllWorkers = async () => {
    return handleDbOperation(async (db) => {
        const selectSql = `SELECT id, link, username, email, role FROM workers`;
        return await allAsync(db, selectSql);
    });
};

// Get profile picture by worker ID
exports.getPfp = async (identifier) => {
    return handleDbOperation(async (db) => {
        const selectPfpSql = `SELECT profile_picture FROM workers WHERE id = ?`;
        const row = await getAsync(db, selectPfpSql, [identifier]);

        if (!row) {
            row.profile_picture = undefined;
            throw new Error('No worker found with the given identifier');
        }
        return row.profile_picture;
    });
};

// Get worker by link
exports.getByLink = async (link) => {
    return handleDbOperation(async (db) => {
        const selectByLinkSql = `SELECT id, link, username, email, role FROM workers WHERE link = ?`;
        const row = await getAsync(db, selectByLinkSql, [link]);
        if (!row) {
            throw new Error('No worker found with the given link');
        }
        return row;
    });
};



// Get worker by email
exports.getByEmail = async (email) => {
    return handleDbOperation(async (db) => {
        const selectByLinkSql = `SELECT id, link, username, email, role FROM workers WHERE email = ?`;
        const row = await getAsync(db, selectByLinkSql, [email]);
        if (!row) {
            throw new Error('No worker found with the given link');
        }
        return row;
    });
};
