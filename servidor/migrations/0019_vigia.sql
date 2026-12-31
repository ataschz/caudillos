CREATE TABLE vigia_caso (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  score INTEGER NOT NULL,
  state TEXT NOT NULL,
  rules TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  opened INTEGER NOT NULL,
  last INTEGER NOT NULL
);
CREATE INDEX vigia_caso_state ON vigia_caso (state, score);
CREATE TABLE vigia_prueba (
  user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  signal TEXT NOT NULL,
  family TEXT NOT NULL,
  n INTEGER NOT NULL,
  points REAL NOT NULL,
  first INTEGER NOT NULL,
  last INTEGER NOT NULL,
  sample TEXT NOT NULL,
  PRIMARY KEY (user_id, signal)
);
CREATE TABLE vigia_lazo (
  user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  mark TEXT NOT NULL,
  first INTEGER NOT NULL,
  last INTEGER NOT NULL,
  PRIMARY KEY (user_id, kind, mark)
);
CREATE INDEX vigia_lazo_mark ON vigia_lazo (kind, mark);
CREATE TABLE vigia_exenta (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  until INTEGER
);
INSERT INTO vigia_exenta (user_id, reason) SELECT user_id, 'Cuenta del equipo que lee los mensajes' FROM cartero;
