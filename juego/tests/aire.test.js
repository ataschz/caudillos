import assert from "node:assert/strict";
import test from "node:test";
import { Air } from "../src/aire.js";

test("The shadow of a bird is a flat spot near it, and not another bird", () => {
  const drawn = [];
  const world = {
    ex: 19,
    ey: 11,
    x: 0,
    z: 0,
    life: 0,
    rand: () => 0.99,
    level: () => 0,
    sprite: (_, x, y, z) => drawn.push({ bird: true, x, y, z }),
    disc: (x, y, z, wide, deep) => drawn.push({ x, y, z, wide, deep }),
  };
  const air = new Air(world);
  air.step(7);
  const many = air.flock.birds.length;
  air.show();
  const [spots, birds] = [drawn.slice(0, many), drawn.slice(many)];
  assert.equal(birds.length, many);
  spots.forEach(({ bird, x, y, z, wide, deep }, i) => {
    assert.ok(!bird && deep < wide);
    assert.equal(y, 0);
    const far = Math.hypot(x - birds[i].x, z - birds[i].z);
    assert.ok(far > 0.5 && far < 2.5, `${far} away`);
  });
});
