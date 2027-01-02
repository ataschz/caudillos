import { rule } from "./motor";
import type { Host } from "./pueblos";

// Pacts between two caudillos, whatever their factions. This file knows who has
// one with whom, and what is proposed to whom. It does not know of armies: the
// world asks it whether two people have a pact, and does the rest. Only the two
// of them ever see it. The numbers live in reglas/pactos.blood.
//
// The table "pacto" is older and belongs to the Coalition: see restaurador.ts.

/** In `alianza` the lower id always goes first, and `a_ends` and `b_ends` say
 * whether each one has a chasqui on the way to say that it is over: both may. A
 * proposal with no `until` has not got there yet. Nobody writes down whom a traitor betrayed. In `despedida` are
 * the lent soldiers who go home as soon as a battle is over. */
export const PACTS = `
CREATE TABLE IF NOT EXISTS alianza (a TEXT NOT NULL, b TEXT NOT NULL, since INTEGER NOT NULL, a_ends INTEGER NOT NULL DEFAULT 0, b_ends INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (a, b)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS alianza_b ON alianza (b);
CREATE TABLE IF NOT EXISTS propuesta (id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL, who TEXT NOT NULL, share REAL NOT NULL, at INTEGER NOT NULL, until INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS desplante (owner TEXT NOT NULL, who TEXT NOT NULL, until INTEGER NOT NULL, PRIMARY KEY (owner, who)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS traicion (owner TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS traicion_owner ON traicion (owner);
CREATE TABLE IF NOT EXISTS despedida (guest INTEGER PRIMARY KEY, why TEXT NOT NULL);`;

const HOUR = 3_600_000;
/** What a tribute of a pact is called among the tributes. */
export const PROTECTION = "pacto";

/** What a pact forbids, and how it is told to whoever tries. A new way to go
 * against somebody is registered with `hostile`, and then nobody has to know
 * about pacts to respect them. */
const HOSTILE = new Map<string, string>([
  ["ataque", "No se atacan"],
  ["espiar", "No se espían"],
]);
/** Registers an order as something that is not done to whoever one has a pact
 * with. `words` say so, like "No se sitian". */
export const hostile = (act: string, words: string) => {
  HOSTILE.set(act, words);
};

/** What a chasqui takes to somebody: a proposal, that the pact is over, or that
 * somebody besieged needs help. */
export interface Letter {
  /** The proposal. */
  id?: number;
  /** How the besieged were when it left: see parlamento.ts. */
  parte?: {
    afuera: number;
    cerrado: boolean;
    comida: number;
    lealtad: number;
  };
  /** When the pact that is over was signed: there may already be another. */
  since?: number;
  /** The town that is besieged. */
  town?: number;
  what: "auxilio" | "denuncia" | "propuesta";
  who: string;
}
/** Why some lent soldiers go home: the pact is over, or whoever lent them is
 * going to attack. */
export type Parting = "ataque" | "pacto";
export interface Pact {
  /** Whether whoever asks has a chasqui on the way to end it. */
  ending: boolean;
  since: number;
  who: string;
}
export interface Proposal {
  at: number;
  id: number;
  owner: string;
  /** What the one who proposes it would pay, or 0. */
  share: number;
  until: number;
  who: string;
}
interface Person {
  id: string;
  user: string;
}

/** The parts of what somebody makes that they may offer. */
export const shares = () =>
  [0, 1, 2, 3, 4].map((n) => rule(533, n)).filter((share) => share > 0);
export const most = () => rule(531, 0);
/** The same share as the rules write it, or undefined if there is none. */
export const readShare = (value: unknown) =>
  value === undefined || value === 0
    ? 0
    : shares().find((share) => share === value);

const pair = (a: string, b: string) => (a < b ? [a, b] : [b, a]);

export class Pacts {
  private readonly host: Host;
  /** People answer in their own time, however fast the world goes. */
  private readonly rush: number;
  /** Who has a pact with whom, read once. Every order asks. */
  private known: Map<string, Map<string, Pact>> | undefined;
  private next: number | undefined;
  /** How many times each one betrayed somebody, by the name that everybody knows
   * them by. Every map asks. */
  private marks: Map<string, number> | undefined;

