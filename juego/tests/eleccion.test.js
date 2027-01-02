import { test } from "node:test";
import assert from "node:assert/strict";
import { choosing, ruinAt } from "../src/eleccion.js";

const NOW = 1_000_000,
  DAY = 86_400_000;
const town = (id, name, levels) => ({
  gives: [10, 10, 10, 10, 0],
  id,
  levels,
  mouths: 12,
  name,
  people: 300,
});
const option = (id, more = {}) => ({
  animales: [1, 0, 2],
  gente: 40,
  loot: [500, 0, 0, 0, 0],
  pierde: { gente: 0, loot: [0, 0, 0, 0, 0] },
  town: id,
  troops: [3, 0, 0, 0, 1],
  ...more,
});
const board = (eleccion) =>
  choosing({
    clockTag: (t) => `<time>${t}</time>`,
    day: String,
    fmt: String,
    icon: "",
    loot: (l) => `[${l}]`,
    now: () => NOW,
    pace: () => 1,
    party: (l) => `(${l})`,
    plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
    safe: (t) => t.replaceAll("<", "&lt;"),
    state: () => ({
      eleccion,
      towns: [town(1, "Luj<án", [3, 2]), town(2, "Merlo", [8, 9])],
    }),
  });
const ballot = (more = {}) => ({
  gana: 2,
  opciones: [
    option(1, { pierde: { gente: 1, loot: [0, 90, 0, 0, 0] } }),
    option(2),
  ],
  town: 0,
  until: NOW + DAY,
  ...more,
});

test("Only whoever has to choose hears about it", () => {
  const { card, greet } = board(undefined);
  assert.equal(card(), "");
  assert.equal(greet(), false);
});

test("The card says what stays if they say nothing, and then what they chose", () => {
  const open = board(ballot()).card();
  assert.match(open, /Si no elegís, queda Merlo/);
  assert.match(open, /class="go" data-elect="ver"/);
  const done = board(ballot({ town: 1 })).card();
  assert.match(done, /Te quedás con Luj&lt;án/);
  assert.doesNotMatch(done, /<án/);
  // A battle holds it back, and nothing can be changed any more.
  const late = board(ballot({ until: NOW - 1 })).card();
  assert.match(late, /batalla/);
  assert.doesNotMatch(late, /data-elect/);
});

test("Each town tells what would move to it and what would be lost", () => {
  const sheet = board(ballot({ town: 2 })).sheet();
  const [, one, two] = sheet.split("<article");
  assert.match(one, /40 vecinos, 1 yegua, 2 mulas/);
  assert.match(one, /Las obras de Merlo y 1 vecino sin lugar/);
  assert.match(one, /No entra en el galpón:<\/p>\[0,90,0,0,0\]/);
  assert.match(one, /class="primary" data-elect="1" aria-pressed="false"/);
  assert.match(two, /Las obras de Luj&lt;án\./);
  assert.match(two, /aria-pressed="true">Elegido/);
  assert.match(board(ballot({ until: 1 })).sheet(), /no hay nada que elegir/);
});

test("The reports tell each step", () => {
  const { detail, headline } = board(ballot());
  const report = (que, more = {}) => ({
    kind: "eleccion",
    place: "Merlo",
    que,
    ...more,
  });
  assert.match(headline(report("ultimo")), /si no elegís, te quedás con Merlo/);
  assert.match(headline(report("ultimo", { yours: true })), /te quedás con/);
  const end = report("hecho", { ...option(2), left: ["Luján", "Areco"] });
  assert.equal(headline(end), "Todo se mudó a Merlo");
  assert.match(detail(end), /Luján y Areco quedaron abandonados/);
  for (const que of ["aviso", "ultimo"])
    assert.match(detail(report(que, { until: 5 })), /data-elect="ver"/);
  const carts = report("carretas", { loot: [800, 0, 0, 0, 0], n: 1 });
  assert.match(headline(carts), /tu carreta/);
  assert.match(detail(carts), /\[800,0,0,0,0\]/);
  assert.equal(headline({ kind: "otra" }), undefined);
  assert.equal(detail({ kind: "otra" }), undefined);
});

test("A ruin is only where there is one", () => {
  const country = { ruinas: [[4, 5, "Luján", 1]] };
  assert.equal(ruinAt(country, 4, 5)[2], "Luján");
  assert.equal(ruinAt(country, 5, 4), undefined);
  assert.equal(ruinAt({}, 4, 5), undefined);
});
