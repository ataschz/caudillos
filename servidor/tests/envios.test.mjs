import assert from "node:assert/strict";
import test from "node:test";
import { past, revised, rules } from "./past.mjs";

const HOUR = 3_600_000;
const sum = (list) => list.reduce((a, b) => a + b, 0);
const rule = await rules();
const CARTS = rule(21, 6);

/** Free cells next to each other. */
function* clearings() {
  for (let y = 60; y < 180; y += 4) {
    for (let x = 40; x < 100; x += 4) {
      if (rule(24, x, y)) {
        yield [x, y];
      }
    }
  }
}
const cells = [...clearings()];
const PLACE = rule(4, 20);
assert.ok(PLACE > 12_000);
/** Nothing grows in the first one, whose store is small and overflowing. */
const town = (id, owner, more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [6, 1, 1, 1, 1, id === 1 ? 0 : 20, 1, 0, 0, 6],
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: new Array(5).fill(9000),
    rest: 0,
    troops: [0, 0, 0, 0],
    x: cells[id - 1][0],
    y: cells[id - 1][1],
    ...more,
  },
];

/** The clock runs as in the real world: what has to happen is moved back. */
async function open(
  t,
  rows = [town(1, 0), town(2, 0, { res: [0, 0, 0, 0, 0] }), town(3, 1)],
  env = {}
) {
  let how = env;
  const { alive, write } = await past(t, {
    factions: [2, 3],
    rows,
    world: "virreinato-2",
  });
  let world = await alive(how);
  const ask = async (n, order, refused) => {
    const { data, status } = await world.play(n, order);
    assert.equal(status, refused ? 409 : 200, JSON.stringify([order, data]));
    if (refused) {
      assert.ok(data.error.includes(refused), data.error);
    }
    return data;
  };
  const edit = async (...queries) => {
    await world.close();
    await write(queries.map((q) => [q, []]));
    world = await alive(how);
    return ask(0, { op: "estado" });
  };
  await ask(0, { op: "estado" });
  /** The day of the revision comes. */
  const begin = (...queries) => {
    how = revised(0.01);
    return edit(...queries);
  };
  return { ask, begin, edit, forget: (id) => world.ask("olvidar", { id }) };
}
const WOOD = [0, 500, 0, 0, 100];
const plan = (more = {}) => ({
  every: 4,
  goods: WOOD,
  op: "programar",
  to: 2,
  town: 1,
  ...more,
});
/** Everybody on the road gets there and the next load has to leave. */
const LATER = [
  "UPDATE march SET depart=depart-90000000, arrive=depart-80000000",
  `UPDATE convoy SET at=at-${4 * HOUR}`,
];

/** One that leaves in an hour, and then once a day. */
const late = (more = {}) =>
  plan({ every: 24, first: Date.now() + HOUR, ...more });
const DUE = `UPDATE convoy SET at=at-${1.1 * HOUR} WHERE sent<0`;

test("Goods leave again and again until somebody says no", async (t) => {
  const { ask, edit } = await open(t);
  await ask(0, plan({ to: 3 }), "otro asentamiento");
  await ask(0, plan({ to: 1 }), "otro asentamiento");
  await ask(1, plan(), "no es tuyo");
  await ask(0, plan({ goods: [0, 0, 0, 0, 0] }), "cuánto mandar");
  await ask(0, plan({ goods: [0, CARTS, 1, 0, 0] }), `${CARTS} por viaje`);
  for (const every of [0, 5, 0.5, -1, "4", null, undefined]) {
    await ask(0, plan({ every }), "cada cuánto");
  }

  // The first one leaves at once.
  let state = await ask(0, plan());
  let [convoy] = state.convoys;
  assert.deepEqual(convoy, {
    at: convoy.at,
    every: 4,
    id: convoy.id,
    loot: WOOD,
    sent: 600,
    target: 2,
    town: 1,
    why: "",
  });
  assert.equal(state.marches.length, 1);
  assert.deepEqual(
    [state.marches[0].kind, state.marches[0].loot],
    ["comercio", WOOD]
  );
  assert.equal(convoy.at, state.marches[0].depart + 4 * HOUR);
  assert.equal(state.towns[0].res[1], 8500);
  assert.equal(state.towns[0].carts, CARTS - 600);
  assert.deepEqual((await ask(1, { op: "estado" })).convoys, []);

  // Four hours later there goes another one, and nobody is told of the first.
  const due = convoy.at - 4 * HOUR;
  state = await edit(...LATER);
  assert.equal(state.towns[0].res[1], 8000);
  assert.equal(Math.floor(state.towns[1].res[1]), 500);
  assert.equal(state.marches.length, 1);
  assert.equal(state.marches[0].depart, due);
  [convoy] = state.convoys;
  assert.equal(convoy.at, due + 4 * HOUR);
  assert.deepEqual(state.reports, []);

  // Whatever had left gets there anyway.
  await ask(1, { convoy: convoy.id, op: "suspender" }, "ya no está");
  state = await ask(0, { convoy: convoy.id, op: "suspender" });
  assert.deepEqual(state.convoys, []);
  assert.equal(state.marches.length, 1);
  await ask(0, { convoy: convoy.id, op: "suspender" }, "ya no está");
  state = await edit(LATER[0]);
  assert.equal(Math.floor(state.towns[1].res[1]), 1000);
  assert.deepEqual(state.marches, []);

  // One that somebody sends by hand is still told.
  await ask(0, { goods: WOOD, op: "enviar", to: 2, town: 1 });
  state = await edit(LATER[0]);
  assert.equal(state.reports[0].kind, "comercio");
});

