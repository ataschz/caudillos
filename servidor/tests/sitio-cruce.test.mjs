import assert from "node:assert/strict";
import test from "node:test";
import {
  besiege,
  FEED,
  nearest,
  nearly,
  open,
  RICH,
  RUSH,
  rule,
  sleep,
  still,
  told,
  town,
} from "./cerco.mjs";

// What sieges have to do with going out to meet somebody on the road, and with
// the end of the season.

const DAY = 86_400_000;
/** Going out to meet somebody opens three days after the revision. */
const LATER = new Date(Date.now() - 4 * DAY).toISOString();

test("An army that goes to a siege is met on the road, wins and camps", async (t) => {
  const { ask, until } = await open(t, {
    rows: [
      town(1, 0, [500, 40, 0, 0], RICH),
      town(3, 1, [30, 0, 60, 0], RICH),
      town(4, 1, [30, 0, 0, 0], RICH),
    ],
    // Nobody goes out to a place that is closer than a second.
    rush: 600,
    since: LATER,
  });
  const sent = await ask(0, besiege(4, [200, 20, 0]));
  const [{ id }] = sent.marches;
  // Until they come out of the fog.
  await sleep((sent.marches[0].arrive - Date.now()) * 0.4);
  await ask(1, {
    march: id,
    op: "cruce",
    orden: "pelear",
    town: 3,
    troops: [0, 0, 10],
  });
  const met = await until(0, (s) => s.cercos.length, 200);
  assert.ok(
    met.reports.some((r) => r.kind === "cruce" && r.text.includes("Ganó")),
    JSON.stringify(met.reports)
  );
  // They go on to do what they had been told.
  const [{ camps }] = met.cercos;
  assert.ok(camps[0].mio && camps[0].troops[0] > 150, JSON.stringify(camps));
});

test("The guard of a town that falls is gone", async (t) => {
  const { ask, camp, peek, until } = await open(t, {
    rows: [
      town(1, 0, [500, 40, 0, 0], RICH),
      town(2, 1, [30, 0, 0, 0], RICH),
      town(3, 1, [30, 0, 0, 0], RICH),
    ],
    since: LATER,
  });
  const guards = async () =>
    (await peek("respaldo")).data.tables.vigilar.map((g) => g.place);
  await ask(1, { detener: true, op: "vigilar", town: 2 });
  assert.deepEqual(await guards(), [2]);
  await camp(0, besiege(2, [350, 0, 0]), nearly(2, 30));
  await until(0, (s) => s.towns.length === 2, 80);
  assert.deepEqual(await guards(), []);
});

test("After the last battle of the season every siege is lifted", async (t) => {
  const city = nearest();
  const { ask, camp, edit, until } = await open(t, {
    rows: [town(1, 0, [500, 40, 0, 0], RICH), town(2, 1, [30, 0, 0, 0], RICH)],
  });
  // Also those of a city that belongs to nobody. Nobody goes hungry in either
  // of them, nor does the town fall, however long it takes to get here.
  const stay = { viveres: 48 };
  await camp(
    0,
    { ...besiege(2, [100, 0, 0], stay), x: city.x, y: city.y },
    "UPDATE town SET herd=json_set(herd,'$.mules',900)"
  );
  await ask(0, besiege(2, [300, 0, 0], stay));
  await until(0, (s) => s.cercos.length === 2, 60);
  await edit(
    FEED,
    still(2, 45),
    `UPDATE era SET start=${Math.floor(Date.now() - ((rule(73) + 1) * DAY) / RUSH)}`
  );
  const ended = await until(0, (s) => !s.cercos.length, 20);
  assert.ok(told(ended, "bond"), JSON.stringify(ended.reports));
  assert.deepEqual(
    ended.towns.map((x) => x.id),
    [1]
  );
  const back = await until(0, (s) => !s.marches.length, 60);
  assert.ok(back.towns[0].troops[0] > 480);
  await ask(0, besiege(2, [300, 0, 0]), "guerra");
});

test("Ante una ciudad cerrada el sitiador se queda con la carga y la escolta vuelve entera al pueblo", async (t) => {
  const city = nearest();
  const { ask, camp, until } = await open(t, {
    rows: [town(1, 0, [0, 900, 0, 0], RICH), town(2, 1, [30, 0, 0, 0], RICH)],
    since: LATER,
  });
  const siege = await camp(0, {
    ...besiege(2, [0, 850, 0]),
    x: city.x,
    y: city.y,
  });
  assert.equal(siege.city, city.k);
  await until(0, (s) => s.cercos[0]?.cerrado);
  const give = [1, 2, 3, 4].find((g) => rule(201, city.k, g));
  const sent = await ask(1, {
    amount: 100,
    city: city.k,
    escolta: [3, 0, 0],
    give,
    op: "comerciar",
    town: 2,
  });
  assert.equal(sent.towns[0].troops[0], 27);
  assert.ok(sent.marches[0].escolta);
  const caught = await until(0, (s) => told(s, "captura"), 60);
  assert.equal(caught.cercos[0].camps[0].loot[give], 100);
  const home = await until(1, (s) => !s.marches.length, 60);
  assert.equal(home.towns[0].troops[0], 30);
  assert.ok(told(home, "capturado"));
});

