import { bale, JERKY, noWares, WARES } from "../../reglas/generos.js";
import { isMetropolis } from "../../reglas/metropolis.js";
import type { Report } from "../../reglas/partes.js";
import type { Errand } from "./comercio";
import {
  type Drove,
  drove,
  type Herd,
  HORSE,
  isBeast,
  lendHerd,
  MULE,
  priceOf,
  wholeLoad,
} from "./establo";
import { type Depot, loaded } from "./generos";
import { rule } from "./motor";
import type { Host } from "./pueblos";
import type { Choice } from "./rutas";

// What the great cities sell and buy of each region: so much a day to each
// caudillo, at a price agreed when the carts leave. What they sell and what they
// pay is in reglas/metropolis.blood, and changes with the times.

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** What a city still sells to somebody today, or buys from them. */
export const BOURSE =
  "CREATE TABLE IF NOT EXISTS lonja (owner TEXT NOT NULL, city INTEGER NOT NULL, ware INTEGER NOT NULL, buys INTEGER NOT NULL, room REAL NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (owner, city, ware, buys)) WITHOUT ROWID;";
const GOODS = 5;
const GOLD = 2;
const HIDES = 4;
/** Dried meat, as a deal calls it. */
const DRIED_MEAT = 12;
const only = (which: number, amount: number) =>
  Array.from({ length: GOODS }, (_, r) => (r === which ? amount : 0));
const whole = (n: unknown, max: number): n is number =>
  Number.isInteger(n) && (n as number) >= 0 && (n as number) <= max;

interface Used {
  at: number;
  buys: number;
  city: number;
  room: number;
  ware: number;
}
interface Merchant {
  herd: Herd;
  levels: number[];
  res: number[];
  wares: Depot;
}
/** What is on its way to a city. */
interface Cargo extends Drove {
  loot: number[];
  trade: Errand;
}
/** What may pay for something. Animals, only where rule 647 says so. */
const COINS: unknown[] = [GOLD, HIDES, HORSE, MULE, DRIED_MEAT];
/** How much of it there is in a load. */
const purse = ({ horses = 0, loot, mules = 0, wares }: Cargo, pay: number) =>
  ({
    [DRIED_MEAT]: wares?.[JERKY] ?? 0,
    [HORSE]: horses,
    [MULE]: mules,
  })[pay] ?? loot[pay];
export interface Bourse<T extends Merchant>
  extends Pick<Host, "haste" | "rows" | "write"> {
  /** The chapter of now, as these cities count them. */
  chapter: (now: number) => number;
  /** What those around some city get besides for what they sell. */
  extra: (town: T, now: number) => number;
  fame: (owner: string, city: number, now: number) => number;
  /** Everything of somebody that is going to trade wares in some city. */
  going: (owner: string) => Cargo[];
  haul: (town: T, load: number) => void;
  name: (city: number) => string;
  note: (what: string, now: number) => void;
  /** Whether anybody trades any more. */
  over: (now: number) => boolean;
  pay: (town: T, price: number[]) => void;
  praise: (owner: string, city: number, units: number, now: number) => number;
  refuse: (why: string) => never;
  report: (owner: string, now: number, data: Report) => void;
  send: (
    town: T,
    trade: Errand,
    loot: number[],
    trip: Drove & Choice,
    now: number
  ) => void;
}

export class Lonja<T extends Merchant> {
  private readonly world: Bourse<T>;

  constructor(world: Bourse<T>) {
    this.world = world;
  }

  private most(city: number, ware: number, buys: boolean, now: number) {
    return rule(648, city, ware, this.world.chapter(now), Number(buys));
  }

  /** All that somebody has sold or bought and still counts. After a day there is
   * as much again. */
  private used(owner: string, now: number) {
    return this.world
      .rows<Used>(
        "SELECT city, ware, buys, room, at FROM lonja WHERE owner=?",
        owner
      )
      .filter(({ at }) => at > now - DAY / this.world.haste);
  }

