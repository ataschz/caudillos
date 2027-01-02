import assert from "node:assert/strict";
import test, { describe } from "node:test";
import { STALLS } from "../../reglas/negocios.js";
import { past, revised, rules } from "./past.mjs";
import "./workers.mjs";

// How loyal each town is, on the compiled worker: where it begins, what moves
// it, what it changes, and what other pieces need of it.

const {
  attacked,
  besiege,
  CAUSE,
  cares,
  cheered,
  freed,
  lasting,
  reasons,
  serious,
  shaken,
  slotsOf,
  steady,
} = await import("../src/lealtad.ts");
const { Renown } = await import("../src/respeto.ts");
const HOUR = 3_600_000;
const rule = await rules();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sum = (list) => list.reduce((a, b) => a + b, 0);
const near = (a, b, slack = 1) =>
  assert.ok(Math.abs(a - b) <= slack, `${a} ${b}`);
const PACE = { haste: 1, rush: 1 };

/** Free cells next to each other, so that they live under the same sky. */
const cells = [];
for (let y = 60; cells.length < 6; y += 4) {
  for (let x = 40; x < 100 && cells.length < 6; x += 4) {
    if (rule(24, x, y)) {
      cells.push([x, y]);
    }
  }
}
/** Outlaws whom nobody beats alone. */
const camp = cells
  .flatMap(([cx, cy]) =>
    Array.from({ length: 1600 }, (_, n) => [
      cx - 20 + (n % 40),
      cy - 20 + Math.floor(n / 40),
    ])
  )
  .find(([x, y]) => rule(15, x, y) >= 3);
const MINE = 3;
const LEVELS = [5, 3, 2, 2, 1, 6, 4, 6, 0, 5];
const row = (id, owner, more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: LEVELS,
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: [5000, 5000, 5000, 5000],
    rest: 0,
    troops: [20, 0, 0, 0],
    x: cells[id - 1][0],
    y: cells[id - 1][1],
    ...more,
  },
];
/** The revision began two days ago, unless told otherwise. */
async function open(t, rows, haste = 1, more = revised(2)) {
  const world = await past(t, {
    factions: [2, 3],
    rows,
    world: "virreinato-2",
  });
  // Whoever asked may change them for the next time that it wakes up.
  const wake = () => world.alive({ DOMINIOS_PRISA: String(haste), ...more });
  let now = await wake();
  const edit = async (...queries) => {
    await now.close();
    await world.write(queries.map((q) => (Array.isArray(q) ? q : [q, []])));
    now = await wake();
  };
  const ask = async (order, n = 0) => {
    const { data, status } = await now.play(n, order);
    assert.equal(status, 200, JSON.stringify([order, data]));
    return data;
  };
  const look = (n) => ask({ op: "estado" }, n);
  const attempt = (order, n = 0) => now.play(n, order);
  const dump = async () => read((await now.ask("respaldo")).data.tables);
  return { ask, attempt, dump, edit, first: await look(), look };
}
/** The rows of each table of a backup, with the names of their columns. */
const read = (tables) =>
  Object.fromEntries(
    Object.entries(tables).map(([name, table]) => [
      name,
      Array.isArray(table)
        ? table
        : table.rows.map((r) =>
            Object.fromEntries(table.columns.map((c, n) => [c, r[n]]))
          ),
    ])
  );
const worth = ({ loyalty }, cause) =>
  loyalty.causes.find(([k]) => k === cause)?.[1] ?? 0;
/** Leaves a town as it is told, so many hours ago. */
const mood = (value, hours = 0, more = {}, id = 1) => [
  "UPDATE town SET at=?, mood=? WHERE id=?",
  [
    Date.now() - hours * HOUR,
    JSON.stringify({ tended: Date.now() - hours * HOUR, value, ...more }),
    id,
  ],
];

