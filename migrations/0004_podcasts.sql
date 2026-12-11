CREATE TABLE podcasts (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  brief TEXT NOT NULL,
  script TEXT NOT NULL,
  voices TEXT NOT NULL,
  sources TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL,
  family INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL,
  updated INTEGER NOT NULL,
  failure TEXT,
  claim TEXT
);
CREATE INDEX podcast_owner_created ON podcasts(owner, created DESC);
CREATE INDEX podcast_status_created ON podcasts(status, created);
