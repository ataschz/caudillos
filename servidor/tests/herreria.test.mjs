import assert from "node:assert/strict";
import test from "node:test";
import { LOTS, PLACES } from "../../reglas/lugares.js";
import { past, rules } from "./past.mjs";

// The smithy on the compiled worker: lances for the neighbours, who come out
// when somebody attacks their town, and what becomes of them.

const WORLD = "virreinato-2";
const FORGE = 17;
const LITORAL = 3;
const rule = await rules();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sum = (list) => list.reduce((a, b) => a + b, 0);
// Men of working age, like the server counts them.
const LEVELS = [8, 3, 3, 3, 3, 9, 6, 3, 0, 0, 2, 3, 1, 0, 2, 1, 1];

/** The free cell closest to some coordinates. */
function place(lon, lat) {
  const [cx, cy] = [(lon + 74.6) / 0.125, (-14.2 - lat) / 0.11];
  let best = [1e9];
  for (let y = 0; y < 248; y++) {
    for (let x = 0; x < 228; x++) {
      const far = Math.hypot(x - cx, y - cy);
      if (far < best[0] && rule(24, x, y)) {
        best = [far, x, y];
      }
    }
  }
  return best.slice(1);
}
const [X, Y] = place(-66, -33.6);
const town = (levels, troops) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id: 1,
    levels,
    name: "Pueblo",
    owner: "persona-0",
    res: [9000, 9000, 9000, 9000],
    rest: 0,
    troops,
    x: X,
    y: Y,
  },
];
/** Riders of a nation who are about to arrive. */
const raid = (troops) => [
  "INSERT INTO march (id,owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,foeplay,depart,arrive) VALUES (7,'~p1.0','ataque',0,?,?,?,?,?,0,'[0,0,0,0,0]','',0,0,?,?)",
  [X, Y, X, Y + 6, JSON.stringify(troops), Date.now() - 9000, Date.now()],
];
const change = (what, ...values) => [
  `UPDATE town SET ${what} WHERE id=1`,
  values,
];
/** An old world brought up to date, and then changed while it sleeps. */
async function begin(t, queries, { levels, troops } = {}) {
  const { alive, write } = await past(t, {
    factions: [LITORAL],
    rows: [town(levels ?? LEVELS.slice(0, 10), troops ?? [10, 0, 0, 0])],
    world: WORLD,
  });
  let world = await alive();
  await world.play(0, { op: "estado" });
  await world.close();
  await write([["UPDATE player SET home=0,shield=0", []], ...queries]);
  world = await alive();
  return { ...world, alive, write };
}
const rack = (many, home = 0) => [
  "INSERT OR REPLACE INTO lanza (town,many,home) VALUES (1,?,?)",
  [many, home],
];
/** Everybody by age, with sixty men, and nobody owed. People come and are born
 * when the clock strikes the hour, which may happen during a test, so this town
 * is already up to date until tomorrow. */
const FOLK = [10, 10, 5, 5, 5, 5, 50, 60, 3, 2];
const peopled = () =>
  change(
    "folk=?,people=?,at=?",
    JSON.stringify([...FOLK, ...FOLK.map(() => 0)]),
    sum(FOLK),
    Date.now() + 86_400_000
  );
const forge = (level) =>
  change(`levels=json_set(levels,'$[${FORGE}]',?)`, level);
async function until(play, what, seconds = 25) {
  for (const end = Date.now() + seconds * 1000; Date.now() < end; ) {
    const { data } = await play(0, { op: "estado" });
    if (what(data)) {
      return data;
    }
    await sleep(60);
  }
  return assert.fail(`Waited too long for ${what}`);
}
const fought = (state) => state.reports.find((r) => r.kind === "batalla");

test("The smithy", { concurrency: true }, async (t) => {
  await Promise.all([
    t.test("Lances are ordered, up to what it keeps", orders),
    t.test("Lances alone take nobody from the town", peaceful),
    t.test("Neighbours come out, and half of the fallen die", defended),
    t.test("Nobody comes out if they are told not to", indoors),
    t.test("Old towns get their place and keep their land", older),
  ]);
});

