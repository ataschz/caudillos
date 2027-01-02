// The great works, levels 11 to 15 of every building, for the server and the
// game. A building keeps its level 10 in `levels`, where everything else reads
// it, and how many great works it has goes in `grand`, by its place. What they
// cost and give is in reglas/mayores.blood.
import { PLACES, workAt } from "./lugares.js";
import { stallAt } from "./negocios.js";

/** The chapel has no place among the others, nor levels of its own. */
export const CHAPEL = 100;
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
/** What the great works of a place give. `k` tells one thing from the other.
 * @param {Ask} rule
 * @param {Settled} town
 * @param {number} place */
export function giftAt(rule, town, place, k = 0) {
  const n = raisedAt(town, place);
  return n ? rule(724, greatAt(place, town.land), n, k) : 0;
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
      best = Math.max(best, giftAt(rule, town, place, k));
  }
  return best;
}
/** How much more each place for a shop gives, in their order.
 * @param {Ask} rule
 * @param {Settled} town */
export const finery = (rule, town) =>
  PLACES.flatMap((p, n) => (p && "shop" in p ? [giftAt(rule, town, n)] : []));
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
