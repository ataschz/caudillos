import assert from "node:assert/strict";
import test from "node:test";
import { past, rules, seat } from "./past.mjs";
import "./workers.mjs";

// The units on the compiled worker: where each one is recruited, what it costs,
// who goes on an errand, who gathers again, and what goes on in the battles from
// before them.

const units = await import("../src/unidades.ts");
const rule = await rules();
const HOUR = 3_600_000;
const SORTS = 11;
const [MILITIA, CAZADOR, GRANADERO, GAUCHO] = [20, 27, 29, 30];
const [CORDOBA, SALTA, MENDOZA] = [5, 8, 12];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sum = (list) => list.reduce((a, b) => a + b, 0);
const men = (n) => [0, 0, 0, 0, 0, 0, 0, n, 0, 0, ...new Array(10).fill(0)];
/** So many of each unit, by what the rules call them. */
const some = (all) =>
  Array.from({ length: SORTS }, (_, n) => all[MILITIA + n] ?? 0);

/** A free cell of a province, close to its city. */
function near(land, far = 3) {
  const [cx, cy] = [rule(22, land, 0), rule(22, land, 1)];
  for (let r = far; r < far + 20; r++) {
    for (let y = cy - r; y <= cy + r; y++) {
      for (const x of [cx - r, cx + r]) {
        if (rule(24, x, y) && rule(13, x, y) % 32 === land) {
          return [x, y];
        }
      }
    }
  }
  return assert.fail("There is no room");
}
const town = (id, owner, [x, y], troops, more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [9, 3, 3, 3, 3, 9, 9, 9, 0, 3],
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: new Array(5).fill(9000),
    rest: 0,
    troops,
    x,
    y,
    ...more,
  },
];

async function open(t, { factions = [2, 4], haste = 1, rows }) {
  const { alive, write } = await past(t, {
    factions,
    rows,
    world: "virreinato-2",
  });
  const wake = () => alive({ DOMINIOS_PRISA: String(haste) });
  let world = await wake();
  const ask = async (order, refused, n = 0) => {
    const { data, status } = await world.play(n, order);
    assert.equal(status, refused ? 409 : 200, JSON.stringify([order, data]));
    if (refused) {
      assert.ok(data.error.includes(refused), data.error);
    }
    return data;
  };
  const look = (n = 0) => ask({ mapa: true, op: "estado" }, "", n);
  const edit = async (...queries) => {
    await world.close();
    await write(queries.map((q) => (Array.isArray(q) ? q : [q, []])));
    world = await wake();
  };
  await look();
  await edit([
    "UPDATE town SET herd=json_set(herd,'$.mules',40,'$.horses',30), people=90, folk=?, barred=?, calm=?",
    [JSON.stringify(men(90)), Date.now() + 9e9, Date.now() + 9e9],
  ]);
  const wait = async (what, n = 0) => {
    for (const end = Date.now() + 20_000; Date.now() < end; ) {
      const state = await look(n);
      if (what(state)) {
        return state;
      }
      await sleep(60);
    }
    return assert.fail(`Never ${what}`);
  };
  /** Those who are on the way get there now. */
  const hurry = () =>
    edit(
      `UPDATE march SET depart=${Date.now()}-(arrive-depart), arrive=${Date.now() + 20}`
    );
  const raw = (...of) => world.ask(...of);
  return { ask, edit, hurry, look, raw, wait };
}
const here = (state, id = 1) => state.towns.find((t) => t.id === id);

