// Soldiers between settlements of the same person: from where to where, who is
// on the way and whether there is room for them. The server decides.
import { heads, kindOf } from "./artilleria.js";
import { forNothing } from "./unidades.js";

const FOOD = 0,
  GOLD = 2;
const total = (list) => list.reduce((a, b) => a + b, 0);

/** Which settlement they leave and which one they go to. `way` is "mandar",
 * from the one on screen, or "traer", towards it. */
export function errand(towns, town, way, chosen) {
  const others = towns.filter((o) => o.id !== town.id);
  if (!way || !others.length) return null;
  const staffed = (o) => total(o.troops.slice(0, 3)) > 0;
  const other =
    others.find((o) => o.id === chosen) ??
    (way === "traer" ? others.find(staffed) : null) ??
    others[0];
  return way === "traer"
    ? { from: other, to: town, other, others }
    : { from: town, to: other, other, others };
}
/** Soldiers on their way to a settlement, the first to arrive first. */
export const coming = (marches, { x, y }) =>
  marches
    .filter(
      (m) =>
        (m.kind === "refuerzo" || m.kind === "vuelta") &&
        m.x === x &&
        m.y === y &&
        total(m.troops) + m.hero > 0,
    )
    .sort((a, b) => a.arrive - b.arrive);
/** What will be missing where they arrive. They stay all the same, so this only
 * warns. Those who set out from there already have their place and their food. */
export function strain({ allied = 0, rule, to, troops, marches }) {
  if (!total(troops))
    return { broke: false, crowded: false, hungry: false, places: 0 };
  const guests = coming(marches, to).filter((m) => m.origin !== to.id);
  const eat = (list) => total(list.map((n, i) => n * rule(7, kindOf(i))));
  const earn = (list) =>
    total(list.map((n, i) => n * rule(87, kindOf(i)))) - forNothing(rule, list);
  const places = Math.max(
    0,
    to.room -
      to.people -
      to.mouths -
      total(guests.map((m) => heads(rule, m.troops))),
  );
  return {
    broke:
      to.rates[GOLD] - total(guests.map((m) => earn(m.troops))) - earn(troops) <
      0,
    crowded: heads(rule, troops) > places,
    hungry:
      to.rates[FOOD] -
        total(guests.map((m) => eat(m.troops))) -
        eat([
          ...troops.slice(0, 2),
          (troops[2] ?? 0) + allied,
          ...troops.slice(3),
        ]) <
      0,
    places,
  };
}
