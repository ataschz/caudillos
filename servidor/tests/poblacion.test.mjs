import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ledger } from "../../juego/src/poblacion.js";
import { OUTER, PLACES } from "../../reglas/lugares.js";
import { PUB, STALLS } from "../../reglas/negocios.js";
import { past, revised, rules, sameHour, settled, zeal } from "./past.mjs";

const HOUR = 3_600_000;
const PLENTY = [9000, 9000, 9000, 9000, 9000];
const NOBODY = [0, 0, 0, 0, 0];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sum = (list) => list.reduce((a, b) => a + b, 0);
const near = (a, b) => assert.ok(Math.abs(a - b) <= 1, `${a} ${b}`);
const rule = await rules();
/** The usual people, by age and sex, of a place with some soldiers. */
const usual = (people, soldiers = 0) =>
  Array.from({ length: 10 }, (_, g) => rule(126, g, people, soldiers));
const [LADS, MEN] = [5, 7];
/** The same people, with some groups changed. */
const but = (people, changes) => usual(people).map((n, g) => changes[g] ?? n);
/** Puts some people in a town. Nobody else comes until `at` is changed too. */
const settle = (folk, where = "id=1") =>
  `UPDATE town SET people=${sum(folk)}, folk='${JSON.stringify(folk)}', at=${settled()} WHERE ${where}`;

/** Free cells next to each other, so that they live under the same sky. */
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
/** Three works of food, and one of each of the others. */
const LEVELS = [5, 3, 2, 2, 1, 6, 4, 6, 0, 5];
const ROOM = rule(82, 4, 5, 8);
const row = (id, owner, more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: LEVELS,
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: PLENTY,
    rest: 0,
    troops: [10, 4, 2, 1],
    x: cells[id - 1][0],
    y: cells[id - 1][1],
    ...more,
  },
];
const cityRow = (id, city, more = {}) =>
  row(id, 0, {
    city,
    levels: [4, 1, 1, 1, 1, 3, 4, 2, 0, 1],
    owner: null,
    troops: [5, 0, 0, 0],
    x: rule(22, city, 0),
    y: rule(22, city, 1),
    ...more,
  });

async function open(t, rows, haste = 1, factions = [2, 3], more = {}) {
  const world = await past(t, { factions, rows, world: "virreinato-2" });
  const bindings = { DOMINIOS_PRISA: String(haste), ...more };
  let now = await world.alive(bindings);
  /** Changes what is on the disk, once the world has caught up. */
  const edit = async (...queries) => {
    await now.close();
    await world.write(queries.map((q) => (Array.isArray(q) ? q : [q, []])));
    now = await world.alive(bindings);
  };
  const ask = async (order, refused, n = 0) => {
    const { data, status } = await now.play(n, order);
    assert.equal(status, refused ? 409 : 200, JSON.stringify([order, data]));
    if (refused) {
      assert.ok(data.error.includes(refused), data.error);
    }
    return data;
  };
  const look = (n) => ask({ op: "estado" }, undefined, n);
  const wait = async (what) => {
    for (const end = Date.now() + 25_000; Date.now() < end; ) {
      const state = await look();
      if (what(state)) {
        return state;
      }
      await sleep(40);
    }
    return assert.fail(`Waited too long for ${what}`);
  };
  const dump = async () => (await now.ask("respaldo")).data.tables;
  await look();
  return { ask, dump, edit, look, wait };
}
/** The rows of a table of a backup, with the names of their columns. */
const read = (table) =>
  Array.isArray(table)
    ? table
    : table.rows.map((r) =>
        Object.fromEntries(table.columns.map((c, n) => [c, r[n]]))
      );

