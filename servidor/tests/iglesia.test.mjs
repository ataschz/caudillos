import assert from "node:assert/strict";
import test from "node:test";
import { past, rules } from "./past.mjs";

// The Church on the compiled worker: where its missions end up, what brings a
// caudillo closer to it and what a chapel does.

const WORLD = "virreinato-2";
const HOUR = 3_600_000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sum = (list) => list.reduce((a, b) => a + b, 0);
const rule = await rules();
const [LITORAL, BONAERENSES] = [3, 2];
const LEVELS = [8, 3, 3, 3, 3, 9, 6, 3, 0, 0];
const SAN_CARLOS = 1;
const RENCA = 4;
const MINI = 14;
const historic = (id) => [rule(141, id, 0), rule(141, id, 1)];

/** The free cell closest to a mission that passes a check. */
function close(id, far, fits = () => true) {
  const [cx, cy] = historic(id);
  let best;
  for (let y = cy - 30; y < cy + 30; y++) {
    for (let x = cx - 30; x < cx + 30; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d >= far && rule(24, x, y) && !(best && best[0] <= d) && fits(x, y)) {
        best = [d, x, y];
      }
    }
  }
  return best.slice(1);
}
const town = (id, owner, [x, y], more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: LEVELS,
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: [9000, 9000, 9000, 9000],
    rest: 0,
    troops: [30, 10, 20, 1],
    x,
    y,
    ...more,
  },
];
const until = async (play, what, seconds = 25) => {
  for (const end = Date.now() + seconds * 1000; Date.now() < end; ) {
    const { data } = await play(0, { op: "estado" });
    if (what(data)) {
      return data;
    }
    await sleep(60);
  }
  return assert.fail(`Waited too long for ${what}`);
};
const last = (state, kind) => state.reports.find((r) => r.kind === kind);
const faith = (owner, value) => [
  "INSERT INTO faith VALUES (?,?,?,0,0)",
  [`persona-${owner}`, value, Date.now()],
];
const chapel = (id, owner, done = 1) => [
  "INSERT INTO chapel VALUES (?,?,1,0,?)",
  [id, `persona-${owner}`, done],
];

test("The Church", { concurrency: true }, async (t) => {
  await Promise.all([
    t.test("An old world makes room for the missions", room),
    t.test("Visits, alms and a plot", plot),
    t.test("Nobody settles on a mission or attacks it", respect),
    t.test("A chapel nurses the wounded and warns of raids", mercy),
    t.test("Plundering a town with a chapel is not forgiven", sack),
    t.test("Chapels around a city", influence),
  ]);
});

async function room(t) {
  // Somebody already lives where San Carlos was, and others are on their way
  // to where Renca was.
  const now = Date.now();
  const there = historic(SAN_CARLOS);
  const [rx, ry] = historic(RENCA);
  const { alive, write } = await past(t, {
    factions: [LITORAL],
    rows: [
      town(1, 0, there),
      [
        "march",
        {
          arrive: now + 600_000,
          depart: now - 60_000,
          fx: there[0],
          fy: there[1],
          hero: 0,
          id: 9,
          kind: "fundar",
          loot: [0, 0, 0, 0],
          name: "Los que ya iban",
          origin: 1,
          owner: "persona-0",
          play: 0,
          troops: [0, 0, 0, 1],
          x: rx,
          y: ry,
        },
      ],
    ],
    world: WORLD,
  });
  let world = await alive();
  let { data: state } = await world.play(0, { op: "estado" });
  // The town stays as it was, and sees its new neighbour.
  const [mine] = state.towns;
  assert.deepEqual([mine.x, mine.y], there);
  assert.deepEqual(mine.levels.slice(0, 10), LEVELS);
  assert.deepEqual(mine.troops, [30, 10, 20, 1, 0]);
  assert.equal(state.iglesia.value, rule(145));
  assert.deepEqual(state.iglesia.capillas, {});
  assert.equal(state.iglesia.cerca, SAN_CARLOS);
  const [first] = state.iglesia.misiones;
  assert.equal(first.id, SAN_CARLOS);
  const far = Math.hypot(first.x - there[0], first.y - there[1]);
  assert.ok(far >= 2 && far < 4, `It moved ${far} cells`);
  await world.close();
  // Everything it knows of, and the same place every time it wakes up.
  await write([
    [
      "INSERT OR REPLACE INTO known VALUES ('persona-0',?)",
      [
        JSON.stringify({
          missions: Array.from({ length: rule(140) }, (_, n) => n + 1),
          news: [],
          posts: {},
          towns: {},
        }),
      ],
    ],
  ]);
  world = await alive();
  ({ data: state } = await world.play(0, { op: "estado" }));
  const all = state.iglesia.misiones;
  assert.equal(all.length, rule(140));
  assert.deepEqual(all[0], first);
  for (const { id, x, y } of all) {
    assert.ok(rule(13, x, y) % 32 > 0 && !rule(14, x, y) && !rule(15, x, y));
    const [hx, hy] = historic(id);
    if (id === RENCA) {
      const moved = Math.max(Math.abs(x - rx), Math.abs(y - ry));
      assert.ok(moved > 1 && moved < 4, "Room for those who were coming");
    } else if (id !== SAN_CARLOS) {
      assert.deepEqual([x, y], [hx, hy], `Mission ${id}`);
    }
  }
}

