import * as SQLite from 'expo-sqlite';

export const db = SQLite.openDatabaseSync('gym2.db');

export const initDB = () => {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS memberships (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      days INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS visitors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fullName TEXT NOT NULL,
      phone TEXT NOT NULL,
      membershipId INTEGER NOT NULL,
      expiryDate TEXT NOT NULL,
      FOREIGN KEY (membershipId) REFERENCES memberships (id)
    );
  `);

  const memberships = db.getAllSync('SELECT * FROM memberships');
  if (memberships.length === 0) {
    db.runSync('INSERT INTO memberships (name, days) VALUES (?, ?)', ['Разовий (1 день)', 1]);
    db.runSync('INSERT INTO memberships (name, days) VALUES (?, ?)', ['Місячний (30 днів)', 30]);
    db.runSync('INSERT INTO memberships (name, days) VALUES (?, ?)', ['Річний (365 днів)', 365]);
  }
};