test("Whoever was here before fills with people and loses nothing", async (t) => {
  const start = Date.now();
  const { edit, look } = await open(t, [
    row(1, 0, { at: start - 2 * HOUR, res: [500, 500, 500, 500, 500] }),
    // More soldiers than men there would be.
    row(2, 0, { troops: [80, 50, 20, 0] }),
    cityRow(3, 5),
    cityRow(4, 3, { owner: "persona-1" }),
  ]);
  const { leva, towns } = await look();
  const [home, camp] = towns;
  assert.equal(leva, 14);
  assert.deepEqual(home.troops, [10, 4, 2, 1, 0]);
  assert.deepEqual(camp.troops, [80, 50, 20, 0, 0]);
  assert.equal(home.room, ROOM);
  assert.equal(home.people, ROOM - 17);
  // The troops were some of its men, and carts take whole families.
  assert.deepEqual(home.folk.slice(0, 10), usual(ROOM - 17, 16));
  assert.equal(camp.folk[MEN], 0);
  for (const town of towns) {
    assert.deepEqual(town.hands, NOBODY);
    assert.ok(town.calm >= start + rule(123) * HOUR);
    assert.equal(sum(town.folk.slice(0, 10)), town.people);
    assert.ok(town.rates[0] >= 0 || town === camp, "Nobody comes to starve");
    assert.equal(town.mouths, sum(town.troops));
  }
  // What it gave while there were no wages is put away as it was.
  const gold = home.res[2] - 500;
  assert.ok(gold >= 2 * home.gives[2] - 1, `${gold}`);
  const [taken] = (await look(1)).towns;
  assert.equal(taken.people, taken.room - 5);

  // It happens only once.
  await edit(settle(usual(33)), "UPDATE town SET calm=5 WHERE id=1");
  const [again] = (await look()).towns;
  assert.deepEqual([again.people, again.calm], [33, 5]);
});

test("The world of yesterday gets ages, and keeps what it made", async (t) => {
  const { edit, look } = await open(t, [
    row(1, 0),
    row(2, 0, { troops: [0, 0, 0, 0] }),
    row(3, 0, { troops: [70, 30, 0, 0] }),
  ]);
  const { gives } = (await look()).towns[0];
  const start = Date.now();
  await edit(
    `UPDATE town SET at=${start - 5 * HOUR}, calm=0, res='[900,900,900,900,900]'`,
    "UPDATE town SET people=60, hands='[6,0,0,0,0]' WHERE id=1",
    "UPDATE town SET people=8 WHERE id=2",
    "UPDATE town SET people=40 WHERE id=3",
    "ALTER TABLE town DROP COLUMN folk",
    "ALTER TABLE town DROP COLUMN barred"
  );
  const { towns } = await look();
  const [home, small, camp] = towns;
  // Two peons a level who were not paid, and half a ration each.
  const spent = (op, army) => sum(army.map((n, i) => n * rule(op, i + 2)));
  const made = (r) => home.res[r] - 900;
  const close = (a, b) => assert.ok(Math.abs(a - b) < 6, `${a} ${b}`);
  close(made(0), 5 * (gives[0] * 1.5 - 30 - spent(7, [10, 4, 2, 1])));
  close(made(1), 5 * gives[1]);
  close(made(2), 5 * (gives[2] - 24 - spent(87, [10, 4, 2, 1])));
  assert.deepEqual(home.hands, [6, 0, 0, 0, 0]);
  assert.deepEqual(home.troops, [10, 4, 2, 1, 0]);
  assert.deepEqual(camp.troops, [70, 30, 0, 0, 0]);
  for (const [n, town] of [home, small, camp].entries()) {
    assert.ok(town.people >= [60, 8, 40][n]);
    assert.ok(town.people + town.mouths <= town.room);
    assert.equal(sum(town.folk.slice(0, 10)), town.people);
    assert.ok(town.calm >= start + rule(123) * HOUR);
    assert.ok(town.rates[0] >= 0 || town === camp);
  }
  // Whoever goes back to the code of yesterday changes only the total.
  await edit("UPDATE town SET people=31 WHERE id=2");
  const [, back] = (await look()).towns;
  assert.deepEqual(back.folk.slice(0, 10), usual(31));
});

