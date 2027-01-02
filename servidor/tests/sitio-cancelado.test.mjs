import assert from "node:assert/strict";
import test from "node:test";
import {
  camp,
  INSIDE,
  LED,
  LENT,
  plus,
  rows,
  sent,
  siege,
  UNITS,
  world,
} from "./asaltos.mjs";
import { arriving, nearest, rule } from "./cerco.mjs";

// A fight of a siege may end with no winner, because somebody is not there any
// more. Whoever went to it, also those who were lent, goes back once and to
// their own caudillo, with all that they had, and the same goes for the garrison.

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
    const went = { 0: UNITS.led, 2: UNITS.others };
    for (const n of [0, 2].filter((k) => !gone.includes(k))) {
      const home = JSON.parse(towns.find((c) => c.id === n + 1).troops);
      assert.deepEqual(home, plus(went[n], rows[n][1].troops));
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
  const all = await world(t, {
    more: [camp(2, 3, [120, 50, 20, 0, 1], { mounts: 6 })],
  });
  const { ask, begin, count } = all;
  const before = await count();
  const { camps } = (await ask(0)).cercos[0];
  const contra = camps.find((c) => c.user === "Persona3").id;
  await ask(0, {
    contra,
    hero: true,
    op: "cerco",
    play: true,
    que: "pelear",
  });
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
      arriving("ataque", 4, 2, [200, 90, 10, 0, 1], {
        hero: 1,
        owner: 3,
        trip: { mounts: 6, cerco: { hace: "romper", of: "persona-1" } },
      }),
      "UPDATE march SET play=1",
      "UPDATE player SET home=0 WHERE id='persona-3'",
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

for (const [who, name] of [
  [0, "whoever leads it"],
  [1, "whoever is inside"],
  [2, "whoever lent soldiers"],
]) {
  test(`An assault goes on if ${name} is suspended`, async (t) => {
    const { ask, begin, fights, finish, peek, storm, tables } = await world(t, {
      more: [FEW],
    });
    await storm();
    await begin(0);
    const apartados = [{ id: `persona-${who}`, until: Date.now() + 9e7 }];
    assert.equal((await peek("apartados", { apartados })).status, 200);
    await ask(3);
    assert.equal((await fights()).length, 1);
    await finish(3);
    // Only for whoever is inside does nobody besiege them any more.
    const { campamento } = await tables();
    assert.equal(campamento.length, who === 1 ? 0 : 2);
  });
}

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
