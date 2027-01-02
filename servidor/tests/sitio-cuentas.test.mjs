import assert from "node:assert/strict";
import test from "node:test";
import { bale, JERKY } from "../../reglas/generos.js";
import { GREAT } from "../../reglas/metropolis.js";
import {
  INSIDE,
  json,
  LED,
  LENT,
  plus,
  rows,
  sent,
  UNITS,
  WITH,
  world,
} from "./asaltos.mjs";
import { arriving, RICH, town } from "./cerco.mjs";
import { GAUCHO, host, INFANTE, LLANERO } from "./unidades.mjs";

// While a fight of a siege lasts every soldier eats, is paid and counts for the
// limit once, and for their own caudillo. And those who get to a camp meanwhile
// add up with those who come back to it.

/** What the army of somebody costs, wherever it is. */
const costs = ({ towns, tropa }) => ({
  limit: tropa.used,
  towns: towns.map(({ clad, mouths, rations, wages }) => ({
    clad,
    mouths,
    rations,
    wages,
  })),
});

for (const [who, armies] of [
  ["soldiers", {}],
  ["units", UNITS],
]) {
  test(`Whoever leads an assault does not pay for the ${who} who were lent`, async (t) => {
    const { ask, begin, edit, leave, storm } = await world(t, {
      ...armies,
      // With two towns there is a limit.
      also: [town(5, 0, [6, 4, 2, 0, 0], RICH)],
    });
    const all = async () => {
      const state = await ask(0);
      const ate = state.cercos[0]?.camps.find((c) => c.mio).viveres.come;
      return { ally: costs(await ask(2)), ate, chief: costs(state) };
    };
    const before = await all();
    assert.ok(before.ate > 0 && (await ask(0)).tropa.most > 0);
    await storm();
    assert.deepEqual(await all(), before);
    await begin(0);
    assert.deepEqual(await all(), before);
    // The same if the town that they came from is lost in the meantime.
    await edit("UPDATE battle SET origin=99");
    assert.equal((await all()).chief.limit, before.chief.limit);
    await edit("UPDATE battle SET origin=1");
    await leave(1);
    // They are on their way home, with what is left of their food.
    const { ally, chief } = await all();
    assert.deepEqual(
      { ally, chief },
      { ally: before.ally, chief: before.chief }
    );
  });
}

test("Units who assault a town eat of their camp once, dried meat too", async (t) => {
  const { ask, begin, edit, storm, tables } = await world(t, UNITS);
  /** What is left in the camp after they eat of it for an hour. */
  const hour = async () => {
    await edit(
      [
        "UPDATE campamento SET food=10, at=?, trip=json_set(trip,'$.wares',json(?)) WHERE owner='persona-0'",
        [Date.now() - 3_600_000, json(bale(JERKY, 5000))],
      ],
      // And there is nothing around to gather.
      `UPDATE sitio SET due=${Date.now()}, state=json_set(state,'$.forage',0)`
    );
    await ask(0);
    const { campamento } = await tables();
    const { food, trip } = campamento.find((c) => c.owner === "persona-0");
    return { food, jerky: JSON.parse(trip).wares[JERKY] };
  };
  const before = await hour();
  assert.ok(before.jerky > 0 && before.jerky < 5000, json(before));
  await storm();
  await begin(0);
  const during = await hour();
  assert.equal(during.jerky, before.jerky);
  assert.ok(Math.abs(during.food - before.food) < 2);
});

test("Those who come out of a town that is besieged eat of it", async (t) => {
  const { ask, begin } = await world(t);
  const army = async () => costs(await ask(1)).towns[0];
  const before = await army();
  await ask(1, {
    op: "cerco",
    play: true,
    que: "salir",
    town: 2,
    troops: INSIDE.slice(0, 3),
  });
  await begin(1);
  const during = await army();
  assert.ok(during.rations > before.rations);
  assert.equal(during.mouths, before.mouths);
});

// More of them get there -------------------------------------------------------

const MORE = [20, 10, 5, 0, 1];
const help = (trip, troops = MORE) =>
  arriving("ataque", 1, 2, troops, {
    owner: 0,
    trip: { cerco: { hace: "sitiar" }, food: 100, ...trip },
  });
