import assert from "node:assert/strict";
import { test } from "node:test";
import { bale, JERKY } from "../../reglas/generos.js";
import {
  besiege,
  FEED,
  nearly,
  open,
  RICH,
  rule,
  told,
  town,
} from "./cerco.mjs";

// How long a town holds out: what it has to eat counts, and so does an assault,
// but it never falls before the least that its loyalty allows.

const LOYAL = 60;
/** Real hours with food and without it, which is as soon as it can be. */
const FED = LOYAL / rule(565, 3);
const LEAST = LOYAL / (LOYAL - rule(506, LOYAL, 1));
const MANY = 1_000_000;
const food = (id, many) =>
  `UPDATE town SET res=json_set(res,'$[0]',${many}) WHERE id=${id}`;

/** Loyalty goes down when the hour strikes, so these tests only go by whole
 * hours, and leave room for one that strikes meanwhile. */
const SOON = 2;

/** Somebody camps around several towns, and the count begins. `at` lets the
 * hours go by and tells how each town is then. */
async function closed(t, places, ...stores) {
  const world = await open(t, {
    factions: [2, 3, 1],
    rows: [
      town(1, 0, [300 * places.length, 0, 0, 0], RICH),
      ...places.map((id) => town(id, 1, [30, 0, 0, 0], RICH)),
      town(5, 1, [5, 0, 0, 0]),
    ],
    // Before the revision nobody has any loyalty.
    since: new Date(Date.now() - 30 * 86_400_000).toISOString(),
  });
  for (const id of places) {
    await world.ask(0, besiege(id, [280, 0, 0]));
  }
  await world.until(0, (s) => s.cercos.length === places.length);
  const fresh = places.map((id) => nearly(id, LOYAL));
  let now = 0;
  await world.jump(0, FEED, ...stores, ...fresh);
  const at = async (hour) => {
    await world.ask(1);
    await world.jump(hour - now);
    now = hour;
    const { cercos } = await world.ask(1);
    return places.map((id) => cercos.find((c) => c.town === id));
  };
  return { ...world, at };
}
const stages = (sieges) => sieges.map((s) => s.etapa);

test("A town with food holds out for longer, and dried meat is food", async (t) => {
  assert.ok(FED >= LEAST * 1.2, "having food is worth something");
  const [full, empty, dried] = [2, 3, 4];
  const { at } = await closed(
    t,
    [full, empty, dried],
    food(full, MANY),
    food(empty, 0),
    food(dried, 0),
    [
      "UPDATE town SET wares=? WHERE id=?",
      [JSON.stringify({ stock: bale(JERKY, MANY) }), dried],
    ]
  );
  const before = await at(LEAST - 1);
  assert.deepEqual(stages(before), ["cerco", "cerco", "cerco"]);
  const [fed, hungry, meat] = before.map((s) => s.lealtad);
  assert.ok(hungry < 2.5, `${hungry}`);
  const left = LOYAL - (LEAST - 1) * rule(565, 3);
  for (const value of [fed, meat]) {
    assert.ok(Math.abs(value - left) < 1.1, `${value} ${left}`);
  }
  assert.deepEqual(stages(await at(LEAST + SOON)), [
    "cerco",
    "alzado",
    "cerco",
  ]);
  assert.deepEqual(stages(await at(FED - SOON)), ["cerco", "alzado", "cerco"]);
  const after = await at(FED + SOON);
  assert.deepEqual(stages(after), ["alzado", "alzado", "alzado"]);
});

test("A won assault brings the fall forward, and never before the least", async (t) => {
  const [stormed, quiet] = [2, 3];
  const { ask, at, edit } = await closed(
    t,
    [stormed, quiet],
    food(stormed, MANY),
    food(quiet, MANY)
  );
  const assault = async () => {
    await edit(`UPDATE town SET troops='[5,0,0,0,0]' WHERE id=${stormed}`);
    const { camps } = (await ask(0)).cercos.find((c) => c.town === stormed);
    await ask(0, { camp: camps[0].id, op: "cerco", que: "asaltar" });
    await edit(`UPDATE battle SET until=${Date.now()}`, "DELETE FROM report");
    assert.ok(told(await ask(0), "golpe"), "they won");
    return (await ask(1)).cercos.find((c) => c.town === stormed);
  };
  const late = LEAST - 8;
  const [before] = await at(late);
  const after = await assault();
  // It takes what it can, and no more than what the hours allow.
  assert.ok(after.lealtad < before.lealtad - 1);
  assert.ok(Math.abs(after.lealtad - rule(506, LOYAL, late)) < 1);
  await at(LEAST - 2);
  const again = await assault();
  assert.equal(again.etapa, "cerco");
  assert.ok(again.lealtad > 0, `${again.lealtad}`);
  assert.deepEqual(stages(await at(LEAST - 1)), ["cerco", "cerco"]);
  // With the same food, the other one still holds out.
  assert.deepEqual(stages(await at(LEAST + SOON)), ["alzado", "cerco"]);
  assert.deepEqual(stages(await at(FED - SOON)), ["alzado", "cerco"]);
});
