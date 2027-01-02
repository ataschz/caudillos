import {
  GUNS,
  isMetropolis,
  MULES,
  SALES,
  timeOf,
} from "../../reglas/metropolis.js";
import type { Report } from "../../reglas/partes.js";
import type { Fortune } from "./ciudades";
import {
  type Drove,
  drove,
  type Herd,
  HORSE,
  lendHerd,
  MULE,
  wholeLoad,
  worthOf,
} from "./establo";
import type { Depot } from "./generos";
import { rule } from "./motor";
import type { Manner } from "./peaje";
import type { Host } from "./pueblos";
import { type Choice, WARNED, WAY, type Way } from "./rutas";

// Trade with the historic cities: how well each caudillo is known in them, what
// their carts change there, the houses they open and what the ruler of a city
// charges. Its numbers live in reglas/comercio.blood.

const HOUR = 3_600_000;
/** `fama` is how well somebody is known in a city, `casa` a trading house,
 * `fisco` what its ruler decided, which only counts while they rule it, and
 * `arreos` the animals that a city still sells to somebody today. */
export const TRADING = `CREATE TABLE IF NOT EXISTS fama (owner TEXT NOT NULL, city INTEGER NOT NULL, value REAL NOT NULL, peak REAL NOT NULL, at INTEGER NOT NULL, room REAL NOT NULL, aid REAL NOT NULL, PRIMARY KEY (owner, city));
CREATE TABLE IF NOT EXISTS casa (id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL, city INTEGER NOT NULL, tier INTEGER NOT NULL, done INTEGER NOT NULL, told INTEGER NOT NULL, stock REAL NOT NULL, at INTEGER NOT NULL, town INTEGER NOT NULL, every INTEGER NOT NULL, next INTEGER NOT NULL, pass TEXT NOT NULL, ${WAY}, ${WARNED}, why TEXT NOT NULL, seen INTEGER NOT NULL, took INTEGER NOT NULL, paid INTEGER NOT NULL, shut INTEGER NOT NULL, ruler TEXT NOT NULL, UNIQUE (owner, city));
CREATE TABLE IF NOT EXISTS fisco (city INTEGER PRIMARY KEY, owner TEXT NOT NULL, tax INTEGER NOT NULL, got INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS arreos (owner TEXT NOT NULL, city INTEGER NOT NULL, room REAL NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (owner, city));`;

/** Terms of a house, in the order of the rules. */
const [BUILD, FILL, NOTICE, BACK, TOP_TAX, TAX] = [0, 1, 2, 3, 4, 5];
/** What harms the name of somebody. */
const [ATTACK, SACK] = [0, 1];
const TRUSTED = 2;
const GOODS = 5;
const GOLD = 2;
const SHOP = 9;
/** Hours between two carts that go on their own. */
const EVERY = [4, 6, 8, 12, 24];

interface Place {
  x: number;
  y: number;
}
/** What this needs to know about a settlement. */
export interface Market extends Place {
  city: number;
  herd: Herd;
  id: number;
  levels: number[];
  name: string;
  owner: string | null;
  res: number[];
  wares: Depot;
}
export interface Errand {
  /** The kind of animal it is about, if it is not about goods. */
  animal?: number;
  city: number;
  /** Goods that a great city takes for gold, and what those around another one
   * get besides. */
  extra?: number;
  gold?: boolean;
  /** Room kept in the carts that go for what a house has made. Those with
   * something to change have none. */
  hold?: number;
  /** Which of those it is about, and with what it is paid, if they buy it. */
  pay?: number;
  /** Gold for each one, agreed when they left, if they go to buy some. Of the
   * wares of a region, what is paid or given for each. */
  price?: number;
  ware?: number;
}
interface Fame {
  aid: number;
  at: number;
  city: number;
  owner: string;
  peak: number;
  room: number;
  value: number;
}
interface House {
  at: number;
  city: number;
  done: number;
  every: number;
  id: number;
  next: number;
  owner: string;
  paid: number;
  pass: Manner;
  ruler: string;
  /** When its carts were last there, what they took and what was charged. */
  seen: number;
  shut: number;
  stock: number;
  tier: number;
  told: number;
  took: number;
  town: number;
  /** Whether its owner was told that the carts take longer than that. */
  warned: number;
  way: Way;
  why: "" | "carretas" | "cerrada" | "demora" | "destino" | "lleno" | "poco";
}
interface Purse {
  city: number;
  got: number;
  owner: string;
  tax: number;
}
interface Someone {
  id: string;
  leader: { faction: number };
  user: string;
}
interface Cargo extends Errand {
  loot: number[];
  owner: string;
}
type Order = Record<string, unknown>;

