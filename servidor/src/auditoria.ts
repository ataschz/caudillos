import type {
  D1Database,
  D1PreparedStatement,
} from "@cloudflare/workers-types";
import type { Role } from "./roles";

export interface Actor {
  id: string;
  name: string;
  role: Role | "cartero" | "player";
}

export class PanelError extends Error {
  status: number;
  constructor(message = "Ruta desconocida.", status = 404) {
    super(message);
    this.status = status;
  }
}

// Never store request bodies, credentials, chat text or the contents of a backup.
export class Audit {
  private readonly db: D1Database;
  private readonly actor: Actor;
  private readonly operation = crypto.randomUUID();
  action: string;
  target = "";
  world = "";
  detail = "";
  reason = "";
  recorded = false;

  constructor(db: D1Database, actor: Actor, action: string) {
    this.db = db;
    this.actor = actor;
    this.action = action;
  }

  private entry(result: string, mutation = false) {
    const { id, name, role } = this.actor;
    return this.db
      .prepare(
        `INSERT INTO panel_audit (at,actor_id,actor,role,action,target,world,detail,reason,result,operation)
       VALUES (?,?,?,?,?,?,?,?,?,CASE WHEN ?=1 AND changes()=0 THEN 'sin cambios' ELSE ? END,?)`
      )
      .bind(
        Date.now(),
        id,
        name,
        role,
        this.action,
        this.target,
        this.world,
        this.detail,
        this.reason,
        Number(mutation),
        result,
        this.operation
      );
  }

  async log(result: string) {
    await this.entry(result).run();
    this.recorded = true;
  }

  // D1 rolls the whole batch back if the audit cannot be written.
  async write<T = unknown>(
    statement: D1PreparedStatement,
    ...related: D1PreparedStatement[]
  ) {
    const [answer] = await this.db.batch<T>([
      statement,
      this.entry("ok", true),
      ...related,
    ]);
    this.recorded = true;
    return answer;
  }
}

export async function history(
  db: D1Database,
  actor: Actor,
  filter: {
    actor?: string;
    action?: string;
    date?: string;
    before?: number;
  }
) {
  const conditions: string[] = [];
  const values: (number | string)[] = [];
  if (actor.role === "moderator") {
    conditions.push("actor_id=? AND action='resolver'");
    values.push(actor.id);
  } else if (actor.role !== "owner") {
    conditions.push("action!='admin'");
  }
  if (typeof filter.actor === "string" && filter.actor.trim()) {
    conditions.push("actor=? COLLATE NOCASE");
    values.push(filter.actor.trim());
  }
  if (typeof filter.action === "string" && filter.action) {
    conditions.push("action=?");
    values.push(filter.action);
  }
  const start = Date.parse(`${filter.date}T03:00:00Z`);
  if (Number.isFinite(start)) {
    conditions.push("at>=? AND at<?");
    values.push(start, start + 86_400_000);
  }
  if (
    typeof filter.before === "number" &&
    Number.isSafeInteger(filter.before)
  ) {
    conditions.push("id<?");
    values.push(filter.before);
  }
  const where = conditions.length ? ` WHERE ${conditions.join(" AND ")}` : "";
  const { results } = await db
    .prepare(
      "SELECT id,at,actor,role,action,target,world,detail,reason,result,operation FROM panel_audit" +
        where +
        " ORDER BY id DESC LIMIT 50"
    )
    .bind(...values)
    .all();
  return { entries: results };
}

export const forgetAudit = (db: D1Database) =>
  db
    .prepare("DELETE FROM panel_audit WHERE at<?")
    .bind(Date.now() - 180 * 86_400_000)
    .run();
