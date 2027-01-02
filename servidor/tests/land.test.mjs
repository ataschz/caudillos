import assert from "node:assert/strict";
import test from "node:test";
import { LOTS, OUTER, PLACES } from "../../reglas/lugares.js";
import { harvest, landFor, past, rules, seat } from "./past.mjs";
import { site } from "./site.mjs";

const NEW = "virreinato-2";
const FIRST = [0, 1, 2, 3, 4, 4, 1, 1, 0, 4, 0, 2, 3, 2];
const BARE = new Array(LOTS).fill(0);
const EMPTY = new Array(PLACES.length - 2).fill(0);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const rule = await rules();
const cityLand = (city) => BARE.map((_, n) => rule(46, city, n));
const town = (id, x, y, more = {}) => ({
  at: Date.now(),
  city: 0,
  id,
  levels: [1, 1, 0, 0, 0, 0, 0, 0, 0, 0],
  name: `Posta ${id}`,
  owner: "persona-0",
  res: [5000, 5000, 5000, 5000],
  rest: 0,
  troops: [0, 0, 0, 0],
  x,
  y,
  ...more,
});

/** Free cells with room around them, far from each other. */
function* clearings() {
  for (let y = 60; y < 180; y += 4) {
    for (let x = 40; x < 100; x += 4) {
      if (rule(24, x, y)) {
        yield [x, y];
      }
    }
  }
}

const cityRow = (id, city, more = {}) =>
  town(id, rule(22, city, 0), rule(22, city, 1), {
    city,
    levels: [4, 1, 1, 1, 1, 3, 4, 2, 0, 1],
    name: `Ciudad ${city}`,
    owner: null,
    res: [600, 600, 600, 600],
    ...more,
  });
const old = () => {
  const [[x, y]] = clearings();
  return [
    ["town", town(1, x, y)],
    ["town", cityRow(2, 5)],
    ["town", cityRow(3, 3, { owner: "persona-0" })],
    [
      "march",
      {
        arrive: Date.now() + 3_600_000,
        depart: Date.now(),
        fx: x,
        fy: y,
        hero: 0,
        kind: "comercio",
        loot: [10, 20, 30, 40],
        name: "",
        origin: 1,
        owner: "persona-0",
        play: 0,
        troops: [0, 0, 0, 0],
        x: rule(22, 3, 0),
        y: rule(22, 3, 1),
      },
    ],
  ];
};
const read = (rows) =>
  rows.map((r) =>
    Object.fromEntries(
      Object.entries(r).map(([k, v]) => [
        k,
        ["land", "levels", "loot", "res"].includes(k) ? JSON.parse(v) : v,
      ])
    )
  );

function caughtUp(tables) {
  const [mine, free, held] = read(tables.town);
  // What they gave until they caught up is already in their stores.
  for (const { res } of [mine, held]) {
    for (const [r, n] of res.entries()) {
      assert.ok(n - Math.floor(n) < 0.5);
      res[r] = Math.floor(n);
    }
  }
  assert.deepEqual(mine.land, FIRST);
  assert.deepEqual(mine.levels, [1, 1, ...EMPTY]);
  assert.deepEqual(mine.res, [5000, 5000, 5000, 5000, 600]);
  assert.deepEqual(free.land, cityLand(5));
  assert.equal(free.levels.length, PLACES.length);
  assert.deepEqual(free.res, [600, 600, 600, 600, 600 * rule(28, 5)]);
  assert.deepEqual(held.land, cityLand(3));
  assert.deepEqual(held.res, [600, 600, 600, 600, 600]);
  assert.deepEqual(read(tables.march)[0].loot, [10, 20, 30, 40, 0]);
}

test("A world from before the hides catches up once", async (t) => {
  const { alive } = await past(t, { factions: [2], rows: old(), world: NEW });
  const first = await alive();
  const { data } = await first.ask("respaldo");
  caughtUp(data.tables);
  assert.equal(data.tables.town.length, 36 + 1, "the other cities are founded");
  await first.close();

  // Waking up again changes nothing.
  const second = await alive();
  assert.deepEqual((await second.ask("respaldo")).data.tables, data.tables);
  const { data: state, status } = await second.play(0, { op: "estado" });
  assert.equal(status, 200, state.error);
  assert.deepEqual(state.towns[0].land, FIRST);
  assert.equal(state.towns[0].rates.length, 5);
  const [{ loyalty, rates }] = state.towns;
  assert.equal(rates[4], rule(3, 4, 0, 2, 1, 0) * rule(501, loyalty.value));
  await second.close();
});

test("Everybody starts with the same land", async (t) => {
  const { mf } = await site(t, { DOMINIOS_SUERTE: "calma" });
  const worlds = await mf.getDurableObjectNamespace("DOMINIOS_MUNDO");
  const world = worlds.get(worlds.idFromName("prueba"));
  for (let n = 0; n < 5; n++) {
    const res = await world.fetch("https://mundo/orden", {
      body: JSON.stringify({
        order: { name: "Posta", op: "fundacion", province: landFor(n) },
        seat: seat(n),
      }),
      method: "POST",
    });
    const { towns } = await res.json();
    assert.deepEqual(towns[0].land, FIRST);
    assert.deepEqual(towns[0].levels, [1, 1, ...EMPTY]);
    assert.equal(Math.floor(towns[0].res[4]), 200);
    assert.equal(towns[0].carts, 0);
  }
});

