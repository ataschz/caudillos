import { noWares } from "../../reglas/generos.js";
import {
  BREACHES,
  billOf,
  breachesOf,
  CHAPEL,
  giftOf as giftFrom,
  greatAt,
  MOAT,
  masterOf,
  patchOf,
  type Settled,
} from "../../reglas/mayores.js";
import { charge, credit, type Depot } from "./generos";
import { rule } from "./motor";

// The great works: levels 11 to 15 of every building, one at a time for each
// caudillo. They go in a list of their own, apart from the crews of the other
// works. Their numbers live in reglas/mayores.blood, and what they are for is
// told in docs/obras-mayores.md.

/** How many great works each place has, by its number. */
export type Grand = Record<string, number>;
export const GRAND = "grand TEXT NOT NULL DEFAULT '{}'";

const TOP = 10;
/** Buildings, as the rules count them. */
export const WORK = {
  chapel: 31,
  cuartel: 7,
  depot: 5,
  ditch: 21,
  farm: 1,
  guns: 14,
  home: 0,
  hospital: 13,
  houses: 6,
  market: 9,
  posta: 11,
  ranch: 10,
  sawmill: 2,
  smithy: 12,
  stable: 20,
  tower: 8,
} as const;

/** What the great works of a building give to its town. */
export const giftOf = (
  town: Settled,
  work: (typeof WORK)[keyof typeof WORK],
  k = 0
) => giftFrom(rule, town, work, k);

/** Loyalty that the church of a town adds. It has the shape of the other causes
 * of lealtad.ts: nothing if its chapel does not help. */
export const churchOf = (town: Settled, isStanding: boolean) =>
  isStanding ? giftOf(town, WORK.chapel) : 0;
/** Soldiers that the walls of adobe of a town make a siege ask for, as a part
 * more: 0.2 is a fifth more. Each breach takes a level from them, and there is
 * nothing while the ditch is under level 10. */
export const wallsOf = (town: Settled) => giftOf(town, WORK.ditch);
/** Units of each of the five goods that nobody takes out of a store, by force or
 * by siege. What comes from other regions is not in there. */
export const vaultOf = (town: Settled) => giftOf(town, WORK.depot);

interface Place extends Settled {
  grand: Grand;
  id: number;
  name: string;
  owner: string | null;
  wares: Depot;
  x: number;
  y: number;
}
interface Job {
  done: number;
  id: number;
  kind: string;
  qty: number;
  town: number;
  what: number;
}
interface Host<T extends Place> {
  /** Goods go back to a store: as many as fit, or all of them if the town is
   * about to go. */
  back: (town: T, goods: number[], isLeaving: boolean, now: number) => void;
  /** Its job is over before its time. */
  drop: (town: T, job: Job, now: number) => void;
  /** Whether a town has a chapel that is done. */
  hasChapel: (town: number, now: number) => boolean;
  /** A work begins to hurry, or stops. Says whether anything changed. */
  hurry: (job: number, isOn: boolean, now: number) => boolean;
  /** Whether an army is camped around a town. */
  isBesieged: (town: number) => boolean;
  /** The great works that somebody has going on, in any of their towns. */
  jobs: (owner: string) => Job[];
  /** Breaches of a town that are being closed. */
  mending: (town: number) => number;
  note: (what: string, now: number) => void;
  pay: (town: T, goods: number[]) => void;
  queue: (
    town: T,
    kind: "brecha" | "mayor",
    what: { place: number; qty: number; seconds: number },
    now: number
  ) => void;
  refuse: (text: string) => never;
  store: (town: T) => void;
  town: (id: number) => T | undefined;
  /** How much longer a work takes for the weather. */
  weather: (town: T, now: number) => number;
}

/** What a level takes, with the goods of other regions as they are paid. */
function costOf(town: Settled, place: number, level: number) {
  const { goods, seconds, wares } = billOf(
    rule,
    greatAt(place, town.land),
    level
  );
  const load = noWares();
  for (const [which, n] of wares) {
    load[which] += n;
  }
  return { goods, seconds, wares: load };
}

export class Masters<T extends Place> {
  private readonly host: Host<T>;

  constructor(host: Host<T>) {
    this.host = host;
  }

  /** The level that a place would reach, or that the work in it brings. What is
   * under it may have been brought down since it began. */
  next(town: Pick<Place, "grand">, place: number) {
    return TOP + (town.grand[place] ?? 0) + 1;
  }

  obey(town: T, order: Record<string, unknown>, now: number) {
    if (order.que === "cancelar") {
      this.cancel(town, order.obra, now);
    } else if (order.que === "reparar") {
      this.mend(town, now);
    } else if (order.que === "apurar") {
      this.rush(town, order, now);
    } else {
      this.begin(town, order, now);
    }
  }

