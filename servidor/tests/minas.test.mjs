import assert from "node:assert/strict";
import test from "node:test";
import { past, rules } from "./past.mjs";

const NEW = "virreinato-2";
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const rule = await rules();
const [GOLD, STONE] = [2, 3];
/** Places of the first town: a mine and a quarry that every one has, and the
 * two lots to the west where there is another of each. */
const [MINE, QUARRY, SECOND] = [3, 4, 12];
const near = (a, b, by = 1) => assert.ok(Math.abs(a - b) <= by, `${a} ${b}`);

/** A place to live, in the plains or in the middle of the sierra. */
function clearing(wanted) {
  for (let y = 20; y < rule(23, 1) - 20; y++) {
    for (let x = 20; x < rule(23, 0) - 20; x++) {
      if (rule(24, x, y) && wanted(rule(397, x, y, -1))) {
        return [x, y];
      }
    }
  }
  return assert.fail("No such place");
}
const pampa = clearing((days) => days === 70);
const sierra = clearing((days) => days >= 139);

const LEVELS = [5, 4, 4, 5, 4, 6, 6, 1, 0, 5];
const row = (id, owner, [x, y], more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: LEVELS,
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: [3000, 3000, 3000, 3000, 1000],
    rest: 0,
    troops: [5, 0, 0, 0],
    x,
    y,
    ...more,
  },
];
async function open(t, rows) {
  const { alive, write } = await past(t, {
    factions: [2, 3],
    rows,
    warned: true,
    world: NEW,
  });
  let world = await alive({});
  const ask = async (order = { op: "estado" }, refused = undefined, n = 0) => {
    const { data, status } = await world.play(n, { minas: true, ...order });
    assert.equal(status, refused ? 409 : 200, JSON.stringify([order, data]));
    if (refused) {
      assert.ok(data.error.includes(refused), data.error);
    }
    return data;
  };
  const edit = async (...queries) => {
    await world.close();
    await write(queries.map((q) => [q, []]));
    world = await alive({});
  };
  const first = await ask();
  return { ask, edit, first };
}
const told = ({ reports }, stage) =>
  reports.filter((r) => r.kind === "mina" && r.stage === stage);
test("New mines start full. Pausing frees the crew, restores yield and keeps the level", async (t) => {
  const { ask, edit, first } = await open(t, [
    row(1, 0, pampa),
    row(2, 1, sierra),
  ]);
  const town = first.towns[0];
  for (const n of [MINE, QUARRY]) {
    near(town.minas[n][0], 0, 1e-5);
  }
  assert.equal(told(first, 0).length, 1);
  const pause = (what, paused = true) => ({
    op: "pausarmina",
    town: 1,
    what,
    paused,
  });
  await ask(pause(1), "mina");
  await ask(pause(SECOND), "mina");
  await ask(pause(MINE), "tuyo", 1);
  await edit(`UPDATE town SET dug='{"3":[1,2],"4":[1,2]}' WHERE id=1`);
  const floor = (await ask()).towns[0];
  near(floor.gives[GOLD], rule(3, GOLD, 5, 2, 1) * 0.32, 0.001);
  near(floor.gives[STONE], rule(3, STONE, 4, 2, 1) * 0.29, 0.001);
  const idle = (await ask(pause(MINE))).towns[0];
  assert.equal(idle.gives[GOLD], 0);
  assert.equal(idle.levels[MINE], 5);
  await ask({ count: 1, good: GOLD, op: "conchabar", town: 1 }, "Primero");
  await edit(`UPDATE town SET at=${Date.now() - 15 * DAY} WHERE id=1`);
  const resumed = (await ask(pause(MINE, false))).towns[0];
  near(resumed.minas[MINE][0], 0.5, 1e-5);
  near(resumed.gives[GOLD], rule(3, GOLD, 5, 2, 1) * 0.66, 0.01);
  await ask(pause(MINE));
  await edit(`UPDATE town SET at=${Date.now() - 40 * DAY} WHERE id=1`);
  const full = (await ask()).towns[0];
  assert.equal(full.minas[MINE][0], 0);
  assert.equal(full.gives[GOLD], 0);
  assert.equal(full.minas[QUARRY][0], 1);
});

