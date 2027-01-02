import assert from "node:assert/strict";
import test, { describe } from "node:test";
import { past, rules, settled } from "./past.mjs";
import "./workers.mjs";

// How many soldiers fit among all the towns of somebody, on the compiled worker:
// what counts, what does not, and that whoever already had more keeps them all.

const { crowded, muster } = await import("../src/limite.ts");
const HOUR = 3_600_000;
const [LANCER, RIFLE] = [2, 3];
const rule = await rules();
const sum = (list) => list.reduce((a, b) => a + b, 0);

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
const LEVELS = [8, 4, 4, 4, 4, 9, 6, 5, 0, 4];
const town = (id, owner, troops = [0, 0, 0, 0], more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: LEVELS,
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: new Array(5).fill(20_000),
    rest: 0,
    troops,
    x: cells[id - 1][0],
    y: cells[id - 1][1],
    ...more,
  },
];
const put = (table, row) => [
  `INSERT INTO ${table} (${Object.keys(row)}) VALUES (${Object.keys(row).map(() => "?")})`,
  Object.values(row).map((v) =>
    typeof v === "object" ? JSON.stringify(v) : v
  ),
];
const march = (more) => {
  const now = Date.now();
  return put("march", {
    arrive: now + 9 * HOUR,
    depart: now,
    fx: cells[0][0],
    fy: cells[0][1],
    hero: 0,
    kind: "ataque",
    loot: [0, 0, 0, 0, 0],
    name: "",
    play: 0,
    ...more,
  });
};

