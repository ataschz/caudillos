import assert from "node:assert/strict";
import test, { describe } from "node:test";
import { past, rules } from "./past.mjs";
import "./workers.mjs";

// Riders that a nation sends while a treaty lasts, on the compiled worker: who
// sends them, what they cost, where they go and each of the reasons why they go
// back to their land.

const { Field, reckon, withMore } = await import("../src/motor.ts");
const HOUR = 3_600_000;
const PAMPAS = 3;
const TEHUELCHES = 7;
const BONAERENSES = 2;
const LEVELS = [8, 3, 3, 3, 3, 9, 6, 3, 0, 1];
const rule = await rules();
const sum = (list) => list.reduce((a, b) => a + b, 0);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const SENT = rule(105, sum(LEVELS), 0);
const FOOD = rule(105, sum(LEVELS), 1);
const HOLD = rule(401, SENT);

/** Cells of one row next to the pampas, where people can live. */
function row(...distances) {
  for (let y = 186; y < 206; y++) {
    for (let x = 112; x < 130; x++) {
      const cells = distances.map((d) => [x + d, y]);
      if (cells.every(([a, b]) => rule(24, a, b) && !rule(90, a, b))) {
        return cells;
      }
    }
  }
  return assert.fail("There is no such place");
}
const PLACES = row(0, 4, 8);
const town = (id, owner, troops, more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: LEVELS,
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: new Array(5).fill(5000),
    rest: 0,
    troops,
    x: PLACES[id - 1][0],
    y: PLACES[id - 1][1],
    ...more,
  },
];
const insert = (table, row) => [
  `INSERT INTO ${table} (${Object.keys(row)}) VALUES (${Object.keys(row).map(() => "?")})`,
  Object.values(row),
];
const bond = (more = {}) =>
  insert("bond", {
    at: Date.now(),
    base: 45,
    gift: 0,
    nation: PAMPAS,
    owner: "persona-0",
    spears: 0,
    swap: 0,
    until: Date.now() + 90 * HOUR,
    value: 80,
    ...more,
  });
const riders = (more = {}) =>
  insert("auxiliares", {
    came: 8,
    due: Date.now() + HOUR,
    n: 8,
    nation: PAMPAS,
    owner: "persona-0",
    since: Date.now(),
    town: 1,
    ...more,
  });
/** An army of somebody that is about to arrive at the first town. */
const army = (owner, troops, more = {}) =>
  insert("march", {
    arrive: Date.now(),
    depart: Date.now() - 9000,
    foeplay: 0,
    fx: PLACES[0][0],
    fy: PLACES[0][1] + 5,
    hero: 0,
    id: 70,
    kind: "ataque",
    loot: "[0,0,0,0,0]",
    name: "",
    origin: 0,
    owner,
    play: 0,
    troops: JSON.stringify(troops),
    x: PLACES[0][0],
    y: PLACES[0][1],
    ...more,
  });

/** 0 has the treaty and two towns; 1 is the enemy. */
async function open(t, queries = [], { haste = 1, home } = {}) {
  const { alive, write } = await past(t, {
    factions: [BONAERENSES, 0],
    rows: [
      town(1, 0, home ?? [30, 20, 10, 0]),
      town(2, 0, [2, 0, 0, 0]),
      town(3, 1, [4, 0, 0, 0]),
    ],
    world: "virreinato-2",
  });
  const bindings = { DOMINIOS_PRISA: String(haste) };
  let world = await alive(bindings);
  const edit = async (...list) => {
    await world.close();
    await write(list.map((q) => (Array.isArray(q) ? q : [q, []])));
    world = await alive(bindings);
  };
  const ask = async (n, order, refused) => {
    const { data, status } = await world.play(n, order);
    assert.equal(
      status,
      refused ? 409 : 200,
      JSON.stringify([order, data.error])
    );
    if (refused) {
      assert.ok(data.error.includes(refused), data.error);
    }
    return data;
  };
  const look = (n = 0) => ask(n, { op: "estado" });
  const wait = async (what, n = 0) => {
    for (const end = Date.now() + 25_000; Date.now() < end; ) {
      const state = await look(n);
      if (what(state)) {
        return state;
      }
      await sleep(60);
    }
    return assert.fail(`Waited too long for ${what}`);
  };
  await look();
  await edit("UPDATE player SET home=0, shield=0", ...queries);
  return { ask, edit, look, wait };
}
const talk = (que, more = {}) => ({
  nation: PAMPAS,
  op: "pueblo",
  que,
  town: 1,
  ...more,
});
const march = (troops, more = {}) => ({
  auxiliares: true,
  kind: "ataque",
  op: "marchar",
  town: 1,
  troops,
  x: PLACES[2][0],
  y: PLACES[2][1],
  ...more,
});
const move = (more = {}) =>
  march([1, 0, 0], {
    kind: "refuerzo",
    x: PLACES[1][0],
    y: PLACES[1][1],
    ...more,
  });