  /** Begins one, and pays for it. The town has to be up to date. */
  begin(town: T, order: Record<string, unknown>, now: number) {
    const { host } = this;
    const { nivel, what } = order;
    const isPlace = Number.isInteger(what) && (what as number) >= 0;
    const place = what as number;
    const work = isPlace ? greatAt(place, town.land) : -1;
    if (work < 0 || rule(720, work, TOP + 1, 0) < 0) {
      return host.refuse("Ahí no se puede hacer una obra mayor.");
    }
    if (place === CHAPEL) {
      if (!host.hasChapel(town.id, now)) {
        host.refuse("Primero hace falta una capilla terminada.");
      }
    } else if ((town.levels[place] ?? 0) < TOP) {
      host.refuse(`Primero llevá ese edificio al nivel ${TOP}.`);
    }
    if (masterOf(town, place) >= 0) {
      host.refuse(
        "Otro lote igual ya tiene las obras mayores de todos. Seguí con ese."
      );
    }
    if (town.levels[0] < rule(725, 2)) {
      host.refuse(`Necesitás la comandancia en nivel ${rule(725, 2)}.`);
    }
    const level = this.next(town, place);
    if (level > TOP + rule(725, 0)) {
      host.refuse("Ya está en el nivel máximo.");
    }
    if (nivel !== undefined && nivel !== level) {
      host.refuse("Esa obra ya cambió. Miralo de nuevo.");
    }
    const going = host.jobs(town.owner ?? "");
    if (going.length >= rule(725, 1)) {
      const where = host.town(going[0].town)?.name;
      host.refuse(
        `Tu maestro de obra hace una obra mayor a la vez, y ya tiene una${where ? ` en ${where}` : ""}.`
      );
    }
    const { goods, seconds, wares } = costOf(town, place, level);
    host.pay(town, goods);
    const stop = charge(town, wares);
    if (stop) {
      host.refuse(stop);
    }
    host.store(town);
    host.queue(
      town,
      "mayor",
      { place, qty: 1, seconds: seconds * host.weather(town, now) },
      now
    );
    host.note(`mayor:${work}`, now);
  }

  /** Closes all the breaches of the walls, one after the other. */
  private mend(town: T, now: number) {
    const { host } = this;
    const open = breachesOf(town) - host.mending(town.id);
    if (open <= 0) {
      return host.refuse(
        breachesOf(town)
          ? "Ya están cerrando las brechas."
          : "La muralla no tiene brechas."
      );
    }
    if (host.isBesieged(town.id)) {
      host.refuse("Con el pueblo sitiado nadie puede salir a cerrar brechas.");
    }
    const { goods, seconds } = patchOf(rule);
    host.pay(
      town,
      goods.map((n) => n * open)
    );
    host.store(town);
    host.queue(
      town,
      "brecha",
      { place: MOAT, qty: open, seconds: seconds * host.weather(town, now) },
      now
    );
    host.note("mayor:brecha", now);
  }

  /** Whether a work has to wait for a siege to be over before it ends. */
  isStuck = ({ kind, town }: Job) =>
    kind === "brecha" && this.host.isBesieged(town);
  /** Whether what a work raised has something to stand on: a church needs the
   * chapel that it grew from. */
  holds = ({ done, kind, town, what }: Job) =>
    !(kind === "mayor" && what === CHAPEL) || this.host.hasChapel(town, done);

  /** Calls one off. Half of what it cost comes back, as with any other work. */
  cancel(town: T, id: unknown, now: number) {
    this.undo(town, this.find(town, id), false, now);
    this.host.note("mayor:cancelada", now);
  }

  private find(town: T, id: unknown) {
    const job = this.host
      .jobs(town.owner ?? "")
      .find((j) => j.id === id && j.town === town.id);
    return (
      job ?? this.host.refuse("Esa obra ya no está: terminó o la cancelaste.")
    );
  }

  /** Hurries one, or lets it go on at its usual pace. Nothing is paid now: each
   * hour is, when it is over. */
  private rush(town: T, { obra, si }: Record<string, unknown>, now: number) {
    const { host } = this;
    const { id } = this.find(town, obra);
    if (typeof si !== "boolean") {
      return host.refuse("Decí si querés apurarla o no.");
    }
    if (host.hurry(id, si, now)) {
      host.note(si ? "mayor:apurada" : "mayor:sin apuro", now);
    }
  }

  private undo(town: T, job: Job, isLeaving: boolean, now: number) {
    const { goods, wares } = costOf(town, job.what, this.next(town, job.what));
    const half = (n: number) => Math.floor(n * rule(472));
    this.host.drop(town, job, now);
    credit(town, wares.map(half));
    this.host.back(town, goods.map(half), isLeaving, now);
  }

  /** Whatever was going on in a town that is about to go stops. */
  halt(town: T, now: number) {
    for (const job of this.host.jobs(town.owner ?? "")) {
      if (job.town === town.id) {
        this.undo(town, job, true, now);
      }
    }
  }
}

/** One more in a place. */
export function raise(town: Place, place: number) {
  const n = Math.min(rule(725, 0), (town.grand[place] ?? 0) + 1);
  town.grand = { ...town.grand, [place]: n };
}
/** The guns of a siege hit a town. The walls take it while they have a level that
 * counts: a breach opens and this says so. If not, it is the turn of the ditch.
 * The caller stores the town. */
export function breach(town: Settled & Pick<Place, "grand">): boolean {
  if (!wallsOf(town)) {
    return false;
  }
  town.grand = { ...town.grand, [BREACHES]: breachesOf(town) + 1 };
  return true;
}
/** One breach less. */
export function patched(town: Pick<Place, "grand">) {
  const { [BREACHES]: open = 0, ...rest } = town.grand;
  town.grand = open > 1 ? { ...rest, [BREACHES]: open - 1 } : rest;
}
/** What stood there is gone. */
export function raze(town: Pick<Place, "grand">, place: number) {
  const { [place]: _, ...rest } = town.grand;
  town.grand = rest;
}
