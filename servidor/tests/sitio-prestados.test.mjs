import assert from "node:assert/strict";
import test from "node:test";
import {
  arriving,
  nearest,
  open,
  pact,
  RICH,
  still,
  told,
  town,
} from "./cerco.mjs";

// What may go wrong with those who come from somewhere else to a siege: nobody
// lends their caudillo, cavalry is not left to storm a city alone, those who
// find a town lost go home, and whoever breaks the circle of their own town
// brings in all that they had.

const LONG = new Date(Date.now() - 864e6).toISOString();
const rows = [
  town(1, 0, [300, 0, 0, 0], RICH),
  town(2, 1, [30, 0, 0, 0], RICH),
  town(3, 2, [300, 0, 0, 0], RICH),
];
const tables = async (peek) => (await peek("respaldo")).data.tables;
/** An hour takes an hour, so nothing else happens meanwhile. */
const slowly = (t, more) => open(t, { rows, rush: 1, since: LONG, ...more });
const pitched = (town, who, troops, more = {}) => {
  const { hero = 0, trip = {} } = more;
  const now = Date.now();
  return [
    "INSERT INTO campamento (town,owner,origin,troops,hero,food,at,since,loot,waits,trip) VALUES (?1,?2,?3,?4,?5,1000000,?6,?6,'[0,0,0,0,0]',0,?7)",
    [
      town,
      `persona-${who}`,
      who + 1,
      JSON.stringify(troops),
      hero,
      now,
      JSON.stringify(trip),
    ],
  ];
};
/** A siege that goes on. With `closed` nobody gets in. */
const besieged = (town, { x, y }, { closed = false, stage = "cerco" } = {}) => {
  const now = Date.now();
  const state = {
    closed,
    cover: closed ? 1 : 0.2,
    forage: 0,
    force: 90,
    need: closed ? 30 : 400,
    place: { host: null, x, y },
    told: [],
    worn: 0,
  };
  return [
    "INSERT INTO sitio (town,stage,since,until,due,state) VALUES (?1,?2,?3,?4,?5,?6)",
    [
      town,
      stage,
      now,
      stage === "cerco" ? 0 : now + 9e7,
      now + 3_600_000,
      JSON.stringify(state),
    ],
  ];
};
const [, { x, y }] = rows[1];
const lent = { trip: { under: "persona-0" } };
const camped = ({ campamento }, who) =>
  campamento.find((c) => c.owner === `persona-${who}`);

test("A caudillo does not stay in the camp of a friend", async (t) => {
  const { ask, edit, peek } = await slowly(t);
  await edit(
    pact(0, 2),
    besieged(2, { x, y }),
    pitched(2, 0, [150, 0, 0, 0, 0]),
    pitched(2, 2, [20, 0, 0, 0, 0], lent),
    // They had set out before the others were lent, to attack.
    "UPDATE player SET home=0 WHERE id='persona-2'",
    arriving("ataque", 3, 2, [5, 0, 0, 0, 0], { hero: 1, owner: 2 })
  );
  const state = await ask(2);
  const camp = camped(await tables(peek), 2);
  assert.deepEqual([camp.hero, JSON.parse(camp.troops)[0]], [0, 20]);
  assert.equal(told(state, "nopresta").user, "Persona0");
  const [back] = state.marches;
  assert.deepEqual([back.kind, back.troops[0]], ["vuelta", 5]);
  assert.ok(back.hero);
  // Without anything that is not lent, they do stay.
  await edit(arriving("ataque", 3, 2, [5, 0, 0, 0, 0], { owner: 2 }));
  await ask(2);
  assert.equal(JSON.parse(camped(await tables(peek), 2).troops)[0], 25);
});

test("And if one was there, they go home when all the others fall", async (t) => {
  const { ask, edit, peek } = await slowly(t);
  await edit(
    "UPDATE town SET troops='[3000,500,0,0,0]' WHERE id=2",
    pact(0, 2),
    besieged(2, { x, y }),
    pitched(2, 0, [60, 0, 0, 0, 0]),
    pitched(2, 2, [2, 0, 0, 0, 0], { ...lent, hero: 1 }),
    "UPDATE player SET home=0 WHERE id='persona-2'"
  );
  const { id } = (await ask(0)).cercos[0].camps.find((c) => c.mio);
  await ask(0, { camp: id, op: "cerco", que: "asaltar" });
  await edit(`UPDATE battle SET until=${Date.now()}`);
  const after = await ask(2);
  const db = await tables(peek);
  assert.equal(db.battle.length, 0);
  assert.equal(camped(db, 2), undefined);
  assert.ok(after.marches.some((m) => m.kind === "vuelta" && m.hero));
});

