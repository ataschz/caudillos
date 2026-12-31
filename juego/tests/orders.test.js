import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Game } from "../src/game.js";
import {
  commandsTroops,
  DRILL,
  firstSelection,
  formations,
  infantry,
  intent,
  postures,
  producer,
} from "../src/orders.js";

const engine = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
test("En la práctica la tropa usa el mando de batalla y los peones y edificios conservan sus órdenes", () => {
  const game = new Game(engine),
    mine = game.all(game.me),
    worker = mine.find((i) => game.w[i] === 1),
    army = mine.filter((i) => game.w[i] > 1 && game.w[i] <= 4);
  assert.ok(army.length);
  const phone = firstSelection(game, true, army);
  assert.deepEqual(phone, army);
  assert.ok(commandsTroops(game, phone));
  assert.deepEqual(firstSelection(game, false, army), [game.bases[game.me]]);
  assert.deepEqual(firstSelection(game, true, []), [game.bases[game.me]]);
  assert.ok(commandsTroops(game, [army[0]]));
  assert.ok(!commandsTroops(game, [worker]));
  assert.ok(!commandsTroops(game, [worker, ...army]));
  assert.ok(!commandsTroops(game, [game.bases[game.me]]));
  assert.ok(!commandsTroops(game, [game.all(1).find((i) => game.w[i] === 2)]));
});

test("El clic derecho distingue trabajo, combate, reunión y objetivos inválidos", () => {
  const game = new Game(engine),
    {
      w,
      bases: [base, rival],
    } = game;
  const find = (k) => game.all().find((i) => w[i] === k);
  const hall = find(7),
    worker = find(1),
    food = find(10),
    fighter = find(3),
    house = find(6);
  assert(producer(w, base));
  assert(producer(w, hall));
  assert(!producer(w, rival));
  assert(intent(game, [hall], food).error);
  assert(intent(game, [fighter], house).error);
  assert(intent(game, [base], worker).error);
  assert(intent(game, [base], 0, 0, 0).error);
  assert(intent(game, [], rival).error);
  assert.equal(intent(game, [hall], rival).label, "Atacar · Comandancia");
  assert.equal(intent(game, [base], food).label, "Recolectar · Frutales");
  assert.equal(intent(game, [worker, fighter], food).rally, false);
  assert.equal(intent(game, [base], 0, -18, 22).rally, true);
  w[house + 4]--;
  assert.equal(intent(game, [worker], house).label, "Reparar · Casa");
  w[house + 11] = 4;
  assert.equal(intent(game, [base], house).label, "Construir · Casa");
});

test("Una partida restaurada conserva destino y producción independientes en cada edificio", () => {
  const group = new Game(engine),
    base = group.bases[0],
    hall = group.all(0).find((i) => group.w[i] === 7),
    tree = group.all(2).find((i) => group.w[i] === 11);
  group.cmd(6, base, tree);
  group.cmd(6, hall, 0, -20, 22);
  group.cmd(2, base, 1);
  group.cmd(2, hall, 2);
  const restored = new Game(engine);
  restored.w.set(JSON.parse(JSON.stringify([...group.w])));
  for (let t = 0; t < 280; t++) restored.step();
  const [worker, lancer] = restored.all(0).slice(-2);
  const { w } = restored;
  assert.equal(w[worker + 7], tree);
  assert.equal(w[lancer + 8], -20);
  assert.equal(w[lancer + 9], 22);
});

test("La selección dice qué posturas tiene, sin contar peones ni ajenos", () => {
  const game = new Game(engine),
    { w } = game,
    men = game.all(0).filter((i) => w[i] > 1 && w[i] <= 4);
  assert.deepEqual(postures(game, game.all()), [1]);
  assert.deepEqual(
    postures(
      game,
      game.all(0).filter((i) => w[i] === 1),
    ),
    [],
  );
  game.act([[11, men.slice(0, 2), 0, 3]]);
  assert.deepEqual(postures(game, men), [1, 3]);
  assert.deepEqual(postures(game, men.slice(0, 2)), [3]);
});
test("La selección dice qué formaciones tiene desde que se piden", () => {
  const game = new Game(engine),
    { w } = game,
    men = game.all(0).filter((i) => w[i] > 1 && w[i] <= 4);
  const rider = game.cmd(0, 4, 0, -20, 20);
  assert.deepEqual(formations(game, game.all()), [0]);
  assert.deepEqual(
    [infantry(game, men), infantry(game, [rider])],
    [true, false],
  );
  game.act([[12, men, 0, 1]]);
  assert.deepEqual(formations(game, men), [1]);
  for (let t = 0; t < 20 * DRILL + 2; t++) game.step();
  assert(
    men.every((i) => w[i + 13] === 5),
    "ya están formados del todo",
  );
  // Riders do not close ranks: the rest do and the group is mixed.
  game.act([[12, [...men, rider], 0, 2]]);
  for (let t = 0; t < 30 * DRILL; t++) {
    assert.deepEqual(formations(game, [...men, rider]), [0, 2]);
    game.step();
  }
  assert(game.act([[12, [rider], 0, 2]])[0] < 0);
});
test("Una práctica guardada antes de las posturas se abre y sigue como entonces", () => {
  const game = new Game(engine, 0, 1, 1),
    data = Array.from(game.w);
  for (let i = 32; i < data[0]; i += 24)
    if (data[i] && data[i] <= 4) data[i + 12] = data[i + 13] = 0;
  const { aiTime, raid, round } = game;
  const old = Game.restore(engine, {
    civ: 0,
    map: 1,
    enemy: 1,
    data,
    ai: { aiTime, raid, round },
  });
  const { w } = old,
    men = old.all(0).filter((i) => w[i] > 1 && w[i] <= 4);
  // Zero is to attack, which is all there was.
  assert.deepEqual(postures(old, men), [0]);
  assert.deepEqual(formations(old, men), [0]);
  const goods = [w[4], w[5], w[6], w[7]];
  for (let t = 0; t < 20 * 90; t++) old.step();
  assert(w[4] > goods[0] && w[5] > goods[1], "los peones siguen juntando");
  // In defence from now on, they stay where they are and not in a corner.
  const alive = men.filter((i) => w[i]);
  old.act([[11, alive, 0, 1]]);
  for (const i of alive)
    assert(Math.hypot(w[i + 8] - w[i + 2], w[i + 9] - w[i + 3]) < 0.01);
});
