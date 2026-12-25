import { Database } from 'bun:sqlite';
import { mkdirSync } from 'node:fs';

let connection: Database | undefined;

export function sqlite() {
  if (connection) return connection;

  mkdirSync('database', { recursive: true });
  const db = new Database('database/lantern.sqlite', { create: true, strict: true });
  try {
    db.run(`
      PRAGMA busy_timeout = 5000;
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY NOT NULL,
        customProfileBanned INTEGER NOT NULL DEFAULT 0,
        lastSeenAt INTEGER
      );
      CREATE TABLE IF NOT EXISTS keyvaluestorages (
        userId TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        token TEXT NOT NULL,
        kv TEXT NOT NULL DEFAULT '{}'
      );
    `);
  } catch (error) {
    db.close();
    throw error;
  }
  connection = db;

  return db;
}
