import assert from "node:assert/strict";
import test from "node:test";
import { past, rules } from "./past.mjs";

// Field guns on the compiled worker: they are ordered in the park, go with an
// army and end up with whoever wins.

const WORLD = "virreinato-2";
const PARK = 19;
const GUNS = 4;
const FACTIONS = [3, 1];
const rule = await rules();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sum = (list) => list.reduce((a, b) => a + b, 0);
const LEVELS = [8, 3, 3, 3, 3, 9, 6, 6, 0, 0];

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
const [FX, FY] = place(-65.5, -33.6);
const town = (id, { levels = LEVELS, troops = [10, 0, 0, 0] } = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels,
    name: `Pueblo ${id}`,
    owner: `persona-${id - 1}`,
    res: [9000, 9000, 9000, 9000],
    rest: 0,
    troops,
    x: id === 1 ? X : FX,
    y: id === 1 ? Y : FY,
  },
];
/** Somebody who gets to a town in a moment. */
const march = (owner, kind, origin, [x, y], [fx, fy], troops) => [
  "INSERT INTO march (id,owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,foeplay,depart,arrive) VALUES (7,?,?,?,?,?,?,?,?,0,'[0,0,0,0,0]','',0,0,?,?)",
  [
    owner,
    kind,
    origin,
    x,
    y,
    fx,
    fy,
    JSON.stringify(troops),
    Date.now() - 9000,
    Date.now(),
  ],
];
const change = (id, what, ...values) => [
  `UPDATE town SET ${what} WHERE id=${id}`,
  values,
];
const guns = (id, many) => change(id, "troops=json_array(10,0,0,0,?)", many);
const mules = (id, many) => change(id, "herd=json_set(herd,'$.mules',?)", many);
const goods = change(1, "res='[9000,9000,9000,9000,9000]'");
const park = (level) =>
  change(1, `levels=json_set(levels,'$[${PARK}]',?)`, level);

/** An old world brought up to date, and then changed while it sleeps. */
async function begin(t, queries, { bindings, towns = [{}] } = {}) {
  const { alive, write } = await past(t, {
    factions: FACTIONS.slice(0, towns.length),
    rows: towns.map((what, n) => town(n + 1, what)),
    world: WORLD,
  });
  let world = await alive();
  await world.play(0, { op: "estado" });
  await world.close();
  await write([["UPDATE player SET home=0,shield=0", []], ...queries]);
  world = await alive(bindings);
  return { ...world, alive, write };
}
async function until(play, what, who = 0, seconds = 25) {
  for (const end = Date.now() + seconds * 1000; Date.now() < end; ) {
    const { data } = await play(who, { op: "estado" });
    if (what(data)) {
      return data;
    }
    await sleep(60);
  }
  return assert.fail(`Waited too long for ${what}`);
}
const fought = (state) => state.reports.find((r) => r.kind === "batalla");

test("The artillery", { concurrency: true }, async (t) => {
  await Promise.all([
    t.test("A gun is ordered with its men, up to what the park keeps", orders),
    t.test("Guns go with soldiers, and only where it is worth it", dispatched),
    t.test("The mules of the town pull them, and come back", pulled),
    t.test("Those of whoever loses are for whoever wins", captured),
    t.test("Guns that hold a town stay there with some more", held),
    t.test("Raiders do not take guns away", raided),
    t.test("Guns, wounded and what the smithy made go together", together),
    t.test("Those who were already on the road get there", older),
  ]);
});

async function orders(t) {
  const { alive, close, play, write } = await begin(t, [goods], {
    bindings: { DOMINIOS_PRISA: "3000" },
  });
  let answer = await play(0, { count: 1, op: "piezas", town: 1 });
  assert.equal(answer.status, 409);
  assert.ok(answer.data.error.includes("parque de artillería"));
  await close();
  await write([park(1), goods]);
  const world = await alive({ DOMINIOS_PRISA: "3000" });
  for (const count of [0, -1, 1.5, "1", 2]) {
    const bad = await world.play(0, { count, op: "piezas", town: 1 });
    assert.ok(bad.status >= 400, `${count} went through`);
  }
  const before = (await world.play(0, { op: "estado" })).data.towns[0];
  answer = await world.play(0, { count: 1, op: "piezas", town: 1 });
  assert.equal(answer.status, 200, answer.data.error);
  const [{ folk, jobs, mouths, res }] = answer.data.towns;
  assert.ok(jobs.some((j) => j.kind === "pieza" && j.qty === 1));
  assert.ok(before.folk[7] - folk[7] <= rule(311) + 1);
  assert.ok(before.folk[7] - folk[7] >= rule(311) - 1);
  assert.equal(mouths - before.mouths, rule(311));
  for (const r of [1, 2, 3, 4]) {
    const paid = before.res[r] - res[r];
    assert.ok(
      Math.abs(paid - rule(673, 3.5, r, FACTIONS[0], X, Y)) < 60,
      `${r}: ${paid}`
    );
  }
  // The one on its way takes the place.
  answer = await world.play(0, { count: 1, op: "piezas", town: 1 });
  assert.equal(answer.status, 409);
  const state = await until(world.play, (s) => s.towns[0].troops[GUNS] === 1);
  assert.ok(!state.towns[0].jobs.some((j) => j.kind === "pieza"));
  assert.equal(state.towns[0].mouths, mouths);
}

