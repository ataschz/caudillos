import assert from "node:assert/strict";
import test from "node:test";
import { dry, landed, past, rules } from "./past.mjs";

const NEW = "virreinato-2";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const rule = await rules();
const PLENTY = 5000;
const HIDES = 5000;
// Markets of level 3, except one, at known distances from the first.
const REACH = rule(49, 3, 0);
const FRIENDS = rule(49, 3, 1);
const CARTS = rule(21, 3);

/** A row of cells where people can live, so distances are easy to tell. */
function row(...distances) {
  for (let y = 60; y < 180; y++) {
    for (let x = 30; x < 80; x++) {
      if (
        distances.every((d) => rule(24, x + d, y)) &&
        dry(rule, x, y, Math.max(...distances))
      ) {
        return distances.map((d) => [x + d, y]);
      }
    }
  }
  return assert.fail("There is no such place");
}

/** Nobody grows: their stores are small and overflowing. */
const town = (id, owner, [x, y], market = 3, more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [3, 1, 0, 0, 0, 0, 0, 0, 0, market],
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: new Array(5).fill(PLENTY),
    rest: 0,
    troops: [0, 0, 0, 0],
    x,
    y,
    ...more,
  },
];

async function open(t, factions, rows, haste) {
  const { alive, write } = await past(t, { factions, rows, world: NEW });
  const pace = { DOMINIOS_PRISA: String(haste) };
  let world = await alive(pace);
  const raw = (...order) => world.ask(...order);
  const ask = async (n, order, refused) => {
    const { data, status } = await world.play(n, order);
    if (refused) {
      assert.equal(status, 409, JSON.stringify(order));
      assert.ok(data.error.includes(refused), data.error);
    } else {
      assert.equal(status, 200, `${JSON.stringify(order)} ${data.error}`);
    }
    return data;
  };
  const look = (n) => ask(n, { op: "estado" });
  const wait = async (n, what) => {
    for (const end = Date.now() + 15_000; Date.now() < end; ) {
      const state = await look(n);
      if (what(state)) {
        return state;
      }
      await sleep(50);
    }
    return assert.fail(`Waited too long for ${what}`);
  };
  /** Every load gets to where it is going, whatever the clock says, and so does
   * whoever turns round there. */
  const arrive = async (n) => {
    for (let trip = 0; trip < 3; trip++) {
      await world.close();
      await write([[landed(), []]]);
      world = await alive(pace);
      const state = await look(n);
      if (!(state.incoming.length || state.marches.length)) {
        return state;
      }
    }
    return assert.fail("Somebody is still on the road");
  };
  const annals = async () => {
    const { data } = await raw("censo", { since: "2000-01-01" });
    return Object.fromEntries(data.annals.map((a) => [a.what, a.n]));
  };
  return { annals, arrive, ask, look, raw, wait };
}
/** Wood for hides, unless told otherwise. */
const offer = (from, more = {}) => ({
  ask: 4,
  asked: 200,
  give: 1,
  given: 300,
  op: "ofrecer",
  town: from,
  ...more,
});