  constructor(host: Host, rush: number) {
    this.host = host;
    this.rush = rush;
  }

  drop() {
    this.known = undefined;
    this.marks = undefined;
    this.next = undefined;
  }

  private span(which: number) {
    return Math.round((rule(531, which) * HOUR) / this.rush);
  }

  private all() {
    if (!this.known) {
      const known = new Map<string, Map<string, Pact>>();
      const put = (id: string, pact: Pact) =>
        known.set(id, (known.get(id) ?? new Map()).set(pact.who, pact));
      for (const { a, a_ends, b, b_ends, since } of this.host.rows<{
        a: string;
        a_ends: number;
        b: string;
        b_ends: number;
        since: number;
      }>("SELECT * FROM alianza ORDER BY since")) {
        put(a, { ending: a_ends > 0, since, who: b });
        put(b, { ending: b_ends > 0, since, who: a });
      }
      this.known = known;
    }
    return this.known;
  }

  /** The only question that the rest of the game needs: whether these two
   * caudillos have a pact. */
  have(a: null | string | undefined, b: null | string | undefined) {
    return Boolean(a && b && this.all().get(a)?.has(b));
  }

  /** Why an order is not given against somebody, or nothing. */
  forbids(act: string, { id }: { id: string }, foe: Person) {
    const words = HOSTILE.get(act);
    return words && this.have(id, foe.id)
      ? `Tenés un pacto con ${foe.user}. ${words}.`
      : "";
  }

  of(id: string): Pact[] {
    return [...(this.all().get(id)?.values() ?? [])];
  }

  // Proposals -------------------------------------------------------------------

  private proposals(where: string, ...values: (number | string)[]) {
    return this.host.rows<Proposal>(
      `SELECT * FROM propuesta WHERE ${where} ORDER BY id`,
      ...values
    );
  }

  sentBy = (id: string) => this.proposals("owner=?", id);
  /** Only those that already got there. */
  sentTo = (id: string) => this.proposals("who=? AND until>0", id);
  find = (id: number) => this.proposals("id=?", id)[0];

  /** Why somebody cannot propose a pact to somebody else, or nothing. It never
   * tells how many the other one has. */
  objection(owner: Person, who: Person, now: number) {
    if (this.have(owner.id, who.id)) {
      return `Ya tenés un pacto con ${who.user}.`;
    }
    if (this.of(owner.id).length >= most()) {
      return `Ya tenés ${most()} pactos, que es lo más que se puede.`;
    }
    const sent = this.sentBy(owner.id);
    if (sent.some((p) => p.who === who.id)) {
      return `Ya le propusiste un pacto a ${who.user}. Esperá su respuesta.`;
    }
    if (sent.length >= rule(531, 3)) {
      return `Ya tenés ${rule(531, 3)} propuestas sin contestar. Esperá una respuesta.`;
    }
    return this.refusals(owner.id, now).some((r) => r.who === who.id)
      ? `Hace poco ${who.user} te dijo que no. Esperá un día para insistir.`
      : "";
  }

  /** Somebody rides with it. Until they get there nobody else knows. */
  propose(owner: string, who: string, share: number, now: number) {
    const [{ id }] = this.host.rows<{ id: number }>(
      "INSERT INTO propuesta (owner,who,share,at,until) VALUES (?,?,?,?,0) RETURNING id",
      owner,
      who,
      share,
      now
    );
    return id;
  }

  /** It got there, and waits for an answer. */
  deliver(id: number, now: number) {
    const until = now + this.span(1);
    this.host.write("UPDATE propuesta SET until=? WHERE id=?", until, id);
    this.next = undefined;
    return until;
  }

  /** It never got there, or nobody waits for an answer any more. */
  withdraw(id: number) {
    this.host.write("DELETE FROM propuesta WHERE id=?", id);
    this.next = undefined;
  }

  refuse({ id, owner, who }: Proposal, now: number) {
    this.withdraw(id);
    this.host.write("DELETE FROM desplante WHERE until<=?", now);
    this.host.write(
      "INSERT OR REPLACE INTO desplante (owner,who,until) VALUES (?,?,?)",
      owner,
      who,
      now + this.span(2)
    );
  }

