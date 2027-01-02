import assert from "node:assert/strict";
import test from "node:test";
import { camp, json, LED, LENT, plus, sent, world } from "./asaltos.mjs";
import { arriving, pact, RICH, town } from "./cerco.mjs";

// Everybody in a siege pays for what was eaten until the moment when somebody
// gets there, leaves or falls, and nobody for the hours that they were not
// there. What happens has its hour written down, and each camp knows until when
// it ate, so it does not matter how long any of this takes.

const PAST = 600_000;
const FOOD = 5000;
/** What the fields of the town give each hour. */
const FIELDS = 120;
const MORE = [150, 60, 45, 0, 0];
const near = (a, b, why) =>
  assert.ok(Math.abs(a - b) < 1e-3, `${why}: ${a} and not ${b}`);
const meant = (hace, more) => ({ cerco: { hace, ...more }, food: 7000 });
const count = (troops) => troops.reduce((a, b) => a + b, 0);

/** All of them ate ten minutes ago, and then comes what `what` says. */
async function table(
  t,
  { food = FOOD, storms = true, what = () => [], ...more }
) {
  const all = await world(t, more);
  const { ask, begin, edit, storm, tables } = all;
  if (storms) {
    await storm();
    await begin(0);
  }
  const [{ camps }] = (await ask(0)).cercos;
  const each = camps.find((c) => c.mio).viveres.come;
  const at = Date.now();
  await edit(
    `UPDATE campamento SET at=${at - PAST}`,
    `UPDATE campamento SET food=${food} WHERE owner='persona-0'`,
    "UPDATE campamento SET food=3000 WHERE owner='persona-2'",
    `UPDATE town SET at=${at - PAST}`,
    `UPDATE battle SET since=${at - PAST} WHERE since>0`,
    `UPDATE sitio SET due=${at + 9e8}, state=json_set(state,'$.forage',${FIELDS})`,
    ...what(at)
  );
  const tents = async () =>
    (await tables()).campamento.map((c) => ({ ...c, troops: sent(c) }));
  const of = async (who) =>
    (await tents()).find((c) => c.owner === `persona-${who}`);
  /** What those who were there ate until some hour. */
  const eaten = (until, fields = FIELDS) =>
    ((each - fields) * (until - at + PAST)) / 3_600_000;
  return { ...all, at, each, eaten, of };
}

// They get there --------------------------------------------------------------

const comes =
  (who, troops, trip, kind = "ataque") =>
  (at) => [
    arriving(kind, who + 1, 2, troops, { owner: who, trip }),
    `UPDATE march SET arrive=${at}, depart=${at}`,
  ];
const toHelp = meant("reforzar", { of: "persona-0" });
for (const [name, who, trip, storms] of [
  ["More of a friend during an assault", 2, toHelp, true],
  ["More of a friend", 2, toHelp, false],
  ["More of whoever leads it during an assault", 0, meant("sitiar"), true],
  ["More of whoever leads it", 0, meant("sitiar"), false],
  ["Another friend", 3, toHelp, false],
]) {
  test(`${name}: they do not eat for the time that they were not there`, async (t) => {
    const { ask, at, eaten, of } = await table(t, {
      more: [pact(0, 3)],
      storms,
      what: comes(who, MORE, trip),
    });
    await ask(0);
    const after = await of(who);
    // Those of whoever leads it are out there, fighting.
    const there = [storms ? [] : LED, [], LENT];
    assert.deepEqual(after.troops, plus(MORE, there[who] ?? []));
    const chief = await of(0);
    assert.equal(chief.at, at);
    near(chief.food, FOOD - eaten(at) + (who ? 0 : 7000), "food");
  });
}

test("Nobody leaves for the food that they did not eat", async (t) => {
  const first = await table(t, { food: 1e6 });
  const enough = first.eaten(first.at) + 0.5;
  const { ask, at, edit, of } = first;
  await edit(
    `UPDATE campamento SET at=${at - PAST}, food=${enough} WHERE owner='persona-0'`,
    ...comes(2, MORE, toHelp)(at)
  );
  await ask(0);
  assert.deepEqual((await of(2)).troops, plus(LENT, MORE));
  near((await of(0)).food, 0.5, "food");
});

