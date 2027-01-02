import { rule } from "./motor";
import type { Host } from "./pueblos";

// The Church: where its missions ended up in this world, how it gets on with
// each caudillo and the chapels it was given a plot for. Its numbers live in
// reglas/iglesia.blood.

const HOUR = 3_600_000;
export const FAITHFUL = `CREATE TABLE IF NOT EXISTS mission (id INTEGER PRIMARY KEY, x INTEGER NOT NULL, y INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS faith (owner TEXT PRIMARY KEY, value INTEGER NOT NULL, at INTEGER NOT NULL, visit INTEGER NOT NULL, alms INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS chapel (town INTEGER PRIMARY KEY, owner TEXT NOT NULL, mission INTEGER NOT NULL, since INTEGER NOT NULL, done INTEGER NOT NULL);`;

/** What changes its opinion, in the order of the rules. */
const DEED = {
  alms: 1,
  levy: 5,
  plot: 2,
  remove: 3,
  sack: 4,
  visit: 0,
} as const;
const TERM = { alms: 1, build: 2, visit: 0 } as const;
const RUINS = 2;
/** How far from its place a mission may have to move, and the room it leaves
 * around the camps of the nations and the other missions. */
const ASIDE = 24;
const ROOM = 3;

interface Place {
  x: number;
  y: number;
}
export interface Mission extends Place {
  /** Whether those who live there are Guaraní, who go to the towns around. */
  guarani: boolean;
  id: number;
  /** Whether somebody lives there. */
  open: boolean;
}
export interface Faith {
  /** Until when it does not take alms, or count a visit, again. */
  alms: number;
  at: number;
  owner: string;
  value: number;
  visit: number;
}
export interface Chapel {
  done: number;
  mission: number;
  owner: string;
  since: number;
  town: number;
}

const apart = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.y - b.y);

/** How close a cell is to the way between the two camps of some people. */
function beside(spot: Place, [ax, ay, bx, by]: number[]) {
  const [dx, dy] = [bx - ax, by - ay];
  const long = dx * dx + dy * dy;
  const part = long ? ((spot.x - ax) * dx + (spot.y - ay) * dy) / long : 0;
  const t = Math.max(0, Math.min(1, part));
  return apart(spot, { x: ax + dx * t, y: ay + dy * t });
}

/** The closest cell to its historic place where a mission fits. The same world
 * always gives the same answer, before and after the revision of 2027. */
export function settleDown(
  [cx, cy]: [number, number],
  taken: (x: number, y: number) => boolean,
  others: Place[]
): Place | undefined {
  const camps = Array.from({ length: rule(91, 1) }, (_, c) =>
    [1, 2, 3, 4].map((what) => rule(92, c, what))
  );
  const around: [far: number, x: number, y: number][] = [];
  for (let y = cy - ASIDE; y <= cy + ASIDE; y++) {
    for (let x = cx - ASIDE; x <= cx + ASIDE; x++) {
      around.push([(x - cx) ** 2 + (y - cy) ** 2, x, y]);
    }
  }
  around.sort((a, b) => a[0] - b[0] || a[2] - b[2] || a[1] - b[1]);
  const city = (x: number, y: number) =>
    Array.from({ length: 9 }).some(
      (_, n) => rule(14, x + (n % 3) - 1, y + Math.floor(n / 3) - 1) > 0
    );
  for (const [, x, y] of around) {
    if (
      x > 0 &&
      y > 0 &&
      rule(13, x, y) % 32 > 0 &&
      !rule(15, x, y, 1) &&
      !city(x, y) &&
      !taken(x, y) &&
      camps.every((way) => beside({ x, y }, way) > ROOM) &&
      others.every((o) => apart(o, { x, y }) > ROOM)
    ) {
      return { x, y };
    }
  }
}

export class Church {
  private readonly host: Host;
  private readonly known = new Map<string, Faith>();
  private built: Map<number, Chapel> | undefined;
  missions: Mission[] = [];

