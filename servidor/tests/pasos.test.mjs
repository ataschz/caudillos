import assert from "node:assert/strict";
import test from "node:test";
import { past, rules, ways } from "./past.mjs";

const rule = await rules();
const way = await ways();
const HASTE = 700;
const GUARD = 4;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const reach = ([a, b], [x, y]) => Math.max(Math.abs(a - x), Math.abs(b - y));
const cities = Array.from({ length: 36 }, (_, n) => [
  rule(22, n + 1, 0),
  rule(22, n + 1, 1),
]);
const [cols, rows] = [rule(23, 0), rule(23, 1)];
const free = (cell) => rule(24, ...cell) > 0;

/** A pass with a place to live on each bank and another for whoever holds it. */
function crossing(wanted) {
  for (let n = 0; n < cols * rows; n++) {
    const pass = [n % cols, Math.floor(n / cols)];
    const [x, y] = pass;
    if (
      !(rule(600, x, y) && wanted(pass)) ||
      rule(15, x, y) ||
      cities.some((c) => reach(c, pass) < 4)
    ) {
      continue;
    }
    const around = (far) =>
      Array.from({ length: (2 * far + 1) ** 2 }, (_, i) => [
        x + (i % (2 * far + 1)) - far,
        y + Math.floor(i / (2 * far + 1)) - far,
      ]).filter((cell) => reach(cell, pass) === far && free(cell));
    const beside = around(1)[0];
    const ends = [...around(4), ...around(5)];
    for (const from of beside ? ends : []) {
      const to = ends.find((cell) => {
        const { cells = [] } =
          reach(cell, from) > 6 ? way(from, cell, [], 2) : {};
        return cells.some((c) => reach(c, pass) === 0);
      });
      const lair =
        to &&
        [7, 8, 9]
          .flatMap(around)
          .find((c) => reach(c, from) > 3 && reach(c, to) > 3);
      if (lair) {
        return { beside, from, lair, pass, to };
      }
    }
  }
  return assert.fail("There is no such pass");
}
const ford = crossing((cell) => !rule(611, ...cell));
const gate = crossing((cell) => rule(611, ...cell));

const town = (id, owner, [x, y], more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [8, 1, 1, 1, 1, 6, 6, 0, 0, 6],
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: new Array(5).fill(8000),
    rest: 0,
    troops: [60, 40, 20, 1],
    x,
    y,
    ...more,
  },
];

/** 0 has a town on each side of the pass. 1 and 2 are of the same faction, and
 * 1 lives near. */