test("Nobody storms a city with what is left if it is only cavalry", async (t) => {
  const { ask, edit, peek } = await slowly(t);
  const city = nearest();
  const { id: place } = (await tables(peek)).town.find(
    (c) => c.city === city.k
  );
  await edit(
    pact(0, 2),
    besieged(place, city),
    pitched(place, 0, [0, 0, 60, 0, 0]),
    // Lancers ride, so only those with a rifle hold a street.
    pitched(place, 2, [0, 30, 0, 0, 0], lent)
  );
  const { camps } = (await ask(0)).cercos[0];
  const [mine, guest] = [true, false].map((is) =>
    camps.find((c) => c.mio === is)
  );
  // With those of a friend there is infantry.
  await ask(0, { camp: mine.id, op: "cerco", play: true, que: "asaltar" });
  await ask(2, { camp: guest.id, op: "cerco", que: "levantar" });
  await edit(`UPDATE battle SET until=${Date.now()}`);
  const state = await ask(0);
  assert.equal(
    state.reports.find((r) => r.won !== undefined),
    undefined
  );
  assert.equal(told(state, "sinasalto").side, 0);
  assert.ok(told(await ask(2), "sinasalto"));
  assert.equal(state.battles.length, 0);
  assert.deepEqual(state.cercos[0].camps[0].troops, [0, 0, 60, 0, 0]);
});

const risen = [
  "UPDATE town SET troops='[0,0,0,0,0]', mood='{\"value\":0}' WHERE id=2",
  "UPDATE player SET home=0 WHERE id='persona-1'",
];
for (const closed of [true, false]) {
  test(`Help for a town that is lost goes home (${closed})`, async (t) => {
    const { ask, edit, peek } = await slowly(t);
    await edit(
      pact(1, 2),
      ...risen,
      besieged(2, { x, y }, { closed, stage: "alzado" }),
      pitched(2, 0, [200, 0, 0, 0, 0]),
      arriving("refuerzo", 3, 2, [60, 0, 0, 0, 0], {
        owner: 2,
        trip: { gift: "persona-1" },
      })
    );
    const state = await ask(2);
    const { auxilio, battle } = await tables(peek);
    assert.deepEqual([auxilio.length, battle.length], [0, 0]);
    assert.equal(told(state, "nopasan").alzado, true);
    const [back] = state.marches;
    assert.deepEqual([back.kind, back.troops[0]], ["vuelta", 60]);
  });
}

test("Whoever breaks the circle of their own town brings their load", async (t) => {
  const { ask, edit } = await slowly(t);
  const loot = [0, 0, 0, 0, 777];
  await edit(
    besieged(2, { x, y }, { closed: true }),
    pitched(2, 0, [150, 0, 0, 0, 0]),
    still(2, 90),
    `UPDATE town SET at=${Date.now() + 9e8}, res='[10000,300,300,300,100]' WHERE id=2`,
    arriving("vuelta", 2, 2, [500, 200, 0, 0, 0], { loot, owner: 1 })
  );
  await ask(1);
  await edit(`UPDATE battle SET until=${Date.now()}`);
  const state = await ask(1);
  assert.ok(state.reports.find((r) => r.won));
  assert.equal(state.battles.length, 0);
  assert.equal(state.towns[0].res[4], 877);
});

test("Whoever breaks a circle and stays there sends home what they took", async (t) => {
  const { ask, edit } = await slowly(t);
  await edit(
    pact(1, 2),
    besieged(2, { x, y }, { closed: true }),
    pitched(2, 0, [150, 0, 0, 0, 0]),
    "UPDATE campamento SET loot='[0,500,0,0,700]'",
    still(2, 90),
    arriving("ataque", 3, 2, [500, 200, 0, 0, 0], {
      owner: 2,
      trip: { cerco: { enters: true, hace: "romper", of: "persona-1" } },
    })
  );
  await ask(2);
  const [{ res }] = (await ask(1)).towns;
  await edit(`UPDATE battle SET until=${Date.now()}`);
  const state = await ask(2);
  assert.ok(state.reports.find((r) => r.won));
  // They stay there, and a cart is on its way with all of it.
  const [cart, ...others] = state.marches;
  assert.deepEqual([cart.kind, others.length], ["comercio", 0]);
  assert.deepEqual(cart.loot, [0, 500, 0, 0, 700]);
  assert.ok((await ask(1)).towns[0].res[4] < res[4] + 100);
  await edit(`UPDATE march SET arrive=${Date.now()}`);
  const home = await ask(2);
  assert.deepEqual(home.marches, []);
  assert.equal(home.reports[0].loot[4], 700);
});
