import assert from "node:assert/strict";
import test from "node:test";
import { past, rules } from "./past.mjs";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const rule = await rules();
/** Free cells of a province where nobody lives close by. */
const spots = [];
for (let y = 20; y < 240; y += 3) {
  for (let x = 20; x < 200; x += 3) {
    if (rule(24, x, y) && !rule(90, x, y) && rule(13, x, y) % 32 === 1) {
      spots.push([x, y]);
    }
  }
}
const [FIRST, SECOND, THIRD, FRIEND, FOE, FAR] = [0, 8, 16, 24, 32, 40].map(
  (n) => spots[n]
);
const SMALL = [3, 2, 1, 1, 1, 4, 3, 1, 0, 1];
const LARGE = [8, 4, 3, 3, 3, 6, 7, 3, 2, 4];

const town = (id, owner, [x, y], more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: SMALL,
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: new Array(5).fill(1000),
    rest: 0,
    troops: [9, 4, 2, 0],
    x,
    y,
    ...more,
  },
];
const put = (table, row) => {
  const values = Object.values(row).map((v) =>
    v && typeof v === "object" ? JSON.stringify(v) : v
  );
  return [
    `INSERT INTO ${table} (${Object.keys(row)}) VALUES (${values.map(() => "?")})`,
    values,
  ];
};
const march = (id, owner, kind, origin, from, to, more = {}) =>
  put("march", {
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
    trip: { pace: 9000, route: [...from, 0, ...to, 10_000], side: 2 },
    troops: [0, 0, 0, 0, 0],
    x: to[0],
    y: to[1],
    ...more,
  });
const root = (id, origin, rank) =>
  put("raiz", { at: 0, hungry: 0, origin, rank, step: 99, town: id });
/** Somebody who has to choose, and when the next thing happens to them. */
const chooses = (owner, at, until = at, chosen = 0) => [
  put("eleccion", { at, owner: `persona-${owner}`, town: chosen }),
  put("corte", { at: 0, until }),
];

async function open(t, rows, factions = [2, 2, 3]) {
  const { alive, write } = await past(t, {
    factions,
    rows,
    world: "virreinato-2",
  });
  let world = await alive();
  await world.play(0, { op: "estado" });
  return {
    edit: async (queries, bindings) => {
      await world.close();
      await write(queries.map((q) => (Array.isArray(q) ? q : [q, []])));
      world = await alive(bindings);
    },
    look: async (n = 0) =>
      (await world.play(n, { mapa: true, op: "estado" })).data,
    play: (n, order) => world.play(n, order),
    rows: async (table) => (await world.ask("respaldo")).data.tables[table],
    world: () => world,
  };
}
const near = (a, b, by) => assert.ok(Math.abs(a - b) <= by, `${a} ${b}`);
const sum = (list) => list.reduce((a, b) => a + b, 0);
const told = (state, que) =>
  state.reports.filter((r) => r.kind === "eleccion" && r.que === que);

test("Everybody with several towns from before is told once, and carts are paid back", async (t) => {
  const { edit, look, rows } = await open(t, [
    town(1, 0, FIRST),
    town(2, 0, SECOND, { levels: LARGE, troops: [9, 4, 2, 1] }),
    town(3, 1, THIRD),
    town(4, 1, FRIEND),
    town(5, 2, FOE),
  ]);
  // In a world of the tests nothing of this happens by itself.
  assert.deepEqual(await rows("corte"), []);
  assert.equal((await look()).eleccion, undefined);
  // The second town of this one came from an expedition.
  await edit([root(4, 3, 1)], { DOMINIOS_SUERTE: "" });
  const before = Date.now();
  const state = await look();
  const { eleccion } = state;
  near(eleccion.until, before + 5 * DAY, 60_000);
  assert.deepEqual([eleccion.gana, eleccion.town], [2, 0]);
  assert.deepEqual(
    eleccion.opciones.map((o) => o.town),
    [1, 2]
  );
  assert.equal(told(state, "aviso").length, 1);
  // The cart is not there, and what it cost is.
  const [cart] = told(state, "carretas");
  assert.deepEqual(cart.loot, [800, 800, 800, 800, 200]);
  const [, second] = state.towns;
  assert.equal(second.troops[3], 0);
  near(second.res[2], 1800, 60);
  for (const n of [1, 2]) {
    const other = await look(n);
    assert.equal(other.eleccion, undefined);
    assert.deepEqual(told(other, "aviso"), []);
  }
  // Waking up again does not begin it again.
  await edit([], { DOMINIOS_SUERTE: "" });
  assert.equal((await look()).eleccion.until, eleccion.until);
  assert.equal(told(await look(), "aviso").length, 1);
  assert.equal((await rows("corte")).length, 1);
});

