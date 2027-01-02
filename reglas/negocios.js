// The shops of a town, for the server, the game and the admin. A town keeps one
// number for each place in `shops`: the trade in it, under zero while it is
// closed, or 0. Its level is with those of the other buildings. What each trade
// gives is in reglas/negocios.blood.
import { PLACES } from "./lugares.js";

/** Names of the trades, by their number in the rules. The first is nobody's. */
export const TRADES = [
  "",
  "Pulpería",
  "Fonda",
  "Tahona",
  "Saladero",
  "Curtiembre",
  "Platería",
  "Almacén",
];
export const [PUB, INN, MILL, SALTING, TANNERY, SILVER, STORE] = [
  1, 2, 3, 4, 5, 6, 7,
];
/** Places of the town for shops. */
export const STALLS = PLACES.flatMap((p, n) => (p && "shop" in p ? [n] : []));
/** How many of them the mercado opens up to its level 10. Those after them are of
 * its great works, out of the way, and sell less. */
export const CORNERS = 4;
/** Number of the shop in a place, or -1.
 * @param {number} place */
export const stallAt = (place) => STALLS.indexOf(place);
/** The trade of a place, open or closed, or 0.
 * @param {number[]} shops
 * @param {number} place */
export const tradeAt = (shops, place) => Math.abs(shops[stallAt(place)] ?? 0);

/** @typedef {{ levels: number[], shops: number[] }} Street */
/** The level at which a trade is working, or 0.
 * @param {Street} town
 * @param {number} trade */
export function working({ levels, shops }, trade) {
  const at = STALLS.map((n, i) => (shops[i] === trade ? (levels[n] ?? 0) : 0));
  return Math.max(...at);
}
/** Levels of every shop, also of the closed ones.
 * @param {number[]} levels */
export const counters = (levels) =>
  STALLS.reduce((all, n) => all + (levels[n] ?? 0), 0);
/** What `live` wants to know: all the levels at work, those of each trade, under
 * zero if it is out of the way, and how many people go by. It goes in 128.
 * `finer` is how much more each place gives for its great works, which ask for no
 * more people. On the plains the Saladero has a place of its own, `salting`, and
 * is worth what a shop is, never out of the way.
 * @param {Street} town
 * @param {number} traffic
 * @param {number[]} [finer]
 * @param {{ level: number, more: number }} [salting] */
export function street(
  town,
  traffic,
  finer = [],
  salting = { level: 0, more: 0 },
) {
  const each = TRADES.slice(1).map((_, n) => working(town, n + 1));
  const sold = each.map((level, n) => {
    const at = town.shops.indexOf(n + 1);
    return level && level * (1 + (finer[at] ?? 0)) * (at < CORNERS ? 1 : -1);
  });
  if (salting.level > each[SALTING - 1]) {
    each[SALTING - 1] = salting.level;
    sold[SALTING - 1] = salting.level * (1 + salting.more);
  }
  return [each.reduce((a, b) => a + b, 0), ...sold, traffic];
}