test("Every day at the same time", async (t) => {
  const { ask, edit } = await open(t);
  const soon = Date.now() + 5 * HOUR;
  const daily = (first) => plan({ every: 24, first });
  await ask(0, daily(Date.now() + 25 * HOUR), "a qué hora");
  await ask(0, daily("mañana"), "a qué hora");
  let state = await ask(0, daily(soon));
  assert.deepEqual(state.marches, []);
  assert.deepEqual([state.convoys[0].at, state.convoys[0].sent], [soon, -1]);
  state = await edit(`UPDATE convoy SET at=at-${5 * HOUR}`);
  assert.equal(state.marches.length, 1);
  assert.equal(state.convoys[0].at, soon + 19 * HOUR);
  // An hour that has gone by is the one of tomorrow.
  const gone = Date.now() - HOUR;
  state = await ask(0, daily(gone));
  assert.equal(state.marches.length, 1);
  assert.equal(state.convoys[1].at, gone + 24 * HOUR);
  for (let n = 2; n < 5; n++) {
    await ask(0, daily(soon));
  }
  await ask(0, daily(soon), "5 envíos programados");
  await ask(0, plan({ to: 1, town: 2 }));
});

test("They take what there is, and what fits", async (t) => {
  const { ask, edit } = await open(t);
  const all = Math.floor(CARTS / 2);
  const half = [0, all, all, 0, 0];
  // The carts are on the road with something else.
  await ask(0, { goods: half, op: "enviar", to: 2, town: 1 });
  await ask(0, late({ goods: half }));
  let state = await edit(DUE);
  assert.equal(state.marches.length, 1);
  assert.equal(state.convoys[0].why, "carretas");
  assert.ok(state.convoys[0].sent <= 1);
  assert.ok(state.convoys[0].at > Date.now());
  // Now there is little left of one of them.
  state = await edit(
    LATER[0],
    `UPDATE convoy SET at=at-${24 * HOUR}`,
    "UPDATE town SET res='[9000,40,9000,9000,9000]' WHERE id=1"
  );
  const [{ sent, why }] = state.convoys;
  assert.equal(why, "galpon");
  assert.ok(sent >= all + 40 && sent < all + 100, `${sent}`);
  assert.equal(sum(state.marches[0].loot), sent);
  assert.ok(state.towns[0].res.every((n) => n >= 0));
});

test("Nobody goes hungry because of them", async (t) => {
  const { ask } = await open(t, [
    town(1, 0, {
      levels: [6, 0, 1, 1, 1, 6, 1, 0, 0, 6],
      res: [1500, 0, 5000, 0, 0],
      troops: [60, 0, 0, 0],
    }),
    town(2, 0, { res: [0, 0, 0, 0, 0] }),
  ]);
  const before = (await ask(0, { op: "estado" })).towns[0];
  assert.ok(before.rates[0] < 0);
  const state = await ask(0, plan({ goods: [1500, 0, 0, 0, 0] }));
  const kept = state.towns[0].res[0];
  assert.ok(Math.abs(kept + 12 * before.rates[0]) <= 2, `${kept}`);
  assert.equal(state.convoys[0].why, "galpon");
});