async function plot(t) {
  const home = close(SAN_CARLOS, 9);
  const { alive, write } = await past(t, {
    factions: [LITORAL],
    rows: [town(1, 0, home), town(2, 0, close(SAN_CARLOS, 14))],
    world: WORLD,
  });
  const HASTE = 4000;
  let world = await alive({ DOMINIOS_PRISA: String(HASTE) });
  const talk = (que, more = {}) =>
    world.play(0, { op: "iglesia", que, town: 1, ...more });
  let { data: state } = await world.play(0, { op: "estado" });
  // It has heard of the closest one, but does not know where it is.
  assert.equal(state.iglesia.cerca, SAN_CARLOS);
  assert.deepEqual(state.iglesia.misiones, []);
  let answer = await talk("limosna");
  assert.ok(answer.data.error.includes("chasqui"));
  answer = await talk("visitar", { mision: RENCA });
  assert.ok(answer.data.error.includes("no sabés"));
  for (const wrong of [0, 99, "1", null, undefined]) {
    assert.equal((await talk("visitar", { mision: wrong })).status, 409);
  }
  assert.equal((await talk("cruzada")).status, 409);
  answer = await talk("visitar", { mision: SAN_CARLOS });
  assert.ok(answer.data.error.includes("no hay chasquis"));
  await world.close();
  await write([["UPDATE town SET riders=2 WHERE id=1", []]]);

  world = await alive({ DOMINIOS_PRISA: String(HASTE) });
  answer = await talk("visitar", { mision: SAN_CARLOS });
  assert.equal(answer.status, 200, answer.data.error);
  assert.equal(answer.data.marches[0].kind, "chasqui");
  state = await until(world.play, (s) => last(s, "mision"));
  assert.equal(last(state, "mision").mission, SAN_CARLOS);
  assert.equal(state.iglesia.misiones[0].id, SAN_CARLOS);
  assert.ok(state.iglesia.visit > 0);
  assert.equal(last(state, "parcela"), undefined);
  await world.close();

  // Without a hurry, to look at the numbers.
  await write([["UPDATE faith SET at=?", [Date.now()]]]);
  world = await alive();
  ({ data: state } = await world.play(0, { op: "estado" }));
  const visited = rule(142, rule(145), 0);
  assert.equal(state.iglesia.value, visited);
  answer = await talk("capilla");
  assert.ok(answer.data.error.includes("Todavía"));
  answer = await talk("quitar");
  assert.equal(answer.status, 409);
  const [{ res }] = state.towns;
  ({ data: state } = await talk("limosna"));
  const size = sum(LEVELS);
  const gone = res.map((v, r) => v - state.towns[0].res[r]);
  assert.ok(Math.abs(gone[0] - rule(147, size, 0)) < 20);
  assert.ok(Math.abs(gone[2] - rule(147, size, 2)) < 20);
  assert.equal(state.iglesia.value, rule(142, visited, 1));
  assert.equal(last(state, "parcela").mission, SAN_CARLOS);
  answer = await talk("limosna");
  assert.ok(answer.data.error.includes("hace poco"));

  // The chapel takes no place in the country, nor in the queue of works.
  const [before] = state.towns;
  const { value } = state.iglesia;
  ({ data: state } = await talk("capilla"));
  const [after] = state.towns;
  assert.deepEqual(after.land, before.land);
  assert.deepEqual(after.levels, before.levels);
  assert.deepEqual(after.jobs, []);
  // Only the normal decline of the two pits may change the rates.
  for (const [r, rate] of after.rates.entries()) {
    const change = r === 2 || r === 3 ? after.gives[r] - before.gives[r] : 0;
    assert.ok(Math.abs(rate - before.rates[r] - change) < 1e-6);
  }
  assert.ok(before.res[1] - after.res[1] > rule(148, 1) - 20);
  const { done, mision } = state.iglesia.capillas[1];
  assert.equal(mision, SAN_CARLOS);
  assert.ok(Math.abs(done - state.now - rule(149, 2) * HOUR) < 5000);
  assert.equal(state.iglesia.value, rule(142, value, 2));
  answer = await talk("capilla");
  assert.ok(answer.data.error.includes("ya hay"));
  // One in each town.
  answer = await talk("capilla", { town: 2 });
  assert.equal(answer.status, 200, answer.data.error);
  const second = answer.data.iglesia.value;
  ({ data: state } = await talk("quitar"));
  assert.equal(state.iglesia.capillas[1], undefined);
  assert.ok(state.iglesia.capillas[2]);
  assert.equal(state.iglesia.value, rule(142, second, 3));
  assert.deepEqual(state.towns[0].levels, before.levels);
}

