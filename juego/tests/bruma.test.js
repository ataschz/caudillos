import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Game, battleground, maps, rulebook } from "../src/game.js";
import { COLS, ROWS, Veil, lift } from "../src/bruma.js";

const engine = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(engine);
const FIELD = battleground(rule, 1);
/** Map, then each side: faction, talent, leader and troops, and no town. */
const setup = (map, mine, foes) => [
  ...[map, 2, 0, 1, ...mine, 2, 0, 0, ...foes, 0],
  ...new Array(10).fill(0),
];
const men = (g, team) => g.all(team).filter((i) => g.w[i] > 1 && g.w[i] <= 4);
const saved = (g, data = [...g.w]) => ({
  civ: g.civs[0],
  map: g.map,
  enemy: g.civs[1],
  data,
  ai: { aiTime: g.aiTime, raid: g.raid, round: g.round },
});

test("El campo nuevo es el mismo mapa, con niebla", () => {
  for (let map = 0; map < maps.length; map++) {
    const old = new Game(engine, 0, map),
      fresh = new Game(engine, 0, battleground(rule, map));
    assert.deepEqual([old.map, fresh.map], [map, map]);
    assert.deepEqual([old.foggy, fresh.foggy], [false, true]);
    assert.deepEqual(
      old.all().map((i) => [old.w[i], old.w[i + 2], old.w[i + 3]]),
      fresh.all().map((i) => [fresh.w[i], fresh.w[i + 2], fresh.w[i + 3]]),
    );
  }
});
test("Al empezar solo se conoce del rival la comandancia, y al terminar se ve todo", () => {
  const g = new Game(engine, 0, FIELD, 1, 1),
    { w } = g,
    seen = g.shown();
  const theirs = g.all(1);
  assert.deepEqual(
    seen.filter((i) => w[i + 1] === 1),
    [g.bases[1]],
  );
  assert.equal(g.known(g.bases[1]), 1);
  assert(g.all(0).every((i) => g.known(i) === 2));
  assert(g.all(2).every((i) => g.known(i) === 2));
  w[2] = 1;
  assert(theirs.every((i) => g.known(i) === 2));
});
test("No se puede mandar a nadie contra quien no se ve, pero sí a la comandancia", () => {
  const g = new Game(engine, 0, FIELD, 1, 1),
    { w } = g,
    mine = men(g, 0),
    [foe] = men(g, 1);
  const tell = (j) => g.act([[2, mine, j]])[0];
  const before = g.fingerprint();
  assert.equal(tell(foe), -1);
  assert.equal(g.fingerprint(), before);
  assert.equal(tell(g.bases[1]), 1);
  // The hall of the others is a building like any other.
  assert.equal(tell(g.all(1).find((i) => w[i] === 7)), -1);
});
test("Una práctica con niebla se guarda y sigue igual; una vieja sigue sin niebla", () => {
  const a = new Game(engine, 1, FIELD, 3, 1);
  for (let t = 0; t < 1801; t++) a.step();
  const b = Game.restore(engine, saved(a));
  assert.equal(b.foggy, true);
  for (let t = 0; t < 1500; t++) for (const g of [a, b]) g.step();
  assert.equal(b.fingerprint(), a.fingerprint());

  const old = new Game(engine, 1, 1, 3, 1);
  assert.equal(Game.restore(engine, saved(old)).foggy, false);
  // Whatever else that slot could bring does not get in.
  for (const junk of [0, 12.5, 14, 1e9, -3]) {
    const data = [...old.w];
    data[28] = junk;
    const g = Game.restore(engine, saved(old, data));
    assert.deepEqual([g.w[28], g.foggy], [2, false], String(junk));
  }
});
test("El campo de un paso se guarda entero, con la marca que sigue o sin ella", () => {
  // 640 is for whoever forces a pass. The one that comes after is 1280.
  const old = new Game(engine, 1, battleground(rule, 0), 3, 1);
  for (const ground of [1150, 1150 + 1280]) {
    const data = [...old.w];
    data[28] = ground + 1;
    const g = Game.restore(engine, saved(old, data));
    assert.deepEqual([g.w[28], g.foggy], [ground + 1, true]);
  }
});
test("Los dos lados ven cosas distintas en la misma batalla", () => {
  const field = setup(FIELD, [12, 4, 3], [9, 6, 2]);
  const [a, b] = [0, 1].map((me) => Game.battle(engine, field, me));
  let apart = 0;
  for (let t = 0; t < 9600 && !a.over; t++) {
    for (const g of [a, b]) g.step();
    if (t % 50) continue;
    assert.equal(a.fingerprint(), b.fingerprint());
    const [mine, theirs] = [a, b].map((g) => g.shown().length);
    apart += mine !== theirs || mine < a.all().length;
    // Whoever is shot at or struck always has somebody in sight.
    for (const i of men(a, 0)) {
      const j = a.w[i + 7];
      if (j && a.w[j + 1] === 1) assert(a.known(j), "ataca a quien no ve");
    }
  }
  assert(a.over && apart > 0);
});
test("Si nadie se encuentra, la polvareda delata al otro", () => {
  const g = Game.battle(engine, setup(FIELD, [5, 0, 0], [5, 0, 0]), 0);
  for (const team of [0, 1]) g.issue(team, [8]);
  const theirs = men(g, 1);
  const steps = (s) => {
    for (let t = 0; t < s * 20; t++) g.step();
  };
  steps(40);
  assert(!g.dusty && theirs.every((i) => !g.known(i)));
  steps(7);
  assert(g.dusty && theirs.every((i) => g.known(i) === 2));
  steps(7);
  assert(!g.dusty && theirs.every((i) => !g.known(i)));
});

test("Se abre alrededor de cada uno y se cierra en el borde", () => {
  const grid = lift([[0, 0, 10]]);
  const at = (x, z) => grid[(z + ROWS / 2) * COLS + x + COLS / 2];
  assert.equal(at(0, 0), 255);
  assert.equal(at(8, 0), 255);
  assert.equal(at(12, 0), 0);
  assert(at(9, 0) > 0 && at(10, 0) < 255);
  assert.equal(at(0, 5), at(5, 0));
  // Two together open what each one would.
  const both = lift([
    [0, 0, 10],
    [20, 5, 6],
  ]);
  for (let i = 0; i < both.length; i++) assert(both[i] >= grid[i]);
  assert.equal(both[(5 + ROWS / 2) * COLS + 20 + COLS / 2], 255);
  // Next to the edge of the field nothing leaks to the other side.
  const edge = lift([[39, 0, 5]]);
  assert.equal(edge[(ROWS / 2) * COLS], 0);
});
test("La niebla se mira cinco veces por segundo y no en cada cuadro", () => {
  const g = Game.battle(engine, setup(FIELD, [5, 0, 1], [5, 0, 0]), 0),
    veil = new Veil(g);
  let looks = 0;
  for (let t = 0; t < 1000; t += 16) looks += veil.look(t);
  assert.equal(looks, 5);
  const [i] = men(g, 0),
    [j] = men(g, 1);
  assert(veil.clear(g.w[i + 2], g.w[i + 3]));
  assert(!veil.clear(g.w[j + 2], g.w[j + 3]));
  assert(!veil.clear(900, 900));
  g.w[2] = 1;
  veil.look(5000);
  assert(veil.clear(g.w[j + 2], g.w[j + 3]));
});
