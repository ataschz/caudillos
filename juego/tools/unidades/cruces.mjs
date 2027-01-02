// The factions against each other, each one recruiting in its own land and paying
// what the game charges there: horses are cheap or dear, arms cost more far from
// a port and cloth is only made in some provinces. Everybody spends the same.
// `node tools/unidades/nivelar.mjs facciones guardar` measures it and keeps it.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  CLOTH,
  IMPORTS,
  noWares,
  outfitting,
} from "../../../reglas/generos.js";
import { HOMELANDS } from "../../../reglas/tierras.js";
import { ENGINE, GROUNDS, enlist, fightOnce, rule, setupOf } from "./medir.mjs";

/** What the horse of the herd of the town that he takes with him is worth. */
export const HORSE = 60;
/** A faction that pays what anybody does. */
export const ANYONE = 2;
const INTERIOR = 4;
const KINDS = 11;
const GOODS = [0, 1, 2, 3, 4];
/** What a faction spends in one, with his horse, next to the port and with cloth:
 * what the server asks for, from the same rule. */
export const spent = (k, faction, x = -1, y = -1) =>
  GOODS.reduce((n, r) => n + rule(673, k, r, faction, x, y), 0) +
  HORSE * rule(676, k);

/** Cells of every province where a caudillo begins, as [x, y, road to the port]:
 * see servidor/tests/provincias.mjs. */
export const PROVINCES = JSON.parse(
  readFileSync(new URL("./provincias.json", import.meta.url), "utf8"),
);
/** With `GENERO=sin`, whoever has no cloth at home and buys nothing from anybody. */
const BARE = process.env.GENERO === "sin";
/** Recruited so many at a time, so that rounding is nothing. */
const SQUAD = 20;
/** What one costs in a cell, once the first week is over: the goods of the place,
 * the cloth that he takes and, for his arms, the gold that the game asks for being
 * far from a port or the ware that spares it, whatever is cheaper. Wares count as
 * what the game says that they are worth. It is the account of `recruits` in
 * regiones.ts, with the same function. */
export function charge(k, faction, land, [x, y, cells], bare = BARE) {
  const price = spent(k, faction, x, y) - HORSE * rule(676, k);
  const stock = noWares(),
    isMade = rule(630, land) - 1 === CLOTH;
  if (!bare || isMade) stock[CLOTH] = 1e6;
  if (!bare) stock[IMPORTS] = 1e6;
  const { gold, wares } = outfitting(
    rule,
    { stock },
    {
      cloth: rule(682, k) * SQUAD,
      imports: rule(636, k) * SQUAD,
      price: price * SQUAD,
    },
    { far: rule(634, cells, 0), shame: rule(635, 0) },
  );
  return (
    price +
    (gold + wares.reduce((n, v, ware) => n + v * rule(633, ware), 0)) / SQUAD +
    HORSE * rule(676, k)
  );
}
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const books = new Map();
/** What everybody costs in a province, on average. */
export function costsIn(land, faction) {
  const key = `${land}/${faction}`;
  if (!books.has(key)) {
    const each = (k) =>
      mean(PROVINCES[land].map((cell) => charge(k, faction, land, cell)));
    books.set(key, {
      kinds: Array.from({ length: KINDS }, (_, n) => each(20 + n)),
      line: [2, 3, 4].map(each),
    });
  }
  return books.get(key);
}
/** What the list of prices of a province says, with nothing for cloth nor for how
 * far the port is. */
export function listed(land) {
  const [[x, y]] = PROVINCES[land];
  return {
    kinds: Array.from({ length: KINDS }, (_, n) => spent(20 + n, ANYONE, x, y)),
    line: [2, 3, 4].map((k) => spent(k, ANYONE, x, y)),
  };
}
/** Who pays as which faction: without its doctrine, only the Interior pays less
 * for something, as it always did. */
export const payer = (faction, creed) =>
  creed || faction === INTERIOR ? faction : ANYONE;

/** The army of a campaign: two thirds of the line and one of militia, in money. */
export const WAR = {
  mix: [0.25, 0.25, 0.2],
  kinds: { 1: 0.1, 2: 0.1, 3: 0.1 },
};
/** The same when they are in their land: its units go instead of the common ones
 * of their arm, so what is measured is them and not another mix. */
export function relief(own) {
  const mix = [...WAR.mix],
    kinds = { ...WAR.kinds };
  for (const arm of [0, 1, 2]) {
    const mine = own.filter((v) => rule(670, v + 19) === arm + 2);
    for (const v of mine) kinds[v] = WAR.mix[arm] / mine.length;
    if (mine.length) mix[arm] = 0;
  }
  return { kinds, mix };
}

// Large enough for what the port saves to be somebody more, and of many sizes, or
// whether the last rider fits would decide.
// With only two in each ground a pair can move six points out of luck, and with
// eight it is three. `PARTE=4` fights one of every four, to have an idea.
const WIDE = 4,
  PART = Number(process.env.PARTE ?? 1);
const lots = (n, wide) =>
  Array.from({ length: wide }, (_, more) => [
    7000 + 900 * n + 230 * more,
    13850 - 900 * n - 230 * more,
  ]).flat();
const AGAIN = 3000,
  ROUNDS = 4;
/** What is left of a side for the next battle: who did not fall, who had only
 * scattered, counted as the server does, and who is recruited since then. */
