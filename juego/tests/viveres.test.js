import test from "node:test";
import assert from "node:assert/strict";
import { crossroads } from "../src/cruce.js";
import { supplies } from "../src/viveres.js";

const town = { id: 1, name: "El <Sauce>", x: 1, y: 0, carts: 100 };
const m = {
  id: 8,
  kind: "ataque",
  troops: [1, 0, 0, 0, 0],
  depart: 1,
  arrive: 50000,
  fx: 1,
  fy: 0,
  x: 3,
  y: 0,
  viveres: { food: 10, mules: 1, each: 2 },
};
const on = {
  draft: { reponer: 8 },
  state: { towns: [town], revision: { desde: 1 } },
  town,
  now: 2,
  has: () => 200,
  clock: () => "un rato",
  pace: () => 1,
  ways: () => ({ route: [1, 0, 0] }),
  seconds: () => 1,
  cartMs: () => 1000,
  rule: (k) => ({ 58: 1, 313: 2, 295: 60, 292: 2 })[k],
  cross: { escort: () => "<details>Sumar escolta</details>" },
};

test("La columna propia muestra cuánto le cabe y ofrece escolta desde el día del cambio", () => {
  assert.equal(supplies({ ...on, state: {} }, m), "");
  for (const kind of ["abasto", "vuelta", "venta", "chasqui"])
    assert.equal(supplies(on, { ...m, kind }), "");
  const html = supplies(on, m);
  assert.match(html, /54 de alimento/);
  assert.match(html, /Sumar escolta/);
  assert.match(html, /El &lt;Sauce&gt;/);
  assert.match(html, /value="54"/);
  assert.match(
    supplies({ ...on, ways: () => ({ isLost: true, route: [] }) }, m),
    /No la alcanzás/,
  );
});

test("La escolta sale del pueblo elegido aunque estés mirando otro", () => {
  const from = { troops: [0, 3, 0] };
  const cross = crossroads({
    state: () => ({ cruce: false }),
    draft: () => ({ viveres_0: 2, viveres_1: 4 }),
    town: () => ({ troops: [8, 0, 0] }),
    spare: (t) => t.troops,
  });
  assert.deepEqual(cross.chosen("viveres", from), { escolta: [0, 3, 0] });
});

test("Podés cambiar de pueblo si el cerco está cerrado o el pueblo se sublevó", () => {
  for (const siege of [{ cerrado: true }, { etapa: "alzado" }]) {
    const state = { ...on.state, cercos: [{ town: town.id, ...siege }] };
    const html = supplies({ ...on, state }, m);
    assert.match(html, /name="desde"/);
    assert.match(html, /cerco cerrado|se sublevó/);
    assert.doesNotMatch(html, /name="carga"|Sumar escolta/);
  }
  const state = { ...on.state, cercos: [{ town: town.id, cerrado: false }] };
  assert.match(supplies({ ...on, state }, m), /name="carga"/);
});

test("No ofrece víveres si la tropa come del pueblo, incluso con lo puesto", () => {
  for (const viveres of [undefined, { guests: 1 }, { light: true }])
    assert.equal(supplies(on, { ...m, viveres }), "");
  assert.match(
    supplies(on, { ...m, viveres: { food: 0, each: 2 } }),
    /Mandar víveres/,
  );
});

test("Al redibujar no vuelve a buscar todos los caminos de una columna larga", () => {
  let searches = 0;
  const long = {
    ...m,
    route: [1, 0, 0, 201, 0, 8000, 201, 50, 10000],
    arrive: 1_000_000,
  };
  const page = {
    ...on,
    ways: () => {
      searches++;
      return { route: [], isLost: true };
    },
  };
  assert.match(supplies(page, long), /No la alcanzás/);
  const count = searches;
  assert.ok(count > 60);
  supplies({ ...page, now: 20 }, long);
  assert.equal(searches, count);
  const far = { ...town, x: 190, y: 242 };
  supplies({ ...page, town: far }, { ...long, arrive: 10000 });
  assert.equal(searches, count);
});