  constructor(host: Host) {
    this.host = host;
  }

  /** Milliseconds of one of the terms, which the rules give in hours. */
  term(which: keyof typeof TERM) {
    return Math.round((rule(149, TERM[which]) * HOUR) / this.host.haste);
  }

  /** Once for each world every mission finds its place, and never leaves it. */
  begin(taken: () => (x: number, y: number) => boolean) {
    let spots = this.host.rows<Place & { id: number }>(
      "SELECT * FROM mission ORDER BY id"
    );
    if (!spots.length) {
      const busy = taken();
      for (let id = 1; id <= rule(140); id++) {
        const spot = settleDown(
          [rule(141, id, 0), rule(141, id, 1)],
          busy,
          spots
        );
        if (spot) {
          spots = [...spots, { id, ...spot }];
          this.host.write(
            "INSERT INTO mission (id,x,y) VALUES (?,?,?)",
            id,
            spot.x,
            spot.y
          );
        }
      }
    }
    this.missions = spots.map((s) => ({
      ...s,
      guarani: rule(141, s.id, 3) > 0,
      open: rule(141, s.id, 2) < RUINS,
    }));
    this.drop();
  }

  /** What was undone must not be remembered. */
  drop() {
    this.known.clear();
    this.built = undefined;
  }

  at(x: number, y: number) {
    return this.missions.find((m) => m.x === x && m.y === y);
  }

  /** The mission on a cell or right next to it. */
  near(x: number, y: number) {
    return this.missions.find(
      (m) => Math.abs(m.x - x) <= 1 && Math.abs(m.y - y) <= 1
    );
  }

  /** The closest one with somebody in it. Everybody has heard of it. */
  closest(towns: Place[], among = this.missions) {
    const far = (m: Mission) => Math.min(...towns.map((t) => apart(t, m)));
    return towns.length
      ? among.filter((m) => m.open).sort((a, b) => far(a) - far(b))[0]
      : undefined;
  }

  // How it gets on with somebody ----------------------------------------------

  faith(owner: string, now: number): Faith {
    let faith = this.known.get(owner);
    if (!faith) {
      [faith] = this.host.rows<Faith>(
        "SELECT * FROM faith WHERE owner=?",
        owner
      );
      faith ??= { alms: 0, at: now, owner, value: rule(145), visit: 0 };
      if (this.known.size > 500) {
        this.known.clear();
      }
      this.known.set(owner, faith);
    }
    const hours = ((now - faith.at) * this.host.haste) / HOUR;
    return { ...faith, value: rule(144, faith.value, Math.max(0, hours)) };
  }

  private deed(
    owner: string,
    kind: keyof typeof DEED,
    now: number,
    more: Partial<Faith> = {}
  ) {
    this.host.renamed?.(owner, now);
    const before = this.faith(owner, now);
    const value = rule(142, before.value, DEED[kind]);
    const faith = { ...before, ...more, at: now, value };
    this.known.set(owner, faith);
    this.host.write(
      "INSERT INTO faith (owner,value,at,visit,alms) VALUES (?1,?2,?3,?4,?5) ON CONFLICT(owner) DO UPDATE SET value=?2, at=?3, visit=?4, alms=?5",
      owner,
      value,
      now,
      faith.visit,
      faith.alms
    );
    // Whether this is what made it ask for a plot.
    return { asks: before.value < rule(146) && value >= rule(146), value };
  }

  /** A chasqui has been there. Going every hour does not count more. */
  visited(owner: string, now: number) {
    if (this.faith(owner, now).visit > now) {
      return;
    }
    return this.deed(owner, "visit", now, { visit: now + this.term("visit") });
  }

  gave(owner: string, now: number) {
    return this.deed(owner, "alms", now, { alms: now + this.term("alms") });
  }

  sacked(owner: string, now: number) {
    this.deed(owner, "sack", now);
  }

  /** Somebody sent boys to the war. */
  levied(owner: string, now: number) {
    this.deed(owner, "levy", now);
  }

