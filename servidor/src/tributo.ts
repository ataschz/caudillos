import { rule } from "./motor";
import type { Host } from "./pueblos";

// What somebody gives to somebody else every hour: a part of what their towns
// make. It is the same for whoever pays for protection and for whoever gave in
// to a siege, so this file does not know why it is paid. The sums are made by
// reglas/pactos.blood.

/** `at` is when it was last collected, and `took` all that it gave. */
export const TRIBUTE = `
CREATE TABLE IF NOT EXISTS tributo (payer TEXT NOT NULL, payee TEXT NOT NULL, why TEXT NOT NULL, share REAL NOT NULL, since INTEGER NOT NULL, at INTEGER NOT NULL, until INTEGER, took TEXT NOT NULL, PRIMARY KEY (payer, payee, why)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS tributo_payee ON tributo (payee);`;

const HOUR = 3_600_000;
const GOODS = 5;

export interface Tribute {
  at: number;
  payee: string;
  payer: string;
  /** Part of what is made, from 0 to 1. */
  share: number;
  since: number;
  took: number[];
  /** When it ends by itself, or null if it does not. */
  until: number | null;
  /** What it is paid for. Each thing has one of its own. */
  why: string;
}
/** One to collect now. */
export interface Ripe extends Tribute {
  hours: number;
  /** What is really asked: the share, or less if they pay too many. */
  part: number;
}
/** A town that pays, up to date. */
interface Payer {
  gives: number[];
  rates: number[];
  res: number[];
}

/** What a town gives for some hours, from what it has and in the time it takes
 * to make it. Nobody goes hungry or without pay because of it. */
export const levy = (
  { gives, rates, res }: Payer,
  share: number,
  hours: number
) =>
  res.map((v, r) =>
    Math.max(0, Math.min(v, hours * rule(535, gives[r], rates[r], share)))
  );

/** The most that somebody gets from others in some hours, of all goods together,
 * when their own towns make `made` in each hour. */
export const mostReceived = (made: number, hours = 24) =>
  rule(537, made, hours);

export class Tributes {
  private readonly host: Host;
  /** All of them, read once. There are few, and every town asks. */
  private all: Tribute[] | undefined;

  constructor(host: Host) {
    this.host = host;
  }

  drop() {
    this.all = undefined;
  }

  private list() {
    this.all ??= this.host
      .rows<Omit<Tribute, "took"> & { took: string }>("SELECT * FROM tributo")
      .map((t) => ({ ...t, took: JSON.parse(t.took) }));
    return this.all;
  }

  private get beat() {
    return HOUR / this.host.haste;
  }

  /** From now on, and until some moment if there is one. */
  impose(
    { payee, payer, share, until, why }: Omit<Tribute, "at" | "since" | "took">,
    now: number
  ) {
    this.host.write(
      "INSERT OR REPLACE INTO tributo (payer,payee,why,share,since,at,until,took) VALUES (?,?,?,?,?,?,?,?)",
      payer,
      payee,
      why,
      Math.min(rule(534), share),
      now,
      now,
      until,
      JSON.stringify(new Array(GOODS).fill(0))
    );
    this.drop();
  }

  lift({ payee, payer, why }: Pick<Tribute, "payee" | "payer" | "why">) {
    this.host.write(
      "DELETE FROM tributo WHERE payer=? AND payee=? AND why=?",
      payer,
      payee,
      why
    );
    this.drop();
  }

  paidBy = (id: string) => this.list().filter((t) => t.payer === id);
  paidTo = (id: string) => this.list().filter((t) => t.payee === id);

  /** Whether one of the two pays the other, for any reason or for one. */
  between(a: string, b: string, why?: string) {
    return this.list().find(
      (t) =>
        (why === undefined || t.why === why) &&
        ((t.payer === a && t.payee === b) || (t.payer === b && t.payee === a))
    );
  }

  /** When the next one is collected. They are all collected together, at the
   * same minute of every hour, so that the world wakes up once for all. */
  due() {
    let t = Number.POSITIVE_INFINITY;
    for (const { at, until } of this.list()) {
      const next = (Math.floor(at / this.beat) + 1) * this.beat;
      t = Math.min(t, Math.ceil(Math.min(next, until ?? next)));
    }
    return Number.isFinite(t) ? { id: "", t } : undefined;
  }

  /** Those to collect now, with the hours since the last time. `starts` is when
   * somebody begins to pay: nobody does while they are under protection. All
   * that one person pays, whatever it is for, is never more than rule 534. */
  ripe(now: number, starts: (payer: string) => number): Ripe[] {
    const all = new Map<string, number>();
    for (const { payer, share } of this.list()) {
      all.set(payer, (all.get(payer) ?? 0) + share);
    }
    return this.list().map((t) => ({
      ...t,
      hours: Math.max(0, now - Math.max(t.at, starts(t.payer))) / this.beat,
      part: t.share * Math.min(1, rule(534) / (all.get(t.payer) || 1)),
    }));
  }

  collected({ payee, payer, took, why }: Tribute, more: number[], now: number) {
    this.host.write(
      "UPDATE tributo SET at=?, took=? WHERE payer=? AND payee=? AND why=?",
      now,
      JSON.stringify(took.map((n, r) => n + more[r])),
      payer,
      payee,
      why
    );
    this.drop();
  }

  forget(id: string) {
    this.host.write("DELETE FROM tributo WHERE payer=?1 OR payee=?1", id);
    this.drop();
  }
}
