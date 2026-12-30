import assert from "node:assert/strict";
import test from "node:test";
import { past, rules } from "./past.mjs";

const HOUR = 3_600_000;
const rule = await rules();
const land = (x, y) => rule(13, x, y) % 32;
/** Free cells of two provinces where nobody lives close by. */
function* clearings(province) {
  for (let y = 20; y < 240; y++) {
    for (let x = 20; x < 200; x++) {
      const isFree = rule(24, x, y) && !rule(90, x, y);
      if (land(x, y) === province && isFree) {
        yield [x, y];
      }
    }
  }
}
const [OLD] = clearings(1);
const AWAY = [...clearings(12)];
const NEW = AWAY[40];
const FRIEND = AWAY.find(([x]) => Math.abs(x - NEW[0]) > 5);
const LEVELS = [6, 2, 3, 2, 1, 8, 4, 1, 1, 6, 1, 1, 0, 0, 0, 0, 2];

const town = (id, owner, [x, y], more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: LEVELS.slice(0, 10),
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: new Array(5).fill(3000),
    rest: 0,
    troops: [9, 4, 2, 0],
    x,
    y,
    ...more,
  },
];
const march = (id, owner, kind, origin, from, to, more = {}) => {
  const row = {
    arrive: Date.now() + HOUR,
    depart: Date.now() - HOUR,
    fx: from[0],
    fy: from[1],
    hero: 0,
    id,
    kind,
    loot: [0, 0, 0, 0, 0],
    name: "",
    origin,
    owner: `persona-${owner}`,
    play: 0,
    trip: { route: [...from, 0, ...to, 10_000], side: 2 + owner },
    troops: [0, 0, 0, 0, 0],
    x: to[0],
    y: to[1],
    ...more,
  };
  const values = Object.values(row).map((v) =>
    v && typeof v === "object" ? JSON.stringify(v) : v
  );
  return [
    `INSERT INTO march (${Object.keys(row)}) VALUES (${values.map(() => "?")})`,
    values,
  ];
};

async function open(t) {
  const { alive, write } = await past(t, {
    factions: [2, 3],
    rows: [town(1, 0, OLD), town(2, 1, FRIEND)],
    world: "virreinato-2",
  });
  let world = await alive();
  await world.play(0, { op: "estado" });
  const edit = async (...queries) => {
    await world.close();
    await write(queries.map((q) => (Array.isArray(q) ? q : [q, []])));
    world = await alive();
  };
  const look = async (n = 0) =>
    (await world.play(n, { mapa: true, op: "estado" })).data;
  const move = async (more = {}) =>
    (
      await world.ask("trasladar", {
        from: OLD,
        look: false,
        name: "Pueblo 1",
        to: NEW,
        user: "Persona0",
        ...more,
      })
    ).data;
  const rows = async (table) =>
    (await world.ask("respaldo")).data.tables[table];
  return { edit, look, move, rows, world: () => world };
}
const near = (a, b, by) => assert.ok(Math.abs(a - b) <= by, `${a} ${b}`);

test("A town is taken somewhere else with all it has, once, and back", async (t) => {
  const { edit, look, move, rows } = await open(t);
  const [first] = await rows("town").then((all) =>
    all.filter((r) => r.id === 1)
  );
  await edit([
    "UPDATE town SET dug=? WHERE id=1",
    [JSON.stringify({ 3: [0.6, 0], 4: [0.8, 1, true] })],
  ]);
  const before = (await look()).towns[0];
  assert.deepEqual([before.x, before.y], OLD);
  // Only looking changes nothing.
  const seen = await move({ look: true });
  assert.equal(seen.state, "listo", JSON.stringify(seen.why));
  assert.deepEqual((await look()).towns[0].x, OLD[0]);

  const told = await move();
  assert.equal(told.state, "hecho");
  assert.deepEqual([told.from, told.to, told.town.cell], [OLD, NEW, NEW]);
  const state = await look();
  const [after] = state.towns;
  assert.deepEqual([after.x, after.y], NEW);
  for (const what of ["id", "name", "land", "levels", "troops", "riders"]) {
    assert.deepEqual(after[what], before[what], what);
  }
  for (const [r, n] of after.res.entries()) {
    near(n, before.res[r], 5);
  }
  near(after.people, before.people, 1);
  // Relocation preserves wear even on richer ground.
  assert.ok(Object.keys(before.minas).length);
  for (const [n, [wear]] of Object.entries(before.minas)) {
    assert.notEqual(rule(397, ...OLD, n), rule(397, ...NEW, n));
    near(after.minas[n][0], wear, 0.000_01);
  }
  const [row] = (await rows("town")).filter((r) => r.id === 1);
  assert.equal(row.warm, first.warm);
  assert.equal(row.calm, first.calm);
  // Nobody is where it was.
  assert.equal(
    (await rows("town")).some((r) => r.x === OLD[0] && r.y === OLD[1]),
    false
  );

  // Asked again it is already there.
  const once = await rows("town");
  assert.equal((await move()).state, "ya");
  assert.deepEqual(await rows("town"), once);
  // And it can go back.
  const back = await move({ from: NEW, to: OLD });
  assert.equal(back.state, "hecho");
  const home = (await look()).towns[0];
  assert.deepEqual([home.x, home.y], OLD);
  for (const [n, [wear]] of Object.entries(before.minas)) {
    near(home.minas[n][0], wear, 0.000_01);
  }
  await edit();
  assert.deepEqual((await look()).towns[0].y, OLD[1]);
});

