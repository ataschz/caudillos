import assert from "node:assert/strict";
import test from "node:test";
import { saddled, spear } from "../src/elenco.js";
import { isAllied } from "../src/auxiliares.js";
import { apart, bearer, gathering } from "../src/sellos.js";

/** A field with soldiers, each [kind, side, x, z, mark]. */
function field(men, ground = 1281) {
  const w = new Float64Array(32 + 24 * men.length);
  w[28] = ground;
  w[31] = -1;
  men.forEach(([k, team, x, z, mark = 0], n) =>
    w.set([k, team, x, z, 100, 100, 0, 0, 0, 0, 0, mark], 32 + 24 * n),
  );
  return w;
}
const at = (n) => 32 + 24 * n;

test("Cada unidad se junta con las suyas y con las de su lado", () => {
  const w = field([
    [4, 0, 0, 0, -14],
    [4, 0, 2, 0, -14],
    [4, 1, 4, 0, -14],
    [4, 0, 5, 0],
    [4, 0, 5, 0, -3],
    [2, 0, 5, 0, -11],
  ]);
  const all = gathering(w, [0, 1, 2, 3, 4, 5].map(at));
  assert.deepEqual(
    all.map(({ team, kind, ids }) => [team, kind, ids.length]),
    [
      [0, 23, 2],
      [1, 23, 1],
      [0, 20, 1],
    ],
  );
});

test("Las letras no saltan de uno a otro por un paso", () => {
  const w = field([
    [4, 0, 0, 0, -14],
    [4, 0, 1, 0, -14],
    [4, 0, 20, 0, -14],
  ]);
  const ids = [0, 1, 2].map(at);
  assert.equal(bearer(w, ids), at(1));
  assert.equal(bearer(w, ids, at(0)), at(0));
  assert.equal(bearer(w, ids, at(2)), at(1));
});

test("Dos sellos en el mismo lugar se ven enteros", () => {
  const spots = apart([
    [100, 100],
    [110, 98],
    [105, 90],
    [300, 100],
  ]);
  const [a, b, c, far] = spots;
  assert.equal(a[1], 100);
  assert.ok(a[1] - b[1] >= 24 && b[1] - c[1] >= 24);
  assert.equal(far[1], 100);
});

test("El lancero va a caballo en las batallas nuevas, y el vecino a pie", () => {
  const men = [
    [2, 0, 0, 0],
    [2, 0, 0, 0, -1],
    [2, 0, 0, 0, -16],
    [3, 0, 0, 0],
  ];
  const ride = (w) => [0, 1, 2, 3].map((n) => saddled(w, at(n)));
  assert.deepEqual(ride(field(men)), [true, false, true, false]);
  assert.deepEqual(ride(field(men, 321)), [false, false, false, false]);
});

test("La lanza baja sobre el que tiene enfrente", () => {
  const w = field([
    [2, 0, 0, 0],
    [3, 1, 0, 3],
  ]);
  const o = { i: at(0), x: 0, y: 0, z: 0, angle: 0 };
  const up = spear(o, w, 0.05);
  assert.ok(up[2][1] > 2.5);
  w[at(0) + 7] = at(1);
  let low;
  for (let n = 0; n < 60; n++) low = spear(o, w, 0.05);
  assert.ok(low[2][1] < 1.7 && low[2][2] > 1.5);
});

test("Un auxiliar no es un jinete de una unidad", () => {
  const w = field([
    [4, 0, 0, 0, -3],
    [4, 0, 0, 0, -4],
    [4, 0, 0, 0, -14],
  ]);
  assert.deepEqual(
    [0, 1, 2].map((n) => isAllied(w, at(n))),
    [true, true, false],
  );
});