test("Two caudillos trade", async (t) => {
  const near = Math.floor(REACH);
  const far = Math.floor(FRIENDS);
  assert.ok(far > near);
  const [a, b, c] = row(0, near, far);
  // 0 and 2 share a faction. 1 has another one and a small market besides.
  const { annals, arrive, ask, look, raw } = await open(
    t,
    [2, 3, 2],
    [
      town(1, 0, a),
      town(2, 1, b),
      town(3, 2, c),
      town(4, 1, [a[0], a[1] + 3], 2),
      // Its store never holds more than 900.
      town(5, 0, [a[0], a[1] - 3], 3, { res: [PLENTY, 0, 0, 0, 0] }),
      // From here the town of a friend is in sight.
      town(6, 0, [c[0], c[1] - 3], 0),
    ],
    1
  );

  // What cannot be offered.
  await ask(1, offer(1), "no es tuyo");
  await ask(1, offer(4), "nivel 3");
  for (const wrong of [
    { give: 4 },
    { give: 14 },
    { ask: -1 },
    { given: 0 },
    { given: 1.5 },
    { asked: "200" },
    { asked: null },
  ]) {
    await ask(0, offer(1, wrong), "Elegí qué");
  }
  await ask(0, offer(1, { asked: 149 }), "a uno");
  await ask(0, offer(1, { asked: 601 }), "a uno");
  await ask(0, offer(1, { asked: CARTS, given: CARTS + 1 }), "carretas");
  await ask(0, offer(5, { asked: 1000, given: 1000 }), "alcanzan");
  await ask(0, offer(1, { to: 1 }), "otro caudillo");
  await ask(0, offer(1, { to: 999 }), "otro caudillo");
  await ask(0, offer(1, { to: 4 }), "nivel 3");

  // In the open. The goods leave the store and wait in the carts.
  let state = await ask(0, offer(1));
  assert.deepEqual(state.towns[0].res, [
    PLENTY,
    PLENTY - 300,
    PLENTY,
    PLENTY,
    HIDES,
  ]);
  assert.equal(state.towns[0].carts, CARTS - 300);
  const [mine] = state.offers;
  const seen = {
    ask: 4,
    asked: 200,
    faction: 2,
    far: 0,
    give: 1,
    given: 300,
    id: mine.id,
    name: "Pueblo 1",
    to: 0,
    town: 1,
    until: mine.until,
    user: "Persona0",
    x: a[0],
    y: a[1],
  };
  assert.deepEqual(mine, { ...seen, mine: true, takers: [] });
  assert.equal(mine.until - state.now, 48 * 3_600_000);
  // The small market of the same person does not count.
  assert.deepEqual((await look(1)).offers, [
    { ...seen, mine: false, takers: [2] },
  ]);
  assert.deepEqual(
    (await look(2)).offers[0].takers,
    [3],
    "friends reach farther"
  );

  const take = (from, id = mine.id) => ({
    offer: id,
    op: "aceptar",
    town: from,
  });
  await ask(0, take(1), "es tuyo");
  await ask(1, take(4), "nivel 3");
  await ask(1, take(2, 999), "ya no está");
  await ask(1, take(2, "1"), "ya no está");
  await ask(1, { offer: mine.id, op: "retirar" }, "no es tuyo");

  // Both loads cross on the road, and each one sees the other coming.
  state = await ask(1, take(2));
  assert.deepEqual(state.offers, []);
  assert.deepEqual(state.towns[0].res, [
    PLENTY,
    PLENTY,
    PLENTY,
    PLENTY,
    HIDES - 200,
  ]);
  assert.equal(state.towns[0].carts, CARTS - 200);
  assert.equal(state.marches[0].kind, "venta");
  assert.deepEqual(state.marches[0].loot, [0, 0, 0, 0, 200]);
  assert.equal(state.marches[0].to, "Pueblo 1");
  const [load] = state.incoming;
  assert.deepEqual(load.loot, [0, 300, 0, 0, 0]);
  assert.deepEqual(
    [load.user, load.from, load.town],
    ["Persona0", "Pueblo 1", 2]
  );
  assert.deepEqual([load.fx, load.fy, load.x, load.y], [...a, ...b]);
  assert.deepEqual(state.threats, []);
  await ask(1, take(2), "ya no está");
  const other = await look(0);
  assert.equal(other.towns[0].carts, CARTS - 300);
  assert.deepEqual(other.incoming[0].loot, [0, 0, 0, 0, 200]);
  await ask(
    0,
    { march: other.marches[0].id, op: "volver" },
    "acordado con otro"
  );

  // Delivered on both sides, over the limit of the store if need be.
  state = await arrive(0);
  assert.deepEqual(state.towns[0].res, [
    PLENTY,
    PLENTY - 300,
    PLENTY,
    PLENTY,
    HIDES + 200,
  ]);
  assert.equal(state.towns[0].carts, CARTS);
  const { at: _, id: __, seen: ___, ...told } = state.reports[0];
  assert.deepEqual(told, {
    kind: "venta",
    loot: [0, 0, 0, 0, 200],
    place: "Pueblo 1",
    user: "Persona1",
  });
  state = await look(1);
  assert.deepEqual(state.towns[0].res, [
    PLENTY,
    PLENTY + 300,
    PLENTY,
    PLENTY,
    HIDES - 200,
  ]);
  assert.equal(state.reports[0].kind, "venta");

  // Straight to somebody. Nobody else sees it.
  await ask(0, offer(1, { to: 3 }));
  assert.deepEqual((await look(1)).offers, []);
  state = await look(2);
  const [direct] = state.offers;
  assert.deepEqual([direct.to, direct.takers], [3, [3]]);
  const [news] = state.reports;
  assert.deepEqual(
    [news.kind, news.place, news.user, news.from, news.terms],
    ["oferta", "Pueblo 3", "Persona0", "Pueblo 1", [1, 300, 4, 200]]
  );
  await ask(1, take(2, direct.id), "otro pueblo");

  // Taking it back is quiet and gives everything back.
  const before = (await look(0)).towns[0].res[1];
  state = await ask(0, { offer: direct.id, op: "retirar" });
  assert.equal(state.towns[0].res[1], before + 300);
  assert.equal(state.towns[0].carts, CARTS);
  assert.ok(!state.reports.some((r) => r.kind === "vencida"));
  await ask(0, { offer: direct.id, op: "retirar" }, "ya no está");

  // Five at a time.
  for (let n = 0; n < 5; n++) {
    await ask(0, offer(1, { asked: 10, given: 10 }));
  }
  await ask(0, offer(1, { asked: 10, given: 10 }), "ya tiene 5");

  // Looking at a market full of offers is as cheap as at an empty one.
  await look(1);
  const { reads } = (await raw("consumo")).data;
  await look(1);
  const spent = (await raw("consumo")).data.reads - reads;
  t.diagnostic(`${spent} rows`);
  assert.ok(spent < 50, `${spent} rows`);

  // A page from before the hides still sends four goods.
  const send = (goods) => ({ goods, op: "enviar", to: 5, town: 1 });
  await ask(0, send([1, 2, 3]), "cuánto mandar");
  await ask(0, send([0, 0, 0, 0, 0, 1]), "cuánto mandar");
  state = await ask(0, send([0, 10, 0, 0]));
  assert.deepEqual(state.marches[0].loot, [0, 10, 0, 0, 0]);

  const seenByFate = await annals();
  assert.equal(seenByFate["trato:cerrado"], 1);
  assert.ok(seenByFate.oferta >= 7);
  assert.ok(!Object.keys(seenByFate).some((k) => k.startsWith("evento:")));
});

