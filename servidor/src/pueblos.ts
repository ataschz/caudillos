import { type Moving, travel, WARRIORS, whereabouts } from "./camino";
import { rule } from "./motor";
import type { Eye, Memory } from "./niebla";

// The indigenous nations: where they are, how they stand with each caudillo and
// what can be agreed with them. Their numbers live in reglas/pueblos.blood.

const HOUR = 3_600_000;
/** Signs what is about the whole world and not about a caudillo. */
const WORLD = "~";
export const BOND =
  "CREATE TABLE IF NOT EXISTS bond (owner TEXT NOT NULL, nation INTEGER NOT NULL, base INTEGER NOT NULL, value INTEGER NOT NULL, at INTEGER NOT NULL, until INTEGER NOT NULL, gift INTEGER NOT NULL, swap INTEGER NOT NULL, spears INTEGER NOT NULL, PRIMARY KEY (owner, nation));";

/** What can be done to a nation, in the order of the rules. What their dead
 * weigh depends on how many they are. */
export const DEED = {
  break: 9,
  chase: 8,
  gift: 0,
  mourn: -1,
  post: 7,
  renew: 2,
  swap: 3,
  toll: 4,
  town: 6,
  treaty: 1,
  visit: 5,
} as const;
const TERM = {
  back: 2,
  gather: 0,
  gift: 4,
  renew: 7,
  ride: 1,
  spears: 6,
  swap: 5,
  treaty: 3,
  truce: 8,
} as const;
const REACH = { contact: 1, news: 2, raid: 0, visit: 3 } as const;
export const FAITH = { news: 2, spears: 3, swap: 1, treaty: 0 } as const;

const PEOPLE = [
  "",
  "ranquel",
  "de Salinas Grandes",
  "pampa",
  "pehuenche",
  "mapuche",
  "manzanero",
  "tehuelche",
  "moqoit",
  "qom",
  "abipón",
  "wichí",
  "pilagá",
  "ava guaraní",
  "charrúa",
  "kaingang",
];
export const NATIONS = PEOPLE.length - 1;

/** Warriors sign with their nation and the camp they left. */
const MARK = /^~p(\d+)\.(\d+)$/;
export const warriors = (nation: number, camp: number) => `~p${nation}.${camp}`;
export function nationOf(id: string | null | undefined) {
  const [, nation, camp] = MARK.exec(id ?? "") ?? [];
  return nation ? { camp: Number(camp), nation: Number(nation) } : undefined;
}
export const raidName = (nation: number) => `Malón ${PEOPLE[nation]}`;

export interface Bond {
  at: number;
  base: number;
  gift: number;
  nation: number;
  owner: string;
  spears: number;
  swap: number;
  until: number;
  value: number;
}
export interface Camp {
  id: number;
  nation: number;
  settled: boolean;
  x: number;
  y: number;
}
interface Place {
  x: number;
  y: number;
}
/** Somebody who may see warriors go by, and what to call them. */
export interface Watcher extends Place {
  /** Whether they can be counted from there. */
  counts: boolean;
  far: number;
  kind: "aliado" | "mangrullo" | "marcha" | "puesto" | "pueblo";
  name: string;
}
/** What the nations need from the world. */
export interface Host {
  /** Before somebody is respected more or less. The town where they live feels
   * it. */
  famed?: (owner: string, now: number) => void;
  haste: number;
  /** Before somebody is thought of in another way. What went by until then went
   * by with their old name. */
  renamed?: (owner: string, now: number) => void;
  rows: <T>(query: string, ...values: (null | number | string)[]) => T[];
  write: (query: string, ...values: (null | number | string)[]) => void;
}

const apart = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.y - b.y);
export const homeland = (x: number, y: number) => rule(90, x, y);

/** The last time that somebody saw a march go by, if they have. */
export function sighted(
  march: Moving,
  watchers: (Watcher & { march?: Moving })[],
  now: number
) {
  const end = Math.min(now, march.arrive);
  const step = Math.max(1, (march.arrive - march.depart) / 60);
  for (let t = end; t >= march.depart; t -= step) {
    const spot = whereabouts(march, t);
    const by = watchers
      .filter((w) => {
        if (w.march && !(w.march.depart <= t && t <= w.march.arrive)) {
          return false;
        }
        return apart(w.march ? whereabouts(w.march, t) : w, spot) <= w.far;
      })
      .sort((a, b) => Number(b.counts) - Number(a.counts))[0];
    if (by) {
      const { counts, kind, name } = by;
      const round = (n: number) => Number(n.toFixed(1));
      return {
        at: Math.round(t),
        by: { kind, name },
        counts,
        x: round(spot.x),
        y: round(spot.y),
      };
    }
  }
}

