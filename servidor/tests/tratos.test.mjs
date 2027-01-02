import "./workers.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import {
  block,
  ford,
  hold,
  only,
  open,
  reach,
  reinforce,
  ring,
  rule,
  send,
  shown,
  still,
  told,
  town,
  way,
} from "./guardias.mjs";
import { revised, seat } from "./past.mjs";

// What is agreed at a pass: whoever goes back home is free, a deal holds from
// the moment they leave, nobody gives another more than what fits in a day, and
// nobody collects while they are suspended. See docs/pasos.md.

const { signOf } = await import("../src/pasos.ts");
const { trimmed } = await import("../src/cobros.ts");
const { position } = await import("../src/cruce-enganches.ts");
const sum = (list) => list.reduce((a, b) => a + b, 0);
/** The rules change while somebody is already on the way. */
const change = (rest, more = {}) => [
  "UPDATE post SET rules=?",
  [
    JSON.stringify({
      faction: 3,
      friends: [0, 0],
      named: {},
      rest,
      since: 0,
      ...more,
    }),
  ],
];
/** Whoever is on the way is about to leave again, once the world is awake. */
const again = () => [
  "UPDATE march SET arrive=?+arrive-depart, depart=?",
  // A busy machine takes some seconds to wake the world up.
  [Date.now() + 12_000, Date.now() + 12_000],
];
/** What a cart says that it gave. */
const GIVEN = /recibió (\d+)/;
const LATER = Date.now() + 9_000_000;

test("Carts that go back home are free, even where it is closed", async (t) => {
  const world = await open(t, ford);
  const { ask, edit, wait } = world;
  await block(world, [0, 0]);
  await ask(0, send());
  // The town they were going to is not theirs any more.
  await edit("UPDATE town SET owner='persona-1' WHERE id=2", again());
  const [x, y] = ford.from;
  let state = await wait(
    0,
    (s) => s.marches[0]?.x === x && s.marches[0].y === y
  );
  assert.deepEqual(state.marches[0].loot, [1000, 0, 0, 400, 0]);
  await edit(change([-1, -1]), again());
  state = await wait(0, still);
  for (const kind of ["cerrado", "desvio", "peaje"]) {
    assert.ok(!told(kind)(state), kind);
  }
  const [{ loot }] = only(state, "comercio");
  assert.deepEqual(loot, [1000, 0, 0, 400, 0]);
  const [{ pasaron }] = (await ask(1, { op: "estado" })).posts;
  assert.equal(pasaron[0].why, "vuelve");
});

test("The deal is the one of the departure, or a better one", async (t) => {
  const world = await open(t, ford);
  const { ask, edit, wait } = world;
  await block(world, [10, 2]);
  const paid = async (rest) => {
    await ask(0, send());
    if (rest) {
      await edit(change(rest), again());
    }
    const { length } = only(await ask(0, { op: "estado" }), "peaje");
    const state = await wait(0, (s) => still(s) && told("comercio")(s));
    assert.ok(!(told("cerrado")(state) || told("desvio")(state)));
    const tolls = only(state, "peaje");
    assert.ok(tolls.length <= length + 1);
    const at = Math.max(...only(state, "comercio").map((r) => r.at));
    const last = tolls.find((r) => r.at === at);
    return last ? last.tolls.map(({ loot }) => loot) : [];
  };
  assert.deepEqual(await paid([-1, -1]), [[100, 0, 0, 40, 0]]);
  // Whoever leaves now knows nothing better.
  await edit(change([20, 4]));
  assert.deepEqual(await paid(), [[200, 0, 0, 80, 0]]);
  assert.deepEqual(await paid([5, 1]), [[50, 0, 0, 20, 0]]);
  assert.deepEqual(await paid([0, 0]), []);
});