const last = (state, kind) => state.reports.find((r) => r.kind === kind);
const trust = (state) => state.pueblos.find((p) => p.id === PAMPAS).value;

test("A field keeps apart those who are not of the house", () => {
  const plain = new Array(24).fill(0);
  plain.splice(0, 13, 1, 2, 0, 0, 30, 10, 8, 2, 0, 0, 8, 0, 0);
  const setup = withMore(plain, {
    allied: [{ hold: 4, n: 8 }, undefined],
    guns: [0, 0],
    kits: [],
    militia: 0,
    moat: 0,
    riding: 0,
  });
  const field = new Field(setup);
  assert.deepEqual(field.outcome().allied, [8, 0]);
  assert.deepEqual(field.outcome().left, [30, 10, 0]);
  field.finish();
  for (const end of [field.outcome(), reckon(setup)]) {
    assert.equal(end.won, true);
    assert.equal(end.left[2], 0);
    assert.ok(end.allied[0] > 4 && end.allied[0] <= 8);
  }
  // A setup without any of them must not find what the last one left.
  assert.deepEqual(reckon(plain).allied, [0, 0]);
});

describe("Riders of a treaty", { concurrency: 4 }, () => {
  test("They are asked for, eat, and are nobody's soldiers", calling);
  test("They set out with an army, but not alone", marching);
  test("They win and come back, and their dead are mourned", winning);
  test("With half of them down they go home", losing);
  test("They defend the town, but not against their own", defending);
  test("They go when the treaty is over or broken", ending);
  test("They go when there is nothing to eat", hungry);
  test("They finish what they were doing before they go", late);
});

async function calling(t) {
  const { ask, edit, look } = await open(t, [bond({ until: 0 })], {
    home: [rule(26, 0), 20, 10, 0],
  });
  let state = await look();
  assert.equal(state.auxiliares, undefined);
  await ask(0, talk("auxiliares"), "hace falta un tratado");
  // How a page left open since before the treaties used to ask for them.
  await ask(0, talk("lanzas"), "Recargala");
  await edit(
    "DELETE FROM bond",
    bond({ value: 40 }),
    bond({ nation: TEHUELCHES, value: 90 })
  );
  await ask(0, talk("auxiliares"), "no confían");
  await edit("UPDATE bond SET value=80");
  const before = await look();
  state = await ask(0, talk("auxiliares"));
  assert.deepEqual(state.auxiliares, {
    busy: false,
    came: SENT,
    hold: HOLD,
    n: SENT,
    nation: PAMPAS,
    town: 1,
  });
  const [was] = before.towns;
  const [now] = state.towns;
  assert.deepEqual(now.troops, was.troops);
  assert.ok(Math.abs(was.res[0] - now.res[0] - FOOD) < 5);
  // They eat like any rider, and take neither room nor wages.
  assert.ok(Math.abs(was.rates[0] - now.rates[0] - SENT * rule(7, 4)) < 0.01);
  // Compare taxes and wages independently of the declining yield.
  const balance = (town) => town.rates[2] - town.gives[2];
  assert.ok(Math.abs(balance(now) - balance(was)) < 1e-6);
  assert.equal(now.mouths, was.mouths);
  assert.deepEqual(state.tropa, before.tropa);
  await ask(0, talk("auxiliares"), "Ya tenés auxiliares");
  // Not from the start: so many leave the mine short of hands, and its decline
  // would move the balance above by itself.
  const many = rule(26, 2) + 1;
  await edit([
    "UPDATE town SET troops=? WHERE id=1",
    [JSON.stringify([many, 20, 10, 0])],
  ]);
  await ask(0, march([many, 0, 0]), "de cada tropa");
  state = await ask(0, talk("despedir"));
  assert.equal(state.auxiliares, undefined);
  assert.equal(last(state, "auxiliares").why, "volver");
  assert.equal(trust(state), 80);
  await ask(0, talk("auxiliares"), "hace poco");
  await ask(0, talk("despedir"), "no están");
  // Whoever fought at nobody's side sends no people.
  await edit("UPDATE bond SET spears=0", [
    "UPDATE known SET data=json_set(data,'$.camps',json(?))",
    [
      JSON.stringify(
        Object.fromEntries(
          Array.from({ length: 29 }, (_, n) => [n, { at: 1, x: 1, y: 1 }])
        )
      ),
    ],
  ]);
  await ask(0, talk("auxiliares", { nation: TEHUELCHES }), "guerras ajenas");
}

