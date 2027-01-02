// What history changes: the chapters, the Restorer, the Coalition and the end.
import assert from "node:assert/strict";
import test from "node:test";
import { past, rules, seat } from "./past.mjs";

const NEW = "virreinato-2";
const DAY = 86_400_000;
const rule = await rules();
/** Three that somebody can still rule, the last two in Cuyo, and one in the
 * north that nobody can. */
const [CAPITAL, SMALL, SAN_JUAN, SAN_LUIS, SALTA] = [36, 2, 11, 13, 8];
/** Days in the middle of a chapter, by its historic date. */
const during = (date) => {
  for (let n = 0; ; n++) {
    if (rule(74, n) === date) {
      return (rule(72, n) + rule(72, n + 1)) / 2;
    }
    assert.ok(rule(74, n), `no chapter on ${date}`);
  }
};
const EXODUS = during(18_120_823);
const ASSEMBLY = during(18_130_203);
const ANDES = during(18_170_212);
const RIVADAVIA = during(18_260_208);
const TREATY = during(18_310_104);
const BLOCKADE = during(18_380_328);
const REIGN = rule(80, 0, 1);
const END = rule(73);

const RICH = [90_000, 90_000, 90_000, 90_000, 90_000];
const place = (id, owner, x, y, more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: new Array(10).fill(5),
    name: `Lugar ${id}`,
    owner: owner === null ? null : `persona-${owner}`,
    res: RICH.slice(0, 4),
    rest: Date.now(),
    troops: [0, 0, 0, 0],
    x,
    y,
    ...more,
  },
];
const city = (n, owner, more = {}) =>
  place(n, owner, rule(22, n, 0), rule(22, n, 1), { city: n, ...more });

