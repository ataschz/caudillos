import { FIRST_UNIT } from "../../reglas/unidades.js";
import { kindOf, teams } from "./artilleria";
import { rule } from "./motor";
import { count, sum } from "./unidades";

// What an expedition carries to eat. Only those who go far to attack somebody
// load anything: the others live off their town, as everybody did before. The
// sums are in reglas/provisiones.blood, which the browser reads too.
const HOUR = 3_600_000;

/** What goes with an army besides what it takes from others. */
export interface Load {
  /** Riders of an allied nation who go with them. They are not among the
   * troops: see auxiliares.ts. */
  allied?: number;
  /** Of that food, what is dried meat, counted as the food that it feeds like.
   * They eat it last, and what is left goes back to the store as it was. */
  dried?: number;
  fedAt?: number;
  /** Food when they set out, or when they got there once they are in a battle.
   * Without it, their town feeds them wherever they are. */
  food?: number;
  /** Beaten soldiers who come along, to live in the town they get to. */
  guests?: number;
  /** They took only what they had on them, so they cannot go much farther. */
  light?: boolean;
  /** Horses that some of them ride, besides those of the riders. */
  mounts?: number;
  mules?: number;
}

/** What is still dried meat of the food that there is. */
export const salted = ({ dried = 0, food = 0 }: Load) => Math.min(dried, food);

const FOOT = 2;
const RIDER = 4;
/** What some horses eat in an hour. */
const fodder = (horses: number) => horses * (rule(7, RIDER) - rule(7, FOOT));
/** And its people, those on horseback too. */
const rations = (troops: number[], guests: number) =>
  sum(troops.slice(0, FIRST_UNIT).map((n, i) => n * rule(7, kindOf(i)))) -
  fodder(troops[RIDER - 2] ?? 0) +
  guests * rule(7, FOOT);
/** Food that an army goes through in an hour. Whoever else has to be fed on the
 * way is counted here, and nowhere else. */
export const appetite = (
  troops: number[],
  { allied = 0, guests = 0, mounts = 0 }: Load = {}
) =>
  rations(troops, guests) +
  fodder((troops[RIDER - 2] ?? 0) + mounts) +
  allied * rule(7, RIDER);

/** What some soldiers need for a way there and back of so many hours. With
 * `more`, also for some people to come back with them. Guns have their own
 * mules, however near they go. */
export function outfit(
  troops: number[],
  hours: number,
  more: boolean,
  others: Pick<Load, "allied" | "mounts"> = {}
): Load {
  const each = appetite(troops, others);
  const extra = more
    ? rule(290, appetite([], { guests: rule(294, count(troops)) }), hours / 2)
    : 0;
  if (!each || (hours <= rule(292) && !extra)) {
    return { light: true, mules: teams(troops) || undefined };
  }
  const food = rule(290, each, hours) + extra;
  return { food, mules: rule(291, food, each, hours) + teams(troops) };
}

/** What is left of it at a moment, if they had any. */
export function leftover(
  march: { depart: number; trip: Load; troops: number[] },
  now: number,
  haste: number
) {
  const { food } = march.trip;
  if (food === undefined) {
    return;
  }
  const hours =
    (Math.max(0, now - (march.trip.fedAt ?? march.depart)) * haste) / HOUR;
  return Math.max(0, food - appetite(march.troops, march.trip) * hours);
}

/** How many of those who gave themselves up can be fed on the way home, which
 * takes some hours, and what will be left when they get there. */
export function quarter(
  load: Load,
  {
    fell,
    hours,
    left,
    yielded,
  }: {
    fell: number;
    hours: number;
    left: number[];
    yielded: number;
  }
) {
  if (load.food === undefined) {
    // Each one who fell had something to eat.
    return { guests: load.light ? Math.min(yielded, fell) : 0 };
  }
  const { food } = load;
  const each = (guests: number) => appetite(left, { ...load, guests });
  let guests = 0;
  while (guests < yielded && rule(290, each(guests + 1), hours) <= food) {
    guests += 1;
  }
  const surplus = food - each(guests) * hours;
  return { guests, surplus: Math.max(0, Math.floor(surplus)) };
}
