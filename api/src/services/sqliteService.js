const sqliteService = require("sqlite3");
const filepath = "./settings.db";
const TableSql = require("../utils/TablesSql");

const {defaultConfigs} = require("../utils/defaultConfigs");

exports.createDbConnection = () => {
    const db = new sqliteService.Database(filepath, (error) => {
        if (error) {
            console.error('Error establishing connection with SQLite:', error.message);
        } else {
            console.log("Connection with SQLite has been established");
        }
    });
    return db;
};


exports.deleteConfigTable = (callback) => {
    const db = this.createDbConnection();
    db.run(TableSql.deleteConfigTableSql, (err) => {
        if (err) {
            console.error('Error deleting config table:', err.message);
            callback(err);
        } else {
            console.log('Config table deleted successfully');
            callback(null);
        }
        db.close();
    });
};

exports.deleteWorkersTable = (callback) => {
    const db = this.createDbConnection();
    db.run(TableSql.deleteWorkersTableSql, (err) => {
        if (err) {
            console.error('Error deleting workers table:', err.message);
            callback(err);
        } else {
            console.log('Config workers deleted successfully');
            callback(null);
        }
        db.close();
    });
};



exports.createConfigTable = (callback) => {
    const db = this.createDbConnection();
    db.run(TableSql.createConfigTableSql, (err) => {
        if (err) {
            console.error('Error creating config table:', err.message);
            callback(err);
        } else {
            console.log('Config table created successfully');
            callback(null);
        }
        db.close();
    });
};

exports.createWorkerTable = (callback) => {
    const db = this.createDbConnection();
    db.run(TableSql.createWorkersTableSql, (err) => {
        if (err) {
            console.error('Error creating workers table:', err.message);
            callback(err);
        } else {
            console.log('Workers table created successfully');
            callback(null);
        }
        db.close();
    });
};

exports.addWorker = (link, username, email, profilePicture = null, role, callback = () => {}) => {
    const db = this.createDbConnection();

    const checkEmailSql = `SELECT COUNT(*) AS count FROM workers WHERE email = ?`;
    db.get(checkEmailSql, [email], (err, row) => {
        if (err) {
            console.log('Error checking email:', err.message);
            callback(err);
            db.close();
            return;
        }

        if (row.count > 0) {
            const errorMessage = 'Email already exists. Please use a different email.';
            console.log(errorMessage);
            callback(new Error(errorMessage));
            db.close();
            return;
        }

        const insertSql = `INSERT INTO workers(link, username, email, profile_picture, role) VALUES(?, ?, ?, ?, ?)`;
        db.run(insertSql, [link, username, email, profilePicture, role], function(err) {
            if (err) {
                console.log('Error inserting worker:', err.message);
                callback(err);
            } else {
                console.log(`A row has been inserted with rowid ${this.lastID}`);
                callback(null, this.lastID);
            }
            db.close();
        });
    });
};


exports.editWorker = (id, link, username, email, profilePicture = null) => {
    const db = this.createDbConnection();
    const updateSql = `UPDATE workers SET username = ?, email = ?, profile_picture = ? WHERE id = ?`;
    db.run(updateSql, [link, username, email, profilePicture, id], function(err) {
        if (err) {
            console.log('Error updating worker:', err.message);
        } else {
            console.log(`Row(s) updated: ${this.changes}`);
        }
        db.close();
    });
};

exports.deleteWorker = (id) => {
    const db = this.createDbConnection();
    const deleteSql = `DELETE FROM workers WHERE id = ?`;
    db.run(deleteSql, id, function(err) {
        if (err) {
            console.error('Error deleting worker:', err.message);
        } else {
            console.log(`Row deleted: ${this.changes}`);
        }
        db.close();
    });
};

exports.getAllWorkers = (callback) => {
    const db = this.createDbConnection();
    const selectSql = `SELECT id, link, username, email, role FROM workers`;

    db.all(selectSql, [], (err, rows) => {
        if (err) {
            console.error('Error retrieving workers:', err.message);
            callback(err, null);
        } else {
            callback(null, rows);
        }
        db.close();
    });
};


exports.getPfp = (identifier, callback) => {
    const db = this.createDbConnection();
    let selectPfpSql;

    selectPfpSql = `SELECT profile_picture FROM workers WHERE id = ?`;

    db.get(selectPfpSql, [identifier], (err, row) => {
        if (err) {
            console.error('Error retrieving profile picture:', err.message);
            callback(err, null);
        } else if (!row) {
            callback(new Error('No worker found with the given identifier'), null);
        } else {
            callback(null, row.profile_picture);
        }
        db.close();
    });
};