/** What the world already knows how to do. */
export interface World<T extends Market> extends Host {
  cancelEscort: (run: string) => void;
  carts: (town: T) => number;
  /** The chapter of now, as the great cities count them, or nothing while they
   * are still like all the others. */
  chapter: (now: number) => number | undefined;
  /** What happened to a city, as long as it is remembered. */
  crises: (city: number) => Fortune[];
  /** When nobody trades any more. */
  end: () => number;
  /** Carts of a town that set out for a city. */
  escort: (owner: string, run: string) => number[] | undefined;
  /** Whether animals change hands in a city now. */
  hasDroves: (city: number, now: number) => boolean;
  /** Whether somebody helped in one of those. */
  helped: (event: number, owner: string) => boolean;
  /** How much a great city close to a town helps it with something. */
  helps: (town: T, perk: number, now: number) => number;
  /** Whether a city trades now: the war shuts some of the great ones. */
  isOpen: (city: number, now: number) => boolean;
  /** Whether the last carts of a schedule are still out. */
  isOut: (owner: string, run: string, city: number) => boolean;
  /** A city thinks of somebody in another way. */
  liked: (city: number, now: number) => void;
  /** Whether an army of somebody is on its way to a cell, or fighting there. */
  marching: (owner: string, spot: Place) => boolean;
  names: string[];
  note: (what: string, now: number) => void;
  /** Gold that is on its way to buy animals in a city. */
  offered: (owner: string, city: number) => { gold: number; price: number }[];
  pay: (town: T, price: number[]) => void;
  player: (id: string | null) => Someone | undefined;
  refuse: (why: string) => never;
  report: (owner: string, now: number, data: Report) => void;
  schedule: (town: T, run: string, escort: unknown, now: number) => boolean;
  send: (
    town: T,
    trade: Errand,
    loot: number[],
    trip: Drove & { auto?: boolean; run?: string } & Choice,
    now: number
  ) => void;
  settle: (town: T, now: number) => T;
  /** Carts of nobody's market that leave a city for a town. */
  ship: (from: Place, town: T, loot: number[], now: number) => void;
  space: (town: T) => number[];
  spaced: (hours: number) => number;
  stow: (town: T, load: number[]) => void;
  town: (id: number) => T | undefined;
  townAt: (x: number, y: number) => T | undefined;
  townsOf: (owner: string) => T[];
}

/** The tier of a house that nobody paid for. It counts neither for how many
 * somebody may have nor for what the next one takes. */
const GIFT = 0;
/** Carts that got there when the city no longer took what they brought. */
const CHANGED = "cambio" as const;
/** All that is kept here, each row with its owner. */
const TABLES = ["casa", "fama", "fisco", "arreos"];
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const only = (which: number, amount: number) =>
  Array.from({ length: GOODS }, (_, r) => (r === which ? amount : 0));
const whole = (n: unknown, max: number): n is number =>
  Number.isInteger(n) && (n as number) >= 0 && (n as number) <= max;
const spot = (city: number) => ({ x: rule(22, city, 0), y: rule(22, city, 1) });

export class Commerce<T extends Market> {
  private readonly world: World<T>;
  /** How well somebody is known everywhere. */
  private readonly known = new Map<string, Map<number, Fame>>();
  private built: Map<number, House> | undefined;
  private purses: Map<number, Purse> | undefined;
  /** The first thing to do about a house, or null if there is none. */
  private first: { id: number; t: number } | null | undefined;

  constructor(world: World<T>) {
    this.world = world;
  }

  /** What was undone must not be remembered. */
  drop() {
    this.known.clear();
    this.built = undefined;
    this.purses = undefined;
    this.first = undefined;
  }

  /** This may have been away for some time, while the world went on: nobody
   * keeps a house without an account, and what was late begins again today. */
  begin(now: number) {
    this.drop();
    const { rows, write } = this.world;
    for (const table of TABLES) {
      if (rows(`SELECT 1 FROM ${table} LIMIT 1`).length) {
        write(
          `DELETE FROM ${table} WHERE owner NOT IN (SELECT id FROM player)`
        );
      }
    }
    write(
      "UPDATE casa SET next=? WHERE next>0 AND next<?",
      now,
      now - this.world.spaced(1)
    );
  }

  private term(which: number) {
    return Math.round((rule(216, which) * HOUR) / this.world.haste);
  }

  /** After the last day everything stays as it was. */
  private clock(now: number) {
    return Math.min(now, this.world.end());
  }

  private over(now: number) {
    return now >= this.world.end();
  }

  private name(city: number) {
    return this.world.names[city - 1];
  }

  // How well they know somebody -------------------------------------------------

  private famous(owner: string) {
    let all = this.known.get(owner);
    if (!all) {
      all = new Map(
        this.world
          .rows<Fame>("SELECT * FROM fama WHERE owner=?", owner)
          .map((f) => [f.city, f])
      );
      if (this.known.size > 500) {
        this.known.clear();
      }
      this.known.set(owner, all);
      this.thank(owner);
    }
    return all;
  }

  private fame(owner: string, city: number, now: number): Fame {
    const at = this.clock(now);
    const old = this.famous(owner).get(city);
    if (!old) {
      const value = rule(202);
      return {
        aid: 0,
        at,
        city,
        owner,
        peak: value,
        room: rule(207, 1e9),
        value,
      };
    }
    const hours = Math.max(0, ((at - old.at) * this.world.haste) / HOUR);
    return {
      ...old,
      at: Math.max(at, old.at),
      room: rule(207, old.room, hours),
      value: rule(206, old.value, old.peak, hours),
    };
  }

  value(owner: string, city: number, now: number) {
    return this.fame(owner, city, now).value;
  }

