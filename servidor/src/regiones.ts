import {
  type Armoury,
  AT_EASE,
  IMPORTS,
  type Wares,
} from "../../reglas/generos.js";
import {
  chapterOf,
  cheaperWith,
  helpFor,
  helpWith,
  isMetropolis,
  timeOf,
} from "../../reglas/metropolis.js";
import { arms, type Depot, outfitting, unasked } from "./generos";
import { rule } from "./motor";
import type { Host } from "./pueblos";

// What where a town stands does for it: how far its port is, whether ships get
// there today and which great city is next to it. Only two things are stored:
// when each caudillo arrived, and the ways to the ports.

const HOUR = 3_600_000;
const GOLD = 2;
/** Cities where ships from overseas arrive: see PORTS in reglas/sitio.blood. */
const OVERSEAS = 2;
const LAST_CITY = 36;
let ports: number[] | undefined;
const portsOf = () => {
  ports ??= Array.from({ length: LAST_CITY }, (_, n) => n + 1).filter(
    (city) => rule(563, city) === OVERSEAS
  );
  return ports;
};
/** The roads as they were when a way was measured. Raise it when the ground, the
 * roads or what carts pay for them change, and all of them are measured again. */
export const SURVEY = 1;
/** Towns whose way to a port is at hand. */
const MANY = 3000;
const NO_HELP = { city: 0, kind: 0, most: 0, part: 0 };

interface Place {
  x: number;
  y: number;
}
interface Settled extends Place {
  owner: string | null;
}
type Spot = [x: number, y: number];
/** A port, and what the road to it costs. */
interface Way {
  cells: number;
  city: number;
}
/** How a town gets its arms, and where from. */
export interface Supply extends Armoury {
  /** Whether no ships get to the port that it uses. */
  blocked: boolean;
  /** Cells of road up to the port. */
  cells: number;
  /** Until when nobody is asked for anything. */
  free: number;
  port: number;
}
export interface Land extends Pick<Host, "haste" | "rows" | "write"> {
  /** Chapters of the season that have begun. */
  chapters: (now: number) => number;
  /** What a city thinks of somebody. */
  fame: (owner: string, city: number, now: number) => number;
  /** What the way between two cells costs: see haulage in mundo.ts. */
  haulage: (from: Spot, to: Spot) => number;
  /** Since when all of this counts, or nothing while it does not. */
  reformed: (now: number) => number | undefined;
}

const seat = (city: number): Spot => [rule(22, city, 0), rule(22, city, 1)];

export class Regions {
  private readonly land: Land;
  private readonly ways = new Map<string, Way[]>();
  private readonly arrivals = new Map<string, number>();

  constructor(land: Land) {
    this.land = land;
  }

  /** What was undone must not be remembered. Roads do not change because of it. */
  drop() {
    this.arrivals.clear();
  }

  /** The chapter of now, as the great cities count them, or nothing while they
   * are like all the others. */
  chapter(now: number) {
    return this.land.reformed(now) === undefined
      ? undefined
      : chapterOf(this.land.chapters(now));
  }

  /** Whether a city is one of those that nobody attacks or rules. */
  isGreat(city: number, now: number) {
    return (
      city > 0 &&
      this.land.reformed(now) !== undefined &&
      isMetropolis(rule, city)
    );
  }

  /** Whether a city trades now, which they all do but for a great one that the
   * war has shut. */
  isOpen(city: number, now: number) {
    const chapter = this.chapter(now);
    return chapter === undefined || rule(655, city, chapter) === 1;
  }

  /** And whether animals change hands there, and there may be a fair. */
  hasDroves(city: number, now: number) {
    const chapter = this.chapter(now);
    return chapter === undefined || rule(656, city, chapter) === 1;
  }

  /** Somebody begins. Those who were here before all of this have no date: their
   * week is counted from that day. */
  welcome(owner: string, now: number) {
    if (this.land.reformed(now) === undefined) {
      return;
    }
    this.arrivals.delete(owner);
    this.land.write(
      "INSERT INTO llegada (owner,at) VALUES (?1,?2) ON CONFLICT(owner) DO UPDATE SET at=?2",
      owner,
      now
    );
  }

  forget(owner: string) {
    this.arrivals.delete(owner);
    this.land.write("DELETE FROM llegada WHERE owner=?", owner);
  }

  private arrival(owner: string) {
    let at = this.arrivals.get(owner);
    if (at === undefined) {
      at =
        this.land.rows<{ at: number }>(
          "SELECT at FROM llegada WHERE owner=?",
          owner
        )[0]?.at ?? 0;
      if (this.arrivals.size > MANY) {
        this.arrivals.clear();
      }
      this.arrivals.set(owner, at);
    }
    return at;
  }

  /** Until when nobody asks somebody for clothes or for what comes from
   * overseas: a week from when it all began, or from when they arrived. */
  freeUntil(owner: string | null, now: number) {
    const since = this.land.reformed(now);
    return since === undefined || !owner
      ? Number.POSITIVE_INFINITY
      : Math.max(since, this.arrival(owner)) +
          Math.round((unasked() * 24 * HOUR) / this.land.haste);
  }

