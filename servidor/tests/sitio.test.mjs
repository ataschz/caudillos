import assert from "node:assert/strict";
import test from "node:test";
import { past, rules } from "./past.mjs";

// Sieges, from the camp to the change of hands. Everything here is in reglas/
// sitio.blood and servidor/src/asedio.ts.

/** An hour of the clock takes this long. */
const RUSH = 18_000;
const HOUR = 3_600_000 / RUSH;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const rule = await rules();
const BEGAN = new Date(Date.now() - 86_400_000).toISOString();

/** Free cells on dry land, in a row. */
function cells(count, apart = 5) {
  const [x, y] = [rule(22, 1, 0), rule(22, 1, 1)];
  const found = [];
  for (let n = 4; found.length < count && n < 200; n++) {
    const cell = [y, y + 1, y - 1]
      .map((b) => [x - n, b])
      .find((c) => rule(24, ...c));
    if (cell) {
      found.push(cell);
      n += apart;
    }
  }
  assert.equal(found.length, count);
  return found;
}
const PLACES = cells(5);

const town = (id, owner, troops, more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [8, 2, 2, 2, 2, 9, 4, 2, 0, 6],
    name: `Pueblo ${id}`,
    owner: owner === null ? null : `persona-${owner}`,
    res: new Array(5).fill(9000),
    rest: 0,
    troops,
    x: PLACES[id - 1][0],
    y: PLACES[id - 1][1],
    ...more,
  },
];
/** Whoever besieges has to feed those who stayed home, and to give presents. */
const RICH = { levels: [8, 14, 14, 14, 14, 14, 4, 2, 0, 6] };
async function open(t, { factions = [2, 3, 1], rows, rush = RUSH }) {
  const { alive, write } = await past(t, {
    factions,
    rows,
    world: "virreinato-2",
  });
  const bindings = {
    DOMINIOS_PRISA: String(rush),
    DOMINIOS_REVISION: BEGAN,
  };
  let world = await alive(bindings);
  const edit = async (...queries) => {
    await world.close();
    await write(queries.map((q) => (Array.isArray(q) ? q : [q, []])));
    world = await alive(bindings);
  };
  const ask = async (n, order = { op: "estado" }, refused = undefined) => {
    const { data, status } = await world.play(n, order).catch((e) => {
      note(n, JSON.stringify(order), e.stack);
      throw e;
    });
    if (order.op !== "estado") {
      note(n, JSON.stringify(order), status, data.error ?? "");
    }
    assert.equal(
      status,
      refused ? 409 : 200,
      JSON.stringify([order, data.error])
    );
    if (refused) {
      assert.ok(data.error.includes(refused), data.error);
    }
    return data;
  };
  /** Waits until something is so, as somebody sees it. */
  const until = async (n, isSo, hours = 30, order = undefined) => {
    let state;
    let last;
    for (const end = Date.now() + hours * HOUR; Date.now() < end; ) {
      state = await ask(n, order);
      const now = JSON.stringify([
        state.cercos?.map((c) => [
          c.town,
          c.etapa,
          c.cerrado,
          c.cubierto,
          c.lealtad,
        ]),
        state.towns.map((x) => [x.id, x.loyalty?.value, x.troops]),
        state.marches.map((x) => [x.kind, x.troops]),
        state.reports.slice(0, 4).map((r) => r.que ?? r.kind),
      ]);
      if (now !== last) {
        note(n, now);
        last = now;
      }
      if (isSo(state)) {
        return state;
      }
      await sleep(HOUR / 4);
    }
    return assert.fail(
      `It never happened: ${isSo} ${JSON.stringify({
        cercos: state.cercos,
        marches: state.marches,
        que: state.reports.map((r) => r.que ?? r.kind),
        towns: state.towns.map((x) => [x.id, x.loyalty?.value, x.troops]),
      })}`
    );
  };
  for (const n of factions.keys()) {
    await ask(n);
  }
  await edit(
    "UPDATE player SET home=(SELECT coalesce(min(id),0) FROM town WHERE owner=player.id)",
    `UPDATE town SET at=${Date.now()}, res='[60000,9000,9000,9000,9000]', mood='{"value":60}', herd=json_set(herd,'$.mules',300,'$.horses',30)`
  );
  return { ask, edit, until };
}
const besiege = (id, troops, more = {}) => ({
  kind: "ataque",
  op: "marchar",
  sitio: { hace: "sitiar" },
  town: 1,
  troops,
  viveres: 6,
  x: PLACES[id - 1][0],
  y: PLACES[id - 1][1],
  ...more,
});
/** With VER=1 it tells how it goes, for whoever is writing one of these. */
const began = Date.now();
const note = (...what) =>
  process.env.VER &&
  console.error(((Date.now() - began) / HOUR).toFixed(1), ...what);
/** Nobody in the camps worries about food. */
const FEED = "UPDATE campamento SET food=1000000";
const told = (state, que) => state.reports.find((r) => r.que === que);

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
  const before = mine.towns[0];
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
      load: [10, 0, 0, 0, 0],
      op: "enviar",
      target: 3,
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
  assert.ok(before);
});
