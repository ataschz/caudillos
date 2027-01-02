import assert from "node:assert/strict";
import test from "node:test";
import { PLACES } from "../../reglas/lugares.js";
import {
  BREACHES,
  billOf,
  CHAPEL,
  greatAt,
  patchOf,
} from "../../reglas/mayores.js";
import { PUB, STALLS } from "../../reglas/negocios.js";
import { past, revised, rules, settled } from "./past.mjs";
import "./workers.mjs";

// The great works, levels 11 to 15, on the compiled worker: what they ask for,
// one at a time for each caudillo, half back for who regrets it, and that each
// one is felt in the town.

const { breach, Masters, wallsOf } = await import("../src/mayores.ts");
const { spyOn } = await import("../src/miradas.ts");
const rule = await rules();
const WORLD = "virreinato-2";
const HOUR = 3_600_000;
const SITTING = /sitiado/;
/** Causes of loyalty, as reglas/lealtad.blood numbers them. */
const [BLESSED, CHURCH] = [3, 15];
const [HOME, FARM, SAW, STORE, HOUSES, BARRACKS] = [0, 1, 2, 5, 6, 7];
const [TOWER, MARKET, POSTA, FORGE, STABLE, DITCH] = [8, 9, 16, 17, 32, 33];
const [HOSPITAL, PARK, CRAFT, RANCH] = [18, 19, 34, 14];
/** The mines of these towns, and the quarries. */
const PITS = [3, 12];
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
async function country(t, changes = {}, since = revised(2)) {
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
  let world = await alive(since);
  await world.play(0, { op: "estado" });
  const later = async (...queries) => {
    await world.close();
    await write(queries.map((q) => (Array.isArray(q) ? q : [q, []])));
    world = await alive(since);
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
    play: (...order) => world.play(...order),
    put,
    raw: (...order) => world.ask(...order),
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

test("Guns open breaches in the walls before they touch the ditch", () => {
  const town = { grand: { [DITCH]: 2 }, land: LAND, levels: LEVELS };
  const walls = (n) => rule(724, 21, n, 0);
  assert.equal(wallsOf(town), walls(2));
  assert.equal(breach(town), true);
  assert.equal(wallsOf(town), walls(1));
  assert.equal(breach(town), true);
  assert.equal(wallsOf(town), 0);
  // With nothing left of the walls, it is the turn of the ditch.
  assert.equal(breach(town), false);
  assert.deepEqual(town.grand, { [BREACHES]: 2, [DITCH]: 2 });
  // Nor do they take anything once the ditch is going down, or without walls.
  const levels = LEVELS.with(DITCH, 9);
  assert.equal(breach({ grand: { [DITCH]: 2 }, land: LAND, levels }), false);
  assert.equal(breach({ grand: {}, land: LAND, levels: LEVELS }), false);
});

test("Breaches are closed in hours and for little", async (t) => {
  const grand = { [BREACHES]: 2, [DITCH]: 3 };
  const { ask, begin, later, look, put } = await country(t, { grand });
  const order = { op: "mayor", que: "reparar" };
  await ask({ ...order, town: SECOND }, "no tiene brechas");
  const { goods, seconds } = patchOf(rule);
  const town = (await ask(order)).towns[0];
  near(
    less(RICH, town.res),
    goods.map((v) => v * 2),
    "Both are paid for"
  );
  await ask(order, "Ya están cerrando");
  const job = town.jobs.find((j) => j.kind === "brecha");
  assert.equal(job.qty, 2);
  assert.ok(job.each > 0.9 * seconds * 1000 && job.each < 9 * HOUR);
  // The master builder is free all the same.
  await begin(DITCH);
  const end = [
    "UPDATE job SET start=?1-each, done=?1 WHERE kind='brecha'",
    [Date.now()],
  ];
  await later(end);
  assert.deepEqual((await look()).grand, { [BREACHES]: 1, [DITCH]: 3 });
  await later(end);
  assert.deepEqual((await look()).grand, { [DITCH]: 3 });
  // Nobody pays for what they do not have.
  await later(put({ grand, res: [0, 0, 0, 0, 0] }));
  await ask(order, "No te alcanzan");
});

test("With an army around the town nobody mends its walls", () => {
  const calls = [];
  const host = {
    isBesieged: () => true,
    mending: () => 0,
    pay: () => calls.push("pay"),
    refuse: (text) => {
      throw new Error(text);
    },
  };
  const masters = new Masters(host);
  const town = { grand: { [BREACHES]: 1, [DITCH]: 1 }, id: 1, levels: LEVELS };
  assert.throws(
    () => masters.obey(town, { que: "reparar" }, Date.now()),
    SITTING
  );
  assert.deepEqual(calls, []);
  // What had begun waits for them to go, and nothing else does.
  const job = { done: 0, id: 1, qty: 1, town: 1, what: DITCH };
  assert.equal(masters.isStuck({ ...job, kind: "brecha" }), true);
  assert.equal(masters.isStuck({ ...job, kind: "mayor" }), false);
});

test("Before the revision nobody hears about great works", async (t) => {
  for (const since of [{}, revised(-1)]) {
    const { ask, begin, later, look, put } = await country(t, {}, since);
    await begin(STORE, {}, "página quedó vieja");
    await ask({ op: "mayor", que: "reparar" }, "página quedó vieja");
    const town = await look();
    assert.ok(!("grand" in town), "It does not travel");
    assert.deepEqual(town.jobs, []);
    near(town.res, RICH, "Nothing was paid", 400);
    // Nobody is loyal yet, so a church would add nothing to its chapel.
    const chapel = "INSERT INTO chapel VALUES (1,'persona-0',1,0,1)";
    await later(chapel, put({ at: settled() }));
    const plain = await look();
    assert.ok(plain.draw[1] > 0, "It has a chapel");
    await later(put({ grand: { [CHAPEL]: 5 } }));
    const church = await look();
    assert.deepEqual([plain.loyalty, church.loyalty], [undefined, undefined]);
    assert.deepEqual(church.rates, plain.rates);
    // A fifth shop is as far as it always was.
    await later(
      put({
        levels: STALLS.slice(0, 4).reduce((all, n) => all.with(n, 1), LEVELS),
        shops: [1, 2, 3, 4],
      })
    );
    await ask({ op: "construir", trade: 5, what: STALLS[4] }, "mercado");
  }
});

test("Two orders at the same time begin a single one", async (t) => {
  const { look, play } = await country(t);
  const order = { op: "mayor", que: undefined };
  const answers = await Promise.all([
    play(0, { ...order, town: 1, what: STORE }),
    play(0, { ...order, town: SECOND, what: HOUSES }),
  ]);
  const codes = answers.map((a) => a.status).sort();
  assert.deepEqual(codes, [200, 409]);
  const towns = [await look(1), await look(SECOND)];
  assert.equal(towns.filter(great).length, 1);
  // Whoever was refused kept everything.
  const other = towns.find((o) => !great(o));
  assert.deepEqual(other.wares.stock.map(Math.round), WARES);
});

test("A second lot of the same kind has nothing to gain", async (t) => {
  const { begin } = await country(t, {
    grand: { 12: 1 },
    levels: LEVELS.with(12, 10),
  });
  await begin(3, {}, "Otro lote igual");
  await begin(12, { nivel: 12 });
});

test("The walls go on as they were when the ditch is brought down", async (t) => {
  for (const level of [10, 9]) {
    const { ask, begin, later, look, put } = await country(t, {
      grand: { [DITCH]: 3 },
      res: GOODS.map(() => 36_000),
    });
    const { id } = great((await begin(DITCH, { nivel: 14 })).towns[0]);
    await later(put({ levels: LEVELS.with(DITCH, level) }));
    const before = await look();
    const order = { obra: id, op: "mayor", que: "cancelar" };
    const after = (await ask(order)).towns[0];
    const { goods, wares } = asks(DITCH, 14);
    near(less(after.res, before.res), half(goods), `Half of them, at ${level}`);
    near(
      less(after.wares.stock, before.wares.stock),
      half(wares),
      `And of each region, at ${level}`
    );
    assert.deepEqual(after.grand, { [DITCH]: 3 });
  }
  // And it ends as what it was.
  const { ask, begin, later, put } = await country(t, {
    grand: { [DITCH]: 3 },
  });
  await begin(DITCH);
  await later(put({ levels: LEVELS.with(DITCH, 9) }), ready);
  const { registro, towns } = await ask({ op: "estado", registro: true });
  assert.deepEqual(towns[0].grand, { [DITCH]: 4 });
  assert.equal(towns[0].levels[DITCH], 9);
  assert.equal(registro.find((e) => e.type === "mayor").level, 14);
});

test("Without its chapel there is no church", async (t) => {
  const { ask, begin, later } = await country(t);
  await later(["INSERT INTO chapel VALUES (1,'persona-0',1,0,1)", []]);
  await begin(CHAPEL);
  await later("DELETE FROM chapel", ready);
  const { registro, towns } = await ask({ op: "estado", registro: true });
  assert.deepEqual(towns[0].grand, {});
  assert.equal(great(towns[0]), undefined);
  // The log does not say that it was built.
  assert.equal(registro.find((e) => e.type === "mayor").cut, true);
});

test("Who deletes the account, or loses a city, leaves no work behind", async (t) => {
  const city = rule(13, ...ONE) % 32;
  const { ask, begin, later, put, raw } = await country(t, { city });
  const before = (await begin(STORE)).towns[0];
  // It is taken by somebody else: what was there stays, and the work is gone.
  await later(put({ grand: { [HOUSES]: 2 }, res: before.res }), [
    "INSERT INTO march (id,owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,foeplay,depart,arrive) VALUES (70,'persona-1','ataque',3,?,?,?,?,'[0,400,400,0,0]',0,'[0,0,0,0,0]','',0,0,?,?)",
    [...ONE, ...THREE, Date.now() - HOUR, Date.now()],
  ]);
  const report = await fought(ask);
  assert.ok(report.conquered);
  const mine = (await ask({ op: "estado" })).towns;
  assert.deepEqual(
    mine.map((o) => o.id),
    [SECOND]
  );
  const { towns } = await ask({ op: "estado", town: 3 }, undefined, 1);
  const taken = towns.find((o) => o.id === 1);
  assert.deepEqual(taken.grand, { [HOUSES]: 2 });
  assert.deepEqual(taken.jobs, []);
  // The master builder is free for whoever lost it.
  await begin(STORE, { town: SECOND });
  assert.equal((await raw("olvidar", { id: "persona-0" })).status, 200);
  await later();
  const left = await ask({ op: "estado", town: 3 }, undefined, 1);
  assert.ok(left.towns.every((o) => o.owner !== "persona-0" && !great(o)));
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
  // Another chacra and another aserradero, with fewer levels.
  await later(put({ levels: LEVELS.with(10, 7).with(11, 4) }));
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
  // The great works of one lot are for all those of its kind.
  for (const [r, work] of [
    [0, 1],
    [1, 2],
  ]) {
    const more = grand.gives[r] / plain.gives[r] - 1;
    assert.ok(Math.abs(more - gift(work)) < 0.01, `${r}: ${more}`);
  }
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
  // With one great work and one of them already there, it says what is missing.
  await later(
    "DELETE FROM job",
    put({ grand: { [FORGE]: 1 } }),
    "INSERT OR REPLACE INTO mejora (town,what,level) VALUES (1,0,4),(1,1,3)"
  );
  await ask({ op: "mejorar", what: 1 }, "subí la herrería al 12");
});

/** The same two towns, the first one with great works. */
async function pair(t, grand, changes = {}) {
  const all = await country(t);
  await all.later(
    all.put({ ...changes, grand }),
    all.put({ ...changes }, SECOND)
  );
  return all;
}
const share = (a, b) => a / b - 1;
const around = (a, b, text, slack = 0.01) =>
  assert.ok(Math.abs(a - b) < slack, `${text}: ${a} ${b}`);

test("Those who leave a great town take less time on the road", async (t) => {
  const troops = [20, 20, 20, 0, 4];
  const { ask, later } = await pair(
    t,
    { [PARK]: 1, [POSTA]: 5, [STABLE]: 5 },
    { troops }
  );
  await later("UPDATE town SET herd=json_set(herd,'$.horses',40,'$.mules',40)");
  /** What a trip takes from a town to the other one. */
  const takes = async (order, from) => {
    const [x, y] = from === 1 ? TWO : ONE;
    const { marches } = await ask({
      ...order,
      to: from === 1 ? SECOND : 1,
      town: from,
      x,
      y,
    });
    const last = marches.reduce((a, b) => (a.id > b.id ? a : b));
    return last.arrive - last.depart;
  };
  const compare = async (order, part, text) =>
    around(
      (await takes(order, 1)) / (await takes(order, SECOND)),
      1 - part,
      text
    );
  const go = { kind: "refuerzo", op: "marchar" };
  await compare({ ...go, troops: [0, 0, 5] }, rule(724, 20, 5, 1), "Riders");
  // A lancer is mounted too, and a rifleman walks.
  await compare({ ...go, troops: [5, 0, 0] }, rule(724, 20, 5, 1), "Lancers");
  await compare({ ...go, troops: [0, 5, 0] }, 0, "On foot nothing changes");
  await compare(
    { ...go, canones: 1, troops: [0, 5, 0] },
    // With more of them, it is those on foot who hold the others back.
    rule(724, 14, 1, 1),
    "Guns"
  );
  await compare(
    { goods: [100, 0, 0, 0, 0], op: "enviar" },
    rule(724, 11, 5, 0),
    "Carts"
  );
});

test("The party, the guns, the ranches and the old mines are felt too", async (t) => {
  const most = rule(310, 10);
  const { ask, look, play } = await pair(
    t,
    { [HOME]: 5, [PARK]: 1, [PITS[1]]: 5, [RANCH]: 5 },
    {
      levels: [...PITS, RANCH, 15].reduce((all, n) => all.with(n, 10), LEVELS),
      dug: Object.fromEntries(PITS.map((n) => [n, [1, 2]])),
      troops: [0, 0, 0, 0, most],
    }
  );
  const [grand, plain] = [await look(1), await look(SECOND)];
  around(share(grand.gives[4], plain.gives[4]), rule(724, 10, 5, 0), "Hides");
  around(share(grand.meat, plain.meat), rule(724, 10, 5, 0), "And meat");
  // An exhausted mine gives its floor, and the great works raise it.
  const floor = rule(398, 10, 1);
  around(
    grand.gives[2] / plain.gives[2],
    ((floor + rule(724, 3, 5, 1)) / floor) * (1 + rule(724, 3, 5, 0)),
    "Gold",
    0.02
  );
  // Both parks are full, but the great one has room for another gun.
  const guns = (count) => play(0, { count, op: "piezas", town: 1 });
  assert.equal((await guns(2)).status, 409);
  const { data, status } = await guns(1);
  assert.equal(status, 200, data.error);
  // The caudillo of a great comandancia has room for more people.
  const { Renown } = await import("../src/respeto.ts");
  const room = (more) =>
    new Renown({ rows: () => [], write: () => undefined }, () => more).room(
      "x",
      { men: {}, value: 0 }
    );
  assert.equal(room(rule(724, 0, 5, 0)) - room(0), rule(724, 0, 5, 0));
  assert.ok((await ask({ op: "estado" })).respeto);
});

test("The hospital saves more, and the tower finds more spies", async (t) => {
  const { ask, later, put } = await country(t);
  const troops = [200, 60, 0, 0, 0];
  await later(put({ grand: { [HOSPITAL]: 5 }, troops }), [
    "INSERT INTO march (id,owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,foeplay,depart,arrive) VALUES (70,'persona-1','ataque',3,?,?,?,?,'[90,0,60,0,0]',0,'[0,0,0,0,0]','',0,0,?,?)",
    [...ONE, ...THREE, Date.now() - HOUR, Date.now()],
  ]);
  const report = await fought(ask);
  const count = (all) => all.reduce((n, v) => n + v, 0);
  const fell = count(report.foe) - count(report.foeLeft);
  assert.ok(fell > 0);
  assert.equal(report.hurt.n, rule(269, fell, 15, 0, 0));
  assert.ok(report.hurt.n > rule(269, fell, 10, 0, 0));

  const place = { land: LAND, levels: LEVELS, mood: {}, shops: [] };
  const chance = (rule(440, 1, 15, 50) + rule(440, 1, 10, 50)) / 200;
  const seen = (grand) => spyOn({ ...place, grand }, 50, 1, chance).why;
  assert.equal(seen({}), undefined);
  assert.equal(seen({ [TOWER]: 5 }), "descubierto");
});

test("A great craft makes more of what its land knows", async (t) => {
  const made = (x, y) => rule(630, rule(13, x, y) % 32);
  const lands = [];
  for (let y = 60; y < 180; y += 4) {
    for (let x = 30; x < 110; x += 4) {
      // Any of the vices, which the neighbours also spend.
      if (rule(24, x, y) && made(x, y) >= 1 && made(x, y) <= 4) {
        lands.push([x, y]);
      }
    }
  }
  const [[x, y]] = lands;
  const { later, look, put } = await country(t);
  const wares = pile([0, 0, 0, 0, 0, 0, 0]);
  await later(put({ wares, x, y }));
  const which = made(x, y) - 1;
  const plain = (await look()).region.flow[which];
  await later(put({ grand: { [CRAFT]: 1 }, wares }));
  const more = (await look()).region.flow[which] - plain;
  // What the neighbours spend is the same, so all the rest is the gift.
  assert.ok(more > 0.5 * rule(631, 10, which) * rule(724, 22, 1, 0), `${more}`);
  assert.ok(more <= 1.3 * rule(631, 10, which) * rule(724, 22, 1, 0));
});

test("The last places for shops sell for less, and never for more than that", async (t) => {
  const SILVER = 6;
  const { later, look, put } = await country(t);
  const HOURS = 5;
  const shop = (stall) => ({
    at: Date.now() - HOURS * 3_600_000,
    grand: { [MARKET]: 1 },
    levels: LEVELS.with(STALLS[stall], 10),
    people: 900,
    res: [20_000, 0, 1000, 0, 0],
    shops: STALLS.map((_, n) => (n === stall ? SILVER : 0)),
  });
  await later(put(shop(0)), put(shop(4), SECOND));
  const [usual, back] = [await look(), await look(SECOND)];
  assert.equal(usual.people, back.people);
  const each = rule(728);
  const sold = 0.35 * (usual.people - rule(309));
  assert.ok(sold > 2 * each, `${sold}`);
  around(
    (usual.res[2] - back.res[2]) / HOURS / 10 / (sold - each),
    // A town works as well as it is loyal.
    rule(501, usual.loyalty.value),
    "what it no longer sells",
    0.1
  );
});

/** The battle that somebody was told about, once it is over. */
async function fought(ask, who = 0) {
  for (const end = Date.now() + 30_000; Date.now() < end; ) {
    const { reports } = await ask({ op: "estado" }, undefined, who);
    const report = reports.find((r) => r.kind === "batalla");
    if (report) {
      return report;
    }
  }
  return assert.fail("Nobody fought");
}

test("Nobody loots what the great store keeps", async (t) => {
  const { ask, later, put } = await country(t);
  const res = [30_000, 9000, 20_000, 15_000, 12_000];
  await later(put({ grand: { [STORE]: 2 }, res, troops: [0, 0, 0, 0, 0] }), [
    "INSERT INTO march (id,owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,foeplay,depart,arrive) VALUES (70,'persona-1','ataque',3,?,?,?,?,'[400,0,800,0,0]',0,'[0,0,0,0,0]','',0,0,?,?)",
    [...ONE, ...THREE, Date.now() - HOUR, Date.now()],
  ]);
  const report = await fought(ask);
  assert.ok(report && !report.won, "It was lost");
  const vault = rule(724, STORE, 2, 0);
  assert.equal(vault, 12_000);
  for (const [r, v] of report.loot.entries()) {
    assert.ok(v <= Math.max(0, res[r] - vault) + 200, `${r}: ${v}`);
  }
  assert.equal(report.loot[1], 0);
  assert.ok(report.loot[0] > 0);
  // What comes from other regions is not in the vault: the store hides the same
  // of it as any other, and they take the same part of all they see.
  const hidden = rule(5, 10);
  const part = report.loot[0] / (res[0] - vault - hidden);
  for (const which of [0, 6]) {
    const sight = WARES[which] - hidden / rule(633, which);
    const taken = report.generos[which];
    assert.ok(Math.abs(taken / sight - part) < 0.03, `${which}: ${taken}`);
  }
});

test("A chapel grows into a church, and both go together", async (t) => {
  const { ask, begin, later, look } = await country(t);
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
  const { begin, later, look, put } = await country(t);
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
