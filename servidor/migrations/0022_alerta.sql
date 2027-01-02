CREATE TABLE vigia_alerta (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  at INTEGER NOT NULL,
  score INTEGER NOT NULL,
  rules TEXT NOT NULL,
  signs TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'abierta',
  seen INTEGER,
  said TEXT,
  answered INTEGER,
  note TEXT,
  staff TEXT,
  decided INTEGER
);
CREATE INDEX vigia_alerta_user ON vigia_alerta (user_id, at);
CREATE TABLE sancion (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  days INTEGER NOT NULL,
  started INTEGER NOT NULL,
  until INTEGER NOT NULL,
  staff TEXT NOT NULL,
  appeal TEXT,
  appealed INTEGER,
  answer TEXT,
  answerer TEXT,
  answered INTEGER,
  lifted INTEGER,
  lifter TEXT,
  why TEXT
);
CREATE INDEX sancion_user ON sancion (user_id, until);
