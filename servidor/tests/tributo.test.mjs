import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import test, { describe } from "node:test";
import {
  country,
  DAY,
  HOME,
  heard,
  signed,
  sleep,
  spying,
  sum,
  THEIRS,
  WIDE,
} from "./pactos.mjs";
import { rules } from "./past.mjs";
import "./workers.mjs";

// What a pact brings: protection that is paid by the hour, free passage, and
// spies who hear about it.

const { levy, mostReceived, TRIBUTE } = await import("../src/tributo.ts");
const { hostile, Pacts, PACTS } = await import("../src/pactos.ts");
const { Embassy } = await import("../src/embajada.ts");
const rule = await rules();

test("A tribute leaves what people need, and never takes more than there is", () => {
  const rich = {
    gives: [100, 100, 100, 100, 0],
    rates: [100, 40, 15, -10, 0],
    res: [1000, 1000, 1000, 1000, 5],
  };
  assert.deepEqual(levy(rich, 0.2, 1), [20, 20, 15, 0, 0]);
  assert.deepEqual(levy(rich, 0.2, 2), [40, 40, 30, 0, 0]);
  assert.deepEqual(
    levy({ ...rich, res: [7, 0, 0, 0, 0] }, 0.2, 1),
    [7, 0, 0, 0, 0]
  );
  // Nobody can be made to give more than half.
  assert.equal(levy(rich, 0.9, 1)[0], 50);
});

const HOUR = 3_600_000;
const NUMBERED = /\?\d/;
/** A world with nothing in it but its tables. */
function nowhere() {
  const db = new DatabaseSync(":memory:");
  db.exec(PACTS + TRIBUTE);
  const bind = (query, values) =>
    NUMBERED.test(query)
      ? [Object.fromEntries(values.map((v, n) => [`?${n + 1}`, v]))]
      : values;
  return {
    haste: 1,
    rows: (query, ...values) => db.prepare(query).all(...bind(query, values)),
    write: (query, ...values) => db.prepare(query).run(...bind(query, values)),
  };
}

test("Each pact is heard of half of the times, whatever the others are", () => {
  const pacts = new Pacts(nowhere(), 1);
  for (const who of ["a", "b", "c"]) {
    pacts.sign("x", who, 1);
  }
  const luck = [0.2, 0.7, 0.49];
  assert.deepEqual(
    pacts.overheard("x", () => luck.shift()),
    ["a", "c"]
  );
  assert.deepEqual(
    pacts.overheard("a", () => 0.5),
    []
  );
  assert.ok(pacts.have("x", "a") && pacts.have("a", "x"));
  assert.ok(
    !(pacts.have("a", "b") || pacts.have("x", "x") || pacts.have(null))
  );
});

test("Another way to go against somebody only has to say its name", () => {
  const pacts = new Pacts(nowhere(), 1);
  pacts.sign("x", "a", 1);
  const [me, foe] = [{ id: "x" }, { id: "a", user: "Ana" }];
  assert.equal(pacts.forbids("sitio", me, foe), "");
  hostile("sitio", "No se sitian");
  assert.equal(
    pacts.forbids("sitio", me, foe),
    "Tenés un pacto con Ana. No se sitian."
  );
  assert.equal(pacts.forbids("sitio", me, { id: "b", user: "Beto" }), "");
});

test("Nobody has more pacts than they can, nor asks more people at once", () => {
  const person = (id) => ({ id, leader: { faction: 1 }, user: `Don ${id}` });
  const refuse = (text) => {
    throw new Error(text);
  };
  const { pacts, ...embassy } = (() => {
    const all = new Embassy(
      {
        ...nowhere(),
        changed: () => undefined,
        player: person,
        refuse,
        report: () => undefined,
        stand: () => undefined,
      },
      1
    );
    return { answer: all.order.bind(all), pacts: all.pacts };
  })();
  const me = person("x");
  const why = (who, now = 1) => pacts.objection(me, person(who), now);
  for (let n = 0; n < 5; n++) {
    assert.equal(why(`p${n}`), "");
    pacts.propose("x", `p${n}`, 0, 1);
  }
  assert.ok(why("p0").includes("Ya le propusiste"));
  assert.ok(why("z").includes("5 propuestas sin contestar"));
  // One of them says no, and there is room for somebody else.
  const [first, second] = pacts.sentBy("x");
  pacts.deliver(first.id, 1);
  embassy.answer(person("p0"), { id: first.id, que: "rechazar" }, null, 1);
  assert.equal(why("z"), "");
  assert.ok(why("p0", 1 + 24 * HOUR - 1).includes("te dijo que no"));
  assert.equal(why("p0", 1 + 24 * HOUR), "");
  pacts.deliver(second.id, 1);
  const answer = { id: second.id, que: "aceptar" };
  for (let n = 0; n < 12; n++) {
    pacts.sign("p1", `q${n}`, 1);
  }
  const accept = () => embassy.answer(person("p1"), answer, null, 1);
  const fails = (words) =>
    assert.throws(accept, ({ message }) => message.includes(words));
  fails("Ya tenés 12 pactos");
  pacts.end("p1", "q0");
  for (let n = 0; n < 12; n++) {
    pacts.sign("x", `r${n}`, 1);
  }
  assert.ok(why("z").includes("Ya tenés 12 pactos"));
  // It does not say that the other one has as many as they can.
  fails("Este pacto no se puede firmar en este momento");
  pacts.end("x", "r0");
  accept();
  assert.ok(pacts.have("x", "p1"));
  fails("ya no está");
});

