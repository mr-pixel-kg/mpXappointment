exports.createWorkersTableSql = `
    CREATE TABLE IF NOT EXISTS workers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        link TEXT UNIQUE NOT NULL,
       username TEXT NOT NULL,
       email TEXT UNIQUE NOT NULL,
       profile_picture TEXT,
        role TEXT
    )`;

exports.createConfigTableSql = `
    CREATE TABLE IF NOT EXISTS config (
                                          key TEXT PRIMARY KEY,
                                          value TEXT
    );


    )`;



exports.deleteConfigTableSql = `
    DROP TABLE IF EXISTS config;

    `;



exports.deleteWorkersTableSql = `
    DROP TABLE IF EXISTS config;

`;


