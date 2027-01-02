import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PLACES } from "../../reglas/lugares.js";
import { noWares } from "../../reglas/generos.js";
import { CRAFT } from "../src/plano.js";
import { rulebook } from "../src/game.js";
import { pieces, SITES, stage } from "../src/plano.js";
import { ledger } from "../src/poblacion.js";
import {
  faceOf,
  pitches,
  shops,
  STALLS,
  TRADES,
  tradeName,
  worth,
} from "../src/negocios.js";

import { CORNERS } from "../../reglas/negocios.js";

const module = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(module),
  sums = ledger(module);
const [GOLD, PUB, SALTING, TANNERY] = [2, 1, 4, 5];
/** A big town with something to spare of everything. */
const town = (open = {}, more = {}) => {
  const levels = PLACES.map((p) => (p && "work" in p ? 6 : 0));
  levels[9] = more.market ?? 10;
  levels[CRAFT] = 0;
  const taken = [0, 0, 0, 0];
  for (const [i, [trade, level]] of Object.entries(open)) {
    taken[i] = trade;
    levels[STALLS[i]] = level;
  }
  const folk = [40, 40, 20, 20, 20, 20, 130, 130, 10, 10];
  return {
    id: 1,
    name: "Rincón",
    x: 100,
    y: 120,
    traffic: rule(305, 100, 120),
    land: [0, 1, 2, 3, 4, 4, 1, 1, 0, 4, 0, 2, 3, 2],
    levels,
    shops: taken,
    gives: [900, 500, 300, 300, 400],
    meat: 0,
    sky: 1,
    res: [900, 900, 900, 900, 900],
    hands: [0, 0, 0, 0, 0],
    people: folk.reduce((a, b) => a + b),
    troops: [10, 4, 2, 0],
    herd: {
      mares: 0,
      horses: 0,
      mules: 0,
      owed: [0, 0, 0, 0],
      plan: [2, 1, 1],
    },
    mouths: 16,
    wagons: 0,
    rations: 0,
    wages: 0,
    room: 600,
    calm: 0,
    barred: 0,
    jobs: [],
    folk: [...folk, ...new Array(10).fill(0)],
    ...more.town,
  };
};
const panels = (draft) =>
  shops({
    ask: (_, what, { label }) => `<button data-do="build">${label}</button>`,
    held: () => "",
    bring: () => "",
    clerks: () => rule(307),
    glimpse: () => "",
    clockTag: () => "",
    draft,
    each: (f) => [0, 1, 2, 3, 4].map(f),
    fmt: String,
    hammer: "",
    pace: () => 1,
    planned: (t, n) => t.levels[n],
    priceTag: () => "",
    reason: () => "",
    rule,
    short: () => "",
    slow: () => 1,
    span: () => "",
    sums,
    tile: (name) => `<i>${name}</i>`,
    wares: ["Alimento", "Madera", "Oro", "Piedra", "Cueros"],
  });

