import assert from "node:assert/strict";
import test from "node:test";
import { past, rules, ways } from "./past.mjs";

const HOUR = 3_600_000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sum = (list) => list.reduce((a, b) => a + b, 0);
const rule = await rules();
const way = await ways();
const eats = (troops) => sum(troops.map((n, i) => n * rule(7, i + 2)));
/** Nobody but grown men, so that nobody is born while the test goes on. */
const men = (n) => [0, 0, 0, 0, 0, 0, 0, n, 0, 0, ...new Array(10).fill(0)];

const HOME = [rule(22, 1, 0) - 8, rule(22, 1, 1)];
/** A free cell so many cells away, on land. */
function spot(far, fits = (x, y) => rule(24, x, y)) {
  for (let n = far; n < far + 30; n++) {
    for (let y = HOME[1] - n; y <= HOME[1] + n; y++) {
      for (const x of [HOME[0] - n, HOME[0] + n]) {
        const near = Math.max(Math.abs(x - HOME[0]), Math.abs(y - HOME[1]));
        if (near === n && fits(x, y)) {
          return [x, y];
        }
      }
    }
  }
  return assert.fail("There is no room");
}
const camp = (far, level) => spot(far, (x, y) => rule(15, x, y) === level);
const NEAR = camp(3, 1);
const FAR = camp(38, 3);

const town = (id, owner, [x, y], troops) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [8, 1, 1, 1, 1, 9, 9, 0, 0, 0],
    name: `Pueblo ${id}`,
    owner: owner === null ? null : `persona-${owner}`,
    res: new Array(5).fill(9000),
    rest: 0,
    troops,
    x,
    y,
  },
];

async function open(t, { haste = 60, rows = [], troops = [50, 20, 10, 0] }) {
  const { alive, write } = await past(t, {
    factions: [2, 3],
    rows: [town(1, 0, HOME, troops), ...rows],
    world: "virreinato-2",
  });
  let world = await alive({ DOMINIOS_PRISA: String(haste) });
  const ask = async (order, refused, n = 0) => {
    const { data, status } = await world.play(n, order);
    assert.equal(status, refused ? 409 : 200, JSON.stringify([order, data]));
    if (refused) {
      assert.ok(data.error.includes(refused), data.error);
    }
    return data;
  };
  const look = (n = 0) => ask({ mapa: true, op: "estado" }, "", n);
  const edit = async (...queries) => {
    await world.close();
    const found = await write(
      queries.map((q) => (Array.isArray(q) ? q : [q, []]))
    );
    world = await alive({ DOMINIOS_PRISA: String(haste) });
    return found;
  };
  await look();
  await edit([
    "UPDATE town SET herd=json_set(herd,'$.mules',40), people=60, folk=?, barred=?, calm=? WHERE owner IS NOT NULL",
    [JSON.stringify(men(60)), Date.now() + 9e9, Date.now() + 9e9],
  ]);
  /** Those who are on the way get there now, having walked all of it. */
  const hurry = () => {
    const now = Date.now();
    return edit(
      `UPDATE march SET depart=${now}-(arrive-depart), arrive=${now + 20}`
    );
  };
  const wait = async (what, n = 0) => {
    for (const end = Date.now() + 20_000; Date.now() < end; ) {
      const state = await look(n);
      const found = what(state);
      if (found) {
        return state;
      }
      await sleep(60);
    }
    return assert.fail(`Never ${what}`);
  };
  return { ask, edit, hurry, look, wait };
}
const go = ([x, y], troops, more = {}) => ({
  hero: false,
  kind: "ataque",
  op: "marchar",
  play: false,
  town: 1,
  troops,
  x,
  y,
  ...more,
});
const slowest = (troops) =>
  Math.max(...troops.flatMap((n, i) => (n ? [rule(12, i + 2, 2, 0)] : [])));
/** What the rules say that a trip takes to eat, before what is extra. */
function needs(to, troops) {
  const hours = (2 * way(HOME, to).cost * slowest(troops)) / 3600;
  const food = rule(290, eats(troops), hours);
  return { food, hours, mules: rule(291, food, eats(troops), hours) };
}

test("Close by they go with what they have on them, even with nothing in store", async (t) => {
  const { ask, edit, hurry, wait } = await open(t, {});
  await edit(
    "UPDATE town SET herd=json_set(herd,'$.mules',0), res='[0,0,0,0,0]'"
  );
  assert.ok(needs(NEAR, [20, 0, 0]).hours < rule(292));
  let state = await ask(go(NEAR, [20, 0, 0]));
  const [march] = state.marches;
  assert.equal(march.viveres, undefined);
  // Their town goes on feeding them.
  assert.equal(state.towns[0].rations, eats([20]));
  await hurry();
  state = await wait((s) => s.reports.length);
  const [report] = state.reports;
  assert.equal(report.won, true);
  // Three outlaws: one is alive, and comes if somebody left a place for them.
  assert.equal(report.yielded, 1);
  assert.equal(report.guests, Math.min(1, 20 - sum(report.left)));
});

