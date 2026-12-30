import assert from "node:assert/strict";
import test from "node:test";
import { HOMELANDS } from "../../reglas/tierras.js";
import { past, rules } from "./past.mjs";

const { amongKin, cradleOf, openTo } = await import("../src/arraigo.ts");
const rule = await rules();
const [COLS, ROWS] = [rule(23, 0), rule(23, 1)];
const DAY = 86_400_000;
const landOf = (x, y) => rule(13, x, y) % 32;
const cityOf = (land) => ({ x: rule(22, land, 0), y: rule(22, land, 1) });
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const ASK = /Elegí una provincia/;

const meadows = [];
for (let cell = 0; cell < COLS * ROWS; cell++) {
  const [x, y] = [cell % COLS, Math.floor(cell / COLS)];
  const land = landOf(x, y);
  if (land > 0 && land < 24 && rule(24, x, y)) {
    meadows.push({ land, x, y });
  }
}
/** Always the same luck. */
const luck = (seed) => {
  let last = seed;
  return () => {
    last = (last * 16_807) % 2_147_483_647;
    return last / 2_147_483_647;
  };
};
const average = (all) => all.reduce((a, b) => a + b, 0) / all.length;

/** A country that fills up with `total` caudillos. Half of them choose their
 * province, and `place` says where the others go. */
function fill(total, shares, place) {
  const chance = luck(71);
  const towns = [];
  const told = [];
  let free = meadows;
  for (let n = 0; n < total; n++) {
    let left = chance();
    const faction = shares.findIndex((s) => {
      left -= s;
      return left < 0;
    });
    const picks = chance() < 0.5;
    const { land } = meadows[Math.floor(chance() * meadows.length)];
    const spot = picks
      ? inProvince(free, land, chance)
      : place(free, towns, faction, chance);
    assert.ok(spot, `Nowhere for number ${n}`);
    const near = towns.filter((t) => apart(t, spot) <= 10);
    if (!picks) {
      told.push({
        faction,
        mates: near.filter((t) => t.faction === faction).length,
        rivals: near.filter((t) => t.faction !== faction).length,
        room: free.filter((m) => apart(m, spot) <= 6).length,
      });
    }
    towns.push({ faction, home: true, x: spot.x, y: spot.y });
    free = free.filter(
      (m) => Math.max(Math.abs(m.x - spot.x), Math.abs(m.y - spot.y)) > 1
    );
  }
  return told;
}
/** As it was until now, and goes on being for whoever chooses. */
function inProvince(free, land, chance) {
  const own = free.filter((m) => m.land === land);
  let best = Number.POSITIVE_INFINITY;
  let spot;
  for (const m of own.length ? own : free) {
    const far = apart(m, cityOf(land));
    const rank = far + chance() * 12 + (far < 5 ? 99 : 0);
    if (rank < best) {
      best = rank;
      spot = m;
    }
  }
  return spot;
}
const kin = (free, towns, faction, chance) =>
  amongKin(free, towns, faction, cityOf(cradleOf(faction)), chance);
const capital = (free, _, __, chance) => inProvince(free, 1, chance);

for (const [name, shares] of [
  ["as big as each other", [0.2, 0.2, 0.2, 0.2, 0.2]],
  ["one much bigger", [0.5, 0.2, 0.15, 0.1, 0.05]],
]) {
  test(`Close to their own and not to rivals, with factions ${name}`, () => {
    const [before, after] = [capital, kin].map((how) => fill(400, shares, how));
    const of = (all, what) => average(all.map((t) => t[what]));
    assert.ok(of(after, "mates") > of(before, "mates") * 1.3);
    assert.ok(of(after, "rivals") < of(before, "rivals") / 3);
    assert.ok(of(after, "room") > of(before, "room"));
    // Also those of the smallest one.
    const few = (all) => all.filter((t) => t.faction === 4);
    assert.ok(of(few(after), "mates") > of(few(before), "mates"));
    assert.ok(of(few(after), "rivals") < of(few(before), "rivals") / 3);
    assert.ok(of(few(after), "room") > of(few(before), "room"));
  });
}

test("The first ones go to the land of their faction, and there is always a place", () => {
  for (const [faction, land] of HOMELANDS.map((l) => l[0]).entries()) {
    const spot = kin(meadows, [], faction, luck(faction + 1));
    assert.ok(apart(spot, cityOf(land)) < 15);
  }
  // With everything around taken they go further, whoever is there.
  const far = meadows.filter((m) => apart(m, cityOf(5)) > 40);
  const mate = { faction: 1, home: true, ...cityOf(5) };
  for (const towns of [[], [mate]]) {
    assert.ok(apart(kin(far, towns, 1, luck(3)), cityOf(5)) < 50);
  }
  assert.equal(kin([], [mate], 1, luck(3)), undefined);
  // Those who left are nobody's neighbours.
  const gone = { faction: 1, home: false, ...cityOf(16) };
  assert.ok(apart(kin(meadows, [gone], 1, luck(3)), cityOf(5)) < 15);
});

