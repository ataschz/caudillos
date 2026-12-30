import assert from "node:assert/strict";
import test from "node:test";
import { past } from "./past.mjs";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const town = (id, owner) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [1, 1, 0, 0, 0, 0, 0, 0, 0, 0],
    name: `Posta ${id}`,
    owner: `persona-${owner}`,
    res: [500, 500, 500, 500],
    rest: 0,
    troops: [0, 0, 0, 0],
    x: 70 + id * 4,
    y: 140,
  },
];

test("The size of a faction are the caudillos who have a town and still come", async (t) => {
  const { alive, write } = await past(t, {
    // The last two have not founded: the first of them is about to choose.
    factions: [2, 2, 2, 3, 3, 0, 4, 1],
    // The first one has two towns and counts once.
    rows: [0, 0, 1, 2, 3, 4, 5].map((owner, n) => town(n + 1, owner)),
    world: "virreinato-2",
  });
  // It makes its new tables on waking up.
  const before = await alive();
  await before.ask("cartel");
  await before.close();
  const visit = (n, ago) => [
    "INSERT INTO fate (owner,at,seen) VALUES (?,?,?) ON CONFLICT(owner) DO UPDATE SET seen=excluded.seen",
    [`persona-${n}`, Date.now() + DAY, Date.now() - ago],
  ];
  await write([visit(1, 9 * DAY), visit(2, 11 * DAY)]);
  const world = await alive();
  const { data } = await world.play(6, { mapa: true, op: "estado" });
  assert.deepEqual(data.map.sizes, [1, 0, 2, 2, 0]);
  const { data: sign } = await world.ask("cartel");
  assert.deepEqual(sign.sizes, [1, 0, 2, 2, 0]);
  // With a town there is nothing left to choose.
  const later = await world.play(0, { mapa: true, op: "estado" });
  assert.equal(later.data.map.sizes, undefined);
  await world.close();
});
