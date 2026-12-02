-- Safe additive migration: leaves the visits table unchanged.
CREATE TABLE IF NOT EXISTS guestbook_comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 80),
  message TEXT NOT NULL CHECK(length(message) BETWEEN 1 AND 1000),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  approved INTEGER NOT NULL DEFAULT 0 CHECK(approved IN (0,1))
);
CREATE INDEX IF NOT EXISTS guestbook_public ON guestbook_comments(approved,id);
CREATE TABLE IF NOT EXISTS guestbook_reactions (
  emoji TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0 CHECK(count >= 0)
);
CREATE TABLE IF NOT EXISTS guestbook_rate (
  kind TEXT PRIMARY KEY,
  minute INTEGER NOT NULL,
  requests INTEGER NOT NULL
);