describe("On its own", () => {
  test("What lasts is counted once", () => {
    const quiet = {
      chapel: false,
      church: 0,
      drought: false,
      friends: 0,
      nth: 1,
    };
    const none = lasting(quiet);
    assert.equal(sum(none.map(([, n]) => n)), 0);
    const all = lasting({
      chapel: true,
      church: 12,
      drought: true,
      friends: 3,
      leader: 40,
      nth: 3,
    });
    assert.deepEqual(Object.fromEntries(all), {
      [CAUSE.chapel]: 5,
      [CAUSE.church]: 12,
      [CAUSE.drought]: -5,
      [CAUSE.friends]: 5,
      [CAUSE.leader]: 9,
      [CAUSE.spread]: -20,
    });
    // The heaviest first, and only those that weigh something.
    assert.deepEqual(reasons([10, 0, -5], [[CAUSE.spread, -20]]), [
      [CAUSE.spread, -20],
      [CAUSE.food, 10],
      [CAUSE.cold, -5],
    ]);
  });
  test("Looking is not looking after", () => {
    for (const op of ["construir", "entrenar", "enviar", "cabildo"]) {
      assert.ok(cares(op), op);
    }
    for (const op of ["nombrar", "milicia", "quitarobra", undefined]) {
      assert.ok(!cares(op), op);
    }
  });
  test("What changes by itself is found to the millisecond", () => {
    const look =
      (...turns) =>
      (when) =>
        `${turns.filter((turn) => turn <= when).length}`;
    assert.equal(steady(100, 9e9, look()), 9e9);
    assert.equal(steady(100, 9e9, look(5e8)), 5e8 - 1);
    // The first of them, and then the next one.
    const both = look(777, 5e8);
    assert.equal(steady(100, 9e9, both), 776);
    assert.equal(steady(777, 9e9, both), 5e8 - 1);
    assert.equal(steady(5e8, 9e9, both), 9e9);
    assert.equal(steady(100, 100, both), 100);
    assert.equal(steady(776, 777, both), 776);
  });
  test("The home of somebody knows before they are respected more or less", () => {
    const now = Date.now();
    const seen = [];
    const renown = new Renown({
      famed: (owner, at) => seen.push([owner, at, renown.value(owner, at)]),
      haste: 1,
      rows: () => [],
      write: () => undefined,
    });
    renown.earn("persona-0", "raid", now);
    const high = renown.value("persona-0", now);
    renown.lose("persona-0", "boys", now + 1);
    renown.bandit("persona-0", now + 2);
    assert.ok(high > 0 && renown.value("persona-0", now + 1) < high);
    assert.deepEqual(
      seen.map(([owner, at]) => [owner, at]),
      [
        ["persona-0", now],
        ["persona-0", now + 1],
        ["persona-0", now + 2],
      ]
    );
    assert.equal(seen[0][2], 0);
    near(seen[1][2], high, 0.001);
  });
  test("Only a serious attack makes a defence worth telling", () => {
    const [least, each] = [rule(509, 7), rule(509, 8)];
    assert.ok(serious(least, 1) && serious(least, least * each));
    assert.ok(!serious(least - 1, 1));
    assert.ok(!serious(least, least * each + 1));
  });
  test("A siege counts from when it began, however it changes", () => {
    const now = Date.now();
    const shut = besiege({ value: 60 }, { grip: 1.5 }, now);
    const open = besiege(shut, { bottom: 30, grip: 0.5 }, now + HOUR);
    assert.deepEqual(open.siege, {
      began: now,
      bottom: 30,
      from: 60,
      grip: 0.5,
    });
    // At most 1.25 points an hour, whatever happens in it.
    const later = now + 8 * HOUR;
    assert.equal(shaken(shut, 25, later, PACE).value, 50);
    assert.equal(shaken(shut, 4, later, PACE).value, 56);
    assert.equal(shaken({ value: 60 }, 25, later, PACE).value, 35);
    assert.equal(shaken({ value: 10 }, 25, later, PACE).value, 0);
    // One that was just taken holds out for longer than what it is worth.
    const taken = besiege({ value: 30 }, { from: 60, grip: 9 }, now);
    assert.equal(slotsOf(taken, [], now + 24 * HOUR, PACE)[11], 30);
    assert.equal(shaken(taken, 30, now + 24 * HOUR, PACE).value, 30);
    assert.equal(shaken(taken, 30, now + 48 * HOUR, PACE).value, 0);
    const over = cheered(freed(open), 10);
    assert.deepEqual(over, { value: 70 });
    assert.equal(cheered({ value: 95 }, 10).value, 100);
    assert.equal(besiege(over, { grip: 1 }, later).siege.began, later);
  });
  test("In a fast world a siege takes as many real hours", () => {
    const pace = { haste: 2, rush: 1 };
    const now = Date.now();
    const slots = slotsOf(
      besiege({ value: 60 }, { grip: 1 }, now),
      [],
      now,
      pace
    );
    // Half a real hour goes by in each of its hours.
    assert.deepEqual([slots[7], slots[9]], [0.5, 0.5]);
    assert.equal(attacked({}, true, now, pace).sacked, now + 12 * HOUR);
  });
});