test("Soldiers come from the men, and go back to them", async (t) => {
  const { ask, edit, look } = await open(t, [
    row(1, 0, { troops: [0, 0, 0, 0] }),
    row(2, 0, { troops: [0, 0, 0, 0] }),
  ]);
  const start = but(100, { [MEN]: 25 });
  await edit(settle(start));
  const train = (count, refused, what = 2) =>
    ask({ count, op: "entrenar", town: 1, what }, refused);
  await train(26, "podés reclutar 25");
  let [town] = (await train(8)).towns;
  assert.equal(town.people, sum(start) - 8);
  assert.deepEqual([town.folk[MEN], town.mouths], [17, 8]);
  // Families only leave to found another place, from the map.
  await train(1, "expedición", 5);
  await train(18, "podés reclutar 17");
  [town] = (await train(17)).towns;
  assert.equal(town.folk[MEN], 0);
  await train(1, "No quedan hombres");

  // Sending them away does not make room for more: they came from somewhere.
  await edit("DELETE FROM job", "UPDATE town SET troops='[10,5,3,1]'");
  const go = (troops, refused) =>
    ask({ op: "licenciar", town: 1, troops }, refused);
  await go([0, 0, 0], "a quiénes");
  await go([11, 0, 0], "tantas tropas");
  await go([-1, 2, 0], "a quiénes");
  await go([1, 0, 0, 1], "a quiénes");
  [town] = (await go([4, 5, 1])).towns;
  assert.deepEqual([town.folk[MEN], ...town.troops], [10, 6, 0, 2, 1, 0]);
  const [, other] = (await look()).towns;
  await ask({
    hero: false,
    kind: "refuerzo",
    op: "marchar",
    town: 1,
    troops: [6, 0, 2],
    x: other.x,
    y: other.y,
  });
  [town] = (await look()).towns;
  assert.deepEqual([town.folk[MEN], town.mouths], [10, 9]);
});

test("Boys are the last resort, and nobody under fourteen", async (t) => {
  const { ask, dump, edit, look } = await open(t, [
    row(1, 0, { troops: [0, 0, 0, 0] }),
    row(2, 0),
  ]);
  const call = (count, leva, refused, more = {}) =>
    ask(
      { count, leva, op: "entrenar", segura: true, town: 1, what: 2, ...more },
      refused
    );
  await call(1, 14, "Todavía quedan hombres");
  await edit(settle(but(100, { [LADS]: 6, [MEN]: 0 })));
  for (const age of [13, 12, 10, 0, -1, "14", null, 14.5, true, 15]) {
    await call(1, age, "menores de 14");
  }
  await call(1, 14, "solo pueden ir de lanceros", { what: 3 });
  await call(1, 14, "expedición", { what: 5 });
  await call(7, 14, "quedan 6");
  await call(0, 14, "cuántos");
  const faith = async () =>
    read((await dump()).faith ?? []).find((f) => f.owner === "persona-0");
  // Nobody is called unless the caudillo said so twice.
  for (const segura of [undefined, false, null, 1, "true"]) {
    await call(4, 14, "Recargala", { segura });
  }
  const [same] = (await look()).towns;
  assert.deepEqual([same.folk[LADS], same.barred, same.mouths], [6, 0, 0]);
  assert.equal(await faith(), undefined, "A refused order costs nothing");

  const now = Date.now();
  const before = (await look()).towns[0];
  const [town] = (await call(4, 14)).towns;
  assert.equal(town.folk[LADS], 2);
  // Whoever is younger stays at home.
  assert.deepEqual(town.folk.slice(0, 5), before.folk.slice(0, 5));
  assert.equal(town.people, before.people - 4);
  assert.equal(town.mouths, 4);
  assert.ok(town.barred >= now + rule(128) * HOUR);
  assert.equal((await faith()).value, rule(142, 50, 5));
  const { each } = read((await dump()).job).find((j) => j.kind === "tropa");
  const usually = rule(9, 2, 5) * 1000;
  assert.ok(each > 1.5 * usually && each < 2.5 * usually, `${each}`);

  // In two days nobody comes, and after that the place fills again.
  await edit(
    "DELETE FROM job",
    `UPDATE town SET at=${now - 40 * HOUR}, barred=${now + 8 * HOUR} WHERE id=1`
  );
  const [shunned] = (await look()).towns;
  assert.equal(shunned.people, town.people);
  await edit(
    `UPDATE town SET at=${now - 60 * HOUR}, barred=${now - 40 * HOUR} WHERE id=1`
  );
  const [later] = (await look()).towns;
  assert.ok(later.people > town.people);
  assert.ok(later.folk[MEN] > 0 && later.folk[LADS] >= 2);
});

