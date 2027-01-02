import type { D1Database } from "@cloudflare/workers-types";
import type { Audit } from "./auditoria";
import { clean } from "./charla";
import { type Shared, type Signed, together } from "./conjuntos";
import type { Bindings } from "./cuentas";
import { Refusal, world } from "./mundo";
import { forgive, sanctions } from "./sanciones";
import { opened } from "./temporadas";
import { startOver, watching } from "./vigia";

// What the watch of programs found, for a person of the team to look at. To
// say that it is a program changes nothing for the player: suspending them is
// another step. To say that it is a person also takes back their warnings.

const LONGEST = 300;
const SHOWN = 100;
const WEEK = 7 * 86_400_000;
/** More accounts than these on one network are a provider or a school. */
const CROWD = 12;
/** What a case is called once somebody looked at it. */
const VERDICTS: Record<string, string> = {
  persona: "descartado",
  programa: "confirmado",
};

interface Row {
  id: string;
  user_id: string;
}
/** Takes the account out: the page only knows people by their name. */
const grouped = <T extends { user_id: string }>(rows: T[], id: string) =>
  rows
    .filter((row) => row.user_id === id)
    .map(({ user_id: _, ...rest }) => rest);

/** The pacts that these accounts have with each other, in every world that is
 * being played. */
async function signed(env: Bindings, rows: Shared[]) {
  const ids = [...new Set(rows.map((row) => row.id))];
  if (!ids.length) {
    return [];
  }
  const all = await Promise.all(
    (await opened(env)).map((realm) =>
      world<{ pacts: Signed[] }>(env, "pactos", { ids }, realm)
    )
  );
  return all.flatMap(({ pacts }) => pacts);
}
/** Towns that the same two people took from each other, in every world. */
async function traded(env: Bindings) {
  const all = await Promise.all(
    (await opened(env)).map((realm) =>
      world<{ swaps: object[] }>(env, "traspasos", {}, realm)
    )
  );
  return all.flatMap(({ swaps }) => swaps);
}
/** The cases, those waiting first, each with all there is to judge it. */
export async function cases(env: Bindings) {
  const db = env.DOMINIOS_DB;
  const given = sanctions(db);
  const shown = `SELECT user_id FROM vigia_caso ORDER BY state='cola' DESC, state='observacion' DESC, score DESC, last DESC LIMIT ${SHOWN}`;
  const [people, proofs, ties, verdicts, shared] = await db.batch([
    db
      .prepare(
        `SELECT c.user_id AS id, u.name, c.score, c.state, c.opened, c.last,
           json_extract(p.caudillo,'$.first')||' '||json_extract(p.caudillo,'$.last') AS caudillo,
           (SELECT COALESCE(SUM(orders),0) FROM visit WHERE user_id=c.user_id AND day>=date(?1/1000,'unixepoch')) AS orders,
           (SELECT COUNT(DISTINCT day) FROM visit WHERE user_id=c.user_id AND day>=date(?1/1000,'unixepoch')) AS days
         FROM vigia_caso c JOIN "user" u ON u.id=c.user_id LEFT JOIN player p ON p.user_id=c.user_id
         WHERE c.user_id IN (${shown})
         ORDER BY c.state='cola' DESC, c.state='observacion' DESC, c.score DESC, c.last DESC`
      )
      .bind(Date.now() - WEEK),
    db.prepare(
      `SELECT user_id, signal, family, n, points, first, last, sample FROM vigia_prueba WHERE user_id IN (${shown}) ORDER BY points DESC`
    ),
    db.prepare(
      `SELECT a.user_id, a.kind, u.name FROM vigia_lazo a
       JOIN vigia_lazo b ON b.kind=a.kind AND b.mark=a.mark AND b.user_id<>a.user_id
       JOIN "user" u ON u.id=b.user_id
       WHERE a.user_id IN (${shown}) GROUP BY a.user_id, a.kind, b.user_id ORDER BY u.name`
    ),
    db.prepare(
      `SELECT user_id, verdict, note, staff, at FROM vigia_fallo WHERE user_id IN (${shown}) ORDER BY id DESC`
    ),
    db
      .prepare(
        `SELECT l.kind, l.mark, l.user_id AS id, u.name, CAST(unixepoch(u.createdAt)*1000 AS INTEGER) AS joined,
           json_extract(p.caudillo,'$.first')||' '||json_extract(p.caudillo,'$.last') AS caudillo,
           json_extract(p.caudillo,'$.faction') AS faction,
           (SELECT COALESCE(SUM(minutes),0) FROM visit WHERE user_id=l.user_id AND day>=date(?1/1000,'unixepoch')) AS minutes,
           (SELECT COALESCE(SUM(orders),0) FROM visit WHERE user_id=l.user_id AND day>=date(?1/1000,'unixepoch')) AS orders
         FROM (SELECT kind, mark, COUNT(*) AS n, MAX(last) AS last FROM vigia_lazo GROUP BY kind, mark
               HAVING n BETWEEN 2 AND ${CROWD} ORDER BY kind, last DESC LIMIT ${SHOWN}) g
         JOIN vigia_lazo l ON l.kind=g.kind AND l.mark=g.mark
         JOIN "user" u ON u.id=l.user_id LEFT JOIN player p ON p.user_id=l.user_id
         ORDER BY g.kind, g.last DESC, g.mark, u.createdAt`
      )
      .bind(Date.now() - WEEK),
  ]);
  const sharing = shared.results as unknown as Shared[];
  const of = <T>(answer: { results: unknown[] }) =>
    answer.results as (Row & T)[];
  return {
    cases: of<object>(people).map(({ id, ...one }) => ({
      ...one,
      proofs: grouped(of<{ sample: string }>(proofs), id).map((proof) => ({
        ...proof,
        sample: JSON.parse(proof.sample) as [number, string][],
      })),
      ties: grouped(of<object>(ties), id),
      verdicts: grouped(of<object>(verdicts), id),
    })),
    on: watching(env),
    ...(await given),
    together: together(sharing, await signed(env, sharing)),
    traded: await traded(env),
  };
}

