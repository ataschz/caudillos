import assert from "node:assert/strict";
import test from "node:test";
import { past, revised, rules, ways } from "./past.mjs";

const NEW = "virreinato-2";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const rule = await rules();
const way = await ways();
const OUTPOST = 2;
/** What the list of an outpost never says, and signs of it anywhere else. */
const TOO_MUCH = /4321|persona-|"at"|route/;
const THE_LIST = /pasaron|passed|noted|"why":"vuelve"/;
const HASTE = 700;
const LEVELS = [8, 1, 1, 1, 1, 6, 6, 0, 0, 6, ...new Array(7).fill(0)];
const apart = ([a, b], [x, y]) => Math.max(Math.abs(a - x), Math.abs(b - y));
const cities = Array.from({ length: 36 }, (_, n) => [
  rule(22, n + 1, 0),
  rule(22, n + 1, 1),
]);

/** Two places with a road between them, and a spot in the middle of it. */
function crossing() {
  // The Camino Real, between Buenos Aires and Córdoba.
  const { cells } = way(cities[0], cities[4]);
  for (let n = 12; n < cells.length - 24; n++) {
    const middle = cells[n + 9];
    const ends = [cells[n], cells[n + 18]].map(([x, y]) =>
      [0, 1, -1].flatMap((i) => [0, 1, -1].map((j) => [x + i, y + j]))
    );
    const [from] = ends[0].filter((cell) => rule(24, ...cell));
    const [to] = ends[1].filter((cell) => rule(24, ...cell));
    if (
      !(from && to && rule(58, ...middle)) ||
      rule(15, ...middle) ||
      cities.some((c) => apart(c, middle) < 4)
    ) {
      continue;
    }
    const direct = way(from, to).cells;
    if (direct.some((cell) => apart(cell, middle) === 0)) {
      return { from, middle, to };
    }
  }
  return assert.fail("There is no such road");
}
const { from, middle, to } = crossing();
/** Somewhere near the outpost for whoever owns it. */
const lair = [6, 7, 8, 9]
  .flatMap((n) => [n, -n].map((j) => [middle[0], middle[1] + j]))
  .find((cell) => rule(24, ...cell));

const town = (id, owner, [x, y], more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: LEVELS.slice(0, 10),
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: new Array(5).fill(50_000),
    rest: 0,
    troops: [60, 40, 20, 1],
    x,
    y,
    ...more,
  },
];

/** 0 has a town on each side of the outpost of 1. */
async function open(t, factions = [2, 3, 3], more = [], env = {}) {
  const how = { ...env, DOMINIOS_PRISA: String(HASTE) };
  const { alive, write } = await past(t, {
    factions,
    rows: [town(1, 0, from), town(2, 0, to), town(3, 1, lair), ...more],
    world: NEW,
  });
  let world = await alive(how);
  const ask = async (n, order, refused) => {
    const { data, status } = await world.play(n, order);
    if (refused) {
      assert.equal(status, 409, JSON.stringify(order));
      assert.ok(data.error.includes(refused), data.error);
    } else {
      assert.equal(status, 200, `${JSON.stringify(order)} ${data.error}`);
    }
    return data;
  };
  const wait = async (n, what) => {
    for (const end = Date.now() + 25_000; Date.now() < end; ) {
      const state = await ask(n, { mapa: true, op: "estado" });
      if (what(state)) {
        return state;
      }
      await sleep(50);
    }
    return assert.fail(`Waited too long for ${what}`);
  };
  const edit = async (...queries) => {
    await world.close();
    await write(queries.map((q) => (Array.isArray(q) ? q : [q, []])));
    world = await alive(how);
  };
  const still = (s) => !s.marches.length;
  await ask(0, { op: "estado" });
  await ask(1, {
    food: 2000,
    kind: "puesto",
    name: "La Tranca",
    op: "levantar",
    town: 3,
    troops: [10, 0, 0],
    x: middle[0],
    y: middle[1],
  });
  const { posts } = await wait(1, (s) => s.posts.length);
  // Nobody has seen it yet.
  await edit("DELETE FROM known");
  return {
    ask,
    edit,
    post: posts[0].id,
    raw: (...a) => world.ask(...a),
    still,
    wait,
  };
}

