const path = require('path');
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();
const { setupDatabase } = require("../database/setupService");

const dbPath = path.join(__dirname, '../../data/settings.db');

exports.replaceDatabaseFile = (fileBuffer) => {
    return new Promise((resolve, reject) => {
        try {
            fs.writeFileSync(dbPath, fileBuffer);
            resolve();
        } catch (err) {
            reject(err);
        }
    });
};

exports.dropTable = (tableName) => {
    return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(dbPath);

        db.serialize(() => {
            db.run(`DROP TABLE IF EXISTS ${tableName}`, (err) => {
                if (err) {
                    reject(err);
                } else {
                    resolve();
                }
            });
        });

        db.close();
    });
};

exports.commitTransaction = () => {
    return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(dbPath);

        db.serialize(() => {
            db.run("COMMIT", (err) => {
                if (err) {
                    reject(err);
                } else {
                    resolve();
                }
            });
        });

        db.close();
    });
};

exports.readDatabaseFile = () => {
    return new Promise((resolve, reject) => {
        fs.readFile(dbPath, (err, data) => {
            if (err) {
                reject(err);
            } else {
                resolve(data);
            }
        });
    });
};

exports.databaseExists = () => {
    return fs.existsSync(dbPath);
};