test("Nobody leaves another at their passes more than what fits in a day", async (t) => {
  const world = await open(t, ford);
  const { ask, edit, raw, wait } = world;
  await block(world, [20, 4]);
  const { most } = (await ask(1, { op: "estado" })).apoyo;
  assert.ok(most >= 1500);
  await edit([
    "INSERT INTO cobrado (payer,owner,at,n) VALUES ('persona-0','persona-1',?,?)",
    [Date.now(), most - 100],
  ]);
  /** A day goes by in two minutes. */
  const go = async () => {
    await ask(0, send());
    return wait(0, still);
  };
  let state = await go();
  const [{ tolls }] = only(state, "peaje");
  // The last one takes all that still fits, and the team reads it right away.
  assert.equal(sum(tolls[0].loot), 100);
  const [first] = (await raw("traspasos")).data.tolls;
  assert.deepEqual([first.payer, first.days.length], ["Persona0", 1]);
  assert.equal(first.days[0].n, most);
  state = await go();
  assert.equal(only(state, "peaje").length, 1);
  assert.deepEqual(only(state, "comercio")[0].loot, [1000, 0, 0, 400, 0]);
  const [post] = (await ask(1, { op: "estado" })).posts;
  assert.equal(post.pasaron[0].why, "tope");
  await edit(["UPDATE cobrado SET at=?", [Date.now()]]);
  await go();
  // The team reads it once a day, and nobody is suspended.
  const [pair, ...rest] = (await raw("traspasos")).data.tolls;
  assert.deepEqual(rest, []);
  assert.deepEqual([pair.payer, pair.owner], ["Persona0", "Persona1"]);
  assert.equal(pair.days.length, 1);
  assert.ok(pair.days[0].n >= most);

  // Help comes out of the same.
  await edit("UPDATE town SET res='[100,100,100,100,100]' WHERE id=3");
  await ask(1, { n: 500, op: "pedir", town: 3, what: 1 });
  const [{ id }] = (await ask(1, { op: "estado" })).apoyo.open;
  const friend = { caudillo: seat(0, 3).caudillo };
  const { data, status } = await raw("orden", {
    order: { n: 500, op: "apoyar", pedido: id, town: 1 },
    seat: { ...seat(0, 2), ...friend },
  });
  assert.equal(status, 409, JSON.stringify(data).slice(0, 200));
  assert.ok(data.error.includes("Entre peajes y ayuda"), data.error);
  await edit("DELETE FROM cobrado");
  const given = await raw("orden", {
    order: { n: 500, op: "apoyar", pedido: id, town: 1 },
    seat: { ...seat(0, 2), ...friend },
  });
  assert.equal(given.status, 200, JSON.stringify(given.data).slice(0, 200));
});

test("The last toll leaves nothing that could still be charged", () => {
  for (const load of [
    [200, 0, 0, 80, 0],
    [67, 67, 67, 0, 1],
    [1, 1, 1, 1, 1],
    [40, 300, 7, 11, 90],
  ]) {
    for (const left of [0, 1, 2, 4, 57, 100]) {
      const cut = trimmed(load, left);
      assert.equal(sum(cut), Math.min(left, sum(load)));
      assert.ok(cut.every((n, i) => n >= 0 && n <= load[i]));
    }
  }
});

test("The team reads a month, and nothing older stays", async (t) => {
  const { edit, raw } = await open(t, ford);
  const DAY = 86_400_000;
  const line = (days, n) => [
    "INSERT INTO cobrado_tope (payer,owner,at,n) VALUES ('persona-0','persona-1',?,?)",
    [Date.now() - days * DAY, n],
  ];
  await edit(line(31, 1500), line(29, 1600));
  const { tolls } = (await raw("traspasos")).data;
  assert.deepEqual(
    tolls.map(({ days }) => days.map(({ n }) => n)),
    [[1600]]
  );
});

test("Whoever takes back their help gives no room to another", async (t) => {
  const world = await open(t, ford, { more: [town(4, 2, ford.beside)] });
  const { ask, edit, raw, wait } = world;
  await block(world, [20, 4]);
  const { most } = (await ask(1, { op: "estado" })).apoyo;
  await edit(
    "UPDATE town SET res='[100,100,100,100,100]' WHERE id=3",
    // All that fits in a day but what they are about to send.
    [
      "INSERT INTO cobrado (payer,owner,at,n) VALUES ('persona-0','persona-1',?,?)",
      [Date.now(), most - 500],
    ]
  );
  await ask(1, { n: 1000, op: "pedir", town: 3, what: 1 });
  const [{ id }] = (await ask(1, { op: "estado" })).apoyo.open;
  const friend = { caudillo: seat(0, 3).caudillo };
  for (const [n, from] of [
    [0, 1],
    [2, 4],
  ]) {
    const given = await raw("orden", {
      order: { n: 500, op: "apoyar", pedido: id, town: from },
      seat: { ...seat(n, 3), ...friend },
    });
    assert.equal(given.status, 200, JSON.stringify(given.data).slice(0, 200));
    // The first one got to the limit with that. The team reads it there and
    // then, without waiting for them to cross, and the other has room to spare.
    const { tolls } = (await raw("traspasos")).data;
    assert.deepEqual(
      tolls.map(({ days, payer }) => [payer, days.map((d) => d.n)]),
      [["Persona0", [most]]]
    );
  }
  // The very same moment, and nobody gets there for a while.
  const now = Date.now();
  await edit(
    [
      "UPDATE march SET depart=?, arrive=? WHERE trip LIKE '%\"gift\"%'",
      [now, now + 600_000],
    ],
    ["UPDATE apoyo SET at=?", [now]]
  );
  const out = (await ask(2, { op: "estado" })).marches.find((m) => m.ayuda);
  await ask(2, { march: out.id, op: "volver" });
  await ask(0, send());
  const state = await wait(0, told("comercio"));
  assert.ok(!told("peaje")(state), "they had already given all of it");
  const [post] = (await ask(1, { op: "estado" })).posts;
  assert.equal(post.pasaron[0].why, "tope");
});

