import assert from "node:assert/strict";
import test from "node:test";
import { past, revised, rules, sameHour, later as walked } from "./past.mjs";

const HOUR = 3_600_000;
const rule = await rules();
const sum = (list) => list.reduce((a, b) => a + b, 0);
const CART = 5;
const FAMILIES = Array.from(
  { length: 10 },
  (_, g) => rule(127, g) * rule(281, 1)
);
const LOAD = [0, 1, 2, 3, 4].map((r) => rule(280, 1, r));
/** Half a day of a place without roots. */
const SEASON = rule(283) * HOUR;

/** Free cells, with room around each. */
function* clearings() {
  for (let y = 60; y < 180; y += 4) {
    for (let x = 40; x < 100; x += 4) {
      if (rule(24, x, y)) {
        yield [x, y];
      }
    }
  }
}
const cells = [...clearings()];
const spot = cells[3];
const town = (id, owner, more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [5, 3, 3, 3, 3, 8, 6, 1, 0, 4],
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: new Array(5).fill(9000),
    rest: 0,
    troops: [0, 0, 0, 0],
    x: cells[id - 1][0],
    y: cells[id - 1][1],
    ...more,
  },
];

async function open(t, rows = [town(1, 0)], bindings = {}) {
  const { alive, write } = await past(t, {
    factions: [2, 3],
    rows,
    world: "virreinato-2",
  });
  let world = await alive(bindings);
  const ask = async (order, refused, n = 0) => {
    const { data, status } = await world.play(n, order);
    assert.equal(status, refused ? 409 : 200, JSON.stringify([order, data]));
    if (refused) {
      assert.ok(data.error.includes(refused), data.error);
    }
    return data;
  };
  const edit = async (...queries) => {
    await world.close();
    await write(queries.map((q) => (Array.isArray(q) ? q : [q, []])));
    world = await alive(bindings);
    return ask({ op: "estado" });
  };
  await ask({ op: "estado" });
  /** When each town was brought up to date for the last time. */
  const dates = async () => {
    const { town: all } = (await world.ask("respaldo")).data.tables;
    return Object.fromEntries(all.map(({ at, id }) => [id, at]));
  };
  return { ask, dates, edit };
}
const found = (more = {}) => ({
  kind: "fundar",
  name: "La Nueva",
  op: "marchar",
  town: 1,
  x: spot[0],
  y: spot[1],
  ...more,
});
const ARRIVED = "UPDATE march SET depart=depart-90000000, arrive=depart-1";
/** As many half days go by, for everybody. */
const later = (n = 1) => [
  `UPDATE town SET at=at-${n * SEASON}`,
  `UPDATE raiz SET at=at-${n * SEASON} WHERE at>0`,
  "UPDATE town SET calm=0",
];
const told = (state, kind) => state.reports.filter((r) => r.kind === kind);
const near = (a, b, by = 5) => assert.ok(Math.abs(a - b) <= by, `${a} ${b}`);

test("An expedition leaves with families and goods, and they are what the place has", async (t) => {
  const { ask, edit } = await open(t);
  await ask({ count: 1, op: "entrenar", town: 1, what: CART }, "expedición");
  const before = (await ask({ op: "estado" })).towns[0];
  let state = await ask(found());
  const [home] = state.towns;
  assert.deepEqual(
    home.folk.slice(0, 10),
    before.folk.slice(0, 10).map((n, g) => n - FAMILIES[g])
  );
  for (const r of [1, 2, 3, 4]) {
    near(before.res[r] - home.res[r], LOAD[r]);
  }
  near(home.barred - state.now, rule(286, 1) * HOUR, 5000);
  const [march] = state.marches;
  assert.equal(march.gente, sum(FAMILIES));
  assert.deepEqual([march.kind, march.loot], ["fundar", LOAD]);
  assert.deepEqual(state.reach, { limit: 2, planned: 2, towns: 1 });
  await ask(found({ x: cells[5][0], y: cells[5][1] }), "Subí otra comandancia");

  state = await edit(ARRIVED);
  const place = state.towns[1];
  assert.equal(place.name, "La Nueva");
  assert.deepEqual(place.folk.slice(0, 10), FAMILIES);
  assert.deepEqual(place.troops, [0, 0, 0, 0, 0]);
  near(place.res[1], LOAD[1]);
  assert.equal(place.levels[6], rule(287, 1));
  const { raiz } = place;
  assert.deepEqual(
    [raiz.rank, raiz.origin, raiz.step, raiz.steps, raiz.share, raiz.needs],
    [1, 1, 0, rule(282, 1), rule(285, 1, 0), rule(284, 1)]
  );
  // It eats much more than it has.
  assert.ok(place.rates[0] < -rule(284, 1) / 2);
  assert.equal(told(state, "fundar").length, 1);
  assert.equal(state.towns[0].raiz, undefined);
});