test("Nothing is sent to where it does not fit", async (t) => {
  const { ask, edit } = await open(t, [
    town(1, 0),
    town(2, 0, { res: [0, PLACE - 700, 0, 0, PLACE] }),
  ]);
  let state = await ask(0, plan());
  assert.deepEqual(state.marches[0].loot, WOOD.with(4, 0));
  assert.deepEqual(
    [state.convoys[0].sent, state.convoys[0].why],
    [500, "lleno"]
  );
  // What is on its way takes room too.
  await ask(0, late());
  state = await edit(DUE);
  assert.equal(state.marches.length, 2);
  const { sent, why } = state.convoys[1];
  assert.ok(sent > 190 && sent <= 200, `${sent}`);
  assert.equal(why, "lleno");
  await ask(0, late());
  state = await edit(DUE);
  assert.ok(state.convoys[2].sent <= 1);
});

/** Militia, who wear their own clothes: see reglas/unidades.blood. */
const militia = (n) => [n, 0, 0, 0, 0, n, ...new Array(10).fill(0)];
const CLOTHS = 8;
const cloths = (n) => new Array(7).fill(0).with(CLOTHS - 7, n);

test("An order without cloth does not stop the world, nor one that cannot go", async (t) => {
  const { ask, edit } = await open(
    t,
    [
      town(1, 0, { troops: militia(40) }),
      town(2, 0, { res: [0, 0, 0, 0, 0] }),
      town(3, 1),
    ],
    revised(5)
  );
  const stock = (n) =>
    `UPDATE town SET wares=json_set(wares,'$.stock',json('${JSON.stringify(cloths(n))}')) WHERE id=1`;
  await edit(stock(11));
  // Nobody there wears any, so all of it can go.
  let state = await ask(
    0,
    plan({ generos: cloths(10), goods: [0, 0, 0, 0, 0] })
  );
  assert.equal(state.convoys[0].sent, 10);
  // And with none the carts stay, whoever it is that looks.
  await edit(stock(0), ...LATER);
  state = await ask(0, { op: "estado" });
  assert.deepEqual(
    [state.convoys[0].sent, state.convoys[0].why],
    [0, "galpon"]
  );
  await ask(1, { op: "estado" });
  // Something nobody thought of: it waits for its turn, and its owner is told.
  await ask(0, plan());
  state = await edit(...LATER, "UPDATE convoy SET loot='{}' WHERE id=2");
  await ask(1, { op: "estado" });
  const late = (s) => s.reports.filter((r) => r.cause !== undefined);
  assert.equal(late(state).length, 1);
  assert.equal(late(state)[0].from, "Pueblo 1");
  assert.ok(state.convoys[1].at > Date.now());
  assert.equal(state.towns[0].res[1], 9000 - WOOD[1]);
  state = await edit(LATER[1]);
  assert.equal(late(state).length, 1);
});

test("One does not leave until the last one got there", async (t) => {
  const { ask, edit } = await open(t, undefined, revised(0.01));
  let state = await ask(0, plan());
  const [first] = state.marches;
  state = await edit(LATER[1]);
  // It waits for its next time, with everything still in the store.
  assert.deepEqual(
    state.marches.map((m) => m.id),
    [first.id]
  );
  const [{ at, why }] = state.convoys;
  assert.equal(why, "demora");
  assert.ok(at > Date.now());
  const late = (s) => s.reports.filter((r) => r.kind === "demora");
  assert.equal(late(state).length, 1);
  const { every, from, place } = late(state)[0];
  assert.deepEqual([every, from, place], [4, "Pueblo 1", "Pueblo 2"]);
  // And they are told only once, also if it leaves and is late again.
  state = await edit(LATER[1]);
  assert.equal(late(state).length, 1);
  state = await edit(...LATER);
  assert.equal(state.marches.length, 1);
  assert.notEqual(state.marches[0].id, first.id);
  assert.deepEqual([state.convoys[0].why, state.convoys[0].sent], ["", 600]);
  state = await edit(LATER[1]);
  assert.equal(state.convoys[0].why, "demora");
  assert.equal(late(state).length, 1);
  // The ones from before did not say of which schedule they were.
  state = await edit(
    "UPDATE march SET trip=json_remove(trip,'$.run')",
    LATER[1]
  );
  assert.equal(state.marches.length, 1);
});

