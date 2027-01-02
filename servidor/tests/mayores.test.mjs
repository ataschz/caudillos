import assert from "node:assert/strict";
import test from "node:test";
import { PLACES } from "../../reglas/lugares.js";
import { billOf, CHAPEL, greatAt } from "../../reglas/mayores.js";
import { PUB, STALLS } from "../../reglas/negocios.js";
import { past, revised, rules } from "./past.mjs";
import "./workers.mjs";

// The great works, levels 11 to 15, on the compiled worker: what they ask for,
// one at a time for each caudillo, half back for who regrets it, and that each
// one is felt in the town.

const { wallsOf } = await import("../src/mayores.ts");
const rule = await rules();
const WORLD = "virreinato-2";
const HOUR = 3_600_000;
/** Causes of loyalty, as reglas/lealtad.blood numbers them. */
const [BLESSED, CHURCH] = [3, 15];
const [HOME, FARM, SAW, STORE, HOUSES, BARRACKS] = [0, 1, 2, 5, 6, 7];
const [TOWER, MARKET, POSTA, FORGE, STABLE, DITCH] = [8, 9, 16, 17, 32, 33];
const [OUT, SECOND] = [20, 2];
const GOODS = [0, 1, 2, 3, 4];
/** Everything at level 10 but the outskirts and the shops. */
const LEVELS = PLACES.map((p, n) =>
  p && "work" in p && !(n >= OUT && n < OUT + 8) ? 10 : 0
);
const LAND = [0, 1, 2, 3, 4, 4, 1, 1, 0, 4, 0, 2, 3, 2];
const RICH = GOODS.map(() => 40_000);
const WARES = [9000, 9000, 9000, 9000, 9000, 9000, 9000];
const pile = (stock = WARES) => ({ dry: 0, free: 0, shut: 0, stock });
const less = (a, b) => a.map((v, r) => v - b[r]);
const half = (all) => all.map((v) => Math.floor(v * rule(472)));
const near = (a, b, text, slack = 12) => {
  for (const [r, v] of a.entries()) {
    assert.ok(Math.abs(v - b[r]) <= slack, `${text}, ${r}: ${a} ${b}`);
  }
};
/** What a level asks for: its goods, and those of other regions by number. */
function asks(place, level) {
  const { goods, seconds, wares } = billOf(rule, greatAt(place, LAND), level);
  const all = new Array(7).fill(0);
  for (const [which, n] of wares) {
    all[which] += n;
  }
  return { goods, seconds, wares: all };
}
function* meadows() {
  for (let y = 60; y < 180; y += 6) {
    for (let x = 40; x < 100; x += 6) {
      if (rule(24, x, y)) {
        yield [x, y];
      }
    }
  }
}
const [ONE, TWO, THREE] = meadows();

/** Two towns of the same caudillo and one of somebody else. */
async function country(t, changes = {}, more = {}) {
  const row = (id, owner, [x, y]) => [
    "town",
    {
      at: Date.now(),
      city: 0,
      id,
      levels: LEVELS.slice(0, 10),
      name: `Pueblo ${id}`,
      owner: `persona-${owner}`,
      res: RICH.slice(0, 4),
      rest: 0,
      troops: [0, 0, 0, 0],
      x,
      y,
    },
  ];
  const { alive, write } = await past(t, {
    factions: [2, 3],
    rows: [row(1, 0, ONE), row(SECOND, 0, TWO), row(3, 1, THREE)],
    world: WORLD,
  });
  let world = await alive(more);
  await world.play(0, { op: "estado" });
  const later = async (...queries) => {
    await world.close();
    await write(queries.map((q) => (Array.isArray(q) ? q : [q, []])));
    world = await alive(more);
  };
  const put = (all, id = 1) => [
    `UPDATE town SET ${Object.keys(all).map((k) => `${k}=?`)} WHERE id=${id}`,
    Object.values(all).map((v) =>
      v && typeof v === "object" ? JSON.stringify(v) : v
    ),
  ];
  const full = { land: LAND, levels: LEVELS, res: RICH, wares: pile() };
  await later(
    put({ ...full, ...changes }),
    put(full, SECOND),
    put({ ...full, troops: [200, 0, 300, 0, 0] }, 3),
    "UPDATE player SET shield=0"
  );
  const ask = async (order, refused, who = 0) => {
    const { data, status } = await world.play(who, { town: 1, ...order });
    if (refused) {
      assert.equal(status, 409, JSON.stringify(data).slice(0, 200));
      assert.ok(data.error.includes(refused), data.error);
      return;
    }
    assert.equal(status, 200, data.error);
    return data;
  };
  const town = async (order = { op: "estado" }, id = 1) =>
    (await ask(order)).towns.find((o) => o.id === id);
  return {
    ask,
    begin: (what, more, refused) =>
      ask({ nivel: undefined, op: "mayor", what, ...more }, refused),
    later,
    look: (id) => town(undefined, id),
    put,
    town,
  };
}
const great = (town) => town.jobs.find((j) => j.kind === "mayor");
const ready = [
  "UPDATE job SET start=?1-each, done=?1 WHERE kind='mayor'",
  [Date.now()],
];

