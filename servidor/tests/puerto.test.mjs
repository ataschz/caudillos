import "./workers.mjs";
import assert from "node:assert/strict";
import test from "node:test";

// How far a town is from the sea, by the road that its carts take. To look for
// a way takes a while, so it is done once for each town and kept.

const { rule } = await import("../src/motor.ts");
const { Regions, SURVEY } = await import("../src/regiones.ts");
const { FEET, travel, WHEELS } = await import("../src/camino.ts");

const PORTS = [1, 14, 31];
const [SALTA, CORDOBA, MENDOZA] = [8, 5, 12];
const seat = (city) => [rule(22, city, 0), rule(22, city, 1)];
const beside = (city) => {
  const [x, y] = seat(city);
  return { owner: "persona", x: x + 3, y: y + 1 };
};
/** The regions of a world that began long ago. */
function land({ chapters = 1, kept = new Map() } = {}) {
  const asked = [];
  const regions = new Regions({
    chapters: () => (typeof chapters === "function" ? chapters() : chapters),
    fame: () => 0,
    haste: 1,
    haulage: (from, to) => {
      asked.push([from, to]);
      return travel(from, to, { who: WHEELS }).cost;
    },
    reformed: () => 0,
    rows: (query, place, survey) => {
      const row = query.includes("FROM puerto") && kept.get(place);
      return row && row.survey === survey ? [row] : [];
    },
    write: (query, place, survey, near) => {
      assert.ok(query.includes("INTO puerto"), query);
      kept.set(place, { near, survey });
    },
  });
  return { asked, kept, regions };
}
const NOW = 1e12;
/** The survey, and cells of road from three towns to their ports. */
const MEASURED = [1, 42, 89, 22];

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
  const { asked, kept, regions } = land();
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
  // Nor does waking up again.
  const later = land({ kept });
  const said = towns.map((town) => later.regions.supply(town, NOW));
  assert.equal(later.asked.length, 0);
  assert.deepEqual(
    said,
    towns.map((town) => regions.supply(town, NOW))
  );
  // Once the roads are others, each way is measured again, a single time.
  for (const row of kept.values()) {
    row.survey = SURVEY - 1;
  }
  const rebuilt = land({ kept });
  rebuilt.regions.supply(towns[0], NOW);
  rebuilt.regions.supply(towns[0], NOW);
  assert.equal(rebuilt.asked.length, PORTS.length);
});

test("A blockade sends them to another port without measuring anything", () => {
  let chapters = 1;
  const { asked, regions } = land({ chapters: () => chapters });
  const town = beside(CORDOBA);
  const seen = new Set();
  for (; chapters <= 35; chapters++) {
    const { blocked, cells, far, port } = regions.supply(town, NOW);
    seen.add(port);
    assert.equal(
      cells,
      travel([town.x, town.y], seat(port), { who: WHEELS }).cost
    );
    assert.equal(far, rule(634, cells, Number(blocked)));
  }
  assert.ok(seen.size > 1);
  assert.equal(asked.length, PORTS.length);
});

test("Whoever changes the roads has to say that they are others", () => {
  // If this fails because the ground or what carts pay for it changed, raise
  // SURVEY in regiones.ts and write here what they cost now.
  const cost = (city) =>
    Math.round(land().regions.supply(beside(city), NOW).cells);
  assert.deepEqual(
    [SURVEY, cost(CORDOBA), cost(SALTA), cost(MENDOZA)],
    MEASURED
  );
});

test("In the first days nobody looks for any way to ask for nothing", () => {
  const { asked, regions } = land();
  assert.deepEqual(regions.armoury(beside(SALTA), 1000), { far: 0, shame: 0 });
  assert.equal(asked.length, 0);
});