test("What one gives is what the other gets, and the rest stays", () => {
  const towns = [
    { id: 1, levels: [], owner: "x", res: [500, 500, 500, 500, 500] },
    { id: 2, levels: [], owner: "x", res: [3, 0, 500, 500, 500] },
    { id: 3, levels: [], owner: "a", res: [0, 0, 0, 0, 0] },
    { id: 4, levels: [], owner: "b", res: [0, 0, 0, 0, 0] },
  ];
  const room = { 3: 15, 4: 1000 };
  const embassy = new Embassy(
    {
      ...nowhere(),
      live: () => ({
        gives: [100, 100, 100, 100, 100],
        rates: [100, 100, 60, -5, 100],
      }),
      makes: () => 1e6,
      player: () => undefined,
      space: ({ id, res }) => res.map((v) => room[id] - v),
      store: () => undefined,
      townsOf: (owner) => towns.filter((place) => place.owner === owner),
    },
    1
  );
  const all = () => [0, 1, 2, 3, 4].map((r) => sum(towns.map((p) => p.res[r])));
  const before = all();
  const tribute = { payer: "x", share: 0.5, until: null };
  embassy.tributes.impose({ ...tribute, payee: "a", why: "pacto" }, 0);
  const until = HOUR;
  embassy.tributes.impose(
    { ...tribute, payee: "b", until, why: "capitulacion" },
    0
  );
  assert.ok(embassy.protects("a", "x"));
  assert.ok(!(embassy.protects("x", "a") || embassy.protects("b", "x")));
  assert.equal(embassy.tributes.due().t, HOUR);
  // The one with a date is over when it comes, and the other goes on.
  const over = embassy.collect(HOUR);
  assert.deepEqual(
    over.map(({ why }) => why),
    ["capitulacion"]
  );
  assert.deepEqual(all(), before);
  assert.deepEqual(towns[2].res, [15, 15, 15, 0, 15]);
  // Both together never take more than what was left over: 60 of gold.
  assert.ok(towns[3].res[2] <= 120 - 15);
  assert.ok(towns.every((p) => p.res.every((n) => n >= 0)));
  assert.equal(embassy.tributes.due().t, 2 * HOUR);
});

/** Some people with a town each, who make what `made` says of every good in an
 * hour. */
function payers(made, shields = {}) {
  const towns = Object.keys(made).map((owner, id) => ({
    id,
    levels: [],
    owner,
    res: new Array(5).fill(5000),
  }));
  const embassy = new Embassy(
    {
      ...nowhere(),
      live: ({ owner }) => ({
        gives: new Array(5).fill(made[owner]),
        rates: new Array(5).fill(made[owner]),
      }),
      makes: (owner) => made[owner] * 5,
      player: (id) => ({ id, shield: shields[id] ?? 0, user: id }),
      space: () => new Array(5).fill(1e6),
      store: () => undefined,
      townsOf: (owner) => towns.filter((place) => place.owner === owner),
    },
    1
  );
  const pay = (payer, payee, share = 0.3, why = "pacto") =>
    embassy.tributes.impose({ payee, payer, share, until: null, why }, 0);
  const has = (owner) => towns.find((p) => p.owner === owner).res[0] - 5000;
  return { embassy, has, pay };
}

test("Nobody pays a tribute while they are protected as a beginner", () => {
  const { embassy, has, pay } = payers(
    { a: 1000, x: 100, y: 100 },
    { x: 2.5 * HOUR }
  );
  pay("x", "a", 0.3, "capitulacion");
  pay("y", "a");
  embassy.collect(HOUR);
  embassy.collect(2 * HOUR);
  assert.deepEqual([has("x"), has("y")], [0, -60]);
  // Only since the protection ended, and never for the hours before it.
  embassy.collect(3 * HOUR);
  assert.deepEqual([has("x"), has("y")].map(Math.round), [-15, -90]);
});