test("A cart with food gets there, and the fields counted until then", async (t) => {
  const { ask, at, eaten, of } = await table(t, {
    what: (now) => [
      arriving("comercio", 1, 2, [0, 0, 0, 2, 0], {
        loot: [800, 0, 0, 0, 0],
        owner: 0,
        trip: { cerco: { hace: "vianda" } },
      }),
      `UPDATE march SET arrive=${now}, depart=${now}`,
    ],
  });
  await ask(0);
  const chief = await of(0);
  assert.equal(chief.at, at);
  near(chief.food, FOOD - eaten(at) + 800, "food");
});

test("Whoever had lent some goes on alone with the food that they brought", async (t) => {
  const { ask, at, eaten, of } = await table(t, {
    storms: false,
    what: comes(2, MORE, meant("sitiar")),
  });
  await ask(0);
  const [chief, friend] = [await of(0), await of(2)];
  near(chief.food, FOOD - eaten(at), "food");
  assert.equal(JSON.parse(friend.trip).under, undefined);
  near(friend.food, 3000 + 7000, "food of the other");
});

test("Each camp has its part of the fields, also for those who are fighting", async (t) => {
  const OTHER = [100, 0, 0, 0, 0];
  const { ask, at, each, of } = await table(t, {
    more: [pact(0, 3), camp(2, 3, OTHER)],
    what: comes(2, MORE, toHelp),
  });
  await ask(0);
  const ours = count([...LED, ...LENT].filter((_, k) => k % 5 < 3));
  const part = (FIELDS * ours) / (ours + 100);
  const chief = await of(0);
  assert.equal(chief.at, at);
  near(chief.food, FOOD - ((each - part) * PAST) / 3_600_000, "food");
});

test("Fields that give more than they eat leave nothing for later", async (t) => {
  const { ask, at, edit, of } = await table(t, { storms: false });
  await edit(
    `UPDATE sitio SET due=${at}, state=json_set(state,'$.forage',1000000)`
  );
  const { cercos } = await ask(0);
  const chief = await of(0);
  assert.ok(chief.at >= at);
  assert.equal(chief.food, FOOD);
  assert.equal(cercos[0].camps.find((c) => c.mio).viveres.food, FOOD);
});

test("They see what they are going to be charged, also with others there", async (t) => {
  const { ask, at, each, of } = await table(t, {
    more: [pact(0, 3), camp(2, 3, [100, 0, 0, 0, 0])],
    storms: false,
  });
  const { cercos, now } = await ask(0);
  assert.equal((await of(0)).at, at - PAST);
  const { campo, come, food } = cercos[0].camps.find((c) => c.mio).viveres;
  const ours = count([...LED, ...LENT].filter((_, k) => k % 5 < 3));
  near(come, each, "what they eat");
  near(campo, (FIELDS * ours) / (ours + 100), "what the fields give");
  near(food, FOOD - ((come - campo) * (now - at + PAST)) / 3_600_000, "food");
});