export function after(side, left) {
  const back = (fell, loose) =>
    rule(689, fell, Number(loose > 0), side.creed - 1);
  const fresh = enlist(AGAIN, side.army, side.pays, side.change);
  return {
    ...side,
    change: fresh.change,
    troops: side.troops.map(
      (n, k) => left.troops[k] + back(n - left.troops[k], 0) + fresh.troops[k],
    ),
    kinds: Object.fromEntries(
      Object.entries(side.kinds).map(([v, n]) => [
        v,
        (left.kinds[v] ?? 0) +
          back(n - (left.kinds[v] ?? 0), rule(671, Number(v) + 19)) +
          fresh.kinds[v],
      ]),
    ),
  };
}
/** How many battles of every hundred the first of each duel wins, in campaigns of
 * ROUNDS in every ground and from both sides. They are all fought at once: one
 * after another, most of the time would go in waiting for the last battle. */
export async function campaigns(duels) {
  const wars = duels
    .flatMap(({ sides, wide = WIDE }, at) =>
      GROUNDS.flatMap((ground, n) =>
        [false, true].flatMap((turned) =>
          lots(n, wide).map((lot) => ({
            duel: at,
            ground,
            turned,
            sides: sides.map((side) => ({
              ...side,
              ...enlist(lot, side.army, side.pays),
            })),
            won: 0,
          })),
        ),
      ),
    )
    .filter((_, n) => Math.floor(n * 0.618034 * PART) % PART === 0);
  for (let round = 0; round < ROUNDS; round++) {
    const flip = (w) => (round % 2 === 1) !== w.turned;
    const out = await fightOnce(
      wars.map((w, n) => ({
        luck: [0.1, 0.37, 0.53].map((k) => ((n + 1) * k + round * 0.31) % 1),
        setup: setupOf({
          ground: w.ground,
          sides: flip(w) ? [w.sides[1], w.sides[0]] : w.sides,
        }),
      })),
    );
    wars.forEach((w, i) => {
      const left = flip(w) ? [out[i].left[1], out[i].left[0]] : out[i].left;
      if (out[i].won !== flip(w)) w.won++;
      w.sides = w.sides.map((s, n) => after(s, left[n]));
    });
  }
  return duels.map((_, n) => {
    const mine = wars.filter((w) => w.duel === n);
    return (100 * mine.reduce((t, w) => t + w.won, 0)) / (mine.length * ROUNDS);
  });
}

export const PAIRS = [0, 1, 2, 3, 4].flatMap((a) =>
  [0, 1, 2, 3, 4].filter((b) => b > a).map((b) => [a, b]),
);
/** With no doctrine, with it, and with the unit of each province too. */
export const COLUMNS = [
  ["sin doctrina", 0, false],
  ["con doctrina", 1, false],
  ["con lo de su tierra", 1, true],
];
const COLUMN = process.env.COLUMNA;
/** Somebody of a faction who recruits in a province of its land. */
function settled(faction, land, creeds, home) {
  const unit = home ? rule(672, land) - 19 : 0;
  return {
    army: unit > 0 ? relief([unit]) : WAR,
    creed: creeds ? faction + 1 : 0,
    faction,
    pays: costsIn(land, payer(faction, creeds)),
  };
}
/** Every province of each faction against all of those of the others. `all` has,
 * for each pair of PAIRS, how often the first wins, and `lands` how each province
 * does against the rest. All the pairs fight about as many battles. */
export async function crosses() {
  const columns = COLUMNS.filter(([t]) => !COLUMN || t.includes(COLUMN));
  const meets = columns.flatMap(([title, creeds, home]) =>
    PAIRS.flatMap(([a, b]) => {
      const many = HOMELANDS[a].length * HOMELANDS[b].length;
      return HOMELANDS[a].flatMap((p) =>
        HOMELANDS[b].map((q) => ({
          a,
          b,
          p,
          q,
          sides: [settled(a, p, creeds, home), settled(b, q, creeds, home)],
          title,
          wide: Math.ceil(WIDE / many),
        })),
      );
    }),
  );
  const got = await campaigns(meets);
  /** How often the first wins, in those that are so. */
  const often = (test) => mean(got.filter((_, n) => test(meets[n])));
  return Object.fromEntries(
    columns.map(([title]) => [
      title,
      {
        all: PAIRS.map(([a, b]) =>
          Math.round(often((m) => m.title === title && m.a === a && m.b === b)),
        ),
        lands: HOMELANDS.map((own, f) =>
          own.map((land) =>
            Math.round(
              mean(
                PAIRS.filter((pair) => pair.includes(f)).map(([a, b]) => {
                  const isFirst = a === f;
                  const wins = often(
                    (m) =>
                      m.title === title &&
                      m.a === a &&
                      m.b === b &&
                      (isFirst ? m.p : m.q) === land,
                  );
                  return isFirst ? wins : 100 - wins;
                }),
              ),
            ),
          ),
        ),
      },
    ]),
  );
}

/** What was measured the last time, by `nivelar.mjs facciones guardar`. */
export const MEASURED = new URL("./cruces.json", import.meta.url);
/** The engine and everything that measures with it, in one word: if any of it is
 * another, what was measured is of no use. */
export function markOf(more = []) {
  const hash = createHash("sha256");
  for (const file of [
    ENGINE,
    ...[
      "./cruces.mjs",
      "./medir.mjs",
      "./armar.js",
      "./batalla.mjs",
      "./provincias.json",
      "../../../reglas/tierras.js",
      "../../../reglas/generos.js",
      ...more,
    ].map((path) => new URL(path, import.meta.url)),
  ])
    hash.update(createHash("sha256").update(readFileSync(file)).digest());
  return hash.digest("hex");
}