test("Los lugares se abren con el mercado, y se avisa cuál sigue", () => {
  assert.equal(STALLS.length, 7);
  const none = pitches(rule, town({}, { market: 0 }));
  assert.deepEqual([none.open, none.shut], [[], []]);
  assert.equal(none.next, 2);
  const one = pitches(rule, town({}, { market: 1 }));
  assert.deepEqual([one.open, one.shut], [[], [STALLS[0]]]);
  const some = pitches(rule, town({ 1: [PUB, 3] }, { market: 5 }));
  assert.deepEqual(some.taken, [STALLS[1]]);
  assert.deepEqual([some.open, some.shut], [[STALLS[0]], [STALLS[2]]]);
  assert.equal(some.next, 6);
  // The last three ask for the great works of the mercado.
  const before = pitches(rule, town());
  assert.deepEqual([before.open.length, before.shut, before.next], [4, [], 0]);
  const full = pitches(rule, town({}, { town: { grand: {} } }));
  assert.equal(full.open.length, 4);
  assert.deepEqual([full.shut, full.next], [[STALLS[4]], 11]);
  const great = (n) => pitches(rule, town({}, { town: { grand: { 9: n } } }));
  assert.deepEqual([great(1).open.length, great(1).next], [5, 13]);
  assert.deepEqual([great(5).open.length, great(5).next], [7, 0]);
});
test("En tierra de ganado el saladero no ocupa un lugar de negocio", () => {
  // Beside Santa Fe, from the day when wares count.
  const plains = { region: {}, x: rule(22, 2, 0) + 2, y: rule(22, 2, 1) },
    here = (open, level, more = {}) => {
      const t = town(open, { town: { ...plains, ...more } });
      t.levels[CRAFT] = level;
      return t;
    };
  const list = (t) => panels({}).panel(t, STALLS[0]);
  assert.ok(!list(here({}, 0)).includes(`data-trade="${SALTING}"`));
  assert.ok(
    list(here({}, 0, { region: undefined })).includes(
      `data-trade="${SALTING}"`,
    ),
  );
  // Six trades for seven places.
  const great = pitches(rule, here({}, 0, { grand: { 9: 5 } }));
  assert.deepEqual([great.open.length, great.shut, great.next], [6, [], 0]);
  assert.deepEqual([great.total, pitches(rule, here({}, 0)).total], [6, 4]);
  // So the last place of a great mercado is left over, and says why.
  const every = [1, 2, 3, 5, 6, 7].map((trade) => [trade, 1]),
    whole = here({ ...every }, 1, { grand: { 9: 5 } }),
    { next, open, shut: later, taken } = pitches(rule, whole);
  assert.deepEqual([taken.length, open, later, next], [6, [], [], 0]);
  const spare = panels({}).panel(whole, STALLS[6]);
  assert.ok(spare.includes("Ya tenés tus 6 negocios."), spare);
  assert.ok(!spare.includes("data-trade"));
  // It leaves what the shop did, with the same people.
  const { traffic } = here({}, 0),
    shop = sums(town({ 0: [SALTING, 4] }, { town: { traffic } })),
    own = sums(here({}, 4, { traffic }));
  assert.equal(own.clerks, shop.clerks);
  assert.ok(Math.abs(own.net[GOLD] - shop.net[GOLD]) < 1e-9);
  assert.ok(own.shops[0] > 0 && own.shops[0] === shop.shops[0]);
  // And it is never out of the way, as the places of a great mercado are.
  const harvest = { gives: [9000, 500, 300, 300, 400], traffic },
    far = sums(town({ 5: [SALTING, 4] }, { town: harvest })),
    near = sums(town({ 0: [SALTING, 4] }, { town: harvest })),
    there = sums(here({}, 4, harvest));
  assert.ok(far.shops[0] <= 4 * rule(728) && there.shops[0] > far.shops[0]);
  assert.equal(there.shops[0], near.shops[0]);
  const shut = sums(here({}, 4, { wares: { shut: 1, stock: noWares() } }));
  assert.deepEqual([shut.clerks, shut.shops[0]], [0, 0]);
});
test("Lo que promete cada negocio es lo que después deja", () => {
  for (const trade of TRADES.keys()) {
    if (!trade) continue;
    const { goods } = worth(sums, town(), STALLS[0], trade, 3),
      before = sums(town()).net,
      after = sums(town({ 0: [trade, 3] })).net;
    for (const [r, n] of goods.entries())
      assert.ok(Math.abs(after[r] - before[r] - n) < 0.01, TRADES[trade]);
    assert.ok(goods[GOLD] > 0, TRADES[trade]);
  }
  // Only what is left of the harvest is bought.
  const poor = town({}, { town: { gives: [90, 500, 300, 300, 0] } });
  for (const trade of [SALTING, TANNERY])
    assert.ok(worth(sums, poor, STALLS[0], trade, 5).goods[GOLD] <= 0);
});
test("Los lugares del mercado grande venden con tope, y lo dicen", () => {
  assert.equal(CORNERS, rule(303, 10));
  const [usual, back] = [STALLS[CORNERS - 1], STALLS[CORNERS]];
  const { folk } = town();
  const people = {
    town: { people: 880, folk: folk.map((n) => 2 * n), room: 1200, grand: {} },
  };
  const t = town({}, people),
    most = rule(728);
  for (const trade of TRADES.keys()) {
    if (!trade) continue;
    const here = worth(sums, t, usual, trade, 4).goods[GOLD],
      there = worth(sums, t, back, trade, 4).goods[GOLD];
    assert.ok(there > 0 && there <= here, TRADES[trade]);
    assert.ok(there <= 4 * most, TRADES[trade]);
  }
  const html = (place) =>
    panels({ trade: PUB }).panel(
      town(
        { 0: [SALTING, 1], 1: [TANNERY, 1], 2: [2, 1], 3: [3, 1] },
        {
          town: { grand: { 9: 1 } },
        },
      ),
      place,
    );
  assert.match(html(back), /a trasmano: cada nivel vende hasta 65 de oro/);
  assert.ok(!html(usual).includes("trasmano"));
});
test("A la platería sus obras mayores le suman menos que a otro negocio", () => {
  const more = (trade) => {
    const at = (grand) =>
      sums(town({ 0: [trade, 10] }, { town: { grand } })).net[GOLD];
    const clerks = at({}) - at({ [STALLS[0]]: 1 });
    return -clerks;
  };
  const none = (trade) => worth(sums, town(), STALLS[0], trade, 10);
  const SILVER = 6;
  assert.ok(more(SILVER) > 0 && more(PUB) > 0);
  // What it sells is what it leaves and the wages of whoever looks after it.
  const wages = 10 * rule(307) * 1;
  for (const [trade, k] of [
    [SILVER, 1],
    [PUB, 0],
  ]) {
    const sold = none(trade).goods[GOLD] + wages;
    assert.ok(Math.abs(more(trade) / sold - rule(724, 30, 1, k)) < 0.005);
  }
});
test("Cada nivel de un negocio ocupa a un solo vecino", () => {
  assert.equal(sums(town({ 0: [PUB, 3], 1: [SALTING, 2] })).clerks, 5);
  assert.match(
    panels({ trade: SALTING }).panel(town(), STALLS[0]),
    /Cada nivel ocupa a un vecino\./,
  );
});
test("Se elige entre los que faltan, y uno cerrado lo dice", () => {
  const t = town({ 0: [PUB, 3] });
  const list = panels({}).panel(t, STALLS[1]);
  assert.equal(list.match(/data-trade/g).length, TRADES.length - 2);
  assert.ok(!list.includes(`data-trade="${PUB}"`));
  assert.ok(!list.includes('data-do="build"'));
  assert.ok(!list.includes("falta gente"));
  const few = [0, 0, 0, 0, 0, 0, 10, 10, 0, 0, ...new Array(10).fill(0)];
  assert.match(
    panels({}).panel(town({}, { town: { folk: few, people: 20 } }), STALLS[0]),
    /falta gente/,
  );
  assert.match(
    panels({ trade: SALTING }).panel(t, STALLS[1]),
    /Abrir el saladero/,
  );
  assert.match(panels({}).panel(t, STALLS[0]), /Cerrar por un tiempo/);
  const shut = town({ 0: [-PUB, 3] });
  assert.equal(tradeName(shut, STALLS[0]), "Pulpería");
  assert.match(panels({}).panel(shut, STALLS[0]), /Está cerrado/);
  assert.match(
    panels({}).panel(town({}, { market: 1 }), STALLS[0]),
    /mercado en nivel 2/,
  );
});
test("Cada negocio tiene su dibujo, en su lugar", () => {
  const { pueblo } = JSON.parse(
    readFileSync(new URL("../art/pueblo.json", import.meta.url)),
  );
  for (const [trade] of TRADES.entries()) {
    if (!trade) continue;
    const name = faceOf(trade);
    assert.ok(pueblo[name], name);
    const t = town({ 2: [trade, 1] });
    assert.ok(stage(t.levels) > 0);
    for (const map of [0, 1, 2, 3]) {
      const p = pieces(map, t.levels, t.land, 0, t.shops).find(
        (o) => o.name === name,
      );
      assert.deepEqual([p?.x, p?.z], SITES[STALLS[2]], `${name}, mapa ${map}`);
    }
  }
});
test("Los íconos se cortan con las filas que tiene la lámina", () => {
  const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8"),
    [, cols, rows] = read("../src/icons.js").match(
      /COLS = (\d+),\s*ROWS = (\d+)/,
    );
  assert.ok(
    read("../src/style.css").includes(`background-size: ${cols}00% ${rows}00%`),
  );
});
