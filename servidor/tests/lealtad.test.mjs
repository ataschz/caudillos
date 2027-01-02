import assert from "node:assert/strict";
import test, { describe } from "node:test";
import { past, rules } from "./past.mjs";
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
  shaken,
  slotsOf,
} = await import("../src/lealtad.ts");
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
async function open(t, rows, haste = 1) {
  const world = await past(t, {
    factions: [2, 3],
    rows,
    world: "virreinato-2",
  });
  const bindings = { DOMINIOS_PRISA: String(haste) };
  let now = await world.alive(bindings);
  const edit = async (...queries) => {
    await now.close();
    await world.write(queries.map((q) => (Array.isArray(q) ? q : [q, []])));
    now = await world.alive(bindings);
  };
  const ask = async (order, n = 0) => {
    const { data, status } = await now.play(n, order);
    assert.equal(status, 200, JSON.stringify([order, data]));
    return data;
  };
  const look = (n) => ask({ op: "estado" }, n);
  return { ask, edit, first: await look(), look };
}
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
    const { edit, first, look } = await open(t, [
      row(1, 0, { at: start - 2 * HOUR, res: [500, 500, 500, 500] }),
      row(2, 0),
      row(3, 0),
      row(4, 1),
      row(5, 0, {
        city: 3,
        x: rule(22, 3, 0),
        y: rule(22, 3, 1),
      }),
    ]);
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

  test("Without an order for a day it goes down, and any order is enough", async (t) => {
    const { ask, edit, look } = await open(t, [row(1, 0)]);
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
    const fight = async (value, troops) => {
      const { edit, look } = await open(t, [row(1, 0)]);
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
          "INSERT INTO march (id,owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,foeplay,depart,arrive) VALUES (7,'~p1.0','ataque',0,?,?,?,?,'[20,0,40,0]',0,'[0,0,0,0,0]','',0,0,?,?)",
          [x, y, x, y + 6, now - 9000, now],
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
    const [lost, won] = await Promise.all([
      fight(30, [0, 0, 0, 0]),
      fight(70, [300, 0, 0, 0]),
    ]);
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
