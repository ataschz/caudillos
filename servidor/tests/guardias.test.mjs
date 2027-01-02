import assert from "node:assert/strict";
import test from "node:test";
import {
  block,
  cities,
  crosses,
  decree,
  ford,
  free,
  gate,
  hold,
  only,
  open,
  reach,
  reinforce,
  rule,
  send,
  shown,
  still,
  told,
  town,
  way,
} from "./guardias.mjs";
import { seat } from "./past.mjs";

// What a pass does not do: shut in whoever lives next to it, hide somebody new,
// keep what belongs to others, or exist before its day. See docs/pasos.md.

const STOPPED = ["cerrado", "desvio", "peaje"];
const goesIn = (state) => {
  for (const kind of STOPPED) {
    assert.ok(!told(kind)(state), kind);
  }
};
const river = (cells) =>
  cells.some((c, n) => n > 0 && rule(601, ...cells[n - 1], ...c));
const ring = ([x, y], far) =>
  Array.from({ length: (2 * far + 1) ** 2 }, (_, i) => [
    x + (i % (2 * far + 1)) - far,
    y + Math.floor(i / (2 * far + 1)) - far,
  ]).filter((cell) => reach(cell, [x, y]) === far);
const passes = Array.from({ length: rule(23, 0) * rule(23, 1) }, (_, n) => [
  n % rule(23, 0),
  Math.floor(n / rule(23, 0)),
]).filter((cell) => rule(600, ...cell) && !rule(611, ...cell));

/** Homes on the same bank of a pass, from where nobody crosses it, and another
 * for whoever holds it. */
function bank(pass, goals) {
  const wet = (from, to) => river(way(from, to, [], 1).cells);
  for (const from of [6, 7, 8].flatMap((far) => ring(pass, far))) {
    const isNear = free(from) && goals.every((to) => !wet(from, to));
    const lair =
      isNear &&
      ring(pass, 5).find((c) => free(c) && reach(c, from) > 3 && !wet(c, pass));
    if (lair) {
      return { from, lair, pass };
    }
  }
}
function hamlet() {
  for (const pass of passes) {
    const [to, far] = [1, 2].map((n) => ring(pass, n).find(free));
    const found =
      to && far && !rule(15, ...pass) ? bank(pass, [to, far]) : undefined;
    if (found) {
      return { ...found, far, to };
    }
  }
  return assert.fail("Nobody lives next to a pass");
}

test("Whoever lives next to a closed pass is not shut in", async (t) => {
  const place = hamlet();
  const world = await open(t, place, { more: [town(5, 0, place.far)] });
  const { ask, edit, wait } = world;
  await block(world, [-1, -1], place.pass);
  // A post of their own, on the same bank, that somebody has to feed.
  await edit([
    "INSERT INTO post (owner,kind,x,y,name,town,troops,food,at,due,warned,refill) SELECT 'persona-0',1,?,?,'Mangrullo',1,'[5,0,0]',200,at,due,0,0 FROM post",
    ring(place.pass, 2).find(
      (c) => String(c) !== String(place.far) && !river(way(place.from, c).cells)
    ),
  ]);
  const [own] = (await ask(0, { op: "estado" })).posts;
  // Whatever it is that goes there: see `meets`.
  await ask(0, send());
  await ask(0, reinforce({ x: place.far[0], y: place.far[1] }));
  await ask(0, { food: 500, op: "abastecer", post: own.id, town: 1 });
  const state = await wait(0, still);
  goesIn(state);
  assert.equal(only(state, "comercio")[0].place, "Pueblo 2");
  assert.equal(only(state, "refuerzo")[0].place, "Pueblo 5");
  assert.ok(state.posts[0].food > 200);
  const [guard] = (await ask(1, { op: "estado" })).posts;
  assert.deepEqual(guard.pasaron ?? [], []);
});

test("A city next to a closed pass can still be attacked", async (t) => {
  const near = cities.flatMap((to) =>
    passes
      .filter((pass) => reach(pass, to) <= rule(57))
      .map((pass) => ({ pass, to }))
  );
  assert.ok(near.length > 0);
  const place = near
    .map(({ pass, to }) => ({ ...bank(pass, [to]), to }))
    .find(({ from }) => from);
  const other = ring(place.from, 2).find(free);
  const world = await open(t, { ...place, to: other });
  await block(world, [-1, -1], place.pass);
  const { ask, wait } = world;
  const [x, y] = place.to;
  await ask(0, reinforce({ kind: "ataque", play: false, x, y }));
  const state = await wait(0, still);
  goesIn(state);
  assert.ok(told("batalla")(state));
});

const shield = (n, until) => [
  "UPDATE player SET shield=? WHERE id=?",
  [until, `persona-${n}`],
];
const LATER = Date.now() + 9_000_000;

