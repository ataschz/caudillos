CREATE TABLE vigia_fallo (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  verdict TEXT NOT NULL,
  note TEXT NOT NULL,
  score INTEGER NOT NULL,
  rules TEXT NOT NULL,
  staff TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX vigia_fallo_user ON vigia_fallo (user_id, at);