test("The day rivers get passes, whoever has loads is told by where", async (t) => {
  const { ask, begin, edit } = await open(t);
  await ask(0, plan());
  await ask(0, plan({ every: 24, to: 1, town: 2 }));
  const before = [
    "ALTER TABLE convoy DROP COLUMN way",
    "ALTER TABLE convoy DROP COLUMN warned",
  ];
  const told = ({ reports }) => reports.filter((r) => r.kind === "envios");
  // Not when it is published, but when the revision begins.
  let state = await edit(...before);
  assert.equal(told(state).length, 0);
  const gone = state.marches;
  state = await begin();
  assert.equal(told(state).length, 1);
  const { lista } = told(state)[0];
  assert.deepEqual(
    lista.map(({ every, from, to }) => [every, from, to]),
    [
      [4, "Pueblo 1", "Pueblo 2"],
      [24, "Pueblo 2", "Pueblo 1"],
    ]
  );
  // Whoever was on the way gets there when they thought.
  assert.deepEqual(
    state.marches.map(({ arrive, id }) => [id, arrive]),
    gone.map(({ arrive, id }) => [id, arrive])
  );
  assert.equal(lista[0].late, lista[0].lasts > 4 * HOUR);
  assert.ok(lista.every(({ over }) => Array.isArray(over)));
  // Only that day, and only whoever has any.
  state = await edit("UPDATE convoy SET sent=sent");
  assert.equal(told(state).length, 1);
  assert.equal(told(await ask(1, { op: "estado" })).length, 0);
  // The next one takes what they were told.
  state = await edit(...LATER);
  const next = state.marches.find((m) => m.kind === "comercio");
  assert.ok(gone.every((m) => m.id !== next.id));
  assert.ok(Math.abs(lista[0].lasts - (next.arrive - next.depart)) <= 1);
});

test("A town that is lost takes its loads with it", async (t) => {
  const { ask, edit, forget } = await open(t);
  await ask(0, plan());
  await ask(0, plan({ to: 1, town: 2 }));
  await ask(1, { op: "estado" });
  let state = await edit(
    ...LATER,
    "UPDATE town SET owner='persona-1' WHERE id=2"
  );
  assert.deepEqual(state.convoys, []);
  assert.equal(state.towns.length, 1);
  state = await edit("UPDATE town SET owner='persona-0' WHERE id=2");
  await ask(0, plan());
  assert.equal((await forget("persona-0")).status, 200);
  assert.deepEqual((await ask(0, { op: "estado" })).convoys, []);
});

// Second thoughts --------------------------------------------------------------

const back = (march) => ({ march, op: "volver" });
const LOAD = [0, 500, 0, 0, 100];
const send = { goods: LOAD, op: "enviar", to: 2, town: 1 };
const BIG = [6, 1, 1, 1, 1, 20, 1, 0, 0, 6];
/** Three towns with room to spare. */
const roomy = (more = {}) =>
  [1, 2, 3].map((id) =>
    town(id, 0, { levels: BIG, res: [5000, 1000, 5000, 0, 1000], ...more })
  );
const crew = [...roomy(), town(4, 1)];
/** Everybody left two seconds ago and has a long way ahead. */
const halfway = () => {
  const now = Date.now();
  return `UPDATE march SET depart=${now - 2000}, arrive=${now + 120_000}`;
};
const ARRIVED =
  "UPDATE march SET depart=depart-90000000, arrive=depart-80000000";
/** A few hides grow meanwhile, fewer than these tens. */
const tens = (n) => Math.round(n / 10) * 10;
const hides = (state) => state.towns.map((x) => tens(x.res[4]));
/** None can appear or go missing. */
const every = (state) =>
  sum(hides(state)) + sum(state.marches.map((m) => m.loot[4]));

test("Carts sent to another town turn round with the whole load", async (t) => {
  const { ask, edit } = await open(t, crew);
  await ask(0, send);
  let state = await edit(halfway());
  const [out] = state.marches;
  assert.deepEqual([out.kind, out.loot], ["comercio", LOAD]);
  await ask(1, back(out.id), "no es tuya");
  state = await ask(0, back(out.id));
  const [home] = state.marches;
  assert.equal(state.marches.length, 1);
  assert.deepEqual(
    [home.kind, home.loot, home.x, home.y, home.origin],
    ["comercio", LOAD, ...cells[0], 1]
  );
  assert.equal(home.arrive - home.depart, home.depart - out.depart);
  // Still on the road: neither the goods nor the carts are back.
  assert.equal(state.towns[0].carts, CARTS - 600);
  assert.deepEqual([hides(state), every(state)], [[900, 1000, 1000], 3000]);
  await ask(0, back(out.id), "ya llegó");
  await ask(0, back(home.id), "Ya están volviendo");
  state = await edit(ARRIVED);
  assert.deepEqual(state.marches, []);
  assert.deepEqual(hides(state), [1000, 1000, 1000]);
  assert.equal(state.towns[0].carts, CARTS);
  assert.deepEqual(
    state.reports.map((r) => [r.kind, r.place, r.loot]),
    [["comercio", "Pueblo 1", LOAD]]
  );
  await ask(0, back(home.id), "ya llegó");
});