/** Where riders can cut off somebody who is on their way home, and when. */
export function cutOff(
  prey: Moving,
  from: Place,
  /** Milliseconds for each cell of open ground. */
  pace: number,
  now: number,
  who: number
) {
  const lasts = prey.arrive - now;
  for (let n = 1; n <= 12; n++) {
    const t = now + (lasts * n) / 13;
    const spot = whereabouts(prey, t);
    const [x, y] = [Math.round(spot.x), Math.round(spot.y)];
    // Most of them are discarded without looking for a way.
    if (now + apart({ x, y }, from) * 0.7 * pace > t) {
      continue;
    }
    const { cost } = travel([from.x, from.y], [x, y], { who });
    if (cost && now + cost * pace <= t) {
      return { cost, t, x, y };
    }
  }
}

export class Peoples {
  private readonly host: Host;
  private readonly known = new Map<string, Map<number, Bond>>();
  /** When they came into a world that was already going on, or 0. */
  since = 0;

  constructor(host: Host) {
    this.host = host;
  }

  /** Milliseconds of one of the terms, which the rules give in hours. */
  term(which: keyof typeof TERM) {
    return Math.round((rule(106, TERM[which]) * HOUR) / this.host.haste);
  }

  /** Once for each world. Those who were already playing get some days to learn
   * who lives next to them. */
  begin(now: number) {
    const [mark] = this.host.rows<{ at: number }>(
      "SELECT at FROM bond WHERE owner=? AND nation=0",
      WORLD
    );
    if (mark) {
      this.since = mark.at;
      return;
    }
    const [{ n }] = this.host.rows<{ n: number }>(
      "SELECT COUNT(*) AS n FROM player"
    );
    this.since = n ? now : 0;
    this.host.write(
      "INSERT INTO bond (owner,nation,base,value,at,until,gift,swap,spears) VALUES (?,0,0,0,?,0,0,0,0)",
      WORLD,
      this.since
    );
  }

  /** Whether it is too soon for a raid in a world from before. */
  truce(now: number) {
    return now < this.since + this.term("truce");
  }

  camp(id: number, now: number): Camp {
    const hour = (now * this.host.haste) / HOUR;
    return {
      id,
      nation: rule(92, id, 0),
      settled: rule(92, id, 5) > 0,
      x: rule(93, id, hour, 0),
      y: rule(93, id, hour, 1),
    };
  }

  camps(now: number) {
    return Array.from({ length: rule(91, 1) }, (_, id) => this.camp(id, now));
  }

  forget(owner: string) {
    this.host.write("DELETE FROM bond WHERE owner=?", owner);
    this.known.delete(owner);
  }

  private bonds(owner: string) {
    let bonds = this.known.get(owner);
    if (!bonds) {
      bonds = new Map(
        this.host
          .rows<Bond>("SELECT * FROM bond WHERE owner=?", owner)
          .map((b) => [b.nation, b])
      );
      if (this.known.size > 500) {
        this.known.clear();
      }
      this.known.set(owner, bonds);
    }
    return bonds;
  }

  /** What was undone must not be remembered. */
  drop() {
    this.known.clear();
  }

  /** How a nation stands with a caudillo at this moment. */
  bond(owner: string, faction: number, nation: number, now: number): Bond {
    const base = rule(95, nation, faction);
    const bond = this.bonds(owner).get(nation) ?? {
      at: now,
      base,
      gift: 0,
      nation,
      owner,
      spears: 0,
      swap: 0,
      until: 0,
      value: base,
    };
    return { ...bond, value: this.now(bond, now) };
  }

  private now({ at, base, value }: Bond, now: number) {
    return rule(109, value, base, ((now - at) * this.host.haste) / HOUR);
  }