test("Each land gives its unit, to whoever has a town there", async (t) => {
  const { ask, edit, look } = await open(t, {
    rows: [
      town(1, 0, near(MENDOZA), [20, 0, 0, 0]),
      town(2, 0, near(SALTA), [0, 0, 0, 0]),
    ],
  });
  const train = (what, id = 1, no = "") =>
    ask({ count: 2, op: "entrenar", town: id, what }, no);
  const before = here(await look());
  const after = here(await train(GRANADERO));
  // It costs what the rules say of that place, and takes a horse of the herd.
  for (const r of [1, 2, 3, 4]) {
    const due = 2 * rule(673, GRANADERO, r, 2, before.x, before.y);
    assert.ok(Math.abs(before.res[r] - after.res[r] - due) < 3, `good ${r}`);
  }
  assert.equal(before.herd.horses - after.herd.horses, 2);
  await train(CAZADOR, 1, "otra tierra");
  await train(GAUCHO, 1, "otra tierra");
  await train(GAUCHO, 2);
  await train(GRANADERO, 2, "otra tierra");
  await train(MILITIA, 2);
  await train(31, 1, "Elegí qué tropa");
  await edit("UPDATE job SET start=0, done=0, each=1");
  const state = await look();
  assert.deepEqual(here(state).troops, [
    ...[20, 0, 2, 0, 0],
    ...some({ [GRANADERO]: 2 }),
  ]);
  assert.deepEqual(here(state, 2).troops, [
    ...[2, 0, 2, 0, 0],
    ...some({ [GAUCHO]: 2, [MILITIA]: 2 }),
  ]);
  // Nothing else has changed for a town that only has common soldiers.
  await edit("UPDATE town SET troops='[20,0,2,0,0]' WHERE id=1");
  assert.deepEqual(here(await look()).troops, [20, 0, 2, 0, 0]);
  await edit(
    "UPDATE town SET levels='[9,3,3,3,3,9,9,5,0,0]' WHERE id=1",
    "DELETE FROM job"
  );
  await train(GRANADERO, 1, "cuartel en nivel 6");
});

test("The militia asks for no wages", async (t) => {
  const { edit, look } = await open(t, {
    rows: [town(1, 0, near(CORDOBA), [30, 0, 0, 0])],
  });
  const paid = here(await look());
  await edit([
    "UPDATE town SET troops=?",
    [JSON.stringify([30, 0, 0, 0, 0, ...some({ [MILITIA]: 30 })])],
  ]);
  const free = here(await look());
  assert.ok(rule(87, 2) > 0);
  const saved = free.rates[2] - paid.rates[2];
  assert.ok(Math.abs(saved - 30 * rule(87, 2)) < 0.1, `${saved}`);
  assert.equal(free.wages, paid.wages);
});

test("Whoever sends an army says which ones go, and nobody is lost", async (t) => {
  const home = near(CORDOBA);
  const other = near(CORDOBA, 8);
  const troops = [20, 10, 0, 0, 0, ...some({ [CAZADOR]: 6, [MILITIA]: 12 })];
  const { ask, edit, hurry, look, wait } = await open(t, {
    rows: [
      town(1, 0, home, [0, 0, 0, 0]),
      town(2, 0, other, [0, 0, 0, 0]),
      town(3, 1, near(CORDOBA, 12), [3, 0, 0, 0]),
    ],
  });
  await edit(["UPDATE town SET troops=? WHERE id=1", [JSON.stringify(troops)]]);
  const go = (going, unidades, more = {}) => ({
    hero: false,
    kind: "refuerzo",
    op: "marchar",
    play: false,
    town: 1,
    troops: going,
    unidades,
    x: other[0],
    y: other[1],
    ...more,
  });
  await ask(go([5, 7, 0], some({ [CAZADOR]: 7 })), "tantas tropas");
  // Nine are common, so ten of them cannot be.
  await ask(go([9, 0, 0], some({})), "tantas tropas");
  await ask(go([5, 0, 0], [1, 2]), "tantas tropas");
  await ask(go([5, 0, 0], some({ [CAZADOR]: 2 })), "tantas tropas");
  // Without saying it, the common ones go first.
  const [first] = (await ask(go([10, 2, 0]))).marches;
  assert.deepEqual(first.troops.slice(0, 3), [10, 2, 0]);
  assert.deepEqual(first.troops.slice(5), some({ [MILITIA]: 2 }));
  await ask({ march: first.id, op: "volver" });
  await hurry();
  const back = await wait((s) => !s.marches.length);
  assert.deepEqual(here(back).troops, troops);

  await ask(go([5, 4, 0], some({ [CAZADOR]: 4, [MILITIA]: 5 })));
  await hurry();
  const state = await wait((s) => !s.marches.length);
  assert.deepEqual(here(state).troops, [
    ...[15, 6, 0, 0, 0],
    ...some({ [CAZADOR]: 2, [MILITIA]: 7 }),
  ]);
  assert.deepEqual(here(state, 2).troops, [
    ...[5, 4, 0, 0, 0],
    ...some({ [CAZADOR]: 4, [MILITIA]: 5 }),
  ]);
  // Those who learn something else are common lancers, never the militia.
  await ask(
    { count: 9, op: "especializar", town: 1, what: 3 },
    "tantas tropas"
  );
  assert.deepEqual(here(await look()).troops, here(state).troops);
});

