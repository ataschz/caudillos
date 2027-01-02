import type { D1Database } from "@cloudflare/workers-types";
import type { Audit } from "./auditoria";
import { clean } from "./charla";
import type { Bindings } from "./cuentas";
import { Refusal } from "./mundo";
import { roleOf } from "./roles";

// The warnings an account gets when a program seems to play for it, and the
// suspensions. Warnings come alone. To suspend, or to lift it, is always for a
// person of the team, and what each one did stays written.

const DAY = 86_400_000;
const YEAR = 365 * DAY;
/** With so many warnings that count, the team may suspend the account. */
const LIMIT = 5;
/** How long a warning counts, and how long it may be answered once read. */
const VALID = 90 * DAY;
const ANSWER = 7 * DAY;
/** How long each suspension of the same year is meant to be. */
const STEPS = [3, 7, 14, 30];
const LENGTHS = new Set([1, ...STEPS]);
const SAID = 1000;
const REASON = 300;
const LISTED = 200;

/** What counts, and what waits for the team and does not count meanwhile. */
const COUNTS = "state IN ('abierta','mantenida')";
const PENDING = "state='disputa'";
const ACTIVE = "lifted IS NULL AND until>";
const stepAfter = (past: number) => STEPS[Math.min(past, STEPS.length - 1)];

const textOf = (said: unknown, longest: number, missing: string) => {
  const text = clean(said, longest);
  if (!text) {
    throw new Refusal(missing);
  }
  return text;
};

/** What every request needs to know: until when the account is out, and
 * whether there is a warning that nobody read. */
export async function standing(db: D1Database, id: string, now = Date.now()) {
  const row = await db
    .prepare(
      `SELECT (SELECT MAX(until) FROM sancion WHERE user_id=?1 AND ${ACTIVE}?2) AS until,
        EXISTS(SELECT 1 FROM vigia_alerta WHERE user_id=?1 AND seen IS NULL AND ${COUNTS} AND at>?3) AS news`
    )
    .bind(id, now, now - VALID)
    .first<{ news: number; until: number | null }>();
  return { news: Boolean(row?.news), until: row?.until ?? null };
}

/** Every account that is out now, with until when. */
export async function outcasts(db: D1Database, now = Date.now()) {
  const { results } = await db
    .prepare(
      `SELECT user_id AS id, MAX(until) AS until FROM sancion WHERE ${ACTIVE}? GROUP BY user_id`
    )
    .bind(now)
    .all<{ id: string; until: number }>();
  return results;
}

interface Alert {
  at: number;
  id: number;
  note: string | null;
  said: string | null;
  seen: number | null;
  state: string;
}
interface Ban {
  answer: string | null;
  appeal: string | null;
  reason: string;
  until: number;
}

/** What the player reads of their own account. Nothing if there is nothing. */
export async function fairness(db: D1Database, id: string, now = Date.now()) {
  const [alerts, bans, past] = await db.batch([
    db
      .prepare(
        "SELECT id, at, state, seen, said, note FROM vigia_alerta WHERE user_id=? AND at>? AND state<>'cumplida' ORDER BY at DESC"
      )
      .bind(id, now - VALID),
    db
      .prepare(
        `SELECT until, reason, appeal, answer FROM sancion WHERE user_id=? AND ${ACTIVE}? ORDER BY until DESC LIMIT 1`
      )
      .bind(id, now),
    db
      .prepare(
        "SELECT COUNT(*) AS n FROM sancion WHERE user_id=? AND lifted IS NULL AND started>?"
      )
      .bind(id, now - YEAR),
  ]);
  const list = alerts.results as unknown as Alert[];
  const ban = (bans.results[0] as unknown as Ban) ?? null;
  if (!(list.length || ban)) {
    return;
  }
  return {
    alerts: list.map(({ seen, ...alert }) => ({
      ...alert,
      fresh: seen === null && alert.state === "abierta",
      // Until when it may be answered: the days run from when it was read.
      open:
        alert.state === "abierta" && (seen ?? now) + ANSWER > now
          ? (seen ?? now) + ANSWER
          : 0,
      valid: alert.at + VALID,
    })),
    ban,
    count: list.filter((a) => a.state === "abierta" || a.state === "mantenida")
      .length,
    days: stepAfter((past.results[0] as { n: number }).n),
    limit: LIMIT,
    pending: list.filter((a) => a.state === "disputa").length,
  };
}

