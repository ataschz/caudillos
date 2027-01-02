import assert from "node:assert/strict";
import test, { describe } from "node:test";
import { sendBack, turnBack } from "../../juego/src/auxilio.js";
import { envelope } from "../../juego/src/recado.js";
import { dry, harvest, past, rules } from "./past.mjs";
import "./workers.mjs";

// Soldiers that a friend lends to defend a town, on the compiled worker: who may
// send them, who feeds and pays them, what a battle costs to each and when they
// go home.

const { portions } = await import("../src/auxilio.ts");
const HOUR = 3_600_000;
const SOLDIERS = 5;
const rule = await rules();
// More than there was once room for.
const MOST = 80;
const sum = (list) => list.reduce((a, b) => a + b, 0);
/** What they eat in an hour. */
const eats = ([lancers, rifles, riders]) =>
  (lancers + rifles) * rule(7, 2) + riders * rule(7, 4);
/** The works bring the same, so all that changed in the food of a town is that
 * it feeds `troops` now, and `others` before. Friends who come to help also
 * please its people, who work a little better each hour that goes by. */
const feeds = (town, troops, before, others) => {
  const [now, then] = [
    [town, troops],
    [before, others],
  ].map(([at, fed]) => harvest(rule, at, sum(fed.map(eats))));
  assert.ok(Math.abs(now - then) < 0.01, `${now} is not ${then}`);
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Cells of one row where people can live. */
function row(...distances) {
  for (let y = 60; y < 180; y++) {
    for (let x = 30; x < 80; x++) {
      if (
        distances.every((d) => rule(24, x + d, y)) &&
        dry(rule, x, y, Math.max(...distances))
      ) {
        return distances.map((d) => [x + d, y]);
      }
    }
  }
  return assert.fail("There is no such place");
}
const PLACES = row(0, 30, 6, 9);
const town = (id, owner, troops, more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [8, 3, 3, 3, 3, 9, 6, 3, 0, 1],
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: new Array(5).fill(9000),
    rest: 0,
    troops,
    x: PLACES[id - 1][0],
    y: PLACES[id - 1][1],
    ...more,
  },
];
const guest = (troops, more = {}) => {
  const now = Date.now();
  const row = {
    due: now + HOUR,
    id: 1,
    origin: 2,
    owner: "persona-1",
    since: now - 1000,
    town: 1,
    troops: JSON.stringify(troops),
    until: now + 40 * HOUR,
    ...more,
  };
  return [
    `INSERT INTO auxilio (${Object.keys(row)}) VALUES (${Object.keys(row).map(() => "?")})`,
    Object.values(row),
  ];
};
/** An army of somebody that is about to arrive at a town. */
const army = (owner, troops, [x, y] = PLACES[0], origin = 0) => [
  "INSERT INTO march (id,owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,foeplay,depart,arrive) VALUES (70,?,'ataque',?,?,?,?,?,?,0,'[0,0,0,0,0]','',0,0,?,?)",
  [
    owner,
    origin,
    x,
    y,
    x,
    y + 5,
    JSON.stringify(troops),
    Date.now() - 9000,
    Date.now(),
  ],
];
const raid = (troops) => army("~p1.0", troops);

