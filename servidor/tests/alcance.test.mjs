import "./workers.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { intercept } from "../../reglas/alcance.js";
import { catchUp } from "../../reglas/viveres.js";

const { position, remaining } = await import("../src/cruce-enganches.ts");
const { rule } = await import("../src/motor.ts");

// Pick a time on the original march, well beyond its first bend. Approach
// the same cell both early and at the very last instant of its time slot.
function* journeys() {
  let seed = 1810;
  const pick = (n) => {
    seed = (seed * 48_271) % 2_147_483_647;
    return seed % n;
  };
  const roads = [];
  for (let y = 3; y < rule(23, 1) - 3; y++) {
    for (let x = 3; x < rule(23, 0) - 3; x++) {
      if (!rule(58, x, y)) {
        continue;
      }
      for (const [dx, dy] of [
        [1, 0],
        [0, 1],
        [1, 1],
        [1, -1],
      ]) {
        if (
          rule(58, x - dx, y - dy) &&
          rule(58, x + dx, y + dy) &&
          rule(609, x, y, x - dx, y - dy) &&
          rule(609, x, y, x + dx, y + dy)
        ) {
          roads.push({ x, y, dx, dy });
        }
      }
    }
  }
  for (let i = 0; i < 512; i++) {
    const depart = 1_800_000_000_000 + pick(100_000);
    const lasts = 600_000 + pick(120_000_000);
    const now = depart + pick(Math.floor(lasts / 4));
    const a = 3000 + pick(1800);
    const b = 5200 + pick(3400);
    const goal = roads[pick(roads.length)];
    const { x, y } = goal;
    const sign = i % 2 === 0 ? 1 : -1;
    const dx = goal.dx * sign;
    const dy = goal.dy * sign;
    const route = [
      x - dx + dy,
      y - dy - dx,
      0,
      x - dx,
      y - dy,
      a,
      x + dx,
      y + dy,
      b,
      x + dx - dy,
      y + dy + dx,
      10_000,
    ];
    const m = { depart, arrive: depart + lasts, trip: { route } };
    const end =
      Math.ceil(depart + ((a + ((b - a) * 3) / 4) * lasts) / 10_000) - 1;
    yield { m, now, goal, end };
  }
}

function meets({ m, now, goal, end }, cart, early) {
  const ms = early ? 1000 : end - now;
  const route = remaining(m, now);
  const ride = (x, y) => (x === goal.x && y === goal.y ? { ms } : undefined);
  const hit = cart
    ? catchUp(route, now, m.arrive, rule, goal, 500, ride)
    : intercept(route, now, m.arrive, ride);
  if (!hit || (early ? hit.at <= now + ms : hit.at !== end)) {
    return false;
  }
  const here = position(m, hit.at);
  return Math.round(here.x) === goal.x && Math.round(here.y) === goal.y;
}

for (const cart of [false, true]) {
  test(
    cart
      ? "La carreta encuentra a la columna, tanto si espera como si llega justo"
      : "El cruce ocurre en la misma casilla, tanto si esperan como si llegan justo",
    () => {
      const misses = { early: 0, just: 0 };
      for (const journey of journeys()) {
        if (!meets(journey, cart, true)) {
          misses.early++;
        }
        if (!meets(journey, cart, false)) {
          misses.just++;
        }
      }
      assert.deepEqual(misses, { early: 0, just: 0 });
    }
  );
}

test("Si llegan cuando la columna ya pasó, no hay encuentro en la casilla de al lado", () => {
  const route = [122, 22, 0, 124, 22, 10_000];
  const ride = (x) => (x === 123 ? { ms: 7501 } : undefined);
  assert.equal(intercept(route, 0, 10_000, ride), undefined);
  assert.equal(
    catchUp(route, 0, 10_000, rule, { x: 122, y: 22 }, 500, ride),
    undefined
  );
});