test("They choose and change their mind until the date, and only among those", async (t) => {
  const { edit, look, play } = await open(t, [
    town(1, 0, FIRST),
    town(2, 0, SECOND, { levels: LARGE }),
    town(3, 0, THIRD),
    town(4, 1, FRIEND),
  ]);
  const until = Date.now() + 2 * DAY;
  await edit([root(3, 1, 2), ...chooses(0, until - DAY, until)]);
  const pick = async (id, n = 0) => await play(n, { op: "elegir", town: id });
  assert.equal((await pick(1)).data.eleccion.town, 1);
  assert.equal((await pick(2)).data.eleccion.town, 2);
  // Neither an expedition, nor what is not theirs, nor nonsense.
  for (const id of [3, 4, 99, "1", null]) {
    assert.equal((await pick(id)).status, 409, String(id));
  }
  assert.equal((await pick(4, 1)).status, 409);
  assert.equal((await pick(1)).data.eleccion.town, 1);
  // The last day they are told again, and can still change it.
  await edit([`UPDATE eleccion SET at=${Date.now() - 1}`]);
  const last = await look();
  assert.equal(last.towns.length, 3);
  const [news] = told(last, "ultimo");
  assert.deepEqual([news.place, news.yours], ["Pueblo 1", true]);
  assert.equal((await pick(2)).data.eleccion.town, 2);
  assert.equal(told(await look(), "ultimo").length, 1);
});

