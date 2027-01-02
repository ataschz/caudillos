import assert from "node:assert/strict";
import test from "node:test";
import {
  arriving,
  nearest,
  open,
  pact,
  RICH,
  rule,
  still,
  town,
} from "./cerco.mjs";
import { seat } from "./past.mjs";
import { host } from "./unidades.mjs";

// A fight of a siege may end with no winner, because somebody is not there any
// more. Whoever went to it, also those who were lent, goes back once and to
// their own caudillo, and the same goes for the garrison.

const LONG = new Date(Date.now() - 864e6).toISOString();
const FACTIONS = [2, 3, 1, 4];
const LED = [100, 40, 30, 0, 0];
const LENT = [150, 60, 45, 0, 0];
const INSIDE = [80, 40, 20, 0, 0];
const rows = [
  town(1, 0, [7, 5, 3, 0, 0], RICH),
  town(2, 1, INSIDE, RICH),
  town(3, 2, [11, 9, 8, 0, 0], RICH),
  town(4, 3, [400, 300, 50, 0, 0], RICH),
];
// The three arms, two places for what rolls and the eleven units.
const NOBODY = new Array(16).fill(0);
const json = (value) => JSON.stringify(value);
const camp = (place, who, troops, trip = {}) => [
  "INSERT INTO campamento (town,owner,origin,troops,hero,food,at,since,loot,waits,trip) VALUES (?1,?2,?3,?4,0,1e9,?5,?5,'[0,0,0,0,0]',0,?6)",
  [place, `persona-${who}`, who + 1, json(troops), Date.now(), json(trip)],
];
const lent = { under: "persona-0" };
/** A closed town, or one that rose and whose day is over. */
const siege = (place, { x, y }, hasRisen = false) => [
  "INSERT INTO sitio (town,stage,since,until,due,state) VALUES (?1,?2,?3,?4,?5,?6)",
  [
    place,
    hasRisen ? "alzado" : "cerco",
    Date.now(),
    hasRisen ? Date.now() : 0,
    Date.now() + (hasRisen ? 0 : 3_600_000),
    json({
      closed: true,
      cover: 1,
      forage: 0,
      force: 90,
      need: 30,
      place: { host: null, x, y },
      told: [],
      worn: 0,
    }),
  ],
];
const plus = (a, b, sign = 1) => a.map((n, k) => n + sign * (b[k] ?? 0));
const sent = (battle) => JSON.parse(battle.troops);

/** The soldiers of each caudillo by unit, wherever they are. */
function census({ battle, campamento, march, town: towns }) {
  const all = {};
  const add = (owner, troops, sign = 1) => {
    if (owner?.startsWith("persona-")) {
      all[owner] = plus(all[owner] ?? NOBODY, troops, sign);
    }
  };
  for (const { owner, troops } of [...towns, ...march, ...campamento]) {
    add(owner, JSON.parse(troops));
  }
  for (const b of battle) {
    add(b.owner, sent(b));
    if (!b.since) {
      continue;
    }
    if (b.town) {
      add(b.foeowner, JSON.parse(b.foe));
    }
    // Those who were lent are still counted in their own camp.
    for (const { troops } of JSON.parse(b.trip).campo?.band ?? []) {
      add(b.owner, troops, -1);
    }
  }
  return all;
}
const without = (all, gone) =>
  Object.fromEntries(
    Object.entries(all).filter(([who]) => !gone.includes(Number(who.at(-1))))
  );

/** A siege with soldiers of a friend, in which an hour takes an hour. It may be
 * of a city that somebody rules, and each of them may bring others. */
