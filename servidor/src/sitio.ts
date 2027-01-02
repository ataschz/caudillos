import { noWares, type Wares } from "../../reglas/generos.js";
import type { Army } from "./artilleria";
import { larder } from "./generos";
import { type Kit, rule } from "./motor";
import type { Host } from "./pueblos";

// What the world keeps of a siege: the town, who camps around it and with what,
// what they offered each other, and what is left when it is over. Everything
// that happens in one is decided in asedio.ts, and the numbers are in
// reglas/sitio.blood.

/** All the goods that the payments between two people add up to. */
export const PAID = "total REAL NOT NULL DEFAULT 0";
export const SIEGES = `
CREATE TABLE IF NOT EXISTS sitio (town INTEGER PRIMARY KEY, stage TEXT NOT NULL, since INTEGER NOT NULL, until INTEGER NOT NULL, due INTEGER NOT NULL, state TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS campamento (id INTEGER PRIMARY KEY AUTOINCREMENT, town INTEGER NOT NULL, owner TEXT NOT NULL, origin INTEGER NOT NULL, troops TEXT NOT NULL, hero INTEGER NOT NULL, food REAL NOT NULL, at INTEGER NOT NULL, since INTEGER NOT NULL, loot TEXT NOT NULL, waits INTEGER NOT NULL, trip TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS consigna (town INTEGER PRIMARY KEY, sally INTEGER NOT NULL, aside INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS tregua (a TEXT NOT NULL, b TEXT NOT NULL, until INTEGER NOT NULL, PRIMARY KEY (a, b));
CREATE TABLE IF NOT EXISTS rescate (a TEXT NOT NULL, b TEXT NOT NULL, at INTEGER NOT NULL, ${PAID}, PRIMARY KEY (a, b));
CREATE TABLE IF NOT EXISTS capital (owner TEXT PRIMARY KEY, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS afuera (owner TEXT PRIMARY KEY, rival TEXT NOT NULL, x INTEGER NOT NULL, y INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS traspaso (id INTEGER PRIMARY KEY AUTOINCREMENT, town INTEGER NOT NULL, name TEXT NOT NULL, loser TEXT, winner TEXT, at INTEGER NOT NULL);`;

/** The numbers of rule 550, by their place in it. */
export const [
  LEAST,
  PIECE,
  BREACHERS,
  BREACH,
  TALKS,
  DAYS,
  PATIENCE,
  RISEN,
  SHARING,
  DECAY,
  MOVING,
  PRESENT,
  SLIPS,
  CHEERS,
  BLOW,
  CALMED,
  AS_IF,
  RECENT,
  REMAIN,
  LARDER,
  EXILE,
  SHAKY,
  WARY,
  PAUSE,
  LOCKED,
  STANDS,
] = Array.from({ length: 26 }, (_, n) => n);
export const number = (which: number) => rule(550, which);
/** Soldiers that keep a town of so many neighbours. */
export const keepers = (people: number) => rule(560, Math.floor(people));

/** A town that is besieged, one that rose against its caudillo, and one that
 * nobody rules. */
export type Stage = "alzado" | "cerco" | "libre";
export interface Siege {
  due: number;
  since: number;
  stage: Stage;
  state: {
    /** When somebody was last asked for help, by their account. */
    asked?: Record<string, number>;
    /** Who was asked for help and knows it: they may go in while it lasts. */
    called?: string[];
    /** Whether nothing goes in or out, and how much is covered, from 0 to 1. */
    closed: boolean;
    cover: number;
    /** Food an hour that those who camp take from the fields. */
    forage: number;
    /** What they count for, and what the circle needs. */
    force: number;
    need: number;
    /** The town, so that nobody reads it to know whether it is their business. */
    place?: { host: string | null; x: number; y: number };
    /** While those who besiege fight each other: whether it was closed before. */
    paused?: boolean;
    /** Until when no other chasqui tries to get through. */
    quiet?: number;
    /** When somebody last looked. */
    seen?: number;
    /** Whether several have to agree on who goes in. */
    shared?: boolean;
    /** Hours of the clock that the circle has been closed, in all. */
    shut?: number;
    /** Whether an assault was won in this siege. */
    stormed?: boolean;
    /** What its people were already told: 50, 25 or that it was closed. */
    told: (number | string)[];
    /** Hours that guns have been on the ditch. */
    worn: number;
  };
  town: number;
  /** When the stage ends, if it does by itself. */
  until: number;
}

