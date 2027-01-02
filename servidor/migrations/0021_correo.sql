CREATE TABLE correo (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  address TEXT NOT NULL,
  canon TEXT NOT NULL UNIQUE,
  at INTEGER NOT NULL
);
CREATE TABLE correo_plazo (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  until INTEGER NOT NULL
);
CREATE TABLE correo_codigo (
  canon TEXT NOT NULL,
  who TEXT NOT NULL,
  hash TEXT NOT NULL,
  until INTEGER NOT NULL,
  tries INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (canon, who)
);
CREATE TABLE correo_envio (
  canon TEXT NOT NULL,
  net TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX correo_envio_canon ON correo_envio (canon, at);
CREATE INDEX correo_envio_net ON correo_envio (net, at);
CREATE TABLE correo_google (
  sub TEXT PRIMARY KEY NOT NULL,
  address TEXT NOT NULL,
  at INTEGER NOT NULL
);