/** What the player does about it: read, answer, dispute or appeal. */
export async function respond(
  db: D1Database,
  id: string,
  { act, message, nota }: { act?: string; message?: number; nota?: unknown },
  now = Date.now()
) {
  if (act === "vista") {
    await db
      .prepare(
        "UPDATE vigia_alerta SET seen=? WHERE user_id=? AND seen IS NULL"
      )
      .bind(now, id)
      .run();
    return;
  }
  if (act === "apelar") {
    const text = textOf(nota, SAID, "Contanos por qué hay que revisarla.");
    const { meta } = await db
      .prepare(
        `UPDATE sancion SET appeal=?1, appealed=?2 WHERE user_id=?3 AND appeal IS NULL AND ${ACTIVE}?2`
      )
      .bind(text, now, id)
      .run();
    if (!meta.changes) {
      throw new Refusal("Ya la apelaste, o la suspensión terminó.");
    }
    return;
  }
  if (act !== "responder" && act !== "desestimar") {
    throw new Refusal("No se entendió qué querías hacer.");
  }
  const text = textOf(nota, SAID, "Escribí qué pasó.");
  const { meta } = await db
    .prepare(
      "UPDATE vigia_alerta SET said=?1, answered=?2, seen=COALESCE(seen,?2), state=?3 WHERE id=?4 AND user_id=?5 AND state='abierta' AND COALESCE(seen,?2)>?2-?6"
    )
    .bind(
      text,
      now,
      act === "desestimar" ? "disputa" : "abierta",
      typeof message === "number" ? message : 0,
      id,
      ANSWER
    )
    .run();
  if (!meta.changes) {
    throw new Refusal("Esa alerta ya no se puede responder.");
  }
}

// What the watch does ---------------------------------------------------------

/** Warns somebody, if they may be warned now: once a day at most, never to the
 * team nor to whoever a person has just said that plays by hand. */
export async function warn(
  env: Bindings,
  id: string,
  found: { rules: string; score: number; signs: Record<string, number> },
  now: number
) {
  if (await roleOf(env, id)) {
    return false;
  }
  const row = await env.DOMINIOS_DB.prepare(
    `INSERT INTO vigia_alerta (user_id,at,score,rules,signs) SELECT ?1,?2,?3,?4,?5
       WHERE NOT EXISTS(SELECT 1 FROM vigia_exenta WHERE user_id=?1 AND (until IS NULL OR until>?2))
         AND NOT EXISTS(SELECT 1 FROM vigia_fallo WHERE user_id=?1 AND verdict='persona' AND at>?2-${14 * DAY})
         AND NOT EXISTS(SELECT 1 FROM vigia_alerta WHERE user_id=?1 AND at>?2-${DAY})
         AND NOT EXISTS(SELECT 1 FROM sancion WHERE user_id=?1 AND ${ACTIVE}?2)
         AND (SELECT COUNT(*) FROM vigia_alerta WHERE user_id=?1 AND at>?2-${VALID} AND (${COUNTS} OR ${PENDING}))<${LIMIT}
       RETURNING id`
  )
    .bind(id, now, found.score, found.rules, JSON.stringify(found.signs))
    .first();
  return row !== null;
}

/** Somebody said that it was a person: what they were warned of was wrong. */
export const forgive = (
  db: D1Database,
  id: string,
  staff: string,
  now: number
) =>
  db
    .prepare(
      `UPDATE vigia_alerta SET state='desestimada', staff=?, decided=? WHERE user_id=? AND (${COUNTS} OR ${PENDING})`
    )
    .bind(staff, now, id);

export async function forgetSanctions(db: D1Database, now = Date.now()) {
  await db.batch([
    db.prepare("DELETE FROM vigia_alerta WHERE at<?").bind(now - VALID),
    db
      .prepare("DELETE FROM sancion WHERE COALESCE(lifted,until)<?")
      .bind(now - YEAR),
  ]);
}

// What the team does ----------------------------------------------------------

/** Warnings and suspensions, those that wait for an answer first. */
export async function sanctions(db: D1Database, now = Date.now()) {
  const [alerts, bans] = await db.batch([
    db
      .prepare(
        `SELECT a.id, u.name, a.at, a.score, a.signs, a.state, a.seen, a.said, a.answered, a.note, a.staff, a.decided
         FROM vigia_alerta a JOIN "user" u ON u.id=a.user_id WHERE a.at>? ORDER BY a.${PENDING} DESC, a.id DESC LIMIT ${LISTED}`
      )
      .bind(now - VALID),
    db
      .prepare(
        `SELECT s.id, u.name, s.reason, s.days, s.started, s.until, s.staff, s.appeal, s.appealed, s.answer, s.answerer, s.lifted, s.lifter, s.why,
           (s.${ACTIVE}?1) AS active
         FROM sancion s JOIN "user" u ON u.id=s.user_id ORDER BY active DESC, s.id DESC LIMIT ${LISTED}`
      )
      .bind(now),
  ]);
  return {
    alerts: (alerts.results as { signs: string }[]).map((alert) => ({
      ...alert,
      signs: JSON.parse(alert.signs) as Record<string, number>,
    })),
    bans: bans.results,
    lengths: [...LENGTHS],
    limit: LIMIT,
  };
}