exports.getByLink = (link, callback) => {
    const db = this.createDbConnection();
    const selectByLinkSql = `SELECT id, link, username, email, role FROM workers WHERE link = ?`;

    db.get(selectByLinkSql, [link], (err, row) => {
        if (err) {
            console.error('Error retrieving worker by link:', err.message);
            callback(err, null);
        } else if (!row) {
            callback(new Error('No worker found with the given link'), null);
        } else {
            callback(null, row);
        }
        db.close();
    });
};



exports.initializeDefaultConfigs = (callback) => {
    const db = this.createDbConnection();
    let completed = 0;
    let errors = [];
    const totalConfigs = defaultConfigs.length;

    if (totalConfigs === 0) {
        db.close();
        return callback(null);
    }

    defaultConfigs.forEach(({ key, value }) => {
        const checkKeySql = `SELECT COUNT(*) AS count FROM config WHERE key = ?`;
        db.get(checkKeySql, [key], (err, row) => {
            if (err) {
                errors.push(err);
                completed++;
                if (completed === totalConfigs) {
                    db.close();
                    return callback(errors.length > 0 ? errors : null);
                }
                return;
            }

            if (row.count === 0) {
                const insertSql = `INSERT INTO config (key, value) VALUES (?, ?)`;
                db.run(insertSql, [key, value], (err) => {
                    if (err) {
                        errors.push(err);
                    }
                    completed++;
                    if (completed === totalConfigs) {
                        db.close();
                        return callback(errors.length > 0 ? errors : null);
                    }
                });
            } else {
                completed++;
                if (completed === totalConfigs) {
                    db.close();
                    return callback(errors.length > 0 ? errors : null);
                }
            }
        });
    });
};




exports.setConfigs = (configs, callback) => {
    const db = this.createDbConnection();
    let completed = 0;
    let errors = [];
    const totalConfigs = configs.length;

    if (totalConfigs === 0) {
        db.close();
        return callback(null);
    }

    configs.forEach(({ key, value }) => {
        const checkKeySql = `SELECT COUNT(*) AS count FROM config WHERE key = ?`;
        db.get(checkKeySql, [key], (err, row) => {
            if (err) {
                errors.push(err);
                completed++;
                if (completed === totalConfigs) {
                    db.close();
                    return callback(errors.length > 0 ? errors : null);
                }
                return;
            }

            if (row.count > 0) {
                const updateSql = `UPDATE config SET value = ? WHERE key = ?`;
                db.run(updateSql, [value, key], (err) => {
                    if (err) {
                        errors.push(err);
                    }
                    completed++;
                    if (completed === totalConfigs) {
                        db.close();
                        return callback(errors.length > 0 ? errors : null);
                    }
                });
            } else {
                const insertSql = `INSERT INTO config (key, value) VALUES (?, ?)`;
                db.run(insertSql, [key, value], (err) => {
                    if (err) {
                        errors.push(err);
                    }
                    completed++;
                    if (completed === totalConfigs) {
                        db.close();
                        return callback(errors.length > 0 ? errors : null);
                    }
                });
            }
        });
    });
};


exports.getConfig = (key, callback) => {
    const db = this.createDbConnection();
    const selectSql = `SELECT value FROM config WHERE key = ?`;

    db.get(selectSql, [key], (err, row) => {
        if (err) {
            console.error('Error retrieving setting:', err.message);
            callback(err, null);
        } else if (!row) {
            callback(new Error('No setting found with the given key'), null);
        } else {
            callback(null, row.value);
        }
        db.close();
    });
};

exports.deleteConfig = (key, callback) => {
    const db = this.createDbConnection();
    const deleteSql = `DELETE FROM config WHERE key = ?`;

    db.run(deleteSql, [key], function(err) {
        if (err) {
            console.error('Error deleting setting:', err.message);
            callback(err);
        } else {
            console.log(`Setting deleted with key ${key}`);
            callback(null);
        }
        db.close();
    });
};

exports.listConfigs = (callback) => {
    const db = this.createDbConnection();
    const selectSql = `SELECT key, value FROM config`;

    db.all(selectSql, [], (err, rows) => {
        if (err) {
            console.error('Error retrieving settings:', err.message);
            callback(err, null);
        } else {
            callback(null, rows);
        }
        db.close();
    });
};

exports.setupDatabase = (callback) => {
    this.createWorkerTable((workerErr) => {
        if (workerErr) {
            return callback(workerErr);
        }
        this.createConfigTable((configErr) => {
            if (configErr) {
                return callback(configErr);
            }
            this.initializeDefaultConfigs(callback);
        });
    });
};