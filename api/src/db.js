// SQLite storage for quotes, using Node's built-in node:sqlite module.
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS cotizaciones (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  service     TEXT    NOT NULL,
  name        TEXT    NOT NULL,
  phone       TEXT    NOT NULL,
  email       TEXT    NOT NULL,
  destination TEXT    NOT NULL,
  travel_date TEXT    NOT NULL,
  travelers   INTEGER NOT NULL CHECK (travelers BETWEEN 1 AND 99),
  message     TEXT    NOT NULL DEFAULT '',
  created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
`;

function toQuote(row) {
  return {
    id: row.id,
    service: row.service,
    name: row.name,
    phone: row.phone,
    email: row.email,
    destination: row.destination,
    date: row.travel_date,
    travelers: row.travelers,
    message: row.message,
    createdAt: row.created_at,
  };
}

function openDatabase(dbPath) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec(SCHEMA);

  const insert = db.prepare(`
    INSERT INTO cotizaciones (service, name, phone, email, destination, travel_date, travelers, message)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const byId = db.prepare('SELECT * FROM cotizaciones WHERE id = ?');
  const all = db.prepare('SELECT * FROM cotizaciones ORDER BY id DESC');

  return {
    insertQuote(q) {
      const { lastInsertRowid } = insert.run(q.service, q.name, q.phone, q.email, q.destination, q.date, q.travelers, q.message);
      return toQuote(byId.get(Number(lastInsertRowid)));
    },
    getQuote(id) {
      const row = byId.get(id);
      return row ? toQuote(row) : null;
    },
    listQuotes() {
      return all.all().map(toQuote);
    },
    ping() {
      return db.prepare('SELECT 1 AS ok').get().ok === 1;
    },
    close() {
      db.close();
    },
  };
}

module.exports = { openDatabase };