async function open(t, { from, lair, to }, { env, more = [], near } = {}) {
  const { alive, write } = await past(t, {
    factions: [2, 3, 3],
    rows: [town(1, 0, from), town(2, 0, to), near ?? town(3, 1, lair), ...more],
    world: "virreinato-2",
  });
  const how = { ...env, DOMINIOS_PRISA: String(HASTE) };
  let world = await alive(how);
  const ask = async (n, order, refused) => {
    const { data, status } = await world.play(n, order);
    assert.equal(status, refused ? 409 : 200, JSON.stringify([order, data]));
    if (refused) {
      assert.ok(data.error.includes(refused), data.error);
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
  await ask(0, { op: "estado" });
  return { ask, edit, wait };
}
const hold = ([x, y], at, troops, more = {}) => ({
  food: 3000,
  kind: "guardia",
  name: `Guardia ${at}`,
  op: "levantar",
  town: at,
  troops,
  x,
  y,
  ...more,
});
const decree = (post, more = {}) => ({
  faccion: [0, 0],
  op: "reglas",
  post,
  resto: [-1, -1],
  salvo: [],
  ...more,
});
const send = (more = {}) => ({
  goods: [1000, 0, 0, 400, 0],
  op: "enviar",
  to: 2,
  town: 1,
  ...more,
});
const told = (kind) => (s) => s.reports.some((r) => r.kind === kind);
const still = (s) => !s.marches.length;
const shown = (s, { pass }) =>
  s.map.posts.find(([, , x, y]) => x === pass[0] && y === pass[1]);

test("Whoever arrives first holds a pass, and closes it", async (t) => {
  const { ask, wait } = await open(t, ford);
  const { pass } = ford;
  await ask(1, hold([pass[0], pass[1] + 30], 3, [10, 0, 0]), "en un paso");
  await ask(1, hold(pass, 3, [2, 0, 0]), "entre");
  await ask(1, hold(pass, 3, [10, 0, 0]));
  let state = await wait(1, (s) => s.posts.length);
  const [post] = state.posts;
  assert.deepEqual([post.kind, post.food > 1000], [GUARD, true]);
  assert.deepEqual(post.rules.resto, [10, 2]);
  assert.equal(state.limits.puesto[0], 1, "it counts as an outpost");
  await ask(1, hold(pass, 3, [10, 0, 0]), "ya lo tenés");
  await ask(1, { food: 500, op: "abastecer", post: post.id, town: 3 }, "Comen");

  // It charges like any other, and then lets nobody through.
  await ask(0, send());
  state = await wait(0, told("peaje"));
  await wait(0, still);
  await ask(1, decree(post.id));
  await ask(0, send());
  state = await ask(0, { mapa: true, op: "estado" });
  // Whoever sees it knows who closed it, and goes by another one.
  const row = shown(state, ford);
  assert.ok(row[6]);
  assert.deepEqual(row.slice(8), [[-1, -1], 1]);
  const { route } = state.marches[0];
  for (let n = 0; n < route.length; n += 3) {
    assert.ok(reach([route[n], route[n + 1]], pass) > 0);
  }
  state = await wait(0, still);
  assert.equal(state.towns[1].res[3] > 8000, true);
  // A deal of one's own counts for more than the rest.
  await ask(1, decree(post.id, { aliados: [5, 1] }));
  state = await ask(1, { op: "estado" });
  assert.deepEqual(state.posts[0].rules.aliados, [5, 1]);
});

test("Whoever comes later takes it by fighting, and stays", async (t) => {
  const { ask, wait } = await open(t, ford, {
    more: [town(4, 2, ford.beside)],
  });
  const { pass } = ford;
  await ask(1, hold(pass, 3, [5, 0, 0]));
  await wait(1, (s) => s.posts.length);
  // Nobody throws out their own people.
  await ask(2, hold(pass, 4, [10, 0, 0]), "misma facción");
  await ask(0, hold(pass, 1, [20, 15, 10]));
  let state = await wait(0, (s) => s.posts.length);
  assert.equal(state.posts[0].kind, GUARD);
  const fight = state.reports.find((r) => r.kind === "batalla");
  assert.equal(fight.won, true);
  assert.deepEqual(state.posts[0].troops, fight.left);
  assert.ok(state.posts[0].food > 1000, "what they took and what they won");
  state = await wait(1, told("batalla"));
  assert.deepEqual(state.posts, []);

  // Those who fight for it and lose go home.
  await ask(1, hold(pass, 3, [4, 0, 0]));
  state = await wait(
    1,
    (s) =>
      s.reports.filter((r) => r.kind === "batalla" && r.side === 0).length &&
      still(s)
  );
  assert.deepEqual(state.posts, []);
});

test("A closed pass never stops newcomers nor empty carts", async (t) => {
  const { ask, edit, wait } = await open(t, ford);
  await ask(1, hold(ford.pass, 3, [10, 0, 0]));
  await wait(1, (s) => s.posts.length);
  /** Whoever was on the way finds it closed, as they are from now on. */
  const meet = (loot, shield) => [
    [
      "UPDATE post SET rules=?",
      [
        JSON.stringify({
          faction: 3,
          friends: [0, 0],
          named: {},
          rest: [-1, -1],
          since: 0,
        }),
      ],
    ],
    ["UPDATE player SET shield=? WHERE id='persona-0'", [shield]],
    [
      "UPDATE march SET loot=?, arrive=?+arrive-depart, depart=?",
      [JSON.stringify(loot), Date.now() + 3000, Date.now() + 3000],
    ],
  ];
  const arrived = async (loot, shield) => {
    await edit([
      "UPDATE post SET rules=json_set(rules,'$.rest',json('[0,0]'))",
      [],
    ]);
    await ask(0, send());
    await edit(...meet(loot, shield));
    return wait(0, still);
  };
  const sent = [1000, 0, 0, 400, 0];
  let state = await arrived(sent, Date.now() + 3_600_000);
  assert.ok(!told("cerrado")(state), "newcomers");
  state = await arrived([0, 0, 0, 0, 0], 0);
  assert.ok(!told("cerrado")(state), "empty carts");
  // And the same carts with a load do not get through.
  await arrived(sent, 0);
  const [{ passed }] = (await ask(1, { op: "estado" })).posts.map(
    ({ pasaron }) => ({ passed: pasaron.map(({ why }) => why) })
  );
  assert.ok(passed.includes("nuevo") && passed.includes("vacia"), passed);
});

test("When they run out of food they leave, and the pass is free", async (t) => {
  const { ask, edit, wait } = await open(t, ford);
  await ask(1, hold(ford.pass, 3, [10, 0, 0]));
  const { posts } = await wait(1, (s) => s.posts.length);
  await ask(1, decree(posts[0].id));
  await edit([
    "UPDATE post SET food=0, warned=1, due=?, at=?",
    [Date.now(), Date.now()],
  ]);
  const state = await wait(1, (s) => !s.posts.length && still(s));
  assert.ok(told("abandono")(state));
  assert.equal(state.towns[0].troops[0], 60);
  await ask(0, send());
  const after = await wait(0, still);
  assert.ok(!(told("peaje")(after) || told("cerrado")(after)));
});

test("Whoever lives next to it holds it from home", async (t) => {
  const near = town(3, 1, ford.beside, {
    levels: [1, 1, 1, 1, 1, 6, 6, 0, 0, 0],
  });
  const { ask, edit, wait } = await open(t, ford, { near });
  // Without a market, without food to choose, and it is no outpost.
  await ask(1, hold(ford.pass, 3, [10, 0, 0], { food: undefined }));
  let state = await wait(1, (s) => s.posts.length);
  assert.equal(state.limits.puesto[0], 0);
  const day = state.posts[0].eats * 24;
  await edit([
    "UPDATE post SET food=0, warned=1, due=?, at=?",
    [Date.now(), Date.now()],
  ]);
  state = await wait(1, (s) => s.posts[0]?.food > day / 2);
  assert.ok(!(told("escasez")(state) || told("abandono")(state)));
  // With nothing at home either, they go back.
  await edit(
    ["UPDATE post SET food=0, warned=1, due=?, at=?", [Date.now(), Date.now()]],
    ["UPDATE town SET res='[0,0,0,0,0]', at=? WHERE id=3", [Date.now()]]
  );
  state = await wait(1, (s) => !s.posts.length);
  assert.ok(told("abandono")(state));
});

test("Nobody closes the passes of the great cities", async (t) => {
  const { ask, edit, wait } = await open(t, gate);
  await ask(1, hold(gate.pass, 3, [10, 0, 0]));
  const { posts } = await wait(1, (s) => s.posts.length);
  const [{ id }] = posts;
  await ask(1, decree(id), "no se cierran");
  await ask(
    1,
    decree(id, { aliados: [-1, 0], resto: [0, 0] }),
    "no se cierran"
  );
  await ask(1, decree(id, { resto: [20, 4] }));
  // One that was closed before nobody could pays the most, and goes through.
  const old = {
    faction: 3,
    friends: [0, 0],
    named: {},
    rest: [-1, -1],
    since: 0,
  };
  await edit(["UPDATE post SET rules=?", [JSON.stringify(old)]]);
  await ask(0, send());
  const state = await wait(0, (s) => told("peaje")(s) && still(s));
  const { tolls } = state.reports.find((r) => r.kind === "peaje");
  assert.equal(tolls[0].loot[0], (1000 * rule(60, 0)) / 100);
  assert.deepEqual(shown(state, gate).slice(8), [
    [rule(60, 0), rule(60, 1)],
    0,
  ]);
});

/** A guard that closes the pass for everybody, or asks for something. */
const block = async ({ ask, wait }, fee) => {
  await ask(1, hold(ford.pass, 3, [10, 0, 0]));
  const { posts } = await wait(1, (s) => s.posts.length);
  await ask(1, decree(posts[0].id, { resto: fee }));
  return posts[0].id;
};
const reinforce = (more = {}) => ({
  hero: false,
  kind: "refuerzo",
  op: "marchar",
  town: 1,
  troops: [20, 0, 0],
  x: ford.to[0],
  y: ford.to[1],
  ...more,
});
const through = { por: [ford.pass] };
const only = (s, kind) => s.reports.filter((r) => r.kind === kind);

test("Told to go by a closed pass, they go by another and say so", async (t) => {
  const world = await open(t, ford);
  const { ask, wait } = world;
  await block(world, [-1, -1]);
  const state = await ask(0, send({ ruta: through }));
  const { route } = state.marches[0];
  assert.ok(
    route.some((v, n) => n % 3 === 0 && reach([v, route[n + 1]], ford.pass) < 1)
  );
  const after = await wait(0, still);
  assert.ok(!told("cerrado")(after));
  const [{ place, por, user, why }] = only(after, "desvio");
  assert.deepEqual(por, [ford.pass]);
  assert.deepEqual([place, user, why], ["Guardia 3", "Persona1", undefined]);
  assert.equal(only(after, "comercio")[0].place, "Pueblo 2");
});

test("A pass that charges is not a closed one", async (t) => {
  const world = await open(t, ford);
  const { ask, edit, wait } = world;
  await block(world, [10, 2]);
  // Whoever would rather go around does not stand there waiting for nothing.
  let state = await ask(
    0,
    send({ paso: "rodear", ruta: { ...through, cierre: "esperar" } })
  );
  const [first] = state.marches;
  state = await wait(0, (s) => s.marches[0]?.arrive !== first.arrive);
  const [later] = state.marches;
  const waits = ({ route }) => {
    let all = 0;
    for (let n = 3; n < route.length; n += 3) {
      if (route[n] === route[n - 3] && route[n + 1] === route[n - 2]) {
        all += route[n + 2] - route[n - 1];
      }
    }
    return all;
  };
  assert.equal(waits(later), 0);
  state = await wait(0, still);
  assert.ok(!(told("cerrado")(state) || told("peaje")(state)));
  assert.equal(only(state, "desvio")[0].why, "peaje");
  assert.equal(only(state, "comercio")[0].place, "Pueblo 2");

  // Nor does an army go back because its town has no gold for it.
  await edit("UPDATE town SET res='[8000,8000,0,8000,8000]' WHERE id=1");
  await ask(0, reinforce({ ruta: { ...through, cierre: "volver" } }));
  state = await wait(0, (s) => still(s) && only(s, "desvio").length === 2);
  assert.ok(!told("cerrado")(state));
  assert.equal(only(state, "desvio")[0].why, "oro");
  assert.equal(only(state, "refuerzo")[0].place, "Pueblo 2");
});

/** When somebody began to stand still, from 0 to 10.000, or nothing. */
const stop = ({ route }) => {
  for (let n = 3; n < route.length; n += 3) {
    if (
      route[n] === route[n - 3] &&
      route[n + 1] === route[n - 2] &&
      route[n + 2] > route[n - 1]
    ) {
      return route[n - 1];
    }
  }
};

test("Going back takes what they walked, and not what they waited", async (t) => {
  const world = await open(t, ford);
  const { ask, wait } = world;
  await block(world, [-1, -1]);
  const ruta = { ...through, cierre: "esperar" };
  let state = await ask(0, reinforce({ ruta }));
  const [{ arrive, id }] = state.marches;
  // Some hours in front of the guard.
  const hour = (rule(605, 0) * 3_600_000) / HASTE;
  state = await wait(0, (s) => s.marches[0]?.arrive > arrive + hour * 2.5);
  const [m] = state.marches;
  const walked = (stop(m) / 10_000) * (m.arrive - m.depart);
  state = await ask(0, { march: id, op: "volver" });
  const [back] = state.marches;
  assert.equal(back.kind, "vuelta");
  assert.ok(
    Math.abs(back.arrive - back.depart - Math.max(1000, walked)) < 100,
    `${back.arrive - back.depart}, ${walked}`
  );
  state = await wait(0, still);
  assert.equal(state.towns[0].troops[0], 60);
});

test("After waiting as long as they can, they look for another way", async (t) => {
  const world = await open(t, ford);
  const { ask, edit, wait } = world;
  await block(world, [-1, -1]);
  const ruta = { ...through, cierre: "esperar" };
  let state = await ask(0, send({ ruta }));
  const { arrive } = state.marches[0];
  await wait(0, (s) => s.marches[0]?.arrive > arrive);
  const ago = Date.now() - (rule(605, 1) * 3_600_000) / HASTE;
  await edit([
    "UPDATE march SET trip=json_set(trip,'$.wait.since',?)",
    [Math.round(ago)],
  ]);
  state = await wait(0, still);
  assert.ok(!told("cerrado")(state));
  assert.equal(only(state, "desvio").length, 1);
  assert.equal(only(state, "comercio")[0].place, "Pueblo 2");
});

test("What they walked off the road still counts after a fight", async (t) => {
  const world = await open(t, ford);
  const { ask, edit, wait } = world;
  await block(world, [-1, -1]);
  await edit("UPDATE town SET troops='[400,0,0,0]' WHERE id=1");
  await ask(
    0,
    reinforce({ paso: "fuerza", ruta: through, troops: [400, 0, 0] })
  );
  // As if they had come from far away, five days off any road.
  await edit([
    "UPDATE march SET trip=json_set(trip,'$.astray',?)",
    [Math.round((120 * 3_600_000) / HASTE)],
  ]);
  const state = await wait(0, (s) => told("rezagados")(s) && still(s));
  const fight = only(state, "batalla")[0];
  assert.equal(fight.won, true);
  const [{ ill, lost }] = only(state, "rezagados");
  const left = fight.left[0];
  const least = rule(604, left, 120);
  assert.ok(ill + lost >= Math.floor(least), `${ill + lost}, ${least}`);
  assert.ok(ill + lost < least * 1.3);
});

/** With the revision going on for long, and a pact already written. */
const revised = {
  env: { DOMINIOS_REVISION: new Date(Date.now() - 1e10).toISOString() },
};
const signed = (a, b) => [
  "INSERT INTO alianza (a,b,since) VALUES (?,?,?)",
  [`persona-${a}`, `persona-${b}`, Date.now()],
];

test("A pact goes by a closed pass for free, unless the owner asks", async (t) => {
  const world = await open(t, ford, revised);
  const { ask, edit, wait } = world;
  const id = await block(world, [-1, -1]);
  await edit(signed(0, 1));
  await ask(0, hold(ford.pass, 1, [10, 0, 0]), "Tenés un pacto");
  await ask(0, send({ ruta: through }));
  let state = await wait(0, still);
  for (const kind of ["cerrado", "desvio", "peaje"]) {
    assert.ok(!told(kind)(state), kind);
  }
  await ask(1, decree(id, { aliados: [10, 2] }));
  await ask(0, send({ ruta: through }));
  state = await wait(0, (s) => told("peaje")(s) && still(s));
  assert.equal(only(state, "peaje")[0].tolls[0].loot[0], 100);
  // Whoever breaks their word may take it.
  const taking = hold(ford.pass, 1, [20, 15, 10], { traicion: true });
  state = await ask(0, taking);
  assert.deepEqual(state.pactos.vigentes, []);
  await wait(0, (s) => s.posts.length);
});

/** How close a way gets to a place. */
const closest = (cells, place) =>
  Math.min(...cells.map((cell) => reach(cell, place)));
/** A trip from the same town with a place halfway that is easy to go around. */
function valley([x, y]) {
  for (let i = 0; i < 31 * 31; i++) {
    const to = [x + (i % 31) - 15, y + Math.floor(i / 31) - 15];
    if (reach(to, [x, y]) < 9 || !free(to)) {
      continue;
    }
    const { cells } = way([x, y], to, [], 2);
    const half = cells[Math.floor(cells.length / 2)];
    if (
      half &&
      free(half) &&
      !cells.some((c) => rule(600, ...c)) &&
      Math.min(...[to, [x, y], ford.lair].map((c) => reach(c, half))) > 3 &&
      closest(way([x, y], to, [], 2, [half, ford.lair]).cells, half) > 2
    ) {
      return { half, to };
    }
  }
  return assert.fail("There is no such trip");
}

test("By the land of allies they keep off the towns of the rest", async (t) => {
  const { half, to } = valley(ford.from);
  const { ask, edit, wait } = await open(
    t,
    { ...ford, to },
    { ...revised, more: [town(4, 2, half)] }
  );
  const nearest = async (ruta) => {
    const { marches } = await ask(0, send({ ruta }));
    const { route } = marches[0];
    await wait(0, still);
    const turns = route.length / 3;
    const spots = Array.from({ length: turns }, (_, n) =>
      route.slice(n * 3, n * 3 + 2)
    );
    // The way only says where it turns.
    const steps = spots.slice(1).flatMap(([a, b], n) => {
      const [u, v] = spots[n];
      return Array.from({ length: 21 }, (_, k) => [
        u + ((a - u) * k) / 20,
        v + ((b - v) * k) / 20,
      ]);
    });
    return closest(steps, half);
  };
  assert.ok((await nearest()) < 1);
  assert.ok((await nearest({ modo: "aliada" })) > 2);
  await edit(signed(0, 2));
  assert.ok((await nearest({ modo: "aliada" })) < 1);
});

test("Carts with nothing but wares are not empty ones", async (t) => {
  const world = await open(t, ford, revised);
  const { ask, edit, wait } = world;
  const id = await block(world, [10, 2]);
  const stock = [0, 0, 500, 0, 0, 0, 0];
  await edit([
    "UPDATE town SET wares=? WHERE id=1",
    [JSON.stringify({ stock })],
  ]);
  const wares = { generos: [0, 0, 400, 0, 0, 0, 0], goods: [0, 0, 0, 0, 0] };
  await ask(0, send({ ...wares, ruta: through }));
  let state = await wait(0, (s) => told("peaje")(s) && still(s));
  const [{ loot }] = only(state, "peaje")[0].tolls;
  const owed = Math.floor((400 * rule(633, 2)) / 10);
  assert.deepEqual(loot, [0, 0, owed, 0, 0], "they pay what it is worth");
  const got = (s) => Math.round(s.towns[1].wares.stock[2]);
  assert.ok(got(state) > 390, "and all of it gets there");
  // Closed, they do not get through.
  await ask(1, decree(id));
  await ask(0, {
    ...send({ ...wares, ruta: { ...through, cierre: "volver" } }),
    generos: [0, 0, 50, 0, 0, 0, 0],
  });
  state = await wait(0, (s) => told("cerrado")(s) && still(s));
  assert.ok(got(state) < 440);
});

test("Nobody takes the empty post of whoever they may not attack", async (t) => {
  const { ask, edit, wait } = await open(t, ford, revised);
  await ask(1, hold(ford.pass, 3, [10, 0, 0]));
  await wait(1, (s) => s.posts.length);
  const shield = (until) => [
    "UPDATE player SET shield=? WHERE id='persona-1'",
    [until],
  ];
  await edit(
    "UPDATE post SET kind=2, troops='[0,0,0]'",
    shield(Date.now() + 3_600_000)
  );
  const taking = hold(ford.pass, 1, [10, 0, 0]);
  await ask(0, taking, "no se lo podés sacar");
  // Nor if the peace came while they were on their way.
  await edit(shield(0));
  await ask(0, taking);
  await edit(signed(0, 1), [
    "UPDATE march SET arrive=?+arrive-depart, depart=?",
    [Date.now() + 3000, Date.now() + 3000],
  ]);
  let state = await wait(0, still);
  assert.deepEqual([state.posts.length, told("ocupado")(state)], [0, true]);
  await ask(0, taking, "Tenés un pacto");
  // And it is there for whoever may.
  await edit("DELETE FROM alianza");
  await ask(0, taking);
  state = await wait(0, (s) => s.posts.length);
  assert.equal(state.posts[0].kind, GUARD);
});

/** So many of each unit, by what the rules call them, and a whole army. */
const some = (all) => Array.from({ length: 11 }, (_, n) => all[20 + n] ?? 0);
const army = (arms, all) => [...arms, 0, 0, ...some(all)];
const [LANCE, CAZADOR, GAUCHO] = [20, 27, 30];

test("Units hold a pass and force it, and nobody is lost or made up", async (t) => {
  const world = await open(t, ford);
  const { ask, edit, wait } = world;
  const guard = { [CAZADOR]: 6, [LANCE]: 21 };
  const sent = { [CAZADOR]: 41, [GAUCHO]: 35, [LANCE]: 31 };
  const [theirs, mine] = [army([25, 15, 5], guard), army([91, 61, 75], sent)];
  const put = "UPDATE town SET troops=? WHERE id=?";
  await edit(
    [put, [JSON.stringify(theirs), 3]],
    [put, [JSON.stringify(mine), 1]]
  );
  const { pass } = ford;
  const of = (troops, all) => ({ unidades: some(all), troops });
  await ask(
    1,
    hold(pass, 3, [3, 0, 0], of([3, 0, 0], { [LANCE]: 3 })),
    "entre"
  );
  await ask(1, hold(pass, 3, [25, 15, 6]), "tantas");
  await ask(1, hold(pass, 3, [25, 15, 5], of([25, 15, 5], guard)));
  let state = await wait(1, (s) => s.posts.length);
  assert.deepEqual(state.posts[0].troops, theirs);
  await ask(1, decree(state.posts[0].id));

  await ask(
    0,
    reinforce({ paso: "fuerza", ruta: through, ...of([91, 61, 75], sent) })
  );
  state = await wait(0, (s) => told("batalla")(s) && still(s));
  const [fight] = only(state, "batalla");
  assert.deepEqual(fight.sent, mine);
  assert.equal(fight.won, true);
  for (const [n, left] of fight.left.entries()) {
    assert.ok(left >= 0 && left <= mine[n], `${fight.left}`);
  }
  // Each one of a unit is in his arm, and who is left is who gets there.
  const ends = state.towns[1].troops;
  const [stray] = only(state, "rezagados");
  const apart = (stray?.ill ?? 0) + (stray?.lost ?? 0);
  const men = (all) => all.slice(0, 3).reduce((a, b) => a + b, 0);
  assert.equal(men(ends) + apart, men(fight.left) + men([60, 40, 20]));
  for (let n = 5; n < 16; n++) {
    assert.ok((ends[n] ?? 0) <= (fight.left[n] ?? 0));
  }
});