  /** What is left for today, without what is on its way. */
  private room(
    used: Used[],
    city: number,
    ware: number,
    buys: boolean,
    now: number
  ) {
    const most = this.most(city, ware, buys, now);
    const old = used.find(
      (u) => u.city === city && u.ware === ware && u.buys === Number(buys)
    );
    const hours = old ? ((now - old.at) * this.world.haste) / HOUR : 0;
    return old ? rule(649, old.room, hours, most) : most;
  }

  /** The same, as somebody is told. */
  private left(
    { going, used }: { going: Cargo[]; used: Used[] },
    city: number,
    ware: number,
    buys: boolean,
    now: number
  ) {
    const sent = going
      .filter(
        ({ trade }) =>
          trade.city === city && trade.ware === ware && !trade.pay === buys
      )
      .reduce((all, cargo) => all + this.units(cargo), 0);
    return Math.max(
      0,
      Math.floor(this.room(used, city, ware, buys, now) - sent)
    );
  }

  /** How many a load will buy, or be sold as. */
  private units(cargo: Cargo) {
    const { trade, wares = noWares() } = cargo;
    const { hold, pay, price = 1, ware = 0 } = trade;
    if (!pay) {
      return wares[ware];
    }
    // An animal is worth several, and nobody brings more than they asked for.
    const paid = Math.floor(purse(cargo, pay) / price + 1e-6);
    return Math.min(hold ?? paid, paid);
  }

  /** Something from another region is sold for gold in a city, or carts go to
   * buy it with gold, hides, dried meat or animals. */
  trade(
    owner: string,
    town: T,
    order: Record<string, unknown>,
    choice: Choice,
    now: number
  ) {
    const { city, count, paga: pay, ware } = order;
    const { refuse } = this.world;
    if (!(whole(city, 99) && isMetropolis(rule, city))) {
      return refuse("Los géneros se compran y se venden en las metrópolis.");
    }
    if (!whole(ware, WARES.length - 1)) {
      return refuse("Elegí qué género.");
    }
    if (!whole(count, 1e6) || count < 1) {
      return refuse("Elegí cuánto.");
    }
    const place = this.world.name(city);
    const { name } = WARES[ware];
    const buys = pay === undefined;
    const fame = this.world.fame(owner, city, now);
    const chapter = this.world.chapter(now);
    const price = buys
      ? rule(645, city, ware, chapter, fame, this.world.extra(town, now))
      : rule(646, city, ware, chapter, fame);
    if (!price) {
      return refuse(
        `Hoy en ${place} no ${buys ? "compran" : "venden"} ${name}.`
      );
    }
    const mine = {
      going: this.world.going(owner),
      used: this.used(owner, now),
    };
    const left = this.left(mine, city, ware, buys, now);
    if (count > left) {
      const what = buys ? "compran" : "venden";
      return refuse(
        left
          ? `Hoy en ${place} te ${what} ${left} más.`
          : `Por hoy en ${place} no te ${what} más. Probá más tarde.`
      );
    }
    if (buys) {
      const load = bale(ware, count);
      this.world.haul(town, count);
      this.take(town, { wares: load });
      const trip = { ...choice, wares: load };
      this.world.send(town, { city, price, ware }, only(0, 0), trip, now);
      return;
    }
    this.buy(town, { chapter, choice, city, count, pay, price, ware }, now);
  }

  private buy(
    town: T,
    order: {
      chapter: number;
      choice: Choice;
      city: number;
      count: number;
      pay: unknown;
      price: number;
      ware: number;
    },
    now: number
  ) {
    const { chapter, choice, city, count, pay, price, ware } = order;
    const coin = COINS.includes(pay)
      ? rule(647, city, ware, chapter, pay as number)
      : 0;
    if (!coin) {
      return this.world.refuse("Esa ciudad no acepta eso como pago.");
    }
    const each = price / coin;
    const paid = Math.ceil(each * count - 1e-6);
    const kind = pay as number;
    // Animals walk.
    this.world.haul(town, isBeast(kind) ? count : Math.max(paid, count));
    const isGood = kind < GOODS;
    const load = isGood ? {} : drove(kind, paid);
    if (isGood) {
      this.world.pay(town, only(kind, paid));
    } else {
      this.take(town, load);
    }
    this.world.send(
      town,
      // The carts keep room for what they bring back.
      { city, hold: count, pay: kind, price: each, ware },
      isGood ? only(kind, paid) : only(0, 0),
      { ...choice, ...load },
      now
    );
  }