const send = (more = {}) => ({
  goods: [1000, 0, 0, 400, 7],
  op: "enviar",
  to: 2,
  town: 1,
  ...more,
});
const reinforce = (more = {}) => ({
  hero: false,
  kind: "refuerzo",
  op: "marchar",
  play: false,
  town: 1,
  troops: [10, 0, 5],
  x: to[0],
  y: to[1],
  ...more,
});

test("An outpost charges whoever goes by", async (t) => {
  const { ask, edit, post, still, wait } = await open(t);
  // Merchants leave a tenth, unless told otherwise.
  let state = await ask(0, send());
  const [cart] = state.marches;
  assert.ok(!JSON.stringify(state).includes("La Tranca"), "a surprise");
  state = await wait(0, still);
  const [fresh, told] = state.reports;
  assert.equal(fresh.kind, "comercio");
  assert.deepEqual(fresh.loot, [900, 0, 0, 360, 7]);
  assert.equal(told.kind, "peaje");
  assert.deepEqual(told.tolls, [
    { loot: [100, 0, 0, 40, 0], place: "La Tranca", user: "Persona1" },
  ]);
  // It costs money but not time, and from now on it is known.
  assert.equal(told.at, cart.arrive);
  const seen = state.map.posts.find((p) => p[2] === middle[0]);
  assert.deepEqual(seen.slice(1, 7), [
    OUTPOST,
    ...middle,
    3,
    "La Tranca",
    "Persona1",
  ]);
  assert.deepEqual(seen[8], [10, 2]);

  // The town of an army pays two of gold for each soldier.
  await edit(
    "UPDATE town SET res='[900,900,900,900,900]', levels='[1,1,0,0,0,0,9,0,0,0,0,0,0,0,0,0,0]' WHERE id=1"
  );
  await ask(0, reinforce());
  state = await wait(0, still);
  const paid = state.reports.find(
    (r) => r.kind === "peaje" && r.tolls[0].loot[2]
  );
  assert.deepEqual(paid.tolls[0].loot, [0, 0, 30, 0, 0]);
  const chest = (await ask(1, { op: "estado" })).posts[0];
  assert.deepEqual(chest.chest, [100, 0, 30, 40, 0]);
  assert.deepEqual(chest.rules, {
    aliados: [0, 0],
    faccion: [0, 0],
    resto: [10, 2],
    salvo: [],
  });

  // The chest goes home by cart.
  await ask(0, { op: "recaudar", post, town: 1 }, "ya no es tuyo");
  state = await ask(1, { op: "recaudar", post, town: 3 });
  assert.deepEqual(state.posts[0].chest, [0, 0, 0, 0, 0]);
  assert.deepEqual(state.marches[0].loot, [100, 0, 30, 40, 0]);
  await ask(1, { op: "recaudar", post, town: 3 }, "nada que llevar");
  state = await wait(1, still);
  assert.equal(state.reports[0].kind, "comercio");
});

test("Animals pay in gold for what they are worth", async (t) => {
  const { ask, edit, still, wait } = await open(t);
  const herd = (horses, mules) =>
    JSON.stringify({
      horses,
      mares: 0,
      mules,
      owed: [0, 0, 0, 0],
      plan: [2, 1, 1],
    });
  await edit(`UPDATE town SET herd='${herd(9, 9)}'`);
  const drove = send({ goods: [0, 0, 0, 0, 0], horses: 5, mules: 2 });
  const before = (await ask(0, drove)).towns[0].res[2];
  let state = await wait(0, still);
  // A tenth of 5 horses and 2 mules, and all of them get there.
  const owed = Math.floor((5 * rule(331, 5) + 2 * rule(331, 6)) / 10);
  const tolls = state.reports.find((r) => r.kind === "peaje");
  assert.deepEqual(tolls.tolls[0].loot, [0, 0, owed, 0, 0]);
  assert.ok(state.towns[0].res[2] < before);
  assert.deepEqual(
    state.towns.map(({ herd: h }) => [h.horses, h.mules]),
    [
      [4, 7],
      [14, 11],
    ]
  );
  // Nobody is turned away for not having enough.
  await edit(
    "UPDATE town SET res='[900,900,0,900,900]', levels='[1,1,0,0,0,6,9,0,0,6,0,0,0,0,0,0,0]' WHERE id=1"
  );
  await ask(0, drove, "falta");
  await ask(0, { ...drove, horses: 1, mules: 1 });
  state = await wait(0, still);
  assert.deepEqual(
    [state.towns[1].herd.horses, state.towns[1].herd.mules],
    [15, 12]
  );
});

