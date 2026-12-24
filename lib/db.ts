import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";

const holder = globalThis as unknown as { jobListsDb?: DatabaseSync };

/** Opened on first use, so building the app never touches the database. */
export function db(): DatabaseSync {
  if (holder.jobListsDb) return holder.jobListsDb;

  const file = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "jobs.db");
  mkdirSync(path.dirname(file), { recursive: true });

  const conn = new DatabaseSync(file);
  conn.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      password TEXT NOT NULL,
      is_admin INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS jobs (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      description TEXT NOT NULL,
      collar TEXT NOT NULL,
      type TEXT NOT NULL,
      workplace TEXT NOT NULL,
      degree INTEGER NOT NULL,
      certifications TEXT NOT NULL,          -- empty = none needed
      pay_min INTEGER NOT NULL,              -- rupees per month
      pay_max INTEGER NOT NULL,
      locations TEXT NOT NULL,               -- "Surat, Mumbai"
      steps TEXT NOT NULL,                   -- JSON array of strings
      starter INTEGER NOT NULL DEFAULT 0,    -- came from the seed script, not a person
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
      admin_comment TEXT NOT NULL DEFAULT '',
      version INTEGER NOT NULL DEFAULT 1,    -- bumped on every edit, so admins approve what they read
      updated_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS jobs_status ON jobs(status, updated_at);
    CREATE INDEX IF NOT EXISTS jobs_user ON jobs(user_id);
  `);
  holder.jobListsDb = conn;
  return conn;
}
