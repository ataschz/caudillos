import assert from "node:assert/strict";
import test from "node:test";
import { past, rules } from "./past.mjs";

// Those who fall and do not die, on the compiled worker: who is saved, where
// they lie, what they eat and what they go back to.

// Not the Litoral: its scattered soldiers gather again, hospital or not.
const PORTENOS = 0;
const LEVELS = [8, 3, 3, 3, 3, 9, 6, 3, 0, 0];
const HOUR = 3_600_000;
const rule = await rules();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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
const town = [
  "town",
  {
    at: Date.now(),
    city: 0,
    id: 1,
    levels: LEVELS,
    name: "Pueblo",
    owner: "persona-0",
    res: [9000, 9000, 9000, 9000],
    rest: 0,
    troops: [10, 0, 0, 0],
    x: X,
    y: Y,
  },
];
const change = (what, ...values) => [
  `UPDATE town SET ${what} WHERE id=1`,
  values,
];
const hospital = (level) => change("levels=json_set(levels,'$[18]',?)", level);
const abed = (troops, folk, done) => [
  "INSERT INTO herido (town,troops,folk,done) VALUES (1,?,?,?)",
  [JSON.stringify(troops), folk, done],
];
/** Riders of a nation who are about to arrive. */
const raid = () => [
  "INSERT INTO march (id,owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,foeplay,depart,arrive) VALUES (7,'~p1.0','ataque',0,?,?,?,?,'[6,0,14,0]',0,'[0,0,0,0,0]','',0,0,?,?)",
  [X, Y, X, Y + 6, Date.now() - 9000, Date.now()],
];
async function begin(t, queries, bindings) {
  const { alive, write } = await past(t, {
    factions: [PORTENOS],
    rows: [town],
    world: "virreinato-2",
  });
  let world = await alive();
  await world.play(0, { op: "estado" });
  await world.close();
  await write([["UPDATE player SET home=0,shield=0", []], ...queries]);
  world = await alive(bindings);
  return { ...world, alive, write };
}
const sum = (list) => list.reduce((a, b) => a + b, 0);
const lying = (state) => sum(state.towns[0].beds.map((b) => b.n));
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

test("The wounded", { concurrency: true }, async (t) => {
  await Promise.all([
    t.test("A hospital is built like any other place", built),
    t.test("Part of the fallen lie in their town and get up", risen),
    t.test("Neighbours go back to their work", neighbours),
    t.test("They eat, and nobody pays or sends them", fed),
    t.test("From far away they come home, fewer if they lost", far),
    t.test("They are lost with their town and their caudillo", lost),
  ]);
});

async function built(t) {
  const { play } = await begin(t, [], { DOMINIOS_PRISA: "600" });
  const answer = await play(0, { op: "construir", town: 1, what: 18 });
  assert.equal(answer.status, 200, answer.data.error);
  const state = await until(play, (s) => s.towns[0].levels[18] === 1);
  assert.deepEqual(state.towns[0].beds, []);
}

async function risen(t) {
  const { alive, close, play, write } = await begin(t, [
    hospital(5),
    change("troops='[40,0,0,0]'"),
    raid(),
  ]);
  const state = await until(play, fought);
  const { at, foe, foeLeft, hurt, side } = fought(state);
  assert.equal(side, 1);
  const fell = sum(foe) - sum(foeLeft);
  assert.ok(fell > 3, `Only ${fell} fell`);
  assert.equal(hurt.n, rule(269, fell, 5, 0, 0));
  assert.ok(hurt.n > 0 && hurt.n <= fell / 2);
  const [{ beds, people, troops }] = state.towns;
  assert.deepEqual(beds, [{ n: hurt.n, until: hurt.until }]);
  assert.ok(Math.abs(hurt.until - at - rule(267, 5) * 1000) < 5000);
  assert.equal(sum(troops), 40 - fell);
  await close();
  await write([["UPDATE herido SET done=?", [Date.now()]]]);
  const world = await alive();
  const after = await until(world.play, (s) => lying(s) === 0);
  assert.equal(sum(after.towns[0].troops), 40 - fell + hurt.n);
  assert.ok(Math.abs(after.towns[0].people - people) < 2);
}