async function respect(t) {
  const { alive, write } = await past(t, {
    factions: [LITORAL],
    rows: [town(1, 0, close(SAN_CARLOS, 9), { troops: [30, 10, 20, 3] })],
    world: WORLD,
  });
  let world = await alive();
  await world.play(0, { op: "estado" });
  const [x, y] = historic(SAN_CARLOS);
  const order = { op: "marchar", town: 1, troops: [5, 0, 0], x, y };
  // Out of sight there is nothing to attack.
  let answer = await world.play(0, { ...order, kind: "ataque" });
  assert.equal(answer.status, 409);
  // Whoever does not know finds out when they get there, and comes back.
  await world.close();
  world = await alive({ DOMINIOS_PRISA: "3000" });
  answer = await world.play(0, {
    ...order,
    kind: "fundar",
    name: "Sobre la misión",
  });
  assert.equal(answer.status, 200, answer.data.error);
  let state = await until(world.play, (s) => last(s, "ocupado"));
  assert.equal(state.towns.length, 1);
  assert.equal(state.iglesia.misiones[0].id, SAN_CARLOS);
  await world.close();
  await write([]);
  world = await alive();
  for (const [dx, dy] of [
    [0, 0],
    [1, 1],
  ]) {
    answer = await world.play(0, {
      ...order,
      kind: "fundar",
      name: "Otra vez",
      x: x + dx,
      y: y + dy,
    });
    assert.ok(answer.data.error.includes("misión"));
  }
  answer = await world.play(0, { ...order, kind: "ataque" });
  assert.equal(answer.status, 409);
  // And nobody answers at the ruins.
  ({ data: state } = await world.play(0, { op: "estado" }));
  assert.equal(state.iglesia.cerca !== MINI, true);
}

async function mercy(t) {
  const now = Date.now();
  const spot = close(SAN_CARLOS, 9);
  const raid = (id, at) => [
    "march",
    {
      arrive: now + 900_000,
      depart: now - 9000,
      fx: at[0],
      fy: at[1] + 6,
      hero: 0,
      id,
      kind: "ataque",
      loot: [0, 0, 0, 0],
      name: "",
      origin: 0,
      owner: "~m31",
      play: 0,
      troops: [30, 10, 30, 0],
      x: at[0],
      y: at[1],
    },
  ];
  // The same town and the same raid, with a chapel and without it.
  const tell = async (rows, value) => {
    const { alive, write } = await past(t, {
      // In the Litoral some of the fallen gather again, chapel or not.
      factions: [BONAERENSES],
      rows: [town(1, 0, spot, { troops: [40, 40, 40, 0] }), raid(7, spot)],
      world: WORLD,
    });
    let world = await alive();
    await world.play(0, { op: "estado" });
    await world.close();
    await write([
      ...rows,
      faith(0, value),
      ["UPDATE player SET home=1", []],
      ["DELETE FROM fate", []],
      // Not until the chapel is there.
      ["UPDATE march SET arrive=? WHERE id=7", [Date.now() + 1000]],
    ]);
    world = await alive();
    const state = await until(world.play, (s) => last(s, "batalla"), 40);
    await world.close();
    return state;
  };
  const [helped, alone, shut] = await Promise.all([
    tell([chapel(1, 0)], 70),
    tell([], 70),
    tell([chapel(1, 0)], rule(146, 1) - 5),
  ]);
  // With a chapel more of the fallen are saved. They lie in bed meanwhile.
  const check = (state, open) => {
    const { foe, foeLeft, hurt } = last(state, "batalla");
    const fell = sum(foe) - sum(foeLeft);
    const saved = rule(269, fell, 0, open, 0);
    assert.ok(saved > 0, "Nobody was saved");
    assert.equal(hurt.n, saved);
    const [{ beds, troops }] = state.towns;
    assert.equal(sum(troops), 120 - fell);
    assert.equal(sum(beds.map((b) => b.n)), saved);
    return saved / fell;
  };
  const best = check(helped, 1);
  for (const state of [alone, shut]) {
    assert.ok(check(state, 0) < best);
  }

  // Raids are known about some hours before.
  const HASTE = 3000;
  const { alive, write } = await past(t, {
    factions: [LITORAL],
    rows: [town(1, 0, spot, { troops: [0, 0, 0, 0] })],
    world: WORLD,
  });
  let world = await alive();
  await world.play(0, { op: "estado" });
  await world.close();
  await write([
    chapel(1, 0),
    faith(0, 100),
    ["UPDATE bond SET at=0 WHERE owner='~'", []],
    ["DELETE FROM fate", []],
  ]);
  world = await alive({
    DOMINIOS_PRISA: String(HASTE),
    DOMINIOS_SUERTE: "1",
  });
  const state = await until(world.play, (s) => s.threats.length);
  const warning = last(state, "malon").at;
  const hours = ((state.threats[0].arrive - warning) * HASTE) / HOUR;
  assert.ok(
    Math.abs(hours - rule(40, 0) - rule(150, 2)) < 0.1,
    `${hours} hours`
  );
}

