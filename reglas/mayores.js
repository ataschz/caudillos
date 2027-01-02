// The great works, levels 11 to 15 of every building, for the server and the
// game. A building keeps its level 10 in `levels`, where everything else reads
// it, and how many great works it has goes in `grand`, by its place. What they
// cost and give is in reglas/mayores.blood.
import { LANDS, PLACES, workAt } from "./lugares.js";
import { SILVER, stallAt, tradeAt } from "./negocios.js";

/** The chapel has no place among the others, nor levels of its own. */
export const CHAPEL = 100;
/** Nor do the breaches that guns opened in the walls: how many there are goes
 * with the great works, in a number that is no place. */
export const BREACHES = 101;
/** The ditch, which the walls of adobe stand on. */
export const MOAT = 33;
/** What a great work is raised on, as the rules count them. Any shop is the
 * same to them. */
export const [SHOP, TEMPLE] = [30, 31];
const TOP = 10;

/** @typedef {{ grand?: Record<string, number>, levels: number[] }} Raised */
/** @typedef {Raised & { land: number[] }} Settled */
/** @typedef {(op: number, a: number, b: number, c: number) => number} Ask */

/** The building of a place, as the rules of great works count it, or -1.
 * @param {number} place
 * @param {number[]} land */
export function greatAt(place, land) {
  if (place === CHAPEL) return TEMPLE;
  return stallAt(place) >= 0 ? SHOP : workAt(place, land);
}
/** How many great works a place has. Without the ten levels under them they are
 * worth nothing.
 * @param {Raised} town
 * @param {number} place */
export const raisedAt = ({ grand, levels }, place) =>
  place === CHAPEL || (levels[place] ?? 0) >= TOP ? (grand?.[place] ?? 0) : 0;
/** Breaches that the walls of a town have now.
 * @param {Raised} town */
export const breachesOf = ({ grand }) => grand?.[BREACHES] ?? 0;
/** Those of a place that count: each breach takes one from the walls.
 * @param {Raised} town
 * @param {number} place */
export const standingAt = (town, place) =>
  Math.max(0, raisedAt(town, place) - (place === MOAT ? breachesOf(town) : 0));
/** What the great works of a place give. `k` tells one thing from the other.
 * Those of a work of the country are for all the others of its kind.
 * @param {Ask} rule
 * @param {Settled} town
 * @param {number} place */
export function giftAt(rule, town, place, k = 0) {
  const work = greatAt(place, town.land);
  if (LANDS.includes(work)) return giftOf(rule, town, work, k);
  const n = standingAt(town, place);
  return n ? rule(724, work, n, k) : 0;
}
/** The best that a town gets out of the great works of a building, wherever they
 * are.
 * @param {Ask} rule
 * @param {Settled} town
 * @param {number} work */
export function giftOf(rule, town, work, k = 0) {
  let best = 0;
  for (const key in town.grand) {
    const place = Number(key);
    if (greatAt(place, town.land) === work)
      best = Math.max(best, standingAt(town, place));
  }
  return best ? rule(724, work, best, k) : 0;
}
/** The other work of the same kind that has the great works of all of them, or
 * -1. A second one would give nothing.
 * @param {Settled} town
 * @param {number} place */
export function masterOf(town, place) {
  const work = greatAt(place, town.land);
  if (!LANDS.includes(work)) return -1;
  const has = raisedAt(town, place);
  return PLACES.findIndex(
    (_, n) =>
      n !== place && greatAt(n, town.land) === work && raisedAt(town, n) > has,
  );
}
/** What closing one breach takes: goods, and seconds.
 * @param {Ask} rule */
export const patchOf = (rule) => ({
  goods: [0, 1, 2, 3, 4].map((r) => rule(726, r, 0, 0)),
  seconds: rule(727, 0, 0, 0),
});
/** Which of the gifts of a shop is that of its trade: the silversmith has one of
 * its own.
 * @param {number} trade */
export const fineOf = (trade) => (trade === SILVER ? 1 : 0);
/** How much more each place for a shop gives, in their order.
 * @param {Ask} rule
 * @param {Settled & { shops?: number[] }} town */
export const finery = (rule, town) =>
  PLACES.flatMap((p, n) =>
    p && "shop" in p
      ? [giftAt(rule, town, n, fineOf(tradeAt(town.shops ?? [], n)))]
      : [],
  );
/** What level of a place takes: goods, what comes from other regions as
 * [which, how many], and seconds.
 * @param {Ask} rule
 * @param {number} work
 * @param {number} level */
export const billOf = (rule, work, level) => ({
  goods: [0, 1, 2, 3, 4].map((r) => rule(720, work, level, r)),
  seconds: rule(723, work, level, 0),
  wares: [0, 1].map((i) => [
    rule(721, work, level, i),
    rule(722, work, level, i),
  ]),
});