test("People come sooner to whoever has a good name", async (t) => {
  // Two caudillos with the same town, one loved by the Church and one not.
  const { ask, edit, look } = await open(t, [row(1, 0), row(2, 1)]);
  const now = Date.now();
  const few = usual(60, 16);
  const hours = 3;
  const away = `UPDATE town SET at=${now - hours * HOUR}, calm=0, res='${JSON.stringify(PLENTY)}'`;
  await edit(
    settle(few, "id IN (1,2)"),
    away,
    ["INSERT INTO faith VALUES (?,?,?,0,0)", ["persona-0", 100, now]],
    ["INSERT INTO faith VALUES (?,?,?,0,0)", ["persona-1", 0, now]]
  );
  const [loved] = (await look()).towns;
  const [feared] = (await look(1)).towns;
  assert.deepEqual(loved.draw, [rule(134, 0, 100), 0, 0, 0]);
  assert.deepEqual(feared.draw, [rule(134, 0, 0), 0, 0, 0]);
  assert.ok(loved.people > feared.people && feared.people > 60);
  assert.equal(sum(loved.folk.slice(0, 10)), loved.people);

  // Losing that name does not send away those who had come for it.
  const blessed = [
    settle(few),
    `${away} WHERE id=1`,
    ["INSERT OR REPLACE INTO chapel VALUES (1,?,1,0,1)", ["persona-0"]],
  ];
  const [chapel, without] = await sameHour(async () => {
    await edit(...blessed);
    const [before] = (await look()).towns;
    await edit(...blessed);
    const order = { op: "iglesia", que: "quitar", town: 1 };
    return [before, (await ask(order)).towns[0]];
  });
  assert.ok(chapel.draw[1] > 0 && chapel.people > loved.people);
  assert.equal(without.draw[1], 0);
  assert.ok(without.draw[0] < chapel.draw[0]);
  assert.equal(without.people, chapel.people);
});

test("Whoever works is paid, and hired hands get more out of a work", async (t) => {
  const { ask, edit } = await open(t, [
    row(1, 0, {
      levels: [5, 3, 0, 2, 1, 6, 4, 6, 0, 5],
      troops: NOBODY.slice(1),
    }),
  ]);
  const hire = (good, count, refused) =>
    ask({ count, good, op: "conchabar", town: 1 }, refused);
  // Six levels of works ask for three peons each.
  const PEONS = rule(124, 6);
  const DUTY = rule(130);
  const eaten = ({ folk, people }) =>
    (people - sum(folk.slice(0, 4)) * (1 - rule(131))) * rule(88);
  await hire(0, 7, "para 6 conchabados");
  await hire(1, 1, "hace falta una obra");
  await hire(5, 1, "a cuántos");
  await hire(0, -1, "a cuántos");
  let [town] = (await hire(0, 6)).towns;
  assert.deepEqual(town.hands, [6, 0, 0, 0, 0]);
  near(town.rates[0], town.gives[0] * zeal(rule, town) * 1.5 - eaten(town));
  const gold = (place, hired) =>
    place.gives[2] * zeal(rule, place) +
    place.people * DUTY -
    PEONS * rule(87, 0) -
    hired * rule(87, 1);
  near(town.rates[2], gold(town, 6));
  [town] = (await hire(0, 3)).towns;
  near(town.rates[0], town.gives[0] * zeal(rule, town) * 1.25 - eaten(town));
  near(town.rates[2], gold(town, 3));
  // Without spare hands nobody can be hired, and nobody is paid for it.
  const women = (n) => usual(0).map((_, g) => (g === 6 ? n : 0));
  await edit(settle(women(PEONS)), "UPDATE town SET hands='[6,0,0,0,0]'");
  [town] = (await ask({ op: "estado" })).towns;
  near(town.rates[0], town.gives[0] * zeal(rule, town) - eaten(town));
  near(town.rates[2], gold(town, 0));
  // And without those a work needs, everything gives less.
  await edit(settle(women(12)));
  [town] = (await ask({ op: "estado" })).towns;
  assert.ok(town.rates[1] < town.gives[1] * zeal(rule, town));
  near(town.rates[1], town.gives[1] * zeal(rule, town) * rule(85, 12, PEONS));
});

