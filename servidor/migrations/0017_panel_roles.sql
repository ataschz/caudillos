CREATE TABLE panel_roles (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin','moderator')),
  assigned_by TEXT NOT NULL,
  assigned_at INTEGER NOT NULL
);
CREATE TABLE panel_audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  actor_id TEXT NOT NULL,
  actor TEXT NOT NULL,
  role TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL,
  world TEXT NOT NULL,
  detail TEXT NOT NULL,
  reason TEXT NOT NULL,
  result TEXT NOT NULL,
  operation TEXT NOT NULL
);
CREATE INDEX panel_audit_time ON panel_audit(at);
CREATE INDEX panel_audit_actor ON panel_audit(actor_id,id);
