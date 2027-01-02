import type { SqlStorageValue } from "@cloudflare/workers-types";

// Tolls are also a way to give things to somebody, and help has a limit. What a
// caudillo leaves in the outposts of another counts within what the other one
// may be given in a day, together with the help that came from the same person.
// Past that they go by for free, and the team reads who they were. Nobody is
// suspended for it. None of this counts what was given before the general
// revision began. See docs/pasos.md.
export const DUES = `
CREATE TABLE IF NOT EXISTS cobrado (payer TEXT NOT NULL, owner TEXT NOT NULL, at INTEGER NOT NULL, n INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS cobrado_payer ON cobrado (payer, owner, at);
CREATE TABLE IF NOT EXISTS cobrado_tope (payer TEXT NOT NULL, owner TEXT NOT NULL, at INTEGER NOT NULL, n INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS cobrado_tope_payer ON cobrado_tope (payer, owner, at);`;

const DAY = 24 * 3_600_000;
/** How long the team may read about it. */
const KEPT = 30 * DAY;

interface Host {
  haste: () => number;
  /** The most that somebody may be given in a day, whoever gives it. */
  most: (owner: string) => number;
  nameOf: (id: string) => string;
  rows: <R>(query: string, ...values: SqlStorageValue[]) => R[];
  /** When the revision began, or never. */
  since: (now: number) => number;
  write: (query: string, ...values: SqlStorageValue[]) => void;
}

/** As much of a load as fits in what is left, to the last sack: the ones that
 * the rounding leaves out go to whatever lost the most with it. */
export const trimmed = <T extends number[]>(load: T, left: number): T => {
  const all = load.reduce((a, b) => a + b, 0);
  if (all <= left) {
    return load;
  }
  const parts = load.map((v) => (v * left) / all);
  const cut = parts.map(Math.floor);
  const spare = Math.floor(left) - cut.reduce((a, b) => a + b, 0);
  const last = parts
    .map((v, i) => [v - cut[i], i])
    .sort(([a], [b]) => b - a)
    .slice(0, spare);
  for (const [, i] of last) {
    cut[i] += 1;
  }
  return cut as T;
};

export class Dues {
  private readonly host: Host;

  constructor(host: Host) {
    this.host = host;
  }

  private day(now: number) {
    return now - DAY / this.host.haste();
  }

  /** What somebody gave to another in the last day, in tolls and in help. The
   * help from before the revision does not count, whether or not it was written
   * down who sent it. */
  private given(payer: string, owner: string, now: number) {
    const [{ n }] = this.host.rows<{ n: number }>(
      `SELECT (SELECT COALESCE(SUM(n),0) FROM cobrado WHERE payer=?1 AND owner=?2 AND at>?3)
       + (SELECT COALESCE(SUM(n),0) FROM apoyo WHERE giver=?1 AND owner=?2 AND at>?3 AND at>=?4) AS n`,
      payer,
      owner,
      this.day(now),
      this.host.since(now)
    );
    return n;
  }

  left(payer: string, owner: string, now: number) {
    return Math.max(0, this.host.most(owner) - this.given(payer, owner, now));
  }

  /** Writes down a toll, and for the team if nothing else fits in the day. */
  take(payer: string, owner: string, n: number, now: number) {
    const { write } = this.host;
    write("DELETE FROM cobrado WHERE at<=?", this.day(now));
    write("DELETE FROM cobrado_tope WHERE at<=?", now - KEPT);
    write(
      "INSERT INTO cobrado (payer,owner,at,n) VALUES (?,?,?,?)",
      payer,
      owner,
      now,
      n
    );
    this.reckon(payer, owner, now);
  }

  /** Right after somebody gave something to another, be it a toll or help: the
   * team reads it if nothing else fits in the day. It stays there even if they
   * take the help back, because in the meantime they went by for free. */
  reckon(payer: string, owner: string, now: number) {
    if (!this.left(payer, owner, now)) {
      this.tell(payer, owner, now);
    }
  }

  /** Somebody got to the limit, or goes by for free because of it. The team
   * reads it once a day for each two people. */
  tell(payer: string, owner: string, now: number) {
    const { rows, write } = this.host;
    const isTold = rows(
      "SELECT 1 FROM cobrado_tope WHERE payer=? AND owner=? AND at>?",
      payer,
      owner,
      this.day(now)
    ).length;
    if (!isTold) {
      write(
        "INSERT INTO cobrado_tope (payer,owner,at,n) VALUES (?,?,?,?)",
        payer,
        owner,
        now,
        this.given(payer, owner, now)
      );
    }
  }

  /** Who got to the limit in the last month, by name, for the team to look at.
   * Nothing older is kept. */
  view(now: number) {
    const { nameOf, rows, write } = this.host;
    write("DELETE FROM cobrado_tope WHERE at<=?", now - KEPT);
    const all = new Map<
      string,
      { days: { at: number; n: number }[]; owner: string; payer: string }
    >();
    for (const { at, n, owner, payer } of rows<{
      at: number;
      n: number;
      owner: string;
      payer: string;
    }>("SELECT * FROM cobrado_tope ORDER BY at")) {
      const key = JSON.stringify([payer, owner]);
      const names = { owner: nameOf(owner), payer: nameOf(payer) };
      const pair = all.get(key) ?? { days: [], ...names };
      pair.days.push({ at, n });
      all.set(key, pair);
    }
    return [...all.values()].filter(({ owner, payer }) => owner && payer);
  }

  forget(id: string) {
    for (const table of ["cobrado", "cobrado_tope"]) {
      this.host.write(`DELETE FROM ${table} WHERE payer=?1 OR owner=?1`, id);
    }
  }
}
