import assert from "node:assert/strict";
import test from "node:test";
import { past, rules, seat } from "./past.mjs";

const NEW = "virreinato-2";
const DAY = 86_400_000;
const rule = await rules();
// Buenos Aires weighs four and Corrientes two.
/** Two that somebody can still rule. */
const [CAPITAL, SMALL] = [36, 2];

const city = (n, owner, more = {}) => [
  "town",
  {
    at: Date.now(),
    city: n,
    id: n,
    levels: new Array(10).fill(1),
    name: `Ciudad ${n}`,
    owner: owner === null ? null : `persona-${owner}`,
    res: [500, 500, 500, 500],
    rest: Date.now(),
    troops: [0, 0, 0, 0],
    x: rule(22, n, 0),
    y: rule(22, n, 1),
    ...more,
  },
];
const near = (got, want, what) =>
  assert.ok(Math.abs(got - want) < 0.01, `${what}: ${got}, not ${want}`);

/** A world with cities that have owners, whose clock can be moved. */
async function open(t, { bindings = {}, factions, rows, world = NEW }) {
  const { alive, write } = await past(t, {
    factions,
    rows,
    world,
  });
  let here = await alive(bindings);
  const ask = async (action, body = {}, name = world) => {
    const { data, status } = await here.ask(action, body, name);
    assert.equal(status, 200, data.error);
    return data;
  };
  const play = (n, order, faction = factions[n], name = world) =>
    ask("orden", { order, seat: seat(n, faction) }, name);
  const score = async (n = 0, name = world) =>
    (await play(n, { marcador: true, op: "estado" }, factions[n], name))
      .marcador;
  const tables = async (name = world) =>
    (await ask("respaldo", {}, name)).tables;
  /** What was written down of a faction, or of one of its caudillos. */
  const kept = async (faction, owner = "") =>
    (await tables()).puntos.find(
      (p) => p.faction === faction && p.owner === owner
    )?.n ?? 0;
  const reopen = async (queries = []) => {
    await here.close();
    if (queries.length) {
      await write(queries);
    }
    here = await alive(bindings);
  };
  /** It is now a day of the season, and the count was left at another. */
  const jump = (day, from) => {
    const haste = Number(bindings.DOMINIOS_PRISA ?? 1);
    const start = Date.now() - Math.round((day * DAY) / haste);
    return reopen([
      ["UPDATE era SET start=?", [start]],
      ["UPDATE marcador SET at=?", [start + Math.round((from * DAY) / haste)]],
    ]);
  };
  await play(0, { op: "estado" });
  return { ask, jump, kept, play, reopen, score, tables };
}
const of = ({ facciones }, faction) =>
  facciones.find((f) => f.faction === faction);

test("A world that was already going on counts from now, and only once", async (t) => {
  const { reopen, score, tables } = await open(t, {
    bindings: { DOMINIOS_MAYO: String(Date.now() - 20 * DAY) },
    factions: [2, 3],
    rows: [city(CAPITAL, 0), city(SMALL, null)],
  });
  const [{ at }] = (await tables()).marcador;
  assert.ok(Date.now() - at < 60_000);
  const seen = await score();
  assert.equal(seen.facciones.length, 5);
  assert.deepEqual(of(seen, 2), {
    cities: 1,
    daily: 4,
    faction: 2,
    points: 0,
  });
  // The one that nobody governs gives nothing to anybody.
  assert.equal(
    seen.facciones.reduce((n, f) => n + f.daily, 0),
    4
  );
  assert.deepEqual(seen.caudillos, []);
  await reopen();
  await score();
  assert.deepEqual((await tables()).marcador, [{ at }]);
});

test("In parts it gives the same as at once, also across Caseros and the end", async (t) => {
  const { jump, kept, play, score } = await open(t, {
    factions: [2, 3],
    rows: [city(CAPITAL, 0), city(SMALL, 0)],
  });
  const worth = (from, to) =>
    rule(75, CAPITAL, from, to) + rule(75, SMALL, from, to);
  // Somebody else changes something about their caudillo, and it is written.
  const change = (faction) => play(1, { op: "estado" }, faction);
  await jump(80.25, 70);
  await change(4);
  near(await kept(2), worth(70, 80.25), "before Caseros");
  await jump(88.5, 80.25);
  await change(3);
  near(await kept(2), worth(70, 88.5), "in the middle of Caseros");
  await jump(89, 88.5);
  assert.equal(of(await score(), 2).daily, 18, "everything thrice");
  await jump(95, 88.5);
  const seen = of(await score(), 2);
  assert.equal(seen.points, worth(70, 90), "what runs is added when reading");
  assert.equal(seen.daily, 0);
  await change(4);
  near(await kept(2), worth(70, 90), "over");
  await jump(200, 95);
  assert.equal(of(await score(), 2).points, worth(70, 90), "and it stays");
  near(await kept(2, "persona-0"), worth(70, 90), "the caudillo");
});

