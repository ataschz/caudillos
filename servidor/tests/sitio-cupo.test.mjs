import assert from "node:assert/strict";
import test from "node:test";
import {
  besiege,
  open,
  PLACES,
  pact,
  RICH,
  rule,
  still,
  told,
  town,
} from "./cerco.mjs";

// What a friend may send to the camp of another has a limit for each day, and
// there is no way around it: neither a request that is still open, nor a camp
// of their own that goes, nor a pact that ends on the way.

const LONG = new Date(Date.now() - 864e6).toISOString();
const [x, y] = PLACES[1];
const rows = [
  town(1, 0, [300, 0, 0, 0], RICH),
  town(2, 1, [30, 0, 0, 0], RICH),
  town(3, 2, [300, 0, 0, 0], RICH),
  // Another one of whoever is inside, next to the road.
  town(4, 1, [5, 0, 60, 0], {
    ...RICH,
    x,
    y: [y - 3, y + 3, y - 4, y + 4].find((b) => rule(24, x, b)),
  }),
];
const N = 400;
const feed = (camp) => ({
  camp,
  food: N,
  op: "cerco",
  que: "vianda",
  town: 3,
});
/** The carts left ten minutes before, and get there now. What a friend is sent
 * counts from the moment when it left. */
const AGO = 600_000;
const LAND = [
  `UPDATE apoyo SET at=at-${AGO}`,
  `UPDATE march SET depart=depart-${AGO}, arrive=depart WHERE kind IN ('abasto','venta')`,
];
/** Somebody has camped, they are at peace with the third one and may be sent
 * only `N` more. */
async function short(t) {
  const world = await open(t, { rows, since: LONG });
  const { ask, camp, jump, peek } = world;
  const siege = await camp(0, besiege(2, [150, 0, 0]), pact(0, 2));
  const now = Date.now();
  await jump(
    0,
    still(2, 90),
    // There is room in the store, and nothing comes in for a while.
    `UPDATE town SET res=json_set(res,'$[1]',0), at=${now + 9e7} WHERE id=1`
  );
  const { most } = (await ask(0)).apoyo;
  const given = async () =>
    (await peek("respaldo")).data.tables.apoyo.reduce((n, a) => n + a.n, 0);
  return { ...world, given, id: siege.camps[0].id, most };
}
/** Whoever finds the way closed goes home instead of looking for another. */
const HOMEWARD = `UPDATE march SET trip=json_set(trip,'$.way',json('{"shut":"volver"}'))`;
const spend = (n) => [
  "INSERT INTO apoyo (owner,at,n) VALUES ('persona-0',?,?)",
  [Date.now(), n],
];

test("What somebody asked for is not sent to their camp besides", async (t) => {
  const { ask, edit, given, id, most } = await short(t);
  await edit(spend(most - N));
  const plea = { n: N / 2, op: "pedir", town: 1, what: 1 };
  const [{ id: pedido }] = (await ask(0, plea)).apoyo.open;
  await ask(2, feed(id), `hasta ${N / 2} más`);
  await ask(2, { ...feed(id), food: N / 2 });
  await ask(2, { n: N / 2, op: "apoyar", pedido, town: 3 });
  assert.equal(await given(), most);
});

test("Food for a camp counts with the tolls of whoever sends it", async (t) => {
  const { ask, edit, given, id, most, peek } = await short(t);
  await edit([
    "INSERT INTO cobrado (payer,owner,at,n) VALUES ('persona-2','persona-0',?,?)",
    [Date.now(), most - N / 2],
  ]);
  await ask(2, feed(id), `le podés dar hasta ${N / 2} más`);
  const half = { ...feed(id), food: N / 2 };
  const { marches } = await ask(2, half);
  // With that they got to the limit, and the team reads it.
  const [{ days }] = (await peek("traspasos")).data.tolls;
  assert.deepEqual(
    days.map((d) => d.n),
    [most]
  );
  await ask(2, half, "le podés dar hasta 0 más");
  // What they call back leaves room again.
  const { id: cart } = marches.find((m) => m.kind === "abasto");
  await ask(2, { march: cart, op: "volver" });
  assert.equal(await given(), 0);
  await ask(2, half);
  assert.equal(await given(), N / 2);
});

test("Food for a camp that is not there any more goes home", async (t) => {
  const { ask, edit, given, id, most } = await short(t);
  await edit(
    spend(most),
    // Another camp, of the one who has the pact.
    "INSERT INTO campamento (town,owner,origin,troops,hero,food,at,since,loot,waits,trip) SELECT town,'persona-2',3,troops,hero,food,at,since+1,loot,waits,trip FROM campamento"
  );
  const { camps } = (await ask(2)).cercos[0];
  const own = camps.find((c) => c.mio).id;
  await ask(2, feed(id), "ya recibió toda la ayuda");
  await ask(2, feed(own));
  await ask(2, { camp: own, op: "cerco", que: "levantar" });
  await edit(...LAND);
  assert.equal(told(await ask(0), "vianda"), undefined);
  const back = await ask(2);
  assert.ok(told(back, "nadie"));
  const carts = back.marches.find((m) => m.kind === "comercio");
  assert.equal(carts.loot[0], N);
  assert.equal(await given(), most);
});

