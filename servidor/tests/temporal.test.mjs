import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { pathfinder } from "../../juego/src/caminos.js";
import { bogged, mud as shown } from "../../juego/src/temporal.js";
import { past, revised, rules, ways } from "./past.mjs";

const HASTE = 10;
const HOUR = 3_600_000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sum = (list) => list.reduce((a, b) => a + b, 0);
const rule = await rules();
const way = await ways();
const eats = (troops) => sum(troops.map((n, i) => n * rule(7, i + 2)));
const men = (n) => [0, 0, 0, 0, 0, 0, 0, n, 0, 0, ...new Array(10).fill(0)];
const land = ([x, y]) => rule(13, x, y) % 32;

const HOME = [rule(22, 1, 0) - 8, rule(22, 1, 1)];
/** An outlaw camp so many cells away or a little more. */
function camp(far, level) {
  for (let n = far; n < far + 30; n++) {
    for (let y = HOME[1] - n; y <= HOME[1] + n; y++) {
      for (const x of [HOME[0] - n, HOME[0] + n]) {
        if (Math.abs(y - HOME[1]) <= n && rule(15, x, y) === level) {
          return [x, y];
        }
      }
    }
  }
  return assert.fail("There is no camp");
}
const NEAR = camp(3, 1);
const FAR = camp(38, 3);

/** By how much a trip takes longer with a storm over the land of the town, on
 * foot or as everybody went until the revision. */
function mud(to, kind, who = 1) {
  const { cells, cost } = way(HOME, to, [], who);
  // What each step costs is what is left without it.
  const spent = cells.map((c) => cost - way(c, to, [], who).cost);
  const under = sum(
    cells.map((c, n) =>
      land(c) === land(HOME) ? spent[n] - (spent[n - 1] ?? 0) : 0
    )
  );
  const fords = cells.filter(
    (c, n) =>
      n &&
      land(c) === land(HOME) &&
      (who === 1
        ? rule(601, ...cells[n - 1], ...c) === 1
        : rule(52, ...c, 1) === 2)
  ).length;
  return rule(485, kind, cost, under, fords);
}

async function open(t, env = revised(0.0003)) {
  const how = { ...env, DOMINIOS_PRISA: String(HASTE) };
  const { alive, write } = await past(t, {
    factions: [2],
    rows: [
      [
        "town",
        {
          at: Date.now(),
          city: 0,
          id: 1,
          levels: [8, 1, 1, 1, 1, 9, 9, 0, 0, 0],
          name: "Pueblo 1",
          owner: "persona-0",
          res: new Array(5).fill(9000),
          rest: 0,
          troops: [50, 20, 10, 0],
          x: HOME[0],
          y: HOME[1],
        },
      ],
    ],
    world: "virreinato-2",
  });
  let world = await alive(how);
  const ask = async (order) => {
    const { data, status } = await world.play(0, order);
    assert.equal(status, 200, JSON.stringify([order, data]));
    return data;
  };
  const look = () => ask({ mapa: true, op: "estado" });
  const edit = async (...queries) => {
    await world.close();
    await write(queries.map((q) => (Array.isArray(q) ? q : [q, []])));
    world = await alive(how);
  };
  await look();
  await edit([
    "UPDATE town SET herd=json_set(herd,'$.mules',40), people=60, folk=?, barred=?, calm=?",
    [JSON.stringify(men(60)), Date.now() + 9e9, Date.now() + 9e9],
  ]);
  const now = Date.now();
  const storm = () =>
    edit([
      "INSERT INTO happening (kind,owner,town,province,x,y,level,terms,since,until) VALUES ('temporal','',0,?,0,0,0,'[0,0,0,0]',?,?)",
      [land(HOME), now, now + HOUR],
    ]);
  const hurry = () => {
    const at = Date.now();
    return edit(`UPDATE march SET depart=${at}-(arrive-depart), arrive=${at}`);
  };
  const wait = async (what) => {
    for (const end = Date.now() + 20_000; Date.now() < end; ) {
      const state = await look();
      if (what(state)) {
        return state;
      }
      await sleep(60);
    }
    return assert.fail(`Never ${what}`);
  };
  return { ask, edit, hurry, look, storm, wait };
}
const go = ([x, y], troops) => ({
  hero: false,
  kind: "ataque",
  op: "marchar",
  play: false,
  town: 1,
  troops,
  x,
  y,
});
const lasts = ({ arrive, depart }) => arrive - depart;
const newest = ({ marches }) => marches.reduce((a, b) => (a.id > b.id ? a : b));
const close = (a, b, by = 2) =>
  assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);