test("The help from before the revision counts for nothing", async (t) => {
  const world = await open(t, ford);
  const { ask, edit, wait } = world;
  await block(world, [20, 4]);
  const { most } = (await ask(1, { op: "estado" })).apoyo;
  const loads = [];
  const go = async () => {
    await ask(0, send());
    const state = await wait(0, still);
    loads.push(only(state, "peaje").map(({ tolls }) => sum(tolls[0].loot)));
  };
  const help = (at, giver) =>
    edit("DELETE FROM apoyo", [
      "INSERT INTO apoyo (owner,at,n,giver) VALUES ('persona-1',?,?,?)",
      [at, most, giver],
    ]);
  await go();
  const [[toll]] = loads;
  assert.ok(toll > 0 && toll * 3 < most);
  // It was the day before, whether or not it is known who sent it.
  const eve = Date.now() - 60_000;
  await help(eve, "persona-0");
  await go();
  await help(eve, null);
  await go();
  assert.deepEqual(loads.at(-1), [toll, toll, toll]);
  // From that day on it does.
  await help(Date.now(), "persona-0");
  await go();
  assert.equal(loads.at(-1).length, 3);
});

/** Carts on their way, about to go by the pass in some seconds. */
const soon = (ago, left) => () => [
  "UPDATE march SET depart=?, arrive=? WHERE kind='comercio'",
  [Date.now() - ago, Date.now() + left],
];
const whole = [1000, 0, 0, 400, 0];

test("Nobody pays later for a pass that they have already crossed", async (t) => {
  await t.test("when the owner is back", async (u) => {
    const world = await open(u, ford);
    const { ask, edit, raw, wait } = world;
    await block(world, [20, 4]);
    await raw("apartados", { apartados: [{ id: "persona-1", until: LATER }] });
    await ask(0, send());
    await edit(soon(1000, 15_000)());
    await wait(1, (s) => s.posts[0].pasaron.length);
    await raw("apartados", { apartados: [] });
    assert.equal((await ask(0, { op: "estado" })).marches.length, 1);
    // Nor when the world wakes up again.
    await edit();
    const state = await wait(0, still);
    assert.ok(!told("peaje")(state));
    assert.deepEqual(only(state, "comercio")[0].loot, whole);
  });
  await t.test("when it ended while the world slept", async (u) => {
    const world = await open(u, ford);
    const { ask, edit, wait } = world;
    await block(world, [20, 4]);
    await ask(0, send());
    await edit(soon(20_000, 2000)(), [
      "INSERT INTO apartado (owner,until) VALUES ('persona-1',?)",
      [Date.now() - 50],
    ]);
    const state = await wait(0, still);
    assert.ok(!told("peaje")(state));
    assert.deepEqual(only(state, "comercio")[0].loot, whole);
  });
  await t.test("when the guard was out fighting", async (u) => {
    const world = await open(u, ford);
    const { ask, edit, wait } = world;
    const post = await block(world, [20, 4]);
    await ask(0, {
      ...reinforce({ kind: "ataque", play: true }),
      troops: [1, 0, 0],
      x: ford.pass[0],
      y: ford.pass[1],
    });
    await wait(0, (s) => s.battles.length);
    await ask(0, send());
    await edit(
      soon(9000, 9000)(),
      [
        "UPDATE battle SET since=?, until=?, foe='[10,0,0]'",
        [Date.now() - 10_000, Date.now() + 5000],
      ],
      ["UPDATE post SET troops='[0,0,0]' WHERE id=?", [post]]
    );
    assert.equal((await ask(0, { op: "estado" })).marches.length, 1);
    await wait(1, told("batalla"));
    const state = await wait(0, still);
    assert.equal((await ask(1, { op: "estado" })).posts.length, 1);
    assert.ok(!told("peaje")(state));
    assert.deepEqual(only(state, "comercio")[0].loot, whole);
    // Who comes afterwards does.
    await ask(0, send());
    await wait(0, told("peaje"));
  });
});