async function open(t, rows, queries = []) {
  const { alive, write } = await past(t, {
    factions: [2, 2, 3],
    rows,
    world: "virreinato-2",
  });
  let world = await alive();
  const ask = async (order, refused, n = 0) => {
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
  const edit = async (...list) => {
    await world.close();
    await write(list.map((q) => (Array.isArray(q) ? q : [q, []])));
    world = await alive();
    return ask({ op: "estado" });
  };
  await ask({ op: "estado" });
  await edit(...queries);
  return { ask, edit };
}
const drill = (count, at = 1, what = LANCER) => ({
  count,
  op: "entrenar",
  town: at,
  what,
});
/** Everybody who can be found in what the page is told. */
const everyone = (s) =>
  sum(s.towns.flatMap((t) => t.troops)) +
  sum(s.marches.flatMap((m) => m.troops)) +
  sum(s.posts.flatMap((p) => p.troops)) +
  sum(s.auxilio.afuera.flatMap((a) => a.troops)) +
  sum(s.towns.flatMap((t) => t.beds.map((b) => b.n))) +
  sum(
    s.towns.flatMap((t) =>
      t.jobs.filter((j) => j.kind === "tropa").map((j) => j.qty)
    )
  );

test("The largest town counts for all its men and the others for a part", () => {
  const towns = [
    { id: 1, room: 300, soldiers: 40 },
    { id: 2, room: 500, soldiers: 60 },
    { id: 3, room: 300, soldiers: 0 },
  ];
  const all = muster(towns, { adrift: 5, party: 8 });
  const [whole, part] = [rule(350, 500, 0), rule(350, 300, 1)];
  assert.deepEqual(all.parts, [
    { n: whole, town: 2 },
    { n: part, town: 1 },
    { n: part, town: 3 },
  ]);
  assert.deepEqual(
    [all.used, all.most, all.left],
    [97, whole + 2 * part, whole + 2 * part - 97]
  );
  assert.equal(crowded(all, all.left), undefined);
  assert.ok(crowded(all, all.left + 1).includes(`sumar ${all.left} más`));
  // Whoever has a single one is not told of any limit.
  const alone = muster(towns.slice(0, 1));
  assert.deepEqual([alone.most, alone.left], [null, null]);
  assert.equal(crowded(alone, 9999), undefined);
  // Over it nobody is owed anything.
  const over = muster(towns, { adrift: 900 });
  assert.equal(over.left, 0);
  assert.ok(crowded(over, 1).includes("licenciá"));
});

describe("The limit of the troops", { concurrency: 4 }, () => {
  test("With a single town only its men count", alone);
  test("Two towns do not have twice the soldiers", pair);
  test("Whoever had more keeps every one of them", before);
  test("The party of the caudillo and lent soldiers do not count", guests);
  test("A gun takes the places of whoever serves it", guns);
  test("The neighbours do not offer soldiers who do not fit", council);
});

async function alone(t) {
  const { ask, edit } = await open(t, [town(1, 0)]);
  let state = await edit(
    `UPDATE town SET people=400, folk='[]', at=${settled()}`
  );
  assert.deepEqual([state.tropa.most, state.tropa.left], [null, null]);
  const men = state.towns[0].folk[7];
  assert.ok(men > 60);
  for (let left = men; left > 0; left -= 50) {
    state = await ask(drill(Math.min(50, left)));
  }
  assert.equal(state.tropa.used, men);
  assert.equal(state.towns[0].folk[7], 0);
  await ask(drill(1), "No quedan hombres");
}

async function pair(t) {
  const { ask, edit } = await open(t, [town(1, 0), town(2, 0)]);
  let state = await edit("UPDATE town SET people=300, folk='[]'");
  const { room } = state.towns[0];
  const most = rule(350, room, 0) + rule(350, room, 1);
  assert.deepEqual([state.tropa.most, state.tropa.used], [most, 0]);
  await ask(drill(50));
  state = await ask(drill(20, 2));
  assert.equal(state.tropa.left, most - 70);
  // Those of one town, sent to the other, go on being the same ones.
  state = await edit(
    "DELETE FROM job",
    "UPDATE town SET troops='[50,0,0,0,0]' WHERE id=1",
    "UPDATE town SET troops='[20,0,0,0,0]' WHERE id=2"
  );
  const { used } = state.tropa;
  assert.equal(used, 70);
  state = await ask({
    kind: "refuerzo",
    op: "marchar",
    town: 1,
    troops: [50, 0, 0],
    x: cells[1][0],
    y: cells[1][1],
  });
  assert.equal(state.tropa.used, 70);
  state = await edit("UPDATE march SET depart=depart-2000, arrive=depart-1");
  assert.equal(state.towns[1].troops[0], 70);
  assert.equal(state.tropa.used, 70);
  // The men came back to the first one, but there is no place for them all.
  state = await edit("UPDATE town SET people=340, folk='[]' WHERE id=1");
  const { left } = state.tropa;
  assert.equal(left, most - 70);
  assert.ok(state.towns[0].folk[7] > left);
  // No more than fifty at once.
  await ask(drill(40));
  state = await ask(drill(left - 50));
  await ask(drill(11), "sumar 10 más");
  state = await ask(drill(10));
  assert.equal(state.tropa.left, 0);
  await ask(drill(1), "licenciá");
  await ask(drill(1, 2), "licenciá");
  // Learning something else adds nobody, and letting some go makes room.
  state = await ask({ ...drill(5, 2, RIFLE), op: "especializar" });
  assert.equal(state.tropa.used, most);
  state = await ask({ op: "licenciar", town: 2, troops: [10, 0, 0] });
  assert.equal(state.tropa.left, 10);
  await ask(drill(10));
}

async function before(t) {
  const soldiers = [90, 20, 10, 0, 0];
  const { ask, edit } = await open(
    t,
    [
      town(1, 0, soldiers),
      town(2, 0, soldiers),
      town(3, 0, soldiers),
      town(4, 1, [5, 0, 0, 0]),
    ],
    [
      march({
        id: 70,
        origin: 1,
        owner: "persona-0",
        troops: [12, 3, 0, 0, 0],
        x: 1,
        y: 1,
      }),
      // The town that these left is not theirs any more.
      march({
        id: 71,
        origin: 4,
        owner: "persona-0",
        troops: [5, 0, 0, 0, 0],
        x: 2,
        y: 2,
      }),
      put("herido", {
        done: Date.now() + 9 * HOUR,
        folk: 4,
        town: 2,
        troops: [6, 1, 0],
      }),
      put("auxilio", {
        due: Date.now() + 9 * HOUR,
        id: 1,
        origin: 1,
        owner: "persona-0",
        since: Date.now(),
        town: 4,
        troops: [8, 0, 0],
        until: Date.now() + 40 * HOUR,
      }),
      put("job", {
        done: Date.now() + HOUR,
        each: HOUR,
        kind: "tropa",
        qty: 7,
        start: Date.now(),
        town: 3,
        what: LANCER,
      }),
    ]
  );
  let state = await ask({ op: "estado" });
  const { most } = state.tropa;
  // Three towns, one march, the wounded, the lent and those in training. The
  // neighbours who are in bed are no soldiers.
  assert.equal(state.tropa.used, 3 * 120 + 15 + 5 + 7 + 8 + 7);
  assert.equal(everyone(state), state.tropa.used + 4);
  assert.ok(state.tropa.used > most && state.tropa.left === 0);
  for (const at of [1, 2, 3]) {
    await ask(drill(1, at), "licenciá");
  }
  // They still learn, move, are paid and come back.
  state = await ask({ ...drill(6, 1, RIFLE), op: "especializar" });
  state = await ask({
    kind: "refuerzo",
    op: "marchar",
    town: 2,
    troops: [30, 0, 0],
    x: cells[0][0],
    y: cells[0][1],
  });
  assert.equal(state.tropa.used, 402);
  state = await edit(
    "UPDATE herido SET done=1",
    "UPDATE march SET depart=depart-90000000, arrive=depart-1 WHERE kind='refuerzo'",
    "UPDATE job SET start=start-90000000, done=done-90000000",
    "UPDATE auxilio SET until=1, due=1"
  );
  assert.equal(state.tropa.used, 402);
  assert.equal(everyone(state), 402);
  assert.equal(state.towns[1].troops[0], 90 - 30 + 6);
  assert.equal(state.tropa.left, 0);
}

async function guests(t) {
  const { ask, edit } = await open(t, [
    town(1, 0, [30, 0, 0, 0]),
    town(2, 0),
    town(3, 1, [40, 0, 0, 0]),
  ]);
  let state = await edit(
    put("auxilio", {
      due: Date.now() + 9 * HOUR,
      id: 1,
      origin: 3,
      owner: "persona-1",
      since: Date.now(),
      town: 1,
      troops: [25, 0, 0],
      until: Date.now() + 40 * HOUR,
    }),
    put("respeto", {
      asked: 0,
      at: Date.now(),
      best: 90,
      fights: 0,
      gone: [],
      men: { 0: 8 },
      open: 1,
      owner: "persona-0",
      room: 0,
      town: 1,
      value: 90,
    })
  );
  // Eight of those thirty follow the caudillo, and the lent are of a friend.
  assert.equal(state.tropa.used, 22);
  assert.equal(sum(state.auxilio.aca.flatMap((a) => a.troops)), 25);
  // They count for whoever lends them, who has a single town and no limit.
  const lender = await ask({ op: "estado" }, undefined, 1);
  assert.deepEqual([lender.tropa.used, lender.tropa.most], [65, null]);
  // The caudillo takes them along, and they are still nobody's recruits.
  state = await edit("UPDATE player SET home=1 WHERE id='persona-0'");
  state = await ask({
    hero: true,
    kind: "refuerzo",
    op: "marchar",
    town: 1,
    troops: [2, 0, 0],
    x: cells[1][0],
    y: cells[1][1],
  });
  assert.equal(sum(state.marches[0].troops), 10);
  assert.equal(state.tropa.used, 22);
}

async function guns(t) {
  const PARK = 19;
  const levels = [...LEVELS, ...new Array(24).fill(0)].with(PARK, 5);
  const { ask, edit } = await open(t, [town(1, 0), town(2, 0)]);
  let state = await edit([
    "UPDATE town SET people=300, folk='[]', levels=?",
    [JSON.stringify(levels)],
  ]);
  const { left } = state.tropa;
  state = await ask({ count: 1, op: "piezas", town: 1 });
  assert.equal(state.tropa.left, left - rule(311));
  state = await edit("DELETE FROM job", [
    "UPDATE town SET troops=? WHERE id=1",
    [JSON.stringify([state.tropa.most - 2, 0, 0, 0, 0])],
  ]);
  assert.equal(state.tropa.left, 2);
  await ask({ count: 1, op: "piezas", town: 1 }, "sumar 2 más");
}

async function council(t) {
  const { ask, edit } = await open(t, [town(1, 0), town(2, 0)]);
  const offer = "UPDATE asunto SET kind=4, last=0, at=at-90000000";
  await ask({ op: "estado" });
  let state = await edit("UPDATE town SET people=300, folk='[]'", offer);
  assert.equal(state.cabildo.kind, 4);
  state = await edit(offer, [
    "UPDATE town SET troops=? WHERE id=2",
    [JSON.stringify([state.tropa.most - 4, 0, 0, 0, 0])],
  ]);
  assert.equal(state.tropa.left, 4);
  assert.notEqual(state.cabildo.kind, 4);
}
