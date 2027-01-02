import assert from "node:assert/strict";
import test from "node:test";
import {
  all,
  CAZADOR,
  CORDOBA,
  GAUCHO,
  GRANADERO,
  groups,
  HOUR,
  host,
  MILITIA,
  near,
  open,
  plus,
  sum,
  town,
} from "./unidades.mjs";

// Soldiers of several caudillos who fight together, some only with common ones
// and others with units. What is left of all of them is shared out, and it has
// to be everybody: those who live, those in bed, those who gather again and the
// dead are as many as went in, and each one is still who he was.

const minus = (a, b) => a.map((n, k) => n - b[k]);
const inBed = (t) => all(t.herido.map((h) => h.troops));
const ROWS = [
  "UPDATE town SET calm=0, barred=0",
  "UPDATE player SET home=0, shield=0",
  `INSERT INTO alianza (a,b,since) VALUES ('persona-0','persona-2',${Date.now()})`,
];
const ended = (s) => s.reports.find((r) => r.sent && r.foeLeft);
/** Once nobody leads it, a battle is settled. */
async function settle({ edit, raw, wait }, n) {
  await wait((s) => s.battles?.length || ended(s), n);
  await edit(`UPDATE battle SET until=${Date.now()}`);
  const told = ended(await wait(ended, n));
  return { told, world: (await raw("respaldo")).data.tables };
}
/** Everybody is somewhere, by what both were told. */
function settled(before, alive, beds, { foe, foeLeft }) {
  const fell = minus(groups(foe), groups(foeLeft));
  assert.ok(sum(fell) > 3 && fell.every((n) => n >= 0), JSON.stringify(fell));
  assert.deepEqual(plus(alive, fell), before);
  const dead = minus(fell, beds);
  assert.ok(
    dead.every((n) => n >= 0),
    JSON.stringify([fell, beds])
  );
  assert.ok(sum(beds) > 0);
}

test("Whoever defends with others comes out of it with their own", async (t) => {
  // The owner has only common ones, one friend has units and the other has not.
  const held = host([40, 30, 10]);
  const friends = [
    host([8, 12, 5], { [CAZADOR]: 15, [MILITIA]: 30, [GAUCHO]: 7 }),
    host([20, 9, 0]),
  ];
  const [home, there, far] = [near(CORDOBA), near(CORDOBA, 7), near(5, 12)];
  const world = await open(t, {
    factions: [2, 4, 1],
    rows: [
      town(1, 0, home, host([90, 130, 60], { [GAUCHO]: 20 })),
      town(2, 1, there, held.slice(0, 5)),
      town(3, 2, far, [0, 0, 0, 0]),
    ],
  });
  await world.edit(
    ...ROWS.slice(0, 2),
    ...friends.map((troops) => [
      "INSERT INTO auxilio (town,owner,origin,troops,since,until,due) VALUES (2,'persona-2',3,?,?,0,?)",
      [JSON.stringify(troops), Date.now(), Date.now() + 48 * HOUR],
    ])
  );
  await world.ask({
    ...{ hero: false, kind: "ataque", op: "marchar", play: true, town: 1 },
    ...{ troops: [60, 30, 40], x: there[0], y: there[1] },
  });
  await world.hurry();
  const { told, world: now } = await settle(world, 1);
  // To whoever defends it is told from the side of who came.
  const before = all([held, ...friends]);
  assert.deepEqual(groups(told.foe), before);
  const inside = now.town.find((x) => x.id === 2).troops;
  settled(
    before,
    all([inside, ...now.auxilio.map((g) => g.troops)]),
    all(now.herido.filter((h) => h.town !== 1).map((h) => h.troops)),
    told
  );
});

