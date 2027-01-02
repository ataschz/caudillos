import assert from "node:assert/strict";
import test from "node:test";
import { mute } from "../src/corte.js";

const named = (name) => Object.assign(new Error(), { name });

test("Una falla del servidor no se cuenta como falta de conexión", () => {
  assert.equal(mute(500), true);
  assert.equal(mute(503, named("SyntaxError")), true);
  assert.equal(mute(undefined, named("TimeoutError")), true);
  assert.equal(mute(200, named("SyntaxError")), true);
});
test("Si no se llegó al servidor, es la conexión", () => {
  assert.equal(mute(undefined, named("TypeError")), false);
  // It was lost halfway through the answer.
  assert.equal(mute(200, named("TypeError")), false);
  assert.equal(mute(undefined, named("TimeoutError"), false), false);
});