test("Offers only for one's own faction", async (t) => {
  const far = Math.floor(FRIENDS);
  const [a, b, c, d] = row(0, 3, far, far + 3);
  // 0, 2 and 3 share a faction, and the last one is too far away. 1 lives next
  // to whoever offers, but has another one.
  const { ask, look, raw } = await open(
    t,
    [2, 3, 2, 2],
    [town(1, 0, a), town(2, 1, b), town(3, 2, c), town(4, 3, d)],
    1
  );
  const levels = async () =>
    (await raw("respaldo")).data.tables.happening.map((h) => h.level);
  const take = (from, id) => ({ offer: id, op: "aceptar", town: from });

  // Nothing strange passes for an offer to anybody.
  for (const to of [-2, -1.5, 0.5, "-1", "0", "", null, false, true, [-1]]) {
    await ask(0, offer(1, { to }), "otro caudillo");
  }
  assert.deepEqual(await levels(), []);

  let state = await ask(0, offer(1, { to: -1 }));
  const [mine] = state.offers;
  assert.deepEqual([mine.to, mine.mine, mine.takers], [-1, true, []]);
  assert.equal(state.towns[0].res[1], PLENTY - 300);
  assert.equal(state.towns[0].carts, CARTS - 300);

  // Friends see it from twice as far, though not where it is.
  state = await look(2);
  const [seen] = state.offers;
  assert.deepEqual([seen.id, seen.to, seen.takers], [mine.id, -1, [3]]);
  assert.deepEqual([seen.town, seen.x, seen.y], [0, null, null]);
  assert.ok(seen.far > REACH);
  assert.deepEqual(state.reports, [], "nobody is told");
  assert.deepEqual((await look(3)).offers, []);
  await ask(3, take(4, mine.id), "lejos");

  // The neighbour neither sees it nor takes it, and learns nothing of it.
  state = await look(1);
  assert.deepEqual([state.offers, state.reports], [[], []]);
  await ask(1, take(2, mine.id), "solo para otra facción");
  state = await look(1);
  assert.deepEqual(state.towns[0].res, new Array(5).fill(PLENTY));
  assert.equal(state.towns[0].carts, CARTS);

  // A friend does.
  state = await ask(2, take(3, mine.id));
  assert.deepEqual(state.offers, []);
  assert.deepEqual(state.marches[0].loot, [0, 0, 0, 0, 200]);
  assert.deepEqual(state.incoming[0].loot, [0, 300, 0, 0, 0]);
  assert.deepEqual((await look(0)).offers, []);

  // Taking it back.
  state = await ask(0, offer(1, { asked: 100, given: 100, to: -1 }));
  const left = state.towns[0].res[1];
  await ask(2, { offer: state.offers[0].id, op: "retirar" }, "no es tuyo");
  state = await ask(0, { offer: state.offers[0].id, op: "retirar" });
  assert.equal(state.towns[0].res[1], left + 100);
  assert.deepEqual((await look(2)).offers, []);

  // The others are kept as always, and each one is for whom it was.
  await ask(0, offer(1, { asked: 10, given: 10 }));
  await ask(0, offer(1, { asked: 10, given: 10, to: 0 }));
  await ask(0, offer(1, { asked: 10, given: 10, to: 2 }));
  await ask(0, offer(1, { asked: 10, given: 10, to: -1 }));
  assert.deepEqual(await levels(), [0, 0, 2, -1]);
  const [open1, , direct] = (await look(1)).offers;
  assert.deepEqual(
    (await look(1)).offers.map((o) => o.to),
    [0, 0, 2]
  );
  assert.deepEqual(
    (await look(2)).offers.map((o) => o.to),
    [0, 0, -1]
  );
  await ask(2, take(3, direct.id), "otro pueblo");
  await ask(1, take(2, open1.id));
  await ask(1, take(2, direct.id));

  // Somebody else leaving does not touch it.
  assert.equal((await raw("olvidar", { id: "persona-1" })).status, 200);
  assert.deepEqual(await levels(), [0, -1]);
});