test("An absence crosses both thresholds, and only rest rearms them", async (t) => {
  const { ask, edit } = await open(t, [row(1, 0, pampa)]);
  const back = (days) =>
    `UPDATE town SET at=${Date.now() - days * DAY} WHERE id=1`;
  await edit(back(150));
  const state = await ask();
  for (const stage of [1, 2]) {
    assert.deepEqual(told(state, stage)[0].places, [MINE, QUARRY]);
  }
  assert.deepEqual(told(state, 2)[0].yields, [32, 29]);
  assert.equal(told(await ask(), 1).length, 1);
  const toggle = (paused) =>
    ask({ op: "pausarmina", town: 1, what: MINE, paused });
  await toggle(true);
  await edit(back(1));
  await toggle(false);
  await edit(back(5));
  const again = await ask();
  assert.equal(told(again, 1).length, 1);
  assert.equal(told(again, 2).length, 2);
  await toggle(true);
  await edit(back(20));
  await toggle(false);
  await edit(back(100));
  assert.equal(told(await ask(), 1).length, 2);
});

test("0019 on a disk copy settles old production once and unblocks old works", async (t) => {
  const { alive, write, copy } = await past(t, {
    world: NEW,
    factions: [2, 3],
    rows: [row(1, 0, pampa), row(2, 1, sierra)],
  });
  let world = await alive();
  await world.play(0, { op: "estado" });
  await world.close();
  const levels = LEVELS.with(MINE, 1);
  const old = {
    3: [rule(397, ...pampa, MINE) / 2, 0],
    4: [rule(397, ...pampa, QUARRY), 3],
  };
  await write([
    ["DROP TABLE world_migration", []],
    ["DELETE FROM report", []],
    [
      "UPDATE town SET levels=?,dug=?,at=?,res=? WHERE id=1",
      [
        JSON.stringify(levels),
        JSON.stringify(old),
        Date.now(),
        JSON.stringify([3000, 3000, 3000, 3000, 1000]),
      ],
    ],
    ["UPDATE town SET dug='{}',at=? WHERE id=2", [Date.now() - HOUR]],
    [
      "INSERT INTO espera (town,what,trade,at,told,why) VALUES (1,4,0,0,0,'La veta se agotó. Ya no hay nada para sacar.')",
      [],
    ],
  ]);
  await copy();
  const look = async (n) =>
    (await world.play(n, { op: "estado", minas: true })).data;
  world = await alive();
  const first = await look(0);
  const [town] = first.towns;
  near(town.minas[MINE][0], 0.5, 1e-5);
  near(town.gives[GOLD], 42, 0.01);
  assert.equal(town.minas[QUARRY][0], 1);
  assert.equal(town.levels[QUARRY], 4);
  assert.ok(town.jobs.some((j) => j.what === QUARRY));
  for (const r of [0, 1, 2, 3, 4]) {
    near(town.res[r], (r === 4 ? 1000 : 3000) - rule(1, 4, 5, r), 2);
  }
  const other = await look(1);
  // The previous hour produced at the old, full rate. Stone has no wages.
  const [town2] = other.towns;
  near(
    town2.res[STONE],
    3000 + rule(3, STONE, 4, 3, 1) * rule(501, town2.loyalty.value),
    2
  );
  near(
    other.towns[0].minas[MINE][0],
    rule(398, 5) / (24 * rule(397, ...sierra, MINE)),
    1e-5
  );
  for (const state of [first, other]) {
    assert.equal(told(state, 0).length, 1);
  }
  await world.close();
  world = await alive();
  const next = await look(0);
  assert.equal(told(next, 0).length, 1);
  near(next.towns[0].minas[MINE][0], 0.5, 1e-5);
  assert.deepEqual(next.towns[0].levels, town.levels);
  assert.equal(next.towns[0].jobs.length, 1);
});
