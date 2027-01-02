import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ARMY, FIRST_UNIT, NAMED, UNITS } from "../../reglas/unidades.js";
import { crowd } from "../src/auxilio.js";
import { rulebook } from "../src/game.js";
import {
  armOf,
  attach,
  chosen,
  DOCTRINES,
  forNothing,
  edgeOf,
  groups,
  inField,
  keep,
  kindsIn,
  native,
  onFoot,
  picket,
  reserve,
  sealOf,
  shrink,
  told,
  treadOf,
  units as panels,
  unpack,
} from "../src/unidades.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const KINDS = UNITS.map((_, n) => NAMED + n);
/** Units by what the rules call them. */
const some = (list) => UNITS.map((_, n) => list[NAMED + n] ?? 0);
const plain = (html) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ ([.,:])/g, "$1")
    .trim();
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const board = (draft = {}, faction = 2) =>
  panels({
    clockTag: (t) => `[${t}]`,
    draft: { troops: [0, 0, 0], units: [], ...draft },
    faces: { 2: "lancero", 3: "fusilero", 4: "jinete" },
    faction: () => faction,
    fmt: String,
    left: (t) => t,
    levying: () => "",
    names: { 2: "Lanceros", 3: "Fusileros", 4: "Jinetes" },
    pace: () => 1,
    plural,
    priceTag: (_, price) => `[${price}]`,
    rule,
    safe: (s) => s,
    span: (s) => `${s} s`,
    tile: (name) => `<i class="${name}"></i>`,
    words: (k) =>
      [
        ["lancero", "lanceros"],
        ["fusilero", "fusileros"],
        ["jinete", "jinetes"],
      ][k - 2],
  });

