CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password TEXT NOT NULL,
  is_admin BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);

-- Slows password guessing.
CREATE TABLE IF NOT EXISTS login_attempts (
  email TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  resets_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS jobs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  description TEXT NOT NULL,
  collar TEXT NOT NULL,
  type TEXT NOT NULL,
  workplace TEXT NOT NULL,
  degree BOOLEAN NOT NULL,
  certifications TEXT NOT NULL,            -- empty = none needed
  pay_min INTEGER NOT NULL,                -- rupees per month
  pay_max INTEGER NOT NULL,
  locations TEXT NOT NULL,                 -- "Surat, Mumbai"
  steps JSONB NOT NULL,                    -- array of strings
  starter BOOLEAN NOT NULL DEFAULT FALSE,  -- written by us, not a contributor
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_comment TEXT NOT NULL DEFAULT '',
  version INTEGER NOT NULL DEFAULT 1,      -- bumped on every edit, so admins approve what they read
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS jobs_status ON jobs(status, updated_at);
CREATE INDEX IF NOT EXISTS jobs_user ON jobs(user_id);