test("The rules say who goes through and for how much", async (t) => {
  const { ask, post, raw, still, wait } = await open(t, [2, 3, 2]);
  const decree = { faccion: [0, 0], op: "reglas", post, resto: [20, 4] };
  await ask(1, { ...decree, resto: [25, 4] }, "Elegí cuánto");
  await ask(1, { ...decree, resto: [7, 4] }, "Elegí cuánto");
  await ask(1, { ...decree, resto: [20, 5] }, "Elegí cuánto");
  await ask(1, { ...decree, faccion: undefined }, "Elegí cuánto");
  await ask(0, decree, "ya no es tuyo");
  const deal = (user) => [{ pago: [0, 0], user }];
  await ask(1, { ...decree, salvo: deal("Nadie") }, "No conocemos a nadie");
  let state = await ask(1, { ...decree, salvo: deal("persona0") });
  assert.deepEqual(state.posts[0].rules.salvo, [
    { pago: [0, 0], user: "Persona0" },
  ]);
  // Persona0 has a deal.
  await ask(0, send());
  state = await wait(0, still);
  assert.deepEqual(state.reports[0].loot, [1000, 0, 0, 400, 7]);
  assert.ok(!state.reports.some((r) => r.kind === "peaje"));
  // Without it, a fifth.
  await ask(1, { ...decree, salvo: [] });
  await ask(0, send());
  state = await wait(0, still);
  assert.deepEqual(state.reports[0].loot, [800, 0, 0, 320, 6]);
  // Whoever leaves takes their name along.
  await ask(1, { ...decree, salvo: deal("Persona0") });
  assert.equal((await raw("olvidar", { id: "persona-0" })).status, 200);
  assert.deepEqual((await ask(1, { op: "estado" })).posts[0].rules.salvo, []);
});

test("Whoever will not pay goes around", async (t) => {
  const { ask, post, still, wait } = await open(t);
  const near = (route) => {
    let least = 99;
    for (let n = 3; n < route.length; n += 3) {
      for (let k = 0; k <= 20; k++) {
        const [x, y] = [0, 1].map(
          (i) => route[n - 3 + i] + ((route[n + i] - route[n - 3 + i]) * k) / 20
        );
        least = Math.min(least, apart([x, y], middle));
      }
    }
    return least;
  };
  let state = await ask(0, send({ paso: "rodear" }));
  const [first] = state.marches;
  assert.ok(near(first.route) < 1, "nobody knew that it was there");
  state = await wait(0, (s) => s.marches[0]?.arrive !== first.arrive);
  const [later] = state.marches;
  assert.ok(later, "they found another way");
  assert.ok(later.arrive > first.arrive);
  assert.equal(later.depart, first.depart);
  assert.ok(near(later.route) > 2);
  state = await wait(0, still);
  assert.deepEqual(state.reports[0].loot, [1000, 0, 0, 400, 7]);

  // Now that they know, they take the other way from the beginning.
  state = await ask(0, send({ paso: "rodear" }));
  assert.ok(near(state.marches[0].route) > 2);
  assert.equal(
    state.marches[0].arrive - state.marches[0].depart,
    Math.round(
      (way(from, to, [middle]).cost * rule(12, 0, 2, 0) * 1000) / HASTE
    )
  );
  // And so does everybody when it is closed.
  await ask(1, { faccion: [-1, -1], op: "reglas", post, resto: [-1, -1] });
  state = await ask(0, reinforce());
  const [army] = state.marches.filter((m) => m.kind === "refuerzo");
  state = await wait(0, still);
  assert.equal(state.reports[0].kind, "refuerzo");
  assert.ok(near(army.route) > 2 || state.reports[0].at > army.arrive);
  assert.deepEqual(
    (await ask(1, { op: "estado" })).posts[0].chest,
    [0, 0, 0, 0, 0]
  );
});