test("Food does not get to a camp once the pact is over", async (t) => {
  const { ask, edit, given, id } = await short(t);
  await ask(2, feed(id));
  assert.equal(await given(), N);
  await edit("DELETE FROM alianza", ...LAND);
  assert.equal(told(await ask(0), "vianda"), undefined);
  const back = await ask(2);
  assert.ok(told(back, "nadie"));
  assert.ok(back.marches.some((m) => m.kind === "comercio" && m.loot[0] === N));
  // And it does not count as help.
  assert.equal(await given(), 0);
});

/** Somebody shuts a place where the carts are about to go by. */
const shut = (x, y, rest = [-1, -1]) => [
  "INSERT INTO post (owner,town,kind,name,x,y,troops,food,at,refill,warned,due,rules) VALUES ('persona-1',2,2,'El Cerrojo',?,?,'[5,0,0]',90000,?,0,0,?,?)",
  [
    x,
    y,
    Date.now(),
    Date.now() + 9e7,
    JSON.stringify({
      faction: 3,
      friends: rest,
      named: {},
      rest,
      since: 0,
    }),
  ],
];
/** A place on the second half of the way, so that they are still coming back. */
const pass = ({ route }) => {
  const n = route.findIndex((share, k) => k % 3 === 2 && share > 6000);
  return route.slice(n - 2, n);
};
/** Nobody has sent anything to the first one for a while. */
const sends = async (t) => {
  const world = await short(t);
  const { ask, given, id } = world;
  const { marches } = await ask(2, feed(id));
  const cart = marches.find((m) => m.kind === "abasto");
  assert.equal(await given(), N);
  /** They may be sent as much as before, and the food is on its way home. */
  const isBack = async () => {
    const back = await ask(2);
    const [home, ...others] = back.marches;
    assert.deepEqual(
      [home.kind, home.loot[0], others.length],
      ["comercio", N, 0]
    );
    assert.equal(await given(), 0);
    return back;
  };
  return { ...world, cart, isBack };
};
/** The same carts again, for when they were to be given twice. */
const twin = (at) => [
  "INSERT INTO apoyo (owner,at,n) VALUES ('persona-0',?,?)",
  [at, N],
];
/** Everything that goes home gets there. */
const HOME = `UPDATE march SET arrive=${Date.now()} WHERE kind='comercio'`;

test("Food that a closed pass turns back does not count, and only once", async (t) => {
  const { cart, edit, given, isBack, peek } = await sends(t);
  const { depart } = (await peek("respaldo")).data.tables.march[0];
  // Another friend sent as much at the same moment, and that did get there.
  await edit(twin(depart), shut(...pass(cart)), HOMEWARD, ...LAND);
  const { tables } = (await peek("respaldo")).data;
  assert.equal(tables.apoyo.length, 1);
  await edit("DELETE FROM apoyo");
  assert.ok((await isBack()).reports.some((r) => r.kind === "cerrado"));
  await edit(twin(depart - AGO), HOME);
  assert.equal(await given(), N, "nothing is given back at home");
});

test("Food that its owner calls back does not count, and only once", async (t) => {
  const { ask, cart, edit, given, isBack } = await sends(t);
  // They take as long to come back as they had been going.
  await edit(LAND[0], `UPDATE march SET depart=depart-${AGO}`);
  await ask(2, { march: cart.id, op: "volver" });
  await isBack();
  await edit(spend(N), HOME);
  assert.equal(await given(), N);
});

test("Food for a camp that is lifted on the way does not count", async (t) => {
  const { ask, edit, id, isBack } = await sends(t);
  await ask(0, { camp: id, op: "cerco", que: "levantar" });
  await edit(...LAND);
  assert.ok(told(await isBack(), "nadie"));
});

test("Food for a town that its friend took on the way does not count", async (t) => {
  const { edit, isBack } = await sends(t);
  await edit(
    "UPDATE town SET owner='persona-0', mood=json_remove(mood,'$.siege') WHERE id=2",
    "DELETE FROM sitio",
    "DELETE FROM campamento",
    ...LAND
  );
  assert.ok(told(await isBack(), "nadie"));
});

test("Food for a town that is not there any more goes home", async (t) => {
  const { edit, isBack } = await sends(t);
  await edit(
    "DELETE FROM campamento",
    "DELETE FROM sitio",
    "DELETE FROM town WHERE id=2",
    ...LAND
  );
  const { reports } = await isBack();
  assert.ok(reports.some((r) => r.kind === "vacio"));
});