async function marching(t) {
  const { ask, look, wait } = await open(t, [bond(), riders()], {
    haste: 200,
    home: [30, 0, 0, 0],
  });
  await ask(0, march([7, 0, 0]), "no van solos");
  await ask(
    0,
    move({ town: 2, x: PLACES[0][0], y: PLACES[0][1] }),
    "no hay auxiliares"
  );
  await ask(0, move({ troops: [0, 0, 0] }), "al menos un soldado");
  let state = await ask(0, move());
  assert.equal(state.auxiliares.town, 0);
  const [sent] = state.marches;
  assert.equal(sent.auxiliares, 8);
  assert.deepEqual(sent.troops.slice(0, 3), [1, 0, 0]);
  await ask(0, talk("despedir"), "no están en ningún pueblo");
  await ask(0, move(), "no hay auxiliares");
  // Whoever turns back brings them too.
  state = await ask(0, { march: sent.id, op: "volver" });
  assert.equal(state.marches[0].auxiliares, 8);
  state = await wait((s) => s.auxiliares.town === 1);
  await ask(0, move());
  state = await wait((s) => s.auxiliares.town === 2);
  assert.equal(state.auxiliares.n, 8);
  assert.deepEqual(state.towns[1].troops.slice(0, 3), [3, 0, 0]);
  assert.equal((await look(1)).auxiliares, undefined);
}

async function winning(t) {
  const { ask, wait } = await open(t, [bond(), riders()], { haste: 200 });
  const start = await ask(0, march([30, 15, 0]));
  assert.equal(start.auxiliares.town, 0);
  let state = await wait((s) => last(s, "batalla"));
  const { allied, sent, won } = last(state, "batalla");
  assert.equal(won, true);
  assert.deepEqual(sent, [30, 15, 0]);
  const [{ away, left, n, nation }, theirs] = allied;
  assert.deepEqual([away, n, nation, theirs], [false, 8, PAMPAS, null]);
  assert.ok(left > HOLD);
  assert.ok(Math.abs(trust(state) - 80 - rule(402, 8 - left)) <= 1);
  state = await wait((s) => s.auxiliares?.town === 1);
  assert.equal(state.auxiliares.n, left);
  // They never become soldiers of the town.
  const [l, f, j] = last(state, "batalla").left;
  assert.deepEqual([l, f, j].length, 3);
  assert.equal(state.towns[0].troops[2], 10 + j);
  const theirsToo = await wait((s) => last(s, "batalla"), 1);
  assert.equal(last(theirsToo, "batalla").allied[0].n, 8);
}

async function losing(t) {
  const { ask, wait } = await open(
    t,
    [bond(), riders(), "UPDATE town SET troops='[60,60,0,0]' WHERE id=3"],
    { haste: 200 }
  );
  await ask(0, march([8, 0, 0]));
  const state = await wait((s) => last(s, "batalla"));
  const { allied, won } = last(state, "batalla");
  assert.equal(won, false);
  assert.deepEqual(allied[0], {
    away: true,
    left: HOLD_OF_8,
    n: 8,
    nation: PAMPAS,
  });
  assert.equal(state.auxiliares, undefined);
  assert.ok(Math.abs(trust(state) - 80 - rule(402, 8 - HOLD_OF_8)) <= 1);
  assert.ok(state.pueblos.find((p) => p.id === PAMPAS).until > state.now);
}
const HOLD_OF_8 = rule(401, 8);