async function world(
  t,
  { city, inside = INSIDE, led = LED, more = [], others = LENT } = {}
) {
  const all = await open(t, { factions: FACTIONS, rows, rush: 1, since: LONG });
  const { ask, edit, peek } = all;
  const tables = async () => (await peek("respaldo")).data.tables;
  const place = city
    ? (await tables()).town.find((c) => c.city === city)
    : rows[1][1];
  await edit(
    pact(0, 2),
    siege(place.id, place),
    camp(place.id, 0, led),
    camp(place.id, 2, others, lent),
    [
      "UPDATE town SET owner='persona-1', troops=? WHERE id=?",
      [json(inside), place.id],
    ],
    still(place.id, 90),
    ...more
  );
  const fights = async () => (await tables()).battle;
  const count = async () => census(await tables());
  /** Somebody goes in to lead it, so that it begins and nobody has won. */
  const begin = async (n) => {
    const [{ id }] = await fights();
    const { data, status } = await peek("entrar", {
      id,
      seat: seat(n, FACTIONS[n]),
    });
    assert.equal(status, 200, json(data));
    const [battle] = await fights();
    assert.ok(battle.since > 0);
    return battle;
  };
  const storm = async () => {
    const { id } = (await ask(0)).cercos[0].camps.find((c) => c.mio);
    await ask(0, { camp: id, op: "cerco", play: true, que: "asaltar" });
  };
  const leave = async (n) =>
    assert.equal((await peek("olvidar", { id: `persona-${n}` })).status, 200);
  /** The fight is over, and everybody who is left has as many as before. */
  const same = async (before, ...gone) => {
    await ask([0, 1, 2, 3].find((n) => !gone.includes(n)));
    assert.deepEqual(await fights(), []);
    assert.deepEqual(without(await count(), gone), without(before, gone));
  };
  /** Besides, they all go home, and there they are. */
  const settled = async (before, ...gone) => {
    await same(before, ...gone);
    // Those who were left with nobody to lead them go at the next look at it.
    await edit(`UPDATE sitio SET due=${Date.now()}`);
    await same(before, ...gone);
    await edit(`UPDATE march SET arrive=${Date.now()}`);
    await same(before, ...gone);
    const { campamento, march } = await tables();
    assert.deepEqual([campamento, march], [[], []]);
  };
  /** It ends with a winner. There was next to nobody inside, so that most are
   * left, and nobody has more than they had. */
  const finish = async () => {
    const before = await count();
    await edit(`UPDATE battle SET until=${Date.now()}`);
    await ask(0);
    assert.deepEqual(await fights(), []);
    const now = await count();
    for (const who of ["persona-0", "persona-2"]) {
      for (const [k, n] of before[who].entries()) {
        const text = json([who, before[who], now[who]]);
        assert.ok(now[who][k] <= n && now[who][k] >= n * 0.7 - 2, text);
      }
    }
  };
  return {
    ...all,
    begin,
    count,
    fights,
    finish,
    leave,
    same,
    settled,
    storm,
    tables,
  };
}

// An assault -----------------------------------------------------------------

for (const [who, name] of [
  [1, "whoever is inside"],
  [0, "whoever leads it"],
]) {
  test(`An assault that did not begin, and ${name} leaves the game`, async (t) => {
    const { count, leave, settled, storm } = await world(t);
    const before = await count();
    await storm();
    await leave(who);
    await settled(before, who);
  });

  test(`An assault that began, and ${name} leaves the game`, async (t) => {
    const { begin, count, leave, settled, storm } = await world(t);
    const before = await count();
    await storm();
    assert.deepEqual(sent(await begin(0)), plus(LED, LENT));
    assert.deepEqual(await count(), before);
    await leave(who);
    await settled(before, who);
  });
}

// As many of each unit as of no other, and different for each caudillo, so that
// nobody may take the place of another one.
const each = (from) =>
  Object.fromEntries(
    Array.from({ length: 11 }, (_, n) => [20 + n, from + 2 * n])
  );
const UNITS = {
  inside: host([8, 6, 4], each(3)),
  led: host([20, 11, 7], each(4)),
  others: host([31, 17, 9], each(5)),
};
for (const [who, name] of [
  [0, "whoever leads it"],
  [1, "whoever is inside"],
  [2, "whoever lent soldiers"],
]) {
  test(`An assault of the eleven units, and ${name} leaves the game`, async (t) => {
    const { begin, count, leave, settled, storm, tables } = await world(
      t,
      UNITS
    );
    const before = await count();
    await storm();
    assert.deepEqual(sent(await begin(0)), plus(UNITS.led, UNITS.others));
    assert.deepEqual(await count(), before);
    await leave(who);
    if (who === 2) {
      // And then whoever is inside too, so that there is no winner either.
      await leave(1);
    }
    const gone = who === 2 ? [1, 2] : [who];
    await settled(before, ...gone);
    // Each one is in the town they came from, next to those who stayed there.
    const { town: towns } = await tables();
    const stayed = { 0: rows[0][1].troops, 2: rows[2][1].troops };
    const went = { 0: UNITS.led, 2: UNITS.others };
    for (const n of [0, 2].filter((k) => !gone.includes(k))) {
      const home = JSON.parse(towns.find((c) => c.id === n + 1).troops);
      assert.deepEqual(home, plus(went[n], stayed[n]));
    }
  });
}

test("An assault that began, and whoever lent soldiers leaves the game", async (t) => {
  const { begin, count, leave, settled, storm } = await world(t);
  const before = await count();
  await storm();
  await begin(0);
  await leave(2);
  // And then whoever is inside too.
  await leave(1);
  await settled(before, 1, 2);
});

