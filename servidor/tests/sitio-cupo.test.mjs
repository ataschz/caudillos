import assert from "node:assert/strict";
import test from "node:test";
import { besiege, open, pact, RICH, still, told, town } from "./cerco.mjs";

// What a friend may send to the camp of another has a limit for each day, and
// there is no way around it: neither a request that is still open, nor a camp
// of their own that goes, nor a pact that ends on the way.

const LONG = new Date(Date.now() - 864e6).toISOString();
const rows = [
  town(1, 0, [300, 0, 0, 0], RICH),
  town(2, 1, [30, 0, 0, 0], RICH),
  town(3, 2, [300, 0, 0, 0], RICH),
];
const N = 400;
const feed = (camp) => ({
  camp,
  food: N,
  op: "cerco",
  que: "vianda",
  town: 3,
});
/** The carts with food get there now. */
const LAND = `UPDATE march SET arrive=${Date.now()} WHERE kind='abasto'`;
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
  await edit(LAND);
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
  await edit("DELETE FROM alianza", LAND);
  assert.equal(told(await ask(0), "vianda"), undefined);
  const back = await ask(2);
  assert.ok(told(back, "nadie"));
  assert.ok(back.marches.some((m) => m.kind === "comercio" && m.loot[0] === N));
  // And it does not count as help.
  assert.equal(await given(), 0);
});