/** So many milliseconds go by on the roads. */
const later = (ms) => [
  `UPDATE apoyo SET at=at-${ms}`,
  `UPDATE march SET depart=depart-${ms}, arrive=arrive-${ms}`,
];

test("Food that somebody robs on the road does not count", async (t) => {
  const { ask, cart, edit, given } = await sends(t);
  const out = await ask(1, {
    march: cart.id,
    op: "cruce",
    orden: "hostigar",
    town: 4,
    troops: [0, 0, 50],
  });
  const raid = out.marches.find((m) => m.kind === "cruce");
  await edit(...later(raid.arrive - raid.depart));
  const met = (await ask(2)).marches.find((m) => m.id === cart.id);
  assert.ok(met.loot[0] > 0 && met.loot[0] < N, `${met.loot[0]}`);
  await edit(...later(met.arrive - Date.now()));
  assert.equal(told(await ask(0), "vianda").food, met.loot[0]);
  assert.equal(await given(), met.loot[0]);
});

test("Food that paid a toll and then goes home does not count", async (t) => {
  const { ask, cart, edit, given, id } = await sends(t);
  await ask(0, { camp: id, op: "cerco", que: "levantar" });
  await edit(shut(...pass(cart), [10, 10]), ...LAND);
  const back = await ask(2);
  assert.equal(told(back, "nadie").loot[0], N * 0.9);
  assert.equal(await given(), 0);
});

test("Food gets to a camp that waits for an answer from the others", async (t) => {
  const { ask, edit, given } = await sends(t);
  await edit(`UPDATE campamento SET waits=${Date.now() + 9e8}`, ...LAND);
  assert.equal(told(await ask(0), "vianda").food, N);
  assert.equal(await given(), N);
});

test("Of what was paid on the way only the rest counts", async (t) => {
  const { ask, cart, edit, given } = await sends(t);
  await edit(shut(...pass(cart), [10, 10]), ...LAND);
  const { food } = told(await ask(0), "vianda");
  assert.equal(food, N * 0.9);
  assert.equal(await given(), food);
});

test("Nothing counts if everything was taken from the carts", async (t) => {
  const { ask, edit, given } = await sends(t);
  await edit(
    "UPDATE march SET loot='[0,0,0,0,0]' WHERE kind='abasto'",
    ...LAND
  );
  await ask(0);
  assert.equal(await given(), 0);
});

test("The food of somebody who leaves the game does not count", async (t) => {
  const { given, peek } = await sends(t);
  await peek("olvidar", { id: "persona-2" });
  assert.equal(await given(), 0);
});

/** The third one sends what the first one had asked for. */
const asked = async (t) => {
  const world = await short(t);
  const { ask, peek } = world;
  const [{ id: pedido }] = (
    await ask(0, { n: N, op: "pedir", town: 1, what: 1 })
  ).apoyo.open;
  const sent = await ask(2, { n: N, op: "apoyar", pedido, town: 3 });
  const counts = async () => {
    const { tables } = (await peek("respaldo")).data;
    return [
      tables.pedido[0].sent,
      tables.pedido[0].gave,
      tables.apoyo.reduce((n, a) => n + a.n, 0),
    ];
  };
  assert.equal((await counts())[2], N);
  return { ...world, cart: sent.marches.find((m) => m.ayuda), counts };
};

test("What was asked for goes through a closed pass, and its toll does not count", async (t) => {
  const { ask, cart, counts, edit } = await asked(t);
  await edit(shut(...pass(cart)), ...LAND);
  const { loot } = (await ask(0)).reports.find((r) => r.ayuda);
  assert.ok(loot[1] > 0 && loot[1] < N, `${loot[1]}`);
  // They sent all that was asked for, and the other got a part.
  const [sent, , given] = await counts();
  assert.deepEqual([sent, given], [N, loot[1]]);
});

test("What those outside take from the carts of a friend may be asked again", async (t) => {
  const { ask, counts, edit } = await asked(t);
  // The first one is closed now, by the one who was inside.
  await edit(
    "UPDATE sitio SET town=1",
    "UPDATE campamento SET town=1, owner='persona-1', origin=2",
    ...LAND
  );
  assert.equal(told(await ask(1), "captura").loot[1], N);
  assert.deepEqual(await counts(), [0, "[]", 0]);
});

test("What was asked for and gets there counts once", async (t) => {
  const { ask, counts, edit, peek } = await asked(t);
  // It does, even if whoever sent it is not there any more.
  await peek("olvidar", { id: "persona-2" });
  await edit(...LAND);
  assert.ok((await ask(0)).reports.some((r) => r.kind === "venta" && r.ayuda));
  const [sent, , given] = await counts();
  assert.deepEqual([sent, given], [N, N]);
});