  private keep(bond: Bond) {
    this.bonds(bond.owner).set(bond.nation, bond);
    this.host.write(
      "INSERT INTO bond (owner,nation,base,value,at,until,gift,swap,spears) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9) ON CONFLICT(owner,nation) DO UPDATE SET value=?4, at=?5, until=?6, gift=?7, swap=?8, spears=?9",
      bond.owner,
      bond.nation,
      bond.base,
      bond.value,
      bond.at,
      bond.until,
      bond.gift,
      bond.swap,
      bond.spears
    );
  }

  /** Changes what a nation thinks of somebody, and what the others hear. */
  private deed(
    { faction, id }: { faction: number; id: string },
    nation: number,
    kind: keyof typeof DEED,
    now: number,
    more: Partial<Bond> = {},
    delta = rule(97, DEED[kind])
  ) {
    this.host.renamed?.(id, now);
    const bond = this.bond(id, faction, nation, now);
    const value = Math.max(-100, Math.min(100, bond.value + delta));
    // A point that was about to fade does not start its twelve hours again.
    this.keep({ ...bond, ...more, at: now, value });
    for (let other = 1; other <= NATIONS; other++) {
      const echo = other === nation ? 0 : rule(98, delta, nation, other);
      if (echo) {
        const theirs = this.bond(id, faction, other, now);
        const heard = Math.max(-100, Math.min(100, theirs.value + echo));
        this.keep({ ...theirs, at: now, value: heard });
      }
    }
    return value;
  }

  /** What each nation that knows somebody thinks of them, and where it began. */
  opinions(owner: string, now: number) {
    return [...this.bonds(owner).values()].map((b) => ({
      base: b.base,
      value: this.now(b, now),
    }));
  }

  treatyEnd(owner: string, nation: number) {
    return this.bonds(owner).get(nation)?.until ?? 0;
  }

  hasTreaty(owner: string, nation: number, now: number) {
    return this.treatyEnd(owner, nation) > now;
  }

  // What each of them does ------------------------------------------------------

  given(who: { faction: number; id: string }, nation: number, now: number) {
    this.deed(who, nation, "gift", now, { gift: now + this.term("gift") });
  }

  agreed(who: { faction: number; id: string }, nation: number, now: number) {
    const { until } = this.bond(who.id, who.faction, nation, now);
    const kind = until > now ? "renew" : "treaty";
    this.deed(who, nation, kind, now, {
      until: Math.max(now, until) + this.term("treaty"),
    });
  }

  bartered(who: { faction: number; id: string }, nation: number, now: number) {
    this.deed(who, nation, "swap", now, { swap: now + this.term("swap") });
  }

  called(who: { faction: number; id: string }, nation: number, now: number) {
    const bond = this.bond(who.id, who.faction, nation, now);
    this.keep({ ...bond, at: now, spears: now + this.term("spears") });
  }

  /** Some of those they sent do not come back. */
  mourned(
    who: { faction: number; id: string },
    nation: number,
    fallen: number,
    now: number
  ) {
    this.deed(who, nation, "mourn", now, {}, rule(402, fallen));
  }

  paidOff(who: { faction: number; id: string }, nation: number, now: number) {
    this.deed(who, nation, "toll", now);
  }

  visited(who: { faction: number; id: string }, nation: number, now: number) {
    this.deed(who, nation, "visit", now);
  }

  chased(who: { faction: number; id: string }, nation: number, now: number) {
    this.deed(who, nation, "chase", now);
  }

  /** Somebody settles where a nation lives. A treaty does not survive it. */
  trespass(
    who: { faction: number; id: string },
    { x, y }: Place,
    kind: "post" | "town",
    now: number
  ) {
    const nation = homeland(x, y);
    if (!nation) {
      return;
    }
    const broken = this.hasTreaty(who.id, nation, now);
    this.deed(who, nation, kind, now);
    if (broken) {
      this.deed(who, nation, "break", now, { until: now });
    }
    return { broken, nation };
  }

  // Who comes and why ----------------------------------------------------------

  private close(town: Place, reach: keyof typeof REACH, now: number) {
    const far = rule(107, REACH[reach]);
    return this.camps(now)
      .map((camp) => ({ camp, far: apart(camp, town) }))
      .filter((c) => c.far <= far);
  }

