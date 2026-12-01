const Database = require('better-sqlite3');
const path = require('path');

const dbPath = process.env.DB_PATH || path.join(__dirname, 'notes.db');
const db = new Database(dbPath);

// Enable WAL mode for better concurrent read/write performance
db.pragma('journal_mode = WAL');

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Seed 1 welcome note if the table is empty
const rowCount = db.prepare('SELECT COUNT(*) AS count FROM notes').get();
if (rowCount.count === 0) {
  db.prepare(`
    INSERT INTO notes (title, content)
    VALUES (?, ?)
  `).run(
    'Quick Start',
    'Jot down anything here—meeting notes, ideas, or snippets. Click Edit on any card to update it, or use the search bar at the top to filter.'
  );
}

module.exports = db;