test("An assault that began, and whoever leads it loses their last town", async (t) => {
  const { ask, begin, count, edit, settled, storm, tables } = await world(t);
  await storm();
  await begin(0);
  await edit(siege(1, rows[0][1], true), camp(1, 3, [400, 50, 0, 0, 0]));
  const before = await count();
  await ask(3);
  const { town: towns } = await tables();
  assert.ok((await ask(0)).fuera);
  assert.deepEqual(JSON.parse(towns.find((c) => c.id === 2).troops), INSIDE);
  await settled(before, 0);
});

test("An assault on a city that is left with no caudillo", async (t) => {
  const city = nearest().k;
  const { begin, count, leave, settled, storm, tables } = await world(t, {
    city,
  });
  const before = await count();
  await storm();
  await begin(0);
  await leave(1);
  const { town: towns } = await tables();
  assert.equal(towns.find((c) => c.city === city).owner, null);
  await settled(before, 1);
});

test("An assault of some who are not friends any more, and it is called off", async (t) => {
  const { begin, count, edit, leave, settled, storm } = await world(t);
  const before = await count();
  await storm();
  await begin(0);
  await edit("DELETE FROM alianza");
  await leave(1);
  await settled(before, 1);
});

// In the open ----------------------------------------------------------------

/** Another one camps there too, and the first one goes for them. */
const feud = async (t) => {
  const all = await world(t, { more: [camp(2, 3, [120, 50, 20, 0, 0])] });
  const { ask, begin, count } = all;
  const before = await count();
  const { camps } = (await ask(0)).cercos[0];
  const contra = camps.find((c) => c.user === "Persona3").id;
  await ask(0, { contra, op: "cerco", play: true, que: "pelear" });
  assert.deepEqual(sent(await begin(0)), plus(LED, LENT));
  assert.deepEqual(await count(), before);
  return { ...all, before };
};
for (const [who, name] of [
  [0, "whoever began it"],
  [1, "whoever is inside"],
  [2, "whoever lent soldiers"],
  [3, "the other one"],
]) {
  test(`A fight between camps, and ${name} leaves the game`, async (t) => {
    const { before, leave, same, settled } = await feud(t);
    await leave(who);
    if (who === 2) {
      // Those who are left fight on, until there is nobody to fight against.
      await leave(3);
      await same(before, 2, 3);
    } else if (who === 1) {
      await settled(before, 1);
    } else {
      // The siege goes on with the others.
      await same(before, who);
    }
  });
}

/** Somebody from outside goes against those who camp there. */
const relief = async (t) => {
  const all = await world(t, {
    more: [
      arriving("ataque", 4, 2, [200, 90, 10, 0, 0], {
        owner: 3,
        trip: { cerco: { hace: "romper", of: "persona-1" } },
      }),
      "UPDATE march SET play=1",
    ],
  });
  await all.ask(3);
  const before = await all.count();
  await all.begin(3);
  return { ...all, before };
};
for (const [who, name] of [
  [0, "whoever besieges"],
  [1, "whoever is inside"],
  [3, "whoever came"],
]) {
  test(`A fight for the circle, and ${name} leaves the game`, async (t) => {
    const { before, leave, same, settled, tables } = await relief(t);
    await leave(who);
    if (who === 3) {
      await same(before, who);
      assert.equal((await tables()).campamento.length, 2);
    } else {
      await settled(before, who);
    }
  });
}

// It ends as any other, and then they all go home -----------------------------

const FEW = "UPDATE town SET troops='[1,0,0,0,0]' WHERE id=2";

test("An assault goes on if whoever is inside is suspended", async (t) => {
  const { ask, begin, fights, finish, peek, storm, tables } = await world(t, {
    more: [FEW],
  });
  await storm();
  await begin(0);
  const apartados = [{ id: "persona-1", until: Date.now() + 9e7 }];
  await peek("apartados", { apartados });
  await ask(0);
  assert.equal((await fights()).length, 1);
  await finish();
  assert.deepEqual((await tables()).campamento, []);
});

test("An assault that is going on when the season ends", async (t) => {
  const { begin, edit, finish, storm, tables } = await world(t, {
    more: [FEW],
  });
  await storm();
  await begin(0);
  await edit(
    `UPDATE era SET start=${Date.now() - (rule(73) + 1) * 86_400_000}`
  );
  await finish();
  assert.deepEqual((await tables()).campamento, []);
});

test("An assault on a town that somebody else rules by the end", async (t) => {
  const { begin, edit, finish, storm } = await world(t, { more: [FEW] });
  await storm();
  await begin(0);
  await edit("UPDATE town SET owner='persona-3' WHERE id=2");
  await finish();
});
