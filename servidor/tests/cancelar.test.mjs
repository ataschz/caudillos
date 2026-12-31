import assert from "node:assert/strict";
import test from "node:test";
import { PLACES } from "../../reglas/lugares.js";
import { PUB, STALLS } from "../../reglas/negocios.js";
import { past, rules } from "./past.mjs";

// Calling off a work that began: half of its price comes back, and there is no
// way to win anything with it.

const WORLD = "virreinato-2";
const rule = await rules();
const [FARM, SAW, STORE, HOUSES] = [1, 2, 5, 6];
const START = [4, 4, 4, 4, 4, 9, 6, 0, 0, 4];
const LEVELS = PLACES.map((_, n) => START[n] ?? 0);
const GOODS = [0, 1, 2, 3, 4];
const RICH = new Array(5).fill(15_000);
const HOUR = 3_600_000;
const price = (work, level) => GOODS.map((r) => rule(1, work, level, r));
const half = (all) => all.map((v) => Math.floor(v * rule(472)));

function meadow() {
  for (let y = 60; y < 180; y += 4) {
    for (let x = 40; x < 100; x += 4) {
      if (rule(24, x, y)) {
        return [x, y];
      }
    }
  }
}
/** A town where the clocks run as in the real world, so that what comes in
 * between two orders is next to nothing. */
async function village(t, changes = {}) {
  const [x, y] = meadow();
  const { alive, write } = await past(t, {
    factions: [2, 3],
    rows: [
      [
        "town",
        {
          at: Date.now(),
          city: 0,
          id: 1,
          levels: START,
          name: "Posta",
          owner: "persona-0",
          res: RICH.slice(0, 4),
          rest: 0,
          troops: [0, 0, 0, 0],
          x,
          y,
        },
      ],
    ],
    world: WORLD,
  });
  let world = await alive();
  await world.play(0, { op: "estado" });
  const later = async (...queries) => {
    await world.close();
    await write(queries);
    world = await alive();
  };
  const put = (all) => [
    `UPDATE town SET ${Object.keys(all).map((k) => `${k}=?`)} WHERE id=1`,
    Object.values(all).map((v) => (v?.length ? JSON.stringify(v) : v)),
  ];
  await later(put({ levels: LEVELS, res: RICH, ...changes }));
  const as = async (who, order, refused) => {
    const { data, status } = await world.play(who, { town: 1, ...order });
    if (refused) {
      assert.equal(status, 409, JSON.stringify(data).slice(0, 200));
      assert.ok(data.error.includes(refused), data.error);
      return;
    }
    assert.equal(status, 200, data.error);
    return data.towns[0];
  };
  const ask = (order, refused) => as(0, order, refused);
  return {
    as,
    ask,
    build: (what, more, refused) =>
      ask({ op: "construir", what, ...more }, refused),
    cancel: (obra, refused) => ask({ obra, op: "cancelarobra" }, refused),
    later,
    look: () => ask({ op: "estado" }),
    play: (order) => world.play(0, { town: 1, ...order }),
    put,
    wait: (what, more, refused) =>
      ask({ espera: true, op: "construir", what, ...more }, refused),
  };
}
const ended = (ago, what) => [
  "UPDATE job SET start=?1-each, done=?1 WHERE what=?2",
  [Date.now() - ago, what],
];
const works = (town) => town.jobs.map((j) => j.what);
const idOf = (town, what) => town.jobs.findLast((j) => j.what === what).id;
const near = (a, b, text, slack = 3) => {
  for (const r of GOODS) {
    assert.ok(Math.abs(a[r] - b[r]) <= slack, `${text}, ${r}: ${a} ${b}`);
  }
};
const less = (a, b) => a.map((v, r) => v - b[r]);

