import assert from "node:assert/strict";
import test from "node:test";
import { PLACES } from "../../reglas/lugares.js";
import { MILL, PUB, STALLS } from "../../reglas/negocios.js";
import { past, rules } from "./past.mjs";

const WORLD = "virreinato-2";
const rule = await rules();
const [HOME, FARM, SAW, MINE, STORE, HOUSES] = [0, 1, 2, 3, 5, 6];
const OUTER = [20, 21, 22];
const RICH = new Array(5).fill(20_000);
const HOUR = 3_600_000;
const START = [4, 4, 4, 4, 4, 9, 6, 0, 0, 4];
const LEVELS = PLACES.map((_, n) => START[n] ?? 0);
const price = (work, level) =>
  [0, 1, 2, 3, 4].map((r) => rule(1, work, level, r));

function meadow() {
  for (let y = 60; y < 180; y += 4) {
    for (let x = 40; x < 100; x += 4) {
      if (rule(24, x, y)) {
        return [x, y];
      }
    }
  }
}
/** A town that has been going on for a while. The clocks only run as fast as in
 * the real world, and what has to end is moved back on the disk. */
async function village(t, changes = {}) {
  const [x, y] = meadow();
  const { alive, write } = await past(t, {
    factions: [2],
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
  const ask = async (order, refused) => {
    const { data, status } = await world.play(0, { town: 1, ...order });
    if (refused) {
      assert.equal(status, 409, `It was let: ${JSON.stringify(order)}`);
      assert.ok(data.error.includes(refused), data.error);
      return;
    }
    assert.equal(status, 200, data.error);
    return data.towns[0];
  };
  return {
    ask,
    build: (what, more, refused) =>
      ask({ op: "construir", what, ...more }, refused),
    /** A while goes by with nobody there. */
    later,
    look: () => ask({ op: "estado" }),
    put,
    raw: (...all) => world.ask(...all),
    wait: (what, more, refused) =>
      ask({ espera: true, op: "construir", what, ...more }, refused),
  };
}
/** Everything that goes on in the town began and ended so long before. */
const ended = (ago, what) => [
  "UPDATE job SET start=?1-each, done=?1 WHERE what=?2",
  [Date.now() - ago, what],
];
const works = (town) => town.jobs.map((j) => j.what);
const spent = (before, after) => before.map((v, r) => Math.round(v - after[r]));
const near = (a, b, slack, text) =>
  assert.ok(Math.abs(a - b) <= slack, `${text}: ${a} ${b}`);

test("One work waits for a crew, and nothing is paid until then", async (t) => {
  const { ask, build, later, look, wait } = await village(t);
  await build(FARM, { nivel: 5 });
  // With a crew free nobody waits: it begins, as always.
  let town = await wait(SAW, { nivel: 5 });
  assert.deepEqual(works(town), [FARM, SAW]);
  assert.equal(town.espera, undefined);
  const { res } = town;
  town = await wait(HOUSES);
  assert.deepEqual(town.espera, { trade: 0, what: HOUSES, why: "" });
  assert.equal(town.jobs.length, 2);
  for (const [r, v] of town.res.entries()) {
    assert.ok(v >= res[r] - 1, "It was paid before its time");
  }
  // Neither twice, nor another one, nor the two pages at once.
  await wait(HOUSES, {}, "ya está en espera");
  await wait(STORE, {}, "Ya tenés una obra en espera");
  await build(STORE, {}, "ya tienen dos obras");
  // Whoever takes it away gets nothing back.
  await ask({ op: "quitarobra", what: STORE }, "cambió");
  const before = (await look()).res;
  town = await ask({ op: "quitarobra", what: HOUSES });
  assert.equal(town.espera, undefined);
  for (const [r, v] of town.res.entries()) {
    near(v, before[r], 1, "Taking it away moved the goods");
  }
  await ask({ op: "quitarobra", what: HOUSES }, "No hay ninguna obra");
  // What began is called off with another order: see cancelar.test.mjs.
  await ask({ op: "quitarobra", what: FARM }, "No hay ninguna obra");

  // It begins when the first of them ends, with nobody looking.
  await wait(HOUSES);
  await later(ended(5 * 60_000, FARM));
  town = await look();
  assert.deepEqual(works(town), [SAW, HOUSES]);
  assert.equal(town.levels[FARM], 5);
  assert.equal(town.espera, undefined);
  const [, job] = town.jobs;
  assert.equal(job.sola, 1);
  near(Date.now() - job.start, 5 * 60_000, 20_000, "When it began");
  const paid = spent(before, town.res);
  for (const [r, v] of price(HOUSES, 7).entries()) {
    near(paid[r], v, 400, "What was paid");
  }
});

test("It begins at its hour, as if somebody had been there", async (t) => {
  const { build, later, look, wait } = await village(t);
  await build(FARM);
  await build(SAW);
  await wait(FARM);
  // Hours later, also the one that waited has ended.
  await later(ended(30 * HOUR, FARM), [
    "UPDATE town SET at=? WHERE id=1",
    [Date.now() - 31 * HOUR],
  ]);
  const town = await look();
  assert.equal(town.levels[FARM], 6);
  assert.deepEqual(works(town), [SAW]);
});

test("Two levels of the same thing go one after the other", async (t) => {
  const { build, later, look, wait } = await village(t);
  await build(FARM);
  // The other crew stays free for something else.
  let town = await wait(FARM, { nivel: 6 });
  assert.deepEqual(works(town), [FARM]);
  assert.equal(town.espera.what, FARM);
  town = await build(SAW);
  assert.deepEqual(works(town), [FARM, SAW]);
  // One that ends elsewhere does not begin it.
  await later(ended(1000, SAW));
  assert.deepEqual(works(await look()), [FARM]);
  await later(ended(1000, FARM));
  town = await look();
  assert.deepEqual(works(town), [FARM]);
  assert.equal(town.levels[FARM], 5);
  assert.equal(town.jobs[0].sola, 1);
});

test("The last levels take their time, and not those asked for before", async (t) => {
  const levels = LEVELS.with(HOME, 10).with(FARM, 7).with(SAW, 6);
  const { build, later, look, wait } = await village(t, { levels });
  const takes = (job) => Math.round((job.done - job.start) / 1000);
  const { jobs } = await build(FARM);
  assert.equal(takes(jobs[0]), rule(2, FARM, 8, 10));
  near(rule(2, FARM, 8, 10), 4 * rule(2, FARM, 8, 10, 1), 4, "Four times");
  // The seventh is as quick as ever.
  const [, seventh] = (await build(SAW)).jobs;
  assert.equal(takes(seventh), rule(2, SAW, 7, 10));
  assert.equal(rule(2, SAW, 7, 10), rule(2, SAW, 7, 10, 1));
  await wait(SAW);
  // One that began, and one that was left waiting, before all this: the disk of
  // those days did not say how long the last levels took.
  const quick = rule(2, FARM, 8, 10, 1) * 1000;
  await later(
    ["UPDATE job SET each=?1, done=start+?1 WHERE what=?2", [quick, FARM]],
    ["ALTER TABLE espera DROP COLUMN before", []]
  );
  const old = (await look()).jobs.find((j) => j.what === FARM);
  assert.equal(old.done - old.start, quick);
  await later(ended(1000, SAW));
  const begun = (await look()).jobs.find((j) => j.what === SAW);
  assert.equal(begun.sola, 1);
  assert.equal(takes(begun), rule(2, SAW, 8, 10, 1));
  // The next one is left waiting with the new time.
  await wait(FARM);
  await later(ended(1000, FARM));
  const last = (await look()).jobs.find((j) => j.what === FARM);
  assert.equal(takes(last), rule(2, FARM, 9, 10));
});

test("Without enough it waits, and begins when the goods come", async (t) => {
  const { ask, build, later, look, put, wait } = await village(t);
  await build(FARM);
  await build(SAW);
  await wait(HOUSES);
  // Somebody took everything meanwhile.
  await later(ended(1000, FARM), put({ res: [0, 9000, 9000, 9000, 9000] }));
  let town = await look();
  assert.deepEqual(works(town), [SAW]);
  assert.deepEqual(town.espera, { trade: 0, what: HOUSES, why: "" });
  assert.ok(town.res[1] > 8000, "Part of it was taken");
  // What there is goes on being of its owner, and the free crew too.
  town = await build(FARM);
  assert.deepEqual(works(town), [SAW, FARM]);
  await later(ended(1000, FARM));
  assert.deepEqual(works(await look()), [SAW]);
  // It arrives from somewhere and nobody has to ask.
  await later(put({ res: RICH }));
  await ask({ good: 0, count: 0, op: "conchabar" });
  town = await look();
  assert.deepEqual(works(town), [SAW, HOUSES]);
  assert.equal(town.espera, undefined);
  // Only once.
  const { res } = town;
  town = await look();
  near(town.res[1], res[1], 5, "It was paid twice");
});

test("Whoever did not see it begin is told why their order did not go", async (t) => {
  const { build, later, put, wait } = await village(t);
  await build(FARM);
  await build(SAW);
  await wait(HOUSES);
  await later(ended(1000, FARM));
  // On their page there is still a crew about to be free.
  await build(STORE, {}, "Recién empezó sola la obra que esperaba: Casas. Tus");
  // Later it is no news.
  await later([
    "UPDATE job SET start=start-?1 WHERE what=?2",
    [120_000, HOUSES],
  ]);
  await build(STORE, {}, "Tus albañiles ya tienen dos obras.");

  // Nor are there the goods that they were counting on.
  await later(ended(1000, SAW), ended(1000, HOUSES), put({ res: RICH }));
  await build(FARM);
  await build(SAW);
  await wait(HOUSES);
  const [food, wood] = price(HOUSES, 8);
  await later(
    ended(1000, FARM),
    ended(1000, SAW),
    put({ at: Date.now(), res: [food + 50, wood + 50, 60, 60, 60] })
  );
  await build(STORE, {}, "Casas. Ahora no te alcanzan los recursos.");
});

test("With what the works give it begins on its own", async (t) => {
  const { build, later, look, put, wait } = await village(t);
  await build(FARM);
  await build(SAW);
  await wait(HOUSES);
  const [, wood] = price(HOUSES, 7);
  await later(
    ended(0.4 * HOUR, FARM),
    put({
      at: Date.now() - 0.4 * HOUR,
      calm: Date.now() + HOUR,
      res: [9000, wood - 60, 900, 900, 900],
    })
  );
  const { jobs, rates } = await look();
  const job = jobs.find((j) => j.what === HOUSES);
  assert.ok(job, `It never began, with ${rates}`);
  // Sixty of wood, at what comes in each hour.
  const after = (job.start - (Date.now() - 0.4 * HOUR)) / HOUR;
  near(after, 60 / rates[1], 0.05, "Hours until it began");
});

test("What cannot begin any more says why, and does not get in the way", async (t) => {
  const { ask, build, later, look, put, wait } = await village(t);
  await build(FARM);
  await build(SAW);
  await wait(MINE);
  const spentVein = Object.fromEntries([[MINE, [9999, 3]]]);
  await later(ended(1000, FARM), [
    "UPDATE town SET dug=? WHERE id=1",
    [JSON.stringify(spentVein)],
  ]);
  let town = await look();
  assert.deepEqual(works(town), [SAW]);
  assert.equal(town.espera.what, MINE);
  assert.ok(town.espera.why.includes("veta"), town.espera.why);
  // Another one takes its place.
  await build(STORE);
  town = await wait(HOUSES);
  assert.deepEqual(town.espera, { trade: 0, what: HOUSES, why: "" });
  town = await ask({ op: "quitarobra", what: HOUSES });
  assert.equal(town.espera, undefined);
  // Nor what does not fit in the store, or asks for a bigger comandancia.
  await wait(HOME + 19, {}, "comandancia");
  await later(put({ res: [900, 900, 900, 900, 900] }), [
    "UPDATE town SET levels=? WHERE id=1",
    [JSON.stringify(LEVELS.with(STORE, 0).with(HOUSES, 9))],
  ]);
  await wait(HOUSES, {}, "No entra en tu galpón");
});

test("A place that waits is taken", async (t) => {
  const limit = rule(300, 4);
  const levels = LEVELS.with(OUTER[0], limit > 1 ? 1 : 0);
  const { ask, build, later, look, wait } = await village(t, { levels });
  await build(FARM);
  await build(SAW);
  if (limit > 0) {
    await wait(OUTER[1]);
    await later(ended(1000, FARM), [
      "UPDATE town SET res='[0,0,0,0,0]' WHERE id=1",
      [],
    ]);
    if (limit <= 2) {
      await build(OUTER[2], {}, "afueras");
    }
    await ask({ op: "quitarobra", what: OUTER[1] });
  }
  // The same for the shops, with their trade.
  await later(
    ["UPDATE town SET res=? WHERE id=1", [JSON.stringify(RICH)]],
    ["DELETE FROM job", []]
  );
  await build(FARM);
  await build(SAW);
  await wait(STALLS[0], {}, "Elegí qué negocio");
  let town = await wait(STALLS[0], { trade: PUB });
  assert.deepEqual(town.espera, { trade: PUB, what: STALLS[0], why: "" });
  assert.deepEqual(town.shops, [0, 0, 0, 0]);
  await later(
    ["UPDATE town SET res='[0,0,0,0,0]' WHERE id=1", []],
    ended(1000, FARM)
  );
  await build(STALLS[1], { trade: PUB }, "ya está en el pueblo");
  await build(STALLS[1], { trade: MILL }, "recursos");
  await later(["UPDATE town SET res=? WHERE id=1", [JSON.stringify(RICH)]]);
  await ask({ good: 0, count: 0, op: "conchabar" });
  town = await look();
  assert.deepEqual(works(town), [SAW, STALLS[0]]);
  assert.deepEqual(town.shops, [PUB, 0, 0, 0]);
  // Leaving a shop takes what waited there with it.
  await later(ended(1000, STALLS[0]));
  await build(HOUSES);
  await wait(STALLS[0]);
  town = await ask({ op: "negocio", que: "dejar", what: STALLS[0] });
  assert.equal(town.espera, undefined);
  assert.equal(town.levels[STALLS[0]], 0);
});

test("Pages from before go on as they were", async (t) => {
  const { build, later, look } = await village(t);
  // They pay for both levels at once and use the two crews.
  await build(FARM);
  let town = await build(FARM);
  assert.deepEqual(works(town), [FARM, FARM]);
  assert.equal(town.jobs[1].start, town.jobs[0].done);
  assert.equal(town.espera, undefined);
  await build(SAW, {}, "ya tienen dos obras");
  // A page that saw another level does not pay for this one.
  await later(ended(1000, FARM));
  town = await look();
  assert.equal(town.levels[FARM], 6);
  await build(FARM, { nivel: 5 }, "cambió");
  await build(FARM, { nivel: 7 });
});

test("Whoever leaves takes it along", async (t) => {
  const { build, look, raw, wait } = await village(t);
  await build(FARM);
  await build(SAW);
  await wait(HOUSES);
  assert.equal((await look()).espera.what, HOUSES);
  const kept = async () => (await raw("respaldo")).data.tables.espera;
  assert.equal((await kept()).length, 1);
  assert.equal((await raw("olvidar", { id: "persona-0" })).status, 200);
  assert.deepEqual(await kept(), []);
});