test("What can move does, as it was told, and the rest stays behind", async (t) => {
  const { edit, look, rows } = await open(t, [
    town(1, 0, FIRST, { res: [5000, 4000, 90_000, 100, 0] }),
    town(2, 0, SECOND, { levels: LARGE }),
    town(3, 0, THIRD),
    town(4, 1, FRIEND),
  ]);
  const soon = Date.now() + HOUR;
  const load = [100, 200, 0, 0, 0];
  const route = { pace: 9000, side: 2 };
  const way = (a, b) => ({ ...route, route: [...a, 0, ...b, 10_000] });
  await edit([
    root(3, 1, 2),
    ...chooses(0, Date.now() + 9 * DAY),
    `UPDATE town SET riders=2, troops='[9,4,2,0,3]', herd=json_set(herd,'$.mares',5,'$.horses',7,'$.mules',4) WHERE id=1`,
    "UPDATE player SET home=1 WHERE id='persona-0'",
    put("job", {
      done: soon,
      each: HOUR,
      kind: "obra",
      qty: 1,
      start: 0,
      town: 1,
      what: 1,
    }),
    put("job", {
      done: soon,
      each: HOUR,
      kind: "tropa",
      qty: 3,
      start: 0,
      town: 1,
      what: 2,
    }),
    put("herido", { done: soon, folk: 1, town: 1, troops: [2, 0, 0] }),
    put("lanza", { home: 0, many: 6, town: 1 }),
    put("mejora", { level: 2, town: 1, what: 0 }),
    put("espera", { at: 0, told: 0, town: 1, trade: 0, what: 2, why: "" }),
    put("chapel", {
      done: 1,
      mission: 1,
      owner: "persona-0",
      since: 0,
      town: 1,
    }),
    put("convoy", {
      at: Date.now() + DAY,
      every: 24,
      loot: load,
      owner: "persona-0",
      pass: "pagar",
      sent: -1,
      target: 3,
      town: 1,
      why: "",
    }),
    put("convoy", {
      at: Date.now() + DAY,
      every: 24,
      loot: load,
      owner: "persona-0",
      pass: "pagar",
      sent: -1,
      target: 1,
      town: 2,
      why: "",
    }),
    put("post", {
      at: Date.now(),
      due: Date.now() + 90 * HOUR,
      food: 2000,
      kind: 1,
      name: "Mangrullo",
      owner: "persona-0",
      refill: 0,
      town: 1,
      troops: [3, 0, 0],
      warned: 0,
      x: FAR[0],
      y: FAR[1],
    }),
    // Soldiers of each in the town of the other.
    put("auxilio", {
      due: soon,
      origin: 4,
      owner: "persona-1",
      since: 0,
      town: 1,
      troops: [5, 0, 0],
      until: 0,
    }),
    put("auxilio", {
      due: soon,
      fed: Date.now(),
      food: 50,
      origin: 1,
      owner: "persona-0",
      road: 1,
      since: 0,
      town: 4,
      troops: [4, 0, 0],
      until: soon,
    }),
    put("happening", {
      kind: "oferta",
      level: 0,
      owner: "persona-0",
      province: 0,
      since: 0,
      terms: [3, 300, 1, 10],
      town: 1,
      until: soon,
      x: FIRST[0],
      y: FIRST[1],
    }),
    put("happening", {
      kind: "oferta",
      level: 1,
      owner: "persona-1",
      province: 0,
      since: 0,
      terms: [3, 300, 1, 10],
      town: 4,
      until: soon,
      x: FRIEND[0],
      y: FRIEND[1],
    }),
    march(1, 0, "vuelta", 1, FAR, FIRST, {
      loot: load,
      trip: way(FAR, FIRST),
      troops: [3, 0, 1, 0, 0],
    }),
    march(2, 1, "venta", 4, FRIEND, FIRST, { loot: load }),
    march(3, 0, "ataque", 1, FIRST, FOE, { troops: [6, 0, 0, 0, 0] }),
    march(4, 1, "refuerzo", 4, FRIEND, FIRST, {
      trip: { ...way(FRIEND, FIRST), gift: "persona-0" },
      troops: [2, 0, 0, 0, 0],
    }),
  ]);
  const before = await look();
  const [one, two, three] = before.towns;
  // The card says what is going to happen.
  const option = before.eleccion.opciones.find((o) => o.town === 2);
  assert.deepEqual(option.troops, [9, 4, 2, 0, 3]);
  assert.deepEqual(option.animales, [5, 7, 4]);
  const store = rule(4, LARGE[5]);
  near(option.loot[2], 2 * store - two.res[2], 5);
  near(option.pierde.loot[2], one.res[2] - option.loot[2], 5);
  assert.equal(option.gente + option.pierde.gente, one.people);

  await edit([
    `UPDATE corte SET until=${Date.now() - 1}`,
    `UPDATE eleccion SET at=${Date.now() - 1}, town=2`,
  ]);
  const after = await look();
  assert.equal(after.eleccion, undefined);
  assert.deepEqual(
    after.towns.map((o) => o.id),
    [2, 3]
  );
  const [stays, later] = after.towns;
  assert.deepEqual(
    stays.troops,
    two.troops.map((n, k) => n + [9, 4, 2, 0, 3][k])
  );
  assert.deepEqual(
    [stays.herd.mares, stays.herd.horses, stays.herd.mules],
    [two.herd.mares + 5, two.herd.horses + 7, two.herd.mules + 4]
  );
  assert.deepEqual(stays.levels, two.levels);
  assert.equal(stays.riders, two.riders + 2);
  near(stays.people, two.people + option.gente, 6);
  // Half of the work comes back with the rest, and so does the offer.
  const half = rule(1, 1, SMALL[1] + 1, 1) * rule(472);
  near(stays.res[1], two.res[1] + one.res[1] + half, 30);
  near(stays.res[3], two.res[3] + one.res[3] + 300 + half, half + 30);
  near(stays.res[2], 2 * store, 30);
  // What was going on goes on there.
  assert.deepEqual(
    stays.jobs.map((j) => [j.kind, j.qty]),
    [["tropa", 3]]
  );
  assert.equal(sum(stays.beds.map((b) => b.n)), 3);
  assert.equal((await rows("lanza")).find((l) => l.town === 2).many, 6);
  assert.equal(after.hero.home, 2);
  assert.deepEqual(
    after.convoys.map((c) => [c.town, c.target]),
    [[2, 3]]
  );
  assert.deepEqual(
    after.posts.map((p) => p.town),
    [2]
  );
  // Whoever goes there gets there when they were going to.
  const roads = await rows("march");
  const back = roads.find((m) => m.id === 1);
  const was = before.marches.find((m) => m.id === 1);
  assert.deepEqual([back.x, back.y, back.arrive], [...SECOND, was.arrive]);
  const sold = roads.find((m) => m.id === 2);
  assert.deepEqual([sold.x, sold.y], SECOND);
  assert.equal(roads.find((m) => m.id === 3).origin, 2);
  // Those of the friend are on their way home, and ours go back to the other.
  const theirs = roads.filter((m) => m.owner === "persona-1" && m.id !== 2);
  assert.deepEqual(
    theirs.map((m) => [m.kind, m.x, m.y]),
    [
      ["vuelta", ...FRIEND],
      ["vuelta", ...FRIEND],
    ]
  );
  const [lent, ...more] = await rows("auxilio");
  assert.deepEqual([lent.origin, more.length], [2, 0]);
  assert.ok(lent.road >= 1);
  assert.deepEqual(await rows("happening"), []);
  // The expedition is the second one now, and its people came from here.
  assert.deepEqual([three.raiz.rank, later.raiz.rank], [2, 1]);
  assert.equal(later.raiz.origin, 2);
  near(three.raiz.share, 0.3, 1e-9);
  near(later.raiz.share, 0.4, 1e-9);
  // Nothing is left of it but a mark.
  for (const table of ["chapel", "mejora", "espera", "eleccion"]) {
    assert.deepEqual(await rows(table), [], table);
  }
  for (const table of ["job", "herido", "lanza", "raiz", "convoy"]) {
    assert.ok(!(await rows(table)).some((r) => r.town === 1), table);
  }
  assert.deepEqual(
    after.map.ruinas.map((r) => r.slice(0, 3)),
    [[...FIRST, "Pueblo 1"]]
  );
  const [news] = told(after, "hecho");
  assert.deepEqual([news.place, news.left], ["Pueblo 2", ["Pueblo 1"]]);
  assert.deepEqual(news.troops, [9, 4, 2, 0, 3]);

  // Everything that was on the road gets home.
  await edit(["UPDATE march SET depart=depart-7200000, arrive=arrive-7200000"]);
  const end = await look();
  assert.ok(end.towns[0].troops[0] >= stays.troops[0] + 3);
  assert.equal((await rows("town")).filter((r) => r.owner).length, 3);
});