test("Far away they load food and mules, and what is left comes back", async (t) => {
  const { ask, edit, hurry, look, wait } = await open(t, {});
  const troops = [50, 20, 10];
  const { food, mules } = needs(FAR, troops);
  assert.ok(mules > 2 && food > 400);
  await edit(`UPDATE town SET herd=json_set(herd,'$.mules',${mules - 1})`);
  await ask(go(FAR, troops), "Te falta una mula");
  await edit(
    `UPDATE town SET herd=json_set(herd,'$.mules',${mules + 5}), res='[${food - 90},0,0,0,0]'`
  );
  await ask(go(FAR, troops), `Necesitan ${food} de alimento`);
  // Nothing was taken by an order that did not go through.
  let state = await look();
  assert.equal(state.towns[0].herd.mules, mules + 5);
  assert.deepEqual(state.towns[0].troops, [50, 20, 10, 0, 0]);

  await edit("UPDATE town SET res='[5000,0,5000,0,0]'");
  const before = await look();
  state = await ask(go(FAR, troops));
  let [here] = state.towns;
  const [march] = state.marches;
  assert.equal(here.herd.mules, 5);
  assert.equal(march.viveres.food, food);
  assert.equal(march.viveres.mules, mules);
  assert.equal(march.viveres.each, eats(troops));
  assert.ok(Math.abs(before.towns[0].res[0] - food - here.res[0]) < 5);
  // They are not fed twice, and are still paid and have their place.
  assert.equal(here.rations, 0);
  assert.equal(before.towns[0].mouths, here.mouths);
  assert.ok(here.wages > 0);

  // They get there with half of it, and a little more.
  await hurry();
  state = await wait((s) => s.reports.length);
  const [report] = state.reports;
  assert.equal(report.won, true);
  assert.equal(report.yielded, rule(293, 17));
  assert.ok(report.guests > 0 && report.guests <= report.yielded);
  const [back] = state.marches;
  assert.equal(back.kind, "vuelta");
  assert.equal(back.viveres.mules, mules);
  assert.equal(back.viveres.guests, report.guests);
  const half = food - (eats(troops) * needs(FAR, troops).hours) / 2;
  assert.ok(Math.abs(back.viveres.food - half) < 3, "half of the way");
  assert.equal(
    back.viveres.each,
    eats([...report.left, 0]) + 2 * report.guests
  );
  const hours = ((back.arrive - back.depart) * 60) / HOUR;
  assert.ok(back.viveres.food >= back.viveres.each * hours);
  const left = back.viveres.food - back.viveres.each * hours;
  assert.ok(Math.abs(report.surplus - left) < 3);

  // And then it is all put away, once, and whoever came stays.
  await edit("UPDATE town SET res='[0,0,9000,0,0]'");
  const { people } = (await look()).towns[0];
  await hurry();
  state = await wait((s) => !s.marches.length);
  [here] = state.towns;
  assert.equal(here.herd.mules, mules + 5);
  assert.equal(here.people, people + report.guests);
  assert.deepEqual(here.troops.slice(0, 3), report.left);
  const got = here.res[0] - report.loot[0];
  assert.ok(got > left - 60 && got < left + 60, `${got} of ${left}`);
});

test("Taking more to eat leaves room for more people", async (t) => {
  const { ask, look } = await open(t, {});
  const troops = [40, 0, 0];
  const { food, hours } = needs(FAR, troops);
  const extra = rule(290, 2 * rule(294, 40), hours / 2);
  const state = await ask(go(FAR, troops, { demas: true }));
  assert.equal(state.marches[0].viveres.food, food + extra);
  // Whoever turns round comes back with what they did not eat.
  await ask({ march: state.marches[0].id, op: "volver" });
  const [back] = (await look()).marches;
  assert.ok(back.viveres.food > food + extra - 5);
  assert.equal(back.viveres.mules, state.marches[0].viveres.mules);
});