async function defending(t) {
  const { ask, edit, look, wait } = await open(
    t,
    [bond(), riders(), army("persona-1", [12, 0, 0, 0, 0], { origin: 3 })],
    { home: [30, 0, 0, 0] }
  );
  let state = await wait((s) => last(s, "batalla"));
  const { allied, foe, won } = last(state, "batalla");
  assert.equal(won, true);
  assert.equal(allied[1].n, 8);
  assert.deepEqual(foe, [30, 0, 0]);
  const { n, town: where } = state.auxiliares;
  assert.deepEqual([n, where], [allied[1].left, 1]);
  assert.equal(state.towns[0].troops[2], 0);
  // Against those of their own nation they stay out of it.
  await edit(army(`~p${PAMPAS}.6`, [4, 0, 6, 0, 0], { id: 171 }));
  state = await wait((s) => last(s, "batalla")?.raid);
  assert.equal(last(state, "batalla").allied, undefined);
  assert.equal(state.auxiliares.n, n);
  // While they fight nobody sends them anywhere.
  await edit(
    army("persona-1", [20, 0, 0, 0, 0], { foeplay: 1, id: 172, origin: 3 })
  );
  state = await wait((s) => s.battles.length);
  await edit("UPDATE battle SET since=1, until=9e15");
  assert.equal((await look()).auxiliares.busy, true);
  await ask(0, talk("despedir"), "peleando");
  await ask(0, move(), "peleando");
}

async function ending(t) {
  const soon = () => riders({ due: Date.now() });
  const { ask, edit, look, wait } = await open(t, [
    bond({ until: Date.now() - 1 }),
    soon(),
  ]);
  let state = await wait((s) => last(s, "auxiliares"));
  assert.equal(last(state, "auxiliares").why, "tratado");
  assert.equal(last(state, "auxiliares").n, 8);
  assert.equal(state.auxiliares, undefined);
  // While it lasts they stay, and they know when it ends.
  await edit("DELETE FROM report", "DELETE FROM bond", bond(), soon());
  await look();
  await sleep(200);
  state = await look();
  assert.equal(state.auxiliares.n, 8);
  assert.equal(last(state, "auxiliares"), undefined);
  // Founding a town on their land breaks it.
  const inside = [];
  for (let y = 190; y < 225 && !inside.length; y++) {
    for (let x = 100; x < 130 && !inside.length; x++) {
      if (rule(24, x, y) && rule(90, x, y) === PAMPAS) {
        inside.push(x, y);
      }
    }
  }
  await edit(
    "DELETE FROM town WHERE id=2",
    army("persona-0", [0, 0, 0, 0, 0], {
      arrive: Date.now() + 9000,
      depart: Date.now() + 8000,
      id: 173,
      kind: "fundar",
      name: "La Blanca",
      origin: 1,
      x: inside[0],
      y: inside[1],
    })
  );
  state = await wait((s) => last(s, "agravio"));
  assert.equal(last(state, "agravio").broken, true);
  assert.equal(last(state, "auxiliares").why, "roto");
  assert.equal(state.auxiliares, undefined);
  await ask(0, talk("auxiliares"), "tratado");
}

async function hungry(t) {
  const { edit, wait } = await open(t, [bond()], {
    haste: 200,
    home: [60, 40, 20, 0],
  });
  await edit(
    riders({ due: Date.now() }),
    "UPDATE town SET res='[2,900,900,900,900]' WHERE id=1"
  );
  const state = await wait((s) => last(s, "auxiliares"));
  assert.equal(last(state, "auxiliares").why, "comida");
  assert.equal(trust(state), 80);
}

async function late(t) {
  const { ask, wait } = await open(
    t,
    [bond({ until: Date.now() + 2500 }), riders()],
    { haste: 100 }
  );
  let state = await ask(0, march([30, 15, 0]));
  const { until } = state.pueblos.find((p) => p.id === PAMPAS);
  assert.ok(state.marches[0].arrive > until, "They get there too soon");
  state = await wait((s) => last(s, "batalla"));
  assert.equal(last(state, "batalla").allied[0].n, 8);
  assert.equal(last(state, "auxiliares"), undefined);
  state = await wait((s) => last(s, "auxiliares"));
  assert.equal(last(state, "auxiliares").why, "tratado");
  assert.equal(last(state, "auxiliares").place, "Pueblo 1");
}