async function open(t, { factions, rows }) {
  const { alive, write } = await past(t, { factions, rows, world: NEW });
  let here = await alive();
  const ask = async (n, order) => {
    const { data, status } = await here.ask("orden", {
      order,
      seat: seat(n, factions[n]),
    });
    return { ...data, status };
  };
  const play = async (n, order) => {
    const data = await ask(n, order);
    assert.equal(data.status, 200, data.error);
    return data;
  };
  const no = async (n, order, why) => {
    const { error, status } = await ask(n, order);
    assert.equal(status, 409);
    assert.ok(error.includes(why), error);
  };
  const jump = async (day, queries = []) => {
    await here.close();
    const start = Date.now() - Math.round(day * DAY);
    await write([
      ["UPDATE era SET start=?", [start]],
      ["UPDATE marcador SET at=?", [Date.now()]],
      ["UPDATE town SET at=?", [Date.now()]],
      ...queries,
    ]);
    here = await alive();
  };
  await play(0, { op: "estado" });
  return { jump, no, play };
}
/** An army that is about to arrive, with enough people for anything. */
const army = (n, from, to, troops = [80, 0, 10, 0]) => {
  const soon = Date.now() + 3000;
  const row = {
    arrive: soon,
    depart: soon - 4000,
    foeplay: 0,
    fx: from[0],
    fy: from[1],
    hero: 0,
    kind: "ataque",
    loot: "[0,0,0,0,0]",
    name: "",
    origin: from[2],
    owner: `persona-${n}`,
    play: 0,
    troops: JSON.stringify(troops),
    x: to[0],
    y: to[1],
  };
  const keys = Object.keys(row);
  return [
    `INSERT INTO march (${keys}) VALUES (${keys.map(() => "?")})`,
    Object.values(row),
  ];
};
const at = (n) => [rule(22, n, 0), rule(22, n, 1), n];
async function until(look, patience = 15_000) {
  for (const end = Date.now() + patience; Date.now() < end; ) {
    const found = await look();
    if (found) {
      return found;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.fail("it never happened");
}
const near = (got, want, what) =>
  assert.ok(Math.abs(got / want - 1) < 0.01, `${what}: ${got}, not ${want}`);

test("Each chapter changes one thing, there and only while it lasts", async (t) => {
  const troops = [30, 0, 0, 0];
  const { jump, play } = await open(t, {
    factions: [2],
    rows: [
      city(SAN_JUAN, 0, { troops }),
      city(SAN_LUIS, 0),
      city(CAPITAL, 0, { troops }),
      city(SMALL, 0),
    ],
  });
  const lasts = async (from, to) => {
    const { marches } = await play(0, {
      kind: "refuerzo",
      op: "marchar",
      town: from,
      troops: [1, 0, 0],
      x: rule(22, to, 0),
      y: rule(22, to, 1),
    });
    const { arrive, depart } = marches.find((m) => m.fx === rule(22, from, 0));
    return arrive - depart;
  };
  const works = async () => {
    const { towns } = await play(0, {
      op: "construir",
      town: CAPITAL,
      what: 6,
    });
    return towns.find((o) => o.id === CAPITAL).jobs.at(-1).each;
  };
  const drill = async () => {
    const { towns } = await play(0, {
      count: 1,
      op: "entrenar",
      town: CAPITAL,
      what: 2,
    });
    return towns.find((o) => o.id === CAPITAL).jobs.at(-1).each;
  };
  const clean = [
    ["DELETE FROM march", []],
    ["DELETE FROM job", []],
  ];
  const quiet = {
    drill: await drill(),
    far: await lasts(CAPITAL, SMALL),
    west: await lasts(SAN_JUAN, SAN_LUIS),
    works: await works(),
  };
  await jump(ANDES, clean);
  near((await lasts(SAN_JUAN, SAN_LUIS)) / quiet.west, 0.85, "from Cuyo");
  near((await lasts(CAPITAL, SMALL)) / quiet.far, 1, "from elsewhere");
  near((await works()) / quiet.works, 1, "works");
  await jump(ASSEMBLY, clean);
  near((await drill()) / quiet.drill, 0.85, "training");
  near((await lasts(SAN_JUAN, SAN_LUIS)) / quiet.west, 1, "it has not begun");
  await jump(RIVADAVIA, clean);
  near((await works()) / quiet.works, 0.85, "works with Rivadavia");
  near((await drill()) / quiet.drill, 1, "training is over");
});

test("In the exodus the raids of the north take half", async (t) => {
  const [x, y] = at(SALTA);
  const store = { levels: new Array(10).fill(0), res: [500, 500, 500, 500] };
  const { jump, play } = await open(t, {
    factions: [2, 3, 3],
    rows: [
      city(SMALL, 0),
      place(101, 1, x + 3, y, store),
      place(102, 2, rule(22, 5, 0) + 3, rule(22, 5, 1), store),
    ],
  });
  await jump(EXODUS, [
    army(0, at(SMALL), [x + 3, y]),
    army(0, at(SMALL), [rule(22, 5, 0) + 3, rule(22, 5, 1)]),
  ]);
  const { reports } = await until(async () => {
    const seen = await play(0, { op: "estado" });
    return (
      seen.reports.filter((r) => r.kind === "batalla").length === 2 && seen
    );
  });
  const [north, south] = [101, 102].map(
    (id) => reports.find((r) => r.place === `Lugar ${id}`).loot
  );
  assert.ok(south[1] > 300, String(south));
  near(north[1] / south[1], 0.5, "wood");
});

test("The first faction gets the customs, and the rest may join against it", async (t) => {
  const { jump, no, play } = await open(t, {
    factions: [2, 3, 1, 3],
    rows: [
      city(CAPITAL, 0),
      city(SMALL, 1, { troops: [40, 0, 0, 0] }),
      city(SAN_JUAN, 2),
      place(101, 3, rule(22, 5, 0) + 3, rule(22, 5, 1)),
    ],
  });
  const gets = async (n, town) => {
    const order = { amount: 1000, give: 1, op: "cambiar", take: 2, town };
    const before = (await play(n, { op: "estado" })).towns[0].res[2];
    return (await play(n, order)).towns[0].res[2] - before;
  };
  const low = [
    ["UPDATE town SET res='[5000,5000,100,5000,100]'", []],
    ["DELETE FROM puntos", []],
    ["INSERT INTO puntos VALUES ('',2,100)", []],
    ["INSERT INTO puntos VALUES ('',3,50)", []],
  ];
  const plain = rule(20, 5) * 1000;
  await jump(TREATY, low);
  near(await gets(0, CAPITAL), plain * 1.2, "the treaty");
  assert.equal(
    (await play(0, { op: "estado" })).restaurador,
    undefined,
    "too early"
  );
  await no(1, { op: "coalicion" }, "Todavía no hay");

  await jump(REIGN + 0.5, low);
  near(await gets(0, CAPITAL), plain * 1.15, "whoever has the customs");
  near(await gets(1, SMALL), plain * 0.85, "whoever pays");
  await jump(BLOCKADE, low);
  near(await gets(1, SMALL), plain * 0.85 * 0.8, "with the blockade");

  assert.deepEqual((await play(1, { op: "estado" })).restaurador, {
    faction: 2,
  });
  await no(0, { op: "coalicion" }, "contra tu facción");
  const attack = {
    kind: "ataque",
    op: "marchar",
    town: SMALL,
    troops: [5, 0, 0],
    x: rule(22, SAN_JUAN, 0),
    y: rule(22, SAN_JUAN, 1),
  };
  await play(2, { op: "coalicion" });
  // One of them alone is still an enemy.
  await play(1, attack);
  const { marcador, restaurador } = await play(1, {
    marcador: true,
    op: "coalicion",
  });
  assert.deepEqual(marcador.restaurador, { coalicion: 2, faction: 2 });
  assert.deepEqual(restaurador.aliados.sort(), ["Persona1", "Persona2"]);
  assert.equal(
    (await play(3, { op: "estado" })).restaurador.aliados,
    undefined,
    "nobody else knows who they are"
  );
  await play(1, { op: "coalicion" });

  // Those of another faction go first now, and the oaths are worth nothing.
  await jump(BLOCKADE, [
    ["UPDATE puntos SET n=200 WHERE faction=1 OR faction=3", []],
    ["UPDATE march SET arrive=arrive+90000000", []],
  ]);
  const later = await play(1, { marcador: true, op: "estado" });
  assert.equal(later.marcador.restaurador.faction, 3);
  assert.equal(later.marcador.restaurador.coalicion, 0);
  assert.equal(later.restaurador.aliados, undefined);
});

test("The Coalition does not fight itself, and people join it in the cities", async (t) => {
  const { jump, play } = await open(t, {
    factions: [2, 3, 1],
    rows: [city(CAPITAL, 0), city(SMALL, 1), city(SAN_JUAN, 2)],
  });
  await jump(BLOCKADE, [
    ["DELETE FROM puntos", []],
    ["INSERT INTO puntos VALUES ('',2,100)", []],
    ["INSERT INTO pacto VALUES ('persona-1',2,1)", []],
    ["INSERT INTO pacto VALUES ('persona-2',2,1)", []],
    army(1, at(SMALL), at(SAN_JUAN)),
    army(1, at(SMALL), at(CAPITAL)),
  ]);
  const { reports, towns } = await until(async () => {
    const seen = await play(1, { op: "estado" });
    return seen.reports.length >= 2 && seen;
  });
  assert.equal(reports.find((r) => r.kind === "protegido").reason, "coalicion");
  const won = towns.find((o) => o.id === CAPITAL);
  assert.ok(won, "they took the capital");
  // Nobody defended it: they all live, and some more come.
  const crowd = [2, 3].map((k) => rule(31, CAPITAL, k));
  const { left } = reports.find((r) => r.kind === "batalla");
  assert.deepEqual(won.troops.slice(0, 2), [
    left[0] + crowd[0],
    left[1] + crowd[1],
  ]);
});

test("Whoever waits at a city that the Coalition takes is told so", async (t) => {
  const { jump, play } = await open(t, {
    factions: [2, 3, 1],
    rows: [city(CAPITAL, 0), city(SMALL, 1), city(SAN_JUAN, 2)],
  });
  await jump(BLOCKADE, [
    ["DELETE FROM puntos", []],
    ["INSERT INTO puntos VALUES ('',2,100)", []],
    ["INSERT INTO pacto VALUES ('persona-1',2,1)", []],
    ["INSERT INTO pacto VALUES ('persona-2',2,1)", []],
    army(1, at(SMALL), at(CAPITAL)),
    // This one means to lead the battle, so it waits.
    ["UPDATE march SET play=1, arrive=arrive-1000", []],
    army(2, at(SAN_JUAN), at(CAPITAL)),
    // And this one gets there when all is over.
    army(1, at(SMALL), at(CAPITAL), [9, 0, 0, 0]),
    ["UPDATE march SET arrive=arrive+2000 WHERE troops LIKE '[9,%'", []],
  ]);
  const { battles, reports } = await until(async () => {
    const seen = await play(1, { op: "estado" });
    const told = seen.reports.filter((r) => r.kind !== "lena");
    return told.length >= 2 && { ...seen, reports: told };
  });
  assert.deepEqual(battles, []);
  assert.deepEqual(
    reports.map((r) => [r.kind, r.reason, r.taken, r.troops[0]]),
    [
      ["protegido", "coalicion", "viaje", 9],
      ["protegido", "coalicion", "espera", 80],
    ]
  );
  const { towns } = await play(2, { op: "estado" });
  assert.ok(towns.some((o) => o.id === CAPITAL));
});

test("After Caseros nobody attacks and the end can be told", async (t) => {
  const { jump, no, play } = await open(t, {
    factions: [2, 3],
    rows: [
      city(CAPITAL, 0, { troops: [40, 0, 0, 0] }),
      city(SMALL, 1),
      place(101, 1, rule(22, 5, 0) + 3, rule(22, 5, 1)),
    ],
  });
  await jump(END + 0.1, [
    ["DELETE FROM puntos", []],
    ["INSERT INTO puntos VALUES ('',2,300)", []],
    ["INSERT INTO puntos VALUES ('persona-0',2,300)", []],
    ["INSERT INTO annal VALUES ('2027-01-01','batalla:sola',7)", []],
    ["INSERT INTO annal VALUES ('2027-01-02','batalla:dirigida',2)", []],
    ["INSERT INTO annal VALUES ('2027-01-02','conquista',1)", []],
    army(0, at(CAPITAL), at(SMALL)),
  ]);
  await no(
    0,
    {
      kind: "ataque",
      op: "marchar",
      town: CAPITAL,
      troops: [5, 0, 0],
      x: rule(22, SMALL, 0),
      y: rule(22, SMALL, 1),
    },
    "La guerra terminó"
  );
  await no(1, { op: "coalicion" }, "La temporada terminó");
  const { marcador, marches } = await until(async () => {
    const seen = await play(0, { marcador: true, op: "estado" });
    return seen.reports.some((r) => r.kind === "paz") && seen;
  });
  assert.equal(marches[0].kind, "vuelta");
  assert.equal(marcador.restaurador, undefined);
  assert.deepEqual(marcador.final, {
    batallas: 9,
    conquistas: 1,
    ganadores: [{ points: 300, user: "Persona0" }],
    pueblos: 1,
  });
});
