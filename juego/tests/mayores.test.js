import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { WARES } from "../../reglas/generos.js";
import { PLACES } from "../../reglas/lugares.js";
import {
  billOf,
  BREACHES,
  finery,
  giftAt,
  greatAt,
  masterOf,
  raisedAt,
} from "../../reglas/mayores.js";
import { CARTS } from "../../reglas/metropolis.js";
import { parks } from "../src/artilleria.js";
import { behind } from "../src/enmarcha.js";
import { stalls } from "../src/establo.js";
import { rulebook } from "../src/game.js";
import { CRAFT_PLACE, slotsOf } from "../src/generos.js";
import {
  CHAPEL,
  giftOf,
  greatworks,
  levelAt,
  ongoing,
  tells,
} from "../src/mayores.js";
import { summit } from "../src/mejoras.js";
import { fleetOf, reach } from "../src/mercado.js";
import { inSight } from "../src/amparo.js";
import { life } from "../src/minas.js";
import { pitches, STALLS } from "../src/negocios.js";
import { ledger, roomAt } from "../src/poblacion.js";
import { nursed } from "../src/salud.js";
import {
  paybacks,
  payTable,
  tables,
  WORKS,
  written,
  writtenPay,
} from "../tools/mayores.mjs";

const module = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(module);
const LAND = [0, 1, 2, 3, 4, 4, 1, 1, 0, 4, 0, 2, 3, 2];
const KINDS = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 20, 21, 22, 30, 31,
];
const town = (grand = {}, more = {}) => ({
  id: 1,
  name: "Rincón <b>",
  x: 100,
  y: 120,
  land: LAND,
  levels: PLACES.map((p) => (p ? 10 : 0)),
  shops: [1, 2, 3, 4, 5, 6, 7],
  crafts: [3, 3, 3, 3, 3],
  jobs: [],
  res: [40_000, 40_000, 40_000, 40_000, 40_000],
  wares: { stock: [9000, 9000, 9000, 9000, 9000, 9000, 9000] },
  grand,
  ...more,
});
const board = (towns, draft = {}) =>
  greatworks({
    bring: () => "",
    cap: () => 1e9,
    clockTag: (at) => `<time>${at}</time>`,
    draft,
    fmt: String,
    hammer: "",
    has: (t, r) => t.res[r],
    loot: (v) => `<i>${v}</i>`,
    now: () => 0,
    pace: () => 1,
    priceTag: (_, v) => `<div class="price">${v}</div>`,
    rule,
    safe: (s) => s.replace(/</g, "&lt;"),
    short: () => "",
    slow: () => 1,
    span: (s) => `${s / 3600} h`,
    state: { towns },
  });