test("All the tributes of somebody together give no more than their own towns", () => {
  const { embassy, has, pay } = payers({ a: 50, b: 50, x: 200, y: 100, z: 10 });
  pay("x", "a");
  pay("y", "a", 0.3, "capitulacion");
  pay("z", "b");
  for (let n = 1; n <= 24; n++) {
    embassy.collect(n * HOUR);
  }
  // They asked for 90 in each hour, and may get what they make: 50.
  assert.equal(Math.round(has("a")), 24 * 50);
  assert.equal(mostReceived(50), 24 * 50);
  // Each one pays less in the same measure, and keeps the rest.
  assert.equal(Math.round(has("x") / has("y")), 2);
  assert.equal(Math.round(has("a") + has("x") + has("y")), 0);
  assert.equal(Math.round(has("b")), 24 * 3, "far from the most");
});

test("Nobody pays more than half of what they make, whatever it is for", () => {
  const { embassy, has, pay } = payers({
    a: 1000,
    b: 1000,
    c: 1000,
    x: 100,
    y: 100,
  });
  pay("x", "a", 0.3);
  pay("x", "b", 0.2);
  pay("x", "c", 0.5, "capitulacion");
  pay("y", "a", 0.3);
  pay("y", "b", 0.1);
  embassy.collect(HOUR);
  assert.deepEqual([has("x"), has("y")].map(Math.round), [-50, -40]);
  // All of them go down in the same measure.
  assert.deepEqual(["a", "b", "c"].map(has).map(Math.round), [45, 20, 25]);
  // With one less, the rest is paid in full.
  embassy.tributes.lift({ payee: "c", payer: "x", why: "capitulacion" });
  embassy.collect(2 * HOUR);
  assert.equal(Math.round(has("x")), -100);
  assert.equal(Math.round(has("a")), 45 + 60);
});

test("A map costs the same however many pacts and betrayals there are", () => {
  const world = nowhere();
  world.write("CREATE TABLE player (id TEXT PRIMARY KEY, user TEXT NOT NULL)");
  let asked = 0;
  const pacts = new Pacts(
    {
      ...world,
      rows: (...query) => {
        asked += 1;
        return world.rows(...query);
      },
    },
    1
  );
  const names = Array.from({ length: 200 }, (_, n) => `Don ${n}`);
  for (const [n, user] of names.entries()) {
    world.write("INSERT INTO player (id,user) VALUES (?,?)", `p${n}`, user);
    for (let k = 0; k < 10; k++) {
      pacts.brand(`p${n}`, k);
    }
    pacts.sign(`p${n}`, `p${(n + 1) % 200}`, 1);
  }
  const draw = () => {
    assert.ok(pacts.have("p3", "p4") && !pacts.have("p3", "p5"));
    return pacts.traitors(["Don 7", "Don 7", "Nadie", ""]);
  };
  asked = 0;
  for (let n = 0; n < 50; n++) {
    assert.deepEqual(draw(), [["Don 7", 10]]);
  }
  assert.equal(asked, 2, "each list is read once");
  pacts.brand("p7", 1);
  assert.deepEqual(draw(), [["Don 7", 11]], "and a new one is known at once");
  pacts.sign("p3", "p9", 1);
  asked = 0;
  draw();
  assert.equal(asked, 1, "a pact says nothing new about traitors");
});

