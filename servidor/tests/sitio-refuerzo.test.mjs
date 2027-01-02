import assert from "node:assert/strict";
import { test } from "node:test";
import {
  besiege,
  FEED,
  march,
  nearly,
  open,
  pact,
  RICH,
  rule,
  still,
  told,
  town,
} from "./cerco.mjs";

// Soldiers that somebody lends to the camp of a friend: they count there and
// eat there, they are still of whoever sent them, and have no say in the siege.

/** A town that has next to nothing in its fields for those outside. */
const BARE = { levels: [8, 0, 14, 14, 14, 14, 4, 2, 0, 6] };
const count = (troops) => troops.reduce((a, b) => a + b, 0);
const rows = ([host, guest], inside = 30, fields = RICH) => [
  town(1, 0, [host, 0, 0, 0], RICH),
  town(2, 1, [inside, 0, 0, 0], fields),
  town(3, 2, [guest, 0, 0, 0], RICH),
];
/** Of the siege, the camp of whoever looks and the one of the other. */
const both = (s) => {
  const camps = s.cercos[0]?.camps ?? [];
  return [camps.find((c) => c.mio), camps.find((c) => !c.mio)];
};
const lend = (a, n, more = {}) => ({
  ...march(2, [n, 0, 0], { sitio: { a, hace: "reforzar" } }),
  town: 3,
  ...more,
});
/** Somebody camps, and a friend of theirs lends them some soldiers. */
async function together(t, sizes, [host, guest], inside, fields) {
  const world = await open(t, { rows: rows(sizes, inside, fields) });
  const { ask, camp, edit, until } = world;
  await edit(pact(0, 2), still(2, 90));
  const siege = await camp(0, besiege(2, [host, 0, 0]), still(2, 90));
  const { user } = siege.camps[0];
  await ask(2, lend(user, guest));
  const mine = await until(0, (s) => both(s)[1], 40);
  return { ...world, mine, user };
}

test("Soldiers lent to a camp count and eat there, and are still theirs", async (t) => {
  const { ask, camp, edit, until } = await open(t, { rows: rows([100, 60]) });
  const siege = await camp(0, besiege(2, [60, 0, 0]), still(2, 90));
  const { user } = siege.camps[0];
  await ask(2, lend(user, 20), "pactado");
  await edit(pact(0, 2));
  await ask(2, lend("Nadie", 20), "a quién");
  await ask(2, lend(user, 20, { hero: true }), "no van el caudillo");
  // Fewer than what it takes to camp.
  await ask(2, lend(user, 20));
  const seen = await until(0, (s) => both(s)[1], 40);
  const [mine, guest] = both(seen);
  assert.ok(told(seen, "refuerzo").side === 1);
  assert.equal(guest.con, user);
  assert.equal(count(guest.troops), 20);
  assert.equal(seen.cercos[0].fuerza, 80);
  assert.ok(Math.abs(mine.viveres.come - 80 * rule(7, 2)) < 0.01);
  // Nobody makes a deal with them, and they decide nothing.
  const theirs = await ask(2);
  const [own] = both(theirs);
  assert.equal(own.con, user);
  assert.equal(theirs.cercos[0].guarnicion, undefined);
  await ask(2, { camp: own.id, op: "cerco", que: "asaltar" }, "que decide");
  const offer = { camp: own.id, dias: 3, op: "cerco", parte: 0.1 };
  await ask(1, { ...offer, que: "ofrecer" }, "nada que arreglar");
  // They come back whenever their caudillo wants.
  await ask(2, { camp: own.id, op: "cerco", que: "levantar" });
  const home = await until(2, (s) => s.towns[0].troops[0] === 60, 40);
  assert.equal(home.cercos.length, 0);
  assert.equal(both(await ask(0))[0].troops[0], 60);
});

test("The camp feeds them, and what they brought is for the way home", async (t) => {
  const { jump, mine, peek } = await together(t, [100, 60], [60, 20], 30, BARE);
  const foods = async () => {
    const { tables } = (await peek("respaldo")).data;
    return tables.campamento.map((c) => c.food);
  };
  await jump(0, FEED);
  const before = await foods();
  assert.ok(before[1] > 0);
  const hours = 12;
  await jump(hours);
  const after = await foods();
  const { campo, come } = both(mine)[0].viveres;
  assert.ok(come > campo);
  const eaten = (before[0] - after[0]) / hours;
  assert.ok(Math.abs(eaten - (come - campo)) < 15, `${eaten} ${come - campo}`);
  assert.equal(after[1], before[1]);
});

test("They go home when there is no pact, or nobody to stay with", async (t) => {
  const { ask, edit, mine, until, user } = await together(
    t,
    [100, 60],
    [60, 25]
  );
  await edit("DELETE FROM alianza", still(2, 90));
  const alone = await until(2, (s) => told(s, "devuelta"), 20);
  assert.equal(told(alone, "devuelta").user, user);
  await until(2, (s) => s.towns[0].troops[0] === 60, 40);
  await edit(pact(0, 2), still(2, 90));
  await ask(2, lend(user, 25));
  await until(0, (s) => both(s)[1], 40);
  await ask(0, { camp: both(mine)[0].id, op: "cerco", que: "levantar" });
  // Twenty five of them do not hold a siege on their own, and would not have to.
  const left = await until(2, (s) => s.towns[0].troops[0] === 60, 40);
  assert.equal(left.cercos.length, 0);
  assert.equal((await ask(1)).cercos.length, 0);
});

test("They go to an assault, and each one has their own fallen", async (t) => {
  const { ask, edit, mine, until } = await together(
    t,
    [400, 200],
    [300, 100],
    120
  );
  // Whoever camped first is more tired, and sends fewer. Here both are the same.
  await edit(`UPDATE campamento SET since=${Date.now()}`);
  await ask(0, { camp: both(mine)[0].id, op: "cerco", que: "asaltar" });
  const fought = (s) => s.reports.find((r) => r.won !== undefined);
  const ours = await until(0, fought, 60);
  const theirs = await until(2, fought, 20);
  assert.ok(fought(ours).won && fought(theirs).won);
  assert.equal(fought(theirs).side, 0);
  const [host, guest] = both(ours);
  const fell = [300 - count(host.troops), 100 - count(guest.troops)];
  assert.ok(fell[0] > 0 && fell[1] > 0, `${fell}`);
  // In proportion to how many each one sent.
  assert.ok(Math.abs(fell[0] - 3 * fell[1]) <= 4, `${fell}`);
  // The wounded of each one are in their own town.
  for (const [s, n] of [
    [ours, 0],
    [theirs, 1],
  ]) {
    const { hurt } = fought(s);
    assert.ok(hurt.n > 0 && hurt.n <= fell[n], JSON.stringify(hurt));
  }
});

test("Whoever lent soldiers has no part in the town", async (t) => {
  const { edit, until } = await together(t, [300, 100], [200, 100]);
  await edit("UPDATE campamento SET food=1000000", nearly(2, 30));
  const won = await until(0, (s) => s.towns.length === 2, 120);
  assert.ok(told(won, "tomado") && !told(won, "reparto"));
  const home = await until(2, (s) => s.towns[0].troops[0] === 100, 40);
  assert.ok(told(home, "devuelta"));
  assert.equal(home.towns.length, 1);
});
