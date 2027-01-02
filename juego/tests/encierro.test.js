// Nobody is ever shut in by the rivers, wherever they live.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { FEET, pathfinder, stops, WHEELS } from "../src/caminos.js";
import { rulebook } from "../src/game.js";

const module = await WebAssembly.compile(
  await readFile(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(module);
const [COLS, ROWS] = [rule(23, 0), rule(23, 1)],
  ALL = COLS * ROWS;
const AROUND = [-1, 0, 1].flatMap((b) => [-1, 0, 1].map((a) => [a, b]));
const at = (x, y) => x + y * COLS;
const province = Array.from(
  { length: ALL },
  (_, i) => rule(13, i % COLS, Math.floor(i / COLS)) % 32,
);
/** Where one can step from every cell, and the passes that it takes. */
const next = Array.from({ length: ALL }, (_, i) => {
  const [x, y] = [i % COLS, Math.floor(i / COLS)];
  return AROUND.flatMap(([a, b]) => {
    const [u, v] = [x + a, y + b];
    if (!(a || b) || u < 0 || v < 0 || u >= COLS || v >= ROWS) return [];
    if (!rule(609, x, y, u, v)) return [];
    const taken = rule(601, x, y, u, v)
      ? [
          [x, y],
          [u, v],
        ]
          .filter((spot) => rule(600, ...spot))
          .map((spot) => at(...spot))
      : [];
    return [[at(u, v), taken]];
  });
});
/** Everywhere one can get from a cell, with some passes closed. */
function reach(from, shut = -1) {
  const seen = new Uint8Array(ALL),
    queue = [from];
  seen[from] = 1;
  for (const i of queue)
    for (const [j, taken] of next[i]) {
      if (seen[j] || (taken.length && taken.every((p) => p === shut))) continue;
      seen[j] = 1;
      queue.push(j);
    }
  return seen;
}
const cities = Array.from({ length: 36 }, (_, n) => [
  rule(22, n + 1, 0),
  rule(22, n + 1, 1),
]);
const homes = Array.from({ length: ALL }, (_, i) => i).filter((i) =>
  rule(24, i % COLS, Math.floor(i / COLS)),
);
const whole = reach(at(...cities[0]));
/** Islands: their people take a boat, as there is no pass to give them. */
const ashore = homes.filter((i) => whole[i]);

test("Desde cualquier lugar donde se puede fundar hay un camino", () => {
  assert(homes.length > 10_000);
  const alone = homes.length - ashore.length;
  assert(alone / homes.length < 0.002, `${alone} de ${homes.length} en islas`);
  // Somebody always takes them across, so they are not shut in either.
  const find = pathfinder(module);
  for (const i of homes.filter((i) => !whole[i]).slice(0, 20))
    for (const who of [FEET, WHEELS])
      assert(
        find([i % COLS, Math.floor(i / COLS)], cities[0], { who }).cost > 0,
      );
});
test("Las ciudades siguen unidas, a pie y en carreta", () => {
  for (const spot of cities) assert(whole[at(...spot)], `${spot}`);
  const find = pathfinder(module);
  for (const who of [FEET, WHEELS])
    for (const spot of cities.slice(1)) {
      const { cost } = find(cities[0], spot, { who });
      assert(
        cost > 0 &&
          cost < 2.2 * Math.hypot(...spot.map((v, k) => v - cities[0][k])),
        `${spot}: ${cost}`,
      );
    }
});
test("De cada provincia se sale por dos lugares como mínimo", () => {
  for (let p = 1; p <= 23; p++) {
    const exits = new Set();
    for (const i of homes) {
      if (province[i] !== p) continue;
      for (const [j, taken] of next[i])
        if (province[j] !== p) exits.add(taken[0] ?? i);
    }
    assert(exits.size >= 2, `provincia ${p}: ${exits.size}`);
  }
});
test("Aunque cierren cualquier paso, nadie queda encerrado", () => {
  for (const [x, y, , name] of stops) {
    if (!rule(600, x, y)) continue;
    const seen = reach(at(...cities[0]), at(x, y));
    const cut = ashore.filter((i) => !seen[i]);
    assert.equal(cut.length, 0, `${name}: ${cut.length}`);
  }
});
