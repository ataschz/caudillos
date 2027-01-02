import assert from "node:assert/strict";
import test from "node:test";
import {
  besiege,
  FEED,
  HOUR,
  LONG_AGO,
  nearest,
  nearly,
  open,
  pact,
  RICH,
  rule,
  still,
  told,
  town,
} from "./cerco.mjs";
import { landed } from "./past.mjs";

// The old cities are taken with a siege too, and not in an afternoon. And what
// goes around a siege: friends, chasquis, food and carts.

/** The nearest old city, and some land next to it. */
function beside() {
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
  return { city, x, y };
}

test("An old city is taken with a siege, and not with cavalry alone", async (t) => {
  const { city, x, y } = beside();
  const { ask, camp, edit, until } = await open(t, {
    rows: [
      town(1, 0, [900, 900, 60, 0], { ...RICH, x, y }),
      town(2, 1, [30, 0, 0, 0], RICH),
    ],
  });
  const goal = { x: city.x, y: city.y };
  const capital = { x: rule(22, 1, 0), y: rule(22, 1, 1) };
  await ask(0, { ...besiege(2, [100, 0, 0]), ...capital }, "metrópoli");
  // With enough to eat until somebody looks, and nobody eats it at home.
  await edit(
    `UPDATE town SET herd=json_set(herd,'$.mules',2000), at=${Date.now() + 9e6} WHERE id=1`
  );
  const riders = { ...besiege(2, [0, 0, 60]), ...goal, viveres: 200 };
  const first = await camp(0, riders);
  assert.equal(first.cerrado, false, "only riders");
  const [{ id }] = first.camps;
  await ask(
    0,
    { camp: id, op: "cerco", que: "asaltar" },
    "solo con caballería"
  );
  const siege = await camp(0, { ...besiege(2, [0, 850, 0]), ...goal });
  assert.equal(siege.city, city.k);
  const mine = await until(0, (s) => s.cercos[0].cerrado, 3);
  // From eighty, and half more if food comes by water.
  assert.equal(mine.cercos[0].aguanta, 2);
  assert.equal(mine.cercos[0].cae, undefined);
  // Whoever goes in has its garrison, and volunteers that nobody had called.
  await edit(FEED, nearly(siege.town, 1));
  const ruled = await until(0, (s) => s.towns.length === 2, 60);
  const won = ruled.towns.find((c) => c.city === city.k);
  const { guarnicion } = mine.cercos[0];
  assert.ok(
    won.troops[1] > guarnicion && won.troops[0] > 0,
    JSON.stringify([won.troops, guarnicion])
  );
  // The first town is still the capital.
  assert.equal(ruled.capital.town, 1);
});

test("Lancers go on horseback: as many as it takes do not close a city", async (t) => {
  const { city, x, y } = beside();
  const { ask, camp, until } = await open(t, {
    rows: [town(1, 0, [900, 0, 0, 0], { ...RICH, x, y })],
  });
  const goal = { x: city.x, y: city.y };
  const { camps } = await camp(0, { ...besiege(2, [850, 0, 0]), ...goal });
  const { cerrado, fuerza, hace } = (await until(0, (s) => s.cercos.length, 3))
    .cercos[0];
  assert.ok(fuerza >= hace, JSON.stringify([fuerza, hace]));
  assert.equal(cerrado, false);
  await ask(
    0,
    { camp: camps[0].id, op: "cerco", que: "asaltar" },
    "los lanceros van a caballo"
  );
});

test("Friends know of a siege, and whoever is inside can ask for help", async (t) => {
  const { ask, camp, edit, jump, until } = await open(t, {
    rows: [
      town(1, 0, [200, 20, 0, 0], RICH),
      town(2, 1, [30, 0, 0, 0], RICH),
      town(3, 1, [30, 0, 0, 0], RICH),
      town(4, 2, [300, 300, 0, 0], RICH),
    ],
    since: LONG_AGO,
  });
  const siege = await camp(
    0,
    besiege(2, [170, 0, 0]),
    pact(1, 2),
    // There has to be room for what they ask for.
    "UPDATE town SET res=json_set(res,'$[1]',1000)",
    still(2, 90),
    `UPDATE sitio SET state=json_set(state,'$.quiet',${Date.now() + 9e6})`
  );
  // Whoever lost a chasqui waits before they send another.
  const call = { op: "cerco", que: "pedir", town: 2, user: "Persona2" };
  await ask(1, call, "Atraparon");
  await edit(
    "UPDATE sitio SET state=json_remove(state,'$.quiet')",
    still(2, 90)
  );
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
  const sent = await ask(1, call);
  assert.ok(told(sent, "pedido") && !sent.cercos[0].pide);
  // One at a time to each friend. It gets there half way through its trip.
  const rider = sent.marches.find((m) => m.carta);
  if (rider && (rider.depart + rider.arrive) / 2 > Date.now() + 500) {
    await ask(1, call, "Ya va un chasqui");
  }
  const friend = await until(2, (s) => told(s, "auxilio"), 30);
  assert.equal(told(friend, "auxilio").parte.afuera, 170);
  // From now on an hour takes an hour, so nobody eats while this looks.
  await jump(0, still(2, 50));
  const larder = async () => (await ask(0)).cercos[0].camps[0].viveres.food;
  const before = await larder();
  await ask(0, { camp: id, food: 500, op: "cerco", que: "vianda", town: 1 });
  await edit(landed());
  await until(0, (s) => told(s, "vianda"), 20);
  // What they ate in the meantime is next to nothing.
  const grew = (await larder()) - before;
  assert.ok(grew > 0 && grew <= 500, String(grew));
  // And leaving gives the town its roads back.
  await ask(0, { camp: id, op: "cerco", que: "levantar" });
  const free = await ask(1);
  assert.deepEqual(free.cercos, []);
  assert.ok(told(free, "levantado"));
  await edit(landed());
  const home = await until(0, (s) => !s.marches.length, 30);
  assert.equal(home.towns[0].troops[0], 200);
});

test("One rifleman who gets tired does not take a thousand lancers into a city", async (t) => {
  const { city, x, y } = beside();
  const { ask, camp, edit, peek, until } = await open(t, {
    rows: [town(1, 0, [1010, 20, 0, 0], { ...RICH, x, y })],
  });
  const goal = { x: city.x, y: city.y };
  const { camps } = await camp(0, { ...besiege(2, [1000, 1, 0]), ...goal });
  await until(0, (s) => s.cercos[0]?.cerrado, 5);
  const storm = { camp: camps[0].id, op: "cerco", play: true, que: "asaltar" };
  // He can go when it is announced, and by the time it begins it is over twelve
  // hours that he camps there.
  await edit(`UPDATE campamento SET food=1e6, since=${Date.now() + 9e6}`);
  await ask(0, storm);
  await edit(
    `UPDATE campamento SET since=${Date.now() - 20 * HOUR}`,
    `UPDATE battle SET until=${Date.now()}`
  );
  const state = await until(0, (s) => told(s, "sinasalto"), 5);
  assert.equal((await peek("respaldo")).data.tables.battle.length, 0);
  assert.equal(state.reports.filter((r) => r.won !== undefined).length, 0);
  assert.ok(state.cercos[0].camps[0].troops[0] > 900);
  // And from then on it is not even announced.
  await ask(0, storm, "solo con caballería");
});