/** 0 is the host, 1 and 3 their friends, 2 the enemy. */
async function open(
  t,
  queries = [],
  { haste = 1, home = [20, 10, 6, 0] } = {}
) {
  const { alive, write } = await past(t, {
    factions: [2, 2, 3, 2],
    rows: [
      town(1, 0, [10, 0, 0, 0]),
      town(2, 1, home),
      town(3, 2, [90, 0, 0, 0]),
      town(4, 3, [40, 30, 20, 0]),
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
  const look = (n) => ask(n, { op: "estado" });
  const wait = async (n, what) => {
    for (const end = Date.now() + 25_000; Date.now() < end; ) {
      const state = await look(n);
      if (what(state)) {
        return state;
      }
      await sleep(60);
    }
    return assert.fail(`Waited too long for ${what}`);
  };
  await look(0);
  await edit("UPDATE player SET home=0, shield=0", ...queries);
  return { ask, edit, look, raw: (...a) => world.ask(...a), wait };
}
const plea = (n) => ({ n, op: "pedir", town: 1, what: SOLDIERS });
const help = (from, pedido, troops) => ({
  op: "apoyar",
  pedido,
  town: from,
  troops,
});
const tale = (que) => (s) =>
  s.reports.find((r) => r.kind === "auxilio" && r.que === que);

test("What is left is shared out in proportion, and nobody is lost", () => {
  assert.deepEqual(portions([[10, 0, 4]], [7, 0, 1]), [[7, 0, 1]]);
  assert.deepEqual(
    portions(
      [
        [30, 5, 0],
        [10, 0, 2],
      ],
      [20, 5, 1]
    ),
    [
      [15, 5, 0],
      [5, 0, 1],
    ]
  );
  for (let n = 0; n < 300; n++) {
    const pick = (most) => Math.floor(Math.random() * (most + 1));
    const groups = Array.from({ length: 1 + pick(5) }, () => [
      pick(40),
      pick(3),
      pick(9),
    ]);
    const all = [0, 1, 2].map((k) => sum(groups.map((g) => g[k])));
    const left = all.map(pick);
    const parts = portions(groups, left);
    for (const k of [0, 1, 2]) {
      assert.equal(sum(parts.map((p) => p[k])), left[k]);
      assert.ok(parts.every((p, i) => p[k] >= 0 && p[k] <= groups[i][k]));
    }
  }
});

describe("Lent soldiers", { concurrency: 4 }, () => {
  test("They are asked for, sent, fed and called back", lending);
  test("A request counts those who are there and those on their way", limit);
  test("Each side sends back the ones it chose, as the page asks", returned);
  test("In a battle each side loses its share", battle);
  test("They all stand with those of the town, however many they are", wall);
  test(
    "They leave without food or without pay, and not for the time that passes",
    leaving
  );
  test(
    "Asked for more than once, they stay as long as they are wanted",
    renewed
  );
  test("A city that falls sends them home", conquest);
  test("They go when either of the two leaves the game", gone);
  test("Nobody asked for them: they bring their food, and stay", offering);
  test("Nobody sends them where they should not go", refused);
  test("They have a limit of their own, apart from those asked for", crowd);
  test("Each side turns them back, there or on their way", turning);
  test("Whoever sends them learns nothing else", secret);
  test("They fight like the others, and only if they got there", standing);
  test("If the town is not of a friend any more, they come back", betrayed);
  test("Without food for the way back, some die of hunger", hungry);
  test("Without gold in the town that sent them they leave", owed);
  test("Whoever does not want them shuts the gate", gate);
});

async function lending(t) {
  const { ask, edit, look, raw, wait } = await open(t, [], { haste: 600 });
  let state = await look(1);
  const alone = state.towns[0];
  state = await look(0);
  const [before] = state.towns;
  await ask(0, plea(0), "Elegí qué pedir");
  state = await ask(0, plea(20));
  const [{ id }] = state.apoyo.open;
  // They have nothing to do with the goods of the day.
  assert.equal(state.apoyo.left, state.apoyo.most);
  await ask(0, plea(5), "ya tiene un pedido abierto de soldados");
  await ask(0, { ...plea(100), what: 1 });

  await ask(2, help(3, id, [5, 0, 0]), "ya no está");
  await ask(0, help(1, id, [5, 0, 0]), "es tuyo");
  await ask(1, { n: 5, op: "apoyar", pedido: id, town: 2 }, "ya no está");
  await ask(1, help(2, id, [0, 0, 0]), "Elegí cuánto");
  await ask(1, help(2, id, [2, 0, -1]), "Elegí cuánto");
  await ask(1, help(2, id, [0, 0, 7]), "No tenés tantas");
  await ask(1, help(2, id, [20, 1, 0]), "falta menos: 20");
  state = await ask(1, help(2, id, [8, 2, 4]));
  const [out] = state.marches;
  assert.deepEqual([out.kind, out.prestada], ["refuerzo", true]);
  assert.deepEqual(state.towns[0].troops.slice(0, 3), [12, 8, 2]);
  assert.equal(state.towns[0].mouths, alone.mouths);
  state = await look(0);
  assert.deepEqual(state.incoming[0].troops, [8, 2, 4]);

  // Pages from before do not know what this is.
  assert.deepEqual(
    (await ask(1, { op: "estado", pedidos: [id] })).tarjetas,
    []
  );
  const card = async (n) =>
    (await ask(n, { op: "estado", pedidos: [id], tropa: true })).tarjetas[0];
  const { gave, open: isOpen, sent } = await card(3);
  assert.deepEqual(
    [gave, isOpen, sent],
    [[{ n: 14, user: "Persona1" }], true, 14]
  );
  assert.equal(await card(2), undefined);

  state = await wait(0, tale("llegada"));
  const [mine] = state.auxilio.aca;
  assert.deepEqual([mine.troops, mine.user], [[8, 2, 4], "Persona1"]);
  // They are not the host's to use, and eat from the store.
  assert.deepEqual(state.towns[0].troops, [10, 0, 0, 0, 0]);
  feeds(state.towns[0], [[10, 0, 0], mine.troops], before, [[10, 0, 0]]);
  await ask(
    0,
    {
      kind: "ataque",
      op: "marchar",
      town: 1,
      troops: [12, 0, 0],
      x: PLACES[2][0],
      y: PLACES[2][1],
    },
    "No tenés tantas"
  );
  state = await look(1);
  const [away] = state.auxilio.afuera;
  assert.deepEqual([away.place, away.user], ["Pueblo 1", "Persona0"]);
  assert.equal(state.towns[0].mouths, alone.mouths);
  // Whoever sends them pays them, and does not see what is around.
  feeds(state.towns[0], [[12, 8, 2]], alone, [[20, 10, 6]]);
  assert.equal(
    sum([away.x - PLACES[0][0], away.y - PLACES[0][1]].map(Math.abs)),
    0
  );
  await edit("DELETE FROM known");
  const { map } = (
    await raw("orden", {
      order: { mapa: true, op: "estado" },
      seat: seatOf(1),
    })
  ).data;
  assert.ok(!JSON.stringify(map.towns).includes("Pueblo 3"));

  await ask(2, { op: "devolver", prestada: away.id }, "ya no está");
  state = await ask(1, { op: "devolver", prestada: away.id });
  assert.deepEqual(state.auxilio.afuera, []);
  assert.equal(state.marches[0].kind, "vuelta");
  await ask(1, { op: "devolver", prestada: away.id }, "ya no está");
  state = await wait(1, (s) => !s.marches.length);
  assert.deepEqual(state.towns[0].troops, [20, 10, 6, 0, 0]);
  // The request counts again what is missing.
  assert.equal((await card(3)).sent, 0);
}
const seatOf = (n) => ({
  caudillo: {
    emblem: 0,
    faction: 2,
    first: "Ñata",
    last: "Sosa",
    portrait: 0,
    skill: 1,
  },
  id: `persona-${n}`,
  user: `Persona${n}`,
});

async function limit(t) {
  const { ask, look, wait } = await open(t, [guest([MOST - 20, 0, 0])]);
  let state = await ask(0, plea(MOST));
  const [{ id }] = state.apoyo.open;
  assert.equal(state.apoyo.open[0].sent, MOST - 20);
  await ask(1, help(2, id, [15, 0, 0]));
  await ask(3, help(4, id, [6, 0, 0]), "falta menos: 5");
  // Those who turn round leave their place to others.
  state = await look(1);
  await ask(1, { march: state.marches[0].id, op: "volver" });
  await ask(3, help(4, id, [20, 0, 0]));
  await ask(1, help(2, id, [1, 0, 0]), "ya no está");
  // Not even with another request.
  await ask(0, plea(MOST));
  state = await ask(0, plea(MOST));
  assert.deepEqual(state.apoyo.open, []);
  await wait(1, (s) => s.marches.length === 0);
}

async function returned(t) {
  const { alive: _, ...world } = await open(t);
  const { data } = await world.raw("respaldo");
  const city = data.tables.town.find((x) => x.city === 2).id;
  await world.edit(
    `UPDATE town SET owner='persona-0', troops='[5,0,0,0,0]' WHERE id=${city}`,
    guest([4, 0, 0]),
    guest([0, 3, 1], { id: 2 }),
    guest([5, 0, 0], { id: 3, town: city }),
    guest([6, 0, 0], { id: 4 }),
    // Their food is over, and nobody has told them yet.
    guest([7, 0, 0], {
      due: Date.now(),
      fed: Date.now(),
      food: 0,
      id: 5,
      road: 0.5,
      until: Date.now(),
    })
  );
  const page = (n, order, ...more) =>
    world.ask(n, envelope(order, { en: "pueblo", mapa: false }), ...more);
  const ids = (list) => list.map((g) => g.id);
  const back = (s) =>
    s.marches.map((m) => [m.kind, ...m.troops.slice(0, 3)].join()).sort();
  /** Everybody the lender has: at home, on the road and lent. */
  const men = ({ auxilio, marches, towns }) =>
    [0, 1, 2].map((k) =>
      sum([...towns, ...marches, ...auxilio.afuera].map((g) => g.troops[k]))
    );

  await page(1, sendBack(5), "ya no está");
  let state = await world.look(1);
  const { respeto } = state;
  const all = [42, 13, 7];
  assert.deepEqual(back(state), ["vuelta,7,0,0"]);
  assert.deepEqual(men(state), all);

  // Pages from before do not say which ones: nobody moves, and they load again.
  await page(1, { op: "devolver", tropa: 2 }, "Recargala");
  await page(2, sendBack(2), "ya no está");
  assert.deepEqual(ids((await world.look(1)).auxilio.afuera), [1, 2, 3, 4]);

  // Of three groups in the same town, only that one, and only once.
  state = await page(1, sendBack("2"));
  assert.deepEqual(ids(state.auxilio.afuera), [1, 3, 4]);
  await page(1, sendBack(2), "ya no está");
  // The same from a city.
  state = await page(1, sendBack(3));
  assert.deepEqual(ids(state.auxilio.afuera), [1, 4]);
  // And whoever has them.
  state = await page(0, sendBack(1));
  assert.deepEqual(ids(state.auxilio.aca), [4]);
  await page(0, sendBack(1), "ya no está");
  await page(1, sendBack(1), "ya no está");

  state = await world.look(1);
  assert.deepEqual(back(state), [
    "vuelta,0,3,1",
    "vuelta,4,0,0",
    "vuelta,5,0,0",
    "vuelta,7,0,0",
  ]);
  assert.deepEqual(men(state), all);
  assert.deepEqual(state.respeto, respeto);
  // Only those who are still there take up a place.
  state = await world.ask(0, plea(MOST));
  assert.equal(state.apoyo.open[0].sent, 6);
}

async function battle(t) {
  const { edit, look, wait } = await open(t, [
    guest([20, 0, 20]),
    "UPDATE town SET troops='[20,0,0,0,0]' WHERE id=1",
  ]);
  const herd = async (n) => (await look(n)).towns[0].herd.horses;
  const [stood, lent] = [await herd(0), await herd(1)];
  await edit(raid([40, 0, 0, 0]));
  const host = await wait(0, (s) =>
    s.reports.find((r) => r.kind === "batalla")
  );
  const fight = host.reports.find((r) => r.kind === "batalla");
  assert.equal(fight.won, true);
  assert.deepEqual(fight.foe, [40, 0, 20]);
  const friend = await look(1);
  const { horses = 0, hurt, left, troops, user, won } = tale("batalla")(friend);
  assert.deepEqual([troops, user, won], [[20, 0, 20], "Persona0", true]);
  assert.deepEqual(fight.lent, [40, sum(left)]);
  // What is left of the two is what was left of all.
  assert.deepEqual(
    [0, 1, 2].map((k) => host.towns[0].troops[k] + left[k]),
    fight.foeLeft
  );
  const fell = sum(troops) - sum(left);
  assert.ok(fell > 0, "Somebody fell");
  // Their wounded are in the town they came from.
  assert.equal(hurt?.n ?? 0, rule(269, fell, 0, 0, 1));
  assert.equal(sum(friend.towns[0].beds.map((b) => b.n)), hurt?.n ?? 0);
  // So are the horses of their dead, and the others are the host's.
  assert.ok(horses > 0);
  assert.equal(friend.towns[0].herd.horses - lent, horses);
  assert.equal(host.towns[0].herd.horses - stood, fight.horses);
  assert.deepEqual(host.auxilio.aca[0].troops, left);

  // If nobody is left, nothing is left behind.
  await edit(
    "UPDATE town SET troops='[1,0,0,0,0]' WHERE id=1",
    "UPDATE auxilio SET troops='[1,0,0]'",
    "DELETE FROM report",
    raid([60, 0, 60, 0])
  );
  const after = await wait(1, tale("batalla"));
  assert.deepEqual(tale("batalla")(after).left, [0, 0, 0]);
  assert.deepEqual(after.auxilio.afuera, []);
}

async function wall(t) {
  const { look, wait } = await open(t, [
    guest([40, 0, 0]),
    guest([15, 0, 0], { id: 2, origin: 4, owner: "persona-3" }),
    "UPDATE town SET troops='[110,0,0,0,0]' WHERE id=1",
    raid([30, 0, 0, 0]),
  ]);
  const state = await wait(0, (s) =>
    s.reports.find((r) => r.kind === "batalla")
  );
  const { foe, foeLeft } = state.reports.find((r) => r.kind === "batalla");
  // Nobody stays inside.
  assert.equal(sum(foe), 165);
  const [one, two] = state.auxilio.aca;
  assert.equal(tale("batalla")(await look(1)).troops[0], 40);
  assert.equal(
    one.troops[0] + two.troops[0] + state.towns[0].troops[0],
    165 - sum(foe) + sum(foeLeft)
  );
}

async function leaving(t) {
  const ready = (...more) =>
    open(t, [guest([10, 0, 0], { due: Date.now() }), ...more]);
  const why = async ({ look, wait }) => {
    const state = await wait(1, tale("vuelta"));
    assert.equal(tale("vuelta")(await look(0)).side, 1);
    assert.equal(state.marches[0].kind, "vuelta");
    assert.deepEqual(state.marches[0].troops.slice(0, 3), [10, 0, 0]);
    return tale("vuelta")(state).why;
  };
  const poor = (id, res) =>
    `UPDATE town SET calm=0, people=0, folk='[]', at=${Date.now()}, res='${JSON.stringify(res)}', levels='[1,0,0,0,0,0,0,0,0,0]' WHERE id=${id}`;
  const [hungry, unpaid, fine] = await Promise.all([
    ready(
      poor(1, [0, 0, 500, 0, 0]),
      "UPDATE town SET troops='[90,0,0,0,0]' WHERE id=1"
    ),
    ready(
      poor(2, [900, 0, 0, 0, 0]),
      "UPDATE town SET troops='[90,0,0,0,0]' WHERE id=2"
    ),
    // Those who came with a term, before there were none, and it is over.
    ready(
      `UPDATE auxilio SET since=${Date.now() - 100 * HOUR}, until=${Date.now() - 52 * HOUR}`
    ),
  ]);
  assert.deepEqual(await Promise.all([why(hungry), why(unpaid)]), [
    "comida",
    "sueldo",
  ]);
  await sleep(500);
  const { auxilio } = await fine.look(1);
  assert.equal(auxilio.afuera.length, 1);
  assert.equal(auxilio.afuera[0].until, undefined);
}

async function renewed(t) {
  const { ask, edit, look } = await open(t, [guest([10, 0, 0])]);
  let state = await ask(0, plea(10));
  // There are as many as were asked for, so nobody else is needed.
  assert.deepEqual(state.apoyo.open, []);
  // A week later they are still there, and more may be asked for.
  const ago = Date.now() - 170 * HOUR;
  await edit(`UPDATE auxilio SET since=${ago}, due=${Date.now()}`);
  await sleep(500);
  state = await look(1);
  assert.deepEqual(state.auxilio.afuera[0].troops, [10, 0, 0]);
  state = await ask(0, plea(300));
  assert.equal(state.apoyo.open[0].sent, 10);
}

async function conquest(t) {
  const { alive: _, ...world } = await open(t);
  const { data } = await world.raw("respaldo");
  const city = data.tables.town.find((x) => x.city === 2);
  await world.edit(
    `UPDATE town SET owner='persona-0', troops='[5,0,0,0,0]' WHERE id=${city.id}`,
    guest([4, 0, 0], { town: city.id }),
    // And some of the city are helping somebody else.
    guest([3, 0, 0], {
      id: 2,
      origin: city.id,
      owner: "persona-0",
      town: 4,
    }),
    helper([2, 0, 0], {
      id: 3,
      origin: 4,
      owner: "persona-3",
      town: city.id,
    }),
    army("persona-2", [80, 0, 0, 0, 0], [city.x, city.y], 3)
  );
  const state = await world.wait(2, (s) =>
    s.reports.find((r) => r.kind === "batalla")
  );
  assert.equal(state.reports.find((r) => r.kind === "batalla").conquered, true);
  assert.deepEqual(state.auxilio.aca, []);
  const friend = await world.look(1);
  assert.equal(tale("batalla")(friend).won, false);
  assert.deepEqual(friend.auxilio.afuera, []);
  const other = await world.look(3);
  assert.equal(tale("batalla")(other).sinpedir, true);
  assert.deepEqual(other.auxilio.afuera, []);
  const host = await world.look(0);
  assert.equal(host.auxilio.afuera[0].origin, 1);
}

async function gone(t) {
  const { edit, look, raw, wait } = await open(t, [
    guest([6, 0, 0]),
    guest([7, 0, 0], { id: 2, origin: 4, owner: "persona-3" }),
  ]);
  await raw("olvidar", { id: "persona-1" });
  let state = await look(0);
  assert.deepEqual(
    state.auxilio.aca.map((g) => g.user),
    ["Persona3"]
  );
  // Those who were already fighting do not come back either.
  await edit(guest([6, 0, 0], { id: 5, origin: 4, owner: "persona-3" }));
  await raw("olvidar", { id: "persona-0" });
  state = await wait(3, tale("vuelta"));
  assert.equal(tale("vuelta")(state).why, "pueblo");
  assert.equal(state.marches.length, 2);
  assert.deepEqual(state.auxilio.afuera, []);
}

// Those that nobody asked for -------------------------------------------------

/** What a caudillo remembers of the towns of others, and nothing else. */
const knows = (n, ...towns) => [
  "INSERT OR REPLACE INTO known (owner,data) VALUES (?,?)",
  [
    `persona-${n}`,
    JSON.stringify({
      news: [],
      posts: {},
      towns: Object.fromEntries(
        towns.map(([id, faction, user, cell = PLACES[id - 1]]) => [
          cell.join(),
          {
            at: Date.now() - HOUR,
            what: [id, ...cell, 0, faction, `Pueblo ${id}`, user, 1, 0],
          },
        ])
      ),
    }),
  ],
];
const HOST = [1, 2, "Persona0"];
const defend = (from, troops, food = 4000, more = {}) => ({
  food,
  op: "defender",
  town: from,
  troops,
  x: PLACES[0][0],
  y: PLACES[0][1],
  ...more,
});
/** Some who came without being asked, some hours ago, with some food left. */
const helper = (troops, { ago = 0, food = 900, road = 2.5, ...more } = {}) => {
  const since = Date.now() - ago * HOUR;
  return guest(troops, {
    due: Date.now() + HOUR,
    fed: since,
    food,
    road,
    since,
    until: Math.floor(since + (food / eats(troops)) * HOUR),
    ...more,
  });
};
/** Everybody that somebody has: at home, on the road, in bed and lent. */
const everybody = ({ auxilio, marches, towns }) =>
  [0, 1, 2].map((k) =>
    sum([...towns, ...marches, ...auxilio.afuera].map((g) => g.troops[k]))
  );

async function offering(t) {
  const { ask, edit, look, wait } = await open(t, [knows(1, HOST)], {
    haste: 1500,
    home: [120, 10, 6, 0],
  });
  const [before] = (await look(0)).towns;
  const [alone] = (await look(1)).towns;
  const troops = [100, 5, 4];
  assert.ok(sum(troops) > MOST);
  let state = await ask(1, defend(2, troops, 5000));
  const [out] = state.marches;
  assert.deepEqual(
    [out.kind, out.prestada, out.sinpedir, out.viveres.food],
    ["refuerzo", true, true, 5000]
  );
  assert.equal(out.llegan, sum(troops));
  assert.deepEqual(state.towns[0].troops.slice(0, 3), [20, 5, 2]);
  // Their town gave them the food, and does not feed them besides.
  assert.ok(state.towns[0].res[0] < 9000 - 5000 + 700);
  feeds(state.towns[0], [[20, 5, 2]], alone, [[120, 10, 6]]);
  state = await look(0);
  const left = tale("salida")(state);
  assert.deepEqual(
    [left.sinpedir, left.user, left.troops, left.place, left.until],
    [true, "Persona1", troops, "Pueblo 1", out.arrive]
  );
  assert.equal(state.incoming[0].sinpedir, true);

  state = await wait(0, tale("llegada"));
  const came = tale("llegada")(state);
  assert.deepEqual(
    [came.sinpedir, came.side, came.user],
    [true, 1, "Persona1"]
  );
  const [mine] = state.auxilio.aca;
  assert.deepEqual([mine.troops, mine.sinpedir], [troops, true]);
  // Whoever has them does not spend a thing.
  feeds(state.towns[0], [[10, 0, 0]], before, [[10, 0, 0]]);

  // More than two days later they are still there, with less food.
  const [{ until, viveres }] = (await look(1)).auxilio.afuera;
  const hours = ((until - Date.now()) * 1500) / HOUR;
  assert.ok(Math.abs(hours - viveres / eats(troops)) < 2, `${hours}`);
  const ms = Math.round((60 * HOUR) / 1500);
  await edit(
    `UPDATE auxilio SET food=${eats(troops) * 70}, since=since-${ms}, fed=since-${ms}, until=${Date.now() + HOUR}, due=${Date.now()}`
  );
  state = await look(1);
  assert.equal(state.auxilio.afuera.length, 1);
  // Once it is over they go home, and tell why.
  await edit(`UPDATE auxilio SET until=${Date.now()}, due=${Date.now()}`);
  state = await wait(1, tale("vuelta"));
  assert.equal(tale("vuelta")(state).why, "viveres");
  assert.equal(tale("vuelta")(await look(0)).why, "viveres");
}

async function refused(t) {
  const { ask, edit, look } = await open(t, [], { home: [120, 10, 6, 0] });
  const nobody = "Ahí no conocés ningún pueblo";
  // Before knowing it, the same as if it were not there.
  await ask(1, defend(2, [5, 0, 0]), nobody);
  const city = [rule(22, 3, 0), rule(22, 3, 1)];
  const [enemy, own] = [PLACES[2], PLACES[1]];
  await edit(
    knows(1, HOST, [3, 3, "Persona2"], [9, -1, "", city]),
    // In the Coalition, but of another faction.
    "INSERT INTO pacto VALUES ('persona-1',1,1)",
    "INSERT INTO pacto VALUES ('persona-2',1,1)"
  );
  for (const [x, y] of [enemy, own, city, [1, 1], [-1, 3], ["a", null]]) {
    await ask(1, defend(2, [5, 0, 0], 900, { x, y }), nobody);
  }
  await ask(1, defend(4, [5, 0, 0]), "no es tuyo");
  for (const troops of [
    [0, 0, 0],
    [-5, 9, 0],
    [1, 1],
    [1.5, 0, 0],
    "5",
    null,
  ]) {
    await ask(1, defend(2, troops), "Elegí cuántos");
  }
  await ask(1, defend(2, [0, 11, 0]), "No tenés tantas");
  await ask(1, defend(2, [5, 0, 0], 900, { canones: 1 }), "Ni cañones");
  await ask(1, defend(2, [5, 0, 0], 900, { hero: true }), "Ni cañones");
  for (const food of [0, 3, -9, 2.5, undefined]) {
    await ask(1, { ...defend(2, [5, 0, 0]), food }, "Para llegar necesitan");
  }
  await ask(1, defend(2, [5, 0, 0], 500_000), "En tu galpón hay");
  await edit("UPDATE player SET shield=9e15 WHERE id='persona-1'");
  await ask(1, defend(2, [5, 0, 0]), "protección de principiante");
  const state = await look(1);
  assert.deepEqual(state.marches, []);
  assert.deepEqual(state.towns[0].troops.slice(0, 3), [120, 10, 6]);
  // Nobody paid anything: it only lacks what they ate meanwhile.
  assert.ok(state.towns[0].res[0] > 8900, `${state.towns[0].res[0]}`);
  assert.deepEqual((await look(0)).incoming, []);
}

async function crowd(t) {
  const { ask, look } = await open(t, [knows(1, HOST), knows(3, HOST)], {
    home: [300, 10, 6, 0],
  });
  let state = await ask(0, plea(MOST));
  const [{ id }] = state.apoyo.open;
  // Many at once: only so many times a day, and nobody is sent twice.
  const answers = await Promise.allSettled(
    Array.from({ length: 6 }, () => ask(1, defend(2, [30, 0, 0], 1000)))
  );
  const went = answers.filter((a) => a.status === "fulfilled").length;
  assert.equal(went, rule(344));
  state = await look(1);
  assert.equal(state.marches.length, went);
  assert.deepEqual(everybody(state), [300, 10, 6]);
  await ask(1, defend(2, [1, 0, 0], 1000), "3 veces en un día");
  // There is no limit to how many of them there are.
  await ask(3, defend(4, [40, 30, 20], 1000));
  await ask(3, defend(4, [1, 0, 0], 1000), "No tenés tantas");
  state = await look(3);
  assert.deepEqual(state.marches[0].troops.slice(0, 3), [40, 30, 20]);

  // The request still lacks all of them: those were not asked for.
  state = await look(0);
  assert.equal(sum(state.incoming.map((m) => sum(m.troops))), 180);
  assert.equal(state.apoyo.open[0].sent, 0);
  await ask(1, help(2, id, [MOST + 1, 0, 0]), `falta menos: ${MOST}`);
  await ask(1, help(2, id, [MOST, 0, 0]));
  assert.deepEqual((await look(0)).apoyo.open, []);
  await ask(1, help(2, id, [1, 0, 0]), "ya no está");
}

async function turning(t) {
  const { alive: _, ...world } = await open(
    t,
    [
      knows(1, HOST),
      helper([4, 0, 0], { id: 1 }),
      helper([0, 3, 1], { id: 2 }),
    ],
    { home: [40, 10, 6, 0] }
  );
  const page = (n, order, ...more) =>
    world.ask(n, envelope(order, { en: "pueblo", mapa: false }), ...more);
  const all = [44, 13, 7];
  // On their way, by whoever sent them.
  let state = await page(1, defend(2, [9, 0, 0]));
  assert.deepEqual(everybody(state), all);
  let [march] = state.marches;
  await page(3, { march: march.id, op: "volver" }, "no es tuya");
  await page(3, turnBack(march.id), "ya no viene");
  await page(2, turnBack(march.id), "ya no viene");
  state = await page(1, { march: march.id, op: "volver" });
  assert.equal(state.marches[0].kind, "vuelta");
  assert.deepEqual(everybody(state), all);
  await page(0, turnBack(march.id), "ya no viene");

  // There, by whoever sent them. That does not close the way.
  await page(3, sendBack(1), "ya no está");
  state = await page(1, sendBack(1));
  assert.deepEqual(
    state.auxilio.afuera.map((g) => g.id),
    [2]
  );
  assert.equal(tale("vuelta")(state).why, "volver");
  state = await page(1, defend(2, [0, 2, 0]));
  march = state.marches.find((m) => m.kind === "refuerzo");

  // By whoever they came for, on their way.
  state = await page(0, turnBack(march.id));
  assert.deepEqual(state.incoming, []);
  assert.equal(tale("vuelta")(state).side, 1);
  state = await world.look(1);
  assert.equal(tale("vuelta")(state).why, "rechazo");
  assert.ok(state.marches.every((m) => m.kind === "vuelta"));
  assert.deepEqual(everybody(state), all);
  await page(1, defend(2, [1, 0, 0]), "Esperá un día");
  // And there.
  state = await page(0, sendBack(2));
  assert.deepEqual(state.auxilio.aca, []);
  await page(0, sendBack(2), "ya no está");
  state = await world.look(1);
  assert.deepEqual(everybody(state), all);
  // They take what is left back to where it came from.
  const back = state.marches.find((m) => m.troops[2]);
  assert.ok(back.viveres.food > 890 && back.viveres.food <= 900);
  // A day later they may try again. The food of the others may not be back yet.
  await world.edit(`UPDATE arrimo SET at=at-${25 * HOUR}`);
  await page(1, defend(2, [1, 0, 0], 900));
}

async function secret(t) {
  const { ask, look, raw } = await open(t, [
    knows(1, HOST),
    "UPDATE town SET troops='[977,0,0,0,0]', res='[4321,4321,4321,4321,4321]' WHERE id=1",
    guest([33, 0, 0], { id: 9, origin: 4, owner: "persona-3" }),
    [
      "INSERT INTO march (id,owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,foeplay,depart,arrive) VALUES (71,'persona-2','ataque',3,?,?,?,?,'[66,0,0,0]',0,'[0,0,0,0,0]','',0,0,?,?)",
      [...PLACES[0], ...PLACES[2], Date.now(), Date.now() + 9 * HOUR],
    ],
  ]);
  assert.equal((await look(0)).threats.length, 1);
  await ask(1, defend(2, [10, 0, 0], 900));
  const { data } = await raw("orden", {
    order: { mapa: true, op: "estado", tropa: true },
    seat: seatOf(1),
  });
  assert.deepEqual([data.threats, data.incoming], [[], []]);
  assert.deepEqual(data.map.armies, []);
  const told = JSON.stringify(data);
  for (const hidden of ["4321", "977", "Persona3", "Persona2"]) {
    // Not as a part of some date.
    assert.ok(!new RegExp(`(?<![\\d.])${hidden}(?![\\d.])`).test(told), hidden);
  }
}

async function standing(t) {
  const { edit, look, raw, wait, ask } = await open(t, [
    helper([20, 0, 20], { food: 5000 }),
    "UPDATE town SET troops='[20,0,0,0,0]' WHERE id=1",
    raid([40, 0, 0, 0]),
  ]);
  const report = (s) => s.reports.find((r) => r.kind === "batalla");
  // Nobody leads, so it ends on its own.
  const host = await wait(0, report);
  const fight = report(host);
  assert.deepEqual([fight.won, fight.foe], [true, [40, 0, 20]]);
  const friend = await look(1);
  const { left, sinpedir, troops } = tale("batalla")(friend);
  assert.deepEqual([troops, sinpedir], [[20, 0, 20], true]);
  assert.deepEqual(
    [0, 1, 2].map((k) => host.towns[0].troops[k] + left[k]),
    fight.foeLeft
  );
  // Those who are left have the same food, so it lasts longer.
  const [{ until, viveres }] = friend.auxilio.afuera;
  assert.ok(viveres > 4900 && viveres <= 5000);
  assert.ok(Math.abs((until - Date.now()) / HOUR - viveres / eats(left)) < 0.1);

  // Now the host leads. While they fight nobody moves, and whoever gets there
  // in the middle is not in it.
  const [query, values] = raid([40, 0, 0, 0]);
  await edit(
    "UPDATE auxilio SET troops='[20,0,0]'",
    "UPDATE town SET troops='[20,0,0,0,0]' WHERE id=1",
    "DELETE FROM report",
    [query.replace("'',0,0,", "'',0,1,"), values]
  );
  const [battle] = (await wait(0, (s) => s.battles.length)).battles;
  await raw("entrar", { id: battle.id, seat: seatOf(0) });
  await ask(1, sendBack(1), "Están peleando");
  await ask(0, sendBack(1), "Están peleando");
  await ask(0, { abierta: false, op: "tranquera" });
  assert.equal((await look(0)).auxilio.aca.length, 1);
  await ask(0, { abierta: true, op: "tranquera" });
  const [x, y] = PLACES[0];
  const now = Date.now();
  await edit([
    "INSERT INTO march (id,owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,foeplay,depart,arrive,trip) VALUES (75,'persona-1','refuerzo',2,?,?,?,?,'[7,0,0,0,0]',0,'[0,0,0,0,0]','Pueblo 1',0,0,?,?,?)",
    [
      x,
      y,
      x,
      y + 5,
      now - 9000,
      now,
      JSON.stringify({ food: 700, gift: "persona-0", offered: true }),
    ],
  ]);
  let state = await wait(0, tale("llegada"));
  assert.deepEqual(
    state.auxilio.aca.map((g) => g.troops[0]),
    [20, 7]
  );
  await raw("resultado", {
    id: battle.id,
    outcome: {
      allied: [0, 0],
      foe: [0, 0, 0],
      foeHero: false,
      guns: [0, 0],
      hero: false,
      left: [30, 0, 0],
      militia: 0,
      riding: 0,
      won: true,
    },
  });
  state = await look(0);
  assert.deepEqual(report(state).foe, [40, 0, 0]);
  assert.deepEqual(
    state.auxilio.aca.map((g) => g.troops[0]),
    [7]
  );
}

async function betrayed(t) {
  const { ask, edit, wait } = await open(t, [knows(1, HOST)], {
    haste: 1500,
    home: [40, 10, 6, 0],
  });
  await ask(1, defend(2, [30, 0, 0], 2000));
  await edit("UPDATE town SET owner='persona-2' WHERE id=1");
  let state = await wait(1, tale("vuelta"));
  assert.equal(tale("vuelta")(state).why, "pueblo");
  assert.deepEqual(state.battles, []);
  state = await wait(1, (s) => !s.marches.length);
  assert.deepEqual(state.towns[0].troops.slice(0, 3), [40, 10, 6]);
}

async function hungry(t) {
  // Two groups: one can get home and the other one cannot.
  const { ask, edit, look, wait } = await open(
    t,
    [
      helper([50, 0, 0], { food: 2000, id: 1 }),
      helper([50, 0, 0], { food: 1, id: 2, until: Date.now() + HOUR }),
    ],
    { haste: 1500, home: [1, 0, 0, 0] }
  );
  const pays = async (id) => {
    const state = await ask(0, sendBack(id));
    assert.ok(!state.auxilio.aca.some((g) => g.id === id));
    const [march] = (await look(1)).marches;
    const home = await wait(1, (s) => !s.marches.length);
    return { home, march };
  };
  const full = await pays(1);
  assert.equal(full.march.llegan, 50);
  assert.equal(full.home.towns[0].troops[0], 51);
  assert.equal(tale("hambre")(full.home), undefined);

  // Farther than what they can do on an empty stomach.
  await edit(
    `UPDATE auxilio SET food=0, fed=${Date.now()} WHERE id=2`,
    `UPDATE town SET x=${PLACES[1][0] + 60} WHERE id=2`
  );
  const { home, march } = await pays(2);
  const hours = ((march.arrive - march.depart) * 1500) / HOUR;
  assert.ok(hours > rule(342), `${hours} hours`);
  const alive = Math.round(50 * rule(343, hours));
  assert.ok(alive < 50 && alive > 0);
  assert.equal(march.llegan, alive);
  assert.equal(home.towns[0].troops[0], 51 + alive);
  const told = tale("hambre")(home);
  assert.deepEqual(
    [told.troops, told.left],
    [
      [50, 0, 0],
      [alive, 0, 0],
    ]
  );
}

async function owed(t) {
  const { look, wait } = await open(t, [
    helper([10, 0, 0], { due: Date.now() }),
    `UPDATE town SET calm=0, people=0, folk='[]', at=${Date.now()}, res='[900,0,0,0,0]', levels='[1,0,0,0,0,0,0,0,0,0]', troops='[90,0,0,0,0]' WHERE id=2`,
    // The host has nothing to eat, and that is not theirs to mind.
    `UPDATE town SET calm=0, people=0, folk='[]', at=${Date.now()}, res='[0,0,500,0,0]', levels='[1,0,0,0,0,0,0,0,0,0]', troops='[90,0,0,0,0]' WHERE id=1`,
    helper([5, 0, 0], {
      due: Date.now(),
      id: 2,
      origin: 4,
      owner: "persona-3",
    }),
  ]);
  const state = await wait(1, tale("vuelta"));
  assert.equal(tale("vuelta")(state).why, "sueldo");
  assert.deepEqual(
    (await look(3)).auxilio.afuera.map((g) => g.troops[0]),
    [5]
  );
}

async function gate(t) {
  const { ask, look } = await open(t, [
    knows(1, HOST),
    helper([4, 0, 0]),
    guest([6, 0, 0], { id: 2, origin: 4, owner: "persona-3" }),
  ]);
  assert.equal((await look(0)).auxilio.abierta, true);
  await ask(1, defend(2, [5, 0, 0]));
  let state = await ask(0, { abierta: false, op: "tranquera" });
  // Only those who were asked for stay.
  assert.deepEqual(
    state.auxilio.aca.map((g) => g.id),
    [2]
  );
  assert.deepEqual([state.incoming, state.auxilio.abierta], [[], false]);
  state = await look(1);
  assert.deepEqual(everybody(state), [24, 10, 6]);
  assert.equal(tale("vuelta")(state).why, "tranquera");
  await ask(1, defend(2, [5, 0, 0]), "no recibe tropa que no pidió");
  // What is asked for still comes.
  state = await ask(0, plea(20));
  await ask(1, help(2, state.apoyo.open[0].id, [5, 0, 0]));
  await ask(0, { abierta: true, op: "tranquera" });
  await ask(1, defend(2, [5, 0, 0]));
}
