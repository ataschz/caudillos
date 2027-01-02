import { type Actor, Audit, history, PanelError } from "./auditoria";
import { cases, decide } from "./casos";
import { chat, clean, isAdmin } from "./charla";
import { type Bindings, expel, tellSuspended } from "./cuentas";
import { looked } from "./lazos";
import { NoSuchMedal, setMedal } from "./medallas";
import {
  chatMetrics,
  metrics,
  player,
  players,
  present,
  setApart,
} from "./metricas";
import { Refusal, world } from "./mundo";
import { isCarrier, notes } from "./recados";
import { permissions, type Role, roleOf } from "./roles";
import { punish } from "./sanciones";
import { realmOf, signs } from "./temporadas";

interface Input {
  act?: string;
  action?: string;
  actor?: string;
  before?: number;
  date?: string;
  days?: number;
  fresh?: boolean;
  medalKind?: unknown;
  merit?: unknown;
  message?: number;
  nota?: unknown;
  reason?: string;
  seenNotes?: unknown;
  who?: string;
  world?: string;
}

const common = [
  "session",
  "enlinea",
  "denuncias",
  "resolver",
  "recados",
  "jugadores",
  "jugador",
  "charla",
  "actividad",
];
const manage = [
  ...common,
  "sospechas",
  "fallar",
  "pacto",
  "sancionar",
  "metricas",
  "apartar",
  "medalla",
  "equipo",
  "rol",
];
const grants: Record<Actor["role"], Set<string>> = {
  player: new Set(),
  cartero: new Set(["recados"]),
  moderator: new Set(common),
  admin: new Set(manage),
  owner: new Set([...manage, "respaldo", "anuncio"]),
};
const scoped = new Set([
  "metricas",
  "enlinea",
  "jugador",
  "jugadores",
  "respaldo",
]);
const username = /^[a-zA-Z0-9_]{3,20}$/;
const conflict = () =>
  new PanelError("Los datos cambiaron. Actualizá el panel.", 409);
const invalid = () => new PanelError("Acción inválida.", 400);
function reason(input: Input) {
  const value = clean(input.reason, 240).trim();
  if (!value) {
    throw new PanelError("Falta el motivo.", 400);
  }
  return value;
}

async function member(env: Bindings, who: string) {
  const account = await env.DOMINIOS_DB.prepare(
    'SELECT id,name FROM "user" WHERE username=?'
  )
    .bind(who.toLowerCase())
    .first<{ id: string; name: string }>();
  if (!account) {
    return null;
  }
  return { ...account, role: await roleOf(env, account.id) };
}

async function roster(env: Bindings) {
  const { results } = await env.DOMINIOS_DB.prepare(
    `SELECT u.name, CASE WHEN u.id=?1 THEN 'owner' ELSE r.role END AS role
     FROM "user" u LEFT JOIN panel_roles r ON r.user_id=u.id
     WHERE u.id=?1 OR r.role IS NOT NULL ORDER BY u.id=?1 DESC, r.role, u.name`
  )
    .bind(env.DOMINIOS_OWNER_ID ?? "")
    .all<{ name: string; role: Role }>();
  return { members: results };
}

async function updateRole(
  env: Bindings,
  actor: Actor,
  input: Input,
  audit: Audit
) {
  const db = env.DOMINIOS_DB;
  const target = await member(env, audit.target);
  if (!target) {
    throw new PanelError("No se encontró la cuenta.", 400);
  }
  const next = input.act;
  if (next !== "admin" && next !== "moderator" && next !== "quitar") {
    throw invalid();
  }
  const previous = target.role;
  const admin = previous === "admin" || next === "admin";
  audit.action = admin ? "admin" : "moderator";
  audit.detail = `${previous ?? "jugador"} → ${next === "quitar" ? "jugador" : next}`;
  if (
    !env.DOMINIOS_OWNER_ID ||
    previous === "owner" ||
    target.id === actor.id ||
    (admin && actor.role !== "owner")
  ) {
    throw new PanelError();
  }
  if (previous === next || (!previous && next === "quitar")) {
    throw conflict();
  }
  audit.reason = reason(input);
  // Check both roles inside the write. A simultaneous promotion must never be
  // replaced by an admin who could only edit the former moderator.
  const allowed =
    "(?2=?3 OR EXISTS(SELECT 1 FROM panel_roles WHERE user_id=?2 AND role='admin'))";
  const args = [target.id, actor.id, env.DOMINIOS_OWNER_ID];
  const statement =
    next === "quitar"
      ? db
          .prepare(
            `DELETE FROM panel_roles WHERE user_id=?1 AND ${allowed} AND role=?4`
          )
          .bind(...args, previous)
      : db
          .prepare(`INSERT INTO panel_roles(user_id,role,assigned_by,assigned_at)
      SELECT ?1,?4,?2,?5 WHERE ${allowed}
      AND COALESCE((SELECT role FROM panel_roles WHERE user_id=?1),'')=?6
      ON CONFLICT(user_id) DO UPDATE SET role=excluded.role,assigned_by=excluded.assigned_by,assigned_at=excluded.assigned_at`)
          .bind(...args, next, Date.now(), previous ?? "");
  const answer = await audit.write(statement);
  if (!answer.meta.changes) {
    throw conflict();
  }
  await announceChange(env, target.id);
  return roster(env);
}