test("El botín de una columna que se defendió viaja hasta el cerco y lo captura el sitiador", async (t) => {
  const { ask, camp, edit, until } = await open(t, {
    rows: [
      town(1, 0, [300, 20, 0, 0], RICH),
      town(2, 1, [30, 0, 0, 0], RICH),
      town(3, 2, [30, 0, 0, 0], RICH),
      town(4, 1, [5, 0, 0, 0], RICH),
    ],
    since: LATER,
    loyal: 100,
  });
  const siege = await camp(0, besiege(2, [280, 0, 0]));
  assert.ok(siege.cerrado);
  const before = (await ask(1)).towns[0];
  const trip = {
    horses: 4,
    spoils: [0, 0, 0, 0, 0, 0, 3],
    bounty: { goods: [0, 55, 0, 0, 0], horses: 4, mules: 0 },
  };
  await edit([
    "INSERT INTO march (owner,kind,origin,x,y,fx,fy,hero,play,name,troops,loot,depart,arrive,trip) SELECT a.owner,'venta',a.id,b.x,b.y,a.x,a.y,0,0,'','[0,0,0,0,0]','[0,55,0,0,0]',?,?,? FROM town a, town b WHERE a.id=2 AND b.id=3",
    [Date.now() - 2000, Date.now() - 1, JSON.stringify(trip)],
  ]);
  const caught = await until(0, (s) => told(s, "captura"), 30);
  const loot = told(caught, "captura").loot;
  assert.equal(loot[1], 55);
  assert.equal(loot[5], 4);
  assert.equal(loot[13], 3);
  const home = (await ask(1)).towns[0];
  assert.equal(home.herd.horses, before.herd.horses);
  assert.equal(home.wares.stock[6], before.wares.stock[6]);
});

test("La tropa come en el campamento y vuelve del sitio con lo que sobra", async (t) => {
  const { ask, until } = await open(t, {
    rows: [town(1, 0, [500, 40, 0, 0], RICH), town(2, 1, [30, 0, 0, 0], RICH)],
    since: LATER,
    loyal: 100,
  });
  const sent = await ask(0, besiege(2, [280, 0, 0], { viveres: 12 }));
  const stock = sent.marches[0].viveres.food;
  const arrived = await until(0, (s) => s.cercos.length);
  const [camp] = arrived.cercos[0].camps;
  assert.ok(camp.viveres.food > 0 && camp.viveres.food <= stock);
  const back = await ask(0, { camp: camp.id, op: "cerco", que: "levantar" });
  assert.ok(back.marches[0].viveres.food > 0);
  const home = await until(0, (s) => !s.marches.length);
  assert.equal(home.towns[0].troops[0], 500);
});

for (const refuge of [true, false]) {
  test(
    refuge
      ? "Con el pueblo sitiado, la carreta de víveres entrega el sobrante en otro pueblo propio"
      : "Si cierran el único pueblo mientras viaja la carreta de víveres, el sitiador se queda con el sobrante",
    async (t) => {
      const { ask, camp, edit, until } = await open(t, {
        rows: [
          town(1, 0, [300, 20, 0, 0], RICH),
          town(2, 1, [30, 0, 0, 0], RICH),
          ...(refuge ? [town(3, 1, [30, 0, 0, 0], RICH)] : []),
        ],
        since: LATER,
        loyal: 100,
      });
      assert.ok((await camp(0, besiege(2, [280, 0, 0]))).cerrado);
      await edit([
        "INSERT INTO march (owner,kind,origin,x,y,fx,fy,hero,play,name,troops,loot,depart,arrive,trip) SELECT a.owner,'abasto',a.id,b.x,b.y,a.x,a.y,0,0,'','[0,0,0,0,0]','[50,0,0,0,0]',?,?,? FROM town a, town b WHERE a.id=2 AND b.id=1",
        [
          Date.now() - 2000,
          Date.now() - 1,
          JSON.stringify({ follow: { id: 999, dried: false } }),
        ],
      ]);
      if (refuge) {
        const arrived = await until(
          1,
          (s) =>
            s.reports.some((r) => r.kind === "comercio" && r.loot[0] === 50),
          60
        );
        assert.equal(
          arrived.reports.find((r) => r.kind === "comercio").place,
          arrived.towns.find((town) => town.id === 3).name
        );
        assert.ok(!told(arrived, "capturado"));
        return;
      }
      const caught = await until(0, (s) => told(s, "captura"), 45);
      assert.equal(told(caught, "captura").loot[0], 50);
      assert.ok(told(await ask(1), "capturado"));
    }
  );
}
