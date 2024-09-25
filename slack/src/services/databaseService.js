const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = './data';

if (!fs.existsSync(path)) {
    fs.mkdirSync(path);
}

const db = new sqlite3.Database('./data/userTokens.db');

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS tokens (
        userId TEXT PRIMARY KEY,
        accessToken TEXT NOT NULL
    )`);
});

const getTokenByUserId = (userId, callback) => {
    db.get(`SELECT accessToken FROM tokens WHERE userId = ?`, [userId], callback);
};

const insertOrUpdateToken = (userId, accessToken, callback) => {
    db.run(`INSERT OR REPLACE INTO tokens (userId, accessToken) VALUES (?, ?)`, [userId, accessToken], callback);
};

const fetchAllUserIds = (callback) => {
    db.all(`SELECT userId FROM tokens`, [], callback);
};

const deleteTokenByUserId = (userId, callback) => {
    db.run(`DELETE FROM tokens WHERE userId = ?`, [userId], function(err) {
        if (err) {
            return callback(err);
        }
        callback(null, this.changes);
    });
};

const resetDatabase = (callback) => {
    db.serialize(() => {
        db.run('DELETE FROM tokens', (err) => {
            if (err) {
                return callback(err);
            }

            callback(null);
        });
    });

};

module.exports = {
    getTokenByUserId,
    insertOrUpdateToken,
    fetchAllUserIds,
    deleteTokenByUserId,
    resetDatabase
};