test("Whoever says nothing keeps the largest, and a fight is waited for", async (t) => {
  const { edit, look, rows } = await open(t, [
    town(1, 0, FIRST),
    town(2, 0, SECOND, { levels: LARGE }),
    town(3, 0, THIRD),
    town(5, 2, FOE),
  ]);
  const fight = (id, where, [x, y], since) =>
    put("battle", {
      foe: [9, 4, 2],
      foehero: 0,
      foeowner: "persona-0",
      foeplay: 0,
      hero: 0,
      id,
      origin: 5,
      owner: "persona-2",
      play: 0,
      since,
      town: where,
      troops: [5, 0, 0, 0, 0],
      until: Date.now() + HOUR,
      x,
      y,
    });
  await edit([
    ...chooses(0, Date.now() - 1),
    fight("viva", 1, FIRST, Date.now()),
    fight("espera", 3, THIRD, 0),
  ]);
  const during = await look();
  assert.equal(during.towns.length, 3);
  const [waits] = await rows("eleccion");
  assert.ok(waits.at > Date.now());
  // Too late to choose.
  await edit([
    "DELETE FROM battle WHERE id='viva'",
    "UPDATE eleccion SET at=1",
  ]);
  const { towns, reports } = await look();
  // Three become one, with the soldiers of the three.
  assert.deepEqual(
    towns.map((o) => o.id),
    [2]
  );
  assert.deepEqual(towns[0].troops.slice(0, 3), [27, 12, 6]);
  assert.equal(reports.filter((r) => r.que === "hecho")[0].left.length, 2);
  // Whoever was at the gates found nobody and goes back.
  assert.deepEqual(await rows("battle"), []);
  const [home] = await rows("march");
  assert.deepEqual([home.owner, home.kind], ["persona-2", "vuelta"]);
});

test("A ruin is a free place that nobody can fight for, until somebody settles", async (t) => {
  const { edit, look, play, rows, world } = await open(t, [
    town(1, 0, FIRST),
    town(2, 0, SECOND, { levels: LARGE }),
    town(4, 1, [FIRST[0] + 3, FIRST[1]], {
      levels: LARGE,
      res: new Array(5).fill(9000),
      troops: [9, 4, 2, 1],
    }),
    town(5, 2, FOE),
  ]);
  await edit([
    ...chooses(0, Date.now() - 1),
    march(1, 2, "ataque", 5, FOE, FIRST, { troops: [6, 0, 0, 0, 0] }),
  ]);
  await look();
  // Whoever sees the place sees the mark, and the rest know nothing.
  assert.deepEqual(
    (await look(1)).map.ruinas.map((r) => r[2]),
    ["Pueblo 1"]
  );
  assert.deepEqual((await look(2)).map.ruinas, []);
  // Those who were going to attack it turn round.
  await edit([`UPDATE march SET arrive=${Date.now() - 1} WHERE id=1`]);
  const late = await look(2);
  assert.equal(late.reports[0].kind, "vacio");
  assert.equal(late.marches[0].kind, "vuelta");
  const { status, data } = await play(1, {
    name: "Nuevo",
    kind: "fundar",
    op: "marchar",
    town: 4,
    x: FIRST[0],
    y: FIRST[1],
  });
  assert.equal(status, 200, data.error);
  await edit(["UPDATE march SET arrive=1, depart=0 WHERE kind='fundar'"]);
  const state = await look(1);
  assert.deepEqual(
    state.towns.map((o) => o.name),
    ["Pueblo 4", "Nuevo"]
  );
  assert.deepEqual(state.map.ruinas, []);
  assert.deepEqual(await rows("ruina"), []);
  // Nobody keeps anything of somebody who left.
  await edit([
    put("ruina", { at: 1, name: "X", owner: "persona-0", x: 1, y: 1 }),
    put("eleccion", { at: Date.now() + DAY, owner: "persona-0", town: 0 }),
  ]);
  await world().ask("olvidar", { id: "persona-0" });
  assert.deepEqual(await rows("ruina"), []);
  assert.deepEqual(await rows("eleccion"), []);
});