  /** The camp whose warriors set out, "peace" if those who live near would
   * rather not, or nothing if nobody lives near enough. */
  muster(
    { faction, id }: { faction: number; id: string },
    town: Place,
    now: number,
    [first, second]: [number, number] = [Math.random(), Math.random()]
  ): Camp | "peace" | undefined {
    const near = this.close(town, "raid", now).filter(
      ({ camp }) => rule(94, camp.nation, 0) > 0
    );
    const ready = near.map(({ camp, far }) => {
      const { until, value } = this.bond(id, faction, camp.nation, now);
      const will = rule(100, camp.nation, value, Number(until > now));
      return { camp, weight: will / (8 + far), will };
    });
    if (!ready.some(({ camp }) => rule(94, camp.nation, 0) > 1)) {
      const angry = ready.some(({ will }) => will > 0);
      if (!angry) {
        return;
      }
    }
    const most = Math.max(...ready.map((r) => r.will));
    if (first >= most) {
      return "peace";
    }
    let luck = second * ready.reduce((a, { weight }) => a + weight, 0);
    for (const { camp, weight } of ready) {
      luck -= weight;
      if (weight && luck < 0) {
        return camp;
      }
    }
    return ready.find(({ weight }) => weight)?.camp;
  }

  /** Somebody who comes in peace, if a nation nearby has no quarrel. */
  visitor(
    { faction, id }: { faction: number; id: string },
    town: Place,
    now: number
  ) {
    const friends = this.close(town, "visit", now).filter(
      ({ camp }) =>
        this.bond(id, faction, camp.nation, now).value >= rule(108, FAITH.swap)
    );
    return friends[Math.floor(Math.random() * friends.length)]?.camp;
  }

  /** The way warriors take, and when they leave and arrive. */
  sally(camp: Camp, town: Place, warning: number, now: number) {
    const [fx, fy] = [Math.round(camp.x), Math.round(camp.y)];
    const { cost, route } = travel([fx, fy], [town.x, town.y], {
      who: WARRIORS,
    });
    const least = (cost * rule(111, 0) * 1000) / this.host.haste;
    const depart = now + this.term("gather");
    const arrive = Math.round(
      Math.max(now + warning, depart + Math.max(this.term("ride"), least))
    );
    return { arrive, depart: Math.round(depart), fx, fy, route };
  }

  /** The way back, slower with the cattle in front. The camp may have moved. */
  homeward(camp: number, from: Place, now: number) {
    const spot = this.camp(camp, now + this.term("back"));
    const [x, y] = [Math.round(spot.x), Math.round(spot.y)];
    const { cost, route } = travel([from.x, from.y], [x, y], {
      who: WARRIORS,
    });
    const lasts = Math.max(
      this.term("back"),
      (cost * rule(111, 1) * 1000) / this.host.haste
    );
    return { arrive: Math.round(now + lasts), route, x, y };
  }

  // What a caudillo knows --------------------------------------------------------

  /** Allies tell what goes on around their camps. */
  watchers(owner: string, now: number): Watcher[] {
    const allies = [...this.bonds(owner).values()].filter(
      (b) => b.until > now && this.now(b, now) >= rule(108, FAITH.news)
    );
    return allies.flatMap(({ nation }) =>
      this.camps(now)
        .filter((c) => c.nation === nation)
        .map(({ x, y }) => ({
          counts: true,
          far: rule(107, REACH.news),
          kind: "aliado" as const,
          name: String(nation),
          x,
          y,
        }))
    );
  }

  eyes(owner: string, now: number): Eye[] {
    return this.watchers(owner, now).map(({ far, x, y }) => [x, y, far]);
  }

  /** Whether somebody can send word to a nation: one of its camps is near a
   * town, or they know where one is. */
  contact(nation: number, towns: Place[], mind: Memory, now: number) {
    const far = rule(107, REACH.contact);
    return this.camps(now).some(
      (camp) =>
        camp.nation === nation &&
        (mind.camps?.[camp.id] || towns.some((t) => apart(t, camp) <= far))
    );
  }

  view(
    { faction, id }: { faction: number; id: string },
    towns: Place[],
    mind: Memory,
    now: number
  ) {
    return Array.from({ length: NATIONS }, (_, n) => n + 1).flatMap(
      (nation) => {
        const near = this.contact(nation, towns, mind, now);
        if (!(near || this.bonds(id).has(nation))) {
          return [];
        }
        const { gift, spears, swap, until, value } = this.bond(
          id,
          faction,
          nation,
          now
        );
        return [{ gift, id: nation, near, spears, swap, until, value }];
      }
    );
  }
}
