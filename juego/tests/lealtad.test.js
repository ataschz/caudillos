import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import { rack } from "../src/herreria.js";
import { band, loyalty, zeal } from "../src/lealtad.js";
import { arriving, household, ledger, reaped } from "../src/poblacion.js";

const module = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(module),
  sums = ledger(module);
const near = (a, b, slack = 0.01) =>
  assert.ok(Math.abs(a - b) < slack, `${a} ${b}`);
const words = (html) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const FOLK = [10, 10, 5, 5, 5, 5, 50, 30, 3, 2];
const BASE = 60;
/** What the server would send of a town with that loyalty. */
const loyal = (value, causes = [], aim = value, grip = 0) => ({
  aim,
  causes,
  slots: [value, BASE, 0, 0, 0, 0, 0, 1, 0, grip, 0, 0],
  value,
});
const town = (more = {}) => ({
  id: 1,
  name: "Rincón",
  land: [0, 1, 2, 3, 4, 4],
  levels: [3, 2, 2, 2, 2, 3, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  gives: [400, 80, 60, 80, 0],
  meat: 0,
  sky: 1,
  res: [500, 500, 500, 500, 500],
  hands: [0, 0, 0, 0, 0],
  people: 125,
  troops: [10, 4, 2, 0],
  mouths: 16,
  wagons: 0,
  rations: 0,
  wages: 0,
  room: 200,
  calm: 0,
  barred: 0,
  jobs: [],
  folk: [...FOLK, ...new Array(10).fill(0)],
  ...more,
});
const heart = (draft = {}, pace = 1) =>
  loyalty({
    clockTag: () => "un rato",
    draft: () => draft,
    fmt: (n) => String(Math.round(n)),
    pace: () => pace,
    plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
    rule: () => rule,
    span: (s) => `${Math.round(s / 60)} min`,
  });

test("La lealtad sube o baja lo que dan las obras, y nada más", () => {
  const plain = sums(town());
  for (const value of [0, 30, 60, 83, 100]) {
    const t = town({ loyalty: loyal(value) }),
      s = sums(t),
      will = rule(501, value);
    s.zeal.forEach((n) => near(n, will));
    s.gross.forEach((n, r) => near(n, plain.gross[r] * will));
    near(reaped(sums, t, 1), will);
    // The peons are the same, and so is what everybody eats and is paid.
    assert.equal(s.share, 1);
    assert.deepEqual([s.eaten, s.duties], [plain.eaten, plain.duties]);
    near(s.paid.peons, plain.paid.peons);
  }
  assert.equal(zeal(rule, town()), 1);
});
test("En un pueblo que no es la capital, todo menos el alimento rinde según su lealtad", () => {
  const plain = sums(town());
  for (const value of [5, 45, 60, 100]) {
    const loyalty = { ...loyal(value), spare: [1, -1] },
      t = town({ loyalty }),
      s = sums(t);
    s.gross.forEach((n, r) =>
      near(n, plain.gross[r] * (r ? value / 100 : rule(501, value))),
    );
    near(reaped(sums, t, 1), value / 100);
    near(reaped(sums, t, 0), rule(501, value));
    near(s.duties, plain.duties);
  }
});
test("Avisa que se puede sublevar, cuándo y cómo se frena", () => {
  const say = (value, more = {}, rest = {}) =>
    words(
      heart().section(
        town({
          loyalty: { ...loyal(value), spare: [1, -1], ...more },
          troops: [3, 0, 0, 0],
          ...rest,
        }),
      ),
    );
  const needs = rule(560, 125);
  assert.match(say(45), /de madera, oro, .* rinde un 55 % menos/);
  assert.match(say(45), /negocios, un 12 % menos/);
  assert.doesNotMatch(say(45), /Lo frenás/);
  const risk = say(12, { until: 9e12, spare: [1, 5] });
  assert.match(risk, /Se subleva en un rato y lo perdés/);
  assert.match(risk, new RegExp(`con ${needs} soldados tuyos adentro .hay 3.`));
  assert.match(risk, /a las 48 horas se subleva/);
  const kept = say(12, {}, { troops: [needs, 0, 0, 0] });
  assert.match(kept, /Tu guarnición evita que se subleve/);
  // The capital never does, nor does one that is besieged say so.
  const capital = words(heart().section(town({ loyalty: loyal(12) })));
  assert.match(capital, /Tu capital no se pierde solo por esto/);
  assert.doesNotMatch(capital, /subleva/);
  assert.doesNotMatch(say(12, loyal(12, [], 0, 1)), /Lo frenás/);
});
test("La cuenta de un recurso muestra la lealtad en un renglón aparte", () => {
  const panel = household({
    clockTag: () => "",
    fmt: (n) => String(Math.round(n)),
    goods: ["a", "m", "o", "p", "c"],
    has: (t, r) => t.res[r],
    icon: "",
    now: () => 0,
    pace: () => 1,
    plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
    rule: () => rule,
    safe: (x) => x,
    span: () => "un rato",
    state: () => ({ shield: 0 }),
    sums: () => sums,
    tile: () => "",
    wares: ["Alimento", "Madera", "Oro", "Piedra", "Cueros"],
    works: Array(5).fill({ at: "en la obra", the: "la obra" }),
  });
  const account = (value) =>
    words(panel.account(town({ loyalty: loyal(value) }), 1));
  assert.match(account(100), /Dan las obras \+80 Lealtad 100 .* \+16 Queda/);
  assert.match(account(0), /Dan las obras \+80 Lealtad 0 .* −40 Queda/);
  assert.doesNotMatch(account(60), /Lealtad/);
  assert.doesNotMatch(words(panel.account(town(), 1)), /Lealtad/);
});
test("Dice cada causa con su signo, a dónde va y qué falta", () => {
  const causes = [
    [0, -30],
    [12, -10],
    [1, 10],
    [5, 5],
  ];
  const text = words(heart().section(town({ loyalty: loyal(50, causes, 35) })));
  assert.match(text, /Lealtad \? Las obras y los negocios rinden un 8 % menos/);
  assert.match(text, /Baja hasta 35 en 900 min/);
  assert.match(text, /50 media/);
  assert.match(text, /De base 60 Pasan hambre Que no falte .* −30/);
  assert.match(text, /Tenés otros pueblos antes que este −10/);
  assert.match(text, /Cobran todos \+10/);
  // What is not there yet, and nothing that already is.
  assert.match(text, /También suman: Una capilla, \+5; Tropa de un amigo/);
  assert.doesNotMatch(text, /Un soldado cada/);
  // In a world that goes twice as fast it takes half the time.
  assert.match(
    words(heart({}, 2).section(town({ loyalty: loyal(50, [], 35) }))),
    /en 450 min/,
  );
  assert.match(
    words(heart().section(town({ loyalty: loyal(50, [], 0, 1.5) }))),
    /mientras dure el sitio/,
  );
  // The old cities have none.
  assert.equal(heart().section(town()), "");
  assert.equal(heart().tip(town()), "");
});
test("Una iglesia suma aparte de su capilla", () => {
  const causes = [
    [15, rule(500, 15, 12)],
    [3, rule(500, 3, 1)],
  ];
  const text = words(heart().section(town({ loyalty: loyal(70, causes) })));
  assert.match(text, /La capilla ya es una iglesia \+12 Tienen capilla \+5/);
});
test("La palabra dice lo mismo que el color", () => {
  assert.deepEqual(
    [0, 29, 30, 59, 60, 100].map((n) => band(rule, n)),
    ["baja", "baja", "media", "media", "alta", "alta"],
  );
  assert.match(heart().section(town({ loyalty: loyal(12) })), /class="low"/);
  assert.match(heart().section(town({ loyalty: loyal(90) })), /class="high"/);
});
test("Con poca lealtad salen menos vecinos y llega la mitad de la gente", () => {
  const forge = { lances: 20, out: true };
  const ready = (value) =>
    rack(rule, town({ forge, loyalty: loyal(value), troops: [0, 0, 0, 0] }))
      .ready;
  assert.equal(ready(100), ready(60));
  assert.equal(ready(30), Math.floor(ready(60) / 2));
  assert.equal(ready(0), 0);
  const come = (value) => {
    const t = town({ loyalty: loyal(value) });
    return arriving(rule, t, { ...sums(t), net: sums(town()).net }).come;
  };
  assert.ok(come(60) > 0);
  near(come(20), come(60) / 2);
  assert.match(heart().few(town({ loyalty: loyal(20) })), /la mitad/);
  assert.equal(heart().few(town({ loyalty: loyal(40) })), "");
});