test("Nobody is sent farther than their food goes", async (t) => {
  const { ask, edit } = await open(t, {});
  const posta = [8, 1, 1, 1, 1, 9, 9, ...new Array(9).fill(0), 3];
  await edit(["UPDATE town SET levels=?, riders=3", [JSON.stringify(posta)]]);
  const beyond = camp(70, 1);
  const turn = (march, [x, y]) => ({ march, op: "desviar", x, y });
  let state = await ask(go(NEAR, [5, 0, 0]));
  await edit(`UPDATE march SET arrive=arrive+${HOUR}`);
  await ask(turn(state.marches[0].id, FAR), "Salieron con lo puesto");
  state = await ask(go(FAR, [10, 0, 0]));
  const { id } = state.marches.find((m) => m.viveres);
  await ask(turn(id, beyond), "No les alcanza la comida");
  await ask(turn(id, NEAR));
});

test("If nobody comes back, what they had is for whoever stood up to them", async (t) => {
  const there = spot(38);
  // Another town of theirs, from where they see whom they attack.
  const close = spot(
    34,
    (x, y) =>
      rule(24, x, y) && Math.abs(x - there[0]) + Math.abs(y - there[1]) < 9
  );
  const { ask, edit, hurry, wait } = await open(t, {
    rows: [town(2, 1, there, [60, 60, 20, 0]), town(3, 0, close, [0, 0, 0, 0])],
  });
  await edit(
    "UPDATE town SET herd=json_set(herd,'$.mules',0), res='[0,0,9000,0,0]' WHERE id=2"
  );
  await ask({ mapa: true, op: "estado" });
  const troops = [9, 9, 0];
  const { food, mules } = needs(there, troops);
  const sent = await ask(go(there, troops));
  // Whoever waits for them does not know what they carry.
  const foe = await ask({ mapa: true, op: "estado" }, "", 1);
  assert.equal(foe.threats.length, 1);
  assert.ok(!JSON.stringify(foe).includes("viveres"));
  assert.equal(sent.marches[0].viveres.food, food);
  await hurry();
  const state = await wait((s) => s.reports.length, 1);
  const [report] = state.reports;
  assert.deepEqual([report.won, report.side], [true, 1]);
  assert.ok(report.dropped.food > food / 2 - 3 && report.dropped.food < food);
  assert.equal(report.dropped.mules, mules);
  assert.equal(state.towns[0].herd.mules, mules);
  assert.equal(
    (await wait((s) => !s.marches.length)).towns[0].herd.mules,
    40 - mules
  );
});

test("Those who were already on their way go on as they left", async (t) => {
  const { ask, edit, hurry, look, wait } = await open(t, {});
  await ask(go(FAR, [50, 20, 10]));
  await edit(
    "UPDATE march SET trip=json_remove(trip,'$.food','$.mules')",
    "UPDATE town SET herd=json_set(herd,'$.mules',0), res='[3000,0,9000,0,0]'"
  );
  let state = await look();
  assert.equal(state.towns[0].rations, eats([50, 20, 10]));
  await hurry();
  state = await wait((s) => s.reports.length);
  const [report] = state.reports;
  assert.deepEqual([report.yielded, report.surplus], [undefined, undefined]);
  // Some of the fallen may be in bed by now, and they eat as well.
  const [beds] = await edit("SELECT troops FROM herido");
  const abed = beds.map(({ troops }) => JSON.parse(troops));
  assert.equal(sum(abed.flat()), report.hurt?.n ?? 0);
  assert.equal(
    state.towns[0].rations,
    eats([...report.left, 0]) + sum(abed.map(eats))
  );
  await hurry();
  state = await wait((s) => !s.marches.length);
  assert.deepEqual(state.towns[0].troops.slice(0, 3), report.left);
  assert.equal(state.towns[0].herd.mules, 0);
});

test("With their home lost, the army and its load go to another town", async (t) => {
  const other = spot(6);
  const { ask, edit, hurry, wait } = await open(t, {
    rows: [town(2, 0, other, [0, 0, 0, 0])],
  });
  const { mules } = needs(FAR, [30, 0, 0]);
  await ask(go(FAR, [30, 0, 0]));
  await edit("UPDATE town SET owner='persona-1' WHERE id=1");
  await hurry();
  await wait((s) => s.reports.length);
  await hurry();
  const state = await wait((s) => !s.marches.length);
  assert.equal(state.towns.length, 1);
  assert.equal(state.towns[0].herd.mules, 40 + mules);
});

test("In the hasty world the same trip takes the same food", async (t) => {
  const { ask } = await open(t, { haste: 2 });
  const { food, mules } = needs(FAR, [30, 0, 10]);
  const { marches } = await ask(go(FAR, [30, 0, 10]));
  assert.deepEqual(
    [marches[0].viveres.food, marches[0].viveres.mules],
    [food, mules]
  );
});