test("What was on its way arrives when it was going to", async (t) => {
  const { edit, look, move, rows } = await open(t);
  const load = [100, 200, 0, 0, 0];
  const spot = [OLD[0] + 9, OLD[1] + 4];
  const mail = { trip: { mail: true, route: [...OLD, 0, ...OLD, 10_000] } };
  await edit(
    "UPDATE town SET riders=2 WHERE id=1",
    march(1, 0, "vuelta", 1, spot, OLD, {
      loot: load,
      troops: [3, 0, 1, 0, 0],
    }),
    march(2, 1, "venta", 2, FRIEND, OLD, { loot: load }),
    march(3, 0, "comercio", 0, spot, OLD, { loot: load }),
    march(4, 0, "chasqui", 1, OLD, spot, mail),
    march(5, 0, "venta", 1, OLD, FRIEND, { loot: load }),
    march(6, 1, "chasqui", 2, FRIEND, OLD),
    // An outpost that lets nobody through, on every road to the new place.
    [
      "INSERT INTO post (owner,kind,x,y,name,town,troops,food,at,due,warned,refill,rules) VALUES ('persona-1',2,?,?,'El Cerrojo',2,'[10,0,0]',2000,?,?,0,0,?)",
      [
        NEW[0] + 3,
        NEW[1],
        Date.now(),
        Date.now() + 90 * HOUR,
        JSON.stringify({
          friends: [-1, -1],
          named: {},
          rest: [-1, -1],
          since: 0,
        }),
      ],
    ],
    [
      "INSERT INTO happening (id,kind,owner,town,province,x,y,level,terms,since,until) VALUES (900,'trato','persona-0',1,0,?,?,1,'[0,10,1,10]',0,?), (901,'oferta','persona-0',1,0,?,?,0,'[0,10,1,10]',0,?)",
      [...spot, Date.now() + 9 * HOUR, ...OLD, Date.now() + 9 * HOUR],
    ],
    [
      "UPDATE known SET data=json_set(data,?,json(?)) WHERE owner='persona-1'",
      [
        `$.towns."${OLD}"`,
        JSON.stringify({
          at: 5,
          what: [1, ...OLD, 0, 2, "Pueblo 1", "Persona0", 9, 0],
        }),
      ],
    ]
  );
  const before = await look();
  const roads = await rows("march");
  const told = await move();
  assert.equal(told.state, "hecho", JSON.stringify(told.why));
  const now = await rows("march");
  assert.equal(now.length, roads.length);
  for (const { arrive, depart, id, kind, loot, troops, trip, x, y } of now) {
    const was = roads.find((r) => r.id === id);
    assert.deepEqual(
      [arrive, depart, loot, troops],
      [was.arrive, was.depart, was.loot, was.troops]
    );
    const goesHome = [1, 2, 3].includes(id);
    assert.deepEqual([x, y], goesHome ? NEW : [was.x, was.y], kind);
    const { mail: again, route } = JSON.parse(trip);
    assert.equal(again, undefined);
    if (goesHome) {
      assert.deepEqual(route.slice(-3), [...NEW, 10_000]);
    }
  }
  // The smugglers wait close to it, and the offer is where the market is.
  const deals = await rows("happening");
  const deal = deals.find((d) => d.id === 900);
  assert.ok(Math.hypot(deal.x - NEW[0], deal.y - NEW[1]) < 10);
  const offer = deals.find((d) => d.id === 901);
  assert.deepEqual([offer.x, offer.y], NEW);
  // Nobody believes that it is still there, nor is told where it went.
  const theirs = JSON.parse(
    (await rows("known")).find((k) => k.owner === "persona-1").data
  );
  assert.equal(theirs.towns[String(OLD)], undefined);
  assert.equal(theirs.towns[String(NEW)], undefined);

  // They all arrive: nothing is lost on the way.
  await edit("UPDATE march SET depart=depart-7200000, arrive=arrive-7200000");
  const after = await look();
  const [a, b] = [before.towns[0], after.towns[0]];
  assert.deepEqual(
    b.troops,
    a.troops.map((n, k) => n + [3, 0, 1, 0, 0][k])
  );
  near(b.res[1] - a.res[1], 600, 10);
  assert.equal(after.marches.length, 0);
  assert.equal(after.riders, 2);
  near((await look(1)).towns[0].res[1] - 3000, 200, 10);
});

