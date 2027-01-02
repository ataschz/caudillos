import assert from "node:assert/strict";
import test from "node:test";
import { bale, COCA, JERKY, noWares, TOBACCO } from "../../reglas/generos.js";
import {
  besiege,
  HOUR,
  march,
  open,
  RICH,
  RUSH,
  rule,
  sleep,
  still,
  told,
  town,
} from "./cerco.mjs";
import { settled } from "./past.mjs";

// What both sides of a siege eat: the food and the dried meat are never mixed,
// each one comes back as what it was, and dried meat is food for everybody.

const FILLING = rule(639, 4);
const jerky = (state, id = 1) =>
  state.towns.find((x) => x.id === id).wares.stock[JERKY];
const food = (state, id = 1) => state.towns.find((x) => x.id === id).res[0];
const stock = (id, wares) => [
  "UPDATE town SET wares=? WHERE id=?",
  [JSON.stringify({ stock: wares }), id],
];
const mine = (state) => state.cercos[0].camps.find((c) => c.mio);
/** A town with almost nothing to eat in its fields. */
const BARE = { levels: [8, 0, 2, 2, 2, 14, 4, 2, 0, 6] };
const FAR = [
  town(1, 0, [200, 0, 0, 0], { levels: [8, 7, 2, 2, 2, 14, 4, 2, 0, 6] }),
  town(5, 1, [30, 0, 0, 0], RICH),
];
/** Those at home eat nothing meanwhile, however long a test takes. */
const packed = () => [
  stock(1, bale(JERKY, 3000)),
  `UPDATE town SET at=${settled()}, res=json_set(res,'$[0]',40000), herd=json_set(herd,'$.mules',900) WHERE id=1`,
];
/** The food that an army leaves in the store when it comes home. */
async function bring(until) {
  let last;
  let more = 0;
  const home = await until(
    0,
    (s) => {
      more = food(s) - (last ?? food(s));
      last = food(s);
      return !s.marches.length;
    },
    60
  );
  return { home, more };
}
/** What they take to stay, besides what they eat on the way. */
const STAY = 150 * rule(7, 2) * 48;
const going = { demas: true, tasajo: true, viveres: 48 };

test("An army brings back the dried meat and the food as they were", async (t) => {
  const { ask, edit, until } = await open(t, { rows: FAR });
  await edit(...packed());
  const before = await ask(0);
  const sent = await ask(0, besiege(5, [150, 0, 0], going));
  const [march] = sent.marches;
  const taken = jerky(before) - jerky(sent);
  assert.ok(taken > 50 && march.viveres.dried, `${taken}`);
  // The mules carry all of it, and dried meat weighs a third.
  assert.ok(march.viveres.food >= STAY + (taken - 1) * FILLING - 1);
  await ask(0, { march: march.id, op: "volver" });
  const { home, more: back } = await bring(until);
  // They ate food on the way, and nobody dried any of it.
  assert.ok(Math.abs(jerky(home) - jerky(before)) <= 1, `${jerky(home)}`);
  assert.ok(back > STAY / 2, `${back}`);
});

test("A camp keeps them apart too, and eats the dried meat last", async (t) => {
  const { ask, edit, until } = await open(t, { rows: FAR });
  await edit(...packed());
  const sent = await ask(0, besiege(5, [150, 0, 0], going));
  const taken = 3000 - jerky(sent);
  const there = await until(0, (s) => s.cercos.length, 60);
  const { id, viveres } = mine(there);
  assert.ok(viveres.food > taken * FILLING);
  await ask(0, { camp: id, op: "cerco", que: "levantar", town: 5 });
  const { home, more } = await bring(until);
  assert.ok(Math.abs(jerky(home) - 3000) <= 1, `${jerky(home)}`);
  assert.ok(more > STAY / 4, `${more}`);
});