test("The militia that scatters gathers again in its town", async (t) => {
  const home = near(CORDOBA);
  const all = [30, 0, 0, 0, 0, ...some({ [MILITIA]: 30 })];
  const { edit, look, wait } = await open(t, {
    rows: [
      town(1, 0, home, [0, 0, 0, 0], {
        levels: [5, 3, 3, 3, 3, 5, 5, 3, 0, 0],
      }),
    ],
  });
  await edit(
    ["UPDATE town SET calm=0, barred=0, troops=?", [JSON.stringify(all)]],
    "UPDATE player SET home=0, shield=0",
    [
      "INSERT INTO march (id,owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,foeplay,depart,arrive) VALUES (7,'~p1.0','ataque',0,?,?,?,?,'[10,0,40,0]',0,'[0,0,0,0,0]','',0,0,?,?)",
      [...home, home[0], home[1] + 6, Date.now() - 9000, Date.now()],
    ]
  );
  const state = await wait((s) => s.reports.some((r) => r.kind === "batalla"));
  const fight = state.reports.find((r) => r.kind === "batalla");
  const fell = sum(fight.foe.slice(0, 3)) - sum(fight.foeLeft.slice(0, 3));
  assert.ok(fell > 5, `Only ${fell} fell`);
  const many = Math.round(fell * rule(680, 1, 2));
  assert.equal(fight.juntan.n, many);
  const waiting = here(state).beds.filter((b) => b.loose);
  assert.deepEqual(
    waiting.map((b) => b.n),
    [many]
  );
  const due = fight.juntan.until - fight.at;
  assert.ok(Math.abs(due - rule(681) * HOUR) < 20_000, `${due}`);
  const left = here(state).troops[0];
  await edit("UPDATE herido SET done=1 WHERE loose=1");
  const after = await wait((s) => !here(s).beds.some((b) => b.loose));
  assert.equal(here(after).troops[0], left + many);
  assert.equal(here(after).troops[5], left + many);
  assert.deepEqual((await look()).towns.length, 1);
});

test("They fight, look after a place and help a friend, and all are counted", async (t) => {
  const home = near(CORDOBA);
  const friend = near(CORDOBA, 8);
  const troops = [40, 20, 20, 0, 0, ...some({ [CAZADOR]: 15, [MILITIA]: 20 })];
  const { ask, edit, hurry, look, wait } = await open(t, {
    factions: [2, 2],
    rows: [town(1, 0, home, [0, 0, 0, 0]), town(2, 1, friend, [30, 0, 0, 0])],
  });
  await edit(
    ["UPDATE town SET troops=? WHERE id=1", [JSON.stringify(troops)]],
    "UPDATE player SET home=0, shield=0"
  );
  let camp;
  for (let y = home[1] - 9; y < home[1] + 9 && !camp; y++) {
    for (let x = home[0] - 9; x < home[0] + 9 && !camp; x++) {
      camp = rule(15, x, y) === 1 ? [x, y] : undefined;
    }
  }
  const go = (kind, [x, y], going, unidades, more) => ({
    ...{ hero: false, kind, op: "marchar", play: false, town: 1 },
    ...{ troops: going, unidades, x, y },
    ...more,
  });
  await ask(
    go("ataque", camp, [15, 5, 10], some({ [CAZADOR]: 5, [MILITIA]: 15 }))
  );
  await hurry();
  const fought = await wait((s) => s.reports.some((r) => r.kind === "batalla"));
  const fight = fought.reports.find((r) => r.kind === "batalla");
  assert.deepEqual(fight.sent, [
    ...[15, 5, 10, 0, 0],
    ...some({ [CAZADOR]: 5, [MILITIA]: 15 }),
  ]);
  const n = (list, unit) => list[5 + unit - MILITIA] ?? 0;
  const gone = (unit) => n(fight.sent, unit) - n(fight.left, unit);
  assert.ok(gone(MILITIA) >= 0 && gone(MILITIA) <= 15);
  await hurry();
  await wait((s) => !s.marches.length);
  await edit("UPDATE herido SET done=1");
  const rested = here(await wait((s) => !here(s).beds.length));
  const up = (fight.hurt?.n ?? 0) + (fight.juntan?.n ?? 0);
  const fell = sum(fight.sent.slice(0, 3)) - sum(fight.left.slice(0, 3));
  assert.equal(sum(rested.troops.slice(0, 3)), 80 - fell + up);

  // A post that only the hunters of Córdoba look after.
  const post = near(CORDOBA, 5);
  await ask({
    ...{ food: 2000, kind: "puesto", name: "La Tranca", op: "levantar" },
    ...{ town: 1, troops: [0, 10, 0], unidades: some({ [CAZADOR]: 10 }) },
    ...{ x: post[0], y: post[1] },
  });
  await hurry();
  const { posts } = await wait((s) => s.posts.length);
  assert.deepEqual(posts[0].troops.slice(5), some({ [CAZADOR]: 10 }));

  // Of those who go to a friend, each one is still who he was.
  const [x, y] = friend;
  const lent = some({ [MILITIA]: 4 });
  const [out] = (
    await ask({
      ...{ food: 3000, op: "defender", town: 1, x, y },
      ...{ troops: [6, 0, 0], unidades: lent },
    })
  ).marches;
  assert.deepEqual(out.troops, [6, 0, 0, 0, 0, ...lent]);
  await hurry();
  const host = await wait((s) => s.auxilio?.aca?.length, 1);
  assert.deepEqual(host.auxilio.aca[0].troops, [6, 0, 0, 0, 0, ...lent]);
  const last = here(await look());
  assert.equal(
    sum(last.troops.slice(0, 3)),
    sum(rested.troops.slice(0, 3)) - 16
  );
  assert.equal(n(last.troops, MILITIA), n(rested.troops, MILITIA) - 4);
});

