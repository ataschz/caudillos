CREATE TABLE vigia_pacto (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  realm TEXT NOT NULL,
  a TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  b TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  since INTEGER NOT NULL,
  pact INTEGER NOT NULL,
  device INTEGER NOT NULL,
  payer TEXT,
  share REAL,
  took INTEGER,
  at INTEGER NOT NULL,
  last INTEGER NOT NULL,
  note TEXT,
  staff TEXT,
  decided INTEGER,
  UNIQUE (realm, a, b, since)
);
CREATE INDEX vigia_pacto_b ON vigia_pacto (b);
