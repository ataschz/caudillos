// The land of a settlement in words and numbers: which works it has room for,
// what they give together and what a free place could turn out to be.
import { EAST, FIELDS, FIRST_LAND, workOf } from "./plano.js";

/** The five kinds of land. Each one gives the good of the same number. */
export const KINDS = [
  { work: 1, face: "granja", name: "Chacra", one: "chacra", many: "chacras" },
  {
    work: 2,
    face: "monte",
    name: "Aserradero",
    one: "aserradero",
    many: "aserraderos",
  },
  { work: 3, face: "veta", name: "Mina", one: "mina", many: "minas" },
  {
    work: 4,
    face: "cantera",
    name: "Cantera",
    one: "cantera",
    many: "canteras",
  },
  {
    work: 10,
    face: "vaqueria",
    name: "Vaquería",
    one: "vaquería",
    many: "vaquerías",
  },
];
/** Kind of land of a place of the plan, or -1 inside the town. */
export const kindOf = (n, land = FIRST_LAND) =>
  FIELDS.includes(n) ? KINDS.findIndex((k) => k.work === workOf(n, land)) : -1;
/** Every place of a settlement where a kind of work fits. */
export const placesOf = (kind, land) =>
  FIELDS.filter((n) => kindOf(n, land) === kind);
export const built = (kind, land, levels) =>
  placesOf(kind, land).filter((n) => levels[n] > 0);
/** Where to go on with a kind of work: the first empty place, or the lowest.
 * Those that are still `shut` wait until there is nothing else. */
export const nextPlace = (kind, land, levels, shut = () => false) =>
  placesOf(kind, land).sort(
    (a, b) => shut(a) - shut(b) || levels[a] - levels[b] || a - b,
  )[0];
/** What nobody works yet, in words, for each kind of land. */
export const LYING = [
  "Tierra negra y llana, buena para el trigo y el maíz.",
  "Monte cerrado: hay madera para años.",
  "Una veta asoma entre las piedras.",
  "Piedra a la vista, lista para cortar.",
  "Pasto alto y ganado cimarrón suelto.",
];
/** The outskirts open as the comandancia grows, and each caudillo chooses which
 * of their places to work: how many are taken, how many may be, the level that
 * gives another one, or 0 if there are no more, and which are shut. `busy` are
 * the places where something is being built. */
export function outskirts(rule, levels, busy = []) {
  const works = (n) => levels[n] > 0 || busy.includes(n),
    taken = EAST.filter(works).length,
    limit = rule(300, levels[0]);
  let next = levels[0] + 1;
  while (next <= 10 && rule(300, next) <= taken) next++;
  return {
    taken,
    limit,
    next: next > 10 ? 0 : next,
    shut: (n) => EAST.includes(n) && !works(n) && taken >= limit,
  };
}

const list = (words) =>
  words.length > 1
    ? words.slice(0, -1).join(", ") + " y " + words.at(-1)
    : (words[0] ?? "");
/** "3 minas, 2 canteras y 1 chacra", with the most plentiful first. */
export function describe(land = FIRST_LAND) {
  return list(
    KINDS.map((k, kind) => [placesOf(kind, land).length, k])
      .filter(([n]) => n)
      .sort((a, b) => b[0] - a[0])
      .map(([n, k]) => `${n} ${n === 1 ? k.one : k.many}`),
  );
}
/** What every work of a kind gives together. The first one counts even before
 * it is built: people always find a little by themselves. */
export function together(kind, land, levels, harvest) {
  const works = built(kind, land, levels);
  return works.length
    ? works.reduce((all, n) => all + harvest(levels[n], n), 0)
    : harvest(0);
}
/** Odds of each kind in a free place, the likeliest first. They add up to 100. */
export function odds(rule, x, y) {
  const all = KINDS.map((_, kind) => {
    const exact = rule(43, x, y, kind) * 100;
    return { kind, exact, percent: Math.floor(exact) };
  });
  let missing = 100 - all.reduce((n, o) => n + o.percent, 0);
  for (const o of [...all].sort(
    (a, b) => b.exact - b.percent - (a.exact - a.percent),
  ))
    if (missing-- > 0) o.percent++;
  return all.sort((a, b) => b.exact - a.exact);
}
/** Kind of a place that gives almost only one thing, or -1. */
export const richIn = (rule, x, y) => rule(47, x, y) - 1;
/** Every place of the map that is rich in something: [x, y, kind]. */
export function riches(rule) {
  const found = [];
  for (let y = 0; y < rule(23, 1); y++)
    for (let x = 0; x < rule(23, 0); x++) {
      const kind = richIn(rule, x, y);
      if (kind >= 0) found.push([x, y, kind]);
    }
  return found;
}
/** Those still worth settling: nobody lives there nor right beside. */
export function vacant(places, towns) {
  const taken = new Set();
  for (const { x, y } of towns)
    for (let i = -1; i < 2; i++)
      for (let j = -1; j < 2; j++) taken.add(`${x + i},${y + j}`);
  return places.filter(([x, y]) => !taken.has(`${x},${y}`));
}