test("Whoever was told to wait waits until it opens", async (t) => {
  const { ask, post, still, wait } = await open(
    t,
    undefined,
    [],
    revised(0.0003)
  );
  const gate = (fee) => ({ faccion: fee, op: "reglas", post, resto: fee });
  await ask(1, gate([-1, -1]));
  const ruta = { cierre: "esperar" };
  let state = await ask(0, send({ ruta }));
  const [first] = state.marches;
  state = await wait(0, (s) => s.marches[0]?.arrive !== first.arrive);
  const [later] = state.marches;
  assert.equal(later.kind, "comercio");
  // They look again every hour.
  const hour = (rule(605, 0) * 3_600_000) / HASTE;
  assert.ok(Math.abs(later.arrive - first.arrive - hour) < 20);
  await ask(1, gate([0, 0]));
  state = await wait(0, still);
  assert.deepEqual(state.reports[0].loot, [1000, 0, 0, 400, 7]);
  assert.ok(!state.reports.some((r) => r.kind === "cerrado"));
  assert.equal(state.reports[0].place, "Pueblo 2");
  const { passed } = (await ask(1, { op: "estado" })).posts[0];
  assert.ok(!passed || passed.length === 1);
});

test("Whoever was told to come back does so at once", async (t) => {
  const { ask, post, still, wait } = await open(
    t,
    undefined,
    [],
    revised(0.0003)
  );
  await ask(1, { faccion: [-1, -1], op: "reglas", post, resto: [-1, -1] });
  await ask(0, send({ ruta: { cierre: "volver" } }));
  const state = await wait(0, still);
  assert.deepEqual(
    state.reports.map((r) => r.kind),
    ["comercio", "cerrado"]
  );
  assert.equal(state.reports[0].place, "Pueblo 1");
});

test("Carts without a town pay until the revision, and then no more", async (t) => {
  for (const [env, loot, paid] of [
    [{}, [900, 0, 0, 360, 7], 1],
    [revised(100), [1000, 0, 0, 400, 7], 0],
  ]) {
    const { ask, edit, post, still, wait } = await open(t, [2, 3, 3], [], env);
    await ask(1, { faccion: [0, 0], op: "reglas", post, resto: [10, 2] });
    await ask(0, send());
    // They lose the town that they left while they are on their way.
    const now = Date.now();
    await edit("UPDATE town SET owner='persona-2' WHERE id=1", [
      "UPDATE march SET depart=?, arrive=?",
      [now + 2000, now + 8000],
    ]);
    const { reports } = await wait(0, still);
    assert.deepEqual(reports.find((r) => r.kind === "comercio").loot, loot);
    assert.equal(reports.filter((r) => r.kind === "peaje").length, paid);
  }
});

test("An army can force its way through", async (t) => {
  const { ask, still, wait } = await open(t);
  // Something in the chest first.
  await ask(0, send());
  await wait(0, still);
  await ask(0, reinforce({ paso: "fuerza", troops: [40, 25, 15] }));
  let state = await wait(0, (s) => s.reports.some((r) => r.kind === "batalla"));
  const battle = state.reports.find((r) => r.kind === "batalla");
  assert.deepEqual(
    [battle.won, battle.place, battle.post],
    [true, "La Tranca", OUTPOST]
  );
  assert.equal(battle.loot[3], 40, "what was in the chest");
  assert.ok(battle.loot[0] > 0);
  state = await wait(0, still);
  // They went on to where they were going.
  const last = state.reports.find((r) => r.kind === "refuerzo");
  assert.equal(last.place, "Pueblo 2");
  assert.deepEqual(last.loot, battle.loot);
  assert.deepEqual(last.troops.slice(0, 3), battle.left);
  const victim = await ask(1, { op: "estado" });
  assert.deepEqual(victim.posts, []);
  assert.equal(victim.reports[0].side, 1);
});

