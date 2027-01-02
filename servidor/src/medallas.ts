import type { D1Database } from "@cloudflare/workers-types";
import { FIRST_MEDAL, isMedal } from "../../reglas/medallas.js";
import type { Audit } from "./auditoria";
import { clean } from "./charla";

// The medals of those who give a hand with the game. There are a few kinds, in
// reglas/medallas.js, and one for each account at most. It belongs to the account,
// so it lasts from one season to the next, and it is honour alone: no rule asks
// for it. Only the panel gives it.

const LONGEST = 80;

/** Somebody asked for a medal that does not exist. */
export class NoSuchMedal extends Error {}

/** Everybody who has one. They are few, and the page looks for the names it
 * shows in this list. */
export const medals = async (db: D1Database) =>
  (
    await db
      .prepare(
        'SELECT u.name AS user, m.text, m.kind FROM medal m JOIN "user" u ON u.id=m.user_id ORDER BY m.at'
      )
      .all<{ kind: string; text: string; user: string }>()
  ).results;

/** Gives it, or changes its kind and what it says, or takes it away. Without a
 * kind it stays as it was. Answers what it is now, or null without one. */
export async function setMedal(
  db: D1Database,
  who: unknown,
  on: boolean,
  said: unknown,
  audit: Audit,
  kind?: unknown
) {
  const name = typeof who === "string" ? who.toLowerCase() : "";
  if (!on) {
    await audit.write(
      db
        .prepare(
          'DELETE FROM medal WHERE user_id=(SELECT id FROM "user" WHERE username=?)'
        )
        .bind(name)
    );
    return { medal: null, medalKind: null };
  }
  if (!(kind === undefined || isMedal(kind))) {
    throw new NoSuchMedal("Esa medalla no existe.");
  }
  const result = await audit.write<{ kind: string; text: string }>(
    db
      .prepare(
        'INSERT INTO medal (user_id,text,at,kind) SELECT id,?2,?3,COALESCE(?4,?5) FROM "user" WHERE username=?1 ON CONFLICT(user_id) DO UPDATE SET text=excluded.text, kind=COALESCE(?4,medal.kind) RETURNING text, kind'
      )
      .bind(name, clean(said, LONGEST), Date.now(), kind ?? null, FIRST_MEDAL)
  );
  const row = result.results[0];
  return { medal: row?.text ?? null, medalKind: row?.kind ?? null };
}
