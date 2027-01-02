import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  entrance,
  pathfinder,
  roads,
  routeOf,
  stops,
  whereabouts,
} from "../src/caminos.js";
import { rulebook } from "../src/game.js";
import { within } from "../src/mercado.js";
import { ago, clear } from "../src/niebla.js";
import { daily, lasting, MANGRULLO, objection } from "../src/puestos.js";

const engine = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(engine);
const ways = pathfinder(engine);
const city = (n) => [rule(22, n, 0), rule(22, n, 1)];

test("El camino dibujado es el que usan las reglas", () => {
  let cells = 0;
  for (const road of roads)
    for (const [x, y] of road) {
      assert.equal(rule(58, x, y), 1, `${x},${y}`);
      cells++;
    }
  assert(cells > 1000);
  for (const [x, y, kind, name] of stops) {
    // For the rules a ford, the canoes and a bridge are all a river to cross.
    assert.equal(rule(52, x, y), [1, 2, 3, 2, 2][kind], name);
    assert(rule(58, x, y) === 1 || rule(600, x, y) > 0, name);
  }
});
test("Se encuentra el mejor camino y se puede rodear un lugar", () => {
  const [from, to] = [city(1), city(5)],
    { cost, route } = ways(from, to);
  assert.deepEqual(route.slice(0, 3), [...from, 0]);
  assert.deepEqual(route.slice(-3), [...to, 10_000]);
  const straight = Math.hypot(from[0] - to[0], from[1] - to[1]);
  assert(cost > straight * 0.7 && cost < straight * 1.3);
  const half = Math.floor(route.length / 6) * 3,
    middle = [route[half], route[half + 1]];
  const around = ways(from, to, { around: [middle] });
  assert(around.cost > cost);
  for (let n = 0; n < around.route.length; n += 3)
    assert(
      Math.max(
        Math.abs(around.route[n] - middle[0]),
        Math.abs(around.route[n + 1] - middle[1]),
      ) > 2,
    );
  assert.equal(ways(from, from).cost, 0);
});
test("Quien está en marcha avanza por su ruta", () => {
  const march = {
    depart: 1000,
    arrive: 2000,
    route: [0, 0, 0, 4, 0, 5000, 4, 4, 10_000],
  };
  const at = (now) => {
    const { x, y } = whereabouts(march, now);
    return [x, y];
  };
  assert.deepEqual(at(0), [0, 0]);
  assert.deepEqual(at(1250), [2, 0]);
  assert.deepEqual(at(1750), [4, 2]);
  assert.deepEqual(at(9999), [4, 4]);
  // Whoever left before there were roads.
  const old = { fx: 1, fy: 2, x: 5, y: 6, depart: 0, arrive: 100 };
  assert.deepEqual(routeOf(old), [1, 2, 0, 5, 6, 10_000]);
  assert.equal(whereabouts(old, 50).x, 3);
});
test("Lo visto hace tiempo se dice en palabras", () => {
  const hour = 3_600_000;
  assert.equal(ago(1000), "recién");
  assert.equal(ago(hour / 2), "hace 30 minutos");
  assert.equal(ago(hour), "hace 1 hora");
  assert.equal(ago(30 * hour), "hace 30 horas");
  assert.equal(ago(72 * hour), "hace 3 días");
  assert(clear([[5, 5, 3]], 7, 7));
  assert(!clear([[5, 5, 3]], 8, 8));
});
test("Un mangrullo pide guardia, víveres y con qué llevarlos", () => {
  const town = { levels: [4, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
    good = {
      rule,
      kind: MANGRULLO,
      town,
      troops: [3, 0, 0],
      food: 200,
      far: 10,
      have: 0,
      most: 2,
    };
  assert.equal(objection(good), "");
  const says = (change, what) =>
    assert.match(objection({ ...good, ...change }), what);
  says({ troops: [1, 0, 0] }, /entre 2 y 12/);
  says({ troops: [9, 9, 0] }, /entre 2 y 12/);
  says({ troops: [0, 0, 0], home: 0 }, /No tenés soldados.*cuartel/);
  says({ troops: [1, 0, 0], home: 1 }, /un solo soldado/);
  assert.equal(objection({ ...good, home: 3 }), "");
  says({ food: 1 }, /Para un día/);
  says({ food: 5000 }, /Entran hasta 900/);
  says({ have: 2 }, /Subí una comandancia/);
  says({ far: 99 }, /demasiado lejos/);
  says({ town: { levels: [1, ...town.levels.slice(1)] } }, /nivel 2/);
  says({ town: { levels: [4, 1, 1, 1, 1, 1, 1, 1, 1, 0] } }, /mercado/);
  assert.equal(lasting(rule, daily(rule, [3, 0, 0]) * 3, [3, 0, 0]), "3 días");
  assert.equal(lasting(rule, 100, [0, 0, 0]), "");
});
test("De un trato que viene de un lugar desconocido solo se sabe la distancia", () => {
  const town = { id: 1, x: 10, y: 10 };
  const offer = (id, more) => ({
    id,
    takers: [1],
    to: 0,
    mine: false,
    ...more,
  });
  const sorted = within(
    [
      offer(1, { x: null, y: null, far: 20 }),
      offer(2, { x: 10, y: 15, far: 0 }),
      offer(3, { x: 10, y: 40, far: 0 }),
    ],
    town,
  );
  assert.deepEqual(
    sorted.map((o) => o.id),
    [2, 1, 3],
  );
});
const whereaboutsAt = (route, part) => {
  const { x, y } = whereabouts(
    { depart: 0, arrive: 10_000, route, x: 0, y: 0 },
    part,
  );
  return { x, y };
};
test("Se sabe en qué parte del camino está cada puesto", () => {
  const { route } = ways(city(1), city(5)),
    near = (x, y, a, b) => Math.max(Math.abs(x - a), Math.abs(y - b));
  assert.equal(rule(57), 2);
  /** The first of many small steps that gets close enough. */
  const walk = (x, y) => {
    for (let part = 0; part <= 10_000; part += 5) {
      const at = whereabouts(
        { depart: 0, arrive: 10_000, route, x: 0, y: 0 },
        part,
      );
      if (near(at.x, at.y, x, y) <= 2.01) return part;
    }
    return -1;
  };
  let [met, missed] = [0, 0];
  for (let n = 9; n < route.length - 9; n += 6)
    for (const off of [0, 2, 3, 6]) {
      const [x, y] = [route[n] + off, route[n + 1] - off];
      const [real, found] = [walk(x, y), entrance(route, x, y)];
      if (real === 0) assert.equal(found, -1);
      else if (real < 0) {
        missed++;
        // It only touched it between two steps.
        if (found >= 0)
          assert(
            near(...Object.values(whereaboutsAt(route, found)), x, y) < 2.02,
          );
      } else {
        met++;
        assert(Math.abs(real - found) <= 10, `${real} ${found}`);
      }
    }
  assert(met > 20 && missed > 5, `${met} ${missed}`);
});
