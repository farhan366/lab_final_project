const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

// DB file lives in backend/data/ (git-ignored). Each teammate seeds their own copy.
const dbPath = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'expenses.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma('foreign_keys = ON');
db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));

module.exports = db;