test("It waits for whatever has to end, and never goes where it cannot", async (t) => {
  const { edit, look, move } = await open(t);
  assert.deepEqual((await move({ name: "Otro" })).why, ["pueblo"]);
  assert.deepEqual((await move({ user: "Persona1" })).why, ["pueblo"]);
  assert.deepEqual((await move({ from: FRIEND })).why, ["pueblo"]);
  for (const to of [FRIEND, [FRIEND[0] + 1, FRIEND[1]], [0, 0], [-1, 9]]) {
    const { state, why } = await move({ to });
    assert.deepEqual([state, why[0]], ["no", "lugar"], String(to));
  }
  await edit(
    march(1, 1, "ataque", 2, FRIEND, OLD, { troops: [5, 0, 0, 0, 0] }),
    march(2, 0, "ataque", 1, OLD, [OLD[0] + 9, OLD[1]], {
      troops: [5, 0, 0, 0, 0],
    })
  );
  const { state, why } = await move();
  assert.deepEqual([state, why], ["espera", ["ataque", "viaje"]]);
  await edit(
    "DELETE FROM march",
    march(3, 1, "fundar", 2, FRIEND, [NEW[0] + 1, NEW[1]])
  );
  assert.deepEqual((await move()).why, ["lugar"]);
  await edit("DELETE FROM march");
  assert.deepEqual([(await look()).towns[0].x, (await look()).towns[0].y], OLD);
});

test("Only what is written in the database moves one, and it leaves a copy", async (t) => {
  const { look, world } = await open(t);
  const { data, status } = await world().play(0, {
    from: OLD,
    name: "Pueblo 1",
    op: "trasladar",
    to: NEW,
    user: "Persona0",
  });
  assert.equal(status, 409, JSON.stringify(data));
  const { db, mf } = world();
  const ask = (look_, until) =>
    db
      .prepare(
        "INSERT INTO traslado (user,name,fx,fy,x,y,look,until) VALUES ('Persona0','Pueblo 1',?,?,?,?,?,?)"
      )
      .bind(...OLD, ...NEW, look_, until)
      .run();
  const tick = async (id) => {
    await (await mf.getWorker()).scheduled({ cron: "*/10 * * * *" });
    for (let n = 0; n < 50; n++) {
      const row = await db
        .prepare("SELECT * FROM traslado WHERE id=?")
        .bind(id)
        .first();
      if (row.tried) {
        return { ...row, said: JSON.parse(row.said) };
      }
      await new Promise((r) => setTimeout(r, 100));
    }
  };
  const count = async () =>
    (
      await db
        .prepare("SELECT COUNT(*) AS n FROM backup WHERE day LIKE 'antes %'")
        .first()
    ).n;
  // One that is too old is never done.
  await ask(0, Date.now() - 1);
  await ask(1, Date.now() + HOUR);
  assert.equal(await count(), 0);
  const seen = await tick(2);
  assert.deepEqual([seen.done, seen.said.state], [1, "listo"]);
  // It is there to choose another place, and nothing has moved.
  assert.ok(await count());
  await db.prepare("DELETE FROM backup").run();
  assert.deepEqual([(await look()).towns[0].x, (await look()).towns[0].y], OLD);
  await ask(0, Date.now() + HOUR);
  const moved = await tick(3);
  assert.deepEqual([moved.done, moved.said.state], [1, "hecho"]);
  assert.ok(await count());
  assert.deepEqual([(await look()).towns[0].x, (await look()).towns[0].y], NEW);
  const old = await db.prepare("SELECT * FROM traslado WHERE id=1").first();
  assert.deepEqual([old.done, old.tried], [0, 0]);
});