interface Act {
  act?: string;
  days?: number;
  message?: number;
  nota?: unknown;
}

async function suspend(
  env: Bindings,
  { days, nota }: Act,
  audit: Audit,
  staff: string,
  now: number
) {
  const db = env.DOMINIOS_DB;
  const reason = textOf(nota, REASON, "Escribí el motivo: lo lee el jugador.");
  if (!(typeof days === "number" && LENGTHS.has(days))) {
    throw new Refusal("Elegí por cuántos días.");
  }
  audit.detail = `suspender · ${days} días`;
  audit.reason = reason;
  const found = await db
    .prepare(
      'SELECT id, EXISTS(SELECT 1 FROM cartero WHERE user_id=id) AS team FROM "user" WHERE username=?'
    )
    .bind(audit.target.toLowerCase())
    .first<{ id: string; team: number }>();
  if (!found) {
    throw new Refusal("No hay ninguna cuenta con ese nombre.");
  }
  const { id } = found;
  if (found.team || (await roleOf(env, id))) {
    throw new Refusal("Esa cuenta es del equipo.");
  }
  // All or nothing, and never two at once.
  const made = await audit.write(
    db
      .prepare(
        `INSERT INTO sancion (user_id,reason,days,started,until,staff) SELECT ?1,?2,?3,?4,?5,?6
         WHERE NOT EXISTS(SELECT 1 FROM sancion WHERE user_id=?1 AND ${ACTIVE}?4)`
      )
      .bind(id, reason, days, now, now + days * DAY, staff),
    // They start again from none when they come back.
    db
      .prepare(
        `UPDATE vigia_alerta SET state='cumplida', decided=?2 WHERE user_id=?1 AND (${COUNTS} OR ${PENDING})`
      )
      .bind(id, now)
  );
  if (!made.meta.changes) {
    throw new Refusal("Esa cuenta ya está suspendida.");
  }
  return id;
}

/** What may be done to a warning or a suspension that exists: where it is, and
 * how it changes. Each one takes the reason, who, when and which. */
const CHANGES: Record<string, [table: string, query: string]> = {
  desestimar: [
    "vigia_alerta",
    `UPDATE vigia_alerta SET state='desestimada', note=NULLIF(?1,''), staff=?2, decided=?3 WHERE id=?4 AND (${COUNTS} OR ${PENDING})`,
  ],
  levantar: [
    "sancion",
    `UPDATE sancion SET why=?1, lifter=?2, lifted=?3 WHERE id=?4 AND ${ACTIVE}?3`,
  ],
  mantener: [
    "vigia_alerta",
    `UPDATE vigia_alerta SET state='mantenida', note=?1, staff=?2, decided=?3 WHERE id=?4 AND ${PENDING}`,
  ],
  rechazar: [
    "sancion",
    "UPDATE sancion SET answer=?1, answerer=?2, answered=?3 WHERE id=?4 AND appeal IS NOT NULL AND answer IS NULL AND lifted IS NULL",
  ],
};

/** Somebody of the team decides. Gives the account that was thrown out now. */
export async function punish(
  env: Bindings,
  input: Act,
  audit: Audit,
  staff: string,
  now = Date.now()
): Promise<string | null> {
  const { act = "", message, nota } = input;
  if (act === "suspender") {
    return suspend(env, input, audit, staff, now);
  }
  if (!Object.hasOwn(CHANGES, act)) {
    throw new Refusal("No se entendió qué querías hacer.");
  }
  const [table, query] = CHANGES[act];
  const db = env.DOMINIOS_DB;
  const id = typeof message === "number" ? message : 0;
  const why =
    act === "desestimar"
      ? clean(nota, REASON)
      : textOf(nota, REASON, "Escribí por qué.");
  audit.target =
    (await db
      .prepare(
        `SELECT u.name FROM ${table} t JOIN "user" u ON u.id=t.user_id WHERE t.id=?`
      )
      .bind(id)
      .first<string>("name")) ?? "";
  audit.detail = act;
  audit.reason = why;
  const { meta } = await audit.write(
    db.prepare(query).bind(why, staff, now, id)
  );
  if (!meta.changes) {
    throw new Refusal("Eso ya lo resolvió alguien.");
  }
  return null;
}
