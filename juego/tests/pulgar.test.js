import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Game } from "../src/game.js";
import { doing, refuge } from "../src/pulgar.js";

const engine = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
/** Twelve lancers and riders against as many, each side with a person. */
function field() {
  const setup = new Array(60).fill(0);
  setup[0] = 641 + 0;
  setup.splice(1, 6, 0, 0, 0, 8, 0, 8);
  setup.splice(7, 6, 1, 0, 0, 8, 8, 0);
  const game = Game.battle(engine, setup, 0);
  game.issue(0, [8]);
  game.issue(1, [8]);
  return game;
}
const run = (game, s) => {
  for (let n = 0; n < s * 20; n++) game.step();
};
const middle = (w, ids) =>
  [2, 3].map((k) => ids.reduce((s, i) => s + w[i + k], 0) / ids.length);
const apart = ([a, b], [c, d]) => Math.hypot(a - c, b - d);

test("La retirada los aleja del enemigo y termina en tierra firme", () => {
  const game = field(),
    { w } = game,
    men = game.all(0),
    foes = game.all(1),
    at = (ids) => ids.map((i) => [w[i + 2], w[i + 3]]);
  const before = apart(middle(w, men), middle(w, foes)),
    to = refuge(at(men), at(foes), [-14, 15], (x, z) => game.land(x, z, 0.6));
  assert.ok(to && game.land(...to));
  assert.deepEqual(
    game.act([
      [11, men, 0, 1],
      [2, men, 0, 0, ...to],
    ]),
    [1, 1],
  );
  run(game, 1);
  assert.equal(doing(w, men, true), "Se retiran");
  run(game, 9);
  assert.ok(apart(middle(w, men), middle(w, foes)) > before + 4);
});
test("Sin lugar libre no hay retirada", () => {
  assert.equal(
    refuge([[0, 0]], [[5, 0]], [-14, 15], () => false),
    null,
  );
});
test("Aguantar los deja donde están, aunque vinieran marchando", () => {
  const game = field(),
    { w } = game,
    men = game.all(0);
  game.act([[2, men, 0, 0, 0, 0]]);
  run(game, 1);
  assert.deepEqual(
    game.act([
      [3, men],
      [11, men, 0, 2],
    ]),
    [1, 1],
  );
  run(game, 1);
  const here = middle(w, men);
  run(game, 5);
  assert.ok(apart(middle(w, men), here) < 0.5);
  assert.equal(doing(w, men), "Aguantan");
});