  /** Those who said no to somebody, and until when. */
  refusals(owner: string, now: number) {
    return this.host.rows<{ until: number; who: string }>(
      "SELECT who, until FROM desplante WHERE owner=? AND until>?",
      owner,
      now
    );
  }

  /** The next proposal that nobody answered in time. */
  due() {
    this.next ??=
      this.host.rows<{ t: number | null }>(
        "SELECT MIN(until) AS t FROM propuesta WHERE until>0"
      )[0].t ?? Number.POSITIVE_INFINITY;
    return Number.isFinite(this.next) ? { id: "", t: this.next } : undefined;
  }
  expired = (now: number) => this.proposals("until>0 AND until<=?", now);

  // The pact itself ------------------------------------------------------------

  /** From now on they have a pact. Whatever they had proposed is forgotten. */
  sign(a: string, b: string, now: number) {
    this.host.write(
      "INSERT OR IGNORE INTO alianza (a,b,since) VALUES (?,?,?)",
      ...pair(a, b),
      now
    );
    for (const table of ["propuesta", "desplante"]) {
      this.host.write(
        `DELETE FROM ${table} WHERE (owner=?1 AND who=?2) OR (owner=?2 AND who=?1)`,
        a,
        b
      );
    }
    this.known = undefined;
    this.next = undefined;
  }

  /** Somebody rides to say that it is over, or was called back. What the other
   * one may be saying at the same time goes on. */
  renounce(owner: string, { since, who }: Pact, isOver: boolean) {
    const [first, second] = pair(owner, who);
    this.host.write(
      `UPDATE alianza SET ${first === owner ? "a_ends" : "b_ends"}=? WHERE a=? AND b=? AND since=?`,
      Number(isOver),
      first,
      second,
      since
    );
    this.known = undefined;
  }

  end(a: string, b: string) {
    this.host.write("DELETE FROM alianza WHERE a=? AND b=?", ...pair(a, b));
    this.known = undefined;
  }

  /** Somebody attacked whoever they had a pact with. Everybody will know that
   * they did, and never against whom. */
  brand(owner: string, now: number) {
    this.host.write("INSERT INTO traicion (owner,at) VALUES (?,?)", owner, now);
    this.marks = undefined;
  }

  /** Of some caudillos, those who did and how many times. */
  traitors(users: Iterable<string>): [user: string, times: number][] {
    this.marks ??= new Map(
      this.host
        .rows<{ n: number; user: string }>(
          "SELECT user, COUNT(*) AS n FROM traicion JOIN player ON player.id=traicion.owner GROUP BY traicion.owner"
        )
        .map(({ n, user }) => [user, n])
    );
    const all = this.marks;
    return all.size
      ? [...new Set(users)].flatMap((user) => {
          const times = all.get(user);
          return times ? [[user, times] as [string, number]] : [];
        })
      : [];
  }

  /** Some lent soldiers have to go, once they stop fighting. Or already went, if
   * there is no reason. */
  dismiss(guest: number, why?: Parting) {
    this.host.write(
      why
        ? "INSERT OR REPLACE INTO despedida (guest,why) VALUES (?,?)"
        : "DELETE FROM despedida WHERE guest=?",
      ...(why ? [guest, why] : [guest])
    );
  }
  dismissed(guest: number) {
    return this.host.rows<{ why: Parting }>(
      "SELECT why FROM despedida WHERE guest=?",
      guest
    )[0]?.why;
  }

  /** Of the pacts of somebody, those that a spy hears about. */
  overheard(id: string, luck: () => number) {
    return this.of(id)
      .filter(() => luck() < rule(536))
      .map(({ who }) => who);
  }

  forget(id: string) {
    this.host.write("DELETE FROM alianza WHERE a=?1 OR b=?1", id);
    this.host.write("DELETE FROM propuesta WHERE owner=?1 OR who=?1", id);
    this.host.write("DELETE FROM desplante WHERE owner=?1 OR who=?1", id);
    this.host.write("DELETE FROM traicion WHERE owner=?", id);
    this.drop();
  }
}