test("The outskirts and the shops ask for fewer, and a full town keeps everybody", async (t) => {
  const engine = await readFile(
    new URL("../../reglas/engine.wasm", import.meta.url)
  );
  const sums = ledger(new WebAssembly.Module(engine));
  const levels = PLACES.map((_, n) => LEVELS[n] ?? 0);
  levels[OUTER[0]] = 4;
  levels[OUTER[2]] = 3;
  levels[STALLS[0]] = 2;
  const works = 8 + 7;
  // As many as there was room for when every level of the houses gave forty.
  const before = 24 + 4 * 40 + 5 * 16 + 2 * works;
  const folk = usual(before - 16, 16);
  const { edit, look } = await open(t, [row(1, 0, { troops: [10, 4, 2, 0] })]);
  await edit(
    settle(folk),
    `UPDATE town SET levels='${JSON.stringify(levels)}', shops='[${PUB},0,0,0]', land='[0,1,2,3,4,4,1,1,0,4,0,2,3,2]'`
  );
  const [town] = (await look()).towns;
  assert.equal(town.room, rule(82, 4, 5, works));
  assert.equal(town.room, before + 12);
  assert.ok(town.people >= sum(folk));
  assert.deepEqual(town.troops, [10, 4, 2, 0, 0]);
  // The browser makes the same sums as the server.
  const told = sums(town);
  assert.equal(told.needed, 3 * 8 + 2 * 7);
  assert.equal(told.clerks, 2);
  for (const [r, n] of told.net.entries()) {
    near(town.rates[r], n);
  }
});

test("Hunger takes some people every hour, and never all of them", async (t) => {
  const start = Date.now();
  // Only gold: there is nothing to eat.
  const bare = {
    levels: [5, 0, 0, 2, 0, 6, 4, 6, 0, 5],
    troops: [0, 0, 0, 0],
  };
  const { edit, look } = await open(t, [row(1, 0, bare), row(2, 0, bare)]);
  const starve = (hours, calm) => [
    settle(usual(200), "id<3"),
    `UPDATE town SET res='[0,900,900,900,900]', at=${start - hours * HOUR}, calm=${calm}`,
  ];
  await edit(...starve(24, start + HOUR));
  assert.equal((await look()).towns[0].people, 200);
  await edit(...starve(24, 0));
  const { reports, towns } = await look();
  const [town] = towns;
  assert.ok(town.people < 200 && town.people > 120, `${town.people}`);
  assert.equal(sum(town.folk.slice(0, 10)), town.people);
  // The youngest and the oldest suffer it the most.
  const [kids, women] = [0, 6].map((g) => town.folk[g] / usual(200)[g]);
  assert.ok(kids < women, `${kids} ${women}`);
  // A single report for each place.
  assert.equal(reports.filter((r) => r.kind === "partida").length, 2);
  await edit(...starve(5000, 0));
  const [last] = (await look()).towns;
  assert.ok(last.people >= rule(120, 0), `${last.people}`);
  for (const n of last.folk.slice(0, 10)) {
    assert.ok(Number.isInteger(n) && n >= 0);
  }
});

