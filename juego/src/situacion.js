// What the Cartilla may say of whoever reads it: the town they have on screen
// and who they are. It is only ever asked with their own town, never with
// somebody else's. To show something more, add it to `values`: that name can
// then be used in the pages, as docs/cartilla/LEEME.md tells.
import { OUTER, PLACES, workAt } from "../../reglas/lugares.js";
import { counters } from "../../reglas/negocios.js";

/** The works as the pages call them, with their number. */
export const WORKS = {
  comandancia: [0, "la comandancia"],
  chacra: [1, "la chacra"],
  aserradero: [2, "el aserradero"],
  mina: [3, "la mina"],
  cantera: [4, "la cantera"],
  galpon: [5, "el galpón"],
  casas: [6, "las casas"],
  cuartel: [7, "el cuartel"],
  mangrullo: [8, "el mangrullo"],
  mercado: [9, "el mercado"],
  vaqueria: [10, "la vaquería"],
  posta: [11, "la posta"],
  herreria: [12, "la herrería"],
  hospital: [13, "el hospital"],
  parque: [14, "el parque de artillería"],
  establo: [20, "el establo"],
  zanja: [21, "la zanja"],
  oficio: [22, "el oficio de la tierra"],
};

const placesOf = ({ land }, work) =>
  PLACES.flatMap((_, n) => (workAt(n, land) === work ? [n] : []));
/** The highest level of a work in a town: there may be many chacras. */
export const levelOf = (town, work) =>
  Math.max(0, ...placesOf(town, work).map((n) => town.levels[n] ?? 0));
/** The level of the first one, the one of the town itself: it is what the rules
 * look at when they ask for the chacra of a town and not for its best one. */
export const centerOf = (town, work) =>
  town.levels[placesOf(town, work)[0]] ?? 0;
/** Where to ask about a work: the best one there is, or the first place for it.
 * The outskirts go last, because they may still be shut. Nothing if the land of
 * the town does not have it. */
export function placeOf(town, work) {
  const all = placesOf(town, work);
  return all.sort(
    (a, b) =>
      (town.levels[b] ?? 0) - (town.levels[a] ?? 0) ||
      OUTER.includes(a) - OUTER.includes(b) ||
      a - b,
  )[0];
}
/** `leader` has the faction and the skill. `many`: there are more towns. */
export const situation = ({ leader, many, town }) => ({
  center: (work) => centerOf(town, work),
  level: (work) => levelOf(town, work),
  town: many ? town.name : "",
  values: {
    faccion: leader.faction,
    habilidad: leader.skill,
    negocios: counters(town.levels),
  },
});