async function announceChange(env: Bindings, id: string) {
  const admin = await isAdmin(env.DOMINIOS_DB, id, env.DOMINIOS_OWNER_ID);
  await chat(env, "rol", { id, admin }).catch(() => undefined);
  return { admin };
}

function protectedAccount(actor: Actor, target: Role | null) {
  return Boolean(
    target &&
      actor.role !== "owner" &&
      (actor.role === "moderator" || target !== "moderator")
  );
}

interface Report {
  user: string | null;
}
async function complaints(env: Bindings, actor: Actor, reports: Report[]) {
  if (!reports.length || actor.role === "owner") {
    return { reports };
  }
  const { members } = await roster(env);
  const protectedNames = new Set(
    members.filter((m) => protectedAccount(actor, m.role)).map((m) => m.name)
  );
  return {
    reports: reports.map((r) =>
      r.user && protectedNames.has(r.user) ? { ...r, protected: true } : r
    ),
  };
}

async function settle(env: Bindings, actor: Actor, input: Input, audit: Audit) {
  const { message, act, days = 0 } = input;
  if (
    !(
      Number.isSafeInteger(message) &&
      message &&
      (act === "nada" || act === "borrar" || act === "callar")
    )
  ) {
    throw invalid();
  }
  audit.target = String(message);
  if (act === "callar") {
    if (
      days !== 1 &&
      days !== 7 &&
      !(days === 36_500 && actor.role !== "moderator")
    ) {
      throw new PanelError();
    }
  } else if (days !== 0) {
    throw invalid();
  }
  audit.detail = act + (days ? ` · ${days} días` : "");
  if (act !== "nada") {
    audit.reason = reason(input);
  }
  const report = await chat<{ author: string } | null>(env, "denunciado", {
    message,
  });
  if (!report) {
    throw conflict();
  }
  const { author } = report;
  audit.target = `${author} · #${message}`;
  const role = await roleOf(env, author);
  if (act !== "nada" && protectedAccount(actor, role)) {
    throw new PanelError();
  }
  await audit.log("inicio");
  const answer = await chat<{ settled: boolean; reports: Report[] }>(
    env,
    "resolver",
    { act, days, message, author }
  );
  if (!answer.settled) {
    throw conflict();
  }
  await audit.log("ok");
  return complaints(env, actor, answer.reports);
}

function directory(players: { name: string; faction: number }[]) {
  return players
    .map(({ name, faction }) => ({ name, faction }))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
}

async function worldData(
  env: Bindings,
  actor: Actor,
  input: Input,
  audit: Audit
) {
  const { role } = actor;
  const { action } = audit;
  const fresh = input.fresh === true;
  const realm = await realmOf(env, input.world);
  if (!realm) {
    throw new PanelError("Ese mundo todavía no abrió.", 409);
  }
  audit.world = realm.id;
  switch (action) {
    case "metricas":
      return metrics(env, fresh, realm);
    case "respaldo":
      return world<object>(env, action, {}, realm);
    case "enlinea": {
      const online = await present(env, fresh, realm);
      return role === "moderator"
        ? {
            people: directory(online.people),
          }
        : online;
    }
    case "jugadores": {
      const list = await players(env, fresh, realm);
      return role === "moderator"
        ? {
            players: directory(list.players),
          }
        : list;
    }
    case "jugador": {
      const result = await player(env, audit.target, realm);
      if (!result.player || role !== "moderator") {
        return result;
      }
      const { name, chief } = result.player;
      return {
        player: {
          name,
          chief: chief && { name: chief.name, faction: chief.faction },
        },
      };
    }
    default:
      throw new PanelError();
  }
}

