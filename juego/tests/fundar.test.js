import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import { ledger } from "../src/poblacion.js";
import { expedition, founding, lacking, without } from "../src/fundar.js";

const module = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(module),
  sums = ledger(module);
const HOUR = 3.6e6;
const people = (n) => Array.from({ length: 10 }, (_, g) => rule(126, g, n, 0));
const town = (more = {}) => ({
  id: 1,
  name: "Rincón",
  land: [0, 1, 2, 3, 4, 4],
  levels: [5, 4, 4, 4, 4, 6, 4, 2, 0, 3, 0, 0, 0, 0, 0, 0, 0],
  gives: [200, 190, 190, 190, 0],
  meat: 0,
  sky: 1,
  res: [6000, 6000, 6000, 6000, 1000],
  hands: [0, 0, 0, 0, 0],
  folk: [...people(260), ...new Array(10).fill(0)],
  people: 260,
  mouths: 0,
  wagons: 0,
  troops: [0, 0, 0, 0],
  rations: 0,
  wages: 0,
  room: 300,
  calm: 0,
  ...more,
});
const board = (state, pace = 1, short = () => "") =>
  founding({
    another: (rank) => `otra tropa ${rank}`,
    fmt: (n) => String(Math.round(n)),
    has: (t, r) => t.res[r],
    icon: "",
    now: () => 0,
    pace: () => pace,
    plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
    priceTag: (_, price) => price.join(),
    rule: () => rule,
    safe: (s) => s,
    short,
    span: (s) => `${Math.round(s / 3600)} h`,
    state: () => state,
    sums: () => sums,
    wares: ["Alimento", "Madera", "Oro", "Piedra", "Cueros"],
  });

test("An expedition says everything it takes, and each one asks for more", () => {
  const all = [1, 2, 3].map((n) => expedition(rule, n));
  const [first] = all;
  assert.equal(first.people, 60);
  assert.equal(first.hours, 6 * 24);
  // Their own bread, and what the place needs besides.
  assert.ok(first.eats > rule(284, 1));
  assert.ok(first.lasts > 24 && first.lasts < first.hours);
  for (const [n, e] of all.slice(1).entries()) {
    assert.ok(e.people > all[n].people && e.hours > all[n].hours);
    assert.ok(e.load[0] > all[n].load[0] && e.more > all[n].more);
    assert.ok(e.share < all[n].share);
  }
});

test("What is missing to send one is told, one thing at a time", () => {
  const reach = { limit: 2, planned: 1 };
  assert.equal(lacking(rule, town(), reach), "");
  assert.equal(
    lacking(rule, town({ levels: town().levels.with(0, 4) }), reach),
    "home",
  );
  assert.equal(lacking(rule, town(), { limit: 2, planned: 2 }), "reach");
  assert.equal(lacking(rule, town({ folk: people(40) }), reach), "folk");
  assert.equal(
    lacking(rule, town({ levels: town().levels.with(5, 2) }), reach),
    "store",
  );
});

test("Before confirming, the panel tells who leaves and what it will need", () => {
  const t = town(),
    { plan } = board({ reach: { limit: 2, planned: 1 }, towns: [t] });
  const html = plan(t, { name: "", seconds: 7200, unseen: true });
  for (const text of [
    "60 personas",
    "6 días",
    "40 %",
    "2280 de alimento",
    "Por 2 días no llega gente nueva",
    "otra tropa 1",
    'data-form="fundar"',
    "vuelven con todo",
  ])
    assert.ok(html.includes(text), text);
  assert.ok(!html.includes("disabled"));
  // Twice as fast, half the days and twice as much each day.
  const fast = board({ reach: { limit: 2, planned: 1 }, towns: [t] }, 2);
  const other = fast.plan(t, { seconds: 7200 });
  assert.ok(other.includes("3 días") && other.includes("4560 de alimento"));
  // Without the comandancia there is nothing to confirm.
  const small = town({ levels: t.levels.with(0, 3) });
  assert.ok(!plan(small, { seconds: 1 }).includes("data-form"));
});

test("Whoever cannot found yet reads why above the button", () => {
  const t = town(),
    state = { reach: { limit: 2, planned: 1 }, towns: [t] };
  const before = (html) => html.slice(0, html.indexOf("data-form"));
  const load = expedition(rule, 1).load,
    res = load.map((v, r) => v - [0, 120, 40, 0, 0][r]);
  const poor = board(state, 1, () => "Te alcanza en 3 h.").plan(town({ res }), {
    seconds: 1,
  });
  assert.match(
    before(poor),
    /En Rincón te falta juntar 120 de madera y 40 de oro\. Te alcanza en 3 h\./,
  );
  assert.ok(poor.includes("disabled"));
  const few = board(state).plan(town({ folk: people(40) }), { seconds: 1 });
  assert.match(before(few), /Todavía no podés fundar.+no alcanza la gente/);
  assert.ok(few.includes("disabled"));
});

test("Those who leave are missed where they lived", () => {
  const t = town(),
    { folk } = expedition(rule, 1);
  const [before, after] = [sums(t), sums(without(t, folk))];
  assert.equal(before.people - after.people, 60);
  assert.ok(after.net[2] < before.net[2]);
});

test("A place without roots tells how long its food lasts", () => {
  const raiz = {
    at: 6 * HOUR,
    needs: rule(284, 1),
    origin: 1,
    share: rule(285, 1, 3),
    step: 3,
    steps: 12,
  };
  const home = town();
  const place = town({
    folk: [...people(60), ...new Array(10).fill(0)],
    gives: [10, 10, 10, 10, 0],
    id: 2,
    levels: [1, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    name: "Nuevo",
    raiz,
    rations: raiz.needs,
    res: [880, 0, 500, 0, 0],
  });
  const { progress, reason } = board({ towns: [home, place] });
  assert.equal(progress(home, place), "");
  const html = progress(place, home);
  assert.ok(html.includes("echando raíces") && html.includes("4 días"), html);
  assert.ok(html.includes("Conviene ampliarlo"), html);
  assert.ok(html.includes('data-feed="2"') && html.includes('data-from="1"'));
  const bare = progress({ ...place, res: [0, 0, 500, 0, 0] }, home);
  assert.ok(bare.includes("se está volviendo a Rincón"), bare);
  // It is not told as food for soldiers.
  const s = sums(place);
  assert.equal(s.eaten.troops, 0);
  assert.equal(s.eaten.camp, raiz.needs);
  // Later on there is only the reason why it gives less.
  const grown = { ...place, raiz: { ...raiz, at: 0, share: 0.4, step: 12 } };
  assert.equal(progress(grown, home), "");
  assert.ok(reason(grown).includes("40 %") && !reason(home));
});
