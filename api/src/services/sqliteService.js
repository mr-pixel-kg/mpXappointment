const sqliteService = require("sqlite3");
const filepath = "./settings.db";


exports.createDbConnection = () => {
    const db = new sqliteService.Database(filepath, (error) => {
        if (error) {
            console.error(error.message);
        }
    });
    console.log("Connection with SQLite has been established");
    return db;
}



const createTableSql = `
    CREATE TABLE IF NOT EXISTS workers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        profile_picture TEXT
    )`;

exports.createWorkerTable = () => {
    const db = this.createDbConnection();
    db.run(createTableSql, (err) => {
        if (err) {
            return console.error('Error creating table:', err.message);
        }
        console.log('Table created successfully');
    });
}


exports.addWorker = (username, email, profilePicture = null) => {
    const db = this.createDbConnection();
    const insertSql = `INSERT INTO workers(username, email, profile_picture) VALUES(?, ?, ?)`;
    db.run(insertSql, [username, email, profilePicture], function(err) {
        if (err) {
            return console.log(err.message);
        }
        console.log(`A row has been inserted with rowid ${this.lastID}`);
    });
}



exports.editWorker = (id, username, email, profilePicture = null) => {
    const db = this.createDbConnection();
    const updateSql = `UPDATE workers SET username = ?, email = ?, profile_picture = ? WHERE id = ?`;

    db.run(updateSql, [username, email, profilePicture, id], function(err) {
        if (err) {
            return console.log(err.message);
        }
        console.log(`Row(s) updated: ${this.changes}`);
    });
}


exports.deleteWorker = (id) => {
    const db = this.createDbConnection();
    const deleteSql = `DELETE FROM workers WHERE id = ?`;

    db.run(deleteSql, id, function(err) {
        if (err) {
            return console.error(err.message);
        }
        console.log(`Row deleted: ${this.changes}`);
    });
}


exports.getAllWorkers = (callback) => {
    const db = this.createDbConnection();
    const selectSql = `SELECT * FROM workers`;

    db.all(selectSql, [], (err, rows) => {
        if (err) {
            return console.error(err.message);
        }
        callback(rows);
    });
}
