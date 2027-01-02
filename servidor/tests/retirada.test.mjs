import assert from "node:assert/strict";
import test, { describe } from "node:test";
import { past, rules, seat } from "./past.mjs";

// Whoever attacks may be gone for good before a battle is over. Those who came
// out to defend go back to their places, and nobody is richer for it.

const WORLD = "virreinato-2";
const HOUR = 3_600_000;
const CITY = 5;
const FACTIONS = [3, 1, 1, 2];
const rule = await rules();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sum = (list) => list.reduce((a, b) => a + b, 0);

/** Cells of one row where people can live. */
function row(...distances) {
  for (let y = 60; y < 180; y++) {
    for (let x = 30; x < 80; x++) {
      if (distances.every((d) => rule(24, x + d, y) && !rule(15, x + d, y))) {
        return distances.map((d) => [x + d, y]);
      }
    }
  }
  return assert.fail("There is no such place");
}
const [A, B, C, D, HILL] = row(0, 8, 16, 24, 5);
const SEAT = [rule(22, CITY, 0), rule(22, CITY, 1)];
const town = (id, owner, [x, y], troops, more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [8, 3, 3, 3, 3, 9, 6, 6, 0, 0],
    name: `Pueblo ${id}`,
    owner: owner === null ? null : `persona-${owner}`,
    res: new Array(4).fill(6000),
    rest: 0,
    troops,
    x,
    y,
    ...more,
  },
];
const insert = (table, row) => [
  `INSERT OR REPLACE INTO ${table} (${Object.keys(row)}) VALUES (${Object.keys(row).map(() => "?")})`,
  Object.values(row).map((v) =>
    typeof v === "object" ? JSON.stringify(v) : v
  ),
];
/** An army that has just arrived, and whose caudillo means to lead it. */
const attack = ([x, y], more = {}) =>
  insert("march", {
    arrive: Date.now(),
    depart: Date.now() - 9000,
    foeplay: 0,
    fx: A[0],
    fy: A[1],
    hero: 0,
    id: 70,
    kind: "ataque",
    loot: [0, 0, 0, 0, 0],
    name: "",
    origin: 1,
    owner: "persona-0",
    play: 1,
    troops: [8, 0, 0, 0, 0],
    x,
    y,
    ...more,
  });
const change = (id, what, ...values) => [
  `UPDATE town SET ${what} WHERE id=${id}`,
  values,
];

/** 0 attacks, 1 defends, 2 is a friend of 1 and 3 is somebody else. */
async function open(t, queries, ruler = null, garrison = [30, 20, 10, 0]) {
  const { alive, write } = await past(t, {
    factions: FACTIONS,
    rows: [
      town(1, 0, A, [20, 0, 0, 0]),
      town(2, 1, B, [60, 30, 12, 0]),
      town(3, 2, C, [20, 10, 6, 0]),
      town(4, 3, D, [50, 30, 10, 0]),
      town(5, ruler, SEAT, garrison, {
        city: CITY,
        name: "La ciudad",
        rest: Date.now(),
      }),
    ],
    world: WORLD,
  });
  let world = await alive();
  await world.play(0, { op: "estado" });
  await world.close();
  await write([
    [
      "UPDATE player SET shield=0, home=(SELECT min(id) FROM town WHERE owner=player.id)",
      [],
    ],
    ...queries,
  ]);
  world = await alive();
  const look = async (n) => {
    const { data, status } = await world.play(n, { op: "estado" });
    assert.equal(status, 200, data.error);
    return data;
  };
  const wait = async (n, what) => {
    for (const end = Date.now() + 25_000; Date.now() < end; await sleep(60)) {
      const state = await look(n);
      if (what(state)) {
        return state;
      }
    }
    return assert.fail(`Waited too long for ${what}`);
  };
  const edit = async (...list) => {
    await world.close();
    await write(list);
    world = await alive();
  };
  /** The one who attacks walks in, and the defenders come out. */
  const begin = async (n = 0) => {
    const { battles } = await wait(n, (s) => s.battles?.length);
    const { data, status } = await world.ask("entrar", {
      id: battles[0].id,
      seat: seat(n, FACTIONS[n]),
    });
    assert.equal(status, 200, data.error);
    return data.fight;
  };
  const forget = async (n = 0) =>
    assert.equal(
      (await world.ask("olvidar", { id: `persona-${n}` })).status,
      200
    );
  const ended = async (id, outcome) =>
    assert.equal((await world.ask("resultado", { id, outcome })).status, 200);
  return { begin, edit, ended, forget, look, wait };
}
const at = (state, id) => state.towns.find((o) => o.id === id);
const told = (state, kind) => state.reports.filter((r) => r.kind === kind);
/** What nobody should have more of after somebody else left. */
const holdings = (state) => ({
  away: state.marches.length,
  healed: state.hero.healed,
  home: state.hero.home,
  respect: state.respeto,
  towns: state.towns.map((o) => [
    o.troops,
    o.herd,
    o.people,
    o.beds,
    o.forge,
    o.mulesAway,
    o.horsesAway,
    o.res.map((n) => Math.round(n / 50)),
  ]),
});