test("What an expedition asks for", async (t) => {
  const { ask, edit } = await open(t);
  const set = (what) => edit(`UPDATE town SET ${what} WHERE id=1`);
  await set("res='[9000,9000,9000,3000,9000]'");
  await ask(found(), "No te alcanzan los recursos");
  await set("res='[9000,9000,9000,9000,9000]', people=30, folk='[]'");
  const { towns } = await ask(found(), "familias enteras");
  assert.equal(towns, undefined);
  await set("levels=json_set(levels,'$[0]',4), people=300, folk='[]'");
  await ask(found(), "comandancia en nivel 5");
  // Nothing was taken.
  const state = await ask({ op: "estado" });
  assert.equal(state.marches.length, 0);
  assert.ok(state.towns[0].people >= 300);
  await ask(found({ town: 1 }), "no es tuyo", 1);
});

test("With food it takes root, and then it gives its share for good", async (t) => {
  const { ask, edit } = await open(t);
  await ask(found());
  await edit(ARRIVED);
  const feed = "UPDATE town SET res='[5000,500,500,500,0]' WHERE id>1";
  let state = await edit(...later(), feed);
  assert.equal(state.towns[1].raiz.step, 1);
  assert.equal(state.towns[1].raiz.share, rule(285, 1, 1));
  const steps = rule(282, 1);
  for (let n = 2; n <= steps; n++) {
    state = await edit(...later(), feed);
    assert.equal(state.towns[1].raiz.step, n);
  }
  const { raiz, rates } = state.towns[1];
  assert.deepEqual([raiz.at, raiz.needs, raiz.share], [0, 0, 0.4]);
  assert.ok(rates[0] > -30);
  assert.equal(told(state, "arraigo").length, 1);
  assert.equal(told(state, "sinpan").length, 0);
  // And nothing else happens to it.
  state = await edit(...later(3), feed);
  assert.equal(state.towns[1].raiz.step, steps);
  assert.equal(told(state, "arraigo").length, 1);
});

test("Without food they go back little by little, and nobody dies", async (t) => {
  const { ask, edit } = await open(t);
  await ask(found());
  let state = await edit(ARRIVED);
  const people = state.towns[1].people;
  // Whoever comes to live at home is not to be mistaken for them.
  const full = "UPDATE town SET barred=at+9e9 WHERE id=1";
  state = await edit(full);
  const home = state.towns[0].people;
  const starve = "UPDATE town SET res='[0,500,500,500,0]' WHERE id>1";
  state = await edit(...later(), starve);
  assert.equal(state.towns[1].raiz.hungry, 1);
  assert.equal(told(state, "sinpan").length, 1);
  // Nobody leaves at once.
  assert.ok(state.towns[1].people > people - 5);
  for (let n = 0; n < 3; n++) {
    state = await edit(...later(), starve);
  }
  const left = state.towns[1].people;
  assert.ok(left < people - 5 && left > people / 2, `${left}`);
  assert.equal(state.towns[1].raiz.step, 0);
  // They are told once, and where they are.
  assert.equal(told(state, "sinpan").length, 1);
  const gone = sum(told(state, "partida").map((r) => r.back));
  assert.equal(gone, people - left);
  assert.ok(told(state, "partida").every((r) => !r.dead && r.home));
  assert.equal((await ask({ op: "estado" })).towns[0].people - home, gone);
  // A cart with food is enough for it to go on.
  state = await edit(
    ...later(),
    "UPDATE town SET res='[5000,500,500,500,0]' WHERE id>1"
  );
  assert.deepEqual(
    [state.towns[1].raiz.step, state.towns[1].raiz.hungry],
    [1, 0]
  );
});