async function dispatched(t) {
  const poor = { levels: [4, 3, 3, 3, 3, 9, 6, 3, 0, 0] };
  const { play } = await begin(
    t,
    [
      guns(1, 2),
      // From a watchtower they can see each other.
      change(1, "levels=json_set(levels,'$[8]',10)"),
      mules(1, 9),
    ],
    { towns: [{}, poor] }
  );
  const send = (order) =>
    play(0, {
      kind: "ataque",
      op: "marchar",
      town: 1,
      troops: [5, 0, 0],
      x: FX,
      y: FY,
      ...order,
    });
  for (const [order, why] of [
    [{ canones: 1 }, "recién empieza"],
    [{ canones: 3 }, "tantos cañones"],
    [{ canones: 1, troops: [0, 0, 0] }, "no van solos"],
    [{ canones: -1 }, "Elegí los cañones"],
  ]) {
    const { data, status } = await send(order);
    assert.equal(status, 409);
    assert.ok(data.error.includes(why), data.error);
  }
  // Without guns they go as always, and nobody has to name them.
  const light = await send({});
  assert.equal(light.status, 200, light.data.error);
  const [first] = light.data.marches;
  assert.deepEqual(first.troops, [5, 0, 0, 0, 0]);
  assert.equal(light.data.towns[0].troops[GUNS], 2);
}

async function pulled(t) {
  const { alive, close, play, write } = await begin(
    t,
    [
      guns(1, 2),
      change(1, "levels=json_set(levels,'$[8]',10)"),
      mules(1, rule(313) * 2 - 1),
    ],
    { towns: [{}, {}] }
  );
  const send = (canones) => ({
    canones,
    kind: "ataque",
    op: "marchar",
    town: 1,
    troops: [5, 0, 0],
    x: FX,
    y: FY,
  });
  const { data, status } = await play(0, send(2));
  assert.equal(status, 409);
  assert.ok(data.error.includes("una mula"), data.error);
  const gone = await play(0, send(1));
  assert.equal(gone.status, 200, gone.data.error);
  const [home] = gone.data.towns;
  // The way is short, so there are no more mules than those of the gun.
  assert.equal(home.herd.mules ?? home.herd[2], rule(313) - 1);
  assert.equal(home.mulesAway, rule(313));
  // They turn round with what they took.
  const [{ id }] = gone.data.marches;
  const back = await play(0, { march: id, op: "volver" });
  assert.equal(back.status, 200, back.data.error);
  await close();
  await write([["UPDATE march SET arrive=1", []]]);
  const world = await alive();
  const state = await until(world.play, (s) => !s.marches.length);
  assert.equal(state.towns[0].troops[GUNS], 2);
  assert.equal(state.towns[0].mulesAway, 0);
  assert.ok(
    (state.towns[0].herd.mules ?? state.towns[0].herd[2]) >= rule(313) * 2 - 1
  );
}

async function captured(t) {
  const { play } = await begin(
    t,
    [
      guns(2, 3),
      march("persona-0", "ataque", 1, [FX, FY], [X, Y], [60, 24, 0, 0, 2]),
    ],
    { towns: [{}, {}] }
  );
  const state = await until(play, fought);
  const { guns: said, won } = fought(state);
  assert.ok(won);
  assert.equal(said.foe, 3);
  assert.equal(said.foeLeft, 0);
  assert.equal(said.taken, rule(312, 3));
  assert.ok(said.left <= 2);
  const [back] = state.marches;
  assert.equal(back.kind, "vuelta");
  assert.equal(back.troops[GUNS], said.left + said.taken);
  const { data } = await play(1, { op: "estado" });
  assert.equal(data.towns[0].troops[GUNS], 0);
}

async function held(t) {
  const { play } = await begin(
    t,
    [
      change(2, "troops='[60,30,0,0,1]'"),
      march("persona-0", "ataque", 1, [FX, FY], [X, Y], [8, 0, 0, 0, 3]),
    ],
    { towns: [{}, {}] }
  );
  const state = await until(play, fought, 1);
  const { guns: said, side, won } = fought(state);
  assert.ok(won && side === 1);
  assert.equal(said.left, 0);
  assert.equal(said.taken, rule(312, 3));
  assert.equal(state.towns[0].troops[GUNS], said.foeLeft + said.taken);
}

async function raided(t) {
  const { play } = await begin(t, [
    guns(1, 3),
    march("~p1.0", "ataque", 0, [X, Y], [X, Y + 6], [30, 0, 60, 0]),
  ]);
  const state = await until(play, fought);
  assert.ok(!fought(state).won);
  assert.equal(state.towns[0].troops[GUNS], rule(312, 3));
}

async function together(t) {
  const { play } = await begin(t, [
    change(1, "troops='[50,20,0,0,2]'"),
    ["INSERT INTO mejora (town,what,level) VALUES (1,0,2),(1,1,3)", []],
    march("~p1.0", "ataque", 0, [X, Y], [X, Y + 6], [25, 0, 8, 0]),
  ]);
  const state = await until(play, fought);
  const { foe, foeLeft, guns: said, hurt, kits, won } = fought(state);
  assert.ok(won);
  assert.equal(said.foe, 2);
  assert.deepEqual(kits[1], [2, 3]);
  const [{ troops }] = state.towns;
  assert.deepEqual(troops.slice(0, 3), foeLeft);
  assert.equal(troops[GUNS], 2);
  // Only the soldiers who fell can be saved, and those of a gun go with it.
  assert.ok((hurt?.n ?? 0) <= sum(foe) - sum(foeLeft));
}

async function older(t) {
  // An army and a town from before there were guns.
  const { play } = await begin(t, [
    march("persona-0", "vuelta", 1, [X, Y], [FX, FY], [4, 3, 2, 0]),
  ]);
  const state = await until(play, (s) => !s.marches.length);
  assert.deepEqual(state.towns[0].troops, [14, 3, 2, 0, 0]);
  assert.equal(sum(state.towns[0].levels), sum(LEVELS));
  assert.ok(state.towns[0].levels.length > PARK);
}