test("Those who have just arrived go through and nobody is trapped", async (t) => {
  const { ask, edit, post, still, wait } = await open(t);
  await ask(1, { faccion: [-1, -1], op: "reglas", post, resto: [-1, -1] });
  await edit([
    "UPDATE player SET shield=? WHERE id='persona-0'",
    [Date.now() + 86_400_000],
  ]);
  await ask(0, send());
  let state = await wait(0, still);
  assert.deepEqual(state.reports[0].loot, [1000, 0, 0, 400, 7]);
  assert.ok(state.shield > state.now);

  // An army that was already on the other side comes back when it closes.
  await edit(
    "UPDATE player SET shield=0 WHERE id='persona-0'",
    "DELETE FROM known",
    [
      "INSERT INTO march (owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,depart,arrive,trip) VALUES ('persona-0','vuelta',1,?,?,?,?,'[5,0,0,0]',0,'[0,0,0,0,0]','',0,?,?,?)",
      [
        ...from,
        ...to,
        Date.now(),
        Date.now() + 3000,
        JSON.stringify({
          route: [...to, 0, ...middle, 5000, ...from, 10_000],
          side: 2,
        }),
      ],
    ]
  );
  state = await wait(0, still);
  assert.ok(!state.reports.some((r) => r.kind === "cerrado"));
});

test("Where an outpost can be and where nobody can settle", async (t) => {
  const { ask, wait } = await open(t, [2, 3, 3]);
  const raise = (x, y, more = {}) => ({
    food: 1000,
    kind: "puesto",
    name: "Otro puesto",
    op: "levantar",
    town: 1,
    troops: [10, 0, 0],
    x,
    y,
    ...more,
  });
  const firm = (c) => rule(24, ...c) && !rule(58, ...c);
  const beside = [3, 4, 5]
    .map((j) => [middle[0], middle[1] + j])
    .find((c) => firm(c) && apart(c, lair));
  await ask(0, raise(...beside), "sobre un camino");
  await ask(0, raise(...middle, { troops: [3, 0, 0] }), "entre 8 y 45");
  // Too close to the other one: nobody knew, so they come back.
  const { cells } = way(from, to);
  const n = cells.findIndex(([x, y]) => x === middle[0] && y === middle[1]);
  const close = cells
    .slice(n + 3, n + 7)
    .find(
      (c) =>
        rule(58, ...c) &&
        !rule(15, ...c) &&
        [from, to].every((o) => apart(o, c) > 2)
    );
  if (close) {
    await ask(0, raise(...close));
    const state = await wait(0, (s) =>
      s.reports.some((r) => r.kind === "ocupado")
    );
    assert.equal(state.posts.length, 0);
    await wait(0, (s) => !s.marches.length);
  }
  const free = [-2, -1, 0, 1, 2]
    .flatMap((i) =>
      [-2, -1, 0, 1, 2].map((j) => [middle[0] + i, middle[1] + j])
    )
    .find((c) => rule(24, ...c) && apart(c, middle));
  if (free) {
    await ask(0, {
      kind: "fundar",
      name: "Vecino",
      op: "marchar",
      town: 1,
      x: free[0],
      y: free[1],
    });
    const state = await wait(0, (s) => !s.marches.length);
    assert.equal(state.towns.length, 2);
    assert.equal(state.towns[0].troops[3], 1);
  }
});

