import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import { pitches, STALLS, tradeName, usable } from "../src/negocios.js";
import {
  begun,
  claimed,
  coming,
  held,
  inWords,
  lesson,
  offer,
  turn,
  worklist,
} from "../src/obras.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const [FARM, SAW, HOUSES] = [1, 2, 6];
const work = (what, more = {}) => ({ id: what, kind: "obra", what, ...more });
const town = (jobs, espera, res = [500, 500, 500, 500, 500]) => ({
  id: 1,
  levels: new Array(34).fill(4),
  shops: [0, 0, 0, 0],
  jobs: [{ id: 90, kind: "tropa", what: 2 }, ...jobs],
  espera,
  res,
});
const wait = (what, more) => ({ what, trade: 0, why: "", ...more });
const list = worklist({
  bring: () => "[traer]",
  each: (f) => [0, 1, 2, 3, 4].map(f),
  fmt: String,
  glimpse: () => "[ver]",
  has: (t, r) => t.res[r],
  icons: { wait: "" },
  name: (_, what) => `obra ${what}`,
  next: (t, what) => t.levels[what] + coming(t, what) + 1,
  price: () => [200, 0, 100, 0, 0],
  priceTag: (_, price) => `[${price}]`,
  room: () => 1000,
  rule,
  safe: (s) => s.replace("<", "&lt;"),
  short: () => "Te alcanza en 5 min.",
  span: () => "10 min",
  wares: ["Alimento", "Madera", "Oro", "Piedra", "Cueros"],
});
const order = { price: [200, 0, 100, 0, 0], takes: 600, label: "Ampliar" };

test("Se empieza, se deja en espera o no entra otra", () => {
  assert.equal(turn(rule, town([]), FARM), "ya");
  assert.equal(turn(rule, town([work(SAW)]), FARM), "ya");
  assert.equal(turn(rule, town([work(FARM)]), FARM), "espera");
  const full = [work(FARM), work(SAW)];
  assert.equal(turn(rule, town(full), HOUSES), "espera");
  assert.equal(turn(rule, town(full, wait(HOUSES)), 5), "lleno");
  // One that could not begin leaves its place.
  assert.equal(
    turn(rule, town(full, wait(HOUSES, { why: "Se agotó." })), 5),
    "espera",
  );
});
test("El botón manda lo que dice, con el nivel que se ve", () => {
  const free = list.ask(town([]), FARM, order);
  assert.match(free, /data-do="build" data-level="5"/);
  assert.match(free, /data-why/);
  const later = list.ask(town([work(FARM)]), FARM, order);
  assert.match(later, /data-do="wait" data-level="6"/);
  assert.match(later, /cuando termine el nivel anterior\. Se paga recién ahí/);
  // The clock of the board must not write over it.
  assert.doesNotMatch(later, /data-why|disabled/);
  const full = town([work(FARM), work(SAW)], wait(HOUSES));
  assert.match(list.ask(full, 5, order), /disabled.*en espera: obra 6/s);
  const big = { ...order, price: [2000, 0, 0, 0, 0] };
  assert.match(
    list.ask(town([work(FARM), work(SAW)]), HOUSES, big),
    /disabled.*galpón/s,
  );
});
test("La que espera dice cuánto va a gastar y qué le falta", () => {
  const busy = town([work(FARM), work(SAW)], wait(HOUSES));
  assert.match(list.row(busy), /obra 6, nivel 5/);
  assert.match(
    list.row(busy),
    /cuando termine una de tus obras, y se paga ahí/,
  );
  assert.match(list.row(busy), /\[200,0,100,0,0\]/);
  assert.match(list.row(busy), /data-do="unwait" data-what="6"/);
  const poor = town([work(FARM)], wait(HOUSES), [50, 0, 0, 0, 0]);
  assert.match(list.panel(poor), /Falta 150 de alimento y 100 de oro/);
  assert.match(list.panel(poor), /\[ver\]\[traer\]/);
  const over = town([], wait(3, { why: "La veta <se agotó." }));
  assert.match(list.row(over), /nivel 5.*No pudo empezar\. La veta &lt;se/s);
  assert.doesNotMatch(list.panel(over), /traer/);
  assert.equal(list.row(town([])), "");
});
test("Se avisa que hay lugar para una más, y cuál empezó sola", () => {
  assert.match(list.hint(town([work(FARM), work(SAW)])), /una obra más/);
  assert.equal(list.hint(town([work(FARM)])), "");
  assert.equal(list.hint(town([work(FARM), work(SAW)], wait(HOUSES))), "");
  const before = town([work(FARM), work(SAW)], wait(HOUSES)),
    after = town([work(SAW), work(HOUSES, { sola: 1 })]);
  assert.equal(begun(before, after).what, HOUSES);
  assert.ok(!begun(before, town([work(SAW)])));
  assert.ok(!begun(after, after));
  assert.match(list.alone(after, after.jobs[2]), /ya se pagó/);
});
test("Se enseña a dejar una en espera hasta que lo hacen una vez", () => {
  const kept = {},
    store = () => ({
      getItem: (k) => kept[k] ?? null,
      setItem: (k, v) => (kept[k] = v),
    });
  const full = town([work(FARM), work(SAW)]),
    due = (page, t, towns = [t]) => page.due(rule, t, towns);
  const page = lesson(store);
  assert.ok(!due(page, town([work(FARM)])), "todavía hay una cuadrilla libre");
  assert.ok(due(page, full));
  assert.ok(due(page, full), "mirar no alcanza para aprender");
  assert.ok(!due(page, full, [full, town([], wait(HOUSES))]));
  assert.ok(!due(page, full) && !due(lesson(store), full), "queda aprendido");
  // Also if it began while they were away, or from another device.
  const alone = town([work(FARM), work(HOUSES, { sola: 1 })]);
  assert.ok(!due(lesson(), alone));
  // Without anywhere to keep it, the game goes on.
  const none = lesson(() => {
    throw new Error("cerrado");
  });
  assert.ok(due(none, full));
  assert.ok(!due(none, alone) && !due(none, full));
});
test("El lugar que espera ya está tomado", () => {
  const t = town([], { what: STALLS[0], trade: 1, why: "" });
  t.levels = t.levels.map((n, i) => (STALLS.includes(i) ? 0 : n));
  assert.deepEqual(claimed(t), [STALLS[0]]);
  assert.deepEqual(pitches(rule, t).taken, [STALLS[0]]);
  assert.equal(tradeName(t, STALLS[0]), "Pulpería");
  assert.equal(held(t).trade, 1);
  t.espera.why = "No.";
  assert.deepEqual(claimed(t), []);
  assert.equal(tradeName(t, STALLS[0]), "Negocio");
});