test("An army that cannot be paid goes home, and it is told once", async (t) => {
  // An hour of this world is three seconds, and a report counts for a day.
  const HASTE = 1200;
  const BEAT = HOUR / HASTE;
  const { dump, edit, look } = await open(
    t,
    [row(1, 0, { troops: [80, 60, 60, 1] }), row(2, 0)],
    HASTE
  );
  const armed = ({ towns: [{ troops }] }) => sum(troops.slice(0, 3));
  // In the days of grace everybody stays, even with an empty chest.
  await edit(
    `UPDATE town SET res='[0,0,0,0,0]', at=${Date.now() - 5 * BEAT} WHERE id=1`
  );
  assert.deepEqual((await look()).towns[0].troops, [80, 60, 60, 1, 0]);
  await edit(
    `UPDATE town SET calm=0, res='[0,0,0,0,0]', at=${Date.now() - 2 * BEAT}`
  );
  const some = armed(await look());
  assert.ok(some > 150 && some < 200, `${some}`);
  await edit(`UPDATE town SET at=${Date.now() - 100 * BEAT} WHERE id=1`);
  const state = await look();
  const [town, calm] = state.towns;
  const left = armed(state);
  assert.ok(left > 0 && left < some, `${left}`);
  // The carts are of those who are leaving to settle somewhere else.
  assert.equal(town.troops[3], 1);
  assert.deepEqual(calm.troops, [10, 4, 2, 1, 0]);
  // Besides those about the firewood and the mines, for whoever comes from an
  // old world.
  const told = read((await dump()).report)
    .map(({ data }) => (typeof data === "string" ? JSON.parse(data) : data))
    .filter(({ kind }) => !["lena", "mina"].includes(kind));
  assert.equal(told.length, 1);
  assert.deepEqual([told[0].kind, told[0].place], ["partida", "Pueblo 1"]);
  assert.equal(sum(told[0].gone), 200 - left);
  assert.ok(told[0].dead > 0, "And hunger is told in the same report");
  assert.equal(state.reports[0].kind, "partida");
  // There is no longer a way of feeding an army with nothing. A child who
  // grows up may eat a little more than what comes in, until the next hour.
  assert.ok(town.rates[0] > -rule(88) && town.rates[2] >= 0);
});

test("Newcomers keep their people while they are protected", async (t) => {
  const { edit, look } = await open(t, [
    row(1, 0, { troops: [80, 60, 60, 0] }),
  ]);
  const now = Date.now();
  await edit(
    `UPDATE player SET shield=${now + HOUR}`,
    `UPDATE town SET calm=0, res='[0,0,0,0,0]', at=${now - 30 * HOUR}`
  );
  assert.deepEqual((await look()).towns[0].troops, [80, 60, 60, 0, 0]);
});

