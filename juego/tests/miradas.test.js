import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";

registerHooks({
  load: (url, context, next) =>
    /\.(webp|png|jpg|svg)$/.test(url)
      ? { format: "module", shortCircuit: true, source: 'export default ""' }
      : next(url, context),
});
const { glances, guarded, odds, percent } = await import("../src/miradas.js");
const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const NOW = 1e12;
const WORKS = {
  0: ["Comandancia", "casa"],
  1: ["Chacra", "granja"],
  8: ["Mangrullo", "m"],
};
const board = (state = {}, draft = {}) =>
  glances({
    clockTag: () => "1:00",
    draft,
    fmt: String,
    hour: () => "10:00",
    now: () => NOW,
    plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
    rule,
    state: { reports: [], ...state },
    tile: (face) => `<i>${face}</i>`,
    works: WORKS,
  });
const spied = (more = {}) => ({
  guardia: [40, 60],
  kind: "mirada",
  manner: "espiar",
  n: 3,
  negocios: [],
  obras: [0, 1, 8],
  place: "Los Talas",
  user: "Ceferina",
  when: NOW - 3_600_000,
  x: 5,
  y: 6,
  ...more,
});

test("La chance se da entre dos números que siempre incluyen la real", () => {
  const pictures = [
    [undefined, [0, 10], [0, 400]],
    [spied(), [1, 10], [40, 59]],
    [spied({ obras: [0] }), [0, 0], [40, 59]],
    [
      spied({
        guardia: undefined,
        obras: [
          [0, 5],
          [8, 4],
        ],
      }),
      [4, 4],
      [0, 400],
    ],
    [spied({ guardia: [1000, 0] }), [1, 10], [1000, 2000]],
  ];
  for (const [seen, towers, guards] of pictures)
    for (const n of [1, 2, 3]) {
      const [low, high] = odds(rule, n, seen);
      for (let tower = towers[0]; tower <= towers[1]; tower++)
        for (const guard of guards) {
          const real = rule(440, n, tower, guard);
          assert.ok(low <= real && real <= high, `${low} ${real} ${high}`);
        }
    }
  assert.deepEqual(odds(rule, 1), [10, 70]);
  assert.equal(percent([10, 70]), "10 a 70 %");
  assert.equal(percent([30, 30]), "30 %");
});

test("La tropa se dice sin el número justo", () => {
  assert.equal(guarded([40, 60], 3), "Tropa: unos 40 a 60");
  assert.equal(guarded([0, 5], 3), "Tropa: menos de 5");
  assert.equal(guarded([1000, 0], 2), "Tropa: más de 1000");
  assert.equal(guarded([0, 10], 1), "Casi nadie, menos de 10");
  assert.equal(guarded([10, 60], 1), "Poca tropa, unos 10 a 60");
  assert.equal(guarded([60, 250], 1), "Bastante tropa, unos 60 a 250");
  assert.equal(guarded([1000, 0], 1), "Muchísima tropa, más de 1000");
});

test("A cada pueblo se le ofrece solo lo que se puede", () => {
  const { ways } = board({ visitas: { espera: [], invitan: ["Tito"] } });
  assert.deepEqual(ways({ near: true }), []);
  assert.deepEqual(ways({}), ["mirar"]);
  assert.deepEqual(ways({ user: "Ana" }), ["mirar", "espiar"]);
  assert.deepEqual(ways({ near: true, user: "Ana" }), ["espiar"]);
  assert.deepEqual(ways({ near: true, sheltered: 1, user: "Ana" }), []);
  assert.deepEqual(ways({ ally: true, near: true, user: "Ana" }), ["visitar"]);
  assert.deepEqual(ways({ near: true, user: "Tito" }), ["espiar", "visitar"]);
});

test("El panel muestra lo último que se vio, con su fecha", () => {
  const on = board({
    reports: [spied({ why: "descubierto", obras: undefined }), spied()],
  });
  assert.match(on.memory(5, 6), /Lo que espiaste, hace/);
  assert.match(on.memory(5, 6), /unos 40 a 60/);
  assert.equal(on.memory(5, 7), "");
  const text = on.plan("espiar", { user: "Ceferina", x: 5, y: 6 });
  assert.match(text, /Según lo que viste hace 1 hora/);
  assert.match(on.objection("espiar", "Ceferina", 0), /0 chasquis/);
  const waiting = board({
    visitas: { espera: [["Ceferina", NOW + 5]], invitan: [] },
  });
  assert.match(waiting.objection("espiar", "Ceferina", 3), /Hace poco/);
  assert.equal(waiting.objection("mirar", "Ceferina", 3), "");
});

test("Una visita junta las obras iguales y dice sus niveles", () => {
  const on = board();
  const text = on.detail(
    spied({
      guardia: undefined,
      manner: "visitar",
      obras: [
        [0, 7],
        [1, 3],
        [1, 5],
      ],
    }),
  );
  assert.match(text, /Chacra<\/span><b>5 · 3<\/b>/);
  assert.ok(!text.includes("Tropa"));
  for (const why of ["cerrado", "descubierto", "nadie", "protegido"]) {
    const r = spied({ obras: undefined, why });
    assert.ok(on.headline(r) && on.detail(r).length > 20);
    assert.ok(!/undefined/.test(on.headline(r) + on.detail(r)));
  }
});

test("La lealtad se nombra recién desde la revisión", () => {
  const visit = { at: NOW, kind: "visitante", place: "Los Talas", user: "Ana" };
  const told = (state) => board(state).detail(visit);
  assert.match(told(), /Vio tus edificios y sus niveles\./);
  assert.match(
    told({ revision: { desde: NOW - 1 } }),
    /Vio tus edificios, sus niveles y la lealtad\./,
  );
  // Whoever came before did not see it.
  assert.doesNotMatch(told({ revision: { desde: NOW + 1 } }), /lealtad/);
});