test("Several orders at once turn the carts round only once", async (t) => {
  const { ask, edit } = await open(t, crew);
  await ask(0, send);
  const [{ id }] = (await edit(halfway())).marches;
  const tries = await Promise.allSettled([0, 1, 2].map(() => ask(0, back(id))));
  assert.equal(tries.filter((x) => x.status === "fulfilled").length, 1);
  assert.equal(every(await ask(0, { op: "estado" })), 3000);
  assert.deepEqual(hides(await edit(ARRIVED)), [1000, 1000, 1000]);
  // The order that gets there when the carts already did changes nothing.
  await ask(0, send);
  const [late] = (await ask(0, { op: "estado" })).marches;
  await edit(ARRIVED);
  await ask(0, back(late.id), "ya llegó");
  assert.deepEqual(hides(await ask(0, { op: "estado" })), [900, 1100, 1000]);
});

test("Turning a scheduled load round leaves its schedule alone", async (t) => {
  const { ask, edit } = await open(t, crew);
  await ask(0, plan());
  let state = await edit(halfway());
  const { convoys } = state;
  state = await ask(0, back(state.marches[0].id));
  assert.deepEqual(state.convoys, convoys);
  assert.deepEqual(state.marches[0].loot, WOOD);
  state = await edit(...LATER);
  assert.equal(state.marches.length, 1, "the next one leaves on time");
  assert.deepEqual([state.marches[0].x, state.marches[0].y], cells[1]);
  assert.deepEqual([hides(state), every(state)], [[900, 1000, 1000], 3000]);
});

test("What no longer fits at home is lost, as with any cart", async (t) => {
  const { ask, edit } = await open(t, crew);
  await ask(0, send);
  const [{ id }] = (await edit(halfway())).marches;
  await ask(0, back(id));
  const state = await edit(
    ARRIVED,
    `UPDATE town SET res='[5000,1000,5000,0,${PLACE - 40}]' WHERE id=1`
  );
  assert.equal(state.towns[0].res[4], PLACE);
});

test("Carts whose town was lost go to another one", async (t) => {
  const { ask, edit } = await open(t, crew);
  await ask(0, send);
  let [march] = (await edit(halfway())).marches;
  await ask(0, back(march.id));
  const taken = "UPDATE town SET owner='persona-1' WHERE id=1";
  const now = Date.now();
  let state = await edit(
    taken,
    `UPDATE march SET depart=${now - 5000}, arrive=${now - 100}`
  );
  [march] = state.marches;
  assert.deepEqual([march.loot, march.x, march.y], [LOAD, ...cells[1]]);
  await ask(0, back(march.id), "Ya están volviendo");
  state = await edit(ARRIVED);
  assert.deepEqual([state.marches, hides(state)], [[], [1100, 1000]]);

  // If it was lost before the order, they go on.
  await edit("UPDATE town SET owner='persona-0' WHERE id=1");
  await ask(0, send);
  [march] = (await edit(halfway(), taken)).marches;
  await ask(0, back(march.id), "ya no es tuyo");
  state = await edit(ARRIVED);
  assert.deepEqual(hides(state), [1200, 1000]);
});

test("Loads from before this turn round, and those of no town do not", async (t) => {
  const { edit, ask } = await open(t, crew);
  const now = Date.now();
  const load = (origin, [x, y]) =>
    `INSERT INTO march (owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,depart,arrive,trip) VALUES ('persona-0','comercio',${origin},${x},${y},${cells[0]},'[0,0,0,0]',0,'[0,0,0,0,50]','',0,${now - 60_000},${now + 600_000 + origin},'{}')`;
  let state = await edit(load(0, cells[1]), load(1, cells[1]));
  const [loose, own] = state.marches;
  assert.deepEqual([loose.origin, own.origin], [0, 1]);
  await ask(0, back(loose.id), "no salió de un pueblo");
  await ask(0, back(own.id));
  state = await edit(ARRIVED);
  assert.deepEqual(hides(state), [1050, 1050, 1000]);
});