describe("Whoever attacks leaves for good", { concurrency: 3 }, () => {
  test("A town gets back its soldiers and guns, and a report", async (t) => {
    const { begin, ended, forget, look } = await open(t, [
      change(
        2,
        "troops='[60,30,12,0,3]', levels=json_set(levels,'$[17]',5,'$[18]',3)"
      ),
      insert("lanza", { home: 0, many: 40, town: 2 }),
      // As if they had taken everything they have with them.
      attack(B, { troops: [8, 4, 2, 0, 2] }),
    ]);
    const before = holdings(await look(1));
    const fight = await begin();
    const during = await look(1);
    assert.deepEqual(at(during, 2).troops, [0, 0, 0, 0, 0]);
    assert.equal(fight.setup[9], 1, "their caudillo is there");
    assert.ok(fight.setup.length > 27);
    await forget();
    const after = await look(1);
    assert.equal(after.battles.length, 0);
    assert.deepEqual(holdings(after), before);
    assert.deepEqual(at(after, 2).troops, [60, 30, 12, 0, 3]);
    const [report, ...others] = told(after, "retirada");
    assert.equal(others.length, 0);
    assert.equal(report.place, "Pueblo 2");
    assert.deepEqual(report.troops, [60, 30, 12, 0, 3]);
    // It says nothing of who it was, and it is no victory.
    assert.ok(!JSON.stringify(report).includes("Persona0"));
    assert.equal(told(after, "batalla").length, 0);
    // The room of the battle still ends it, and it is too late for anything.
    await ended(fight.id, {
      allied: [0, 0],
      foe: [0, 0, 0],
      foeHero: false,
      guns: [2, 0],
      hero: false,
      left: [8, 4, 2],
      militia: 0,
      riding: 0,
      won: true,
    });
    await forget();
    assert.deepEqual(holdings(await look(1)), holdings(after));
  });

  test("Nobody comes back twice if the battle had not begun", async (t) => {
    const { forget, look, wait } = await open(t, [
      change(2, "troops='[60,30,12,0,3]'"),
      attack(B),
    ]);
    const before = await wait(1, (s) => s.battles.length);
    await forget();
    const after = await look(1);
    assert.deepEqual(holdings(after), holdings(before));
    assert.equal(told(after, "retirada").length, 0);
  });

  test("The soldiers of a friend stay, and are not counted twice", async (t) => {
    const now = Date.now();
    const { begin, forget, look } = await open(t, [
      insert("auxilio", {
        due: now + HOUR,
        id: 1,
        origin: 3,
        owner: "persona-2",
        since: now - 1000,
        town: 2,
        troops: [9, 5, 2],
        until: now + 40 * HOUR,
      }),
      attack(B),
    ]);
    const fight = await begin();
    assert.equal(fight.setup[10], 60 + 9);
    await forget();
    const host = await look(1);
    assert.deepEqual(at(host, 2).troops, [60, 30, 12, 0, 0]);
    assert.deepEqual(host.auxilio.aca[0].troops, [9, 5, 2]);
    const friend = await look(2);
    assert.deepEqual(friend.auxilio.afuera[0].troops, [9, 5, 2]);
    assert.deepEqual(at(friend, 3).troops, [20, 10, 6, 0, 0]);
  });

  test("The garrison of a post goes back to it", async (t) => {
    const now = Date.now();
    for (const kind of [1, 2]) {
      const { begin, forget, look } = await open(t, [
        [
          "INSERT INTO post (id,owner,kind,x,y,name,town,troops,food,at,due,warned,refill,rules) VALUES (1,'persona-1',?,?,?,'El Alto',2,'[9,4,0]',900,?,?,0,0,'null')",
          [kind, ...HILL, now, now + 90 * HOUR],
        ],
        attack(HILL),
      ]);
      await begin();
      const during = await look(1);
      assert.deepEqual(during.posts[0].troops, [0, 0, 0]);
      await forget();
      const { posts, reports } = await look(1);
      assert.deepEqual(posts[0].troops, [9, 4, 0]);
      const [report] = told({ reports }, "retirada");
      assert.equal(report.place, "El Alto");
      assert.deepEqual(report.troops.slice(0, 3), [9, 4, 0]);
    }
  });

  test("And so does the guard of a camp, with its people", async (t) => {
    const now = Date.now();
    const { begin, forget, look } = await open(t, [
      [
        "INSERT INTO post (id,owner,kind,x,y,name,town,troops,food,at,due,warned,refill,rules) VALUES (1,'persona-1',3,?,?,'La Veta',2,'[7,2,0]',9000,?,?,?,0,'null')",
        [...HILL, now, now + HOUR, now + HOUR],
      ],
      insert("veta", {
        at: now,
        id: 1,
        kind: 2,
        left: 9000,
        size: 1,
        x: HILL[0],
        y: HILL[1],
      }),
      insert("faena", { folk: [0, 0, 0, 0, 0, 0, 20, 0], post: 1, vein: 1 }),
      attack(HILL),
    ]);
    const [before] = (await look(1)).posts;
    await begin();
    await forget();
    const [after] = (await look(1)).posts;
    assert.deepEqual(after.troops, [7, 2, 0]);
    assert.deepEqual(after.folk, before.folk);
  });

  test("A city keeps its garrison, with and without somebody who rules it", async (t) => {
    const ruled = await open(t, [attack(SEAT)], 1);
    await ruled.begin();
    await ruled.forget();
    const state = await ruled.look(1);
    assert.deepEqual(at(state, 5).troops, [30, 20, 10, 0, 0]);
    assert.equal(told(state, "retirada")[0].place, "La ciudad");

    // Nor is a free city left open for whoever comes next.
    const free = await open(t, [attack(SEAT)]);
    const first = await free.begin();
    await free.forget();
    await free.edit(
      attack(SEAT, { fx: D[0], fy: D[1], origin: 4, owner: "persona-3" })
    );
    const second = await free.begin(3);
    assert.deepEqual(second.setup.slice(9, 13), first.setup.slice(9, 13));
    assert.equal(sum(second.setup.slice(10, 13)), 60);
  });

  test("Whoever waited for their turn meets them all", async (t) => {
    const { begin, forget, wait } = await open(t, [
      attack(B),
      attack(B, {
        fx: D[0],
        fy: D[1],
        id: 71,
        origin: 4,
        owner: "persona-3",
      }),
    ]);
    await begin();
    await wait(3, (s) => s.battles.length);
    await forget();
    const fight = await begin(3);
    assert.deepEqual(fight.setup.slice(10, 13), [60, 30, 12]);
  });

  test("If both leave, nothing is left of it", async (t) => {
    const { begin, forget, look } = await open(t, [attack(B)]);
    await begin();
    await forget(0);
    await forget(1);
    const state = await look(2);
    assert.deepEqual(at(state, 3).troops, [20, 10, 6, 0, 0]);
    assert.equal(state.battles.length, 0);
  });
});
