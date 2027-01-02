import assert from "node:assert/strict";
import test from "node:test";
import {
  besiege,
  HOUR,
  LONG_AGO,
  march,
  open,
  pact,
  RICH,
  told,
  town,
} from "./cerco.mjs";

// The battles of a siege. See servidor/src/asalto.ts.

const count = (troops) => troops[0] + troops[1] + troops[2];

test("The garrison comes out and breaks the circle", async (t) => {
  const { ask, camp, until } = await open(t, {
    rows: [
      town(1, 0, [200, 0, 0, 0], RICH),
      town(2, 1, [200, 100, 40, 0], RICH),
    ],
  });
  const siege = await camp(0, besiege(2, [60, 0, 0]));
  const held = await ask(1);
  assert.equal(siege.cerrado, false, "sixty do not close it");
  assert.ok(siege.cubierto > 0 && siege.cubierto < 1);
  // Half closed, the fields give less and carts go through.
  const [theirs] = held.towns;
  assert.ok(theirs.gives[1] > 0);
  await ask(1, {
    caballos: 5,
    op: "cerco",
    que: "salir",
    town: 2,
    troops: [180, 90, 30],
  });
  const after = await until(
    1,
    (s) =>
      !s.cercos.length && told(s, "levantado") === undefined && told(s, "roto"),
    20
  );
  const battle = after.reports.find(
    (r) => r.kind === "batalla" || r.won !== undefined
  );
  assert.ok(battle?.won, JSON.stringify(after.reports.slice(0, 4)));
  assert.ok(count(after.towns[0].troops) > 250, "they are back inside");
  assert.ok(after.towns[0].loyalty.value >= 60);
  const mine = await ask(0);
  assert.deepEqual(mine.cercos, []);
  assert.ok(
    mine.reports.some(
      (r) => r.won === false && r.place.startsWith("Campamento")
    )
  );
});

test("A town that left word comes out by itself", async (t) => {
  const { ask, until } = await open(t, {
    rows: [
      town(1, 0, [200, 0, 0, 0], RICH),
      town(2, 1, [200, 100, 40, 0], RICH),
    ],
  });
  await ask(1, { op: "cerco", que: "consigna", sally: true, town: 2 });
  await ask(0, besiege(2, [60, 0, 0]));
  const after = await until(1, (s) => told(s, "roto"), 30);
  assert.deepEqual(after.cercos, []);
});

test("Somebody from outside breaks the circle and goes in", async (t) => {
  const { ask, camp, until } = await open(t, {
    rows: [
      town(1, 0, [300, 20, 0, 0], RICH),
      town(2, 1, [30, 0, 0, 0], RICH),
      town(3, 2, [300, 200, 50, 0], RICH),
      town(4, 1, [20, 0, 0, 0], RICH),
    ],
  });
  const siege = await camp(0, besiege(2, [160, 0, 0]), pact(1, 2));
  assert.ok(siege.cerrado);
  const friend = await ask(2);
  assert.equal(friend.cercos.length, 1, "a friend knows of it");
  assert.equal(friend.cercos[0].lealtad, undefined);
  const way = { enters: true, hace: "romper" };
  await ask(
    2,
    { ...march(2, [200, 150, 0]), hero: true, sitio: way, town: 3 },
    "no van el caudillo"
  );
  await ask(2, { ...march(2, [200, 150, 0]), sitio: way, town: 3 });
  const after = await until(1, (s) => told(s, "roto"), 30);
  assert.deepEqual(after.cercos, []);
  const lent = after.towns.find((x) => x.id === 2);
  assert.ok(JSON.stringify(after).includes("Persona2"));
  assert.ok(lent);
  const theirs = await ask(2);
  assert.ok(
    theirs.reports.some((r) => r.won),
    "and they won"
  );
});

test("Help that was sent to a closed town has to fight its way in", async (t) => {
  const { ask, camp, until } = await open(t, {
    rows: [
      town(1, 0, [300, 20, 0, 0], RICH),
      town(2, 1, [30, 0, 0, 0], RICH),
      town(3, 1, [60, 0, 0, 0], RICH),
    ],
  });
  await camp(0, besiege(2, [200, 0, 0]));
  const [x, y] = [(await ask(1)).towns[0].x, (await ask(1)).towns[0].y];
  await ask(1, {
    kind: "refuerzo",
    op: "marchar",
    town: 3,
    troops: [20, 0, 0],
    x,
    y,
  });
  const after = await until(
    1,
    (s) => s.reports.some((r) => r.won === false),
    30
  );
  assert.equal(after.cercos[0].cerrado !== undefined, true);
  // Told to go around, they go back to the other town without a fight.
  await ask(1, { aside: true, op: "cerco", que: "consigna", town: 2 });
  await until(1, (s) => s.cercos[0].cerrado && !s.marches.length, 20);
  await ask(1, {
    kind: "refuerzo",
    op: "marchar",
    town: 3,
    troops: [20, 0, 0],
    x,
    y,
  });
  await until(1, (s) => told(s, "desviados"), 30);
});

test("An assault has all the defences in front and takes no town", async (t) => {
  const { ask, camp, edit, jump, until } = await open(t, {
    rows: [
      town(1, 0, [300, 200, 50, 0], RICH),
      town(2, 1, [10, 0, 0, 0], RICH),
    ],
    since: LONG_AGO,
  });
  // It began days ago, so nothing holds its loyalty any more.
  const siege = await camp(0, besiege(2, [250, 150, 0]));
  await jump(
    0,
    `UPDATE town SET mood=json_set(mood,'$.value',60,'$.siege.from',0,'$.siege.began',${Date.now() - 200 * HOUR}) WHERE id=2`
  );
  const [{ id }] = siege.camps;
  const before = (await ask(1)).cercos[0].lealtad;
  await ask(0, { camp: id, op: "cerco", que: "asaltar" });
  await edit(`UPDATE battle SET until=${Date.now()}`);
  const after = await until(0, (s) => told(s, "golpe"), 30);
  assert.equal(after.towns.length, 1);
  const [battle] = after.reports.filter((r) => r.won !== undefined);
  assert.ok(battle.won && battle.loot.every((n) => !n), "there is no loot");
  assert.ok(count(after.cercos[0].camps[0].troops) > 300, "back in the camp");
  const theirs = await ask(1);
  const { lealtad } = theirs.cercos[0];
  assert.ok(lealtad <= before - 20, `${before} ${lealtad}`);
  assert.ok(theirs.cercos[0].cerrado);
});
