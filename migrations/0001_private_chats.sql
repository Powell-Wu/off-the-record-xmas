CREATE TABLE chats (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  story TEXT NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX chats_expiry ON chats(expires);
CREATE TABLE limits (
  bucket TEXT PRIMARY KEY,
  hits INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX limits_expiry ON limits(expires);