  /** How each city that knows somebody thinks of them, and where it began. */
  opinions(owner: string, now: number) {
    return [...this.famous(owner).keys()].map((city) => ({
      base: rule(202),
      value: this.value(owner, city, now),
    }));
  }

  private keep(fame: Fame) {
    const { aid, at, city, owner, peak, room, value } = fame;
    // What a house has made until now was made at the old pace.
    const house = this.houseOf(owner, city);
    if (house) {
      this.tally(house, at);
    }
    this.famous(owner).set(city, fame);
    this.world.write(
      "INSERT INTO fama (owner,city,value,peak,at,room,aid) VALUES (?1,?2,?3,?4,?5,?6,?7) ON CONFLICT(owner,city) DO UPDATE SET value=?3, peak=?4, at=?5, room=?6, aid=?7",
      owner,
      city,
      value,
      peak,
      at,
      room,
      aid
    );
    this.world.liked(city, at);
  }

  /** Whoever ruled a city that nobody rules any more stays as a neighbour of
   * note, with a house that costs them nothing. */
  honour(owner: string, city: number, town: number, now: number) {
    this.world.renamed?.(owner, now);
    const value = Math.max(rule(204, 3), this.value(owner, city, now));
    const fame = this.fame(owner, city, now);
    this.keep({ ...fame, peak: Math.max(fame.peak, value), value });
    if (!this.houseOf(owner, city)) {
      this.build({ city, done: now, owner, tier: GIFT, town });
    }
  }

  /** What is given in a city for each unit of a plain good. */
  private rate({ city, extra = 0, gold }: Errand, owner: string, now: number) {
    const fame = this.value(owner, city, now);
    const chapter = this.world.chapter(now);
    const usual =
      chapter !== undefined && isMetropolis(rule, city)
        ? rule(650, city, chapter, fame)
        : rule(205, fame);
    return gold || rule(200, city) === GOLD
      ? Math.min(rule(652, 2), usual * (1 + extra))
      : usual;
  }

  /** Some goods were changed in a city. Going back and forth all day does not
   * count more than doing it once. */
  sold(owner: string, city: number, units: number, now: number) {
    if (this.over(now)) {
      return 0;
    }
    this.world.renamed?.(owner, now);
    const fame = this.fame(owner, city, now);
    const more = rule(208, fame.value, units, fame.room);
    const value = fame.value + more;
    const peak = Math.max(fame.peak, value);
    this.keep({ ...fame, peak, room: fame.room - more, value });
    return more;
  }

  /** What was given to a city in trouble counts too, also before all this. */
  thank(owner: string) {
    const all = this.known.get(owner);
    if (!all) {
      return;
    }
    const points = new Map<number, number>();
    const last = new Map<number, number>();
    for (const { at, city, given } of this.world.rows<{
      at: number;
      city: number;
      given: number;
    }>(
      "SELECT city, at, food+gold AS given FROM socorro WHERE owner=?",
      owner
    )) {
      points.set(city, (points.get(city) ?? 0) + rule(209, given));
      last.set(city, Math.max(last.get(city) ?? 0, at));
    }
    for (const [city, aid] of points) {
      if (aid > (all.get(city)?.aid ?? 0) + 1e-6) {
        const fame = this.fame(owner, city, last.get(city) ?? 0);
        const value = Math.min(100, fame.value + aid - fame.aid);
        const peak = Math.max(fame.peak, value);
        this.keep({ ...fame, aid, peak, value });
      }
    }
  }

  private harm(owner: string, city: number, kind: number, now: number) {
    this.world.renamed?.(owner, now);
    const fame = this.fame(owner, city, now);
    const value = Math.max(0, fame.value - rule(210, kind));
    // Whoever attacks a city starts again. A plundered town is forgiven.
    const peak = kind === ATTACK ? value : fame.peak;
    this.keep({ ...fame, peak, value });
  }

  /** An army sets out against a city, so its house there closes at once. */
  attacked(owner: string, x: number, y: number, now: number) {
    const city = rule(14, x, y);
    if (!city || this.over(now)) {
      return;
    }
    this.harm(owner, city, ATTACK, now);
    const house = this.houseOf(owner, city);
    if (house) {
      const lost = Math.floor(this.stock(house, now));
      this.remove(house);
      this.world.note("casa:perdida", now);
      this.world.report(owner, now, {
        city,
        kind: "comercio",
        loot: only(rule(200, city), lost),
        place: this.name(city),
        stage: "perdida",
      });
    }
  }

  bandit(owner: string, x: number, y: number, now: number) {
    const province = rule(13, x, y) % 32;
    const distance = (city: number) =>
      Math.hypot(spot(city).x - x, spot(city).y - y);
    const [city] = this.world.names
      .map((_, n) => n + 1)
      .filter((id) => rule(13, spot(id).x, spot(id).y) % 32 === province)
      .sort((a, b) => distance(a) - distance(b));
    if (!city || this.over(now)) {
      return;
    }
    this.world.renamed?.(owner, now);
    const fame = this.fame(owner, city, now);
    this.keep({ ...fame, value: Math.max(0, fame.value - rule(589)) });
  }

