import assert from "node:assert/strict";
import test from "node:test";
import { PLACES } from "../../reglas/lugares.js";
import { past, rules } from "./past.mjs";

const WORLD = "virreinato-2";
const rule = await rules();
const [FARM, SAW, HOUSES] = [1, 2, 6];
const START = [6, 4, 4, 4, 9, 9, 6, 4, 0, 4];
const RICH = new Array(5).fill(20_000);
const HOUR = 3_600_000;

function meadows() {
  const found = [];
  for (let y = 60; y < 180; y += 4) {
    for (let x = 40; x < 100; x += 4) {
      if (rule(24, x, y)) {
        found.push([x, y]);
      }
    }
  }
  return [found[0], found[2]];
}
/** Two towns of the same caudillo, with enough of everything. */
async function pair(t) {
  const { alive, write } = await past(t, {
    factions: [2],
    rows: meadows().map(([x, y], n) => [
      "town",
      {
        at: Date.now(),
        city: 0,
        id: n + 1,
        levels: START,
        name: ["Posta", "Tala"][n],
        owner: "persona-0",
        res: RICH.slice(0, 4),
        rest: 0,
        troops: [9, 0, 0, 0],
        x,
        y,
      },
    ]),
    world: WORLD,
  });
  let world = await alive();
  await world.play(0, { op: "estado" });
  const later = async (...queries) => {
    await world.close();
    await write(queries);
    world = await alive();
  };
  const levels = PLACES.map((_, n) => START[n] ?? 0);
  await later([
    "UPDATE town SET levels=?, res=?",
    [JSON.stringify(levels), JSON.stringify(RICH)],
  ]);
  const ask = async (order) => {
    const { data, status } = await world.play(0, order);
    assert.equal(status, 200, data.error);
    return data;
  };
  return { ask, later, log: () => ask({ op: "estado", registro: true }) };
}
const near = (a, b, slack, text) =>
  assert.ok(Math.abs(a - b) <= slack, `${text}: ${a} ${b}`);

test("What begins and ends is kept, with its hours and its town", async (t) => {
  const { ask, later, log } = await pair(t);
  const began = Date.now();
  await ask({ op: "construir", town: 1, what: FARM });
  await ask({ op: "construir", town: 2, what: SAW });
  await ask({ count: 3, op: "entrenar", town: 1, what: 2 });
  // It only travels when somebody opens the window, and it is not news.
  const plain = await ask({ op: "estado" });
  assert.equal(plain.registro, undefined);
  assert.ok(plain.reports.every((r) => r.kind !== "registro"));
  let { registro, towns } = await log();
  assert.equal(registro.length, 3);
  const [soldiers, saw, farm] = registro;
  assert.deepEqual(
    [farm.type, farm.what, farm.level, farm.place, farm.town, farm.name],
    ["obra", FARM, 5, "Posta", 1, "Chacra"]
  );
  assert.deepEqual([saw.place, saw.town], ["Tala", 2]);
  assert.deepEqual([soldiers.type, soldiers.qty], ["tropa", 3]);
  assert.ok(registro.every((e) => e.end === undefined));
  near(farm.start, began, 20_000, "When it began");
  assert.deepEqual(
    towns.flatMap((o) => o.jobs.map((j) => j.id)).sort(),
    registro.map((e) => e.id).sort()
  );

  // Nobody was looking when they ended.
  const done = Date.now() - 1000;
  await later(
    [
      "UPDATE job SET start=?1-each, done=?1 WHERE kind='obra' AND town=1",
      [done],
    ],
    ["UPDATE job SET each=100, done=? WHERE kind='tropa'", [done]]
  );
  ({ registro, towns } = await log());
  assert.equal(registro.length, 3);
  const after = Object.fromEntries(registro.map((e) => [e.id, e]));
  assert.equal(after[farm.id].end, done);
  assert.equal(after[farm.id].start, farm.start);
  assert.equal(after[farm.id].cut, undefined);
  assert.equal(after[soldiers.id].end, done + 200);
  assert.equal(after[soldiers.id].qty, 3, "How many were asked for");
  assert.equal(after[saw.id].end, undefined);
  assert.equal(towns.find((o) => o.id === 1).jobs.length, 0);
});