test("Somebody who is not a friend and lives far away sees nothing", async (t) => {
  const [a, b] = row(0, Math.floor(REACH) + 1);
  const { ask, look } = await open(
    t,
    [2, 3],
    [town(1, 0, a), town(2, 1, b)],
    1
  );
  const [{ id }] = (await ask(0, offer(1))).offers;
  assert.deepEqual((await look(1)).offers, []);
  await ask(1, { offer: id, op: "aceptar", town: 2 }, "lejos");
  await ask(0, offer(1, { to: 2 }), "lejos");
});

test("Offers that nobody takes come back", async (t) => {
  const [a, b] = row(0, 3);
  const { ask, wait } = await open(
    t,
    [2, 3],
    [town(1, 0, a), town(2, 1, b)],
    90_000
  );
  for (const [n, to] of [0, -1].entries()) {
    await ask(0, offer(1, { to }));
    const state = await wait(0, (s) => !s.offers.length);
    assert.deepEqual(state.towns[0].res, new Array(5).fill(PLENTY));
    assert.equal(state.towns[0].carts, CARTS);
    assert.equal(state.reports.length, n + 1);
    const [told] = state.reports;
    assert.deepEqual(
      [told.kind, told.place, told.loot],
      ["vencida", "Pueblo 1", [0, 300, 0, 0, 0]]
    );
  }
});

test("Somebody leaves in the middle of their deals", async (t) => {
  const [a, b, c] = row(0, 3, 6);
  const { arrive, ask, look, raw } = await open(
    t,
    [2, 3, 4],
    [town(1, 0, a), town(2, 1, b), town(3, 2, c)],
    1
  );
  const [{ id }] = (await ask(0, offer(1))).offers;
  await ask(1, { offer: id, op: "aceptar", town: 2 });
  await ask(0, offer(1, { to: 2 }));
  await ask(1, offer(2));
  await ask(1, offer(2, { to: 3 }));
  assert.equal((await look(2)).offers.length, 2);
  assert.equal((await raw("olvidar", { id: "persona-1" })).status, 200);
  assert.deepEqual((await look(2)).offers, []);

  // What was meant for them came back. What they had sold is still coming.
  let state = await look(0);
  assert.deepEqual(state.offers, []);
  assert.equal(state.reports[0].kind, "vencida");
  assert.equal(state.towns[0].res[1], PLENTY - 300);
  assert.equal(state.incoming[0].user, "Persona1");
  // And what was on its way to them turns round.
  state = await arrive(0);
  assert.deepEqual(state.towns[0].res, [
    PLENTY,
    PLENTY,
    PLENTY,
    PLENTY,
    HIDES + 200,
  ]);
  assert.equal(state.towns[0].carts, CARTS);
  const kinds = state.reports.map((r) => r.kind);
  assert.deepEqual(kinds, ["comercio", "venta", "vencida"]);
  const { data } = await raw("respaldo");
  assert.deepEqual([data.tables.happening, data.tables.march], [[], []]);
});

test("A city that falls keeps what it was offering", async (t) => {
  const city = 3;
  const place = [rule(22, city, 0), rule(22, city, 1)];
  const spot = [2, 3, 4]
    .flatMap((d) => [
      [place[0] + d, place[1]],
      [place[0] - d, place[1]],
      [place[0], place[1] + d],
      [place[0], place[1] - d],
    ])
    .find(([x, y]) => rule(24, x, y));
  assert.ok(spot);
  const { ask, look, raw, wait } = await open(
    t,
    [2, 3],
    [
      town(1, 0, place, 3, { city }),
      town(2, 1, spot, 3, { troops: [50, 20, 10, 0] }),
    ],
    6000
  );
  await ask(0, offer(1));
  await ask(0, offer(1, { to: 2 }));
  assert.equal((await look(1)).offers.length, 2);
  await ask(1, {
    kind: "ataque",
    op: "marchar",
    town: 2,
    troops: [50, 20, 10],
    x: place[0],
    y: place[1],
  });
  const state = await wait(1, (s) => s.towns.length === 2);
  const won = state.towns.find((x) => x.city === city);
  const [, wood, gold, ...rest] = won.res;
  assert.deepEqual([wood, ...rest], [PLENTY, PLENTY, HIDES]);
  // Whoever took it has to pay them from the first day.
  assert.ok(gold <= PLENTY && gold > PLENTY / 2, gold);
  assert.equal(won.carts, CARTS);
  assert.deepEqual(state.offers, []);
  const { data } = await raw("respaldo");
  assert.deepEqual(data.tables.happening, []);
});