async function orders(t) {
  let { alive, close, play, write } = await begin(t, []);
  // The work is done while nobody looks, however long the computer takes.
  const finish = async () => {
    await close();
    await write([
      ["UPDATE job SET start=start-90000000,done=done-90000000", []],
    ]);
    ({ close, play } = await alive());
    return (await play(0, { op: "estado" })).data;
  };
  let answer = await play(0, { count: 1, op: "lanzas", town: 1 });
  assert.equal(answer.status, 409);
  assert.ok(answer.data.error.includes("herrería"));
  assert.equal(answer.data.towns?.[0].forge, undefined);
  // It is built like any other place.
  answer = await play(0, { op: "construir", town: 1, what: FORGE });
  assert.equal(answer.status, 200, answer.data.error);
  let state = await finish();
  assert.equal(state.towns[0].levels[FORGE], 1);
  assert.deepEqual(state.towns[0].forge, { lances: 0, out: true });
  for (const count of [0, -1, 1.5, "2", rule(250, 1) + 1]) {
    const bad = await play(0, { count, op: "lanzas", town: 1 });
    assert.ok(bad.status >= 400, `${count} went through`);
  }
  // What it costs, but for what the works bring between one answer and the other.
  const asked = Date.now();
  const [before] = (await play(0, { op: "estado" })).data.towns;
  answer = await play(0, { count: 3, op: "lanzas", town: 1 });
  assert.equal(answer.status, 200, answer.data.error);
  const hours = (Date.now() - asked) / 3_600_000;
  const [{ jobs, res }] = answer.data.towns;
  assert.ok(jobs.some((j) => j.kind === "lanza" && j.qty === 3));
  for (const good of [1, 2]) {
    const back = 3 * rule(251, good) - (before.res[good] - res[good]);
    const most = before.rates[good] * hours;
    assert.ok(back > -1 && back < most + 1, `${good}: ${back} of ${most}`);
  }
  // Those on their way take room too.
  answer = await play(0, { count: 3, op: "lanzas", town: 1 });
  assert.equal(answer.status, 409);
  state = await finish();
  assert.equal(state.towns[0].forge.lances, 3);
  assert.ok(!state.towns[0].jobs.some((j) => j.kind === "lanza"));
  answer = await play(0, { op: "milicia", sale: false, town: 1 });
  assert.deepEqual(answer.data.towns[0].forge, { lances: 3, out: false });
  await close();
  ({ play } = await alive());
  ({ data: state } = await play(0, { op: "estado" }));
  assert.deepEqual(state.towns[0].forge, { lances: 3, out: false });
}

async function peaceful(t) {
  let { alive, close, play, write } = await begin(t, [
    forge(4),
    rack(5),
    peopled(),
  ]);
  // Everybody by age, and those who live off the town without working in it.
  const people = ({ folk, mouths, people: all }) => ({
    all,
    folk: folk.slice(0, 10),
    mouths,
  });
  const before = people((await play(0, { op: "estado" })).data.towns[0]);
  assert.deepEqual(before.folk, FOLK);
  for (const order of [
    { count: 10, op: "lanzas" },
    { op: "milicia", sale: false },
    { op: "milicia", sale: true },
  ]) {
    const { data, status } = await play(0, { ...order, town: 1 });
    assert.equal(status, 200, data.error);
    assert.deepEqual(people(data.towns[0]), before, order.op);
  }
  await close();
  await write([["UPDATE job SET start=start-90000000,done=done-90000000", []]]);
  ({ close, play } = await alive());
  const [town] = (await play(0, { op: "estado" })).data.towns;
  assert.deepEqual(town.forge, { lances: 15, out: true });
  assert.deepEqual(people(town), before);
  assert.deepEqual(town.beds, []);
}

async function defended(t) {
  const { play } = await begin(t, [
    forge(4),
    rack(20),
    peopled(),
    raid([6, 0, 14, 0]),
  ]);
  const state = await until(play, fought);
  const { militia, side } = fought(state);
  assert.equal(side, 1);
  assert.equal(militia.out, 20);
  const fell = militia.dead + militia.hurt;
  assert.equal(militia.dead, Math.ceil(fell / 2));
  assert.equal(state.towns[0].forge.lances, 20 - fell);
  assert.ok(sum(state.towns[0].troops) <= 10);
  // The report and the town tell the same: who is in bed, and until when.
  assert.ok(militia.hurt > 0 && militia.until > Date.now());
  const [{ beds, folk }] = state.towns;
  assert.deepEqual(
    beds.filter((b) => b.folk),
    [{ folk: militia.hurt, n: militia.hurt, until: militia.until }]
  );
  // Of the sixty men there were, only those who fell are missing.
  assert.equal(FOLK[7] - folk[7], fell);
}

async function indoors(t) {
  const { play } = await begin(t, [forge(4), rack(20, 1), raid([6, 0, 14, 0])]);
  const state = await until(play, fought);
  assert.equal(fought(state).militia, undefined);
  assert.deepEqual(state.towns[0].forge, { lances: 20, out: false });
}

async function older(t) {
  // Seventeen places and a land of its own, like every town before the smithy.
  const land = "[4,0,1,2,3,0]";
  const { alive, close, play, write } = await begin(t, [
    change("levels=?,land=?", JSON.stringify(LEVELS), land),
  ]);
  const grown = PLACES.map((_, n) => LEVELS[n] ?? 0);
  const { data } = await play(0, { op: "estado" });
  assert.deepEqual(data.towns[0].levels, grown);
  assert.deepEqual(data.towns[0].land.slice(0, 6), JSON.parse(land));
  assert.equal(data.towns[0].land.length, LOTS);
  await close();
  await write([]);
  const again = await (await alive()).play(0, { op: "estado" });
  assert.deepEqual(again.data.towns[0].levels, grown);
  assert.deepEqual(again.data.towns[0].land, data.towns[0].land);
}