/** What one side asks for to leave, or gives. */
export interface Deal {
  days: number;
  /** Goods at once. */
  paid: number[];
  /** Part of what is made, from 0 to 1. */
  share: number;
}
export interface Camp {
  at: number;
  food: number;
  hero: number;
  id: number;
  loot: number[];
  origin: number;
  owner: string;
  /** When they got there. */
  since: number;
  town: number;
  trip: {
    allied?: number;
    /** What those of the camp, or those inside, offered last. */
    deal?: Deal & { at: number; inside: boolean };
    /** Of their food, what is dried meat. */
    dried?: number;
    /** What they do if nobody wants them there. */
    fights?: boolean;
    horses?: number;
    kit?: Kit;
    mounts?: number;
    mules?: number;
    party?: boolean;
    /** When each side may offer something again: the camp, and those inside. */
    talks?: [number, number];
    /** Soldiers of the town itself, who were thrown out of it. */
    thrown?: boolean;
    /** Whether they know that they have nothing to eat. */
    told?: boolean;
    /** The caudillo they were lent to. They eat from that camp, and have no say
     * in the siege. */
    under?: string;
    /** Wares of the regions that they took from whoever wanted to go in. */
    wares?: Wares;
  };
  troops: Army;
  /** Until when they wait for a pact with those who were there, or 0. */
  waits: number;
}
export interface Standing {
  /** Armies that come back find another way home instead of fighting. */
  aside: boolean;
  /** The garrison goes out when it is bigger than the camp. */
  sally: boolean;
}
export interface Handover {
  at: number;
  loser: string | null;
  name: string;
  town: number;
  winner: string | null;
}

/** A town that went from one to another. */
interface Pass {
  at: number;
  from: string;
  name: string;
  to: string;
}

type Raw<T, K extends keyof T> = Omit<T, K> & Record<K, string>;

/** Soldiers that go to fight, of all those in a camp. Guns go as they are. */
export const fresh = (troops: Army, tired: number) =>
  troops.map((n, k) => (k < 3 ? Math.floor(n * (1 - tired)) : n)) as Army;
export const soldiers = (troops: number[]) => troops[0] + troops[1] + troops[2];
/** Whether a camp is of somebody who decides in the siege. */
export const leads = ({ trip }: Pick<Camp, "trip">) => !trip.under;
/** What a camp has to eat, with the dried meat that it took from others. */
export const pantry = ({ food, trip }: Pick<Camp, "food" | "trip">) =>
  larder({ res: [food], wares: { stock: trip.wares ?? noWares() } });

export class Sieges {
  private readonly host: Host;
  private towns: Map<number, Siege> | undefined;
  private tents: Map<number, Camp> | undefined;
  private peace: Map<string, number> | undefined;
  private moved: Handover[] | undefined;

  constructor(host: Host) {
    this.host = host;
  }

  drop() {
    this.towns = undefined;
    this.tents = undefined;
    this.peace = undefined;
    this.moved = undefined;
  }

  // Towns -----------------------------------------------------------------------

  private all() {
    this.towns ??= new Map(
      this.host
        .rows<Raw<Siege, "state">>("SELECT * FROM sitio")
        .map((s) => [s.town, { ...s, state: JSON.parse(s.state) }])
    );
    return this.towns;
  }

  list = () => [...this.all().values()];
  of = (town: number) => this.all().get(town);

  /** Whether nothing goes in or out of a town. */
  isShut(town: number) {
    const siege = this.of(town);
    return (
      siege !== undefined &&
      (siege.stage === "alzado" ||
        (siege.stage === "cerco" && siege.state.closed))
    );
  }

  /** What is left of its work. */
  share(town: number) {
    const siege = this.of(town);
    if (!siege) {
      return 1;
    }
    return this.isShut(town) ? 0 : 1 - siege.state.cover;
  }

  due() {
    let first: { id: number; t: number } | undefined;
    for (const { due, town } of this.all().values()) {
      if (!first || due < first.t) {
        first = { id: town, t: due };
      }
    }
    return first;
  }

  keep(siege: Siege) {
    const { due, since, stage, state, town, until } = siege;
    this.host.write(
      "INSERT OR REPLACE INTO sitio (town,stage,since,until,due,state) VALUES (?,?,?,?,?,?)",
      town,
      stage,
      since,
      until,
      Math.ceil(due),
      JSON.stringify(state)
    );
    this.all().set(town, { ...siege, due: Math.ceil(due) });
  }

  end(town: number) {
    this.host.write("DELETE FROM sitio WHERE town=?", town);
    this.all().delete(town);
  }

  // Camps -----------------------------------------------------------------------

  private camps() {
    this.tents ??= new Map(
      this.host
        .rows<Camp>("SELECT * FROM campamento ORDER BY since, id")
        .map((c) => [c.id, c])
    );
    return this.tents;
  }

