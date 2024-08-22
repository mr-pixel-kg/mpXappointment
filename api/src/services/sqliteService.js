const sqliteService = require("sqlite3");
const filepath = "./settings.db";
const TableSql = require("../utils/TablesSql");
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



exports.createConfigTable = () => {
    const db = this.createDbConnection();
    db.run(TableSql.createConfigTableSql, (err) => {
        if (err) {
            console.error('Error creating table:', err.message);
        } else {
            console.log('Config table created successfully');
        }
        db.close();
    });
};

exports.createWorkerTable = () => {
    const db = this.createDbConnection();
    db.run(TableSql.createWorkersTableSql, (err) => {
        if (err) {
            console.error('Error creating table:', err.message);
        } else {
            console.log('Workers table created successfully');
        }
        db.close();
    });
};

exports.addWorker = (link, username, email, profilePicture = null, callback = () => {}) => {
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

        const insertSql = `INSERT INTO workers(link, username, email, profile_picture) VALUES(?, ?, ?, ?)`;
        db.run(insertSql, [link, username, email, profilePicture], function(err) {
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
    const selectSql = `SELECT id, link, username, email FROM workers`;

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
    const selectByLinkSql = `SELECT id, link, username, email FROM workers WHERE link = ?`;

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


