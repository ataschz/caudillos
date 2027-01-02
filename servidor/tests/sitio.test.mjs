import assert from "node:assert/strict";
import test from "node:test";
import { besiege, FEED, HOUR, open, RICH, rule, told, town } from "./cerco.mjs";

// Sieges, from the camp to the change of hands. Everything here is in reglas/
// sitio.blood and servidor/src/asedio.ts.

test("A town is besieged, rises and is taken", async (t) => {
  const { ask, edit, until } = await open(t, {
    rows: [
      town(1, 0, [200, 20, 0, 0], RICH),
      town(2, 1, [30, 0, 0, 0]),
      town(3, 1, [5, 0, 0, 0]),
    ],
  });
  await ask(0, besiege(2, [20, 0, 0]), "al menos 30 soldados");
  await ask(0, besiege(2, [200, 20, 0]));
  await until(0, (s) => s.cercos?.length, 20);
  await edit(FEED);
  let mine = await ask(0);
  const [siege] = mine.cercos;
  assert.equal(siege.etapa, "cerco");
  assert.equal(siege.propio, false);
  assert.equal(siege.lealtad, undefined, "only its caudillo knows the number");
  assert.ok(siege.cerrado, JSON.stringify(siege));
  let theirs = await ask(1);
  const held = theirs.cercos[0];
  assert.ok(held.propio && held.lealtad > 20);
  assert.ok(told(theirs, "sitiado") && told(theirs, "cerrado"));
  // Nothing goes in or out, and nothing is gathered.
  const besieged = theirs.towns.find((x) => x.id === 2);
  assert.equal(
    besieged.gives.reduce((a, b) => a + b),
    0
  );
  await ask(
    1,
    {
      goods: [10, 0, 0, 0, 0],
      op: "enviar",
      to: 3,
      town: 2,
    },
    "cerco cerrado"
  );
  // It does not fall before the hours that its loyalty holds.
  const began = held.desde;
  assert.ok(held.cae - began >= 47 * HOUR, String((held.cae - began) / HOUR));
  theirs = await until(1, (s) => s.cercos[0]?.etapa === "alzado", 80);
  assert.ok(Date.now() - began >= 47 * HOUR);
  assert.ok(told(theirs, "sublevado") && told(theirs, "lealtad"));
  // Its soldiers went to the other town, and it does not obey.
  await ask(1, { op: "construir", town: 2, what: 6 }, "se sublevó");
  assert.deepEqual(
    theirs.towns.find((x) => x.id === 2).troops.slice(0, 3),
    [0, 0, 0]
  );
  mine = await until(0, (s) => s.towns.length === 2, 40);
  const [, taken] = mine.towns;
  assert.equal(taken.id, 2);
  assert.ok(taken.loyalty.value <= 35);
  assert.ok(taken.raiz.share < 1 && !taken.raiz.at, "it is one more town");
  assert.ok(
    taken.troops[0] + taken.troops[1] + taken.troops[2] >=
      rule(560, taken.people) - 1
  );
  assert.ok(told(mine, "tomado"));
  assert.deepEqual(mine.cercos, []);
  theirs = await ask(1);
  assert.deepEqual(
    theirs.towns.map((x) => x.id),
    [3]
  );
  assert.equal(theirs.capital.town, 3, "the oldest one left is the capital");
  assert.ok(told(theirs, "perdido"));
});