describe("In the world", { concurrency: 3 }, () => {
  test("Whoever was here before begins where they belong", async (t) => {
    const start = Date.now();
    const { edit, first, look } = await open(
      t,
      [
        row(1, 0, { at: start - 2 * HOUR, res: [500, 500, 500, 500] }),
        row(2, 0),
        row(3, 0),
        row(4, 1),
        row(5, 0, {
          city: 3,
          x: rule(22, 3, 0),
          y: rule(22, 3, 1),
        }),
      ],
      1,
      revised(0)
    );
    const [home, second, third, city] = first.towns;
    for (const town of [home, second, third]) {
      assert.equal(town.loyalty.value, town.loyalty.aim, "No jump");
      assert.equal(worth(town, CAUSE.food), 10);
      assert.equal(worth(town, CAUSE.neglect), 0);
      assert.equal(
        town.loyalty.aim,
        60 + sum(town.loyalty.causes.map(([, n]) => n))
      );
    }
    // What they gave before is what they used to give.
    near(home.res[1], 500 + 2 * home.gives[1], 2);
    near(home.rates[1], home.gives[1] * rule(501, home.loyalty.value), 0.01);
    assert.deepEqual(
      [home, second, third].map((town) => worth(town, CAUSE.spread)),
      [0, -10, -20]
    );
    assert.equal((await look(1)).towns[0].loyalty.causes.length > 1, true);
    assert.equal(city.loyalty, undefined, "The old cities do not count yet");
    // With one less, the others go up in the list.
    await edit("DELETE FROM town WHERE id=2");
    const left = (await look()).towns.find((town) => town.id === 3);
    assert.equal(worth(left, CAUSE.spread), -10);
  });

  test("Without a date for the revision nobody cares for whom they work", async (t) => {
    const { ask, dump, edit, first, look } = await open(
      t,
      [row(1, 0), row(2, 1)],
      1,
      {}
    );
    /** Nothing is told, and it gives what its works give. */
    const plain = (town) => {
      assert.equal(town.loyalty, undefined);
      near(town.rates[1], town.gives[1], 1e-9);
    };
    plain(first.towns[0]);
    // Not even if something was kept by mistake, or by another date.
    await edit(mood(3, 10, { levy: 9e15, sacked: 9e15 }));
    const [town] = (await look()).towns;
    plain(town);
    near(
      town.res[1] - first.towns[0].res[1],
      10 * town.gives[1],
      0.02 * town.gives[1]
    );
    // Nor what it does, a levy or a plunder leave anything behind.
    const folk = [20, 20, 8, 8, 8, 20, 50, 0, 6, 5];
    await edit([
      "UPDATE town SET troops='[0,0,0,0]', people=?, folk=?, barred=? WHERE id=1",
      [sum(folk), JSON.stringify(folk), Date.now() + HOUR],
    ]);
    const { leva } = await look();
    await ask({
      count: 2,
      leva,
      op: "entrenar",
      segura: true,
      town: 1,
      what: 2,
    });
    const [x, y] = cells[0];
    const now = Date.now();
    await edit(
      "UPDATE player SET home=0, shield=0",
      "UPDATE town SET troops='[0,0,0,0]', calm=0, folk=json_set(folk,'$[7]',60) WHERE id=1",
      "INSERT OR REPLACE INTO lanza (town,many,home) VALUES (1,20,0)",
      [
        "INSERT INTO march (id,owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,foeplay,depart,arrive) VALUES (7,'~p1.0','ataque',2,?,?,?,?,'[20,0,40,0]',0,'[0,0,0,0,0]','',0,0,?,?)",
        [x, y, x, y + 6, now - 9000, now],
      ]
    );
    let report;
    for (const end = Date.now() + 25_000; !report; await sleep(60)) {
      assert.ok(Date.now() < end, "Nobody fought");
      const { reports, towns } = await look();
      report = reports.find((r) => r.kind === "batalla");
      plain(towns[0]);
    }
    assert.equal(report.militia.out, 20, "All of those with a lance");
    const { town: towns, world_migration: done } = await dump();
    assert.deepEqual(
      towns.filter((o) => o.owner).map((o) => o.mood),
      ["{}", "{}"]
    );
    assert.ok(!done.some(({ version }) => version === 500));
  });

  test("It begins on the day of the revision, with nothing from before", async (t) => {
    const began = Date.now() - 4 * HOUR;
    const day = { DOMINIOS_REVISION: new Date(began).toISOString() };
    // Nobody looked from six hours before that day until today.
    const { dump, edit, look } = await open(t, [row(1, 0)], 1, day);
    const left = mood(3, 10, { levy: 9e15, sacked: 9e15 });
    await edit(left, "UPDATE town SET res='[500,500,500,500,500]'");
    const [town] = (await look()).towns;
    assert.equal(town.loyalty.value, town.loyalty.aim, "No jump");
    for (const cause of [CAUSE.boys, CAUSE.sacked, CAUSE.neglect]) {
      assert.equal(worth(town, cause), 0);
    }
    near(town.loyalty.slots[6], 4, 0.05);
    const will = rule(501, town.loyalty.value);
    assert.ok(will > 1);
    near(town.res[1] - 500, town.gives[1] * (6 + 4 * will), 2);
    const { world_migration: done } = await dump();
    assert.equal(done.filter(({ version }) => version === 500).length, 1);
  });

  test("The day comes for somebody who was already playing", async (t) => {
    const on = (at) => ({ DOMINIOS_REVISION: new Date(at).toISOString() });
    const env = on(Date.now() + 9 * HOUR);
    const { ask, edit, look } = await open(t, [row(1, 0)], 1, env);
    await edit("UPDATE town SET troops='[0,0,0,0]'");
    await ask({ count: 1, good: 0, op: "conchabar", town: 1 });
    let state = await look();
    assert.equal(state.revision, undefined);
    assert.equal(state.towns[0].loyalty, undefined);
    const { res } = state.towns[0];
    const began = Date.now();
    Object.assign(env, on(began));
    await edit();
    state = await look();
    const [town] = state.towns;
    assert.equal(state.revision.desde, began);
    assert.equal(town.loyalty.value, town.loyalty.aim);
    near(town.loyalty.slots[6], 0, 0.1);
    near(town.res[1], res[1], 0.1 * town.rates[1]);
    assert.ok(town.rates[1] > town.gives[1]);
  });

  test("The old cities wait until they can be besieged, and sieges too", async (t) => {
    const on = (at) => ({ DOMINIOS_REVISION: new Date(at).toISOString() });
    const env = {};
    const world = await open(t, [row(1, 0), row(2, 1)], 1, env);
    const city = Array.from({ length: 36 }, (_, n) => n + 1).find(
      (k) => !rule(640, k)
    );
    // What was written of it before then does not count.
    const old = JSON.stringify({ sacked: 9e15, seized: true, value: 3 });
    const owned = [
      "UPDATE town SET owner='persona-0',at=?,mood=?,res='[500,500,500,500,500]',troops='[9,0,0,0]' WHERE city=?",
      [Date.now() - 10 * HOUR, old, city],
    ];
    const see = async () => {
      const { towns } = await world.look();
      return towns.find((town) => town.city === city);
    };
    const refuses = async () => {
      const [x, y] = cells[1];
      const order = {
        kind: "ataque",
        op: "marchar",
        sitio: { hace: "sitiar" },
        town: 1,
        troops: [20, 0, 0],
        viveres: 6,
        x,
        y,
      };
      const { data, status } = await world.attempt(order);
      assert.equal(status, 409);
      assert.ok(data.error.includes("Todavía no se puede sitiar"), data.error);
    };
    await world.edit(owned);
    assert.equal((await see()).loyalty, undefined);
    await refuses();

    // The revision begins, and everybody has some days to get ready.
    Object.assign(env, on(Date.now() - 20 * HOUR));
    await world.edit(owned);
    assert.equal((await see()).loyalty, undefined);
    assert.ok((await world.look()).towns[0].loyalty);
    await refuses();

    // And then those days are over, four hours ago.
    Object.assign(env, on(Date.now() - (rule(530) + 4) * HOUR));
    await world.edit(owned);
    const { gives, loyalty, res } = await see();
    assert.equal(loyalty.slots[1], rule(504, 1));
    assert.equal(loyalty.value, loyalty.aim, "No jump");
    for (const cause of [CAUSE.sacked, CAUSE.seized]) {
      assert.equal(worth({ loyalty }, cause), 0);
    }
    near(res[1] - 500, gives[1] * (6 + 4 * rule(501, loyalty.value)), 2);
    const { world_migration: done } = await world.dump();
    for (const day of [500, 501]) {
      assert.equal(done.filter(({ version }) => version === day).length, 1);
    }
  });

  test("It moves a point an hour, and the town gives as much", async (t) => {
    const { edit, look } = await open(t, [row(1, 0), row(2, 1), row(3, 0)]);
    const began = Date.now() - 8.5 * HOUR;
    const siege = { began, bottom: 0, from: 60, grip: 9 };
    await edit(
      mood(20, 5.5),
      mood(99, 4.5, {}, 2),
      mood(60, 8.5, { siege }, 3)
    );
    const [low] = (await look()).towns;
    near(low.loyalty.value, 25, 1);
    near(low.rates[1], low.gives[1] * rule(501, low.loyalty.value), 0.01);
    assert.ok(low.rates[1] < low.gives[1]);
    const [high] = (await look(1)).towns;
    near(high.loyalty.value, 95, 1);
    assert.ok(high.rates[1] > high.gives[1]);
    // However hard a siege is, it takes no more than it may.
    const besieged = (await look()).towns.find((town) => town.id === 3);
    assert.equal(besieged.loyalty.aim, 0);
    near(besieged.loyalty.value, 60 - 8 * rule(509, 6), 1.5);
  });

  test("A chapel does not count for the hours before it", async (t) => {
    const { edit, look } = await open(t, [row(1, 0), row(2, 1)]);
    const done = Date.now() - HOUR;
    await edit(mood(80, 40), mood(80, 40, {}, 2), [
      "INSERT OR REPLACE INTO chapel VALUES (1,'persona-0',1,0,?)",
      [done],
    ]);
    const [blessed] = (await look()).towns;
    const [plain] = (await look(1)).towns;
    assert.equal(worth(blessed, CAUSE.chapel), 5);
    assert.equal(blessed.loyalty.aim, plain.loyalty.aim + 5);
    // An hour since, or two if the clock has just struck.
    const more = blessed.loyalty.value - plain.loyalty.value;
    assert.ok(more >= 1 && more <= 2, `${more}`);
  });

  test("Nor does a caudillo who has just come home wounded", async (t) => {
    const { edit, look } = await open(t, [row(1, 0), row(2, 0)]);
    const [x, y] = camp;
    const now = Date.now();
    const quiet = { tended: now };
    await edit(
      "UPDATE player SET home=0, shield=0",
      // As much as it goes up without them, for a day.
      mood(85, 20, quiet),
      mood(75, 20, quiet, 2),
      [
        "INSERT INTO march (id,owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,foeplay,depart,arrive) VALUES (7,'persona-0','ataque',99,?,?,?,?,'[0,0,0,0]',1,'[0,0,0,0,0]','',0,0,?,?)",
        [x, y, x, y + 6, now - 9000, now],
      ]
    );
    let state = await look();
    for (const end = Date.now() + 25_000; !state.hero.home; ) {
      assert.ok(Date.now() < end, "Nobody came back");
      await sleep(60);
      state = await look();
    }
    assert.equal(state.hero.home, 1);
    const [town] = state.towns;
    assert.ok(worth(town, CAUSE.leader) >= 5);
    near(town.loyalty.value, 85);
    assert.ok(town.loyalty.aim >= 90, `${town.loyalty.aim}`);
  });

  test("Without an order for a day it goes down, and any order is enough", async (t) => {
    const [shop] = STALLS;
    const { ask, edit, look } = await open(t, [row(1, 0)]);
    await edit(
      `UPDATE town SET levels=json_set(levels,'$[${shop}]',1,'$[32]',1), shops=json_set(shops,'$[0]',1)`
    );
    const [{ herd }] = (await look()).towns;
    const ago = (hours) => [
      "UPDATE town SET mood=json_set(mood,'$.tended',?)",
      [Date.now() - hours * HOUR],
    ];
    const forgotten = async () => worth((await look()).towns[0], CAUSE.neglect);
    await edit(ago(23));
    assert.equal(await forgotten(), 0);
    await edit(ago(50));
    assert.equal(await forgotten(), -6);
    // Another name is not a way of looking after it.
    await ask({ name: "Otro", op: "nombrar", town: 1 });
    assert.equal(await forgotten(), -6);
    // Nor is an order about something else, whatever town the page says.
    await ask({ aliados: true, op: "visitas", town: 1 });
    await ask({ abierta: false, op: "tranquera", town: 1 });
    assert.equal(await forgotten(), -6);
    // Nor one that leaves everything as it was.
    const same = [
      { count: 0, good: 0, op: "conchabar" },
      { op: "pausarmina", paused: false, what: MINE },
      { op: "criar", plan: herd.plan },
      { op: "negocio", que: "abrir", what: shop },
    ];
    for (const order of same) {
      await ask({ ...order, town: 1 });
      assert.equal(await forgotten(), -6, order.op);
    }
    await ask({ count: 1, good: 0, op: "conchabar", town: 1 });
    assert.equal(await forgotten(), 0);
    await edit(ago(9000));
    assert.equal(await forgotten(), -30);
    // What was being built goes on, whatever they think of who ordered it.
    const { towns } = await ask({ op: "construir", town: 1, what: 5 });
    const [job] = towns[0].jobs;
    await edit(mood(3));
    const [town] = (await look()).towns;
    assert.equal(town.jobs[0].done, job.done);
  });

  test("Each vice in the store is worth five points, up to three", async (t) => {
    const { edit, first, look } = await open(t, [row(1, 0)]);
    const aim = first.towns[0].loyalty.aim;
    const keep = (...stock) => [
      "UPDATE town SET wares=? WHERE id=1",
      [JSON.stringify({ stock: [...stock, 0, 0, 0, 0] })],
    ];
    for (const [stock, points] of [
      [[50, 0, 0], 5],
      [[50, 50, 0], 10],
      [[50, 50, 50], 15],
      [[0, 0, 0], 0],
    ]) {
      await edit(keep(...stock));
      const [town] = (await look()).towns;
      assert.equal(worth(town, CAUSE.vices), points);
      assert.equal(town.loyalty.aim, Math.min(100, aim + points));
      assert.equal(town.region.vices * 5, points);
    }
  });
  test("Vices run out, a chapel ends and respect fades the same however often somebody looks", async (t) => {
    const { edit, look } = await open(
      t,
      [row(1, 0), row(2, 1)],
      1,
      revised(30)
    );
    const now = Date.now();
    const alike = (id) => [
      [
        "UPDATE town SET at=?, mood=?, wares=?, people=200, folk='[]' WHERE id=?",
        [
          now,
          JSON.stringify({ tended: now, value: 80 }),
          // For some nine hours, the chapel for three and the respect for less.
          JSON.stringify({ stock: [70, 70, 0, 0, 0, 0, 0] }),
          id,
        ],
      ],
      [
        "INSERT OR REPLACE INTO chapel VALUES (?,?,1,0,?)",
        [id, `persona-${id - 1}`, now + 3 * HOUR],
      ],
      `UPDATE player SET home=${id} WHERE id='persona-${id - 1}'`,
      `INSERT OR REPLACE INTO respeto VALUES ('persona-${id - 1}',50.02,50.02,${now},0,0,'[]',0,0,0,'[]')`,
    ];
    /** So many hours go by for one of them, and nobody has to wait. */
    const later = (id, hours) => {
      const ms = hours * HOUR;
      return [
        `UPDATE town SET at=at-${ms}, mood=json_set(mood,'$.tended',json_extract(mood,'$.tended')-${ms}) WHERE id=${id}`,
        `UPDATE chapel SET done=done-${ms} WHERE town=${id}`,
        `UPDATE respeto SET at=at-${ms} WHERE owner='persona-${id - 1}'`,
      ];
    };
    await edit(...alike(1), ...alike(2));
    // Fourteen hours: one is looked at every two, and the other at the end.
    const vices = [];
    for (let n = 0; n < 7; n++) {
      vices.push(worth((await look()).towns[0], CAUSE.vices));
      await edit(...later(1, 2), ...(n < 6 ? [] : later(2, 14)));
    }
    assert.deepEqual([vices[0], vices.at(-1)], [10, 0]);
    const [often, once] = (await Promise.all([look(), look(1)])).map(
      ({ towns }) => towns[0]
    );
    for (const cause of [CAUSE.vices, CAUSE.chapel, CAUSE.leader]) {
      assert.equal(worth(often, cause), worth(once, cause));
    }
    assert.equal(worth(once, CAUSE.vices), 0);
    assert.equal(worth(once, CAUSE.chapel), 5);
    assert.equal(often.loyalty.aim, once.loyalty.aim);
    // No more than the hour that may strike between one and the other.
    near(often.loyalty.value, once.loyalty.value, 1);
    assert.deepEqual(often.wares.stock, once.wares.stock);
  });

  test("The boys, the chapel, a friend, the caudillo and the drought", async (t) => {
    const { ask, edit, look } = await open(t, [row(1, 0), row(2, 1)]);
    const [x, y] = cells[0];
    const now = Date.now();
    await edit(
      "UPDATE town SET troops='[0,0,0,0]' WHERE id=1",
      "UPDATE player SET home=1 WHERE id='persona-0'",
      ["INSERT OR REPLACE INTO chapel VALUES (1,?,1,0,1)", ["persona-0"]],
      [
        "INSERT INTO auxilio (town,owner,origin,troops,since,until,due) VALUES (1,'persona-1',2,'[3,0,0]',?,?,?)",
        [now, now + 99 * HOUR, now + 99 * HOUR],
      ],
      [
        "INSERT INTO happening (kind,owner,town,province,x,y,level,terms,since,until) VALUES ('sequia','',0,?,0,0,0,'[0,0,0,0]',?,?)",
        [rule(13, x, y) % 32, now, now + 9 * HOUR],
      ]
    );
    const [town] = (await look()).towns;
    assert.equal(worth(town, CAUSE.chapel), 5);
    assert.equal(worth(town, CAUSE.friends), 5);
    assert.ok(worth(town, CAUSE.leader) >= 5);
    assert.equal(worth(town, CAUSE.drought), -5);
    // One that was only announced does not count.
    await edit("UPDATE happening SET kind='amago' WHERE kind='sequia'");
    assert.equal(worth((await look()).towns[0], CAUSE.drought), 0);
    assert.equal(worth(town, CAUSE.guard), 0);
    assert.equal(worth(town, CAUSE.boys), 0);
    // No men are left, and then the boys can be called.
    const folk = [20, 20, 8, 8, 8, 20, 50, 0, 6, 5];
    await edit([
      "UPDATE town SET people=?, folk=?, barred=? WHERE id=1",
      [sum(folk), JSON.stringify(folk), Date.now() + HOUR],
    ]);
    const { leva } = await look();
    const order = { count: 2, op: "entrenar", town: 1, what: 2 };
    const [bereft] = (await ask({ ...order, leva, segura: true })).towns;
    assert.equal(worth(bereft, CAUSE.boys), -10);
    near(bereft.loyalty.slots[5], rule(128), 0.1);
  });

  test("A defence that is won, a plunder, and who comes out", async (t) => {
    const fight = async (value, troops, who = "~p1.0", sent = [20, 0, 40]) => {
      const { edit, look } = await open(t, [row(1, 0), row(2, 1)]);
      const [x, y] = cells[0];
      const now = Date.now();
      await edit(
        "UPDATE player SET home=0, shield=0",
        mood(value),
        [
          "UPDATE town SET troops=?, calm=0, folk=json_set(folk,'$[7]',60) WHERE id=1",
          [JSON.stringify(troops)],
        ],
        "INSERT OR REPLACE INTO lanza (town,many,home) VALUES (1,20,0)",
        [
          "INSERT INTO march (id,owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,foeplay,depart,arrive) VALUES (7,?,'ataque',2,?,?,?,?,?,0,'[0,0,0,0,0]','',0,0,?,?)",
          [who, x, y, x, y + 6, JSON.stringify([...sent, 0]), now - 9000, now],
        ]
      );
      for (const end = Date.now() + 25_000; Date.now() < end; ) {
        const { reports, towns } = await look();
        const report = reports.find((r) => r.kind === "batalla");
        if (report) {
          return { report, town: towns[0] };
        }
        await sleep(60);
      }
      return assert.fail("Nobody fought");
    };
    const strong = [300, 0, 0, 0];
    const [lost, won, teased, held] = await Promise.all([
      fight(30, [0, 0, 0, 0]),
      fight(70, strong),
      fight(70, strong, "persona-1", [1, 0, 0]),
      fight(70, strong, "persona-1", [60, 0, 0]),
    ]);
    // A friend who sends somebody with a lance every day is not a defence.
    assert.equal(teased.report.won, true);
    assert.equal(worth(teased.town, CAUSE.won), 0);
    assert.equal(held.report.won, true);
    assert.ok(serious(60, held.town.people), `${held.town.people}`);
    assert.equal(worth(held.town, CAUSE.won), 5);
    assert.equal(worth(lost.town, CAUSE.sacked), -10);
    assert.equal(worth(lost.town, CAUSE.won), 0);
    near(lost.town.loyalty.slots[4], rule(507), 0.1);
    // Half of the twenty who have a lance.
    assert.equal(lost.report.militia.out, rule(502, 20, 30));
    assert.equal(worth(won.town, CAUSE.won), 5);
    assert.equal(worth(won.town, CAUSE.sacked), 0);
    assert.equal(worth(won.town, CAUSE.guard), 5);
  });
});
