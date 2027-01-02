import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { open, row, town } from "./niebla.mjs";
import { rules } from "./past.mjs";

const rule = await rules();
const HOUR = 3_600_000;
const [COLS, ROWS] = [rule(23, 0), rule(23, 1)];
/** The Posta del Valle Fértil, where there were some until December 2026. */
const POSTA = [57, 149];
const cells = Array.from({ length: COLS * ROWS }, (_, i) => [
  i % COLS,
  Math.floor(i / COLS),
]);

test("Nobody camps on a posta, a ford or a pass", async () => {
  const source = await readFile("../reglas/postas.blood", "utf8");
  const [xs, ys] = ["STOP_X", "STOP_Y"].map((name) =>
    source
      .split(`const ${name}: [u8; 56] = [`)[1]
      .split("]")[0]
      .split(",")
      .map((n) => Number.parseInt(n, 10))
  );
  assert.equal(xs.length, 56);
  assert.deepEqual(
    xs.map((x, n) => [x, ys[n]]).filter((c) => rule(15, ...c)),
    []
  );
});

test("All the other outlaws are where they were", () => {
  // Every one of them, by cell and level, except the one of the posta and the
  // eight that were on a pass of a river.
  const all = cells.filter((c) => rule(15, ...c));
  let mark = 0;
  for (const [x, y] of all) {
    mark = (mark * 31 + (y * COLS + x) * 8 + rule(15, x, y)) % 1_000_000_007;
  }
  assert.deepEqual([all.length, mark], [1309, 858_349_177]);
});

/** Somebody who attacks some outlaws near home. */
async function raid(t) {
  const [a] = row(0);
  const [lair] = cells
    .filter((c) => rule(15, ...c))
    .sort(
      (b, c) =>
        Math.hypot(b[0] - a[0], b[1] - a[1]) -
        Math.hypot(c[0] - a[0], c[1] - a[1])
    );
  const world = await open(t, {
    factions: [2],
    haste: 3000,
    rows: [town(1, 0, a)],
  });
  const attack = (more) =>
    world.ask(0, {
      hero: false,
      kind: "ataque",
      op: "marchar",
      town: 1,
      troops: [20, 0, 0],
      x: lair[0],
      y: lair[1],
      ...more,
    });
  /** Everybody is back, and the last report says that there was nobody. */
  const home = async () => {
    const state = await world.wait(
      0,
      (s) => !(s.marches.length || s.battles.length)
    );
    assert.deepEqual(state.towns[0].troops.slice(0, 3), [40, 20, 10]);
    const [last] = state.reports.filter((r) => r.kind === "vacio");
    assert.deepEqual([last?.x, last?.y], POSTA);
  };
  return { ...world, attack, home };
}

test("Whoever was on the way to them comes back", async (t) => {
  const { attack, edit, home } = await raid(t);
  await attack({ play: false });
  await edit([["UPDATE march SET x=?, y=?", POSTA]]);
  await home();
});

test("Whoever was waiting there for the battle comes back at once", async (t) => {
  const { attack, edit, home, wait } = await raid(t);
  await attack({ play: true });
  await wait(0, (s) => s.battles.length);
  await edit([
    ["UPDATE battle SET x=?, y=?, until=?", [...POSTA, Date.now() + HOUR]],
  ]);
  await home();
});

test("A battle that had begun there ends as any other", async (t) => {
  const { attack, edit, wait } = await raid(t);
  await attack({ play: true });
  await wait(0, (s) => s.battles.length);
  const now = Date.now();
  await edit([
    [
      "UPDATE battle SET x=?, y=?, since=?, until=?, foe='[5,3,0]'",
      [...POSTA, now, now + 500],
    ],
  ]);
  const state = await wait(0, (s) => !(s.marches.length || s.battles.length));
  assert.ok(state.towns[0].troops[0] > 20, "they are home");
});
