const { openDb, runAsync, getAsync, allAsync } = require('./db');
const TableSql = require('../utils/TablesSql');
const { defaultConfigs } = require('../utils/defaultConfigs');
const {stringify} = require("uuid");

exports.createConfigTable = async () => {
    const db = await openDb();
    try {
        await runAsync(db, TableSql.createConfigTableSql);
        console.log('Config table created successfully');
    } catch (err) {
        console.error('Error creating config table:', err.message);
        throw err;
    } finally {
        await db.close();
    }
};

exports.initializeDefaultConfigs = async () => {
    const db = await openDb();
    let errors = [];
    const totalConfigs = defaultConfigs.length;

    if (totalConfigs === 0) {
        await db.close();
        return;
    }

    await Promise.all(defaultConfigs.map(async ({ key, value }) => {
        try {
            const checkKeySql = `SELECT COUNT(*) AS count FROM config WHERE key = ?`;
            const row = await getAsync(db, checkKeySql, [key]);

            if (row.count === 0) {
                const insertSql = `INSERT INTO config (key, value) VALUES (?, ?)`;
                await runAsync(db, insertSql, [key, value]);
            }
        } catch (err) {
            errors.push(err);
        }
    }));

    await db.close();
    if (errors.length > 0) throw errors;
};

exports.setConfigs = async (configs) => {
    const db = await openDb();
    let errors = [];
    const totalConfigs = configs.length;

    if (totalConfigs === 0) {
        await db.close();
        return;
    }

    await Promise.all(configs.map(async ({ key, value }) => {
        try {
            const checkKeySql = `SELECT COUNT(*) AS count FROM config WHERE key = ?`;
            const row = await getAsync(db, checkKeySql, [key]);

            if (key === "setup_mode") {
                return;
            }
            if (typeof value === "boolean") {
                value = value.toString();
            }
            if (Array.isArray(value)) {
                value = JSON.stringify(value);
            }

            if (row.count > 0) {
                const updateSql = `UPDATE config SET value = ? WHERE key = ?`;
                await runAsync(db, updateSql, [value, key]);
            } else {
                const insertSql = `INSERT INTO config (key, value) VALUES (?, ?)`;
                await runAsync(db, insertSql, [key, value]);
            }
        } catch (err) {
            errors.push(err);
        }
    }));

    await db.close();
    if (errors.length > 0) throw errors;
};

exports.getConfig = async (key) => {
    const db = await openDb();
    const selectSql = `SELECT value FROM config WHERE key = ?`;
    try {
        const row = await getAsync(db, selectSql, [key]);
        if (!row) {
            throw new Error('No setting found with the given key');
        }
        return row.value;
    } catch (err) {
        console.error('Error retrieving setting:', err.message);
        throw err;
    } finally {
        await db.close();
    }
};

exports.deleteConfig = async (key) => {
    const db = await openDb();
    const deleteSql = `DELETE FROM config WHERE key = ?`;
    try {
        const result = await runAsync(db, deleteSql, [key]);
        console.log(`Setting deleted with key ${key}`);
    } catch (err) {
        console.error('Error deleting setting:', err.message);
        throw err;
    } finally {
        await db.close();
    }
};

exports.listConfigs = async () => {
    const db = await openDb();
    const selectSql = `SELECT key, value FROM config`;
    try {
        return await allAsync(db, selectSql);
    } catch (err) {
        console.error('Error retrieving settings:', err.message);
        throw err;
    } finally {
        await db.close();
    }
};