test("What was in a chest goes back into it when there is no way home", async (t) => {
  const { ask, edit, post, still, wait } = await open(t);
  await edit([
    "UPDATE post SET chest='[100,0,30,40,0]',botin=? WHERE id=?",
    [
      JSON.stringify({
        horses: 1,
        mules: 2,
        wares: [3, 0, 0, 0, 0, 0, 0],
        rifles: 4,
      }),
      post,
    ],
  ]);
  await ask(1, { op: "recaudar", post, town: 3 });
  // Somebody closes the door of the town itself.
  await edit([
    "INSERT INTO post (owner,kind,x,y,name,town,troops,food,at,due,warned,refill,rules) VALUES ('persona-0',2,?,?,'El Cerrojo',1,'[10,0,0]',2000,?,?,0,0,?)",
    [
      lair[0] + 1,
      lair[1],
      Date.now(),
      Date.now() + 3_600_000,
      JSON.stringify({
        faction: 2,
        friends: [-1, -1],
        named: {},
        rest: [-1, -1],
        since: 0,
      }),
    ],
  ]);
  const state = await wait(1, still);
  assert.ok(state.reports.some((r) => r.kind === "cerrado"));
  assert.deepEqual(
    state.posts[0].chest,
    [100, 0, 30, 40, 0, 1, 2, 3, 0, 0, 0, 0, 0, 0]
  );
  assert.equal(state.posts[0].fusiles, 4);
});

test("Nobody takes an outpost while its people are out fighting for it", async (t) => {
  const { ask, edit, post, wait } = await open(t);
  await edit(
    ["UPDATE post SET troops='[0,0,0]' WHERE id=?", [post]],
    [
      "INSERT INTO battle (id,owner,origin,town,x,y,troops,hero,foeowner,foe,foehero,play,foeplay,until,since,post,trip) VALUES ('x','persona-0',1,0,?,?,'[5,0,0,0]',0,'persona-1','[10,0,0]',0,1,1,?,?,?,'{}')",
      [...middle, Date.now() + 3_600_000, Date.now(), post],
    ],
    [
      "INSERT INTO march (owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,depart,arrive,trip) VALUES ('persona-0','puesto',1,?,?,?,?,'[10,0,0,0]',0,'[500,0,0,0,0]','El Vivo',0,?,?,'{}')",
      [...middle, ...from, Date.now(), Date.now() + 500],
    ]
  );
  const state = await wait(0, (s) =>
    s.reports.some((r) => r.kind === "ocupado")
  );
  assert.deepEqual(state.posts, []);
  assert.equal((await ask(1, { op: "estado" })).posts[0].name, "La Tranca");
});

