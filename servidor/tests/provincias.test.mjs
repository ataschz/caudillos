import assert from "node:assert/strict";
import test from "node:test";
import { HOMELANDS } from "../../reglas/tierras.js";
import { past, rules } from "./past.mjs";

const rule = await rules();
const [COLS, ROWS] = [rule(23, 0), rule(23, 1)];
const landOf = (x, y) => rule(13, x, y) % 32;
const NO_ROOM = /No queda lugar en esa provincia/;
const THEIRS = /arranca en su tierra/;
const CHOOSE = /Elegí una provincia/;
const apart = (a, land) =>
  Math.hypot(a.x - rule(22, land, 0), a.y - rule(22, land, 1));

/** Towns until no other fits in some provinces. */
function crowd(...lands) {
  const rows = [];
  const taken = new Set();
  for (let cell = 0; cell < COLS * ROWS; cell++) {
    const [x, y] = [cell % COLS, Math.floor(cell / COLS)];
    if (!lands.includes(landOf(x, y)) || taken.has(cell) || !rule(24, x, y)) {
      continue;
    }
    for (let n = 0; n < 9; n++) {
      taken.add(cell + (Math.floor(n / 3) - 1) * COLS + (n % 3) - 1);
    }
    rows.push([
      "town",
      {
        at: Date.now(),
        city: 0,
        id: rows.length + 1,
        levels: [1, 1, 0, 0, 0, 0, 0, 0, 0, 0],
        name: `Posta ${rows.length}`,
        owner: "persona-0",
        res: [500, 500, 500, 500],
        rest: 0,
        troops: [0, 0, 0, 0],
        x,
        y,
      },
    ]);
  }
  assert.ok(rows.length > 9, `Only ${rows.length} fit`);
  return rows;
}

/** Orders to found, as many as needed. */
const founder = (world) => async (n, more) => {
  const { data, status } = await world.play(n, {
    name: "Posta",
    op: "fundacion",
    ...more,
  });
  return { ...data, status };
};
const landOfFirst = ({ error, status, towns }) => {
  assert.equal(status, 200, error);
  return landOf(towns[0].x, towns[0].y);
};

test("Each faction begins in its land, in the world that is going on", async (t) => {
  const { alive } = await past(t, {
    // One of each faction for every province of the largest land.
    factions: Array.from({ length: 25 }, (_, n) => n % 5),
    rows: [],
    world: "virreinato-2",
  });
  const world = await alive();
  const found = founder(world);
  const look = await world.play(0, { mapa: true, op: "estado" });
  assert.deepEqual(look.data.map.lands, HOMELANDS);
  for (const [faction, own] of HOMELANDS.entries()) {
    for (let land = 1; land < 24; land++) {
      if (!own.includes(land)) {
        // Neither asking for it in any other way.
        for (const more of [{}, { vecina: land }, { cerca: true }]) {
          const no = await found(faction, { province: land, ...more });
          assert.equal(no.status, 409, `${faction} in ${land}`);
          assert.match(no.error, THEIRS);
        }
      }
    }
    for (const land of [0, 24, 30, "1", [1], null, undefined, 1.5]) {
      const no = await found(faction, { province: land });
      assert.equal(no.status, 409);
      assert.match(no.error, CHOOSE);
    }
    for (const [n, land] of own.entries()) {
      const yes = await found(faction + 5 * n, { province: land });
      assert.equal(landOfFirst(yes), land);
    }
  }
  // Whoever already lives somewhere does not need to know.
  const later = await world.play(0, { mapa: true, op: "estado" });
  assert.equal(later.data.map.lands, undefined);
  await world.close();
});

test("A full province is not offered, and a full land opens its neighbours", async (t) => {
  const [BONAERENSE, LITORAL, INTERIOR] = [2, 3, 4];
  const { alive } = await past(t, {
    factions: [2, BONAERENSE, LITORAL, LITORAL, INTERIOR],
    rows: crowd(1, 3),
    world: "virreinato-2",
  });
  const world = await alive();
  const found = founder(world);
  const { data } = await world.play(1, { mapa: true, op: "estado" });
  // Unitarios have the other side of the river. Nobody else changes.
  assert.deepEqual(data.map.lands[0], [14]);
  assert.deepEqual(data.map.lands[LITORAL], [2, 4]);
  assert.deepEqual(data.map.lands[INTERIOR], HOMELANDS[INTERIOR]);
  assert.deepEqual([...data.map.lands[BONAERENSE]].sort(), [2, 5]);
  assert.match((await found(1, { province: 1 })).error, NO_ROOM);
  assert.match((await found(1, { province: 14 })).error, THEIRS);
  assert.match((await found(2, { province: 3 })).error, NO_ROOM);
  // As close to their land as there is.
  const out = await found(1, { province: 5 });
  assert.equal(landOfFirst(out), 5);
  assert.ok(apart(out.towns[0], 1) < apart({ x: 83, y: 156 }, 1) + 5);
  assert.equal(landOfFirst(await found(2, { province: 2 })), 2);
  await world.close();
});