test("The welcome of somebody new is for their towns, not for a pass", async (t) => {
  const world = await open(t, ford);
  const { ask, edit, wait } = world;
  await block(world, [-1, -1]);
  await edit(shield(1, LATER));
  // By force, as against anybody else.
  const [x, y] = ford.to;
  await ask(
    0,
    reinforce({
      paso: "fuerza",
      ruta: { por: [ford.pass] },
      troops: [40, 0, 0],
      x,
      y,
    })
  );
  let state = await wait(0, (s) => told("batalla")(s) && still(s));
  assert.equal(only(state, "batalla")[0].won, true);
  state = await ask(1, { op: "estado" });
  assert.equal(state.shield, LATER, "their towns are as safe as before");
  assert.equal(state.posts.length, 0);

  // And those who come to stay, who are not new any more as soon as they leave.
  await block(world, [-1, -1]);
  await edit(
    shield(0, LATER),
    "UPDATE town SET troops='[60,40,20,1]' WHERE id=1"
  );
  state = await ask(0, hold(ford.pass, 1, [25, 12, 5]));
  assert.ok(state.shield <= Date.now(), "like in any other attack");
  state = await wait(0, (s) => s.posts.length);
  assert.equal(state.towns[1].name, "Pueblo 2");
  state = await ask(1, { op: "estado" });
  assert.equal(state.shield, LATER);
  const [lost] = only(state, "batalla");
  assert.equal(lost.won, false);
});

/** A city, a home and the pass between them. */
function trade() {
  for (const pass of passes) {
    const city = cities.findIndex(
      (c) => reach(c, pass) > 3 && reach(c, pass) < 14
    );
    if (city < 0 || rule(15, ...pass)) {
      continue;
    }
    const from = [4, 5]
      .flatMap((far) => ring(pass, far))
      .find((c) => free(c) && crosses(way(cities[city], c, [], 2).cells, pass));
    const lair =
      from && ring(pass, 6).find((c) => free(c) && reach(c, from) > 3);
    const to = from && ring(from, 2).find(free);
    if (lair && to) {
      return { city: city + 1, from, lair, pass, to };
    }
  }
  return assert.fail("There is no such city");
}

test("What has no town to go back to always gets there", async (t) => {
  const place = trade();
  const world = await open(t, place);
  const { ask, edit, wait } = world;
  const id = await block(world, [0, 0], place.pass);
  /** They find it closed when they are already on the way. */
  const shut = async () => {
    const closed = { faction: 3, friends: [0, 0], named: {}, rest: [-1, -1] };
    await edit(
      [
        "UPDATE post SET rules=? WHERE id=?",
        [JSON.stringify({ ...closed, since: 0 }), id],
      ],
      [
        "UPDATE march SET arrive=?+arrive-depart, depart=?",
        [Date.now() + 1000, Date.now() + 1000],
      ]
    );
  };
  const before = (await ask(0, { op: "estado" })).towns[0].res[1];
  // What was in a house that is closed.
  await edit([
    "INSERT INTO casa (id,owner,city,tier,done,told,stock,at,town,every,next,pass,why,seen,took,paid,shut,ruler) VALUES (7,'persona-0',?,0,?,1,0,?,1,0,0,'pagar','',0,0,0,0,'')",
    [place.city, Date.now() - 1000, Date.now() - 1000],
  ]);
  let state = await ask(0, { city: place.city, op: "cerrarcasa" });
  const [{ loot }] = state.marches;
  assert.ok(loot.reduce((a, b) => a + b) > 0);
  await shut();
  state = await wait(0, still);
  assert.ok(!told("cerrado")(state));
  assert.deepEqual(only(state, "comercio")[0].loot, loot);

  // And what was taken from a post that is not there any more.
  const spot = ring(cities[place.city - 1], 3).find(
    (c) => free(c) && crosses(way(c, place.from, [], 2).cells, place.pass)
  );
  await edit(
    ["UPDATE post SET rules=json_set(rules,'$.rest',json('[0,0]'))", []],
    [
      "INSERT INTO post (owner,kind,x,y,name,town,troops,food,at,due,warned,refill,rules,chest) SELECT 'persona-0',2,?,?,'La Tranca',1,'[0,0,0]',2000,at,due,0,0,rules,'[0,700,0,0,0]' FROM post",
      spot,
    ]
  );
  const own = (await ask(0, { op: "estado" })).posts[0].id;
  await ask(0, { op: "recaudar", post: own, town: 1 });
  await ask(0, { op: "desarmar", post: own });
  await shut();
  state = await wait(0, still);
  assert.ok(!told("cerrado")(state));
  assert.deepEqual(only(state, "comercio")[0].loot, [0, 700, 0, 0, 0]);
  assert.ok(state.towns[0].res[1] >= Math.min(8000, before));
  const [{ pasaron }] = (await ask(1, { op: "estado" })).posts;
  assert.ok(
    pasaron.every(({ why }) => why === "vuelve"),
    pasaron
  );
});

/** Slower, as no trip ever takes less than a second. */
const SLOW = 300;
const NEVER = { DOMINIOS_PRISA: String(SLOW), DOMINIOS_REVISION: "" };
const lasts = ({ arrive, depart }) => arrive - depart;