test("A battle that had begun goes on with its rules", async (t) => {
  const home = near(CORDOBA);
  const there = near(CORDOBA, 7);
  const { ask, edit, hurry, raw, wait } = await open(t, {
    rows: [town(1, 0, home, [30, 0, 0, 0]), town(2, 1, there, [20, 0, 0, 0])],
  });
  await edit(
    "UPDATE town SET calm=0, barred=0",
    "UPDATE player SET home=0, shield=0"
  );
  await ask({
    hero: false,
    kind: "ataque",
    op: "marchar",
    play: true,
    town: 1,
    troops: [25, 0, 0],
    x: there[0],
    y: there[1],
  });
  await hurry();
  const { battles } = await wait((s) => s.battles?.length);
  const enter = async () => {
    const { data } = await raw("entrar", {
      id: battles[0].id,
      seat: seat(0, 2),
    });
    return data.fight.setup;
  };
  const now = await enter();
  assert.equal(Math.floor(now[0] / 640) % 2, 1);
  assert.deepEqual(now.slice(53, 55), [3, 5]);
  await edit("UPDATE battle SET trip=json_remove(trip,'$.era')");
  const old = await enter();
  assert.equal(old[0], now[0] - 640);
});

test("An army with units adds up, and keeps everybody", () => {
  const army = [10, 6, 4, 0, 0, ...some({ [CAZADOR]: 6, [MILITIA]: 3 })];
  assert.equal(units.sum(army), 20);
  assert.deepEqual(units.split(army).slice(0, 3), [7, 0, 4]);
  assert.deepEqual(units.fighters(units.joined(units.split(army))), army);
  assert.equal(units.tidy([1, 2, 3, 0, 0, ...some({})]).length, 5);
  // There are never more of a unit than there are of its arm.
  assert.equal(units.tidy([2, 0, 0, 0, 0, ...some({ [MILITIA]: 5 })])[5], 2);
  // Common soldiers are the first to go when only the arms are known.
  const fewer = units.regroup([5, 6, 4, 0, 0], army);
  assert.equal(fewer[5], 3);
  assert.deepEqual(units.add([1, 0, 0, 0, 0], army).slice(0, 3), [11, 6, 4]);
  assert.equal(units.less(army, army).some(Boolean), false);
  // Militia half, and the line a fifth or nothing: see regather in the rules.
  assert.equal(units.scattered([4, 0, 0], 2), undefined);
  const back = units.scattered([8, 0, 0, 0, 0, ...some({ [MILITIA]: 8 })], 2);
  assert.deepEqual([back[0], back[5]], [4, 4]);
});