test("The owner sees who went by, and nothing else", async (t) => {
  const { ask, edit, raw } = await open(
    t,
    [2, 3, 2],
    [town(4, 2, [lair[0], lair[1] + 1])]
  );
  const list = async () => (await ask(1, { op: "estado" })).posts[0].pasaron;
  assert.deepEqual(await list(), []);
  // One of each on the way, in this order. The number of soldiers is easy to
  // find if it gets out.
  const route = [...from, 0, ...middle, 100, ...to, 10_000];
  const trip = (more = {}) => ({ route, side: 2, ...more });
  const caravan = (all) => {
    const now = Date.now();
    return all.map(([owner, kind, troops, wood, more], n) => [
      "INSERT INTO march (owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,depart,arrive,trip) VALUES (?,?,?,?,?,?,?,?,0,?,'',0,?,?,?)",
      [
        owner,
        kind,
        // The town that they left.
        owner === "persona-2" ? 4 : 1,
        ...to,
        ...from,
        JSON.stringify([troops, 0, 0, 0]),
        JSON.stringify([0, wood, 0, 0, 0]),
        now + n * 5 - 10_000,
        now + n * 5 + 590_000,
        JSON.stringify(trip(more)),
      ],
    ]);
  };
  const before = "UPDATE post SET rules=json_set(rules,'$.since',0)";
  const toll = { loot: [0, 0, 1, 0, 0], place: "Otro", user: "Alguien" };
  await edit(
    before,
    ...caravan([
      ["persona-0", "comercio", 0, 100],
      ["persona-0", "ataque", 4321, 0],
      ["persona-0", "chasqui", 0, 0],
      ["persona-2", "vuelta", 4321, 0],
      ["persona-2", "comercio", 0, 0],
      ["persona-2", "refuerzo", 4321, 0, { tolls: [toll, toll] }],
      ["~c1", "ataque", 4321, 0, { side: undefined }],
    ])
  );
  const state = await ask(1, { op: "estado" });
  const [mine] = state.posts;
  assert.deepEqual(mine.pasaron, [
    { user: "Contrabandistas", why: "fuera" },
    { user: "Persona2", why: "dos" },
    { cart: true, user: "Persona2", why: "vacia" },
    // A chasqui and some who go home: one line, and nobody can tell them apart.
    { why: "vuelve" },
    { user: "Persona0" },
    { cart: true, loot: [0, 10, 0, 0, 0], user: "Persona0" },
  ]);
  // Neither how many, nor when, nor where to, nor an id.
  assert.doesNotMatch(JSON.stringify(mine.pasaron), TOO_MUCH);
  // Everybody paid what they always did.
  assert.deepEqual(mine.chest, [0, 10, 4321 * 2, 0, 0]);
  // Nobody else hears about it, nor that there is a list.
  for (const n of [0, 2]) {
    const other = JSON.stringify(await ask(n, { mapa: true, op: "estado" }));
    assert.doesNotMatch(other, THE_LIST);
  }
  // It is still there after waking up, once each.
  await edit("DELETE FROM march WHERE kind='chasqui'");
  assert.equal((await list()).length, 6);

  // Alone, a chasqui is the same as somebody who goes home.
  const alone = [];
  for (const kind of ["chasqui", "vuelta"]) {
    await edit(
      "DELETE FROM march",
      "UPDATE post SET passed='[]'",
      ...caravan([["persona-0", kind, 7, 0]])
    );
    alone.push(await list());
  }
  assert.deepEqual(alone, [[{ why: "vuelve" }], [{ why: "vuelve" }]]);

  // Only the last ten, and whoever leaves the game takes their name along.
  await edit(
    "DELETE FROM march",
    ...caravan(
      Array.from({ length: 12 }, (_, n) => [
        `persona-${n % 2 ? 0 : 2}`,
        "comercio",
        0,
        100 * (n + 1),
      ])
    )
  );
  const last = await list();
  assert.equal(last.length, 10);
  assert.equal(last[0].loot[1], 120);
  assert.equal((await raw("olvidar", { id: "persona-0" })).status, 200);
  assert.ok((await list()).every(({ user }) => user === "Persona2"));
  assert.equal((await list()).length, 5);

  // No guard, no list.
  await edit(
    "DELETE FROM march",
    "UPDATE post SET passed='[]', troops='[0,0,0]'",
    ...caravan([["persona-2", "comercio", 0, 100]])
  );
  const [empty] = (await ask(1, { op: "estado" })).posts;
  assert.deepEqual(empty?.pasaron ?? [], []);
});

test("Being written down does not change what is paid", async (t) => {
  const { ask, edit, post, still, wait } = await open(t, [2, 3, 2]);
  // As the posts were before there was a list.
  await edit("ALTER TABLE post DROP COLUMN passed");
  await ask(1, { faccion: [0, 0], op: "reglas", post, resto: [0, 0] });
  await ask(0, send());
  let state = await wait(0, still);
  assert.deepEqual(state.reports[0].loot, [1000, 0, 0, 400, 7]);
  await ask(1, { faccion: [0, 0], op: "reglas", post, resto: [20, 4] });
  await ask(0, send());
  state = await wait(0, still);
  assert.deepEqual(state.reports[0].loot, [800, 0, 0, 320, 6]);
  const [mine] = (await ask(1, { op: "estado" })).posts;
  assert.deepEqual(mine.pasaron, [
    { cart: true, loot: [200, 0, 0, 80, 1], user: "Persona0" },
    { cart: true, user: "Persona0", why: "reglas" },
  ]);
});