test("A camp eats the dried meat that it took before anybody leaves", async (t) => {
  const { ask, camp, jump } = await open(t, {
    rows: [town(1, 0, [200, 0, 0, 0], RICH), town(2, 1, [30, 0, 0, 0], BARE)],
  });
  // So many hours ago they were all there and had only this. A slow machine may
  // have left them hungry before, and that is told only once.
  const load = (many, hours) => [
    "UPDATE campamento SET troops='[180,0,0,0,0]', food=0, at=?, trip=json_set(json_remove(trip,'$.told'),'$.wares',json(?))",
    [Date.now() - hours * HOUR * RUSH, JSON.stringify(bale(JERKY, many))],
  ];
  await camp(0, besiege(2, [180, 0, 0]), still(2, 90));
  await jump(6, "DELETE FROM report", load(5000, 6), still(2, 90));
  const fed = mine(await ask(0));
  const eaten = 5000 - fed.loot[5 + 2 + JERKY];
  assert.equal(fed.troops[0], 180);
  assert.ok(fed.viveres.food > 0 && fed.viveres.food < 5000 * FILLING);
  assert.ok(eaten > 0, JSON.stringify(fed.loot));
  // Only once there is none of it do they begin to leave.
  await jump(6, load(1, 6), still(2, 90));
  const hungry = await ask(0);
  assert.ok(told(hungry, "hambre"));
  assert.ok(!hungry.cercos.length || mine(hungry).viveres.food === 0);
});

test("A town with dried meat is not hungry", async (t) => {
  const { ask, camp, edit, peek } = await open(t, {
    rows: [town(1, 0, [300, 0, 0, 0], RICH), town(2, 1, [60, 0, 0, 0], RICH)],
  });
  await camp(0, besiege(2, [280, 0, 0]), still(2, 90));
  const empty = "UPDATE town SET res=json_set(res,'$[0]',0) WHERE id=2";
  const falls = async () => {
    await ask(1);
    const now = async () => {
      await ask(1);
      const { tables } = (await peek("respaldo")).data;
      const { mood } = tables.town.find((x) => x.id === 2);
      return JSON.parse(mood).siege.grip;
    };
    await sleep(HOUR * 1.5);
    return now();
  };
  await edit(stock(2, bale(JERKY, 48_000)), empty, still(2, 90));
  const fed = await falls();
  await edit(stock(2, noWares()), empty, still(2, 90));
  const hungry = await falls();
  assert.ok(fed > 0);
  assert.ok(Math.abs(hungry / fed - 2) < 0.01, `${hungry} ${fed}`);
});

test("What a camp took is worth there what it is to any town", async (t) => {
  const { ask, camp, edit } = await open(t, {
    rows: [town(1, 0, [200, 0, 0, 0], RICH), town(2, 1, [30, 0, 0, 0], RICH)],
  });
  await camp(0, besiege(2, [180, 0, 0]), still(2, 90));
  const vices = async (wares) => {
    await edit(
      [
        "UPDATE campamento SET trip=json_set(trip,'$.wares',json(?))",
        [JSON.stringify(wares)],
      ],
      still(2, 90)
    );
    return mine(await ask(0)).vicios;
  };
  // Nobody chews coca on the plains.
  assert.equal(await vices(bale(COCA, 500)), 0);
  assert.equal(await vices(bale(TOBACCO, 1)), 1);
});

test("Whoever goes for a circle turns back without enough to eat", async (t) => {
  const { ask, camp, edit, until } = await open(t, {
    rows: [
      town(1, 0, [200, 0, 0, 0], RICH),
      town(2, 1, [30, 0, 0, 0], RICH),
      town(5, 2, [200, 0, 0, 0], RICH),
    ],
  });
  await camp(0, besiege(2, [180, 0, 0]), still(2, 90));
  const sent = await ask(2, {
    ...march(2, [150, 0, 0]),
    demas: true,
    sitio: { hace: "romper" },
    town: 5,
  });
  const [{ viveres }] = sent.marches;
  assert.ok(viveres.food > 0);
  // The way gets longer, and somebody took what they had.
  const now = Date.now();
  await edit(
    [
      "UPDATE march SET depart=?, arrive=?, trip=json_set(trip,'$.food',5,'$.word',json(?))",
      [
        now,
        now + 30_000,
        JSON.stringify({ at: now + 1000, x: besiege(2).x, y: besiege(2).y }),
      ],
    ],
    still(2, 90)
  );
  const back = await until(2, (s) =>
    s.reports.some((r) => r.kind === "sinviveres")
  );
  assert.ok(back.marches.every((m) => m.kind === "vuelta"));
  // Nobody fought, and the siege goes on.
  assert.equal(mine(await ask(0)).troops[0], 180);
});