test("The one that waited is kept when it begins by itself", async (t) => {
  const { ask, later, log } = await pair(t);
  await ask({ op: "construir", town: 1, what: FARM });
  await ask({ op: "construir", town: 1, what: SAW });
  await ask({ espera: true, op: "construir", town: 1, what: HOUSES });
  assert.equal((await log()).registro.length, 2);
  const done = Date.now() - HOUR / 2;
  await later([
    "UPDATE job SET start=?1-each, done=?1 WHERE what=?2",
    [done, FARM],
  ]);
  const [houses] = (await log()).registro;
  assert.deepEqual([houses.what, houses.sola, houses.start], [HOUSES, 1, done]);
});

test("Marches are kept, also those that turn round", async (t) => {
  const { ask, later, log } = await pair(t);
  const [, there] = (await ask({ op: "estado" })).towns;
  const send = () =>
    ask({
      kind: "refuerzo",
      op: "marchar",
      town: 1,
      troops: [2, 0, 0],
      x: there.x,
      y: there.y,
    });
  const [first] = (await send()).marches;
  let [entry] = (await log()).registro;
  assert.deepEqual(
    [entry.group, entry.type, entry.place, entry.to, entry.troops.slice(0, 3)],
    ["march", "refuerzo", "Posta", "Tala", [2, 0, 0]]
  );
  assert.equal(entry.x, undefined);
  const arrive = Date.now() - 1000;
  await later(["UPDATE march SET arrive=? WHERE id=?", [arrive, first.id]]);
  [entry] = (await log()).registro;
  assert.deepEqual([entry.end, entry.cut], [arrive, undefined]);

  const [second] = (await send()).marches;
  await new Promise((done) => setTimeout(done, 50));
  await ask({ march: second.id, op: "volver" });
  const { registro } = await log();
  const turned = registro.find((e) => e.id === second.id);
  assert.equal(turned.cut, true);
  near(turned.end, Date.now(), 20_000, "When it turned");
  assert.equal(registro[0].type, "vuelta");
});

test("The log does not push out the reports, nor marches the works", async (t) => {
  const { ask, later, log } = await pair(t);
  const news = (n) => [
    "INSERT INTO report (owner,at,data,seen) VALUES ('persona-0',?,?,0)",
    [n, JSON.stringify({ kind: "refuerzo", place: `Lugar ${n}` })],
  ];
  const old = (group, n) => [
    "INSERT INTO report (owner,at,data,seen) VALUES ('persona-0',?,?,1)",
    [
      n,
      JSON.stringify({
        end: n,
        group,
        id: 9000 + n,
        kind: "registro",
        type: group === "work" ? "tropa" : "vuelta",
      }),
    ],
  ];
  const many = (n, each) => Array.from({ length: n }, (_, k) => each(k + 1));
  await later(
    ...many(38, news),
    ...many(40, (n) => old("work", n)),
    ...many(30, (n) => old("march", n))
  );
  const before = (await ask({ op: "estado" })).reports.length;
  await ask({ op: "construir", town: 1, what: FARM });
  await ask({ count: 1, op: "entrenar", town: 1, what: 2 });
  const { registro, reports } = await log();
  assert.equal(reports.length, before);
  assert.equal(registro.filter((e) => e.group === "work").length, 40);
  assert.equal(registro.filter((e) => e.group === "march").length, 30);
  assert.equal(registro[0].type, "tropa");
});

test("What began before there was a log is kept when it ends", async (t) => {
  const { ask, later, log } = await pair(t);
  await ask({ op: "construir", town: 1, what: FARM });
  await ask({ count: 2, op: "entrenar", town: 1, what: 2 });
  const done = Date.now() - 1000;
  await later(
    ["DELETE FROM report WHERE data->>'kind'='registro'", []],
    ["UPDATE job SET each=100, start=?1-100, done=?1", [done]]
  );
  const { registro } = await log();
  const [soldiers, farm] = ["tropa", "obra"].map((type) =>
    registro.find((e) => e.type === type)
  );
  assert.deepEqual(
    [farm.start, farm.end, farm.level, farm.name],
    [done - 100, done, 5, "Chacra"]
  );
  // How many there were is not known any more, so it is not said.
  assert.deepEqual([soldiers.qty, soldiers.start], [undefined, undefined]);
  assert.equal(soldiers.end, done + 100);
});
