import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PLACES } from "../../reglas/lugares.js";
import { STALLS } from "../../reglas/negocios.js";
import { Game } from "../src/game.js";
import {
  EAST,
  FIELDS,
  FIRST_LAND,
  MOAT,
  moved,
  SITES,
  stage,
  workOf,
} from "../src/plano.js";
import { around, later, news } from "../src/vista.js";

const engine = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const WHERE = { map: 1, chapel: 0 };
const town = (level, more = {}) => ({
  id: 3,
  land: FIRST_LAND,
  shops: [0, 0, 0, 0],
  levels: PLACES.map((p, n) => (p ? (more[n] ?? level) : 0)),
});
const see = (t, what) => news(t, later(t, what).town, WHERE);
/** With the size of the town far from changing. */
const steady = (site, level) =>
  see(town(3, { 0: 5, 5: 5, [site]: level - 1 }), { site, level });

test("Casas y mangrullos se cuentan donde los pone el motor", () => {
  for (const [site, kind] of [
    [6, 6],
    [8, 8],
  ])
    for (let level = 1; level <= 10; level++) {
      const place = (l) => {
        const levels = town(0, { [site]: l }).levels,
          game = Game.village(engine, {
            ...{ map: 1, civ: 0, hero: false, troops: [0, 0, 0] },
            levels: levels.slice(0, 10),
          });
        return game
          .all()
          .filter((i) => game.w[i] === kind)
          .map((i) => moved(game.w[i + 2], game.w[i + 3]));
      };
      const before = place(level - 1),
        real = place(level).filter(
          ([x, z]) => !before.some(([a, b]) => a === x && b === z),
        );
      const t = town(0, { [site]: level - 1 }),
        seen = see(t, { site, level });
      const shown = (seen?.spots ?? []).filter(([x, z]) =>
        real.some(([a, b]) => Math.hypot(a - x, b - z) < 0.02),
      );
      assert.equal(shown.length, real.length, `${site} nivel ${level}`);
    }
});
test("Hay vista previa solo donde algo se ve distinto", () => {
  // Watchtowers and houses come every two levels.
  for (const site of [6, 8]) {
    assert(steady(site, 5), `${site}`);
    assert.equal(steady(site, 6), null, `${site}`);
  }
  // The store, the market and the barracks do not grow in the picture.
  for (const site of [5, 7, 9]) assert.equal(steady(site, 3), null);
  assert(see(town(0), { site: 5, level: 1 }));
  // Each level of the ditch and the palisade is another drawing.
  for (let level = 1; level <= 10; level++) assert(steady(MOAT, level));
  // A sawmill and a mine have something new in every level.
  for (const kind of [2, 3]) {
    const n = FIELDS.find((f) => workOf(f) === kind);
    for (let level = 1; level <= 10; level++)
      assert(steady(n, level), `obra ${kind}, nivel ${level}`);
  }
});
test("En un lugar vacío siempre hay algo para mostrar, y la cámara lo encuadra", () => {
  for (const [site, p] of PLACES.entries()) {
    if (!p || site === 0) continue;
    const trade = STALLS.includes(site) ? 1 : undefined,
      seen = see(town(3, { [site]: 0 }), { site, level: 1, trade });
    assert(seen?.spots.length, `${site}`);
    const [x1, z1, x2, z2] = around(seen, site);
    assert(x2 - x1 > 9.9 && z2 - z1 > 9.9, `${site}`);
    if (site === MOAT) assert(x2 - x1 > 34);
    // The houses begin where they are, not where one asks about them.
    else if (site !== 6)
      assert(
        SITES[site][0] > x1 - 1 &&
          SITES[site][0] < x2 + 1 &&
          SITES[site][1] > z1 - 1 &&
          SITES[site][1] < z2 + 1,
        `${site}`,
      );
  }
  assert(EAST.every((n) => SITES[n]));
});
test("Avisa cuando con esa obra el pueblo pasa a ser otro", () => {
  // Nine levels among its ten buildings: with one more it is a pueblo.
  const t = town(0, { 0: 5, 5: 4 });
  assert.equal(stage(t.levels), 0);
  assert.equal(see(t, { site: 0, level: 6 }).grown, 1);
  assert.equal(see(t, { site: 33, level: 1 }).grown, null);
});
test("Mirar no toca nada del pueblo de verdad", () => {
  const t = town(2, { 28: 0 }),
    copy = structuredClone(t),
    { town: seen, doing } = later(t, { site: 28, level: 1, trade: 2 }, [28, 3]);
  assert.deepEqual(t, copy);
  assert.equal(seen.levels[28], 1);
  assert.deepEqual(seen.shops, [2, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(doing, [3]);
});