test("If the place was taken they come back with everything", async (t) => {
  const { ask, edit } = await open(t, [
    town(1, 0),
    town(9, 1, { x: 200, y: 20 }),
  ]);
  const before = await ask({ op: "estado" });
  await ask(found());
  let state = await edit(
    `UPDATE town SET x=${spot[0]}, y=${spot[1]} WHERE id=9`,
    ARRIVED
  );
  assert.equal(state.towns.length, 1);
  assert.equal(told(state, "ocupado").length, 1);
  assert.deepEqual(
    [state.marches[0].kind, state.marches[0].gente, state.marches[0].loot],
    ["vuelta", sum(FAMILIES), LOAD]
  );
  state = await edit(ARRIVED);
  assert.equal(state.marches.length, 0);
  assert.ok(state.towns[0].people >= before.towns[0].people);
  assert.ok(state.towns[0].res[3] >= before.towns[0].res[3] - 5);
});

test("Carts from before found as they used to", async (t) => {
  const rows = () => [
    town(1, 0, {
      levels: [10, 3, 3, 3, 3, 8, 6, 1, 0, 4],
      troops: [0, 0, 0, 1],
    }),
    [
      "march",
      {
        arrive: Date.now() + 9e6,
        depart: Date.now(),
        fx: cells[0][0],
        fy: cells[0][1],
        hero: 0,
        kind: "fundar",
        loot: [0, 0, 0, 0],
        name: "En Camino",
        origin: 1,
        owner: "persona-0",
        play: 0,
        troops: [0, 0, 0, 1],
        x: cells[6][0],
        y: cells[6][1],
      },
    ],
  ];
  // Nobody has had an hour to come and live there.
  const [{ towns }, sent, state] = await sameHour(async () => {
    const { ask, edit } = await open(t, rows());
    return [
      await ask({ op: "estado" }),
      await ask(found()),
      await edit(ARRIVED),
    ];
  });
  // The one that was ready leaves, and nobody else.
  assert.equal(sent.towns[0].troops[3], 0);
  near(sent.towns[0].res[1], towns[0].res[1]);
  assert.equal(state.towns.length, 3);
  for (const place of state.towns.slice(1)) {
    assert.equal(place.raiz, undefined);
    assert.equal(place.people, 12);
    near(place.res[1], 500);
  }
});

test("The other towns notice a new one only since the revision", async (t) => {
  const at = Date.now() - 2 * HOUR;
  const arrive = async (bindings) => {
    const levels = [10, 3, 3, 3, 3, 8, 6, 1, 0, 4];
    const rows = [town(1, 0, { levels }), town(2, 0, { levels })];
    const { ask, dates, edit } = await open(t, rows, bindings);
    await ask(found());
    const state = await edit(ARRIVED, `UPDATE town SET at=${at} WHERE id=2`);
    assert.equal(state.towns.length, 3);
    return (await dates())[2];
  };
  assert.equal(await arrive({}), at);
  // With loyalty it counts which one of them each town is.
  assert.ok((await arrive(revised(2))) > at);
});

test("In a fast world it takes half as long and eats twice as fast", async (t) => {
  const { ask, edit } = await open(t, [town(1, 0)], { DOMINIOS_PRISA: "2" });
  await ask(found());
  const state = await edit(ARRIVED);
  const { raiz } = state.towns[1];
  assert.ok(raiz.at - state.now <= SEASON / 2);
  assert.equal(raiz.steps, rule(282, 1));
});

test("On the way they can turn round, and nothing is lost", async (t) => {
  const { ask, edit } = await open(t);
  const before = (await ask({ op: "estado" })).towns[0];
  let state = await ask(found());
  // For the way back to last as long as the test does.
  await edit(walked(60_000));
  await ask({ march: state.marches[0].id, op: "volver" });
  state = await ask({ op: "estado" });
  const [back] = state.marches;
  assert.deepEqual(
    [back.kind, back.gente, back.loot],
    ["vuelta", sum(FAMILIES), LOAD]
  );
  await ask({ march: back.id, op: "volver" }, "Ya están volviendo");
  state = await edit(ARRIVED);
  assert.equal(state.towns.length, 1);
  const [home] = state.towns;
  assert.deepEqual(home.folk.slice(0, 10), before.folk.slice(0, 10));
  for (const r of [1, 2, 3, 4]) {
    near(home.res[r], before.res[r], 20);
  }
  assert.deepEqual(state.reach, { limit: 2, planned: 1, towns: 1 });
});