async function sack(t) {
  const prey = close(SAN_CARLOS, 9);
  const [px, py] = prey;
  const from = close(SAN_CARLOS, 9, (x, y) => Math.hypot(x - px, y - py) >= 3);
  const { alive, write } = await past(t, {
    factions: [LITORAL, BONAERENSES],
    rows: [
      town(1, 0, from, { troops: [80, 0, 0, 0] }),
      town(2, 1, prey, { troops: [1, 0, 0, 0] }),
    ],
    world: WORLD,
  });
  let world = await alive();
  await world.play(0, { op: "estado" });
  await world.close();
  await write([
    chapel(2, 1),
    faith(0, 60),
    // Their own caudillo is far away and hurt.
    ["UPDATE player SET home=1, healed=? WHERE id='persona-1'", [9e12]],
    ["UPDATE player SET home=1 WHERE id='persona-0'", []],
  ]);
  world = await alive({ DOMINIOS_PRISA: "200" });
  let { data: state } = await world.play(0, { mapa: true, op: "estado" });
  assert.deepEqual(state.map.chapels, [2], "Whoever is close can see it");
  const answer = await world.play(0, {
    kind: "ataque",
    op: "marchar",
    town: 1,
    troops: [80, 0, 0],
    x: px,
    y: py,
  });
  assert.equal(answer.status, 200, answer.data.error);
  state = await until(world.play, (s) => last(s, "batalla"));
  const told = last(state, "batalla");
  assert.equal(told.won, true);
  assert.equal(told.chapel, true);
  assert.ok(state.iglesia.value <= rule(142, 60, 4) + 1);
  // It is still there: nobody can take it or burn it.
  const { data: theirs } = await world.play(1, { op: "estado" });
  assert.ok(theirs.iglesia.capillas[2]);
  assert.equal(last(theirs, "batalla").chapel, undefined);
}

async function influence(t) {
  // Santa Fe is the second city.
  const city = [rule(22, 2, 0), rule(22, 2, 1)];
  const spots = [];
  for (let y = city[1] - 8; y < city[1] + 8; y += 3) {
    for (let x = city[0] - 8; x < city[0] + 8; x += 3) {
      if (rule(24, x, y) && Math.hypot(x - city[0], y - city[1]) > 2) {
        spots.push([x, y]);
      }
    }
  }
  assert.ok(spots.length >= 4);
  const { alive, write } = await past(t, {
    factions: [LITORAL, BONAERENSES, LITORAL],
    rows: [
      town(1, 0, spots[0]),
      town(2, 1, spots[1]),
      town(3, 2, spots[2]),
      town(4, 2, spots[3]),
    ],
    world: WORLD,
  });
  let world = await alive();
  await world.play(0, { op: "estado" });
  await world.close();
  await write([
    chapel(1, 0),
    chapel(2, 1),
    chapel(3, 2),
    // Not finished yet.
    chapel(4, 2, 9e12),
  ]);
  world = await alive();
  const { data: state } = await world.play(0, { mapa: true, op: "estado" });
  const around = Object.fromEntries(
    state.map.influence.map(([id, ...count]) => [id, count])
  );
  assert.deepEqual(around[2], [0, 0, 1, 2, 0]);
  // Nothing is said about the cities that are far away.
  assert.equal(around[16], undefined);
  assert.equal(state.map.influence.length < 6, true);
}