test("A column that gets food on its way pays for the pass once", async (t) => {
  const world = await open(t, ford);
  const { ask, edit, raw, wait } = world;
  await block(world, [20, 4]);
  await ask(0, reinforce());
  const { march } = (await raw("respaldo")).data.tables;
  const column = march.find((m) => m.kind === "refuerzo");
  const { deals, route } = JSON.parse(column.trip);
  assert.ok(deals.length);
  const at = route.findIndex(
    (x, n) => n % 3 === 0 && x === ford.pass[0] && route[n + 1] === ford.pass[1]
  );
  assert.ok(at > 2, "they go by the pass");
  // A hundredth of the way in each second, and the pass in six.
  const crossing = Date.now() + 6000;
  const depart = crossing - route[at + 2] * 10;
  const arrive = depart + 100_000;
  /** A cart that finds them there at that moment. */
  const cart = (id, when) => {
    const spot = position({ ...column, arrive, depart, trip: { route } }, when);
    const [x, y] = [Math.round(spot.x), Math.round(spot.y)];
    const way = [...ford.from, 0, x, y, 10_000];
    const trip = { follow: { dried: false, id: column.id }, route: way };
    return [
      "INSERT INTO march (id,owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,depart,arrive,trip) VALUES (?,'persona-0','abasto',1,?,?,?,?,'[0,0,0,0,0]',0,'[40,0,0,0,0]','tu columna',0,?,?,?)",
      [id, x, y, ...ford.from, when - 1000, when, JSON.stringify(trip)],
    ];
  };
  await edit(
    [
      "UPDATE march SET depart=?, arrive=?, trip=json_set(trip,'$.food',5,'$.mules',9) WHERE id=?",
      [depart, arrive, column.id],
    ],
    cart(901, crossing - 3000),
    cart(902, crossing + 3000)
  );
  const fed = (many) => (s) =>
    only(s, "cruce").filter((r) => r.text.includes("recibió 40")).length ===
    many;
  const chest = async () =>
    (await ask(1, { op: "estado" })).posts[0].chest.slice();
  // The first one gets there before the pass, and the other one after it.
  await wait(0, fed(1));
  assert.deepEqual(await chest(), [0, 0, 0, 0, 0]);
  await wait(0, fed(2));
  const toll = [0, 0, 4 * 20, 0, 0];
  assert.deepEqual(await chest(), toll);
  await edit(["UPDATE march SET arrive=? WHERE id=?", [Date.now(), column.id]]);
  const state = await wait(0, still);
  assert.deepEqual(
    only(state, "peaje").flatMap(({ tolls }) => tolls.map((n) => n.loot)),
    [toll]
  );
  assert.deepEqual(await chest(), toll);
});