test("Other towns get what the place gives, and work it", async (t) => {
  const [from, to] = clearings();
  const { alive } = await past(t, {
    factions: [2],
    rows: [
      [
        "town",
        town(1, ...from, {
          levels: [5, 3, 0, 0, 0, 10, 0, 0, 0, 0],
          res: new Array(4).fill(90_000),
          troops: [0, 0, 0, 1],
        }),
      ],
    ],
    world: NEW,
  });
  const { play } = await alive({ DOMINIOS_PRISA: "60000" });
  const ask = async (order) => {
    const { data, status } = await play(0, order);
    assert.equal(status, 200, `${JSON.stringify(order)} ${data.error}`);
    return data;
  };
  const wait = async (what) => {
    for (const end = Date.now() + 20_000; Date.now() < end; ) {
      const state = await ask({ op: "estado" });
      if (what(state)) {
        return state;
      }
      await sleep(50);
    }
    return assert.fail(`Waited too long for ${what}`);
  };
  await ask({
    kind: "fundar",
    name: "Pago Nuevo",
    op: "marchar",
    town: 1,
    x: to[0],
    y: to[1],
  });
  let state = await wait((s) => s.towns.length === 2);
  const [home, fresh] = state.towns;
  assert.equal(fresh.land.length, LOTS);
  for (const kind of fresh.land) {
    assert.ok(Number.isInteger(kind) && kind >= 0 && kind <= 4);
    assert.ok(rule(43, ...to, kind) > 0, `${kind} is possible there`);
  }
  const [told] = state.reports;
  assert.equal(told.kind, "fundar");
  assert.deepEqual(told.land, fresh.land);
  assert.deepEqual(fresh.levels, [1, 1, ...EMPTY]);

  // A second farm adds to the first one, and the hides also give meat.
  assert.deepEqual(home.land, FIRST);
  const yields = (r, ...levels) =>
    levels.reduce((n, level) => n + rule(3, r, level, 2, 1, 0), 0);
  // Their food goes by the hour, so it changes as they come.
  assert.equal(harvest(rule, home, rule(7, 5) * home.troops[3]), yields(0, 3));
  const zeal = ({ loyalty }) => rule(501, loyalty.value);
  assert.equal(home.rates[4], yields(4, 0) * zeal(home));
  for (const what of [10, 14]) {
    await ask({ op: "construir", town: 1, what });
  }
  const price = (kind, r) => rule(1, kind, 1, r);
  state = await wait((s) => !s.towns[0].jobs.length);
  assert.equal(state.towns[0].levels[10], 1);
  assert.equal(state.towns[0].levels[14], 1);
  const hides = yields(4, 1);
  assert.equal(state.towns[0].rates[4], hides * zeal(state.towns[0]));
  assert.equal(
    harvest(rule, state.towns[0]),
    yields(0, 3, 1) + Math.floor(hides * rule(48))
  );
  // Each lot costs what its work costs.
  for (const r of [1, 2, 3]) {
    assert.equal(state.towns[0].res[r], 90_000 - price(1, r) - price(10, r));
  }
  await ask({ op: "construir", town: 1, what: 15 });
  state = await wait((s) => !s.towns[0].jobs.length);
  assert.equal(state.towns[0].rates[4], yields(4, 1, 1) * zeal(state.towns[0]));
  assert.equal(
    (await play(0, { op: "construir", town: 1, what: 99 })).status,
    409
  );
});

/** A town with sixteen places and the posta, as they were before the outskirts,
 * and with whatever else is written over it. */
async function settled(t, changes) {
  const [at] = clearings();
  const { alive, write } = await past(t, {
    factions: [2],
    rows: [["town", town(1, ...at)]],
    world: NEW,
  });
  const first = await alive();
  await first.play(0, { op: "estado" });
  await first.close();
  await write([
    [
      `UPDATE town SET ${Object.keys(changes).map((k) => `${k}=?`)} WHERE id=1`,
      Object.values(changes).map((v) => JSON.stringify(v)),
    ],
  ]);
  return alive;
}

test("A town keeps its land and its works when the country gets wider", async (t) => {
  const land = [2, 2, 2, 2, 2, 3];
  const levels = [3, 1, 0, 0, 0, 5, 0, 0, 0, 0, 4, 3, 0, 0, 0, 2, 1];
  const alive = await settled(t, { land, levels });
  let world = await alive();
  let { data } = await world.play(0, { op: "estado" });
  const [mines] = data.towns;
  assert.deepEqual(mines.land.slice(0, 6), land);
  assert.equal(mines.land.length, LOTS);
  assert.deepEqual(mines.levels.slice(0, 17), levels);
  assert.ok(OUTER.every((n) => mines.levels[n] === 0));
  await world.close();
  // And it is the same land every time it wakes up.
  world = await alive();
  ({ data } = await world.play(0, { op: "estado" }));
  assert.deepEqual(data.towns[0].land, mines.land);
});

test("The outskirts open with the comandancia, one choice at a time", async (t) => {
  const levels = PLACES.map(() => 0);
  levels[0] = 3;
  levels[5] = 10;
  const alive = await settled(t, {
    land: FIRST,
    levels,
    res: new Array(5).fill(90_000),
  });
  const { play } = await alive({ DOMINIOS_PRISA: "60000" });
  const build = (what) => play(0, { op: "construir", town: 1, what });
  assert.equal(rule(300, 3), 1);
  assert.equal((await build(OUTER[0])).status, 200);
  // The place counts from the moment the work begins.
  const refused = await build(OUTER[1]);
  assert.equal(refused.status, 409);
  assert.ok(refused.data.error.includes("comandancia"));
  for (const nobody of [...PLACES.keys(), PLACES.length]) {
    if (PLACES[nobody]) {
      continue;
    }
    assert.equal((await build(nobody)).status, 409);
  }
  const end = Date.now() + 20_000;
  for (let busy = true; busy && Date.now() < end; await sleep(50)) {
    const { data } = await play(0, { op: "estado" });
    busy = data.towns[0].jobs.length > 0;
  }
  assert.equal((await build(OUTER[0])).status, 200, "what is there can grow");
});