test("Half of the price comes back, whenever it is called off", async (t) => {
  const { build, cancel, later, look } = await village(t);
  let town = await build(FARM);
  near(less(RICH, town.res), price(FARM, 5), "What was paid");
  town = await cancel(idOf(town, FARM));
  assert.deepEqual(works(town), []);
  assert.equal(town.levels[FARM], 4);
  const cost = less(price(FARM, 5), half(price(FARM, 5)));
  near(less(RICH, town.res), cost, "What it cost to regret it");

  // The same at the very end, also when the Cabildo made it shorter.
  const before = town.res;
  town = await build(FARM);
  await later([
    "UPDATE job SET start=start-done+?1, done=?1",
    [Date.now() + 30_000],
  ]);
  town = await cancel(idOf(await look(), FARM));
  assert.equal(town.levels[FARM], 4);
  near(less(before, town.res), cost, "Half as well");
});

test("The same order twice, or too late, gives nothing", async (t) => {
  const { as, build, cancel, later, look, play } = await village(t);
  const id = idOf(await build(FARM), FARM);
  // Somebody else, and what is not the number of a work.
  await as(1, { obra: id, op: "cancelarobra" }, "no es tuyo");
  for (const junk of [undefined, null, "1", -1, 0.5, id + 99, [id]]) {
    await cancel(junk, "ya no está");
  }
  // From two pages at once: one of them only.
  const order = { obra: id, op: "cancelarobra" };
  const both = await Promise.all([play(order), play(order), play(order)]);
  assert.deepEqual(both.map((a) => a.status).sort(), [200, 409, 409]);
  const { res } = await look();
  near(
    less(RICH, res),
    less(price(FARM, 5), half(price(FARM, 5))),
    "Paid back once"
  );
  // A work that ended while they thought about it stays.
  const last = idOf(await build(FARM), FARM);
  assert.notEqual(last, id);
  await later(ended(500, FARM));
  await cancel(last, "ya no está");
  assert.equal((await look()).levels[FARM], 5);
});

test("Nothing else can be called off with it", async (t) => {
  const { ask, cancel } = await village(t, { levels: LEVELS.with(7, 4) });
  const { jobs } = await ask({ count: 2, op: "entrenar", what: 2 });
  assert.equal(jobs[0].kind, "tropa");
  await cancel(jobs[0].id, "ya no está");
});

test("What does not fit in the store is lost", async (t) => {
  const { build, cancel, later, put } = await village(t);
  const cap = rule(4, LEVELS[STORE]);
  const town = await build(FARM);
  const back = half(price(FARM, 5));
  const [one, two] = GOODS.filter((r) => back[r]);
  const res = GOODS.map(() => 1000);
  // Almost full of one, and over the limit of the other.
  res[one] = cap - 10;
  res[two] = cap + 5000;
  await later(put({ at: Date.now(), res }));
  const after = await cancel(idOf(town, FARM));
  const want = res.map((v, r) => Math.max(v, Math.min(cap, v + back[r])));
  near(after.res, want, "Over the limit");
});

test("The one that waits takes the crew, and is paid for then", async (t) => {
  const { build, cancel, look, wait } = await village(t);
  await build(FARM);
  await build(SAW);
  let town = await wait(HOUSES);
  const before = town.res;
  town = await cancel(idOf(town, FARM));
  assert.deepEqual(works(town), [SAW, HOUSES]);
  assert.equal(town.espera, undefined);
  assert.equal(town.jobs[1].sola, 1);
  const moved = less(price(HOUSES, 7), half(price(FARM, 5)));
  near(less(before, town.res), moved, "Half back, and the other one paid");
  // It never pays for itself with the order that called off the other.
  near((await look()).res, town.res, "Only once");
});

test("The next level of the same place goes with it", async (t) => {
  const { build, cancel, look, wait } = await village(t);
  await build(FARM);
  let town = await wait(FARM);
  assert.equal(town.espera.what, FARM);
  town = await cancel(idOf(town, FARM));
  assert.deepEqual(works(town), []);
  assert.equal(town.espera, undefined);
  assert.deepEqual(works(await look()), []);
});

test("Of two levels already paid for, the last one goes first", async (t) => {
  const { build, cancel } = await village(t);
  // Only pages from before a work could wait do this.
  await build(FARM);
  let town = await build(FARM);
  const [five, six] = town.jobs;
  await cancel(five.id, "el nivel que le sigue");
  const before = town.res;
  town = await cancel(six.id);
  near(less(town.res, before), half(price(FARM, 6)), "The dearest one");
  const { res } = town;
  town = await cancel(five.id);
  near(less(town.res, res), half(price(FARM, 5)), "And the other");
  assert.equal(town.levels[FARM], 4);
});