/** With the rivers, and as it was until then. */
const DAYS = [
  ["", undefined, 1],
  [" before the revision", {}, 3],
];
for (const [when, env, who] of DAYS) {
  test(`Whoever sets out in a storm takes longer, and nobody else${when}`, async (t) => {
    const { ask, hurry, look, storm, wait } = await open(t, env);
    const dry = {};
    for (const [name, order] of [
      ["foot", go(NEAR, [0, 15, 0])],
      ["mounted", go(NEAR, [0, 0, 4])],
    ]) {
      dry[name] = newest(await ask(order));
    }
    await storm();
    let state = await look();
    assert.equal(state.towns[0].storm > Date.now(), true);
    assert.equal(state.map.storm.province, land(HOME));
    // Those who had already left get there when they were going to.
    for (const march of Object.values(dry)) {
      const same = state.marches.find((m) => m.id === march.id);
      assert.equal(same.arrive, march.arrive);
    }
    const wet = newest(await ask(go(NEAR, [0, 15, 0])));
    const ridden = newest(await ask(go(NEAR, [0, 0, 4])));
    const slow = mud(NEAR, 3, who);
    assert.ok(slow > 1.05 && slow <= 1.25, `${slow}`);
    close(lasts(wet), lasts(dry.foot) * slow);
    // Horses mind it less.
    assert.ok(mud(NEAR, 4, who) < slow);
    close(lasts(ridden), lasts(dry.mounted) * mud(NEAR, 4, who));
    // The way home is as long as ever.
    await hurry();
    state = await wait((s) => s.marches.some((m) => m.kind === "vuelta"));
    for (const back of state.marches.filter((m) => m.kind === "vuelta")) {
      assert.ok(lasts(back) <= lasts(dry.foot) + 2);
    }
  });
}

test("They load enough to eat for the mud, and get home", async (t) => {
  const { ask, hurry, storm, wait } = await open(t);
  const troops = [30, 10, 10];
  await storm();
  const state = await ask(go(FAR, troops));
  const march = newest(state);
  const slow = Math.max(mud(FAR, 2), mud(FAR, 3), mud(FAR, 4));
  const pace = Math.max(...[2, 3, 4].map((k) => rule(12, k, 2, 0)));
  const hours = (way(HOME, FAR, [], 1).cost * pace) / 3600;
  assert.ok(slow > 1 && slow <= 1.25, `${slow}`);
  // What the screen says before sending is what it takes.
  const { map } = await ask({ mapa: true, op: "estado" });
  const seen = pathfinder(
    new WebAssembly.Module(await readFile("../reglas/engine.wasm"))
  );
  const said = shown(rule, map.storm, [2, 3, 4], seen(HOME, FAR));
  close(said, slow, 0.0002);
  assert.ok(bogged(said, "Santa Fe").includes("Santa Fe"));
  close(lasts(march), (hours * slow * HOUR) / HASTE);
  assert.equal(march.viveres.food, rule(290, eats(troops), hours * (1 + slow)));
  await hurry();
  const { marches } = await wait((s) =>
    s.marches.some((m) => m.kind === "vuelta")
  );
  const [back] = marches;
  const left = (lasts(back) * HASTE) / HOUR;
  close(left, hours, 0.01);
  assert.ok(back.viveres.food >= back.viveres.each * left);
});

test("Sending them somewhere else does not get them out of the mud", async (t) => {
  const { ask, edit, storm } = await open(t);
  const posta = [8, 1, 1, 1, 1, 9, 9, ...new Array(9).fill(0), 3];
  await edit(["UPDATE town SET levels=?, riders=3", [JSON.stringify(posta)]]);
  await storm();
  const { id } = newest(await ask({ ...go(FAR, [0, 10, 0]), demas: true }));
  const march = async () =>
    (await ask({ op: "estado" })).marches.find((m) => m.id === id);
  await march();
  // Another camp, also far away, but not so much that they starve.
  const most = way(HOME, FAR, [], 1).cost;
  const goal = Array.from({ length: 31 * 31 }, (_, n) => [
    FAR[0] + (n % 31) - 15,
    FAR[1] + Math.floor(n / 31) - 15,
  ]).find((c) => {
    const isOther = rule(15, ...c) > 0 && String(c) !== String(FAR);
    const far = isOther ? way(HOME, c, [], 1).cost : 0;
    return far > most * 0.8 && far < most;
  });
  await ask({ march: id, op: "desviar", x: goal[0], y: goal[1] });
  await edit(
    `UPDATE march SET trip=json_set(trip,'$.word.at',${Date.now()}) WHERE id=${id}`
  );
  let after = await march();
  while (after.x !== goal[0] || after.y !== goal[1]) {
    await sleep(80);
    after = await march();
  }
  // They had just left, so almost all of the way is ahead of them.
  const pace = (rule(12, 3, 2, 0) * 1000) / HASTE;
  const whole = way(HOME, goal, [], 1).cost * pace;
  const slow = mud(FAR, 3);
  const took = lasts(after);
  assert.ok(slow > 1.02, `${slow}`);
  close(took / (whole * slow), 1, (slow - 1) / 3);
});