test("It does not matter how many times somebody looks", async (t) => {
  const same = { troops: [60, 50, 40, 0] };
  // Same province and the same duration for both pits, including local variation.
  const pair = [
    [72, 84],
    [76, 88],
  ];
  for (const n of [3, 4]) {
    assert.equal(rule(397, ...pair[0], n), rule(397, ...pair[1], n));
  }
  // One each, because the second of somebody is less loyal.
  const { ask, edit, look } = await open(
    t,
    pair.map(([x, y], i) => row(i + 1, i, { ...same, x, y })),
    1,
    [2, 2],
    // With its loyalty, which changes what it gives by the hour.
    revised(30)
  );
  await edit(
    settle(usual(120, 150), "id<3"),
    `UPDATE town SET at=${Date.now()}, calm=0, hands='[6,0,4,0,0]', res='[900,900,900,900,900]'`
  );
  // Ten days: one of them is touched every so often and the other never.
  const touch = async () =>
    (await ask({ count: 6, good: 0, op: "conchabar", town: 1 })).towns;
  await touch();
  await edit(`UPDATE town SET at=at-${230 * HOUR} WHERE id=2`);
  // Giving orders is looking after it, so that is undone: nobody did it in ten
  // days, in either of them.
  let gone = 0;
  for (const hours of [1, 47, 5, 90, 60, 27]) {
    gone += hours;
    await edit(
      `UPDATE town SET at=at-${hours * HOUR}, mood=json_set(mood,'$.tended',at-${gone * HOUR}) WHERE id=1`
    );
    await touch();
  }
  const [busy] = await touch();
  const [quiet] = (await look(1)).towns;
  // Between one look and the other a pit gives a few millionths less.
  for (const [r, amount] of busy.gives.entries()) {
    assert.ok(Math.abs(amount - quiet.gives[r]) < 1e-3);
  }
  assert.ok(sum(quiet.troops) < 150);
  assert.ok(Math.abs(sum(busy.troops) - sum(quiet.troops)) <= 2);
  assert.ok(Math.abs(busy.people - quiet.people) <= 2);
  for (const [r, n] of busy.res.entries()) {
    assert.ok(Math.abs(n - quiet.res[r]) <= 0.02 * quiet.res[r] + 20);
  }
  for (let g = 0; g < 10; g++) {
    assert.ok(Math.abs(busy.folk[g] - quiet.folk[g]) <= 2);
  }
});

test("A city that falls has half its people and hires nobody", async (t) => {
  const { ask, edit, wait } = await open(
    t,
    [row(1, 0, { troops: [0, 0, 90, 0] }), cityRow(2, 6)],
    3000
  );
  const [x, y] = [rule(22, 6, 0), rule(22, 6, 1)];
  await edit(
    "UPDATE town SET troops='[1,0,0,0]', people=200, hands='[1,1,1,1,0]' WHERE id=2",
    // Enough of them to go around the rivers.
    `UPDATE town SET herd='{"horses":90,"mares":0,"mules":60,"owed":[0,0,0,0],"plan":[2,1,1]}' WHERE id=1`
  );
  await ask({
    hero: false,
    kind: "ataque",
    op: "marchar",
    town: 1,
    troops: [0, 0, 90],
    x,
    y,
  });
  const { towns } = await wait((s) => s.towns.length === 2);
  const city = towns.find((c) => c.city);
  assert.deepEqual(city.hands, NOBODY);
  near(city.people, city.room / 2);
  assert.equal(sum(city.folk.slice(0, 10)), city.people);
});

test("Two works go on at once, and two levels of the same in order", async (t) => {
  const { ask, edit, look } = await open(t, [row(1, 0), row(2, 0)], 50);
  const works = async (n = 0) => (await look()).towns[n].jobs;
  const build = (what, refused) =>
    ask({ op: "construir", town: 1, what }, refused);
  await build(0);
  await build(1);
  const [farm, mill] = await works();
  assert.ok(mill.start < farm.done);
  assert.equal(mill.done, mill.start + mill.each);
  await build(2, "dos obras");

  // Each one takes the level where the other leaves it.
  await edit("DELETE FROM job");
  await build(0);
  await build(0);
  const [first, second] = await works();
  assert.equal(second.start, first.done);
  assert.ok(second.each > first.each);

  // Those that were waiting for another one stop doing so, and just those.
  const queued = (town, what, start) => [
    "INSERT INTO job (town,kind,what,qty,start,each,done) VALUES (?,'obra',?,1,?,?,?)",
    [town, what, start, HOUR, start + HOUR],
  ];
  const soon = Date.now() + HOUR;
  await edit(
    "DELETE FROM job",
    queued(1, 0, soon - HOUR),
    queued(1, 1, soon),
    queued(2, 0, soon - HOUR),
    queued(2, 0, soon)
  );
  const [, moved] = await works();
  assert.ok(moved.start < soon && moved.done === moved.start + HOUR);
  const [, kept] = await works(1);
  assert.equal(kept.start, soon);
});
