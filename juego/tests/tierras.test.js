import assert from "node:assert/strict";
import { test } from "node:test";
import { HOMELANDS, joins } from "../../reglas/tierras.js";
import { civs } from "../src/game.js";

test("Every faction has a land, inside the country", () => {
  assert.equal(HOMELANDS.length, civs.length);
  for (const land of HOMELANDS) {
    assert.ok(land.length);
    assert.equal(new Set(land).size, land.length);
    for (const p of land) assert.ok(p > 0 && p < 24);
  }
});

test("A guest begins beside a friend of their faction only", () => {
  for (const a of HOMELANDS.keys())
    for (const b of HOMELANDS.keys()) assert.equal(joins(a, b), a === b);
  assert.equal(joins(null, 0), false);
  assert.equal(joins(undefined, 0), false);
});