test("El número del edificio promete solo lo que se puede hacer", () => {
  const can = (t, what, more) =>
    offer(rule, t, what, {
      has: (of, r) => of.res[r],
      level: 5,
      price: order.price,
      ...more,
    });
  const full = [work(FARM), work(SAW)];
  assert.equal(can(town([]), HOUSES), "ya");
  assert.equal(can(town([work(SAW)]), HOUSES), "ya");
  // With both crews busy it can still be left waiting, but only one.
  assert.equal(can(town(full), HOUSES), "espera");
  assert.equal(can(town(full, wait(FARM)), HOUSES), "");
  assert.equal(can(town(full, wait(HOUSES)), HOUSES), "");
  // One that could not begin leaves the place free again.
  assert.equal(can(town(full, wait(5, { why: "No." })), HOUSES), "espera");
  // Neither beyond the last level nor without enough to pay for it.
  assert.equal(can(town([]), HOUSES, { level: 11 }), "");
  for (const jobs of [[], full])
    assert.equal(can(town(jobs, undefined, [500, 0, 99, 0, 0]), HOUSES), "");
});
test("Un negocio también avisa, abierto o por abrir", () => {
  const [first, second, third] = STALLS;
  const at = (market, more) => {
    const t = town([]);
    t.levels = t.levels.map((n, i) =>
      STALLS.includes(i) ? 0 : i === 9 ? market : n,
    );
    return { ...t, ...more };
  };
  const { open } = pitches(rule, at(10));
  assert(open.includes(first));
  assert(usable(rule, at(10), first));
  // Without a market there is no place, and it says nothing.
  assert(!usable(rule, at(0), first));
  // Every trade asks for some comandancia.
  const small = at(10);
  small.levels[0] = 0;
  assert(!usable(rule, small, first));
  // The ones that are open can grow, unless whoever plays closed them.
  const some = at(10, { shops: [1, -2, 0, 0] });
  some.levels[first] = some.levels[second] = 2;
  assert(usable(rule, some, first));
  assert(!usable(rule, some, second));
  assert(usable(rule, some, third));
});
test("Lo que tarda días se dice en palabras", () => {
  const HOUR = 3600,
    lasting = inWords((s) => `${s} s`);
  assert.equal(lasting(28 * HOUR), "1 día y 4 h");
  assert.equal(lasting(85.3 * HOUR), "3 días y 13 h");
  assert.equal(lasting(48 * HOUR), "2 días");
  assert.equal(lasting(24 * HOUR - 1), "86399 s");
  assert.equal(lasting(0), "0 s");
});
test("Cancelar una obra pregunta antes, y dice cuánto vuelve", () => {
  const page = (halting, cap = 1000) =>
    worklist({
      ...{ cap: () => cap, fmt: String, halting: () => halting, rule },
      has: (t, r) => t.res[r],
      loot: (goods) => (goods.some(Boolean) ? `[${goods}]` : ""),
      name: (_, what) => `obra ${what}`,
      price: (_, what, level) => [200, 0, 101, 0, level],
      safe: String,
    });
  const t = town([work(FARM), work(SAW)]),
    [, farm] = t.jobs;
  assert.match(page().halt(t, farm), /data-do="halt" data-job="1"/);
  assert.equal(page().sure(t, farm), "");
  // With the question open, its button is the one that does it.
  const asks = page(1);
  assert.equal(asks.halt(t, farm), "");
  const said = asks.sure(t, farm);
  assert.match(said, /se queda en nivel 4.*\[100,0,50,0,2\]/s);
  assert.match(said, /data-do="halted" data-job="1"/);
  assert.doesNotMatch(said, /se pierde|espera/);
  assert.equal(asks.sure(t, t.jobs[2]), "");
  // What does not fit is told before, and not after.
  assert.match(
    page(1, 540).sure(t, farm),
    /\[40,0,40,0,2\].*se pierde:.*\[60,0,10,0,0\]/s,
  );
  assert.match(page(1, 100).sure(t, farm), /no entra en tu galpón y se pierde/);
  // And what happens with the one that waits.
  const other = town([work(FARM), work(SAW)], wait(HOUSES));
  assert.match(
    asks.sure(other, other.jobs[1]),
    /empieza la que espera, obra 6/,
  );
  const next = town([work(FARM)], wait(FARM));
  assert.match(asks.sure(next, next.jobs[1]), /También se quita el nivel/);
  // A place with nothing yet, and two levels of the same one.
  const bare = { ...t, levels: t.levels.with(FARM, 0) };
  assert.match(asks.sure(bare, farm), /no se construye/);
  const two = town([work(FARM), { ...work(FARM), id: 7 }]);
  assert.equal(page().halt(two, two.jobs[1]), "");
  assert.match(page(7).sure(two, two.jobs[2]), /se queda en nivel 5/);
});