test("Whoever meets somebody right at a pass crosses it too", async (t) => {
  const { pass } = ford;
  const wet = (a, b) => rule(601, ...a, ...b) > 0;
  /** Somebody of the first one who gets to the pass from the other bank. */
  const ends = [ford.from, ford.to].map((from, n) => ({
    cells: way(from, pass, [], 2).cells,
    from,
    town: n + 1,
  }));
  const {
    cells,
    from,
    town: home,
  } = ends.find((end) => end.cells.length > 2 && wet(...end.cells.slice(-2)));
  const route = cells.flatMap((cell, n) => [
    ...cell,
    Math.round((10_000 * n) / (cells.length - 1)),
  ]);
  // And a column that is there, and goes on along the same bank.
  const shore = ring(pass, 1).find((cell) => !wet(pass, cell));
  const INSERT =
    "INSERT INTO march (id,owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,depart,arrive,trip) VALUES (?,'persona-0',?,?,?,?,?,?,?,0,?,'',0,?,?,?)";
  const meet = (kind, troops, loot, more) => {
    const now = Date.now();
    const stay = [...pass, 0, ...pass, 9000, ...shore, 10_000];
    const food = { food: 5, mules: 9, route: stay, side: 2 };
    const column = [now - 1000, now + 600_000, JSON.stringify(food)];
    const trip = { route, side: 2, ...more };
    return [
      [
        INSERT,
        [
          901,
          "refuerzo",
          home,
          ...shore,
          ...pass,
          "[9,0,0,0,0]",
          "[0,0,0,0,0]",
        ].concat(column),
      ],
      [
        INSERT,
        [902, kind, home, ...pass, ...from, JSON.stringify(troops)].concat(
          JSON.stringify(loot),
          now - 1000,
          now + 4000,
          JSON.stringify(trip)
        ),
      ],
    ];
  };
  const cart = () =>
    meet("abasto", [0, 0, 0, 0, 0], [40, 0, 0, 0, 0], {
      follow: { dried: false, id: 901 },
    });
  const party = (troops = [5, 0, 0, 0, 0]) =>
    meet("cruce", troops, [0, 0, 0, 0, 0], {
      cut: { id: 999, raid: false },
    });
  // Five too: two militiamen with a lance, a cazador and two common ones.
  const mixed = [3, 2, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0];
  const given = (state) =>
    only(state, "cruce").map(({ text }) => GIVEN.exec(text)?.[1]);
  const back = (s) => !s.marches.some(({ id }) => id === 902);
  for (const [name, who, rest, more, expected] of [
    ["a cart where it is closed", cart, [-1, -1], {}, ["cerrado", [], 0]],
    ["a cart that pays", cart, [20, 4], {}, ["peaje", ["32"], 8]],
    [
      "a cart with a deal",
      cart,
      [-1, -1],
      { named: { "persona-0": [0, 0] } },
      ["", ["40"], 0],
    ],
    ["soldiers where it is closed", party, [-1, -1], {}, ["cerrado", [], 0]],
    ["soldiers who pay", party, [20, 4], {}, ["peaje", [undefined], 20]],
    [
      "units who pay, each of them once",
      () => party(mixed),
      [20, 4],
      {},
      ["peaje", [undefined], 20],
    ],
  ]) {
    await t.test(name, async (u) => {
      const world = await open(u, ford);
      const { ask, edit, wait } = world;
      await block(world, rest);
      await edit(change(rest, more), ...who());
      const state = await wait(0, back);
      const [news, fed, left] = expected;
      for (const kind of ["cerrado", "peaje"]) {
        assert.equal(told(kind)(state), kind === news, kind);
      }
      assert.deepEqual(given(state), fed);
      const [{ chest }] = (await ask(1, { op: "estado" })).posts;
      assert.equal(sum(chest), left);
    });
  }
});

test("Nobody collects while they are suspended", async (t) => {
  const world = await open(t, ford);
  const { ask, edit, raw, wait } = world;
  await block(world, [-1, -1]);
  const fee = async () =>
    shown(await ask(0, { mapa: true, op: "estado" }), ford)?.slice(7, 10);
  await raw("apartados", { apartados: [{ id: "persona-1", until: LATER }] });
  await ask(0, send());
  let state = await wait(0, still);
  assert.equal(only(state, "comercio")[0].place, "Pueblo 2");
  assert.ok(!told("cerrado")(state));
  const seen = await fee();
  if (seen) {
    assert.deepEqual(seen.slice(-2), [[0, 0], 0]);
  }
  await raw("apartados", { apartados: [] });
  await ask(0, send({ ruta: { cierre: "volver", por: [ford.pass] } }));
  state = await wait(0, still);
  assert.ok(told("cerrado")(state));
  // Whoever leaves in the meantime has a deal: they cross even if the owner is
  // back before they get there.
  const before = only(state, "comercio").length;
  const shut = only(state, "cerrado").length;
  await raw("apartados", { apartados: [{ id: "persona-1", until: LATER }] });
  await ask(0, send({ ruta: { cierre: "volver", por: [ford.pass] } }));
  await edit(again());
  await raw("apartados", { apartados: [] });
  const { marches } = await ask(0, { op: "estado" });
  assert.equal(marches.length, 1, "they are still on their way");
  state = await wait(0, still);
  assert.equal(only(state, "comercio").length, before + 1);
  assert.equal(only(state, "cerrado").length, shut);
  assert.ok(!told("peaje")(state));
});

