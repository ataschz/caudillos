import assert from "node:assert/strict";
import { it as test } from "node:test";
import { dry, past, rules, sameHour } from "./past.mjs";

const HOUR = 3_600_000;
const NEW = "virreinato-2";
const [GOLD, HORSE, MULE] = [2, 5, 6];
const PLENTY = 5000;
const STABLE = 32;
const [CORRIENTES, SALTA, POTOSI] = [4, 8, 19];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const rule = await rules();
const REACH = rule(49, 3, 0);
const WORTH = [HORSE, MULE].map((kind) => rule(331, kind));

/** Cells in a row where people can live. */
function row(...distances) {
  for (let y = 60; y < 180; y++) {
    for (let x = 30; x < 80; x++) {
      if (
        distances.every((d) => rule(24, x + d, y)) &&
        dry(rule, x, y, Math.max(...distances))
      ) {
        return distances.map((d) => [x + d, y]);
      }
    }
  }
  return assert.fail("There is no such place");
}
/** A free cell a few steps away from a city. */
function beside(city) {
  const [x, y] = [rule(22, city, 0), rule(22, city, 1)];
  for (let far = 3; far < 12; far++) {
    for (const cell of [
      [x - far, y],
      [x + far, y],
      [x, y - far],
      [x, y + far],
    ]) {
      if (rule(24, ...cell)) {
        return cell;
      }
    }
  }
  return assert.fail("There is no such place");
}
const herd = (horses, mules, mares = 0, plan = [2, 1, 1]) =>
  JSON.stringify({ horses, mares, mules, owed: [0, 0, 0, 0], plan });
const town = (id, owner, [x, y], more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [3, 1, 0, 0, 0, 0, 0, 0, 0, 3],
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: new Array(5).fill(PLENTY),
    rest: 0,
    troops: [0, 0, 0, 0],
    x,
    y,
    ...more,
  },
];

async function open(
  t,
  factions,
  rows,
  { haste = 6000, animals = [10, 10] } = {}
) {
  const { alive, write } = await past(t, { factions, rows, world: NEW });
  const bindings = { DOMINIOS_PRISA: String(haste) };
  let world = await alive(bindings);
  const reopen = async (...queries) => {
    await world.close();
    await write(queries.map((q) => [q, []]));
    world = await alive(bindings);
  };
  const ask = async (n, order, refused) => {
    const { data, status } = await world.play(n, order);
    assert.equal(status, refused ? 409 : 200, JSON.stringify([order, data]));
    if (refused) {
      assert.ok(data.error.includes(refused), data.error);
    }
    return data;
  };
  const look = (n) => ask(n, { op: "estado" });
  const wait = async (n, what) => {
    for (const end = Date.now() + 20_000; Date.now() < end; ) {
      const state = await look(n);
      if (what(state)) {
        return state;
      }
      await sleep(40);
    }
    return assert.fail(`Waited too long for ${what}`);
  };
  await look(0);
  // Whoever was playing is given a herd the first time. Here they all have one.
  await reopen(
    `UPDATE town SET herd='${herd(...animals)}'`,
    "UPDATE player SET shield=0"
  );
  return { ask, look, raw: (...a) => world.ask(...a), reopen, wait };
}
/** Some goods come in while they walk. */
const near = (a, b) => assert.ok(a >= b - 1 && a < b + 60, `${a} is not ${b}`);
const still = (s) => !(s.marches.length + (s.incoming?.length ?? 0));
const beasts = ({ herd: { horses, mules } }) => [horses, mules];
/** Mules for gold, unless told otherwise. */
const offer = (from, more = {}) => ({
  ask: GOLD,
  asked: 600,
  give: MULE,
  given: 4,
  op: "ofrecer",
  town: from,
  ...more,
});