/** Somebody of the team says what a case was. */
export async function decide(
  env: Bindings,
  staff: string,
  who: unknown,
  act: unknown,
  said: unknown,
  audit: Audit
) {
  const db: D1Database = env.DOMINIOS_DB;
  const state = typeof act === "string" ? VERDICTS[act] : undefined;
  const note = clean(said, LONGEST);
  if (!state) {
    throw new Refusal("Elegí si es un programa o una persona.");
  }
  if (act === "programa" && !note) {
    throw new Refusal("Escribí por qué te parece un programa.");
  }
  const found = await db
    .prepare(
      'SELECT c.user_id AS id FROM vigia_caso c JOIN "user" u ON u.id=c.user_id WHERE u.username=?'
    )
    .bind(typeof who === "string" ? who.toLowerCase() : "")
    .first<{ id: string }>();
  if (!found) {
    throw new Refusal("Ese caso ya no está.");
  }
  const { id } = found;
  const now = Date.now();
  if (act === "persona") {
    // What looked bad was not: it starts again from nothing.
    await startOver(env, id);
  }
  audit.detail = String(act);
  await audit.write(
    db
      .prepare(
        "INSERT INTO vigia_fallo (user_id,verdict,note,score,rules,staff,at) SELECT user_id,?2,?3,score,rules,?4,?5 FROM vigia_caso WHERE user_id=?1"
      )
      .bind(id, act, note, staff, now),
    db.prepare("UPDATE vigia_caso SET state=? WHERE user_id=?").bind(state, id),
    ...(act === "persona"
      ? [
          db.prepare("DELETE FROM vigia_prueba WHERE user_id=?").bind(id),
          forgive(db, id, staff, now),
        ]
      : [])
  );
  return cases(env);
}
