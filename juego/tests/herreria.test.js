import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Game, rulebook } from "../src/game.js";
import { defence, rack, smithy } from "../src/herreria.js";
import { FORGE } from "../src/plano.js";

const engine = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(engine);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const town = (more = {}) => {
  const levels = new Array(18).fill(1);
  levels[FORGE] = 3;
  return {
    folk: [5, 5, 5, 5, 5, 5, 30, 30, 5],
    forge: { lances: 6, out: true },
    id: 1,
    jobs: [],
    levels,
    res: [500, 500, 500, 500, 0],
    troops: [4, 0, 0, 0],
    ...more,
  };
};
const on = (more = {}) => ({
  clockTag: (at) => `[${at}]`,
  draft: {},
  each: (fn) => [0, 1, 2, 3, 4].map(fn),
  has: (t, r) => t.res[r],
  pace: () => 1,
  plural,
  priceTag: (_, price) => `[${price}]`,
  rule,
  short: () => "",
  span: (s) => `${s} s`,
  tile: (name) => `<i>${name}</i>`,
  ...more,
});

test("La herrería cuenta las lanzas que hay, las que vienen y quién sale", () => {
  const most = rule(250, 3);
  assert.deepEqual(rack(rule, town()), {
    able: 6,
    coming: 0,
    free: most - 6,
    ready: 6,
    room: most,
  });
  const busy = town({
    forge: { lances: 6, out: false },
    jobs: [
      { kind: "lanza", qty: 4 },
      { kind: "tropa", qty: 9 },
    ],
  });
  const seen = rack(rule, busy);
  assert.deepEqual([seen.coming, seen.free, seen.ready], [4, most - 10, 0]);
  // Without men there is nobody to take them.
  const alone = town({ folk: [5, 5, 5, 5, 5, 5, 30, 0, 5] });
  assert.equal(rack(rule, alone).ready, 0);
});

test("La ventana ofrece lo que entra y lo que alcanza", () => {
  const { panel, order } = smithy(on({ draft: { n7: 4 } }));
  const html = panel(town());
  assert.match(html, /6 de 15/);
  assert.match(html, /salen 6 vecinos/);
  assert.match(html, /data-muster="1" checked/);
  // What it costs to have lances, and what it may cost to use them.
  assert.match(html, /Tener lanzas no le saca gente al pueblo/);
  assert.match(html, /no trabaja por 86400 s\. Si el pueblo pierde/);
  assert.match(html, /data-max="7" data-n="8"/); // 500 of wood, 60 each
  assert.deepEqual(order(town())[0], { count: 4, op: "lanzas", town: 1 });
  const full = panel(town({ forge: { lances: 15, out: false } }));
  const busy = panel(
    town({ jobs: [{ done: 50, each: 10, kind: "lanza", qty: 3 }] }),
  );
  assert.match(busy, /3 lanzas en la fragua<\/span>\[70\]/);
  assert.match(full, /Ampliá la herrería/);
  assert.match(full, /nadie sale/);
  assert.doesNotMatch(full, /data-do="lanzas"/);
  assert.doesNotMatch(html + full, /undefined|NaN|—/);
});

test("Cuando nadie sale a defender, dice lo que falta de verdad", () => {
  const { panel } = smithy(on({ shy: () => " Con más lealtad saldrían más." }));
  const few = { folk: [5, 5, 5, 5, 5, 5, 30, 0, 5] },
    cold = { loyalty: { value: 5 } },
    warm = { loyalty: { value: 90 } };
  // Without free men, loyalty has nothing to do with it.
  for (const more of [{}, cold, warm]) {
    const html = panel(town({ ...few, ...more }));
    assert.match(html, /no sale nadie: faltan hombres/);
    assert.doesNotMatch(html, /te quiere poco|lealtad/);
  }
  assert.match(panel(town(cold)), /no sale nadie: el pueblo te quiere poco\./);
  const half = panel(town({ loyalty: { value: 30 } }));
  assert.match(half, /salen 3 vecinos\. Con más lealtad saldrían más\./);
  // Under 60, but all of those who can come out do.
  const two = panel(
    town({ forge: { lances: 1, out: true }, loyalty: { value: 60 } }),
  );
  assert.match(two, /sale un vecino\.<\/p>/);
});

test("El parte cuenta cómo les fue a los vecinos", () => {
  const board = on({ left: (at) => at - 100 });
  assert.equal(defence({}, board), "");
  const all = defence({ militia: { dead: 0, hurt: 0, out: 1 } }, board);
  assert.match(all, /1 vecino salió .* Volvieron todos/);
  const some = defence(
    { militia: { dead: 2, hurt: 1, out: 9 }, side: 1 },
    board,
  );
  assert.match(some, /9 vecinos salieron/);
  assert.match(some, /2 murieron y 1 quedó herido\. Las lanzas/);
  // Its owner is also told when they go back to work.
  const back = (hurt, until) =>
    defence({ militia: { dead: 9, hurt, out: 17, until }, side: 1 }, board);
  assert.match(
    back(8, 900),
    /9 murieron y 8 quedaron heridos\. Los heridos no trabajan: vuelven en \[900\]\. Las lanzas/,
  );
  assert.match(back(1, 900), /El herido no trabaja: vuelve en \[900\]/);
  assert.match(back(8, 50), /Los heridos ya volvieron al trabajo\./);
});

test("En la batalla los vecinos pelean del lado del pueblo y valen menos", () => {
  const setup = new Array(34).fill(0);
  setup.splice(0, 7, 1, 2, 0, 0, 10, 0, 0);
  setup.splice(7, 7, 2, 0, 0, 2, 0, 0, 1);
  setup[33] = 8;
  const game = Game.battle(engine, setup, 1);
  const { w } = game;
  const men = game.all(1).filter((i) => w[i] === 2);
  const neighbours = men.filter((i) => w[i + 11] < 0);
  assert.equal(men.length, 10);
  assert.equal(neighbours.length, 8);
  const soldier = men.find((i) => !(w[i + 11] < 0));
  assert(w[neighbours[0] + 5] < w[soldier + 5]);
  assert.equal(game.all(0).filter((i) => w[i + 11] < 0).length, 0);
});
