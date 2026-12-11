PRAGMA foreign_keys = ON;
CREATE TABLE users (
 id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, password TEXT NOT NULL,
 role TEXT NOT NULL CHECK(role IN ('owner','admin','member')), created_at INTEGER NOT NULL,
 CHECK(length(email)<=254)
);
CREATE UNIQUE INDEX single_owner ON users(role) WHERE role='owner';
CREATE TABLE sessions (
 hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL
);
CREATE INDEX session_user ON sessions(user_id);
CREATE TABLE invitations (
 hash TEXT PRIMARY KEY, email TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('admin','member')),
 expires_at INTEGER NOT NULL, used_by TEXT
);
CREATE TABLE recovery_tokens (
 hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE rate_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires_at INTEGER NOT NULL);
CREATE TABLE photos (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), storage_key TEXT NOT NULL UNIQUE,
 sha256 TEXT NOT NULL, mime TEXT NOT NULL, byte_size INTEGER NOT NULL, title TEXT NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('pending','ready','deleting')), created_at INTEGER NOT NULL,
 UNIQUE(user_id,id)
);
CREATE INDEX photo_owner ON photos(user_id,created_at);
CREATE TABLE ai_usage (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), photo_id TEXT NOT NULL,
 month TEXT NOT NULL, provider TEXT NOT NULL, model TEXT NOT NULL,
 reserved_micros INTEGER NOT NULL CHECK(reserved_micros>=0),
 status TEXT NOT NULL CHECK(status IN ('reserved','complete','uncertain')), result TEXT, created_at INTEGER NOT NULL
);
CREATE INDEX ai_month ON ai_usage(month);
CREATE TABLE audit_events (id TEXT PRIMARY KEY, event TEXT NOT NULL, actor_id TEXT, request_id TEXT NOT NULL, created_at INTEGER NOT NULL);
