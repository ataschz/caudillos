import type { Army } from "./artilleria";
import type { Herd } from "./establo";
import { type Folk, headcount, joined } from "./poblacion";
import type { Host } from "./pueblos";

// Whoever founded several towns while it only took a cart keeps one of them, and
// the rest are left behind as ruins. They have some days to choose which, and
// there is a single date for everybody. What can walk or be carried moves to the
// one that stays. Settlements of an expedition have a row in raices.ts, and are
// not part of this.

const HOUR = 3_600_000;
/** Time to choose, and when they are told for the last time. */
const DAYS = 5 * 24 * HOUR;
const LAST = 24 * HOUR;
/** Between one look and the next at a battle that has to end first. */
const AGAIN = 60_000;
/** Times the store that what they bring may fill. */
const HEAP = 2;

export const CHOICE = `CREATE TABLE IF NOT EXISTS corte (at INTEGER NOT NULL, until INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS eleccion (owner TEXT PRIMARY KEY, town INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS ruina (x INTEGER NOT NULL, y INTEGER NOT NULL, name TEXT NOT NULL, owner TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (x, y));`;

export interface Choice {
  /** When to do something about it: to tell them again, or to move. */
  at: number;
  owner: string;
  /** The town they chose, or 0. */
  town: number;
}
export interface Ruin {
  at: number;
  name: string;
  owner: string;
  x: number;
  y: number;
}
/** What counts of a town when another one moves into it. */
export interface Side {
  folk: Folk;
  herd: Herd;
  /** Soldiers and workers who have their place in it, wherever they are. */
  mouths: number;
  res: number[];
  /** How many people fit. */
  room: number;
  /** How much of each good its store takes. */
  store: number;
  troops: Army;
}
/** What moves and what there is no room for. */
export interface Move {
  folk: Folk;
  herd: Drove;
  left: { people: number; res: number[] };
  res: number[];
  troops: number[];
}

/** Groups of people by age. What comes after them in a town is the part of a
 * person that each one is owed. */
const GROUPS = 10;
type Drove = Pick<Herd, "horses" | "mares" | "mules">;

const total = (list: number[]) => list.reduce((a, b) => a + b, 0);

/** So many of some people, in the same proportion of ages. */
export function portion(people: Folk, many: number): Folk {
  const folk = people.slice(0, GROUPS);
  const all = Math.max(1, total(folk));
  const owed = folk.map((n) => (n * Math.min(all, Math.max(0, many))) / all);
  const part = owed.map(Math.floor);
  let over = Math.round(total(owed) - total(part));
  const order = owed.map((n, g) => [n - part[g], g]).sort(([a], [b]) => b - a);
  for (const [, g] of order) {
    if (over > 0 && part[g] < folk[g]) {
      part[g] += 1;
      over -= 1;
    }
  }
  return part;
}

/** What gets from a town that is left behind to the one that stays. Soldiers and
 * animals always do, goods up to twice the store, and neighbours while there are
 * houses. */
export function merge(stays: Side, goes: Side): Move {
  const res = goes.res.map((v, r) =>
    Math.max(0, Math.min(v, HEAP * stays.store - stays.res[r]))
  );
  const people = headcount(goes.folk);
  const room = Math.floor(
    stays.room - headcount(stays.folk) - stays.mouths - goes.mouths
  );
  const folk = portion(goes.folk, Math.min(people, room));
  const { horses, mares, mules } = goes.herd;
  return {
    folk,
    herd: { horses, mares, mules },
    left: {
      people: people - headcount(folk),
      res: goes.res.map((v, r) => v - res[r]),
    },
    res,
    troops: [...goes.troops],
  };
}
const herded = (a: Drove, b: Drove): Drove => ({
  horses: a.horses + b.horses,
  mares: a.mares + b.mares,
  mules: a.mules + b.mules,
});
/** The one that stays, with what came. */
export const merged = (stays: Side, goes: Side, move: Move): Side => ({
  ...stays,
  folk: joined(stays.folk, move.folk),
  herd: { ...stays.herd, ...herded(stays.herd, move.herd) },
  mouths: stays.mouths + goes.mouths,
  res: stays.res.map((v, r) => v + move.res[r]),
  troops: stays.troops.map((n, k) => n + move.troops[k]) as Army,
});
/** Several moves told as one. */
export const both = (a: Move, b: Move): Move => ({
  folk: joined(a.folk, b.folk),
  herd: herded(a.herd, b.herd),
  left: {
    people: a.left.people + b.left.people,
    res: a.left.res.map((v, r) => v + b.left.res[r]),
  },
  res: a.res.map((v, r) => v + b.res[r]),
  troops: a.troops.map((n, k) => n + b.troops[k]),
});

