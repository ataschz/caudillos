import assert from "node:assert/strict";
import { test } from "node:test";
import { besiege, open, PLACES, RICH, still, told, town } from "./cerco.mjs";

// What the carts of a town carry when they come home and find it closed: it goes
// to another town of theirs, or it stays with those outside. It is never lost,
// and its owner is told either way.

const GOLD = 777;
const LOAD = [0, 0, 0, 0, GOLD];
/** Carts of the second one that get to a town right now. */
const carts = (id, trip = {}) => [
  "INSERT INTO march (owner,kind,origin,x,y,fx,fy,troops,hero,loot,depart,arrive,play,name,trip) VALUES ('persona-1','comercio',?1,?2,?3,?2,?3,'[0,0,0,0,0]',0,?4,?5,?5,0,'',?6)",
  [
    id,
    ...PLACES[id - 1],
    JSON.stringify(LOAD),
    Date.now(),
    JSON.stringify(trip),
  ],
];
const gold = (state, id) => state.towns.find((x) => x.id === id).res[4];

test("Carts that find their town closed go to another one, or are caught", async (t) => {
  const { ask, edit, until } = await open(t, {
    rows: [
      town(1, 0, [600, 0, 0, 0], RICH),
      town(2, 1, [30, 0, 0, 0], RICH),
      town(3, 1, [30, 0, 0, 0], RICH),
    ],
  });
  const close = async (id, held) => {
    await ask(0, besiege(id, [280, 0, 0]));
    await until(1, (s) => s.cercos.filter((c) => c.cerrado).length === held);
  };
  await close(2, 1);
  const before = gold(await ask(1), 3);
  await edit(still(2, 90), "DELETE FROM report", carts(2));
  const sent = await until(1, (s) => told(s, "desviados"));
  const { loot, to } = told(sent, "desviados");
  assert.deepEqual([loot.slice(0, 5), to], [LOAD, "Pueblo 3"]);
  const home = await until(1, (s) => !s.marches.length);
  assert.ok(gold(home, 3) >= before + GOLD - 1, `${before} ${gold(home, 3)}`);
  assert.equal(told(await ask(0), "captura"), undefined);
  // There is no other town to go to.
  await close(3, 2);
  await edit(still(2, 90), still(3, 90), "DELETE FROM report", carts(2));
  const lost = await until(1, (s) => told(s, "capturado"));
  assert.deepEqual(told(lost, "capturado").loot.slice(0, 5), LOAD);
  assert.deepEqual(lost.marches, []);
  const caught = await ask(0);
  assert.deepEqual(told(caught, "captura").loot.slice(0, 5), LOAD);
  const camp = caught.cercos.find((c) => c.town === 2).camps[0];
  assert.deepEqual(camp.loot.slice(0, 5), LOAD);
});

test("Carts that go on to another town pay at a pass, and those that go back do not", async (t) => {
  const { ask, edit, until } = await open(t, {
    rows: [
      town(1, 0, [600, 0, 0, 0], RICH),
      town(2, 1, [30, 0, 0, 0], RICH),
      town(3, 1, [30, 0, 0, 0], RICH),
    ],
    since: new Date(Date.now() - 864e6).toISOString(),
  });
  // Somebody charges halfway between the two towns.
  const way = await ask(1, {
    goods: [10, 0, 0, 0, 0],
    op: "enviar",
    to: 3,
    town: 2,
  });
  const { route } = way.marches[0];
  const n = route.findIndex((share, k) => k % 3 === 2 && share > 4000);
  const rest = [10, 10];
  const rules = { faction: 3, friends: rest, named: {}, rest, since: 0 };
  const now = Date.now();
  await edit([
    "INSERT INTO post (owner,town,kind,name,x,y,troops,food,at,refill,warned,due,rules) VALUES ('persona-0',1,2,'El Cobro',?,?,'[5,0,0]',90000,?,0,0,?,?)",
    [route[n - 2], route[n - 1], now, now + 9e7, JSON.stringify(rules)],
  ]);
  await ask(0, besiege(2, [280, 0, 0]));
  await until(1, (s) => s.cercos.some((c) => c.cerrado));
  for (const [origin, left] of [
    [2, Math.ceil(GOLD * 0.9)],
    [3, GOLD],
  ]) {
    await edit(
      still(2, 90),
      "DELETE FROM report",
      carts(2),
      `UPDATE march SET origin=${origin} WHERE kind='comercio'`
    );
    const home = await until(
      1,
      (s) => told(s, "desviados") && !s.marches.length
    );
    const paid = home.reports.filter((r) => r.kind === "peaje");
    const toll = paid
      .flatMap((r) => r.tolls)
      .reduce((a, b) => a + b.loot[4], 0);
    assert.equal(GOLD - toll, left, `${origin}`);
  }
});