test("The walls ask whoever lays a siege for more soldiers", () => {
  const more = (n, level = 10) =>
    wallsOf({
      grand: { [DITCH]: n },
      land: LAND,
      levels: LEVELS.with(DITCH, level),
    });
  assert.equal(more(0), 0);
  assert.ok(more(1) > 0 && more(5) > more(1) && more(5) < 1);
  // Guns that bring the ditch down leave it without walls until it is mended.
  assert.equal(more(5, 9), 0);
});

test("It is paid for, takes days and raises the building", async (t) => {
  const { begin, later, look, put } = await country(t);
  const { goods, seconds, wares } = asks(STORE, 11);
  const town = (await begin(STORE, { nivel: 11 })).towns[0];
  near(less(RICH, town.res), goods, "What was paid");
  near(less(WARES, town.wares.stock), wares, "And of each region");
  const job = great(town);
  assert.equal(job.what, STORE);
  assert.ok(seconds >= 4 * 86_400);
  const takes = job.done - Date.now();
  assert.ok(takes > 0.9 * seconds * 1000 && takes < 1.6 * seconds * 1000);
  await later(ready, put({ res: RICH }));
  const after = await look();
  assert.deepEqual(after.grand, { [STORE]: 1 });
  // For everything else it is still at level 10.
  assert.equal(after.levels[STORE], 10);
  assert.equal(great(after), undefined);
  // And the next one is dearer.
  await begin(STORE, { nivel: 11 }, "ya cambió");
  const next = (await begin(STORE, { nivel: 12 })).towns[0];
  near(
    less(after.wares.stock, next.wares.stock),
    asks(STORE, 12).wares,
    "The next one"
  );
});

test("One at a time in all the towns, and apart from the crews", async (t) => {
  const { ask, begin, look } = await country(t, {
    levels: LEVELS.with(FARM, 4).with(SAW, 4).with(4, 4),
  });
  await begin(STORE);
  await begin(HOUSES, {}, "una obra mayor a la vez");
  await begin(HOUSES, { town: SECOND }, "ya tiene una en Pueblo 1");
  // The two crews and the one that waits are as free as before.
  await ask({ op: "construir", what: FARM });
  await ask({ op: "construir", what: SAW });
  await ask({ espera: true, op: "construir", what: 4 });
  const town = await look();
  assert.equal(town.jobs.length, 3);
  assert.equal(town.espera.what, 4);
});

test("What cannot be done says why, and nothing is paid", async (t) => {
  const { begin, later, look, put } = await country(t, {
    levels: LEVELS.with(FARM, 9),
  });
  await begin(FARM, {}, "Primero llevá ese edificio al nivel 10");
  await begin(CHAPEL, {}, "capilla terminada");
  for (const junk of [-1, 99, 1.5, "5", null, undefined, {}]) {
    await begin(junk, {}, "Ahí no se puede");
  }
  await begin(STORE, { town: 3 }, "no es tuyo");
  // Without the goods of other regions.
  await later(put({ wares: pile([0, 0, 0, 0, 0, 0, 39]) }));
  const before = await look();
  await begin(STORE, {}, "Te falta");
  const after = await look();
  near(after.res, before.res, "Nothing was taken");
  assert.equal(Math.round(after.wares.stock[6]), 39);
  assert.equal(great(after), undefined);
  // Nor with a comandancia that is still small, nor past the last one.
  await later(put({ levels: LEVELS.with(HOME, 9), wares: pile() }));
  await begin(STORE, {}, "comandancia en nivel 10");
  await later(put({ grand: { [STORE]: 5 }, levels: LEVELS }));
  await begin(STORE, {}, "nivel máximo");
});

