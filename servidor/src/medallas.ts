import type { D1Database } from "@cloudflare/workers-types";
import type { Audit } from "./auditoria";
import { clean } from "./charla";

// The medal of those who give a hand with the game. It belongs to the account,
// so it lasts from one season to the next, and it is honour alone: no rule asks
// for it. Only the panel gives it.

const LONGEST = 80;

/** Everybody who has one. They are few, and the page looks for the names it
 * shows in this list. */
export const medals = async (db: D1Database) =>
  (
    await db
      .prepare(
        'SELECT u.name AS user, m.text FROM medal m JOIN "user" u ON u.id=m.user_id ORDER BY m.at'
      )
      .all<{ text: string; user: string }>()
  ).results;

/** Gives it, or writes again what it says, or takes it away. Answers what it
 * says now, or null without one. */
export async function setMedal(
  db: D1Database,
  who: unknown,
  on: boolean,
  said: unknown,
  audit: Audit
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
    return { medal: null };
  }
  const row = await audit.write<{ text: string }>(
    db
      .prepare(
        'INSERT INTO medal (user_id,text,at) SELECT id,?2,?3 FROM "user" WHERE username=?1 ON CONFLICT(user_id) DO UPDATE SET text=excluded.text RETURNING text'
      )
      .bind(name, clean(said, LONGEST), Date.now())
  );
  return { medal: row.results[0]?.text ?? null };
}
