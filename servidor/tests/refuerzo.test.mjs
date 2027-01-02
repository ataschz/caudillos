import assert from "node:assert/strict";
import test from "node:test";
import { later, past, rules, ways } from "./past.mjs";

const HASTE = 700;
const DAY = 86_400_000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sum = (list) => list.reduce((a, b) => a + b, 0);
const rule = await rules();
const way = await ways();

/** Free cells on dry land, some way apart. */
function cells() {
  const [x, y] = [rule(22, 1, 0), rule(22, 1, 1)];
  const free = (from) => {
    for (let n = from; n < from + 30; n++) {
      for (const [a, b] of [
        [x - n, y],
        [x - n, y + 1],
        [x - n, y - 1],
      ]) {
        if (rule(24, a, b)) {
          return [a, b];
        }
      }
    }
    return assert.fail("There is no room");
  };
  return [free(4), free(14), free(24)];
}
const [here, there, away] = cells();

const town = (id, owner, [x, y], troops) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [6, 1, 1, 1, 1, 6, 1, 0, 0, 6],
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: new Array(5).fill(5000),
    rest: 0,
    troops,
    x,
    y,
  },
];

/** 0 has two towns and 1 has another one. */
async function open(t) {
  const { alive, write } = await past(t, {
    factions: [2, 3],
    rows: [
      town(1, 0, here, [20, 10, 5, 1]),
      town(2, 0, there, [2, 0, 0, 0]),
      town(3, 1, away, [5, 0, 0, 0]),
    ],
    world: "virreinato-2",
  });
  let world = await alive({ DOMINIOS_PRISA: String(HASTE) });
  const edit = async (...queries) => {
    await world.close();
    await write(queries.map((q) => (Array.isArray(q) ? q : [q, []])));
    world = await alive({ DOMINIOS_PRISA: String(HASTE) });
  };
  const ask = async (n, order, refused) => {
    const { data, status } = await world.play(n, order);
    assert.equal(status, refused ? 409 : 200, JSON.stringify([order, data]));
    if (refused) {
      assert.ok(data.error.includes(refused), data.error);
    }
    return data;
  };
  const still = async (n = 0) => {
    for (const end = Date.now() + 25_000; Date.now() < end; ) {
      const state = await ask(n, { op: "estado" });
      if (!state.marches.length) {
        return state;
      }
      await sleep(50);
    }
    return assert.fail("They never arrived");
  };
  await ask(0, { op: "estado" });
  await edit("UPDATE player SET home=1 WHERE id='persona-0'");
  return { ask, edit, still };
}
const send = (more = {}) => ({
  hero: true,
  kind: "refuerzo",
  op: "marchar",
  town: 1,
  troops: [10, 4, 5],
  x: there[0],
  y: there[1],
  ...more,
});
const recall = (march) => ({ march, op: "volver" });
/** Everyone, wherever they are. */
const all = ({ marches, towns }) =>
  [...marches, ...towns]
    .map(({ troops }) => troops)
    .reduce((a, b) => a.map((n, i) => n + b[i]));
const troopsOf = (state, id) => state.towns.find((x) => x.id === id).troops;