test("Half comes back for who regrets it, and only once", async (t) => {
  const { ask, begin, look } = await country(t, {
    res: GOODS.map(() => 20_000),
  });
  const town = (await begin(STORE)).towns[0];
  const { id } = great(town);
  // It is not one of the works of every day, and it is nobody else's.
  await ask({ obra: id, op: "cancelarobra" }, "ya no está");
  const order = { obra: id, op: "mayor", que: "cancelar" };
  await ask({ ...order, town: SECOND }, "ya no está");
  await ask(order, "no es tuyo", 1);
  const { goods, wares } = asks(STORE, 11);
  const after = (await ask(order)).towns[0];
  near(less(after.res, town.res), half(goods), "Half of the goods");
  near(less(after.wares.stock, town.wares.stock), half(wares), "And theirs");
  assert.equal(great(after), undefined);
  await ask(order, "ya no está");
  assert.deepEqual((await look()).grand, {});
  // The master builder is free again.
  await begin(HOUSES, { town: SECOND });
});

test("Each one is felt in the town", async (t) => {
  const { ask, later, look, put, town } = await country(t);
  const plain = await look();
  const raised = Object.fromEntries(
    [FARM, SAW, HOUSES, BARRACKS, TOWER, MARKET, POSTA, FORGE, STABLE].map(
      (n) => [n, 5]
    )
  );
  await later(put({ grand: raised, res: RICH }));
  const grand = await look();
  const gift = (work, k = 0) => rule(724, work, 5, k);
  assert.equal(grand.room - plain.room, gift(6));
  assert.equal(
    grand.carts,
    Math.floor((rule(21, 10) + gift(9, 2)) * (1 + gift(2, 1)))
  );
  // One lot of each kind gives half as much again, and the others the same.
  assert.ok(grand.gives[0] > plain.gives[0] * 1.05);
  assert.ok(grand.gives[1] > plain.gives[1] * 1.05);
  assert.ok(Math.abs(grand.gives[3] - plain.gives[3]) < 2);

  // Two batches at once, and each of them in less time.
  const batch = { count: 2, op: "entrenar", what: 2 };
  await ask(batch);
  await ask(batch);
  const { jobs } = await town(batch);
  const troops = jobs.filter((j) => j.kind === "tropa");
  const starts = troops.map((j) => j.done - j.each);
  assert.ok(Math.abs(starts[0] - starts[1]) < 5000, `${starts}`);
  assert.ok(starts[2] >= troops[0].done, `${starts}`);
  const usual = (await town(batch, 1)).jobs.at(-1);
  assert.equal(usual.each, troops[0].each);
  const other = await town({ ...batch, town: SECOND }, SECOND);
  const slow = other.jobs.find((j) => j.kind === "tropa").each;
  assert.ok(Math.abs(troops[0].each / slow - (1 - gift(7, 1))) < 0.01);

  // Five places for shops and more, one for each trade.
  await later(
    "DELETE FROM job",
    put({
      levels: STALLS.slice(0, 4).reduce((all, n) => all.with(n, 1), LEVELS),
      res: RICH,
      shops: [1, 2, 3, 4],
    })
  );
  await ask({ op: "construir", trade: 5, what: STALLS[5] });
  assert.deepEqual((await look()).shops, [1, 2, 3, 4, 0, 5]);
  // Without the great mercado there is no room for a fifth.
  await later(
    put(
      {
        levels: STALLS.slice(0, 4).reduce((all, n) => all.with(n, 1), LEVELS),
        shops: [1, 2, 3, 4, 0, 0, 0],
      },
      SECOND
    )
  );
  await ask(
    { op: "construir", town: SECOND, trade: 5, what: STALLS[4] },
    "mercado"
  );
  // The smithy teaches the last level to some, and only if it is great.
  await later(
    ...[1, SECOND].map((id) => [
      "INSERT OR REPLACE INTO mejora (town,what,level) VALUES (?,0,3)",
      [id],
    ])
  );
  await ask({ op: "mejorar", town: SECOND, what: 0 }, "nivel 11");
  const smith = await town({ op: "mejorar", what: 0 });
  assert.ok(smith.jobs.some((j) => j.kind === "mejora"));
});