/** The one that stays if nobody says anything: the one with the most levels, and
 * of two alike the oldest. */
export const grandest = <T extends { levels: number[] }>(towns: T[]) =>
  towns.reduce((a, b) => (total(b.levels) > total(a.levels) ? b : a));

export class Choices {
  private readonly host: Host;
  private readonly rush: number;
  private all: Map<string, Choice> | undefined;
  private ruined: Ruin[] | undefined;
  private end: number | undefined;

  /** `rush` is how much faster clocks run in the tests: these days do not depend
   * on the pace of the world. */
  constructor(host: Host, rush: number) {
    this.host = host;
    this.rush = rush;
  }

  /** What was undone must not be remembered. */
  drop() {
    this.all = undefined;
    this.ruined = undefined;
    this.end = undefined;
  }

  // The date ------------------------------------------------------------------

  /** Whether everybody was already told. It happens once in each world. */
  get begun() {
    return this.host.rows("SELECT 1 FROM corte").length > 0;
  }

  /** When the towns that nobody chose are left. */
  get until() {
    this.end ??=
      this.host.rows<{ until: number }>("SELECT until FROM corte")[0]?.until ??
      0;
    return this.end;
  }

  begin(owners: string[], now: number) {
    const until = now + Math.round(DAYS / this.rush);
    this.host.write("INSERT INTO corte (at,until) VALUES (?,?)", now, until);
    this.drop();
    for (const owner of owners) {
      this.keep({ at: until - Math.round(LAST / this.rush), owner, town: 0 });
    }
    return until;
  }

  // Who has to choose -----------------------------------------------------------

  of(owner: string) {
    return this.list().get(owner);
  }

  keep(choice: Choice) {
    const { at, owner, town } = choice;
    this.host.write(
      "INSERT OR REPLACE INTO eleccion (owner,town,at) VALUES (?,?,?)",
      owner,
      town,
      at
    );
    this.list().set(owner, choice);
  }

  /** They were told for the last time. */
  remind(choice: Choice) {
    this.keep({ ...choice, at: this.until });
  }

  /** There is a battle in one of the towns, so they wait. */
  wait(choice: Choice, now: number) {
    this.keep({ ...choice, at: now + Math.ceil(AGAIN / this.rush) });
  }

  done(owner: string) {
    this.host.write("DELETE FROM eleccion WHERE owner=?", owner);
    this.list().delete(owner);
  }

  due() {
    let first: { id: string; t: number } | undefined;
    for (const { at, owner } of this.list().values()) {
      if (!first || at < first.t) {
        first = { id: owner, t: at };
      }
    }
    return first;
  }

  private list() {
    this.all ??= new Map(
      this.host
        .rows<Choice>("SELECT * FROM eleccion")
        .map((choice) => [choice.owner, choice])
    );
    return this.all;
  }

  // What is left behind ---------------------------------------------------------

  /** Nothing to take and nobody to fight: only a mark, and the place is free. */
  ruins() {
    this.ruined ??= this.host.rows<Ruin>("SELECT * FROM ruina");
    return this.ruined;
  }

  ruin({ at, name, owner, x, y }: Ruin) {
    this.host.write(
      "INSERT OR REPLACE INTO ruina (x,y,name,owner,at) VALUES (?,?,?,?,?)",
      x,
      y,
      name,
      owner,
      at
    );
    this.ruined = undefined;
  }

  /** Somebody settles there again. */
  clear(x: number, y: number) {
    if (this.ruins().some((r) => r.x === x && r.y === y)) {
      this.host.write("DELETE FROM ruina WHERE x=? AND y=?", x, y);
      this.ruined = undefined;
    }
  }

  forget(owner: string) {
    this.done(owner);
    this.host.write("DELETE FROM ruina WHERE owner=?", owner);
    this.ruined = undefined;
  }
}