test("Two caudillos deal in mules, farther than with goods", async (t) => {
  const far = Math.floor(3 * REACH);
  assert.ok(far > 2 * REACH);
  const [a, b, c] = row(0, far, 4);
  const { ask, look, wait } = await open(
    t,
    [2, 3],
    [
      town(1, 0, a),
      town(2, 1, b),
      // From these each one sees where the other lives.
      town(3, 1, c),
      town(4, 0, [b[0], b[1] - 3]),
    ]
  );

  // Nobody gives them away, nor gets rich at once.
  await ask(0, offer(1, { asked: 299 }), `cada mula como ${WORTH[1]}`);
  await ask(0, offer(1, { asked: 1201 }), "a uno");
  await ask(0, offer(1, { given: 11, asked: 1500 }), "falta");
  await ask(0, offer(1, { given: 1.5 }), "Elegí qué");
  await ask(0, offer(1, { ask: MULE }), "Elegí qué");
  await ask(0, offer(1, { give: 7 }), "Elegí qué");
  // The same person is too far for wood.
  await ask(0, offer(1, { give: 1, given: 600, to: 2 }), "lejos");

  let state = await ask(0, offer(1));
  const [mine] = state.offers;
  assert.deepEqual([mine.give, mine.given], [MULE, 4]);
  assert.deepEqual(beasts(state.towns[0]), [10, 6]);
  // They are not in the carts. A great city close by may already add to them.
  assert.ok(state.towns[0].carts >= rule(21, 3), `${state.towns[0].carts}`);
  // Those that are offered cannot be offered twice, nor killed, nor sent.
  await ask(0, offer(1, { asked: 1500, given: 7 }), "falta");

  state = await look(1);
  assert.ok(state.offers[0].takers.includes(2));
  state = await ask(1, { offer: mine.id, op: "aceptar", town: 2 });
  near(state.towns.find((o) => o.id === 2).res[GOLD], PLENTY - 600);
  state = await wait(1, still);
  assert.deepEqual(beasts(state.towns.find((o) => o.id === 2)), [10, 14]);
  const sale = state.reports.find((r) => r.kind === "venta");
  assert.deepEqual(sale.loot, [0, 0, 0, 0, 0, 0, 4]);
  state = await wait(0, still);
  near(state.towns[0].res[GOLD], PLENTY + 600);

  // One animal for another, and an offer that is taken back.
  await ask(0, offer(1, { ask: HORSE, asked: 5, given: 2, to: 2 }));
  state = await look(0);
  assert.deepEqual(beasts(state.towns[0]), [10, 4]);
  state = await ask(0, { offer: state.offers[0].id, op: "retirar" });
  assert.deepEqual(beasts(state.towns[0]), [10, 6]);
  // Whoever has not got them cannot take a deal.
  await ask(0, offer(1, { ask: HORSE, asked: 11, given: 5, to: 2 }));
  const [{ id }] = (await look(1)).offers;
  await ask(1, { offer: id, op: "aceptar", town: 2 }, "falta");
});

test("Between towns of one's own they walk, and can turn round", async (t) => {
  const [a, b] = row(0, 6);
  const { ask, look, wait } = await open(
    t,
    [2],
    [
      town(1, 0, a),
      town(2, 0, b),
      town(3, 0, [a[0], a[1] + 4], { levels: [3] }),
    ],
    { haste: (rule(12, 0, 6, 0) * rule(602, 2)) / 2 }
  );
  const send = (more = {}) => ({
    goods: [0, 0, 0, 0, 0],
    horses: 3,
    mules: 2,
    op: "enviar",
    to: 2,
    town: 1,
    ...more,
  });
  await ask(0, send({ horses: 0, mules: 0 }), "Elegí cuánto");
  await ask(0, send({ horses: -1 }), "Elegí cuánto");
  await ask(0, send({ mules: 0.5 }), "Elegí cuánto");
  await ask(0, send({ mules: 11 }), "falta");
  await ask(0, send({ to: 1, town: 3 }), "mercado");
  await ask(0, { ...send(), every: 4, op: "programar" }, "de a una vez");

  let state = await ask(0, send({ goods: [100, 0, 0, 0, 0] }));
  assert.deepEqual(beasts(state.towns[0]), [7, 8]);
  assert.deepEqual(state.marches[0].animales, [3, 2]);
  assert.deepEqual(
    [state.towns[0].horsesAway, state.towns[0].mulesAway],
    [0, 0]
  );
  state = await ask(0, { march: state.marches[0].id, op: "volver" });
  state = await wait(0, still);
  assert.deepEqual(beasts(state.towns[0]), [10, 10]);

  await ask(0, send());
  state = await wait(0, still);
  assert.deepEqual(state.towns.map(beasts), [
    [7, 8],
    [13, 12],
    [10, 10],
  ]);
  assert.deepEqual(state.reports[0].loot, [0, 0, 0, 0, 0, 3, 2]);
  for (const n of (await look(0)).towns[0].res.slice(1)) {
    near(n, PLENTY);
  }
});

test("Nobody loses animals when somebody leaves in the middle", async (t) => {
  const [a, b, c] = row(0, 3, 6);
  const { ask, look, raw, wait } = await open(
    t,
    [2, 3, 4],
    [town(1, 0, a), town(2, 1, b), town(3, 2, c)],
    { haste: (rule(12, 0, 3, 0) * rule(602, 2)) / 2 }
  );
  // 0 sells 4 to 1, offers them 2 more by name, and 1 offers some to 2.
  const [{ id }] = (await ask(0, offer(1))).offers;
  await ask(1, { offer: id, op: "aceptar", town: 2 });
  await ask(0, offer(1, { asked: 300, given: 2, to: 2 }));
  await ask(1, offer(2, { asked: 300, given: 2, to: 3 }));
  assert.equal((await look(2)).offers.length, 1);
  assert.equal((await raw("olvidar", { id: "persona-1" })).status, 200);
  assert.deepEqual((await look(2)).offers, []);

  let state = await look(0);
  assert.equal(state.reports[0].kind, "vencida");
  assert.deepEqual(beasts(state.towns[0]), [10, 6]);
  // The four that were on their way turn round, and the gold still comes.
  state = await wait(0, still);
  assert.deepEqual(beasts(state.towns[0]), [10, 10]);
  near(state.towns[0].res[GOLD], PLENTY + 600);
  const { data } = await raw("respaldo");
  assert.deepEqual([data.tables.happening, data.tables.march], [[], []]);
});