test("Nobody loots what the great store keeps", async (t) => {
  const { ask, later, put } = await country(t);
  const res = [30_000, 9000, 20_000, 15_000, 12_000];
  await later(put({ grand: { [STORE]: 2 }, res, troops: [0, 0, 0, 0, 0] }), [
    "INSERT INTO march (id,owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,foeplay,depart,arrive) VALUES (70,'persona-1','ataque',3,?,?,?,?,'[400,0,800,0,0]',0,'[0,0,0,0,0]','',0,0,?,?)",
    [...ONE, ...THREE, Date.now() - HOUR, Date.now()],
  ]);
  let report;
  for (const end = Date.now() + 30_000; !report && Date.now() < end; ) {
    const { reports } = await ask({ op: "estado" });
    report = reports.find((r) => r.kind === "batalla");
  }
  assert.ok(report && !report.won, "It was lost");
  const vault = rule(724, STORE, 2, 0);
  assert.equal(vault, 12_000);
  for (const [r, v] of report.loot.entries()) {
    assert.ok(v <= Math.max(0, res[r] - vault) + 200, `${r}: ${v}`);
  }
  assert.equal(report.loot[1], 0);
  assert.ok(report.loot[0] > 0);
});

test("A chapel grows into a church, and both go together", async (t) => {
  const { ask, begin, later, look } = await country(t, {}, revised(2));
  await later(["INSERT INTO chapel VALUES (1,'persona-0',1,0,1)", []]);
  const points = async (cause) =>
    (await look()).loyalty.causes.find(([k]) => k === cause)?.[1];
  await begin(CHAPEL);
  // While it is being built it is still a chapel.
  assert.deepEqual(
    [await points(BLESSED), await points(CHURCH)],
    [5, undefined]
  );
  await later(ready);
  assert.deepEqual((await look()).grand, { [CHAPEL]: 1 });
  assert.deepEqual([await points(BLESSED), await points(CHURCH)], [5, 4]);
  await ask({ op: "iglesia", que: "quitar" });
  assert.deepEqual((await look()).grand, {});
  assert.deepEqual(
    [await points(BLESSED), await points(CHURCH)],
    [undefined, undefined]
  );
});

test("A church does not count for the hours before it", async (t) => {
  const { begin, later, look, put } = await country(t, {}, revised(2));
  await later(["INSERT INTO chapel VALUES (1,'persona-0',1,0,1)", []]);
  await begin(CHAPEL);
  // Without vices, so that there is room for it to go up.
  await later(put({ wares: { ...pile(), stock: new Array(7).fill(0) } }));
  const { aim } = (await look()).loyalty;
  const now = Date.now();
  // Nobody has looked for a day, and it has been up for an hour.
  await later(put({ at: now - 24 * HOUR, mood: { tended: now, value: aim } }), [
    "UPDATE job SET start=?1-each, done=?1 WHERE kind='mayor'",
    [now - HOUR],
  ]);
  const { loyalty } = await look();
  assert.equal(loyalty.causes.find(([k]) => k === CHURCH)?.[1], 4);
  // An hour since, or two if the clock has just struck.
  const more = (loyalty.value - aim) / rule(508);
  assert.ok(more >= 1 && more <= 2, `${more}`);
});

test("A shop that is left takes its great works with it", async (t) => {
  const { ask, begin, later, look, put } = await country(t);
  const place = STALLS[0];
  await later(
    put({ levels: LEVELS.with(place, 10), shops: [PUB, 0, 0, 0, 0, 0, 0] })
  );
  await begin(place);
  await ask({ op: "negocio", que: "dejar", what: place }, "obra");
  await later(ready);
  assert.deepEqual((await look()).grand, { [place]: 1 });
  await ask({ op: "negocio", que: "dejar", what: place });
  assert.deepEqual((await look()).grand, {});
});

test("A world from before wakes up with none, and can begin", async (t) => {
  const { begin, later, look, put } = await country(t, {
    levels: LEVELS.slice(0, 34),
    shops: [PUB, 0, 0, 0],
  });
  await later(
    "ALTER TABLE town DROP COLUMN grand",
    "ALTER TABLE town DROP COLUMN wares"
  );
  const town = await look();
  assert.deepEqual(town.grand, {});
  assert.deepEqual(town.wares.stock, new Array(7).fill(0));
  assert.equal(town.shops[0], PUB);
  await begin(STORE, {}, "Te falta");
  await later(put({ wares: pile() }));
  await begin(STORE);
});

test("The log and the reports tell about it", async (t) => {
  const { ask, begin, later } = await country(t);
  await begin(STORE);
  await later(ready);
  const { registro, reports } = await ask({ op: "estado", registro: true });
  const entry = registro.find((e) => e.type === "mayor");
  assert.equal(entry.level, 11);
  assert.ok(entry.end);
  assert.ok(Array.isArray(reports));
});