  /** A town was plundered. The cities close to it take note. */
  sacked(owner: string, { x, y }: Place, now: number) {
    if (!this.world.player(owner)) {
      return;
    }
    for (let city = 1; city <= this.world.names.length; city++) {
      const { x: a, y: b } = spot(city);
      if (Math.hypot(a - x, b - y) <= rule(211)) {
        this.harm(owner, city, SACK, now);
      }
    }
  }

  // Houses --------------------------------------------------------------------

  /** All of them. They are few, and read once. */
  private houses() {
    this.built ??= new Map(
      this.world.rows<House>("SELECT * FROM casa").map((h) => [h.id, h])
    );
    return this.built;
  }

  private housesOf(owner: string) {
    return [...this.houses().values()].filter((h) => h.owner === owner);
  }

  private houseOf(owner: string, city: unknown) {
    return this.housesOf(owner).find((h) => h.city === city);
  }

  /** Units per hour, which only change when something is written down. */
  private pace({ at, city, owner }: House) {
    return rule(214, this.value(owner, city, at));
  }

  /** What a house has in store. It is worked out only when somebody asks. */
  private stock(house: House, now: number) {
    const { at, city, owner } = house;
    const pace = this.pace(house);
    const until = this.clock(now);
    if (until <= at) {
      return house.stock;
    }
    let worked = until - at;
    for (const c of this.world.crises(city)) {
      const part = Math.min(until, c.until) - Math.max(at, c.since);
      if (part > 0) {
        worked -= part * (1 - this.slack(c, owner));
      }
    }
    const made = (pace * worked * this.world.haste) / HOUR;
    return Math.max(
      house.stock,
      Math.min(pace * rule(216, FILL), house.stock + made)
    );
  }

  private slack({ id, kind }: Fortune, owner: string) {
    // A fair stops nobody.
    return rule(162, kind, 2)
      ? rule(215, Number(this.world.helped(id, owner)))
      : 1;
  }

  /** Writes down what it has made until now. */
  private tally(house: House, now: number, taken = 0) {
    house.stock = this.stock(house, now) - taken;
    house.at = Math.max(house.at, this.clock(now));
    this.save(house);
  }

  private save(house: House) {
    this.first = undefined;
    this.world.write(
      "UPDATE casa SET told=?, stock=?, at=?, town=?, every=?, next=?, pass=?, way=?, warned=?, why=?, seen=?, took=?, paid=?, shut=?, ruler=? WHERE id=?",
      house.told,
      house.stock,
      house.at,
      house.town,
      house.every,
      house.next,
      house.pass,
      JSON.stringify(house.way),
      house.warned,
      house.why,
      house.seen,
      house.took,
      house.paid,
      house.shut,
      house.ruler,
      house.id
    );
  }

  private remove({ id }: House) {
    this.first = undefined;
    this.houses().delete(id);
    this.world.cancelEscort(`casa:${id}`);
    this.world.write("DELETE FROM casa WHERE id=?", id);
  }

  /** The first thing that has to be done: one is finished, its carts leave or
   * it closes. */
  due() {
    if (this.first === undefined) {
      this.first = null;
      for (const { done, id, next, shut, told } of this.houses().values()) {
        for (const t of [told ? 0 : done, next, shut]) {
          if (t && (!this.first || t < this.first.t)) {
            this.first = { id, t };
          }
        }
      }
    }
    return this.first ?? undefined;
  }

  act(id: number, now: number) {
    const house = this.houses().get(id);
    if (!house) {
      this.first = undefined;
    } else if (!house.told && house.done <= now) {
      house.told = 1;
      this.save(house);
      this.tell(house, "casa", now);
    } else if (house.shut && house.shut <= now) {
      this.close(house, now);
    } else {
      this.load(house, now);
    }
  }

  private tell(house: House, stage: string, now: number, more = {}) {
    this.world.report(house.owner, now, {
      city: house.city,
      kind: "comercio",
      place: this.name(house.city),
      stage,
      ...more,
    });
  }

  // Taxes ---------------------------------------------------------------------

  private ruler(city: number) {
    const { x, y } = spot(city);
    return this.world.townAt(x, y);
  }

  private purse(city: number, owner: string): Purse {
    this.purses ??= new Map(
      this.world.rows<Purse>("SELECT * FROM fisco").map((p) => [p.city, p])
    );
    const purse = this.purses.get(city);
    // What another ruler had decided is worth nothing.
    return purse?.owner === owner
      ? purse
      : { city, got: 0, owner, tax: rule(216, TAX) };
  }

  private bank(purse: Purse) {
    this.purses?.set(purse.city, purse);
    this.world.write(
      "INSERT INTO fisco (city,owner,tax,got) VALUES (?1,?2,?3,?4) ON CONFLICT(city) DO UPDATE SET owner=?2, tax=?3, got=?4",
      purse.city,
      purse.owner,
      purse.tax,
      purse.got
    );
  }

