import assert from "node:assert/strict";
import test from "node:test";
import { PUB, STALLS } from "../../reglas/negocios.js";
import {
  besiege,
  HOUR,
  nearly,
  open,
  PLACES,
  RICH,
  rule,
  sleep,
  told,
  town,
} from "./cerco.mjs";

// What goes on inside a town under siege, and with what hangs from it: wages,
// firewood, its shops, the cabildo, a rich place and whoever raids it. See
// servidor/src/asedio.ts.

const [FOOD, WOOD, GOLD] = [0, 1, 2];
const FAMILIES = 2;
/** Warriors, or guests if their nation is at peace. */
const OMENS = new Set(["malon", "visita"]);
/** Nobody gets used to wages nor to burning wood any more. */
const SETTLED = "UPDATE town SET calm=0, warm=0, folk='[]', people=400";
/** With a mercado and a first shop. */
const STREET = new Array(STALLS[0] + 1)
  .fill(0)
  .map((_, n) =>
    n === STALLS[0] ? 3 : ([...RICH.levels.slice(0, 7), 6, 0, 6][n] ?? 0)
  );
const pair = (more = {}, men = 300) => [
  town(1, 0, [men, 20, 0, 0], RICH),
  town(2, 1, [60, 0, 0, 0], { ...RICH, ...more }),
];

test("A closed town gathers nothing, and still has to pay for itself", async (t) => {
  const { ask, camp, edit } = await open(t, {
    rows: pair({}, 400),
  });
  await edit(
    SETTLED,
    `UPDATE town SET levels='${JSON.stringify(STREET)}', shops='[${PUB},0,0,0]' WHERE id=2`
  );
  const ours = async (n) => (await ask(n)).towns[0];
  const [before, home] = [await ours(1), await ours(0)];
  assert.ok(before.rates.every((n) => n > 0));
  await camp(0, besiege(2, [300, 0, 0]), nearly(2, 90));
  const after = await ours(1);
  // It eats, burns wood and pays its soldiers, and nothing comes in.
  assert.deepEqual(after.gives, [0, 0, 0, 0, 0]);
  assert.ok(after.rates[FOOD] < 0 && after.rates[WOOD] < 0);
  // A shop sells to the neighbours, and without it there are only wages.
  await ask(1, { op: "negocio", que: "cerrar", town: 2, what: STALLS[0] });
  const shut = await ours(1);
  assert.equal(shut.shops[0], -PUB);
  assert.ok(shut.rates[GOLD] < Math.min(0, after.rates[GOLD]));
  // Those who camp still count as soldiers of their town, and are paid there.
  const host = await ours(0);
  assert.equal(host.mouths, home.mouths);
  assert.equal(host.wages, 300 * rule(87, 0));
});

test("The cabildo does not offer people to a town under siege", async (t) => {
  const { ask, camp, edit } = await open(t, { rows: pair() });
  const about = `UPDATE asunto SET kind=${FAMILIES}, at=at-900000000`;
  const roomy = `UPDATE town SET people=100, folk='[]', barred=${Date.now() + 9e9} WHERE id=2`;
  await edit(about, roomy);
  assert.equal((await ask(1)).cabildo.kind, FAMILIES);
  await camp(0, besiege(2, [60, 0, 0]), nearly(2, 90), about, roomy);
  const { cabildo } = await ask(1);
  assert.notEqual(cabildo.kind, FAMILIES);
  // What it does offer may be answered.
  await ask(1, { asunto: cabildo.kind, fallo: 1, op: "cabildo" });
});

test("What they get from a rich place is for those who wait outside", async (t) => {
  const [x, y] = [PLACES[1][0], PLACES[1][1] + 2];
  const { ask, camp, edit, until } = await open(t, { rows: pair() });
  await edit([
    "INSERT INTO veta (id,x,y,kind,size,left,at) VALUES (1,?,?,0,1,?,?)",
    [x, y, rule(391, 0, 1), Date.now()],
  ]);
  const work = { hands: 10, op: "faena", town: 2, troops: [5, 0, 0], x, y };
  await ask(1, work);
  await until(1, (s) => s.posts.length, 30);
  await camp(0, besiege(2, [250, 0, 0]), nearly(2, 90));
  const theirs = await until(1, (s) => told(s, "capturado"), 60);
  assert.equal(theirs.posts.length, 1, "they are still at work");
  const [lost, got] = [
    told(theirs, "capturado"),
    told(await ask(0), "captura"),
  ];
  const all = (loot) => loot.reduce((a, b) => a + b);
  assert.ok(all(lost.loot) > 0 && all(got.loot) > 0);
  await ask(1, work, "cerco cerrado");
});

test("Nobody raids a closed town, and an open one as always", async (t) => {
  const { ask, camp, until } = await open(t, {
    env: { DOMINIOS_SUERTE: "1" },
    rows: pair(),
  });
  const fate = () => [
    "DELETE FROM report",
    `UPDATE fate SET at=${Date.now() + 9e9}`,
    `UPDATE fate SET at=${Date.now()} WHERE owner='persona-1'`,
  ];
  const raids = (s) => s.reports.filter((r) => OMENS.has(r.kind)).length;
  const { camps } = await camp(
    0,
    besiege(2, [250, 0, 0]),
    nearly(2, 90),
    ...fate()
  );
  await sleep(HOUR);
  assert.equal(raids(await ask(1)), 0);
  // Somebody who camps there and does not close it protects nobody.
  await ask(0, { camp: camps[0].id, op: "cerco", que: "levantar" });
  await until(0, (s) => !(s.marches.length || s.cercos.length));
  await camp(0, besiege(2, [40, 0, 0]), nearly(2, 90), ...fate());
  await until(1, raids, 5);
});
