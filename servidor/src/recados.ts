import type { D1Database } from "@cloudflare/workers-types";
import type { Audit } from "./auditoria";
import { clean } from "./charla";
import { familyOf, VERSION } from "./metricas";
import { Refusal } from "./mundo";

// What a player writes to the team from the chat: an idea or an error. It is
// kept apart from what is said in the rooms, and only the team reads it. It
// carries what the page says before sending it, and nothing else. The account
// is there to limit how many there are and to take them away with it.

const DAY = 86_400_000;
const KEEP = 90 * DAY;
const LONGEST = 500;
/** So many of one account in a day. */
const MOST = 5;
const SHOWN = 200;
const KINDS: ReadonlySet<unknown> = new Set(["idea", "error"]);
const READS = /[\p{L}\p{N}]/u;

export interface Note {
  kind?: unknown;
  text?: unknown;
  version?: unknown;
}

export async function leaveNote(
  db: D1Database,
  user: string,
  { kind, text: said, version }: Note,
  agent: string | null
) {
  const text = clean(said, LONGEST);
  if (!KINDS.has(kind)) {
    throw new Refusal("Elegí si es una idea o un error.");
  }
  if (!READS.test(text)) {
    throw new Refusal("Escribí qué le querés contar al equipo.");
  }
  const row = await db
    .prepare(
      "SELECT json_extract(caudillo,'$.first')||' '||json_extract(caudillo,'$.last') AS name FROM player WHERE user_id=?"
    )
    .bind(user)
    .first<{ name: string | null }>();
  if (!row?.name) {
    throw new Refusal("Creá tu caudillo para escribirle al equipo.");
  }
  const now = Date.now();
  const broken = kind === "error";
  const known =
    broken && typeof version === "string" && VERSION.test(version)
      ? version
      : "";
  // Counted and written at once, so that two at the same time are still two.
  const { meta } = await db
    .prepare(
      `INSERT INTO recado (user_id,kind,text,caudillo,version,device,at) SELECT ?1,?2,?3,?4,?5,?6,?7
       WHERE (SELECT COUNT(*) FROM recado WHERE user_id=?1 AND at>?8)<${MOST}
         AND NOT EXISTS(SELECT 1 FROM recado WHERE user_id=?1 AND at>?8 AND kind=?2 AND text=?3)`
    )
    .bind(
      user,
      kind,
      text,
      row.name,
      known,
      broken ? familyOf(agent) : "",
      now,
      now - DAY
    )
    .run();
  if (meta.changes) {
    return;
  }
  // The same words again are somebody who did not see that they had arrived.
  const same = await db
    .prepare(
      "SELECT 1 AS yes FROM recado WHERE user_id=? AND at>? AND kind=? AND text=?"
    )
    .bind(user, now - DAY, kind, text)
    .first();
  if (!same) {
    throw new Refusal(
      `Ya mandaste ${MOST} mensajes en un día. Podés mandar otro mañana.`
    );
  }
}

/** Whether they carry the notes to the team, and read nothing else of it. */
export const isCarrier = async (db: D1Database, user: string) =>
  Boolean(
    await db
      .prepare("SELECT 1 AS yes FROM cartero WHERE user_id=?")
      .bind(user)
      .first()
  );

/** The new ones first. Marks those asked for as read before that. */
export async function notes(db: D1Database, read: unknown, audit: Audit) {
  const ids = Array.isArray(read)
    ? read.filter(Number.isSafeInteger).slice(0, SHOWN)
    : [];
  if (ids.length) {
    audit.target = ids.join(",");
    await audit.write(
      db
        .prepare(
          "UPDATE recado SET seen=1 WHERE id IN (SELECT value FROM json_each(?))"
        )
        .bind(JSON.stringify(ids))
    );
  }
  const { results } = await db
    .prepare(
      `SELECT id, kind, text, caudillo, version, device, at, seen FROM recado ORDER BY seen, id DESC LIMIT ${SHOWN}`
    )
    .all();
  return { notes: results };
}

/** They do not stay forever. Runs every night. */
export const forgetNotes = (db: D1Database) =>
  db
    .prepare("DELETE FROM recado WHERE at<?")
    .bind(Date.now() - KEEP)
    .run();