  /** The ruler of a city takes a part of what leaves its houses. Without one
   * nobody charges, and after the last day nobody does either. */
  private charge(city: number, load: number, now: number) {
    const town = this.ruler(city);
    if (!town?.owner || this.over(now)) {
      return 0;
    }
    const purse = this.purse(city, town.owner);
    const cut = Math.floor((load * purse.tax) / 100);
    if (cut) {
      this.world.settle(town, now);
      this.world.stow(town, only(rule(200, city), cut));
      this.bank({ ...purse, got: purse.got + cut });
    }
    return cut;
  }

  // Carts -----------------------------------------------------------------------

  /** The houses of somebody from which carts bring things on their own. */
  runs(owner: string) {
    return this.housesOf(owner).filter((h) => h.every);
  }

  /** The time has come for the carts that go on their own. */
  private load(house: House, now: number, isFirst = false) {
    const { city, every, owner, pass, way } = house;
    const town = this.world.town(house.town);
    if (this.over(now) || !every) {
      house.next = 0;
      this.save(house);
      return;
    }
    house.next = now + this.world.spaced(every);
    const isOpen = this.world.isOpen(city, now);
    if (town?.owner !== owner || !isOpen) {
      house.why = isOpen ? "destino" : "cerrada";
      this.save(house);
      return;
    }
    const run = `casa:${house.id}`;
    if (!isFirst && this.world.isOut(owner, run, city)) {
      house.why = "demora";
      if (!house.warned) {
        house.warned = 1;
        this.world.report(owner, now, {
          every,
          from: town.name,
          kind: "demora",
          place: this.name(city),
        });
      }
      this.save(house);
      return;
    }
    this.world.settle(town, now);
    const has = this.expected(house, town, now);
    const fits = this.world.space(town)[rule(200, city)];
    const free = this.world.carts(town);
    const hold = Math.floor(Math.min(has, fits, free));
    const goes = hold >= rule(171);
    house.why = "";
    if (hold < has) {
      house.why = free < fits ? "carretas" : "lleno";
    } else if (!goes) {
      house.why = "poco";
    }
    this.save(house);
    if (goes) {
      this.world.send(
        town,
        { city, hold },
        only(0, 0),
        { auto: true, pass, run, way },
        now
      );
      this.world.note("casa:acopio", now);
    }
  }

  /** What there will be when carts that leave now get there, more or less. */
  private expected(house: House, town: Place, now: number) {
    const { x, y } = spot(house.city);
    const there =
      now +
      (Math.hypot(x - town.x, y - town.y) * rule(12, 0) * 1000) /
        this.world.haste;
    return Math.floor(this.stock(house, there));
  }

  /** Whether a city still takes what some carts bring. Times change while they
   * are on their way. */
  private takes({ city, gold, loot }: Cargo, now: number) {
    const chapter = this.world.chapter(now);
    return (
      this.world.isOpen(city, now) &&
      !(
        gold &&
        chapter !== undefined &&
        loot.some((n, r) => n && !timeOf(rule, city, chapter).plain.includes(r))
      )
    );
  }

  /** Carts get to a city. Says what they take back with them. */
  arrive(cargo: Cargo, isAuto: boolean, now: number): number[] {
    const { city, hold, loot, owner } = cargo;
    const good = cargo.gold ? GOLD : rule(200, city);
    const told = {
      city,
      kind: "comercio" as const,
      place: this.name(city),
    };
    if (hold === undefined) {
      if (this.over(now)) {
        this.world.report(owner, now, { ...told, loot, stage: "quieto" });
        return loot;
      }
      if (!this.takes(cargo, now)) {
        const whole = wholeLoad(loot, {});
        this.world.report(owner, now, { ...told, loot: whole, stage: CHANGED });
        return loot;
      }
      const units = sum(loot);
      const rate = this.rate(cargo, owner, now);
      const more = this.sold(owner, city, units, now);
      const back = only(good, Math.floor(units * rate));
      this.world.note("trato:ciudad", now);
      this.world.report(owner, now, {
        ...told,
        gave: loot,
        loot: back,
        more: Math.round(more * 10) / 10,
        stage: "trato",
      });
      return back;
    }
    const house = this.houseOf(owner, city);
    if (!(house && house.done <= now)) {
      this.world.report(owner, now, { ...told, stage: "nada" });
      return only(0, 0);
    }
    const load = Math.floor(Math.min(hold, this.stock(house, now)));
    const paid = this.charge(city, load, now);
    house.seen = now;
    house.took = load - paid;
    house.paid = paid;
    this.tally(house, now, load);
    const back = only(good, load - paid);
    if (!isAuto) {
      this.world.report(owner, now, {
        ...told,
        loot: back,
        paid,
        stage: "carga",
      });
    }
    return back;
  }

  /** Everything that is in a house, and what is given back for it, leave in
   * carts that nobody has to send. */
  private close(house: House, now: number) {
    const { city, owner, ruler, tier } = house;
    const town = this.ruler(city);
    if (ruler && town?.owner !== ruler) {
      // Whoever wanted it closed does not rule there any more.
      house.shut = 0;
      house.ruler = "";
      this.save(house);
      this.tell(house, "sigue", now);
      return;
    }
    const load = only(rule(200, city), Math.floor(this.stock(house, now))).map(
      (v, r) =>
        v +
        (ruler && tier !== GIFT
          ? Math.floor(rule(213, tier, r) * rule(216, BACK))
          : 0)
    );
    this.remove(house);
    this.world.note(ruler ? "casa:clausurada" : "casa:cerrada", now);
    if (ruler) {
      this.tell(house, "cerrada", now, { loot: load });
    }
    const towns = this.world.townsOf(owner);
    const home = towns.find((t) => t.id === house.town) ?? towns[0];
    if (home && sum(load)) {
      this.world.ship(spot(city), home, load, now);
    }
  }