async function editAccount(
  env: Bindings,
  actor: Actor,
  input: Input,
  audit: Audit
) {
  const db = env.DOMINIOS_DB;
  const { role } = actor;
  const { action } = audit;
  const { act } = input;
  if (
    action === "apartar"
      ? act !== "apartar" && act !== "contar"
      : act !== "dar" && act !== "quitar"
  ) {
    throw invalid();
  }
  audit.detail = act ?? "";
  const target = await member(env, audit.target);
  if (
    role !== "owner" &&
    (target?.role === "owner" || target?.role === "admin")
  ) {
    throw new PanelError();
  }
  if (action === "medalla") {
    return setMedal(
      db,
      audit.target,
      act === "dar",
      input.merit,
      audit,
      input.medalKind
    );
  }
  if (action === "apartar") {
    return setApart(db, audit.target, act === "apartar", audit);
  }
  if (!target) {
    return { admin: false };
  }
  if (target.role === "owner" || target.role === "admin") {
    throw invalid();
  }
  audit.reason = reason(input);
  await audit.write(
    db
      .prepare(
        act === "dar"
          ? "INSERT OR IGNORE INTO admin(user_id) VALUES (?)"
          : "DELETE FROM admin WHERE user_id=?"
      )
      .bind(target.id)
  );
  return announceChange(env, target.id);
}

async function run(env: Bindings, actor: Actor, input: Input, audit: Audit) {
  const { role } = actor;
  const { action } = audit;
  const db = env.DOMINIOS_DB;
  const fresh = input.fresh === true;
  if (typeof input.who === "string" && username.test(input.who)) {
    audit.target = input.who;
  }
  if (!grants[role].has(action) || role === "player") {
    throw new PanelError();
  }
  if (action === "recados") {
    if (input.seenNotes !== undefined) {
      audit.action = "vistos";
      if (role === "moderator") {
        throw new PanelError();
      }
    }
    return notes(db, input.seenNotes, audit);
  }
  if (role === "cartero") {
    throw new PanelError();
  }
  if (scoped.has(action)) {
    return worldData(env, actor, input, audit);
  }
  switch (action) {
    case "session":
      return { role, permissions: permissions(role), worlds: await signs(env) };
    case "sospechas":
      return cases(env);
    case "fallar":
      return decide(
        env,
        actor.name,
        audit.target,
        input.act,
        input.nota,
        audit
      );
    case "pacto":
      await looked(env, actor.name, input.message, input.nota, audit);
      return cases(env);
    case "sancionar": {
      const out = await punish(env, input, audit, actor.name);
      if (out) {
        await expel(env, out);
      }
      await tellSuspended(env);
      return cases(env);
    }
    case "equipo":
      return roster(env);
    case "rol":
      return updateRole(env, actor, input, audit);
    case "actividad":
      return history(db, actor, input);
    case "charla":
      return chatMetrics(env, fresh);
    case "denuncias": {
      const { reports } = await chat<{ reports: Report[] }>(env, action, {});
      return complaints(env, actor, reports);
    }
    case "resolver":
      return settle(env, actor, input, audit);
    case "apartar":
    case "medalla":
    case "anuncio":
      return editAccount(env, actor, input, audit);
    default:
      throw new PanelError();
  }
}

const polls = new Set(["enlinea", "metricas", "jugadores", "charla"]);
export async function panel(
  env: Bindings,
  action: string,
  input: Input,
  user: { id: string; name: string },
  legacy = false
) {
  const db = env.DOMINIOS_DB;
  const role = await roleOf(env, user.id);
  const carrier =
    legacy &&
    role !== "moderator" &&
    action === "recados" &&
    (await isCarrier(db, user.id));
  const actor: Actor = {
    ...user,
    role: carrier ? "cartero" : (role ?? "player"),
  };
  const audit = new Audit(db, actor, action);
  try {
    if (legacy && !carrier) {
      throw new PanelError();
    }
    const data = await run(env, actor, input, audit);
    if (!(audit.recorded || polls.has(action))) {
      await audit.log("ok");
    }
    return { ...data, user: user.name, role: actor.role };
  } catch (error) {
    const rejected = error instanceof NoSuchMedal || error instanceof Refusal;
    if (!audit.recorded || action === "resolver") {
      await audit.log(
        rejected || error instanceof PanelError ? "rechazado" : "error"
      );
    }
    if (rejected) {
      throw new PanelError(error.message, 400);
    }
    throw error;
  }
}
