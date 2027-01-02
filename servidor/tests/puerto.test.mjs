import "./workers.mjs";
import assert from "node:assert/strict";
import test from "node:test";

// How far a town is from the sea, by the road that its carts take. To look for
// a way takes a while, so it is done once for each town and remembered.

const { rule } = await import("../src/motor.ts");
const { Regions } = await import("../src/regiones.ts");
const { FEET, travel, WHEELS } = await import("../src/camino.ts");

const PORTS = [1, 14, 31];
const [SALTA, CORDOBA, MENDOZA] = [8, 5, 12];
const seat = (city) => [rule(22, city, 0), rule(22, city, 1)];
const beside = (city) => {
  const [x, y] = seat(city);
  return { owner: "persona", x: x + 3, y: y + 1 };
};
/** The regions of a world that began long ago. */
function land(chapters = 1) {
  const asked = [];
  const regions = new Regions({
    chapters: () => chapters,
    fame: () => 0,
    haste: 1,
    haulage: (from, to) => {
      asked.push([from, to]);
      return travel(from, to, { who: WHEELS }).cost;
    },
    reformed: () => 0,
    rows: () => [],
    write: () => undefined,
  });
  return { asked, regions };
}
const NOW = 1e12;

test("It is the road of the carts, and the same back", () => {
  const { regions } = land();
  for (const city of [CORDOBA, SALTA, MENDOZA]) {
    const town = beside(city);
    const from = [town.x, town.y];
    const { cells, far, port } = regions.supply(town, NOW);
    // The closest one is that of the shortest road, and not of a straight line
    // over the mountains.
    const all = PORTS.map((n) => travel(from, seat(n), { who: WHEELS }).cost);
    assert.equal(cells, Math.min(...all));
    assert.equal(port, PORTS[all.indexOf(cells)]);
    assert.ok(
      Math.abs(cells - travel(seat(port), from, { who: WHEELS }).cost) < 0.01
    );
    // Wheels pay more for what is not a road than people on foot.
    assert.ok(cells >= travel(from, seat(port), { who: FEET }).cost);
    assert.equal(far, rule(634, cells, 0));
  }
});

test("Nobody looks for the same way twice, however much they ask", () => {
  const { asked, regions } = land();
  const towns = [beside(CORDOBA), beside(SALTA)];
  for (let n = 0; n < 50; n++) {
    for (const town of towns) {
      regions.supply(town, NOW + n);
      regions.armoury(town, NOW + n);
    }
  }
  assert.equal(asked.length, 2 * PORTS.length);
  // Undoing an order does not move the roads.
  regions.drop();
  regions.supply(towns[0], NOW);
  assert.equal(asked.length, 2 * PORTS.length);
  regions.forgetWays();
  regions.supply(towns[0], NOW);
  assert.equal(asked.length, 3 * PORTS.length);
});

test("In the first days nobody looks for any way to ask for nothing", () => {
  const { asked, regions } = land();
  assert.deepEqual(regions.armoury(beside(SALTA), 1000), { far: 0, shame: 0 });
  assert.equal(asked.length, 0);
});
