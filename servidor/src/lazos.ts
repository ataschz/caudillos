import type { Audit } from "./auditoria";
import { clean } from "./charla";
import type { Signed } from "./conjuntos";
import type { Bindings } from "./cuentas";
import { Refusal, world } from "./mundo";
import { opened, signs } from "./temporadas";
import { watching } from "./vigia";

// A pact or a tribute between two accounts that share a device or a network may
// be somebody signing with themselves. Every night each new one becomes an alert
// for the team, and for nobody else: the players are told nothing, it adds no
// points to any case and nobody is suspended for it.

/** More accounts than these on one network are a provider or a school. */
export const CROWD = 12;
const LONGEST = 300;
const SHOWN = 100;

/** What these accounts signed or pay to each other, in each world that is being
 * played. */
export async function agreed(env: Bindings, ids: string[]) {
  if (!ids.length) {
    return [];
  }
  const all = await Promise.all(
    (await opened(env)).map(async (realm) => {
      const { pacts } = await world<{ pacts: Signed[] }>(
        env,
        "pactos",
        { ids },
        realm
      );
      return pacts.map((one) => ({ ...one, realm: realm.id }));
    })
  );
  return all.flat();
}

interface Link {
  id: string;
  kind: string;
  mark: string;
}
/** The pairs that share something, and whether it is a device. */
function pairs(links: Link[]) {
  const groups = new Map<string, Link[]>();
  for (const link of links) {
    const key = `${link.kind}:${link.mark}`;
    groups.set(key, [...(groups.get(key) ?? []), link]);
  }
  const found = new Map<string, boolean>();
  for (const group of groups.values()) {
    for (const { id: a, kind } of group) {
      for (const { id: b } of group) {
        const key = `${a} ${b}`;
        found.set(key, found.get(key) || kind === "equipo");
      }
    }
  }
  return found;
}

/** Writes down what is new, and brings what was known up to date. One that
 * somebody already looked at stays as it was. */
export async function notice(env: Bindings, now = Date.now()) {
  if (!watching(env)) {
    return;
  }
  const db = env.DOMINIOS_DB;
  const { results } = await db
    .prepare(
      `SELECT l.kind, l.mark, l.user_id AS id FROM vigia_lazo l
       JOIN (SELECT kind, mark FROM vigia_lazo GROUP BY kind, mark HAVING COUNT(*) BETWEEN 2 AND ${CROWD}) g
         ON g.kind=l.kind AND g.mark=l.mark
       WHERE NOT EXISTS(SELECT 1 FROM vigia_exenta WHERE user_id=l.user_id AND (until IS NULL OR until>?))`
    )
    .bind(now)
    .all<Link>();
  const near = pairs(results);
  const pacts = (
    await agreed(env, [...new Set(results.map(({ id }) => id))])
  ).filter(({ a, b, siege }) => !siege && near.has(`${a} ${b}`));
  if (!pacts.length) {
    return;
  }
  await db.batch(
    pacts.map(({ a, b, pact, realm, since, tribute }) =>
      db
        .prepare(
          `INSERT INTO vigia_pacto (realm,a,b,since,pact,device,payer,share,took,at,last)
           SELECT ?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?10
           WHERE EXISTS(SELECT 1 FROM "user" WHERE id=?2) AND EXISTS(SELECT 1 FROM "user" WHERE id=?3)
           ON CONFLICT(realm,a,b,since) DO UPDATE SET pact=?5,device=?6,payer=?7,share=?8,took=?9,last=?10`
        )
        .bind(
          realm,
          a,
          b,
          // A tribute that came after the pact is news too.
          Math.max(since, tribute?.since ?? 0),
          Number(pact),
          Number(near.get(`${a} ${b}`)),
          tribute?.payer ?? null,
          tribute?.share ?? null,
          tribute?.took ?? null,
          now
        )
    )
  );
}

interface Alert {
  a: string;
  b: string;
  device: number;
  pact: number;
  payer: string | null;
  realm: string;
  share: number | null;
  took: number | null;
}
/** All of them, those that nobody looked at first. The accounts stay here. */
export async function alerts(env: Bindings) {
  const names = new Map((await signs(env)).map(({ id, name }) => [id, name]));
  const { results } = await env.DOMINIOS_DB.prepare(
    `SELECT p.id, p.realm, p.since, p.at, p.last, p.pact, p.device, p.share, p.took, p.note, p.staff, p.decided,
         a.name AS a, b.name AS b, c.name AS payer
       FROM vigia_pacto p JOIN "user" a ON a.id=p.a JOIN "user" b ON b.id=p.b LEFT JOIN "user" c ON c.id=p.payer
       ORDER BY p.decided IS NOT NULL, p.at DESC, p.id DESC LIMIT ${SHOWN}`
  ).all<Alert>();
  return results.map(
    ({ a, b, device, pact, payer, realm, share, took, ...alert }) => ({
      ...alert,
      between: [a, b],
      device: device === 1,
      pact: pact === 1,
      tribute: payer ? { payer, share, took } : undefined,
      world: names.get(realm),
    })
  );
}

/** Somebody of the team looked at one. Nothing changes for the players. */
export async function looked(
  env: Bindings,
  staff: string,
  given: unknown,
  said: unknown,
  audit: Audit
) {
  const db = env.DOMINIOS_DB;
  const id = typeof given === "number" ? given : 0;
  const note = clean(said, LONGEST);
  audit.target =
    (await db
      .prepare(
        `SELECT a.name||' y '||b.name AS names FROM vigia_pacto p
         JOIN "user" a ON a.id=p.a JOIN "user" b ON b.id=p.b WHERE p.id=?`
      )
      .bind(id)
      .first<string>("names")) ?? "";
  audit.reason = note;
  const { meta } = await audit.write(
    db
      .prepare(
        "UPDATE vigia_pacto SET note=NULLIF(?1,''), staff=?2, decided=?3 WHERE id=?4 AND decided IS NULL"
      )
      .bind(note, staff, Date.now(), id)
  );
  if (!meta.changes) {
    throw new Refusal("Eso ya lo miró alguien.");
  }
}