const mine = ({ campamento }) => {
  const camp = campamento.find((c) => c.owner === "persona-0");
  return { trip: JSON.parse(camp.trip), troops: sent(camp) };
};

for (const [name, own, more] of [
  ["horses", WITH, { horses: 3, mounts: 4 }],
  ["riders of a nation", { mounts: 10 }, { allied: WITH.allied, mounts: 4 }],
]) {
  test(`More of them get there during an assault, with ${name}`, async (t) => {
    const { ask, begin, count, edit, leave, settled, storm, tables } =
      await world(t, { own });
    await storm();
    await begin(0);
    await edit(help(more));
    await ask(0);
    assert.deepEqual(mine(await tables()).troops, MORE);
    const before = await count();
    await leave(1);
    await settled(before, 1);
  });

  test(`More of them get to a camp under attack, with ${name}`, async (t) => {
    const trip = { cerco: { hace: "romper" } };
    const { ask, begin, edit, fights, tables } = await world(t, {
      more: [
        arriving("ataque", 4, 2, [30, 0, 0, 0, 0], { owner: 3, trip }),
        "UPDATE march SET play=1",
      ],
      own,
    });
    await ask(3);
    await begin(3);
    await edit(help(more));
    await ask(0);
    const before = mine(await tables());
    assert.equal(before.troops[4], LED[4] + MORE[4]);
    await edit(`UPDATE battle SET until=${Date.now()}`);
    await ask(0);
    assert.deepEqual(await fights(), []);
    const after = mine(await tables());
    assert.equal(after.troops[4], before.troops[4]);
    if (own.allied) {
      // Some of these were in the fight.
      assert.ok(after.trip.allied > 0);
    } else {
      assert.equal(after.trip.allied, more.allied);
    }
  });
}

// Infantry on their own horses, others on lent ones, and two who scatter.
const LATE = host([6, 9, 4], { [GAUCHO]: 7, [INFANTE]: 11, [LLANERO]: 5 });
test("More units get there during an assault, and nobody is taken for another", async (t) => {
  const { ask, begin, count, edit, leave, settled, storm, tables } =
    await world(t, UNITS);
  await storm();
  await begin(0);
  await edit(help({ horses: 3, mounts: 4 }, LATE));
  await ask(0);
  assert.deepEqual(mine(await tables()).troops, LATE);
  const before = await count();
  await leave(1);
  await settled(before, 1);
  const { troops } = (await tables()).town.find((c) => c.id === 1);
  const all = [UNITS.led, LATE, rows[0][1].troops].reduce((a, b) => plus(a, b));
  assert.deepEqual(JSON.parse(troops), all);
});

test("Whoever fought for a great city that is free goes home alone", async (t) => {
  const city = GREAT[0];
  const { ask, count, edit, same, tables } = await world(t, { city });
  const before = await count();
  const { campamento, town: towns } = await tables();
  const { id, x, y } = towns.find((c) => c.city === city);
  const [chief, friend] = ["persona-0", "persona-2"].map((who) =>
    campamento.find((c) => c.owner === who)
  );
  const campo = {
    band: [{ id: friend.id, owner: friend.owner, troops: LENT }],
    camp: chief.id,
    hace: "asalto",
    town: id,
  };
  // Nobody can besiege one, so it is written here as if they could.
  await edit(
    [
      "UPDATE campamento SET troops='[0,0,0,0,0]', hero=0, trip='{}' WHERE id=?",
      [chief.id],
    ],
    [
      "INSERT INTO battle (id,owner,origin,town,x,y,troops,hero,foeowner,foe,foehero,play,foeplay,until,since,post,trip) VALUES ('asalto','persona-0',1,?1,?2,?3,?4,1,NULL,'[0,0,0]',0,1,0,?5,?6,0,?7)",
      [
        id,
        x,
        y,
        json(LED.map((n, k) => n + LENT[k])),
        Date.now() + 9e8,
        Date.now(),
        json({ ...WITH, campo }),
      ],
    ]
  );
  await ask(0);
  await same(before, 1, 3);
});