async function neighbours(t) {
  const ready = [
    change(
      "levels=json_set(levels,'$[17]',4),folk=json_set(folk,'$[7]',60),people=people+60"
    ),
    ["INSERT OR REPLACE INTO lanza (town,many,home) VALUES (1,20,0)", []],
  ];
  // The same town, with raiders and without them.
  const [peace, { alive, close, play, write }] = await Promise.all([
    begin(t, ready),
    begin(t, [...ready, raid()]),
  ]);
  const before = (await peace.play(0, { op: "estado" })).data.towns[0].people;
  const state = await until(play, fought);
  const { hurt = { n: 0 }, militia } = fought(state);
  assert.ok(militia.hurt > 0 && militia.hurt <= militia.dead);
  const { people } = state.towns[0];
  assert.ok(Math.abs(before - militia.dead - militia.hurt - people) < 2);
  assert.equal(lying(state), hurt.n + militia.hurt);
  await close();
  await write([["UPDATE herido SET done=?", [Date.now()]]]);
  const world = await alive();
  const after = await until(world.play, (s) => lying(s) === 0);
  assert.ok(Math.abs(after.towns[0].people - people - militia.hurt) < 2);
}

async function fed(t) {
  const { alive, close, play, write } = await begin(t, []);
  const [well] = (await play(0, { op: "estado" })).data.towns;
  await close();
  await write([abed([6, 0, 0], 4, Date.now() + HOUR)]);
  const world = await alive();
  const { data } = await world.play(0, { op: "estado" });
  const [sick] = data.towns;
  assert.equal(lying(data), 10);
  const eaten = 6 * rule(7, 2) + 4 * rule(88);
  assert.ok(Math.abs(well.rates[0] - sick.rates[0] - eaten) < 0.1);
  // Compare taxes and wages independently of the declining yield.
  const balance = ({ gives, loyalty, rates }) =>
    rates[2] - gives[2] * rule(501, loyalty.value);
  assert.ok(Math.abs(balance(sick) - balance(well)) < 1e-6);
  assert.deepEqual(sick.troops, well.troops);
  // Only the ten who are well can go.
  const [x, y] = outlaws();
  const answer = await world.play(0, {
    kind: "ataque",
    op: "marchar",
    town: 1,
    troops: [11, 0, 0],
    x,
    y,
  });
  assert.equal(answer.status, 409);
}

/** The closest outlaws of a level. */
function outlaws(level = 1) {
  let best = [1e9];
  for (let y = Y - 40; y <= Y + 40; y++) {
    for (let x = X - 40; x <= X + 40; x++) {
      const far = Math.hypot(x - X, y - Y);
      if (far < best[0] && rule(15, x, y) === level) {
        best = [far, x, y];
      }
    }
  }
  return best.slice(1);
}

async function far(t) {
  const go = async (many, level) => {
    const [x, y] = outlaws(level);
    const now = Date.now();
    const { play } = await begin(t, [
      [
        "INSERT INTO march (id,owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,foeplay,depart,arrive) VALUES (7,'persona-0','ataque',1,?,?,?,?,?,0,'[0,0,0,0,0]','',0,0,?,?)",
        [x, y, X, Y, JSON.stringify([many, 0, 0, 0]), now - 9000, now],
      ],
    ]);
    const state = await until(play, fought);
    const { at, hurt, left, sent, won } = fought(state);
    const fell = sum(sent) - sum(left);
    assert.equal(hurt?.n ?? 0, rule(269, fell, 0, 0, won ? 1 : 2));
    assert.equal(lying(state), hurt?.n ?? 0);
    // The way home is longer than a day in bed.
    assert.ok(!hurt || hurt.until > at + rule(267, 0) * 1000);
    return { fell, hurt, won };
  };
  // Far enough from even for luck not to matter.
  const [many, few] = await Promise.all([go(60, 3), go(20, 5)]);
  assert.deepEqual([many.won, few.won], [true, false]);
  assert.ok(many.fell > 0 && few.fell > 13, `${many.fell} ${few.fell}`);
  assert.ok(few.hurt.n > 0);
}

async function lost(t) {
  const later = Date.now() + HOUR;
  const { ask, play } = await begin(t, [abed([6, 0, 0], 4, later)]);
  assert.equal(lying((await play(0, { op: "estado" })).data), 10);
  const { status } = await ask("olvidar", { id: "persona-0" });
  assert.equal(status, 200);
  const { data } = await play(0, { op: "estado" });
  assert.equal(sum((data.towns ?? []).map((v) => v.beds.length)), 0);
}
