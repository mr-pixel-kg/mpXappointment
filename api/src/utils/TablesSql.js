exports.createWorkersTableSql = `
    CREATE TABLE IF NOT EXISTS workers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        link TEXT UNIQUE NOT NULL,
       username TEXT NOT NULL,
       email TEXT UNIQUE NOT NULL,
       profile_picture TEXT
    )`;

exports.createConfigTableSql = `
    CREATE TABLE IF NOT EXISTS config (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        link TEXT UNIQUE NOT NULL,
       username TEXT NOT NULL,
       email TEXT UNIQUE NOT NULL,
       profile_picture TEXT
    )`;



