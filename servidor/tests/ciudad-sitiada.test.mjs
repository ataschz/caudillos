import assert from "node:assert/strict";
import test from "node:test";
import {
  besiege,
  FEED,
  HOUR,
  nearly,
  open,
  PLACES,
  pact,
  RICH,
  rule,
  sleep,
  told,
  town,
} from "./cerco.mjs";

// The old cities are taken with a siege too, and not in an afternoon. And what
// goes around a siege: friends, chasquis, food and carts.

/** The closest city to where these tests are that is not a capital. */
function nearest() {
  const all = Array.from({ length: 40 }, (_, k) => k + 1)
    .map((k) => ({ k, x: rule(22, k, 0), y: rule(22, k, 1) }))
    .filter((c) => c.x > 0 && !rule(562, c.k));
  const far = (c) => Math.hypot(c.x - PLACES[0][0], c.y - PLACES[0][1]);
  return all.sort((a, b) => far(a) - far(b))[0];
}

test("An old city is taken with a siege, and not with cavalry alone", async (t) => {
  const city = nearest();
  const around = [
    [3, 0],
    [0, 3],
    [-3, 0],
    [0, -3],
    [3, 3],
    [-3, 3],
    [3, -3],
    [-3, -3],
  ].map(([a, b]) => [city.x + a, city.y + b]);
  const [x, y] = around.find((c) => rule(24, ...c));
  const { ask, camp, edit, until } = await open(t, {
    rows: [
      town(1, 0, [900, 0, 60, 0], { ...RICH, x, y }),
      town(2, 1, [30, 0, 0, 0], RICH),
    ],
  });
  const goal = { x: city.x, y: city.y };
  const capital = { x: rule(22, 1, 0), y: rule(22, 1, 1) };
  await ask(0, { ...besiege(2, [100, 0, 0]), ...capital }, "capitales");
  await ask(0, { ...besiege(2, [0, 0, 60]), ...goal });
  let mine = await until(0, (s) => s.cercos.length, 30);
  assert.equal(mine.cercos[0].cerrado, false, "only riders");
  const [{ id }] = mine.cercos[0].camps;
  await ask(
    0,
    { camp: id, op: "cerco", que: "asaltar" },
    "solo con caballería"
  );
  const siege = await camp(0, { ...besiege(2, [850, 0, 0]), ...goal });
  assert.equal(siege.city, city.k);
  mine = await until(0, (s) => s.cercos[0].cerrado, 3);
  // From eighty, and half more if food comes by water.
  const hours = (mine.cercos[0].cae - mine.cercos[0].desde) / HOUR;
  assert.ok(hours >= 60, String(hours));
  // Whoever goes in has its garrison, and volunteers that nobody had called.
  await edit(FEED, nearly(siege.town, 1));
  await until(0, (s) => s.cercos[0]?.etapa === "alzado", 40);
  const ruled = await until(0, (s) => s.towns.length === 2, 60);
  const won = ruled.towns.find((c) => c.city === city.k);
  const { guarnicion } = mine.cercos[0];
  assert.ok(
    won.troops[0] > guarnicion && won.troops[1] > 0,
    JSON.stringify([won.troops, guarnicion])
  );
  // The first town is still the capital.
  assert.equal(ruled.capital.town, 1);
});

test("Friends know of a siege, and whoever is inside can ask for help", async (t) => {
  const { ask, camp, edit, until } = await open(t, {
    rows: [
      town(1, 0, [200, 20, 0, 0], RICH),
      town(2, 1, [30, 0, 0, 0], RICH),
      town(3, 1, [30, 0, 0, 0], RICH),
      town(4, 2, [300, 300, 0, 0], RICH),
    ],
  });
  const siege = await camp(
    0,
    besiege(2, [170, 0, 0]),
    pact(1, 2),
    // There has to be room for what they ask for.
    "UPDATE town SET res=json_set(res,'$[1]',1000)",
    `UPDATE sitio SET state=json_set(state,'$.quiet',${Date.now() + 9e6})`
  );
  // Whoever lost a chasqui waits before they send another.
  const call = { op: "cerco", que: "pedir", town: 2, user: "Persona2" };
  await ask(1, call, "Atraparon");
  await edit("UPDATE sitio SET state=json_remove(state,'$.quiet')");
  const plea = { n: 200, op: "pedir", town: 2, what: 1 };
  const [{ id: pedido }] = (await ask(1, plea)).apoyo.open;
  const [{ id }] = siege.camps;
  // The carts of a friend stay with those who camp, and their own turn round.
  const goods = [0, 200, 0, 0, 0];
  await ask(2, { n: 200, op: "apoyar", pedido, town: 4 });
  await ask(1, { goods, op: "enviar", to: 2, town: 3 });
  const caught = await until(0, (s) => told(s, "captura"), 20);
  assert.equal(caught.cercos[0].camps[0].loot[1], 200);
  const own = await until(1, (s) => !s.marches.length, 20);
  assert.ok(told(own, "capturado"));
  // Half of the chasquis get through a closed circle.
  for (let n = 0; n < 8; n++) {
    const state = await ask(1, call);
    if (!state.cercos[0].pide) {
      break;
    }
    await sleep(HOUR * 1.1);
  }
  const sent = await ask(1);
  assert.ok(told(sent, "pedido") || told(sent, "atrapado"));
  if (told(sent, "pedido")) {
    const friend = await until(2, (s) => told(s, "auxilio"), 30);
    assert.equal(told(friend, "auxilio").parte.afuera, 170);
  }
  const { food } = (await ask(0)).cercos[0].camps[0].viveres;
  await ask(0, { camp: id, food: 500, op: "cerco", que: "vianda", town: 1 });
  await until(0, (s) => told(s, "vianda"), 20);
  await sleep(HOUR);
  assert.ok(food > 0);
  // And leaving gives the town its roads back.
  await ask(0, { camp: id, op: "cerco", que: "levantar" });
  const free = await ask(1);
  assert.deepEqual(free.cercos, []);
  assert.ok(told(free, "levantado"));
  const home = await until(0, (s) => !s.marches.length, 30);
  assert.equal(home.towns[0].troops[0], 200);
});