test("Soldiers sent to another town can turn round halfway", async (t) => {
  const { ask, edit, still } = await open(t);
  let state = await ask(0, send());
  // They set out a minute ago and have a long way left, on any machine.
  const start = Date.now();
  await edit(
    `UPDATE march SET depart=${start - 60_000}, arrive=${start + 120_000}`
  );
  state = await ask(0, { op: "estado" });
  const [out] = state.marches;
  assert.deepEqual([out.kind, out.hero], ["refuerzo", 1]);
  assert.equal(state.hero.home, 0);
  assert.deepEqual(all(state), [22, 10, 5, 1, 0]);
  const { mouths } = state.towns[0];
  await ask(1, recall(out.id), "no es tuya");
  state = await ask(0, recall(out.id));
  const [back] = state.marches;
  assert.equal(state.marches.length, 1);
  assert.deepEqual([back.kind, back.hero], ["vuelta", 1]);
  assert.deepEqual(back.troops, out.troops);
  assert.deepEqual([back.x, back.y], here);
  // As long as they had been walking, and over the same way.
  assert.equal(back.arrive - back.depart, back.depart - out.depart);
  assert.deepEqual(back.route.slice(-3), [...here, 10_000]);
  assert.deepEqual(all(state), [22, 10, 5, 1, 0]);
  assert.equal(state.towns[0].mouths, mouths);
  // Neither the one that is gone nor the one that is back turn round again.
  await ask(0, recall(out.id), "ya llegó");
  await ask(0, recall(back.id), "Ya están volviendo");
  await edit(later(back.arrive - Date.now()));
  state = await still();
  assert.deepEqual(troopsOf(state, 1), [20, 10, 5, 1, 0]);
  assert.deepEqual(troopsOf(state, 2), [2, 0, 0, 0, 0]);
  assert.equal(state.hero.home, 1);
  assert.deepEqual(state.reports, []);
  await ask(0, recall(back.id), "ya llegó");

  // They can go again, and this time they stay and can be used from there.
  state = await ask(0, send());
  const [again] = state.marches;
  state = await still();
  assert.deepEqual(troopsOf(state, 1), [10, 6, 0, 1, 0]);
  assert.deepEqual(troopsOf(state, 2), [12, 4, 5, 0, 0]);
  assert.equal(state.hero.home, 2);
  assert.equal(state.reports[0].kind, "refuerzo");
  await ask(0, recall(again.id), "ya llegó");
  await ask(0, send({ town: 2, x: here[0], y: here[1] }));
  state = await still();
  assert.deepEqual(troopsOf(state, 1), [20, 10, 5, 1, 0]);
  assert.equal(state.hero.home, 1);
});

test("Whoever comes for a town may think better of it", async (t) => {
  const { ask, edit, still } = await open(t);
  const [x, y] = away;
  const start = Date.now();
  await edit(
    [
      "INSERT OR REPLACE INTO known (owner,data) VALUES ('persona-0',?)",
      [
        JSON.stringify({
          news: [],
          posts: {},
          towns: {
            [`${x},${y}`]: {
              at: start,
              what: [3, x, y, 0, 3, "Pueblo 3", "Persona1", 12, 0],
            },
          },
        }),
      ],
    ],
    `UPDATE player SET shield=${start + DAY} WHERE id='persona-0'`
  );
  let state = await ask(0, send({ kind: "ataque", troops: [4, 1, 0], x, y }));
  const [sent] = state.marches;
  const { mouths } = state.towns[0];
  const now = Date.now();
  await edit(
    `UPDATE march SET depart=${now - 60_000}, arrive=${now + 120_000}`
  );
  assert.equal((await ask(1, { op: "estado" })).threats[0].id, sent.id);
  await ask(1, recall(sent.id), "no es tuya");
  state = await ask(0, recall(sent.id));
  assert.equal(state.marches.length, 1);
  const [back] = state.marches;
  assert.equal(back.kind, "vuelta");
  assert.deepEqual(back.troops, [4, 1, 0, 0, 0]);
  assert.equal(state.towns[0].mouths, mouths);
  assert.equal(state.hero.home, 0);
  // The protection it cost does not come back.
  assert.ok(state.shield <= state.now);
  await ask(0, recall(back.id), "Ya están volviendo");
  const calm = await ask(1, { op: "estado" });
  assert.deepEqual([calm.threats, calm.battles], [[], []]);
  await edit(later(back.arrive - Date.now()));
  state = await still();
  assert.deepEqual(troopsOf(state, 1), [20, 10, 5, 1, 0]);
  assert.equal(state.hero.home, 1);
  assert.deepEqual(state.reports, []);
  await ask(0, recall(sent.id), "ya llegó");
});

test("Two orders at once turn them round only once", async (t) => {
  const { ask, edit, still } = await open(t);
  let state = await ask(0, send({ hero: false, troops: [1, 0, 0] }));
  const [{ id }] = state.marches;
  const now = Date.now();
  await edit(`UPDATE march SET depart=${now - 2000}, arrive=${now + 120_000}`);
  const tries = await Promise.allSettled(
    [0, 1, 2].map(() => ask(0, recall(id)))
  );
  assert.equal(tries.filter((x) => x.status === "fulfilled").length, 1);
  state = await still();
  assert.deepEqual(all(state), [22, 10, 5, 1, 0]);
  assert.deepEqual(troopsOf(state, 1), [20, 10, 5, 1, 0]);
});

