import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PLACES } from "../../reglas/lugares.js";
import { billOf, foresee, hurryOf } from "../../reglas/mayores.js";
import { rulebook } from "../src/game.js";
import { greatworks } from "../src/mayores.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const HOUR = 3_600_000;
const NOW = 1_000 * HOUR;
const HOURS = billOf(rule, 5, 11).seconds / 3600;
const hurry = hurryOf(rule, 5, 11, HOURS);
const PRICE = billOf(rule, 5, 11).goods;
const RICH = [1, 1, 1, 1, 1].map(() => 1e9);

const draw = ({ job = {}, res = RICH, rates = [0, 0, 0, 0, 0], pace = 1 }) => {
  const each = (HOURS * HOUR) / pace;
  const t = {
    id: 1,
    name: "Rincón",
    land: [0, 1, 2, 3, 4, 4, 1, 1, 0, 4, 0, 2, 3, 2],
    levels: PLACES.map((p) => (p ? 10 : 0)),
    grand: {},
    rates,
    res,
    jobs: [{ id: 7, kind: "mayor", what: 5, done: NOW + each, each, ...job }],
  };
  return greatworks({
    bring: () => "",
    cap: () => 1e9,
    clockTag: (at) => `<time>${at}</time>`,
    draft: {},
    fmt: String,
    hammer: "",
    has: (o, r) => o.res[r],
    loot: (v) => `<i>${v}</i>`,
    now: () => NOW,
    pace: () => pace,
    priceTag: () => "",
    rule,
    safe: String,
    short: () => "",
    slow: () => 1,
    span: String,
    state: { towns: [t] },
    wares: ["Alimento", "Madera", "Oro", "Piedra", "Cueros"],
    when: (at) => `a las ${Math.round(((at - NOW) / HOUR) * 100) / 100} h`,
  }).panel(t, 5);
};

test("Apurar toda la obra la hace en la mitad del tiempo y diez veces más cara", () => {
  const { end, slow } = foresee(hurry, {
    cap: 1e9,
    left: HOURS,
    rates: [0, 0, 0, 0, 0],
    res: RICH,
    turn: 1,
  });
  assert.equal(end, HOURS / 2);
  assert.equal(slow, 0);
  for (const [r, v] of hurry.goods.entries())
    assert.ok(Math.abs(PRICE[r] + v * end - PRICE[r] * 10) < 1e-6);
  // What the page says in words is what the rules do.
  assert.equal(rule(729, 0), 10);
  assert.equal(rule(729, 1), 2);
});
test("Cuando falta algo la cuenta sigue a su ritmo, y lo que se produce alcanza después", () => {
  const none = { cap: 1e9, left: 40, res: [0, 0, 0, 0, 0], turn: 1 };
  const never = foresee(hurry, { ...none, rates: [0, 0, 0, 0, 0] });
  assert.deepEqual([never.end, never.slow], [40, 39]);
  assert.deepEqual(
    never.lacks,
    hurry.goods.flatMap((v, r) => (v ? [r] : [])),
  );
  // Each two hours there is enough for one.
  const often = foresee(hurry, {
    ...none,
    rates: hurry.goods.map((v) => v / 2 + 0.01),
  });
  assert.ok(often.end > 20 && often.end < 30, `${often.end}`);
  assert.ok(often.slow > 0);
});
test("Antes de tocarlo dice cuánto gasta por hora y cuándo termina con y sin apuro", () => {
  const html = draw({});
  assert.match(html, /role="switch" data-rush="7" >/);
  assert.ok(html.includes(`<i>${hurry.goods.map(Math.round)}</i>`));
  assert.ok(html.includes(`termina a las ${HOURS} h`), html);
  assert.ok(html.includes(`Apurada terminaría a las ${HOURS / 2} h`));
  assert.match(html, /Si falta algo, la obra no se para/);
  assert.match(html, /lo que gastó no vuelve/);
  assert.ok(!/NaN|undefined|Infinity|—/.test(html), html);
  // Where the world goes twice as fast, an hour of the clock spends twice.
  const quick = draw({ pace: 2 });
  assert.ok(
    quick.includes(`<i>${hurry.goods.map((v) => Math.round(v * 2))}</i>`),
  );
  assert.ok(quick.includes(`Apurada terminaría a las ${HOURS / 4} h`));
});
test("Si no alcanza para todas las horas, avisa antes", () => {
  const html = draw({ res: hurry.goods.map((v) => v * 10 + 1) });
  assert.match(html, /\d+ horas van a ir al ritmo de siempre/);
  assert.ok(!html.includes(`Apurada terminaría a las ${HOURS / 2} h`));
});
test("Apurada se ve, y también cuando va sin apuro por falta de materiales", () => {
  const job = { apuro: NOW + HOUR / 2 };
  const on = draw({ job });
  assert.match(on, /data-rush="7" checked/);
  assert.match(on, /<b>Apurada\.<\/b> Termina a las/);
  assert.match(on, /Si le sacás el apuro, a las/);
  const poor = draw({ job, res: RICH.with(1, 0).with(3, 0) });
  assert.match(poor, /data-rush="7" checked/);
  assert.match(poor, /Sin apuro por falta de madera y piedra\./);
  assert.match(poor, /se apura sola cuando haya/);
  // What is made before the hour is over counts.
  const soon = draw({
    job,
    res: RICH.with(1, 0),
    rates: [0, hurry.goods[1] * 2 + 1, 0, 0, 0],
  });
  assert.match(soon, /<b>Apurada\.<\/b>/);
});
test("Sin una hora por delante no se ofrece, porque no ganaría nada", () => {
  assert.ok(!draw({ job: { done: NOW + HOUR / 2 } }).includes("data-rush"));
});
