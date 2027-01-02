import assert from "node:assert/strict";
import test from "node:test";
import { past, rules } from "./past.mjs";

const HOUR = 3_600_000;
const AWAY = 4;
const [MINE, STORE] = [3, 5];
const rule = await rules();
const near = (a, b, slack, why) =>
  assert.ok(Math.abs(a - b) <= slack, `${why}: ${a} ${b}`);
const cells = [];
for (let y = 60; y < 180; y += 4) {
  for (let x = 40; x < 100; x += 4) {
    if (rule(24, x, y)) {
      cells.push([x, y]);
    }
  }
}
/** One that has just begun, and one with all its works. */
const TOWNS = [
  [1, 1, 0, 0, 0, 0, 0, 0, 0, 0],
  [3, 3, 3, 3, 3, 4, 3, 2, 0, 3],
];

/** Closes the game with so much in the stores, and opens it hours later. */
async function open(t) {
  const world = await past(t, {
    factions: [1],
    rows: TOWNS.map((levels, n) => [
      "town",
      {
        at: Date.now(),
        city: 0,
        id: n + 1,
        levels,
        name: `Pueblo ${n + 1}`,
        owner: "persona-0",
        res: [300, 300, 300, 300, 300],
        rest: 0,
        troops: [0, 0, 0, 0],
        x: cells[n * 3][0],
        y: cells[n * 3][1],
      },
    ]),
    world: "virreinato-2",
  });
  let now = await world.alive({});
  const look = async () => (await now.play(0, { op: "estado" })).data.towns;
  await look();
  const leave = async (hours, res, ...more) => {
    await now.close();
    await world.write(
      [
        `UPDATE town SET at=${Date.now() - hours * HOUR}, res='${JSON.stringify(res)}'`,
        ...more,
      ].map((q) => [q, []])
    );
    now = await world.alive({});
    return look();
  };
  return { leave, look };
}
const all = (n) => [n, n, n, n, n];

test("Four hours with the game closed bring four hours of goods", async (t) => {
  const { leave } = await open(t);
  const before = await leave(0, all(300));
  const after = await leave(AWAY, all(300));
  for (const [n, town] of after.entries()) {
    for (const [r, v] of town.res.entries()) {
      const rate = before[n].rates[r];
      assert.ok(rate > 0, `Pueblo ${n + 1}, ${r}`);
      near(v, 300 + AWAY * rate, 3, `Pueblo ${n + 1}, ${r}`);
    }
  }
});

test("A store that was full stays as it was, and one that fills up stops there", async (t) => {
  const { leave } = await open(t);
  const caps = TOWNS.map((levels) => rule(4, levels[STORE]));
  const [first] = await leave(AWAY, all(caps[0]));
  assert.deepEqual(first.res, all(caps[0]));
  assert.ok(first.rates.every((v) => v > 0));
  const [short] = await leave(AWAY, all(caps[0] - 20));
  assert.deepEqual(short.res, all(caps[0]));
  const [, second] = await leave(AWAY, all(caps[1]));
  assert.deepEqual(second.res, all(caps[1]));
});

test("A work that ends meanwhile counts from that moment", async (t) => {
  const { leave } = await open(t);
  const before = await leave(0, all(300));
  const now = Date.now();
  const after = await leave(
    AWAY,
    all(300),
    `INSERT INTO job (town,kind,what,qty,start,each,done) VALUES (2,'obra',${MINE},1,${now - 5 * HOUR},${3 * HOUR},${now - 2 * HOUR})`
  );
  assert.equal(after[1].levels[MINE], before[1].levels[MINE] + 1);
  const r = after[1].rates.findIndex((v, n) => v > before[1].rates[n] + 1);
  near(
    after[1].res[r],
    300 + 2 * before[1].rates[r] + 2 * after[1].rates[r],
    5,
    "Two hours of each"
  );
});