test("Settlers and builders turn round with everything", async (t) => {
  const { ask, edit, still } = await open(t);
  const [x, y] = here;
  const spot = [2, 3, 4, 5]
    .flatMap((n) => [
      [x, y + n],
      [x, y - n],
      [x - n, y + n],
    ])
    .find((cell) => rule(24, ...cell));
  const [a, b] = spot;
  const far = () => {
    const now = Date.now();
    return `UPDATE march SET depart=${now - 2000}, arrive=${now + 120_000}`;
  };
  const before = await ask(0, { op: "estado" });
  const goods = ({ marches, towns }) =>
    sum(marches.map((m) => sum(m.loot))) + sum(towns[0].res);
  for (const order of [
    { kind: "fundar", op: "marchar" },
    { food: 300, kind: "mangrullo", op: "levantar", troops: [3, 0, 0] },
  ]) {
    await ask(0, { ...order, name: "La Nueva", town: 1, x: a, y: b });
    await edit(far());
    let state = await ask(0, { op: "estado" });
    const [out] = state.marches;
    assert.equal(out.kind, order.kind);
    assert.deepEqual(all(state), all(before));
    state = await ask(0, recall(out.id));
    const [back] = state.marches;
    assert.deepEqual(
      [back.kind, back.troops, back.loot, back.x, back.y],
      ["vuelta", out.troops, out.loot, ...here]
    );
    assert.equal(back.arrive - back.depart, back.depart - out.depart);
    await ask(0, recall(out.id), "ya llegó");
    state = await still();
    assert.deepEqual(troopsOf(state, 1), troopsOf(before, 1));
    assert.ok(goods(state) >= goods(before), "nothing was lost");
    assert.equal(state.towns.length, 2);
    assert.deepEqual([state.posts, state.reports], [[], []]);
  }
});

test("Those who were on their way before this arrive, or turn round", async (t) => {
  const { ask, edit, still } = await open(t);
  // From the days without roads, with nothing written about the way.
  const march = (trip, [fx, fy], depart, arrive) => [
    "INSERT INTO march (owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,depart,arrive,trip) VALUES ('persona-0','refuerzo',1,?,?,?,?,'[3,0,0,0]',0,'[7,0,0,0,0]','',1,?,?,?)",
    [...there, fx, fy, depart, arrive, JSON.stringify(trip)],
  ];
  let now = Date.now();
  await edit(march({}, here, now, now + 2500));
  let state = await still();
  assert.deepEqual(troopsOf(state, 2), [5, 0, 0, 0, 0]);
  assert.deepEqual(state.reports[0].loot, [7, 0, 0, 0, 0]);

  now = Date.now();
  await edit(march({}, here, now - DAY, now + DAY));
  state = await ask(0, { op: "estado" });
  state = await ask(0, recall(state.marches[0].id));
  const [slow] = state.marches;
  assert.ok(Math.abs(slow.arrive - slow.depart - DAY) < 20_000);
  assert.deepEqual(slow.loot, [7, 0, 0, 0, 0], "they keep what they carry");
  assert.deepEqual([slow.x, slow.y], here);

  // Whoever fought their way through an outpost set out again from there. They
  // have to walk all the way home, and not only up to that place.
  now = Date.now();
  const route = [...away, 0, ...there, 10_000];
  await edit(
    "DELETE FROM march",
    march({ route, side: 2 }, away, now - 10, now + DAY)
  );
  state = await ask(0, { op: "estado" });
  state = await ask(0, recall(state.marches[0].id));
  const [far] = state.marches;
  assert.deepEqual(far.route.slice(-3), [...here, 10_000]);
  const { cost } = way(away, here);
  assert.equal(
    far.arrive - far.depart,
    Math.round((cost * rule(12, 2, 2, 1) * 1000) / HASTE)
  );
  assert.equal(sum(far.troops), 3);
});