test("Two who besiege share the cost of a way out", async (t) => {
  const camps = [
    host([90, 70, 10]),
    host([20, 40, 30], { [CAZADOR]: 25, [GRANADERO]: 20, [MILITIA]: 35 }),
  ];
  const [one, two] = [near(CORDOBA), near(CORDOBA, 9)];
  const there = near(CORDOBA, 6);
  const world = await open(t, {
    days: 9,
    factions: [2, 4, 1],
    rows: [
      town(1, 0, one, camps[0]),
      town(2, 1, there, host([60, 40, 20], { [GAUCHO]: 20 })),
      town(3, 2, two, camps[1]),
    ],
  });
  await world.edit(...ROWS);
  for (const [n, troops] of camps.entries()) {
    await world.ask(
      {
        ...{ hero: false, kind: "ataque", op: "marchar", play: false },
        ...{ sitio: { hace: "sitiar" }, town: n * 2 + 1, viveres: 6 },
        ...{ troops: troops.slice(0, 3), unidades: troops.slice(5) },
        ...{ x: there[0], y: there[1] },
      },
      "",
      n * 2
    );
  }
  await world.hurry();
  await world.wait((s) => s.cercos?.[0]?.camps.length === 2);
  const campOf = (t_) => all(t_.campamento.map((c) => c.troops));
  const before = campOf((await world.raw("respaldo")).data.tables);
  assert.ok(sum(before) >= sum(all(camps)) - 2);
  await world.ask(
    {
      ...{ op: "cerco", que: "salir", town: 2, troops: [60, 40, 40] },
      unidades: host([0, 0, 0], { [GAUCHO]: 20 }).slice(5),
    },
    "",
    1
  );
  const { told, world: now } = await settle(world, 1);
  assert.ok(!told.won);
  const beds = now.herido.filter((h) => h.town !== 2).map((h) => h.troops);
  settled(before, campOf(now), all(beds), told);
  assert.ok(sum(inBed(now)) >= sum(all(beds)));
});

test("Soldiers lent to a camp storm with it, and each gets their own back", async (t) => {
  const camps = [
    host([90, 70, 10], { [GAUCHO]: 12 }),
    host([20, 40, 30], { [CAZADOR]: 25, [GRANADERO]: 20, [MILITIA]: 35 }),
  ];
  const [one, two] = [near(CORDOBA), near(CORDOBA, 9)];
  const there = near(CORDOBA, 6);
  const world = await open(t, {
    days: 9,
    factions: [2, 4, 1],
    rows: [
      town(1, 0, one, camps[0]),
      town(2, 1, there, host([40, 30, 10], { [GAUCHO]: 20 })),
      town(3, 2, two, camps[1]),
    ],
  });
  await world.edit(...ROWS);
  const errands = [{ hace: "sitiar" }, { a: "Persona0", hace: "reforzar" }];
  for (const [n, troops] of camps.entries()) {
    await world.ask(
      {
        ...{ hero: false, kind: "ataque", op: "marchar", play: false },
        ...{ sitio: errands[n], town: n * 2 + 1, viveres: 6 },
        ...{ troops: troops.slice(0, 3), unidades: troops.slice(5) },
        ...{ x: there[0], y: there[1] },
      },
      "",
      n * 2
    );
    await world.hurry();
    await world.wait((s) => s.cercos?.[0]?.camps.length === n + 1, n * 2);
  }
  const tables = async () => (await world.raw("respaldo")).data.tables;
  const campsOf = (db) =>
    [1, 3].map((town_) =>
      all(db.campamento.filter((c) => c.origin === town_).map((c) => c.troops))
    );
  const before = campsOf(await tables());
  assert.deepEqual(before, camps.map(groups));
  const [{ id }] = (await world.look()).cercos[0].camps.filter((c) => c.mio);
  await world.ask({ camp: id, op: "cerco", que: "asaltar" });
  const { told, world: now } = await settle(world, 0);
  // What both were told is of all of them.
  const fell = minus(groups(told.sent), groups(told.left));
  assert.deepEqual(groups(told.sent), plus(...before));
  const after = campsOf(now);
  assert.deepEqual(plus(...after, fell), plus(...before));
  for (const [n, home] of [1, 3].entries()) {
    const lost = minus(before[n], after[n]);
    const beds = all(
      now.herido.filter((h) => h.town === home).map((h) => h.troops)
    );
    assert.ok(sum(lost) > 3, JSON.stringify(lost));
    assert.ok(sum(beds) > 0, "some of them are in bed in their own town");
    assert.ok(
      minus(lost, beds).every((k) => k >= 0),
      JSON.stringify([lost, beds])
    );
  }
  assert.ok((await world.look(2)).reports.some((r) => r.sent && r.side === 0));
});