  /** The ports from the closest one, by the road that carts take, with what
   * the way costs. To look for them takes a while, so each place does it once and
   * it is kept. Neither a blockade nor snow changes it: those only say which of
   * them is used, and that is looked up every time. */
  private ports({ x, y }: Place) {
    const key = `${x},${y}`;
    let near = this.ways.get(key);
    if (!near) {
      near = this.surveyed(key) ?? this.measure(key, [x, y]);
      if (this.ways.size > MANY) {
        this.ways.clear();
      }
      this.ways.set(key, near);
    }
    return near;
  }

  private surveyed(place: string) {
    const [row] = this.land.rows<{ near: string }>(
      "SELECT near FROM puerto WHERE place=? AND survey=?",
      place,
      SURVEY
    );
    return row && (JSON.parse(row.near) as Way[]);
  }

  private measure(place: string, from: Spot) {
    const near = portsOf()
      .map((city) => ({
        cells: this.land.haulage(from, seat(city)),
        city,
      }))
      .sort((a, b) => a.cells - b.cells);
    this.land.write(
      "INSERT INTO puerto (place,survey,near) VALUES (?1,?2,?3) ON CONFLICT(place) DO UPDATE SET survey=?2, near=?3",
      place,
      SURVEY,
      JSON.stringify(near)
    );
    return near;
  }

  /** Which port a place uses today: the closest one, or while it is blocked, the
   * closest that is open. */
  private port(place: Place, chapter: number) {
    const near = this.ports(place);
    const open = near.find(({ city }) =>
      timeOf(rule, city, chapter).sells.includes(IMPORTS)
    );
    return { ...(open ?? near[0]), blocked: open !== near[0] };
  }

  /** How a town gets arms and clothes today. */
  supply(town: Settled, now: number): Supply | undefined {
    const chapter = this.chapter(now);
    if (chapter === undefined) {
      return;
    }
    const { blocked, cells, city: port } = this.port(town, chapter);
    return {
      blocked,
      cells,
      far: rule(634, cells, Number(blocked)),
      free: this.freeUntil(town.owner, now),
      port,
      shame: rule(635, Number(blocked)),
    };
  }

  /** The same, as far as what it pays: nothing in the first days. */
  armoury(town: Settled, now: number): Armoury {
    return now < this.freeUntil(town.owner, now)
      ? AT_EASE
      : (this.supply(town, now) ?? AT_EASE);
  }

  /** The great city close to a town, and how much it helps with what. */
  help(town: Settled, now: number) {
    const chapter = this.chapter(now);
    const { owner } = town;
    return chapter === undefined || !owner
      ? NO_HELP
      : helpFor(rule, town, chapter, (city) =>
          this.land.fame(owner, city, now)
        );
  }

  /** How much it helps with one thing. */
  helps(town: Settled, perk: number, now: number) {
    return helpWith(rule, this.help(town, now), perk);
  }

  /** What some soldiers cost in a town: the goods, cheaper by a great city or
   * with the gold for what is missing, and the wares that they take. This is the
   * only place where being far from a port makes arms dearer. Those who
   * were already soldiers have something to wear, and a rifle that somebody
   * brought back from the road spares its gold and what it costs to bring. */
  recruits(
    town: Settled & { wares: Depot },
    what: number,
    price: number[],
    {
      count,
      dressed,
      rifles = 0,
    }: { count: number; dressed?: boolean; rifles?: number },
    now: number
  ): { price: number[]; wares: Wares } {
    const help = this.help(town, now);
    const less = Math.max(
      0,
      ...cheaperWith(rule, what, rule(670, what)).map((perk) =>
        helpWith(rule, help, perk)
      )
    );
    const whole = price.map((v) => Math.ceil(v * count * (1 - less) - 1e-6));
    const goods = [...whole];
    goods[GOLD] = Math.ceil(price[GOLD] * (count - rifles) * (1 - less) - 1e-6);
    const kit = outfitting(
      town,
      {
        cloth: dressed ? 0 : rule(682, what) * count,
        imports: arms(what) * count,
        owned: arms(what) * rifles,
        price: whole.reduce((a, b) => a + b, 0),
      },
      this.armoury(town, now)
    );
    goods[GOLD] += kit.gold;
    return { price: goods, wares: kit.wares };
  }

  /** And what an improvement of the smithy does. */
  refit(
    town: Settled & { wares: Depot },
    price: number[],
    level: number,
    now: number
  ): { price: number[]; wares: Wares } {
    const kit = outfitting(
      town,
      { imports: rule(637, level), price: price.reduce((a, b) => a + b, 0) },
      this.armoury(town, now)
    );
    const goods = [...price];
    goods[GOLD] += kit.gold;
    return { price: goods, wares: kit.wares };
  }
}