test("A shop that never opened leaves its place free", async (t) => {
  const { build, cancel, later } = await village(t);
  const cost = GOODS.map((r) => rule(301, 0, 1, r));
  let town = await build(STALLS[0], { trade: PUB });
  assert.deepEqual(town.shops, [PUB, 0, 0, 0]);
  const before = town.res;
  town = await cancel(idOf(town, STALLS[0]));
  assert.deepEqual(town.shops, [0, 0, 0, 0]);
  near(less(town.res, before), half(cost), "Half of a shop");
  // The trade is free again, and one that is open stays as it was.
  await build(STALLS[1], { trade: PUB });
  await later(ended(500, STALLS[1]));
  town = await cancel(idOf(await build(STALLS[1]), STALLS[1]));
  assert.deepEqual(town.shops, [0, PUB, 0, 0]);
  assert.equal(town.levels[STALLS[1]], 1);
});

test("A place of the outskirts can be chosen again", async (t) => {
  const { build, cancel } = await village(t);
  const places = [20, 21, 22];
  const limit = rule(300, LEVELS[0]);
  assert.equal(limit, 2);
  await build(places[0]);
  let town = await build(places[1]);
  town = await cancel(idOf(town, places[0]));
  assert.equal(town.levels[places[0]], 0);
  // It is not only the crew: the place counts as free too.
  await build(places[2]);
  town = await cancel(idOf(town, places[1]));
  town = await build(places[0]);
  assert.deepEqual(works(town), [places[2], places[0]]);
});

test("What waited for a bigger store says that it has no room", async (t) => {
  const levels = LEVELS.with(STORE, 3).with(HOUSES, 9);
  const small = rule(4, 3);
  const dear = price(HOUSES, 10);
  assert.ok(Math.max(...dear) > small, "It has to ask for more than fits");
  const { build, cancel, later, look, put, wait } = await village(t, {
    levels: levels.with(STORE, 9),
  });
  await build(STORE);
  await build(FARM);
  await wait(HOUSES);
  await later(put({ levels, res: GOODS.map(() => 900) }));
  const town = await cancel(idOf(await look(), STORE));
  assert.deepEqual(works(town), [FARM]);
  assert.ok(town.espera.why.includes("No entra en tu galpón"));
});

test("Asking and regretting over and over only costs", async (t) => {
  const { build, cancel } = await village(t);
  let res = RICH;
  for (let n = 0; n < 6; n++) {
    const town = await cancel(
      idOf(await build(n % 2 ? SAW : FARM), n % 2 ? SAW : FARM)
    );
    assert.ok(
      town.res.every((v, r) => v <= res[r] + 3),
      `It won something: ${res} ${town.res}`
    );
    res = town.res;
  }
  const lost = GOODS.reduce((n, r) => n + RICH[r] - res[r], 0);
  const spent = [FARM, SAW].flatMap((n) => price(n, 5));
  assert.ok(lost > 3 * 0.45 * spent.reduce((a, b) => a + b, 0), `${lost}`);
});

test("A work that began before this can be called off too", async (t) => {
  const { build, cancel, later, look } = await village(t);
  await build(FARM);
  // As it was on the disk: hours ago, and without knowing who began it.
  await later(
    ["ALTER TABLE job DROP COLUMN sola", []],
    [
      "UPDATE job SET each=?1, start=?2, done=?2+?1",
      [40 * HOUR, Date.now() - HOUR],
    ]
  );
  const town = await cancel(idOf(await look(), FARM));
  assert.deepEqual(works(town), []);
  assert.equal(town.levels[FARM], 4);
});

test("The log says when it was called off, and not that it ended", async (t) => {
  const { build, cancel, play } = await village(t);
  const town = await build(FARM);
  const id = idOf(town, FARM);
  await cancel(id);
  const { data } = await play({ op: "estado", registro: true });
  const entry = data.registro.find((e) => e.type === "obra" && e.id === id);
  assert.equal(entry.cut, true);
  assert.equal(entry.level, 5);
  assert.ok(entry.end >= entry.start);
});