test("Cada nivel dice en palabras lo que da, y ninguno queda sin decir", () => {
  for (const work of KINDS) {
    const all = [1, 2, 3, 4, 5].map((n) => tells(rule, work, n));
    for (const line of all) {
      assert.ok(line.length > 15, line);
      assert.ok(!/NaN|undefined|Infinity| 0 %|—/.test(line), line);
    }
    assert.ok(new Set(all).size > 2, all[0]);
  }
});
test("Antes de empezar se ve lo que pide, lo que da y lo que sigue", () => {
  const t = town();
  const html = board([t]).panel(t, 5);
  const { goods, seconds, wares } = billOf(rule, 5, 11);
  assert.match(html, /Obra mayor: nivel 11/);
  assert.ok(html.includes(tells(rule, 5, 1)));
  assert.ok(html.includes(`<div class="price">${goods}</div>`));
  assert.ok(html.includes("Tasajo") && html.includes("Efectos de ultramar"));
  for (const [, n] of wares) assert.ok(html.includes(`<b>${n}</b>`), `${n}`);
  assert.ok(html.includes(`${seconds / 3600} h`));
  assert.match(html, /data-do="mayor" data-place="5" data-level="11" >/);
  for (const n of [12, 13, 14, 15])
    assert.ok(html.includes(`<b>Nivel ${n}</b>`));
});
test("Lo que falta se dice, y el botón espera", () => {
  const poor = town({}, { wares: { stock: [0, 0, 0, 0, 0, 0, 0] } });
  let html = board([poor]).panel(poor, 5);
  assert.match(html, /data-level="11" disabled/);
  assert.match(html, /tratos del mercado/);
  assert.equal(html.match(/step lack/g).length, 2);
  const small = town({}, { levels: town().levels.with(0, 9) });
  html = board([small]).panel(small, 5);
  assert.match(html, /comandancia en nivel 10/);
  const busy = town(
    {},
    { id: 2, jobs: [{ id: 7, kind: "mayor", what: 6, done: 99 }] },
  );
  const t = town();
  html = board([t, busy]).panel(t, 5);
  assert.match(html, /ya tiene una en Rincón &lt;b>/);
  assert.match(html, /disabled/);
  assert.equal(ongoing([t, busy]).t, busy);
  assert.equal(ongoing([t]), undefined);
});
test("La que está en marcha se puede cancelar, y avisa lo que vuelve", () => {
  const t = town(
    { 5: 1 },
    { jobs: [{ id: 7, kind: "mayor", what: 5, done: 99 }] },
  );
  let html = board([t]).panel(t, 5);
  assert.match(html, /Obra mayor: nivel 12/);
  assert.match(html, /data-do="halt" data-job="7"/);
  assert.match(html, /<time>99<\/time>/);
  html = board([t], { halt: 7 }).panel(t, 5);
  assert.match(html, /data-do="fell" data-job="7"/);
  const { goods } = billOf(rule, 5, 12);
  assert.ok(html.includes(`<i>${goods.map((v) => Math.floor(v / 2))}</i>`));
});
test("En el 15 no queda nada por hacer", () => {
  const t = town({ 5: 5 });
  assert.equal(levelAt(t, 5), 15);
  const html = board([t]).panel(t, 5);
  assert.match(html, /nivel máximo/);
  assert.ok(!html.includes("data-do"));
});
test("Antes de la fecha de la revisión la pantalla es la de siempre", () => {
  const before = town();
  // The server does not send it until it begins, and `town()` has a default.
  delete before.grand;
  for (const place of PLACES.keys())
    if (PLACES[place])
      assert.equal(
        board([before]).panel(before, place),
        "<p>Ya está en el nivel máximo.</p>",
      );
  assert.equal(board([before]).panel(before, CHAPEL), "");
  assert.equal(board([before]).over(before, 33), "");
  // Nor does the mercado tell of a level 11, or of a fifth shop.
  const full = { ...before, shops: [1, 2, 3, 4], jobs: [] };
  full.levels = before.levels.map((l, n) =>
    STALLS.indexOf(n) > 3 ? 0 : STALLS.includes(n) ? 1 : l,
  );
  const row = pitches(rule, full);
  assert.deepEqual(
    [row.taken.length, row.open, row.shut, row.next, row.total],
    [4, [], [], 0, 4],
  );
  const after = pitches(rule, { ...full, grand: {} });
  assert.deepEqual([after.shut, after.next, after.total], [[35], 11, 7]);
});
test("Las obras mayores de un lote valen para todos los iguales", () => {
  // The sawmill that every town has, and lots 1, 6 and 7.
  const t = town({ 11: 2 });
  for (const place of [2, 11, 20, 21])
    assert.equal(giftAt(rule, t, place), rule(724, 2, 2, 0));
  assert.equal(giftAt(rule, t, 12), 0);
  assert.deepEqual(
    [11, 2, 20, 21, 12].map((n) => masterOf(t, n)),
    [-1, 11, 11, 11, -1],
  );
  const html = board([t]).panel(t, 20);
  assert.match(html, /data-site="11"/);
  assert.ok(!html.includes("data-do"));
  assert.ok(html.includes(tells(rule, 2, 2)));
});
test("Una brecha saca un nivel de efecto, y se cierra desde la zanja", () => {
  const t = town({ 33: 3, [BREACHES]: 2 });
  assert.equal(levelAt(t, 33), 13);
  assert.equal(giftOf(rule, t, 21), rule(724, 21, 1, 0));
  const html = board([t]).panel(t, 33);
  assert.match(html, /2 brechas en la muralla/);
  assert.match(html, /data-do="patch" >/);
  assert.ok(html.includes(tells(rule, 21, 1)));
  // While they are being closed there is nothing else to ask for.
  const job = { id: 9, kind: "brecha", what: 33, qty: 2, done: 50, each: 7 };
  const busy = { ...t, jobs: [job] };
  const going = board([busy]).panel(busy, 33);
  assert.match(going, /Cerrando 2 brechas/);
  assert.match(going, /<time>57<\/time>/);
  assert.ok(!going.includes('data-do="patch"'));
  const open = town({ 33: 1, [BREACHES]: 1 });
  assert.match(board([open]).panel(open, 33), /la muralla no cuenta/);
});
test("La muralla en obra se ve y se cancela con la zanja caída", () => {
  const t = town(
    { 33: 3 },
    {
      levels: town().levels.with(33, 9),
      jobs: [{ id: 7, kind: "mayor", what: 33, done: 99 }],
    },
  );
  const html = board([t], { halt: 7 }).over(t, 33);
  assert.match(html, /Obra mayor: nivel 14/);
  const { goods } = billOf(rule, 21, 14);
  assert.ok(html.includes(`<i>${goods.map((v) => Math.floor(v / 2))}</i>`));
  // A level 10 that is still being raised does not let anything begin.
  const soon = town({}, { levels: town().levels.with(33, 9) });
  assert.match(board([soon]).panel(soon, 33), /terminar el nivel 10/);
});
test("El galpón grande dice cuánto queda a salvo, y los géneros van aparte", () => {
  const t = town({ 5: 1 });
  const html = board([t]).panel(t, 5),
    vault = rule(724, 5, 1, 0),
    hidden = rule(5, 10);
  assert.ok(html.includes(`${vault + hidden} de cada recurso`));
  assert.match(html, /Los géneros no entran/);
  const stock = [20_000, 0, 20_000, 0, 0];
  assert.equal(
    inSight(rule, stock, 10, 0) - inSight(rule, stock, 10, 0, vault),
    2 * vault,
  );
});
test("El hospital mejora parejo, también para los que pierden lejos", () => {
  const saved = [10, 11, 12, 13, 14, 15].map((l) => rule(266, l, 0, 2));
  const whole = saved[5] - saved[0];
  for (let n = 1; n < 6; n++) {
    const part = (saved[n] - saved[n - 1]) / whole;
    assert.ok(part > 0.16 && part < 0.24, `${n}: ${part}`);
  }
});
test("Sin los diez niveles de abajo no valen nada", () => {
  const t = town({ 5: 3 }, { levels: town().levels.with(5, 9) });
  assert.equal(raisedAt(t, 5), 0);
  assert.equal(levelAt(t, 5), 9);
  assert.equal(giftOf(rule, t, 5), 0);
  assert.equal(levelAt(town({ [CHAPEL]: 2 }), CHAPEL), 12);
  assert.equal(greatAt(CHAPEL, LAND), 31);
  assert.equal(greatAt(STALLS[6], LAND), 30);
});
test("El tablero cuenta lo mismo que el servidor", () => {
  const plain = town(),
    gift = (work, k = 0) => rule(724, work, 5, k);
  const all = Object.fromEntries(PLACES.flatMap((p, n) => (p ? [[n, 5]] : [])));
  const great = town(all);
  assert.equal(
    roomAt(rule, great, 6, 10) - roomAt(rule, plain, 6, 10),
    gift(6),
  );
  assert.equal(fleetOf(rule, plain), rule(21, 10));
  assert.equal(
    fleetOf(rule, great),
    Math.floor((rule(21, 10) + gift(9, 2)) * (1 + gift(2, 1))),
  );
  assert.equal(reach(rule, great, true) - reach(rule, plain, true), gift(9, 1));
  assert.equal(stalls(rule, great) - stalls(rule, plain), gift(20));
  assert.equal(nursed(rule, great), 15);
  const guns = (t) =>
    parks(rule, { marches: [], towns: [{ ...t, troops: [] }] });
  assert.equal(guns(great).room - guns(plain).room, gift(14));
  const pit = PLACES.findIndex((_, n) => greatAt(n, LAND) === 3);
  const floor = (t) => life(rule, { ...t, at: 0 }, pit, 0).floor;
  assert.ok(Math.abs(floor(great) - floor(plain) - gift(3, 1)) < 1e-9);
  assert.deepEqual(
    finery(rule, great),
    // The sixth is the silversmith, who gets less.
    STALLS.map((_, n) => gift(30, n === 5 ? 1 : 0)),
  );
});
test("El oficio y una metrópolis cerca se suman a las obras mayores", () => {
  const made = (t) => slotsOf(rule, t)[7];
  assert.ok(made(town()) > 0);
  assert.ok(
    Math.abs(
      made(town({ [CRAFT_PLACE]: 5 })) / made(town()) - 1 - rule(724, 22, 5, 0),
    ) < 1e-9,
  );
  // The same sum as the server: both parts go over what the carts take.
  const region = { help: { kind: CARTS, part: 0.25 } };
  assert.equal(
    fleetOf(rule, town({ 2: 5, 9: 5 }, { region })),
    Math.floor(
      (rule(21, 10) + rule(724, 9, 5, 2)) * (1.25 + rule(724, 2, 5, 1)),
    ),
  );
});
test("La herrería enseña el cuarto nivel a tantas como obras tiene", () => {
  assert.equal(summit(rule, town(), 0), 3);
  assert.equal(summit(rule, town({ 17: 1 }), 0), 4);
  const one = town({ 17: 1 }, { crafts: [4, 3, 3, 3, 3] });
  assert.deepEqual(
    [0, 1].map((i) => summit(rule, one, i)),
    [4, 3],
  );
  const two = town({ 17: 2 }, { crafts: [4, 3, 3, 3, 3] });
  assert.equal(summit(rule, two, 1), 4);
});
test("Un negocio con obras mayores deja más, con la misma gente", () => {
  const sums = ledger(module);
  const folk = [40, 40, 20, 20, 20, 20, 330, 330, 10, 10];
  const people = folk.reduce((a, b) => a + b);
  const of = (grand) =>
    sums(
      town(grand, {
        calm: 0,
        folk: [...folk, ...new Array(10).fill(0)],
        gives: [3000, 500, 300, 300, 400],
        hands: [0, 0, 0, 0, 0],
        meat: 0,
        mouths: 0,
        people,
        rations: 0,
        room: 900,
        sky: 1,
        traffic: 1,
        troops: [0, 0, 0, 0],
        wages: 0,
      }),
    );
  const [plain, great] = [of({}), of({ [STALLS[0]]: 5 })];
  assert.ok(great.shops.gold > plain.shops.gold);
  assert.equal(great.clerks, plain.clerks);
});
test("Un gran cuartel entrena dos tandas a la vez", () => {
  const jobs = [1, 2, 3].map((id) => ({ id, kind: "tropa", what: 2, qty: 1 }));
  const waits = (t) => jobs.map((j) => behind(t, j));
  assert.deepEqual(waits(town({}, { jobs })), [false, true, true]);
  assert.deepEqual(waits(town({ 7: 1 }, { jobs })), [false, false, true]);
});
test("El documento tiene los números de las reglas", () => {
  const plain = (text) => text.replace(/[ -]+/g, " ").trim();
  assert.equal(
    plain(written()),
    plain(tables(rule)),
    "Falta correr node juego/tools/mayores.mjs",
  );
});
test("El nivel 11 de lo que produce se paga en seis a nueve días", () => {
  const rows = paybacks(module);
  const country = rows.filter((r) => r.lots || r.work === 22),
    silver = rows.filter((r) => r.name === "Platería"),
    market = rows.filter((r) => r.work === 9);
  assert.deepEqual([country.length, silver.length, market.length], [6, 1, 4]);
  for (const { days, name } of [...country, ...silver, ...market])
    assert.ok(days >= 6 && days <= 9, `${name}: ${days}`);
  // So do those who only have three chacras.
  const [farm] = country;
  assert.equal(farm.lots, 4);
  assert.ok((farm.days * farm.lots) / 3 <= 9);
  assert.equal(
    writtenPay().replace(/[ -]+/g, " "),
    payTable(module).replace(/[ -]+/g, " "),
    "Falta correr node juego/tools/mayores.mjs",
  );
});
test("La tabla de la Cartilla nombra los géneros de las reglas", () => {
  const page = readFileSync(
    new URL("../../docs/cartilla/obras-mayores-tabla.md", import.meta.url),
    "utf8",
  );
  const cells = page.split("\n").map((line) => line.split("|"));
  for (const [work, name] of Object.entries(WORKS)) {
    const row = cells.find(
      (c) => c[1] && name.startsWith(c[1].trim()) && c[1].trim(),
    );
    assert.ok(row, `Falta ${name}.`);
    for (let level = 11; level <= 15; level++) {
      const { goods, wares } = billOf(rule, Number(work), level);
      const named = wares.map(([which]) => WARES[which].name.split(" ").at(-1));
      assert.equal(row[2].trim().toLowerCase(), named.join(" y "), name);
      // What the page says of every building at once.
      assert.equal(Math.max(...goods), rule(720, 5, level, 3), name);
    }
  }
});