  // Orders ----------------------------------------------------------------------

  private cityOf(order: Order) {
    const { city } = order;
    return whole(city, this.world.names.length) && city
      ? city
      : this.world.refuse("Elegí una ciudad.");
  }

  private inTime(now: number) {
    if (this.over(now)) {
      this.world.refuse("La temporada terminó: ya no se comercia.");
    }
  }

  private mine(owner: string, order: Order, now: number) {
    const house =
      this.houseOf(owner, order.city) ??
      this.world.refuse("No tenés una casa de comercio ahí.");
    return house.done > now
      ? this.world.refuse("Todavía la están levantando.")
      : house;
  }

  private whileOpen(city: number, now: number) {
    if (!this.world.isOpen(city, now)) {
      this.world.refuse(
        `${this.name(city)} está cerrada en estos años: no comercia.`
      );
    }
  }

  /** Something that a city lacks goes there, to be changed for what it has. */
  trade(owner: string, town: T, order: Order, choice: Choice, now: number) {
    this.inTime(now);
    if (order.animal !== undefined) {
      this.droves(owner, town, order, choice, now);
      return;
    }
    const city = this.cityOf(order);
    this.whileOpen(city, now);
    const { amount, give } = order;
    const chapter = this.world.chapter(now);
    const gold =
      order.oro === true &&
      chapter !== undefined &&
      isMetropolis(rule, city) &&
      timeOf(rule, city, chapter).plain.includes(Number(give));
    // Whoever asks for gold does not want anything else instead.
    const isWanted =
      whole(give, GOODS - 1) &&
      (order.oro === true ? gold : rule(201, city, give) > 0);
    if (!isWanted) {
      return this.world.refuse(`${this.name(city)} no compra eso.`);
    }
    if (!whole(amount, 1e6) || amount < rule(171)) {
      return this.world.refuse(`Mandá por lo menos ${rule(171)}.`);
    }
    if (this.ruler(city)?.owner === owner) {
      this.world.refuse("Esa ciudad es tuya: usá su mercado.");
    }
    const load = only(give, amount);
    this.haul(town, amount);
    this.world.pay(town, load);
    const extra = this.world.helps(town, SALES, now) || undefined;
    const errand = { city, extra, gold: gold || undefined };
    this.world.send(town, errand, load, choice, now);
  }

  // Animals -------------------------------------------------------------------

  /** How many a city still sells to somebody today, without those that they
   * have already sent for. */
  private heads(owner: string, city: number, now: number) {
    const sent = this.world
      .offered(owner, city)
      .reduce((n, { gold, price }) => n + Math.floor(gold / price), 0);
    return Math.max(0, Math.floor(this.unsold(owner, city, now)) - sent);
  }

  private unsold(owner: string, city: number, now: number) {
    const [old] = this.world.rows<{ at: number; room: number }>(
      "SELECT room, at FROM arreos WHERE owner=? AND city=?",
      owner,
      city
    );
    return old
      ? rule(338, old.room, ((now - old.at) * this.world.haste) / HOUR)
      : rule(337);
  }

  /** Some go on foot to a city that buys them, or gold goes to one that sells
   * them. What each one costs is agreed before leaving. */
  private droves(
    owner: string,
    town: T,
    order: Order,
    choice: Choice,
    now: number
  ) {
    const city = this.cityOf(order);
    const { animal, count } = order;
    const { refuse } = this.world;
    const sells = rule(333, city) === animal;
    if (
      !((animal === HORSE || animal === MULE) && (sells || rule(334, city)))
    ) {
      return refuse(`En ${this.name(city)} no se comercian esos animales.`);
    }
    this.whileOpen(city, now);
    if (!this.world.hasDroves(city, now)) {
      refuse(`En ${this.name(city)} no hay feria en estos años.`);
    }
    if (!whole(count, 1000) || count < 1) {
      return refuse("Elegí cuántos.");
    }
    if (this.ruler(city)?.owner === owner) {
      refuse("Esa ciudad es tuya: no te hace falta comerciar con ella.");
    }
    if (!town.levels[SHOP]) {
      refuse("Necesitás un mercado.");
    }
    if (!sells) {
      const missing = lendHerd(town, drove(animal, count));
      if (missing) {
        refuse(missing);
      }
      // It costs nothing, but the town has to be kept without them.
      this.world.pay(town, only(0, 0));
      const trip = { ...drove(animal, count), ...choice };
      const extra = this.world.helps(town, SALES, now) || undefined;
      this.world.send(town, { animal, city, extra }, only(0, 0), trip, now);
      return;
    }
    const left = this.heads(owner, city, now);
    if (count > left) {
      refuse(
        left
          ? `Hoy en ${this.name(city)} te venden ${left} más.`
          : `Por hoy en ${this.name(city)} no te venden más. Probá más tarde.`
      );
    }
    // Mules are cheaper for those who live near the fair.
    const less =
      animal === MULE
        ? this.world.helps(town, MULES, now) + this.world.helps(town, GUNS, now)
        : 0;
    const price = Math.ceil(
      rule(335, animal, this.value(owner, city, now)) * (1 - less)
    );
    this.haul(town, price * count);
    this.world.pay(town, only(GOLD, price * count));
    this.world.send(
      town,
      { animal, city, price },
      only(GOLD, price * count),
      choice,
      now
    );
  }