test("Before the revision nobody holds a pass, and rivers are as ever", async (t) => {
  const { ask, begin, edit, wait } = await open(t, gate, { env: NEVER });
  const { from, pass, to } = gate;
  await ask(1, hold(pass, 3, [10, 0, 0]), "Todavía no");
  const post = { kind: "puesto", name: "Posta" };
  if (!rule(58, ...pass)) {
    await ask(1, hold(pass, 3, [10, 0, 0], post), "sobre un camino.");
  }
  // As long as it takes in the rules of `main`, whatever way they ask for.
  const takes = (who) =>
    Math.round((way(from, to, [], who).cost * rule(12, 0, 2, 0) * 1000) / SLOW);
  let state = await ask(0, send({ ruta: { por: [ford.pass] } }));
  const close = (who) =>
    assert.ok(
      Math.abs(lasts(state.marches[0]) - takes(who)) <= 1,
      `${lasts(state.marches[0])}, ${takes(1)}, ${takes(2)}, ${takes(3)}`
    );
  close(3);
  assert.equal(state.marches[0].ruta, undefined);
  state = await wait(0, still);
  assert.equal(only(state, "comercio")[0].place, "Pueblo 2");

  // Empty carts go around what is closed like any other, also next to a great city.
  const { cells } = way(from, to, [], 3);
  const middle = cells[Math.floor(cells.length / 2)];
  const closed = { faction: 3, friends: [0, 0], named: {}, rest: [-1, -1] };
  await ask(0, send());
  await edit(
    [
      "INSERT INTO post (owner,kind,x,y,name,town,troops,food,at,due,warned,refill,rules) VALUES ('persona-1',2,?,?,'La Tranca',3,'[10,0,0]',3000,?,?,0,0,?)",
      [
        ...middle,
        Date.now(),
        Date.now() + 9e6,
        JSON.stringify({ ...closed, since: 0 }),
      ],
    ],
    [
      "UPDATE march SET loot='[0,0,0,0,0]', arrive=?+arrive-depart, depart=?",
      [Date.now() + 9000, Date.now() + 9000],
    ]
  );
  const [{ arrive }] = (await ask(0, { op: "estado" })).marches;
  await wait(0, (s) => s.marches[0]?.arrive > arrive);
  await wait(0, still);
  const door = ring(pass, 1).find((c) => rule(611, ...c));
  await edit(["UPDATE post SET x=?, y=?", door]);
  const [{ id }] = (await ask(1, { op: "estado" })).posts;
  await ask(1, decree(id));
  state = await ask(0, { mapa: true, op: "estado" });
  assert.deepEqual(shown(state, { pass: door }).slice(8), [[-1, -1], 1]);

  // And then the day comes.
  await begin();
  await ask(1, decree(id), "no se cierran");
  await edit("DELETE FROM post");
  state = await ask(0, send());
  close(2);
  assert.notEqual(takes(2), takes(3));
  await ask(1, hold(pass, 3, [10, 0, 0]));
});

test("A guard takes the weapons and the clothes of its town", async (t) => {
  const { ask, edit, wait } = await open(t, ford);
  await edit(
    ...[0, 1].map((what) => [
      "INSERT OR REPLACE INTO mejora (town,what,level) VALUES (1,?,3)",
      [what],
    ])
  );
  await ask(1, hold(ford.pass, 3, [10, 0, 0]));
  await wait(1, (s) => s.posts.length);
  await ask(0, hold(ford.pass, 1, [20, 15, 10]));
  const state = await wait(0, told("batalla"));
  assert.deepEqual(only(state, "batalla")[0].kits[0], [3, 3]);
});

test("Who holds a pass from close by is told, and fights on the river", async (t) => {
  const world = await open(t, ford);
  const { ask, edit, raw, wait } = world;
  await block(world, [-1, -1]);
  // The same people, one cell away.
  await edit(["UPDATE post SET kind=2, x=?, y=?", ford.beside]);
  await ask(0, hold(ford.pass, 1, [20, 15, 10], { play: true }));
  await edit(["UPDATE march SET arrive=?", [Date.now() + 60_000]]);
  let state = await ask(1, { op: "estado" });
  const [alarm] = state.alarms;
  assert.equal(alarm.post, state.posts[0].id);
  await ask(1, { march: alarm.id, op: "postura", play: true });
  assert.equal((await ask(1, { op: "estado" })).alarms[0].play, true);
  await edit(["UPDATE march SET arrive=?", [Date.now()]]);
  state = await wait(1, (s) => {
    return s.battles?.length;
  });
  const { data } = await raw("entrar", {
    id: state.battles[0].id,
    seat: seat(1, 3),
  });
  assert.equal(data.fight.setup[0], rule(614, ...ford.pass));
  assert.notEqual(data.fight.setup[0], rule(361, ...ford.beside));
});