for (const [name, waits] of [
  ["who camps next to them", 0],
  ["who waited to join them", 9e8],
]) {
  test(`Going for somebody ${name}: the fields counted until then`, async (t) => {
    const OTHER = [100, 0, 0, 0, 0];
    const { ask, at, each, edit, of, tables } = await table(t, {
      more: [camp(2, 3, OTHER)],
      storms: false,
      what: (now) => [
        `UPDATE campamento SET food=${FOOD}, waits=${waits && now + waits} WHERE owner='persona-3'`,
      ],
    });
    const state = await ask(3);
    const mine = state.cercos[0].camps.find((c) => c.mio);
    const { id } = await of(3);
    assert.equal((await of(0)).at, at - PAST);
    await ask(0, { contra: id, op: "cerco", play: true, que: "pelear" });
    const [{ trip }] = (await tables()).battle;
    const until = JSON.parse(trip).campo.at;
    await edit(`UPDATE sitio SET due=${until}`);
    await ask(0);
    const [chief, other] = [await of(0), await of(3)];
    const ours = count([...LED, ...LENT].filter((_, k) => k % 5 < 3));
    // Whoever waits has no part of them yet.
    const part = waits ? FIELDS : (FIELDS * ours) / (ours + 100);
    for (const [one, all, gets] of [
      [chief, each, part],
      [other, mine.viveres.come, FIELDS - part],
    ]) {
      assert.ok(one.at >= until, `${until - one.at}`);
      // From then on they only have what they brought.
      const eats = all * (one.at - at + PAST) - gets * (until - at + PAST);
      near(one.food, FOOD - eats / 3_600_000, "food");
    }
  });
}

test("The town that pays for a camp is up to date before more join it", async (t) => {
  const { ask, at, tables } = await table(t, {
    also: [town(5, 0, [6, 4, 2, 0, 0], RICH)],
    what: (now) => [
      ...comes(0, MORE, meant("sitiar"))(now),
      "UPDATE march SET origin=5",
    ],
  });
  await ask(3);
  const home = (await tables()).town.find((c) => c.id === 1);
  assert.ok(home.at >= at, `${at - home.at}`);
});

// They leave or fall ------------------------------------------------------------

test("A friend takes their soldiers home", async (t) => {
  const { ask, eaten, of } = await table(t, { storms: false });
  await ask(2, { camp: (await of(2)).id, op: "cerco", que: "levantar" });
  const chief = await of(0);
  assert.equal(await of(2), undefined);
  near(chief.food, FOOD - eaten(chief.at), "food");
  assert.ok(chief.at > Date.now() - PAST / 2);
});

test("The account of a friend is gone", async (t) => {
  const { eaten, leave, of } = await table(t, {});
  await leave(2);
  const chief = await of(0);
  assert.ok(chief.at > Date.now() - PAST / 2);
  near(chief.food, FOOD - eaten(chief.at), "food");
});

test("An assault is over, and the dead had eaten", async (t) => {
  const { ask, at, eaten, of } = await table(t, {
    what: (now) => [`UPDATE battle SET until=${now}`],
  });
  await ask(0);
  const chief = await of(0);
  assert.ok(count(chief.troops) < count(LED), json(chief.troops));
  assert.equal(chief.at, at);
  near(chief.food, FOOD - eaten(at), "food");
});

test("An assault is called off, and they take home what was left", async (t) => {
  const { eaten, leave, tables } = await table(t, {});
  await leave(1);
  const back = (await tables()).march.find((m) => m.owner === "persona-0");
  near(JSON.parse(back.trip).food, FOOD - eaten(back.depart), "food");
});

test("Somebody attacks the camps, and the dead had eaten", async (t) => {
  const { ask, begin, each, edit, of } = await table(t, {
    more: [
      arriving("ataque", 4, 2, [300, 0, 0, 0, 0], {
        owner: 3,
        trip: { cerco: { hace: "romper" } },
      }),
      "UPDATE march SET play=1",
    ],
    storms: false,
  });
  await ask(3);
  await begin(3);
  const at = Date.now();
  await edit(
    `UPDATE campamento SET at=${at - PAST}`,
    `UPDATE campamento SET food=${FOOD} WHERE owner='persona-0'`,
    `UPDATE sitio SET due=${at + 9e8}, state=json_set(state,'$.forage',${FIELDS})`,
    `UPDATE battle SET until=${at}`
  );
  await ask(0);
  const chief = await of(0);
  assert.ok(count(chief.troops) + count((await of(2)).troops) < 428);
  assert.equal(chief.at, at);
  near(chief.food, FOOD - ((each - FIELDS) * PAST) / 3_600_000, "food");
});