  /** Those who went to buy or to sell animals get to a city. Says what they
   * take back with them. */
  herd(
    { animal = 0, city, extra = 0, loot, owner, price }: Cargo,
    walking: Drove,
    now: number
  ): { drove: Drove; loot: number[] } {
    const told = {
      city,
      kind: "comercio" as const,
      place: this.name(city),
    };
    if (this.over(now) || !this.world.hasDroves(city, now)) {
      this.world.report(owner, now, {
        ...told,
        loot: wholeLoad(loot, walking),
        stage: this.over(now) ? "quieto" : CHANGED,
      });
      return { drove: walking, loot };
    }
    let count = (animal === HORSE ? walking.horses : walking.mules) ?? 0;
    let units = count * worthOf(animal);
    let back = only(
      GOLD,
      Math.floor(
        count * rule(336, animal, this.value(owner, city, now)) * (1 + extra) +
          1e-6
      )
    );
    if (price) {
      // Whatever a toll took buys nothing.
      count = Math.floor(loot[GOLD] / price);
      units = count * price;
      back = only(GOLD, loot[GOLD] - units);
      this.world.write(
        "INSERT INTO arreos (owner,city,room,at) VALUES (?1,?2,?3,?4) ON CONFLICT(owner,city) DO UPDATE SET room=?3, at=?4",
        owner,
        city,
        Math.max(0, this.unsold(owner, city, now) - count),
        now
      );
    }
    const more = this.sold(owner, city, units, now);
    const bought = price ? drove(animal, count) : {};
    this.world.note(price ? "animales:comprados" : "animales:vendidos", now);
    this.world.report(owner, now, {
      ...told,
      gave: price ? only(GOLD, units) : wholeLoad(only(0, 0), walking),
      loot: wholeLoad(back, bought),
      more: Math.round(more * 10) / 10,
      stage: "trato",
    });
    return { drove: bought, loot: back };
  }

  private haul(town: T, load: number) {
    const free = this.world.carts(town);
    if (load > free) {
      this.world.refuse(
        town.levels[SHOP]
          ? `Tus carretas pueden llevar ${free} más.`
          : "Necesitás un mercado."
      );
    }
  }

  /** How many houses somebody may have, by the best of their markets. */
  private allowed(towns: T[]) {
    return rule(212, Math.max(0, ...towns.map((t) => t.levels[SHOP])));
  }

  open(owner: string, town: T, order: Order, now: number) {
    this.inTime(now);
    const city = this.cityOf(order);
    const { refuse, townsOf } = this.world;
    if (this.houseOf(owner, city)) {
      refuse("Ya tenés una casa de comercio ahí.");
    }
    this.whileOpen(city, now);
    if (rule(203, this.value(owner, city, now)) < TRUSTED) {
      refuse(`En ${this.name(city)} todavía no te tienen confianza.`);
    }
    if (this.ruler(city)?.owner === owner) {
      refuse("Esa ciudad es tuya: no te hace falta una casa.");
    }
    if (this.world.marching(owner, spot(city))) {
      refuse("Tu ejército va contra esa ciudad.");
    }
    const tier = this.housesOf(owner).filter((h) => h.tier !== GIFT).length + 1;
    if (tier > this.allowed(townsOf(owner))) {
      refuse(
        tier > rule(218)
          ? `Podés tener hasta ${rule(218)} casas de comercio.`
          : `Necesitás un mercado de nivel ${rule(217, tier)}.`
      );
    }
    this.world.pay(
      town,
      only(0, 0).map((_, r) => rule(213, tier, r))
    );
    const done = now + this.term(BUILD);
    this.build({ city, done, owner, tier, town: town.id });
    this.world.note("casa:abierta", now);
  }

  private build({
    city,
    done,
    owner,
    tier,
    town,
  }: Pick<House, "city" | "done" | "owner" | "tier" | "town">) {
    const [house] = this.world.rows<House>(
      "INSERT INTO casa (owner,city,tier,done,told,stock,at,town,every,next,pass,why,seen,took,paid,shut,ruler) VALUES (?,?,?,?,0,0,?,?,0,0,'pagar','',0,0,0,0,'') RETURNING *",
      owner,
      city,
      tier,
      done,
      done,
      town
    );
    this.houses().set(house.id, house);
    this.first = undefined;
  }

