import "./workers.mjs";
import assert from "node:assert/strict";
import test from "node:test";

// The bridges over streams and the boats to Colonia: there is no river around
// them that holds people back, so to cross them is to go over their cell.

const { rule } = await import("../src/motor.ts");
const { bankOf, crossingAt, FEET, travel, WHEELS } = await import(
  "../src/camino.ts"
);

const cells = Array.from({ length: 228 * 248 }, (_, n) => [
  n % 228,
  Math.floor(n / 228),
]);
const bridges = cells.filter((cell) => rule(615, ...cell) > 0);

test("Whoever holds a bridge stops those who go over it", () => {
  assert.ok(bridges.some((cell) => rule(600, ...cell) === 3));
  for (const [x, y] of bridges) {
    const ends = [
      [x - 3, y],
      [x + 3, y],
    ];
    for (const who of [FEET, WHEELS]) {
      const { route } = travel(...ends, { via: [[x, y]], who });
      const share = crossingAt(route, x, y);
      assert.ok(share > 0 && share < 10_000, `${x},${y}: ${share}`);
      const [a, b] = bankOf(route, x, y);
      assert.equal(Math.max(Math.abs(a - x), Math.abs(b - y)), 1);
      // Nobody else pays, however close they go.
      const aside = travel([x - 3, y], [x - 1, y], { who });
      assert.equal(crossingAt(aside.route, x, y), -1);
    }
  }
});

test("Whoever will not pay at a bridge goes by its side", () => {
  for (const [x, y] of bridges.filter((cell) => rule(600, ...cell) === 3)) {
    const { cost, route } = travel([x - 3, y], [x + 3, y], {
      around: [[x, y]],
      who: FEET,
    });
    assert.ok(cost < 1000);
    assert.equal(crossingAt(route, x, y), -1);
  }
});