  /** Out of the store, which is kept without them. */
  private take(town: T, load: Drove) {
    const missing = lendHerd(town, load);
    if (missing) {
      this.world.refuse(missing);
    }
    this.world.pay(town, only(0, 0));
  }

  /** The carts get there. Says what they take back with them. If times have
   * changed meanwhile, all that they took. */
  arrive(owner: string, cargo: Cargo, now: number): Drove & { loot: number[] } {
    const { horses, loot, mules, trade, wares } = cargo;
    const { city, pay, price = 1, ware = 0 } = trade;
    const buys = !pay;
    const told = {
      city,
      kind: "comercio" as const,
      place: this.world.name(city),
    };
    const most = this.most(city, ware, buys, now);
    const n = this.units(cargo);
    if (this.world.over(now) || !(most && n)) {
      const all = { horses, loot, mules, wares };
      this.world.report(owner, now, {
        ...told,
        loot: wholeLoad(loot, all),
        stage: this.world.over(now) ? "quieto" : "cambio",
      });
      return all;
    }
    const room = this.room(this.used(owner, now), city, ware, buys, now);
    this.world.write(
      "DELETE FROM lonja WHERE owner=? AND at<=?",
      owner,
      Math.floor(now - DAY / this.world.haste)
    );
    this.world.write(
      "INSERT INTO lonja (owner,city,ware,buys,room,at) VALUES (?1,?2,?3,?4,?5,?6) ON CONFLICT(owner,city,ware,buys) DO UPDATE SET room=?5, at=?6",
      owner,
      city,
      ware,
      Number(buys),
      Math.max(0, room - n),
      now
    );
    const more = this.world.praise(
      owner,
      city,
      priceOf({ wares: bale(ware, n) }),
      now
    );
    const spent = buys ? 0 : Math.ceil(n * price - 1e-6);
    const isGood = !buys && pay < GOODS;
    // What was left of whatever they paid with goes back.
    const change =
      buys || isGood ? {} : drove(pay, Math.max(0, purse(cargo, pay) - spent));
    const back = {
      horses: change.horses,
      loot: buys
        ? only(GOLD, Math.floor(n * price + 1e-6))
        : loot.map((v, r) => (r === pay ? Math.max(0, v - spent) : v)),
      mules: change.mules,
      wares: buys ? undefined : loaded(bale(ware, n), change.wares),
    };
    this.world.note(buys ? "generos:vendidos" : "generos:comprados", now);
    this.world.report(owner, now, {
      ...told,
      gave: buys
        ? wholeLoad(only(0, 0), { wares })
        : wholeLoad(
            isGood ? only(pay, spent) : only(0, 0),
            isGood ? {} : drove(pay, spent)
          ),
      loot: wholeLoad(back.loot, back),
      more: Math.round(more * 10) / 10,
      stage: "trato",
    });
    return back;
  }

  forget(owner: string) {
    this.world.write("DELETE FROM lonja WHERE owner=?", owner);
  }

  /** What is left for today of whatever somebody has already sold or bought. Of
   * the rest there is as much as rule 648 says. */
  view(owner: string, now: number) {
    const used = this.used(owner, now);
    const going = this.world.going(owner);
    const all = new Map(
      [
        ...used,
        ...going.map(({ trade }) => ({
          buys: Number(!trade.pay),
          city: trade.city,
          ware: trade.ware ?? 0,
        })),
      ].map((row) => [`${row.city}:${row.ware}:${row.buys}`, row])
    );
    return [...all.values()].map(({ buys, city, ware }) => ({
      buys: buys > 0,
      city,
      left: this.left({ going, used }, city, ware, buys > 0, now),
      ware,
    }));
  }
}