  camp = (id: unknown) => this.camps().get(id as number);
  /** Those around a town, the first who got there first. */
  around = (town: number) =>
    [...this.camps().values()].filter((c) => c.town === town);
  campsOf = (owner: string) =>
    [...this.camps().values()].filter((c) => c.owner === owner);
  /** Those who left a town and are still paid by it. */
  from = (origin: number, owner: string | null) =>
    [...this.camps().values()].filter(
      (c) => c.origin === origin && c.owner === owner
    );

  pitch(camp: Omit<Camp, "id">) {
    const { at, food, hero, loot, origin, owner, since, town, trip } = camp;
    const [{ id }] = this.host.rows<{ id: number }>(
      "INSERT INTO campamento (town,owner,origin,troops,hero,food,at,since,loot,waits,trip) VALUES (?,?,?,?,?,?,?,?,?,?,?) RETURNING id",
      town,
      owner,
      origin,
      JSON.stringify(camp.troops),
      hero,
      food,
      at,
      since,
      JSON.stringify(loot),
      camp.waits,
      JSON.stringify(trip)
    );
    this.tents = undefined;
    return this.camp(id) as Camp;
  }

  store(camp: Camp) {
    this.host.write(
      "UPDATE campamento SET origin=?, troops=?, hero=?, food=?, at=?, loot=?, waits=?, trip=? WHERE id=?",
      camp.origin,
      JSON.stringify(camp.troops),
      camp.hero,
      camp.food,
      camp.at,
      JSON.stringify(camp.loot),
      camp.waits,
      JSON.stringify(camp.trip),
      camp.id
    );
    this.camps().set(camp.id, camp);
  }

  strike(id: number) {
    this.host.write("DELETE FROM campamento WHERE id=?", id);
    this.camps().delete(id);
  }

  /** The town they left is somebody else's, or is not there any more. */
  rehome(from: number, owner: string, to: number) {
    for (const camp of this.from(from, owner)) {
      this.store({ ...camp, origin: to });
    }
  }

  // What the owner of a town left said --------------------------------------------

  standing(town: number): Standing {
    const [said] = this.host.rows<{ aside: number; sally: number }>(
      "SELECT * FROM consigna WHERE town=?",
      town
    );
    return { aside: said?.aside === 1, sally: said?.sally === 1 };
  }

  say(town: number, { aside, sally }: Standing) {
    this.host.write(
      "INSERT OR REPLACE INTO consigna (town,sally,aside) VALUES (?,?,?)",
      town,
      Number(sally),
      Number(aside)
    );
  }

  // What was agreed -----------------------------------------------------------------

  private truces() {
    this.peace ??= new Map(
      this.host
        .rows<{ a: string; b: string; until: number }>("SELECT * FROM tregua")
        .map(({ a, b, until }) => [`${a} ${b}`, until])
    );
    return this.peace;
  }

  /** Two of them do not fight until some moment, or until a later one if they
   * had already agreed on it. */
  truce(a: string, b: string, limit: number) {
    const [one, two] = [a, b].sort();
    const until = Math.max(limit, this.truces().get(`${one} ${two}`) ?? 0);
    this.host.write(
      "INSERT OR REPLACE INTO tregua (a,b,until) VALUES (?,?,?)",
      one,
      two,
      until
    );
    this.truces().set(`${one} ${two}`, until);
  }

  /** When one of the two last paid the other to leave, all at once. */
  paidAt(a: string, b: string) {
    const [one, two] = [a, b].sort();
    return this.host.rows<{ at: number }>(
      "SELECT at FROM rescate WHERE a=? AND b=?",
      one,
      two
    )[0]?.at;
  }

  pays(a: string, b: string, n: number, now: number) {
    const [one, two] = [a, b].sort();
    this.host.write(
      "INSERT INTO rescate (a,b,at,total) VALUES (?1,?2,?3,?4) ON CONFLICT(a,b) DO UPDATE SET at=?3, total=total+?4",
      one,
      two,
      now,
      n
    );
  }

  /** Everything that was paid to end a siege among some people. */
  payments(ids: string[]) {
    return this.host.rows<{ a: string; at: number; b: string; total: number }>(
      "SELECT * FROM rescate WHERE a IN (SELECT value FROM json_each(?1)) AND b IN (SELECT value FROM json_each(?1))",
      JSON.stringify(ids)
    );
  }

  /** Until when two of them may not fight each other, or 0. */
  truceOf(a: string, b: string, now: number) {
    const until = this.truces().get([a, b].sort().join(" ")) ?? 0;
    return until > now ? until : 0;
  }

  /** With whom somebody has one, and until when. */
  trucesOf(owner: string, now: number) {
    return [...this.truces()].flatMap(([pair, until]) => {
      const both = pair.split(" ");
      const who = both.find((id) => id !== owner);
      return until > now && who && both.includes(owner) ? [{ until, who }] : [];
    });
  }