test("When a land is full its neighbours open, first those of nobody", () => {
  // 1 and 2 are of the faction 2 and 3, 15 and 21 of nobody.
  const next = (land) =>
    ({ 1: [2, 5], 10: [21, 5], 2: [1, 3, 15], 21: [22], 5: [1, 10] })[land] ??
    [];
  const open = (faction, ...roomy) => openTo(faction, new Set(roomy), next);
  assert.deepEqual(open(2, 1, 2, 5, 15), [1]);
  assert.deepEqual(open(2, 2, 5, 15), [2, 5]);
  // One province with room is enough for the others not to open.
  assert.deepEqual(open(3, 4, 15), [4]);
  assert.deepEqual(open(3, 1, 15), [15]);
  assert.deepEqual(open(4, 5, 21), [21]);
  assert.deepEqual(open(4, 5), [5]);
  // Then the neighbours of those, and anywhere before nowhere.
  assert.deepEqual(open(4, 22), [22]);
  assert.deepEqual(open(2, 17), [17]);
  assert.deepEqual(open(2), []);
});

const town = (id, owner, x, y) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [1, 1, 0, 0, 0, 0, 0, 0, 0, 0],
    name: `Posta ${id}`,
    owner,
    res: [500, 500, 500, 500],
    rest: 0,
    troops: [0, 0, 0, 0],
    x,
    y,
  },
];
/** A group of the faction 4 in Mendoza, one of the 1 in Salta, and some to
 * come: 4, 1, 4, 1, 0 and 4. */
const FOLK = [4, 4, 4, 1, 1, 1, 4, 1, 4, 1, 0, 4];
const [WEST, NORTH] = [cityOf(12), cityOf(8)];
function groups() {
  const rows = [];
  for (const [n, from] of [WEST, WEST, WEST, NORTH, NORTH, NORTH].entries()) {
    const spot = meadows.find(
      (m) =>
        apart(m, from) > 5 &&
        rows.every(([, r]) => apart(m, r) > 3) &&
        apart(m, from) < 14
    );
    rows.push(town(n + 1, `persona-${n}`, spot.x, spot.y));
  }
  return rows;
}

for (const [name, world, more] of [
  [
    "The second season of the first world",
    "virreinato-2-t2",
    { DOMINIOS_MAYO: String(Date.now() - 98 * DAY) },
  ],
  [
    "The double speed world since its first day",
    "virreinato-doble",
    { DOMINIOS_DOBLE: new Date(Date.now() - DAY).toISOString() },
  ],
]) {
  test(`${name} puts together those of a faction`, async (t) => {
    const { alive, write } = await past(t, {
      factions: FOLK,
      rows: groups(),
      world,
    });
    await write([
      ["UPDATE player SET shield=?", [Date.now() + DAY]],
      [
        "UPDATE player SET home=(SELECT id FROM town WHERE owner=player.id) WHERE id IN (SELECT owner FROM town)",
        [],
      ],
    ]);
    const here = await alive(more);
    const found = async (n, order, host) => {
      const { data, status } = await here.ask("orden", {
        host,
        order: { name: "Posta", op: "fundacion", ...order },
        seat: {
          caudillo: {
            emblem: 0,
            faction: FOLK[n],
            first: "Ñata",
            last: "Sosa",
            portrait: 0,
            skill: 1,
          },
          id: `persona-${n}`,
          user: `Persona${n}`,
        },
      });
      assert.equal(status, 200, data.error);
      return data.towns[0];
    };
    // Before founding nothing says where they are.
    const { data } = await here.play(6, { mapa: true, op: "estado" });
    assert.ok(data.map.towns.every((p) => p[3] > 0));
    assert.deepEqual(data.map.lands, HOMELANDS);
    assert.ok(apart(await found(6, { cerca: true }), WEST) < 25);
    assert.ok(apart(await found(7, { cerca: true }), NORTH) < 25);
    // Whoever chooses goes where they chose, and a friend goes first.
    const own = await found(8, { province: 13 });
    assert.equal(landOf(own.x, own.y), 13);
    const guest = await found(9, { cerca: true, junto: true }, "persona-3");
    assert.ok(apart(guest, NORTH) < 20);
    // Nobody of theirs yet: the land of their faction.
    const first = await found(10, { cerca: true });
    assert.ok(apart(first, cityOf(cradleOf(FOLK[10]))) < 15);
    await here.close();
  });
}

test("The season that had begun goes on as it was", async (t) => {
  const { alive } = await past(t, {
    factions: FOLK,
    rows: groups(),
    world: "virreinato-2",
  });
  // On its first day and on its last one, whatever the page asks for.
  for (const [n, days] of [
    [6, 2],
    [8, 89],
  ]) {
    const here = await alive({
      DOMINIOS_MAYO: String(Date.now() - days * DAY),
    });
    const order = { cerca: true, name: "Posta", op: "fundacion" };
    const no = await here.play(n, order);
    assert.equal(no.status, 409);
    assert.match(no.data.error, ASK);
    const { data, status } = await here.play(n, { ...order, province: 13 });
    assert.equal(status, 200, data.error);
    assert.equal(landOf(data.towns[0].x, data.towns[0].y), 13);
    await here.close();
  }
});