test("A conquest gives each one the days that were theirs", async (t) => {
  const { jump, kept, reopen, score } = await open(t, {
    factions: [2, 3],
    rows: [city(CAPITAL, 0), city(SMALL, 1)],
  });
  await jump(30, 20);
  const soon = Date.now() + 200;
  const march = {
    arrive: soon,
    depart: soon - 1000,
    foeplay: 0,
    fx: rule(22, SMALL, 0),
    fy: rule(22, SMALL, 1),
    hero: 0,
    kind: "ataque",
    loot: "[0,0,0,0,0]",
    name: "",
    origin: SMALL,
    owner: "persona-1",
    play: 0,
    troops: "[60,30,0,0]",
    x: rule(22, CAPITAL, 0),
    y: rule(22, CAPITAL, 1),
  };
  await reopen([
    [
      `INSERT INTO march (${Object.keys(march)}) VALUES (${Object.keys(march).map(() => "?")})`,
      Object.values(march),
    ],
  ]);
  let seen;
  for (const end = Date.now() + 15_000; Date.now() < end; ) {
    seen = await score();
    if (of(seen, 3).cities === 2) {
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.equal(of(seen, 3).cities, 2);
  assert.deepEqual(
    [of(seen, 2).cities, of(seen, 2).daily, of(seen, 3).daily],
    [0, 0, 6]
  );
  near(await kept(2), rule(75, CAPITAL, 20, 30), "whoever lost it");
  near(await kept(3), rule(75, SMALL, 20, 30), "whoever took it");
  // From here on it only adds for the new one.
  await jump(40, 30);
  const later = await score();
  assert.deepEqual(
    later.facciones.slice(0, 2).map((f) => [f.faction, f.points]),
    [
      [3, 80],
      [2, 40],
    ]
  );
  assert.deepEqual(later.caudillos, [
    { faction: 3, points: 80, user: "Persona1" },
    { faction: 2, points: 40, user: "Persona0" },
  ]);
});

test("Whoever leaves or changes sides leaves the points where they were won", async (t) => {
  const { ask, jump, kept, play, score, tables } = await open(t, {
    factions: [2, 3, 1],
    rows: [city(CAPITAL, 0), city(SMALL, 1)],
  });
  await jump(30, 20);
  await ask("olvidar", { id: "persona-0" });
  near(await kept(2), 40, "the faction keeps them");
  const seen = await score(2);
  assert.deepEqual(of(seen, 2), {
    cities: 0,
    daily: 0,
    faction: 2,
    points: 40,
  });
  assert.deepEqual(
    seen.caudillos.map((c) => c.user),
    ["Persona1"]
  );
  assert.ok(!JSON.stringify((await tables()).puntos).includes("persona-0"));

  await play(1, { op: "estado" }, 4);
  near(await kept(3), 20, "the old side");
  const { marcador } = await play(1, { marcador: true, op: "estado" }, 4);
  assert.deepEqual([of(marcador, 3).daily, of(marcador, 4).daily], [0, 2]);
  assert.deepEqual(marcador.caudillos, []);
});

test("A hurried world gathers in its season what any other does", async (t) => {
  const { jump, score } = await open(t, {
    bindings: { DOMINIOS_PRISA: "2" },
    factions: [2],
    rows: [city(CAPITAL, 0)],
  });
  // One real day at twice the pace.
  await jump(12, 10);
  assert.equal(of(await score(), 2).points, 8);
  await jump(91, 0);
  assert.equal(of(await score(), 2).points, rule(75, CAPITAL, 0, 90));
});

test("It never tells who governs which city, and only travels when asked", async (t) => {
  const { play, jump, score } = await open(t, {
    factions: [2, 3],
    rows: [city(CAPITAL, 1), city(SMALL, 1)],
  });
  await jump(30, 20);
  assert.equal((await play(0, { op: "estado" })).marcador, undefined);
  const seen = await score();
  assert.deepEqual(Object.keys(seen).sort(), ["caudillos", "facciones"]);
  for (const f of seen.facciones) {
    assert.deepEqual(Object.keys(f), ["cities", "daily", "faction", "points"]);
  }
  assert.deepEqual(seen.caudillos, [
    { faction: 3, points: 60, user: "Persona1" },
  ]);
});

test("Looking again costs nothing", async (t) => {
  const { ask, play } = await open(t, {
    factions: [2, 3],
    rows: Array.from({ length: 36 }, (_, n) => city(n + 1, n % 2)),
  });
  const cost = async (order) => {
    const { reads } = await ask("consumo");
    await play(0, order);
    return (await ask("consumo")).reads - reads;
  };
  await cost({ op: "estado" });
  const plain = await cost({ op: "estado" });
  const first = await cost({ marcador: true, op: "estado" });
  const again = await cost({ marcador: true, op: "estado" });
  t.diagnostic(`plain ${plain}, first ${first}, again ${again}`);
  assert.equal(again, plain);
  assert.ok(first < plain + 120, `${first} rows`);
});
