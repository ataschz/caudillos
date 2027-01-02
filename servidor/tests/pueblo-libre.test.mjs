import assert from "node:assert/strict";
import test from "node:test";
import {
  besiege,
  march,
  nearly,
  open,
  PLACES,
  RICH,
  told,
  town,
} from "./cerco.mjs";

// What is left when nobody goes in, and what happens to a siege when one of the
// two is not there any more.

test("A free town is plundered, and in the end it is a ruin", async (t) => {
  const { ask, camp, edit, until } = await open(t, {
    rows: [
      town(1, 0, [200, 20, 0, 0], RICH),
      town(2, 1, [30, 0, 0, 0], RICH),
      town(3, 1, [30, 0, 0, 0], RICH),
    ],
  });
  await camp(
    0,
    besiege(2, [170, 0, 0]),
    nearly(2, 2),
    "UPDATE town SET res='[0,0,0,0,0]', levels=json_set(levels,'$[1]',0,'$[2]',0,'$[3]',0,'$[4]',0) WHERE id=1"
  );
  await until(0, (s) => told(s, "falta"), 40);
  await until(0, (s) => !s.marches.length, 30);
  await edit("UPDATE town SET res='[5000,5000,5000,5000,5000]'");
  const raid = march(2, [190, 0, 0]);
  await ask(0, raid);
  const back = await until(
    0,
    (s) => !s.marches.length && s.towns[0].res[1] > 5100,
    40
  );
  assert.equal(back.towns.length, 1, "a raid does not give it to anybody");
  await edit("UPDATE sitio SET until=1, due=1 WHERE town=2");
  await ask(0);
  await ask(0, raid, "Ahí");
  assert.deepEqual(
    (await ask(1)).towns.map((x) => x.id),
    [3]
  );
});

test("A siege ends when either of the two is gone", async (t) => {
  const { ask, camp, peek, until } = await open(t, {
    rows: [
      town(1, 0, [200, 20, 0, 0], RICH),
      town(2, 1, [30, 0, 0, 0], RICH),
      town(3, 2, [200, 20, 0, 0], RICH),
      town(4, 1, [30, 0, 0, 0], RICH),
    ],
  });
  await camp(0, besiege(2, [170, 0, 0]));
  await camp(2, {
    ...besiege(4, [170, 0, 0]),
    town: 3,
    x: PLACES[3][0],
    y: PLACES[3][1],
  });
  assert.equal((await ask(1)).cercos.length, 2);
  // Whoever besieged the first one leaves the game.
  assert.equal((await peek("olvidar", { id: "persona-0" })).status, 200);
  const left = await ask(1);
  assert.deepEqual(
    left.cercos.map((c) => c.town),
    [4]
  );
  // And then whoever was inside the other one.
  assert.equal((await peek("olvidar", { id: "persona-1" })).status, 200);
  const home = await until(2, (s) => !s.marches.length, 30);
  assert.deepEqual(home.cercos, []);
  assert.equal(home.towns[0].troops[0], 200);
});