test("Offers that nobody takes come back whole", async (t) => {
  const [a] = row(0);
  const { ask, reopen, look } = await open(t, [2], [town(1, 0, a)]);
  await ask(0, offer(1, { ask: 1, asked: 150, give: HORSE, given: 3 }));
  await reopen(`UPDATE happening SET until=${Date.now() - 1000}`);
  const state = await look(0);
  assert.deepEqual(beasts(state.towns[0]), [10, 10]);
  assert.deepEqual(state.reports[0].loot, [0, 0, 0, 0, 0, 3, 0]);
});

test("Salta sells mules, so many a day, dearer than anybody", async (t) => {
  const { ask, reopen, look } = await open(
    t,
    [2],
    [
      town(1, 0, beside(SALTA), {
        res: [PLENTY, PLENTY, 4000, PLENTY, PLENTY],
      }),
      town(2, 0, beside(POTOSI)),
    ],
    { haste: 1 }
  );
  const buy = (more = {}) => ({
    animal: MULE,
    city: SALTA,
    count: 4,
    op: "comerciar",
    town: 1,
    ...more,
  });
  const land = () =>
    reopen(
      `UPDATE march SET depart=${Date.now() - HOUR}, arrive=${Date.now() - 500}`
    );
  const heads = rule(337);
  let state = await look(0);
  assert.equal(state.comercio.arreos[SALTA], heads);
  assert.equal(state.comercio.arreos[POTOSI], undefined);
  const price = rule(335, MULE, rule(202));
  assert.ok(price > 2 * WORTH[1]);
  await ask(0, buy({ animal: HORSE }), "no se comercian");
  await ask(0, buy({ city: CORRIENTES }), "no se comercian");
  await ask(0, buy({ animal: 4 }), "no se comercian");
  await ask(0, buy({ city: 1 }), "no se comercian");
  await ask(0, buy({ count: 0 }), "Elegí cuántos");
  await ask(0, buy({ count: heads + 1 }), "te venden");
  await ask(0, buy({ count: heads }), "carretas");

  state = await ask(0, buy());
  assert.equal(Math.round(state.towns[0].res[GOLD]), 4000 - 4 * price);
  assert.equal(state.towns[0].carts, rule(21, 3) - 4 * price);
  // Those that they went for are not sold twice.
  assert.equal(state.comercio.arreos[SALTA], heads - 4);
  await land();
  state = await look(0);
  assert.equal(state.reports[0].stage, "trato");
  assert.deepEqual(state.reports[0].loot, [0, 0, 0, 0, 0, 0, 4]);
  assert.equal(state.comercio.arreos[SALTA], heads - 4);
  assert.deepEqual(state.marches[0].animales, [0, 4]);
  await land();
  state = await look(0);
  assert.deepEqual(beasts(state.towns[0]), [10, 14]);
  assert.equal(state.comercio.arreos[SALTA], heads - 4);

  // Potosí buys them for less than they are worth.
  const sell = buy({ city: POTOSI, count: 5, town: 2 });
  await ask(0, { ...sell, count: 11 }, "falta");
  state = await ask(0, sell);
  assert.deepEqual(beasts(state.towns[1]), [10, 5]);
  assert.equal(state.towns[1].carts, rule(21, 3));
  await land();
  state = await look(0);
  const paid = state.marches[0].loot[GOLD];
  assert.ok(paid > 0 && paid < 5 * WORTH[1]);
  assert.ok(paid < 2.5 * price);
  await land();
  state = await look(0);
  assert.deepEqual(beasts(state.towns[1]), [10, 5]);

  // A day later there are as many as at first.
  await reopen(`UPDATE arreos SET at=${Date.now() - 24 * HOUR}`);
  assert.equal((await look(0)).comercio.arreos[SALTA], heads);
});

test("More mules are born in the north, also in towns that were there", async (t) => {
  const levels = new Array(33).fill(0);
  levels.splice(0, 10, 5, 8, 5, 5, 5, 10, 8, 5, 0, 5);
  levels[STABLE] = 10;
  const born = async (city) => {
    const { reopen, look } = await open(
      t,
      [2],
      [town(1, 0, beside(city), { levels, res: new Array(5).fill(9000) })],
      { animals: [6, 0, 40, [0, 0, 4]], haste: 1 }
    );
    await reopen(`UPDATE town SET at=${Date.now() - 12 * HOUR}`);
    return (await look(0)).towns[0].herd;
  };
  const [north, south] = await sameHour(async () => [
    await born(SALTA),
    await born(1),
  ]);
  assert.ok(south.mules >= 4, JSON.stringify(south));
  assert.equal(north.mules, Math.floor(south.mules * 1.5 + 0.5) || north.mules);
  assert.ok(north.mules > 1.3 * south.mules, `${north.mules} ${south.mules}`);
  assert.equal(north.mares, south.mares);
});