describe("What comes with a pact", { concurrency: 3 }, () => {
  test("A beginner signs at once and pays when the protection ends", async (t) => {
    const { edit, look, sign, wait } = await country(t, { haste: 2000 });
    const shield = Date.now() + HOUR;
    await edit([["UPDATE player SET shield=? WHERE id='persona-0'", [shield]]]);
    const { pactos } = await sign(1, 0.3);
    assert.equal(pactos.vigentes[0].tributo.espera, shield);
    // More than two hours of this world.
    await sleep(4000);
    const mine = (await look(0)).pactos.vigentes[0].tributo;
    assert.deepEqual([mine.espera, sum(mine.dio)], [shield, 0]);
    await edit(["UPDATE player SET shield=1 WHERE id='persona-0'"]);
    const paid = await wait(
      1,
      (s) => sum(s.pactos.vigentes[0].tributo.dio) > 0
    );
    assert.equal(paid.pactos.vigentes[0].tributo.espera, undefined);
  });

  test("Protection is paid by the hour, and nothing comes from nowhere", async (t) => {
    const { edit, look, raw, sign, wait } = await country(t, {
      haste: 2000,
    });
    const state = await sign(1, 0.3);
    const [{ tributo }] = state.pactos.vigentes;
    assert.deepEqual([tributo.pago, tributo.parte], [false, 0.3]);
    const paid = await wait(
      1,
      (s) => sum(s.pactos.vigentes[0].tributo.dio) > 50
    );
    assert.equal(
      (await look(0)).pactos.vigentes[0].tributo.pago,
      true,
      "the other side"
    );
    // Nobody is worse off than with nothing to eat.
    assert.ok(paid.pactos.vigentes[0].tributo.dio.every((n) => n >= 0));
    // The team sees it between accounts that share something, and no others.
    const ids = ["persona-0", "persona-1", "persona-2"];
    const [found, ...more] = (await raw("pactos", { ids })).data.pacts;
    assert.deepEqual([found.a, found.b, more.length], [...ids.slice(0, 2), 0]);
    assert.equal(found.tribute.payer, "persona-0");
    assert.ok(found.tribute.took > 50);
    const apart = await raw("pactos", { ids: ids.slice(1) });
    assert.deepEqual(apart.data.pacts, []);
    // With a full store nothing leaves the town that pays.
    const cap = rule(4, WIDE[5]);
    await edit(
      [
        [
          "UPDATE town SET res=? WHERE id=2",
          [JSON.stringify(new Array(5).fill(cap))],
        ],
        "UPDATE tributo SET took='[0,0,0,0,0]'",
      ],
      2000
    );
    await sleep(4000);
    const still = (await look(1)).pactos.vigentes[0].tributo.dio;
    assert.ok(sum(still) < 50, JSON.stringify(still));
  });

  test("The tribute ends when the town falls, and the pact goes on", async (t) => {
    const { ask, edit, look, sign, wait } = await country(t);
    await sign(1, 0.1);
    await edit([
      "UPDATE town SET troops='[0,0,0,0]' WHERE id=1",
      "UPDATE town SET troops='[90,50,30,0]' WHERE id=4",
    ]);
    const [x, y] = HOME;
    const army = {
      kind: "ataque",
      op: "marchar",
      town: 4,
      troops: [90, 50, 30],
    };
    await ask(3, { ...army, x, y });
    const state = await wait(0, (s) => heard(s, "caida").length);
    assert.equal(state.pactos.vigentes.length, 1);
    assert.equal(state.pactos.vigentes[0].tributo, undefined);
    assert.equal(heard(await look(1), "caida")[0].user, "Persona0");
  });

  test("A spy who is not found out may hear of a pact", async (t) => {
    const { ask, edit, wait } = await country(t);
    await edit([signed(1, 3), signed(1, 2), signed(2, 3)]);
    let told;
    for (let n = 0; n < 20 && !told?.pactos; n++) {
      const last = told?.id ?? 0;
      await wait(0, (s) => s.riders > 0 && !s.visitas.espera.length);
      await ask(0, { ...spying(THEIRS), cuantos: 1 });
      const isNew = (r) => r.kind === "mirada" && r.id > last;
      const { reports } = await wait(0, (s) => s.reports.some(isNew));
      told = reports.find(isNew);
      assert.ok(!(told.why && told.pactos), "found out, they hear nothing");
    }
    const names = ["Persona2", "Persona3"];
    assert.ok(
      told.pactos.length && told.pactos.every((n) => names.includes(n))
    );
  });

  test("Only bigger caudillos that one already knows offer protection", async (t) => {
    const { ask, edit, look, raw } = await country(t);
    assert.equal((await look(0)).pactos.protectores, undefined);
    const list = async () =>
      (await ask(0, { op: "estado", protectores: true })).pactos.protectores;
    assert.deepEqual(
      (await list()).map((p) => p.user),
      ["Persona1"]
    );
    await edit([signed(0, 1)]);
    assert.deepEqual(await list(), []);
    // Whoever leaves takes their pacts with them.
    await raw("olvidar", { id: "persona-1" });
    const { pactos } = await look(0);
    assert.deepEqual([pactos.vigentes, pactos.mandadas], [[], []]);
  });

  test("An outpost lets friends through, unless they have a deal of their own", async (t) => {
    const { edit, look, sign } = await country(t);
    const [x, y] = [HOME[0] + 1, HOME[1] + 3];
    const fee = {
      faction: 3,
      friends: [0, 0],
      named: {},
      rest: [10, 10],
      since: 0,
    };
    const change = (named) => [
      "UPDATE post SET rules=?",
      [JSON.stringify({ ...fee, named })],
    ];
    await edit([
      [
        "INSERT INTO post (owner,kind,x,y,name,town,troops,food,at,due,warned,refill,rules) VALUES ('persona-1',2,?,?,'Paso',2,'[10,0,0]',90000,?3,?4,1,0,?5)",
        [x, y, Date.now(), Date.now() + DAY, JSON.stringify(fee)],
      ],
    ]);
    const asked = async () =>
      (await look(0)).map.posts.find((p) => p[5] === "Paso").at(-1);
    assert.deepEqual(await asked(), [10, 10]);
    await sign();
    assert.deepEqual(await asked(), [0, 0]);
    await edit([change({ "persona-0": [5, 5] })]);
    assert.deepEqual(await asked(), [5, 5]);
  });
});