  /** Empty carts go for what a house has made, once or every few hours. */
  /** It tells whether anything changed. */
  fetch(owner: string, town: T, order: Order, choice: Choice, now: number) {
    this.inTime(now);
    const house = this.mine(owner, order, now);
    const free = this.world.carts(town);
    const { every } = order;
    if (every !== undefined) {
      if (every !== 0 && !EVERY.some((n) => n === every)) {
        this.world.refuse("Elegí cada cuánto ir.");
      }
      const changed = this.world.schedule(
        town,
        `casa:${house.id}`,
        every ? order.escolta : undefined,
        now
      );
      const way = choice.way ?? {};
      const same =
        every === house.every &&
        (!every ||
          (house.town === town.id &&
            house.pass === choice.pass &&
            JSON.stringify(house.way) === JSON.stringify(way)));
      const next = every ? now : 0;
      Object.assign(house, {
        every,
        next,
        pass: choice.pass,
        town: town.id,
        warned: 0,
        way,
        why: "",
      });
      this.save(house);
      if (every) {
        this.load(house, now, true);
      }
      return changed || !same || this.world.carts(town) < free;
    }
    this.whileOpen(house.city, now);
    const has = this.expected(house, town, now);
    if (has < rule(171)) {
      this.world.refuse(`Esperá a que junte por lo menos ${rule(171)}.`);
    }
    if (free < rule(171)) {
      this.haul(town, rule(171));
    }
    house.town = town.id;
    this.save(house);
    this.world.send(
      town,
      { city: house.city, hold: Math.min(has, free) },
      only(0, 0),
      choice,
      now
    );
    return true;
  }

  /** Whoever opened it leaves. Nobody gives them back what it cost. */
  leave(owner: string, order: Order, now: number) {
    const house =
      this.houseOf(owner, order.city) ??
      this.world.refuse("No tenés una casa de comercio ahí.");
    house.ruler = "";
    this.close(house, now);
  }

  /** The ruler of a city decides about its houses: the same tax for all of
   * them, or that one has to close. */
  govern(owner: string, order: Order, now: number) {
    this.inTime(now);
    const city = this.cityOf(order);
    if (this.ruler(city)?.owner !== owner) {
      this.world.refuse("Esa ciudad no es tuya.");
    }
    if (order.casa !== undefined) {
      const house = whole(order.casa, 1e12)
        ? this.houses().get(order.casa)
        : undefined;
      if (house?.city !== city) {
        return this.world.refuse("Esa casa ya no está.");
      }
      if (house.done > now) {
        this.world.refuse("Todavía la están levantando.");
      }
      if (house.shut && house.ruler === owner) {
        this.world.refuse("Ya le avisaste.");
      }
      house.shut = now + this.term(NOTICE);
      house.ruler = owner;
      this.save(house);
      this.tell(house, "aviso", now, { until: house.shut });
      return;
    }
    const { tax } = order;
    if (!whole(tax, rule(216, TOP_TAX))) {
      return this.world.refuse(
        `El impuesto va de 0 a ${rule(216, TOP_TAX)} por ciento.`
      );
    }
    this.bank({ ...this.purse(city, owner), tax });
  }

  // Whoever leaves, and what is seen ---------------------------------------------

  forget(owner: string) {
    for (const table of TABLES) {
      this.world.write(`DELETE FROM ${table} WHERE owner=?`, owner);
    }
    this.drop();
  }

  /** What a caudillo knows. Neither who rules a city nor what it charges now:
   * only what their own carts found the last time. */
  view(owner: string, towns: T[], now: number) {
    return {
      casas: this.housesOf(owner).map((h) => {
        const { city, done, every, next, paid, seen, shut, took, town, why } =
          h;
        const crisis = this.world
          .crises(city)
          .find((c) => c.since <= now && now < c.until);
        const slack = crisis ? this.slack(crisis, owner) : 1;
        const pace = this.pace(h);
        return {
          cap: pace * rule(216, FILL),
          city,
          done,
          every,
          escolta: every ? this.world.escort(owner, `casa:${h.id}`) : undefined,
          gift: h.tier === GIFT || undefined,
          id: h.id,
          next,
          paid,
          rate: this.over(now) ? 0 : pace * slack,
          seen,
          shut,
          stock: Math.floor(this.stock(h, now)),
          took,
          town,
          why,
        };
      }),
      fama: Object.fromEntries(
        [...this.famous(owner).keys()].map((city) => {
          const { room, value } = this.fame(owner, city, now);
          return [city, [value, room]];
        })
      ),
      gobierno: towns
        .filter((t) => t.city)
        .map(({ city }) => {
          const { got, tax } = this.purse(city, owner);
          return {
            casas: [...this.houses().values()]
              .filter((h) => h.city === city)
              .map(({ done, id, ruler, shut, ...h }) => {
                const guest = this.world.player(h.owner);
                return {
                  done,
                  faction: guest?.leader.faction,
                  id,
                  // Not what somebody else had ordered before.
                  shut: ruler === owner ? shut : 0,
                  user: guest?.user ?? "",
                };
              }),
            city,
            got,
            tax,
          };
        }),
      limite: this.allowed(towns),
      // Heads that each city that sells animals would still sell today.
      arreos: Object.fromEntries(
        this.world.names.flatMap((_, n) =>
          rule(333, n + 1) ? [[n + 1, this.heads(owner, n + 1, now)]] : []
        )
      ),
    };
  }
}