test("Las reglas y los nombres hablan de las mismas unidades", () => {
  for (const k of KINDS) assert.equal(armOf(k), rule(670, k), `${k}`);
  assert.equal(rule(670, NAMED + UNITS.length), NAMED + UNITS.length);
  // In a battle a soldier says which one he is with a number of its own.
  assert.deepEqual(
    [0, -1, -2, -3, -4, -11, -21].map(inField),
    [0, 0, 0, 0, 0, 20, 30],
  );
  // Two letters tell apart those of the same arm.
  for (const arm of [2, 3, 4]) {
    const seals = KINDS.filter((k) => armOf(k) === arm).map(sealOf);
    assert.equal(new Set(seals).size, seals.length);
  }
});
test("Cada región tiene su unidad, y cada unidad su región", () => {
  const home = Object.groupBy(
    Array.from({ length: 27 }, (_, p) => p),
    (p) => native(rule, p) ?? 0,
  );
  // By their places in `provinces` of mapa.js.
  assert.deepEqual(home[23], [1]);
  assert.deepEqual(home[24], [2, 3]);
  assert.deepEqual(home[25], [4]);
  assert.deepEqual(home[26], [14]);
  assert.deepEqual(home[27], [5, 6, 13]);
  assert.deepEqual(home[28], [9, 10]);
  assert.deepEqual(home[29], [11, 12]);
  assert.deepEqual(home[30], [7, 8]);
  for (const k of [20, 21, 22]) assert.equal(home[k], undefined);
});
test("Lo que manda el servidor no cuenta a nadie dos veces", () => {
  const list = [10, 5, 3, 1, 2, ...some({ 20: 4, 23: 3 })];
  assert.equal(list.length, ARMY);
  const state = unpack({
    map: { troops: [...list] },
    reports: [{ foe: [1, 2, 3], sent: [10, 5, 3, 0, 0, ...some({ 24: 1 })] }],
    towns: [{ folk: [...list], troops: [...list] }],
  });
  const [{ folk, troops }] = state.towns;
  assert.deepEqual([...troops], [10, 5, 3, 1, 2]);
  assert.deepEqual(troops.units, list.slice(FIRST_UNIT));
  // What is not an army stays as it was.
  assert.equal(folk.length, ARMY);
  assert.equal(state.map.troops.length, ARMY);
  assert.deepEqual([...state.reports[0].sent], [10, 5, 3]);
  assert.deepEqual(state.reports[0].foe, [1, 2, 3]);
  assert.deepEqual(groups(troops), [
    { k: 2, n: 6 },
    { k: 3, n: 5 },
    { k: 20, n: 4 },
    { k: 23, n: 3 },
  ]);
  assert.deepEqual(kindsIn(troops), [2, 3, 20, 23, 5, 3.5]);
  assert.equal(
    crowd(troops),
    "6 lanceros, 5 fusileros, 4 milicianos con lanza y 3 blandengues",
  );
});
test("Se elige a cada uno, y nunca más de los que hay", () => {
  const home = attach([10, 5, 3, 0, 0], some({ 20: 4, 24: 2 }));
  // Two of the riders follow the caudillo.
  const room = reserve(home, [10, 5, 1]);
  assert.deepEqual(room.common, [6, 5, 0]);
  assert.deepEqual(room.units, some({ 20: 4, 24: 1 }));
  const draft = { troops: [9, 2, 4], units: some({ 20: 3, 24: 9, 30: 5 }) };
  const army = chosen(draft, room);
  assert.deepEqual([...army], [9, 2, 1]);
  assert.deepEqual(told(army, home), { unidades: some({ 20: 3, 24: 1 }) });
  // Common soldiers alone have to say so, or others could go for them.
  const plain = chosen({ troops: [2, 0, 0], units: [] }, room);
  assert.deepEqual(told(plain, home), { unidades: some({}) });
  assert.deepEqual(told([2, 0, 0], [10, 0, 0, 0, 0]), {});
  const few = shrink(draft, [10, 1, 2]);
  assert.deepEqual(few.troops, [9, 1, 2]);
  assert.deepEqual(few.units, some({ 20: 1 }));
  assert.equal(onFoot(attach([0, 9, 0], some({ 21: 2, 26: 3 }))), 4);
  // To look after a place the first ones who are enough will do.
  assert.deepEqual(picket(home, [10, 5, 3], 5), {
    troops: [5, 0, 0],
    units: some({}),
  });
  const levy = attach([8, 0, 0, 0, 0], some({ 20: 8 }));
  assert.deepEqual(picket(levy, [8, 0, 0], 5, 6), {
    troops: [0, 0, 0],
    units: some({ 20: 6 }),
  });
});
test("Todo el que va a caballo cuenta como jinete en el camino", () => {
  const riding = [2, 3, 4, ...KINDS].filter((k) => treadOf(k) === 4);
  assert.deepEqual(riding, [
    2,
    4,
    ...KINDS.filter((k) => armOf(k) !== 3 || k === 26),
  ]);
});
test("La milicia no cobra", () => {
  const wage = rule(87, 2);
  assert.equal(forNothing(rule, [9, 9, 9]), 0);
  const army = attach([10, 0, 1], some({ 20: 4, 23: 1 }));
  assert.ok(Math.abs(forNothing(rule, army) - 4 * wage) < 1e-9);
});
test("Cada ficha dice a quién le gana, con quién pierde y cómo sirve", () => {
  const { card, doctrine, haul, muster, offered } = board({
    units: some({ 20: 3 }),
  });
  const shown = (k, level = 10) =>
    plain(
      card({ id: 1 }, k, {
        level,
        max: 5,
        outfit: (n) => `Suma ${n * 30} de oro.`,
        price: [1, 0, 0, 0, 0],
        ranks: 9,
        seconds: 60,
        value: 1,
      }),
    );
  for (const k of KINDS) {
    assert.match(
      shown(k),
      /(Gana|gana|Cuida|Aguanta).*(Pierde|pierde)/,
      `${k}`,
    );
    assert.match(shown(k, 0), /Con el cuartel en nivel \d/);
    assert.doesNotMatch(shown(k), /undefined|NaN|—/);
    assert.match(shown(k), rule(671, k) ? /No cobra sueldo/ : /Cobra sueldo/);
  }
  assert.match(shown(23), /Usa un caballo del pueblo/);
  assert.match(shown(23), /Suma 30 de oro/);
  assert.match(shown(30), /Viene con su caballo/);
  assert.deepEqual(offered(1), [23, 20, 21, 22]);
  assert.deepEqual(offered(20), [20, 21, 22]);
  const t = { troops: attach([10, 0, 0, 0, 0], some({ 20: 4 })) };
  const rows = muster(t, [10, 0, 0]);
  assert.match(rows, /name="t0" min="0" max="6"/);
  assert.match(rows, /name="u0" min="0" max="4" value="3"/);
  // What a place does to the prices is told only where it does something.
  const [port, hills] = [1, 7].map((c) => ({
    x: rule(22, c, 0),
    y: rule(22, c, 1),
  }));
  assert.match(plain(haul(port)), /^Es tierra de caballos/);
  assert.match(plain(haul(hills)), /^Acá los caballos escasean/);
  // What arms cost far from a port is told with the wares, and nowhere else.
  assert.doesNotMatch(plain(haul(hills)), /armas|puerto/);
  assert.ok(doctrine().includes("Veteranos"));
});
test("Cada doctrina se explica con sus números", () => {
  assert.equal(DOCTRINES.length, 5);
  for (const { says } of DOCTRINES)
    assert.match(says(rule), /^(?!.*NaN).*\d %/);
});
test("El parte cuenta a cada unidad y a los que se dispersaron", () => {
  const { gathered, roll } = board();
  assert.equal(roll({ foe: [1], left: [1], sent: [2] }), "");
  const report = {
    foe: [3, 0, 0],
    foeLeft: [0, 0, 0],
    foeName: "Rival",
    left: attach([4, 0, 0], some({ 20: 2 })),
    name: "Mía",
    sent: attach([9, 0, 1], some({ 20: 5, 24: 1 })),
  };
  assert.equal(
    plain(roll(report)),
    "Mía: 5 milicianos con lanza (quedaron 2), 1 montonero (quedó 0).",
  );
  assert.equal(gathered({}), "");
  assert.match(
    gathered({ juntan: { n: 3, until: 5 } }),
    /3 solo se dispersaron y se juntan otra vez en el pueblo en \[5\]/,
  );
});

test("Lo que da cada facción dice el golpe de hoy, y el nuevo desde la revisión", () => {
  const before = "Caballería con un 35 % más de ataque.",
    lancers = "Los lanceros cuestan 20 alimentos menos.";
  keep({});
  assert.equal(edgeOf(0, rule, before), before);
  assert.equal(edgeOf(4, rule, lancers), lancers);
  keep({ revision: {} });
  const more = (n) => `${Math.round((rule(686, n) - 1) * 100)} %`;
  assert.equal(
    edgeOf(0, rule, before),
    `Caballería con un ${more(9)} más de ataque.`,
  );
  assert.equal(
    edgeOf(1, rule, ""),
    `Fusileros con un ${more(10)} más de ataque.`,
  );
  assert.equal(edgeOf(3, rule, "Marcha +15 %."), "Marcha +15 %.");
  assert.equal(
    edgeOf(4, rule, lancers),
    `Los lanceros cuestan ${110 - rule(673, 2, 0, 4, -1, -1)} alimentos menos.`,
  );
});
