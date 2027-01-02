// The places of a settlement, in the order in which every town keeps their
// levels. The server, the game and the admin read this same list, so whoever
// adds a building or a piece of land only does it here.
//
// To add one: take its number, and leave as `null` those before it that belong
// to somebody else. Nobody sees a null, and no place ever changes its number:
// towns that already exist get a zero for each new one. Where a place stands is
// in juego/src/plano.js, and what the land of `lot` n is, in reglas/mundo.blood.

/** @typedef {{ work: number } | { lot: number } | { shop: number } | null} Place */

const work = (/** @type {number} */ n) => ({ work: n });
const lot = (/** @type {number} */ n) => ({ lot: n });
const shop = (/** @type {number} */ n) => ({ shop: n });

/** @type {Place[]} */
export const PLACES = [
  // The ten that every town has, and that battles know about.
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(work),
  // 10 to 15: the first lots of the country, to the west.
  ...[0, 1, 2, 3, 4, 5].map(lot),
  work(11), // 16: posta
  work(12), // 17: smithy
  work(13), // 18: hospital
  work(14), // 19: artillery
  // 20 to 27: the outskirts, to the east. Three zones: a wood, a plain and a hill.
  ...[6, 7, 8, 9, 10, 11, 12, 13].map(lot),
  ...[0, 1, 2, 3].map(shop), // 28 to 31: shops. See reglas/negocios.js.
  work(20), // 32: establo
  work(21), // 33: ditch and palisade
  work(22), // 34: what the people of each region make. See reglas/generos.js.
  ...[4, 5, 6].map(shop), // 35 to 37: shops that open with a great mercado.
];
/** Places that a battle hears about. */
export const FIXED = 10;
/** The work that each kind of land gives. */
export const LANDS = [1, 2, 3, 4, 10];
/** How many lots there are, and in which one the outskirts begin. */
export const LOTS = PLACES.filter((p) => p && "lot" in p).length;
export const OUTSKIRTS = 6;
/** Lots of the outskirts that go together, because they share their ground. */
export const ZONES = [
  [6, 7],
  [8, 9, 10],
  [11, 12, 13],
];

/** Which lot is in a place, or -1.
 * @param {number} place */
export function lotAt(place) {
  const p = PLACES[place];
  return p && "lot" in p ? p.lot : -1;
}
/** What is built in a place, or -1 if there is nothing there.
 * @param {number} place
 * @param {number[]} land the kind of each lot */
export function workAt(place, land) {
  const p = PLACES[place];
  if (!p) return -1;
  if ("work" in p) return p.work;
  return "lot" in p ? (LANDS[land[p.lot]] ?? -1) : -1;
}
/** Places with a lot of the outskirts, which are opened little by little. */
export const OUTER = PLACES.flatMap((_, n) =>
  lotAt(n) >= OUTSKIRTS ? [n] : [],
);