  // Chapels -------------------------------------------------------------------

  /** All of them. They are few and rarely change. */
  private chapels() {
    this.built ??= new Map(
      this.host.rows<Chapel>("SELECT * FROM chapel").map((c) => [c.town, c])
    );
    return this.built;
  }

  chapel(town: number) {
    return this.chapels().get(town);
  }

  chapelsOf(owner: string) {
    return [...this.chapels().values()].filter((c) => c.owner === owner);
  }

  raise(owner: string, town: number, mission: number, now: number) {
    const chapel = {
      done: now + this.term("build"),
      mission,
      owner,
      since: now,
      town,
    };
    this.chapels().set(town, chapel);
    this.host.write(
      "INSERT INTO chapel (town,owner,mission,since,done) VALUES (?,?,?,?,?)",
      town,
      owner,
      mission,
      now,
      chapel.done
    );
    this.deed(owner, "plot", now);
  }

  remove(owner: string, town: number, now: number) {
    // First what they think, so its town grows with the chapel until now.
    this.deed(owner, "remove", now);
    this.chapels().delete(town);
    this.host.write("DELETE FROM chapel WHERE town=?", town);
  }

  /** Its town is of somebody else from now on, or of nobody. What was still being
   * built is lost, and it helps the new one as much as they get on. */
  inherit(town: number, owner: string, now: number) {
    const chapel = this.chapel(town);
    if (!chapel) {
      return;
    }
    if (chapel.done > now) {
      this.lose(town);
      return;
    }
    this.chapels().set(town, { ...chapel, owner });
    this.host.write("UPDATE chapel SET owner=? WHERE town=?", owner, town);
  }

  /** Its town was left behind. Nobody thinks worse of anybody for that. */
  lose(town: number) {
    this.chapels().delete(town);
    this.host.write("DELETE FROM chapel WHERE town=?", town);
  }

  stands(town: number, now: number) {
    return (this.chapel(town)?.done ?? Number.POSITIVE_INFINITY) <= now;
  }

  /** Whether a town has a chapel that still wants to help its caudillo. */
  helps(town: number, now: number) {
    const chapel = this.chapel(town);
    return (
      chapel !== undefined &&
      chapel.done <= now &&
      this.faith(chapel.owner, now).value >= rule(146, 1)
    );
  }

  /** The part of the usual time that a wounded caudillo needs in a town. */
  healing(town: number, now: number) {
    return this.helps(town, now) ? rule(150, 0) : 1;
  }

  /** How much earlier a raid is known about, in milliseconds. */
  warning(town: number, now: number) {
    const hours = this.helps(town, now) ? rule(150, 2) : 0;
    return Math.round((hours * HOUR) / this.host.haste);
  }

  /** Chapels of each faction around a city. */
  influence(
    city: Place,
    towns: { faction: number; id: number; x: number; y: number }[],
    now: number
  ) {
    const count = [0, 0, 0, 0, 0];
    for (const town of towns) {
      if (
        town.faction >= 0 &&
        this.stands(town.id, now) &&
        apart(city, town) <= rule(151)
      ) {
        count[town.faction] += 1;
      }
    }
    return count;
  }

  forget(owner: string) {
    this.host.write("DELETE FROM faith WHERE owner=?", owner);
    this.host.write("DELETE FROM chapel WHERE owner=?", owner);
    this.drop();
  }

  /** What a caudillo knows about it. */
  view(owner: string, towns: Place[], known: number[], now: number) {
    const { alms, value, visit } = this.faith(owner, now);
    return {
      alms,
      capillas: Object.fromEntries(
        this.chapelsOf(owner).map(({ done, mission, since, town }) => [
          town,
          { done, mision: mission, since },
        ])
      ),
      cerca: this.closest(towns)?.id,
      misiones: this.missions
        .filter(({ id }) => known.includes(id))
        .map(({ id, x, y }) => ({ id, x, y })),
      value,
      visit,
    };
  }
}
