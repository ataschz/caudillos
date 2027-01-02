import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CLOTH, IMPORTS, JERKY, TOBACCO, WARES } from "../../reglas/generos.js";
import { rulebook } from "../src/game.js";
import { FIRST_WARE, kit, regional, slotsOf, wareNow } from "../src/generos.js";
import { CRAFT } from "../src/plano.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const HOME = 0,
  now = 1e12,
  HOUR = 3.6e6;
const plain = (html) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ ([.,:])/g, "$1")
    .trim();
const sound = (html) =>
  assert.doesNotMatch(html, /undefined|NaN|null|\[object|—/);
/** A cell next to a city, so the province is the one of the city. */
const beside = (city) => ({
  x: rule(22, city, 0) + 2,
  y: rule(22, city, 1),
});
const [CORRIENTES, SANTA_FE, LA_RIOJA] = [4, 2, 10];
const stocked = (some = {}) => WARES.map((_, n) => some[n] ?? 0);
const town = (city, { level = 0, region = {}, some, wares = {} } = {}) => {
  const levels = new Array(CRAFT + 1).fill(0);
  levels[HOME] = 5;
  levels[CRAFT] = level;
  return {
    ...beside(city),
    at: now,
    id: 1,
    levels,
    name: "Villa <b>",
    region: {
      blocked: false,
      cells: 40,
      disgrace: 0,
      far: 0.4,
      flow: stocked(),
      free: 0,
      help: { city: 0, kind: 0, part: 0 },
      naked: 0,
      port: 1,
      shame: 0.5,
      vices: 0,
      ...region,
    },
    wares: { stock: stocked(some), ...wares },
  };
};
const board = (gold = 1e6) =>
  regional({
    buyers: () => "",
    city: () => "Buenos Aires",
    clockTag: (at) => `<time>${at}</time>`,
    draft: {},
    fmt: (n) => String(n),
    has: (t, kind) =>
      kind < FIRST_WARE
        ? gold
        : Math.floor(
            wareNow(t, kind - FIRST_WARE, { cap: 5000, now, pace: 1 }),
          ),
    loot: (list) => list.join(),
    now: () => now,
    pace: () => 1,
    plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
    rule,
    safe: (text) => text.replaceAll("<", "&lt;"),
    span: (s) => `${Math.round(s / 3600)} h`,
    tile: () => "",
  });

test("El oficio es el de la tierra, y donde no hay lo dice", () => {
  const { about, craft, gives, works } = board();
  const t = town(CORRIENTES, { level: 5 });
  assert.equal(craft(t), "Tabacal");
  assert.equal(gives(t, 5), "120 de tabaco por hora");
  assert.match(plain(works(t)), /5 vecinos.*120 de tabaco por hora/);
  const shut = town(CORRIENTES, { level: 5, wares: { shut: 1 } });
  assert.match(plain(works(shut)), /Está cerrado.*Volver a abrir/);
  sound(works(t) + works(shut));
  assert.match(about(town(LA_RIOJA)), /no hay/);
  assert.equal(works(town(LA_RIOJA)), "");
});

test("El saladero elige entre vender y guardar tasajo solo en tierra de ganado", () => {
  const { salting } = board();
  assert.equal(salting(town(CORRIENTES)), "");
  const html = salting(
    town(SANTA_FE, { some: { [JERKY]: 12 }, wares: { dry: 1 } }),
  );
  assert.match(html, /data-ware="tasajo" aria-pressed="true"/);
  assert.match(plain(html), /Tenés 12/);
  sound(html);
});

test("Una orden gasta tejidos y efectos si los hay, y si no cobra de más", () => {
  const price = [0, 0, 100, 0, 0],
    needs = { cloth: 1, count: 10, imports: 1 },
    at = { now };
  const bare = town(SANTA_FE);
  const dear = kit(rule, bare, price, needs, { ...at, stock: stocked() });
  assert.equal(dear.price[2], 1000 + 500 + 400);
  const all = stocked({ [CLOTH]: 50, [IMPORTS]: 50 });
  const good = kit(rule, bare, price, needs, { ...at, stock: all });
  // At 40 of gold for each, what comes from overseas is worth spending.
  assert.equal(good.price[2], 1000);
  assert.deepEqual(good.wares, stocked({ [CLOTH]: 10, [IMPORTS]: 10 }));
  // Nobody asks for any of it in the first days.
  const fresh = town(SANTA_FE, { region: { free: now + HOUR } });
  const free = kit(rule, fresh, price, needs, { ...at, stock: stocked() });
  assert.equal(free.price[2], 1000);
  assert.deepEqual(free.wares, stocked());
});

test("Un fusil recuperado ahorra su oro y nadie tiene que traerlo", () => {
  const price = [10, 0, 100, 0, 0],
    at = { now, stock: stocked({ [CLOTH]: 50, [IMPORTS]: 50 }) },
    needs = { cloth: 1, count: 10, imports: 1 };
  const some = kit(rule, town(SANTA_FE), price, { ...needs, armed: 4 }, at);
  assert.deepEqual(some.price.map(Math.abs), [100, 0, 600, 0, 0]);
  assert.deepEqual(some.wares, stocked({ [CLOTH]: 10, [IMPORTS]: 6 }));
  // There may be more than are needed.
  const all = kit(rule, town(SANTA_FE), price, { ...needs, armed: 30 }, at);
  assert.deepEqual(all.price.map(Math.abs), [100, 0, 0, 0, 0]);
  assert.deepEqual(all.wares, stocked({ [CLOTH]: 10 }));
});

test("Antes de reclutar dice qué falta y por qué cuesta más", () => {
  const { most, terms } = board(1000);
  const price = [0, 0, 100, 0, 0],
    needs = { cloth: 1, count: 2, imports: 1 };
  assert.match(
    terms(town(SANTA_FE), price, needs),
    /Suma 180 de oro: faltan tejidos y las armas vienen de Buenos Aires/,
  );
  const rich = town(SANTA_FE, { some: { [CLOTH]: 9, [IMPORTS]: 9 } });
  const said = terms(rich, price, needs);
  assert.match(said, /2 de tejidos y 2 de efectos/);
  assert.doesNotMatch(said, /Suma/);
  assert.equal(most(rich, price, needs, 50), 9);
  assert.equal(most(town(SANTA_FE), price, needs, 50), 5);
});

test("El galpón cuenta lo que hay, lo que dura y qué le falta a la tropa", () => {
  const { brief, depot } = board();
  const t = town(SANTA_FE, {
    region: {
      disgrace: 12,
      flow: stocked({ [TOBACCO]: -4 }),
      naked: 1,
      vices: 1,
    },
    some: { [TOBACCO]: 40 },
  });
  const html = depot(t);
  assert.match(plain(html), /Tabaco −4 por hora, alcanza para 10 h 40/);
  assert.match(plain(html), /1 de 3/);
  assert.match(plain(html), /no tiene ropa y cobra 12 de oro más por hora/);
  assert.match(html, /40 % más caras/);
  assert.match(brief(t), /Villa &lt;b/);
  sound(html + brief(t));
  // A page of before, or a town of somebody else, has nothing of this.
  assert.equal(depot({ ...t, region: undefined }), "");
  assert.equal(brief(town(SANTA_FE)), "");
});

test("Lo que hay crece y se gasta con las horas, hasta el tope", () => {
  const t = { ...town(SANTA_FE), at: now - 2 * HOUR };
  t.wares.stock[TOBACCO] = 10;
  const on = (flow, cap = 100) =>
    wareNow({ ...t, region: { flow: stocked({ [TOBACCO]: flow }) } }, TOBACCO, {
      cap,
      now,
      pace: 1,
    });
  assert.equal(on(-4), 2);
  assert.equal(on(-9), 0);
  assert.equal(on(99), 100);
  // Carts may have left more than what fits.
  assert.equal(on(99, 5), 10);
});

test("Un pueblo de antes, sin géneros, no rompe las cuentas", () => {
  const t = town(SANTA_FE);
  delete t.wares;
  delete t.region;
  const list = slotsOf(rule, t);
  assert.ok(list.every(Number.isFinite));
  assert.equal(list.length, 14);
});