  // Who had each town ---------------------------------------------------------------

  handovers() {
    this.moved ??= this.host.rows<Handover>(
      "SELECT * FROM traspaso ORDER BY id"
    );
    return this.moved;
  }

  /** Who got each town from whom. What nobody ruled for a while comes from
   * whoever ruled it before. */
  private passes() {
    const last = new Map<number, string>();
    return this.handovers().flatMap(({ at, loser, name, town, winner }) => {
      const from = loser ?? last.get(town);
      if (from) {
        last.set(town, from);
      }
      return winner && from && winner !== from
        ? [{ at, from, name, to: winner }]
        : [];
    });
  }

  /** People who took towns from each other more than once, in any order, and
   * three who passed them round: the last ones first. */
  swaps() {
    const pairs = new Map<string, Pass[]>();
    const next = new Map<string, Set<string>>();
    const add = (who: string[], list: Pass[]) => {
      const key = [...who].sort().join(" ");
      pairs.set(key, [...(pairs.get(key) ?? []), ...list]);
    };
    const all = this.passes();
    for (const pass of all) {
      add([pass.from, pass.to], [pass]);
      next.set(pass.from, (next.get(pass.from) ?? new Set()).add(pass.to));
    }
    const rings = new Set<string>();
    for (const [a, those] of next) {
      for (const b of those) {
        for (const c of next.get(b) ?? []) {
          if (c !== a && next.get(c)?.has(a)) {
            rings.add([a, b, c].sort().join(" "));
          }
        }
      }
    }
    for (const ring of rings) {
      const who = ring.split(" ");
      add(
        who,
        all.filter(({ from, to }) => who.includes(from) && who.includes(to))
      );
    }
    return [...pairs]
      .filter(([, list]) => list.length > 1)
      .map(([who, list]) => ({ list, who: who.split(" ") }))
      .sort((a, b) => (b.list.at(-1)?.at ?? 0) - (a.list.at(-1)?.at ?? 0));
  }

  handover({ at, loser, name, town, winner }: Handover) {
    this.host.write(
      "INSERT INTO traspaso (town,name,loser,winner,at) VALUES (?,?,?,?,?)",
      town,
      name,
      loser,
      winner,
      at
    );
    this.moved = undefined;
  }

  /** When somebody took a town, if it was taken and not founded. */
  takenAt(town: number) {
    return this.handovers()
      .filter((h) => h.town === town && h.winner)
      .at(-1)?.at;
  }

  // Capitals and those who are out ----------------------------------------------------

  /** When somebody last moved their capital. */
  movedAt(owner: string) {
    return this.host.rows<{ at: number }>(
      "SELECT at FROM capital WHERE owner=?",
      owner
    )[0]?.at;
  }

  move(owner: string, now: number) {
    this.host.write(
      "INSERT OR REPLACE INTO capital (owner,at) VALUES (?,?)",
      owner,
      now
    );
  }

  /** Who took the last town of somebody, and where it was. */
  exile(owner: string) {
    return this.host.rows<{ at: number; rival: string; x: number; y: number }>(
      "SELECT * FROM afuera WHERE owner=?",
      owner
    )[0];
  }

  banish(owner: string, foe: string, x: number, y: number, now: number) {
    this.host.write(
      "INSERT OR REPLACE INTO afuera (owner,rival,x,y,at) VALUES (?,?,?,?,?)",
      owner,
      foe,
      x,
      y,
      now
    );
  }

  /** They began again. */
  admit(owner: string) {
    this.host.write("DELETE FROM afuera WHERE owner=?", owner);
  }

  // Accounts that the team took out for some days -----------------------------------

  /** Until when somebody cannot play, or 0. See favor.ts, which keeps it. */
  awayUntil(owner: string | null) {
    return (
      this.host.rows<{ until: number }>(
        "SELECT until FROM apartado WHERE owner=?",
        owner
      )[0]?.until ?? 0
    );
  }

  /** What was kept of somebody, once their camps are gone. */
  forget(owner: string) {
    this.host.write("DELETE FROM tregua WHERE a=?1 OR b=?1", owner);
    this.host.write("DELETE FROM capital WHERE owner=?", owner);
    this.peace = undefined;
  }

  /** And the rest, once the account is gone too. */
  erase(owner: string) {
    this.forget(owner);
    this.host.write("DELETE FROM rescate WHERE a=?1 OR b=?1", owner);
  }

  /** And of a town that is not there any more. */
  lose(town: number) {
    this.end(town);
    this.host.write("DELETE FROM consigna WHERE town=?", town);
  }
}