test("Who changes their faction opens the pass to the new one", async (t) => {
  const world = await open(t, ford);
  const { ask, raw, wait } = world;
  await block(world, [20, 4]);
  await raw("orden", { order: { op: "estado" }, seat: seat(1, 2) });
  await ask(0, send());
  const state = await wait(0, still);
  assert.ok(!told("peaje")(state));
  assert.deepEqual(only(state, "comercio")[0].loot, [1000, 0, 0, 400, 0]);
});

test("Nobody sends a guard where there is a watchtower", async (t) => {
  const { ask, edit } = await open(t, ford);
  const tower = (owner) => [
    "INSERT INTO post (owner,kind,x,y,name,town,troops,food,at,due,warned,refill) VALUES (?,1,?,?,'Mangrullo',1,'[5,0,0]',900,?,?,0,0)",
    [`persona-${owner}`, ...ford.pass, Date.now(), LATER],
  ];
  await edit(tower(0));
  await ask(0, hold(ford.pass, 1, [10, 0, 0]), "está tu mangrullo");
  await edit("DELETE FROM post", tower(1));
  await ask(0, hold(ford.pass, 1, [10, 0, 0]), "un mangrullo de Persona1");
});

test("The inn of a town next to a pass has more guests", async (t) => {
  const near = town(3, 0, ford.beside);
  const { ask, edit } = await open(t, ford, { near });
  const inn = async () => (await ask(0, { op: "estado" })).towns[2].traffic;
  assert.equal(await inn(), rule(616, ...ford.beside));
  assert.ok((await inn()) > rule(305, ...ford.beside));
  await edit();
});
test("Until the revision the inn is as ever", async (t) => {
  const near = town(3, 0, ford.beside);
  const env = { DOMINIOS_REVISION: "" };
  const { ask } = await open(t, ford, { env, near });
  const { towns } = await ask(0, { op: "estado" });
  assert.equal(towns[2].traffic, rule(305, ...ford.beside));
});

test("What counts for the limit are the ways that were looked for", async (t) => {
  const { ask, edit } = await open(t, ford, { env: revised(100) });
  await edit("UPDATE town SET res='[1,0,0,0,0]' WHERE id=1");
  const far = Array.from({ length: 228 * 248 }, (_, n) => [
    n % 228,
    Math.floor(n / 228),
  ]).filter((c) => rule(600, ...c) && reach(c, ford.from) > 60);
  // So far that they have no food for it. It is found out by looking for it.
  const order = (n) =>
    reinforce({
      kind: "ataque",
      play: false,
      ruta: { por: [far[n], far[n + 1], far[n + 2]] },
      x: ford.lair[0],
      y: ford.lair[1],
    });
  // The same one again was already found, so it only counts as an order.
  for (let n = 0; n < 9; n++) {
    await ask(0, order(0), " ");
  }
  let many = 0;
  for (; many < 100; many++) {
    const { error } = await ask(0, order(many + 1), " ");
    if (error.includes("muchas órdenes")) {
      break;
    }
  }
  // Four ways each: 1.2 of the 81 that were left, and not 1 and 1.2 more.
  assert.ok(many >= 66 && many <= 68, `${many}`);
  // Everything else goes on.
  await ask(0, { op: "construir", town: 1, what: 99 }, "no existe");
  await ask(1, hold(ford.pass, 3, [10, 0, 0]));
});

test("What is charged or eaten changes nothing for those on their way", () => {
  const post = {
    chest: [0, 0, 0, 0, 0],
    food: 100,
    owner: "a",
    passed: [],
    rules: { faction: 1, friends: [0, 0], named: {}, rest: [10, 2], since: 5 },
    troops: [5, 0, 0],
    x: 3,
    y: 4,
  };
  const sign = signOf(post);
  assert.equal(signOf({ ...post, chest: [9, 0, 0, 0, 0], food: 1 }), sign);
  assert.equal(signOf({ ...post, passed: [{ by: "b" }] }), sign);
  for (const more of [
    { owner: "b" },
    { rules: { ...post.rules, rest: [-1, 2] } },
    { troops: [0, 0, 0] },
    { x: 4 },
  ]) {
    assert.notEqual(signOf({ ...post, ...more }), sign);
  }
  assert.equal(signOf({ ...post, rules: null }), "");
});
