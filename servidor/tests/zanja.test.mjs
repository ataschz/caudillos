import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { Game, random } from "../../juego/src/game.js";
import { LOTS, PLACES, workAt } from "../../reglas/lugares.js";
import { past, rules } from "./past.mjs";
import "./workers.mjs";

// The ditch and the palisade: a work of the towns, and what a battle knows.

const { Field, MOAT, reckon, withMore } = await import("../src/motor.ts");
const engine = new WebAssembly.Module(
  await readFile(new URL("../../reglas/engine.wasm", import.meta.url))
);
const rule = await rules();
const WORK = 21;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const LEVELS = [5, 3, 2, 2, 1, 6, 4, 6, 0, 5];
const cells = [];
for (let y = 60; cells.length < 2; y += 4) {
  for (let x = 40; x < 100 && cells.length < 2; x += 4) {
    if (rule(24, x, y)) {
      cells.push([x, y]);
    }
  }
}
const row = (id) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: LEVELS,
    name: `Pueblo ${id}`,
    owner: "persona-0",
    res: [9000, 9000, 9000, 9000, 9000],
    rest: 0,
    troops: [0, 0, 0, 0],
    x: cells[id - 1][0],
    y: cells[id - 1][1],
  },
];

test("The towns of before keep their land and begin without works around", async (t) => {
  assert.equal(workAt(MOAT, []), WORK);
  const { alive, write } = await past(t, {
    factions: [2],
    rows: [row(1), row(2)],
    world: "virreinato-2",
  });
  const bindings = { DOMINIOS_PRISA: "2000" };
  let world = await alive(bindings);
  await world.play(0, { op: "estado" });
  await world.close();
  // As they were left by the version before this one: the establo was the last.
  const land = Array.from({ length: LOTS }, (_, n) => (n * 3) % 5),
    works = Array.from({ length: MOAT }, (_, n) => (PLACES[n] ? n % 4 : 0));
  works[0] = 1;
  await write([
    [
      `UPDATE town SET land='${JSON.stringify(land)}', levels='${JSON.stringify(works)}' WHERE id=2`,
      [],
    ],
  ]);
  world = await alive(bindings);
  const look = async () => (await world.play(0, { op: "estado" })).data;
  const build = (town) =>
    world.play(0, { op: "construir", town, what: MOAT }).then((r) => r);
  const { towns } = await look();
  assert.deepEqual(towns[1].land, land);
  assert.deepEqual(towns[1].levels, [
    ...works,
    ...new Array(PLACES.length - MOAT).fill(0),
  ]);
  assert.equal(towns[0].levels[MOAT], 0);

  // Only a comandancia of some size may begin one, and it is paid for.
  const refused = await build(2);
  assert.equal(refused.status, 409);
  assert.ok(
    refused.data.error.includes(String(rule(19, WORK))),
    refused.data.error
  );
  const before = towns[0].res;
  const { data, status } = await build(1);
  assert.equal(status, 200, data.error);
  for (const r of [1, 2, 3, 4]) {
    const paid = before[r] - data.towns[0].res[r];
    assert.ok(Math.abs(paid - rule(1, WORK, 1, r)) < 60, `${r}: ${paid}`);
  }
  for (const end = Date.now() + 20_000; ; await sleep(50)) {
    const [town] = (await look()).towns;
    if (town.levels[MOAT] === 1) {
      break;
    }
    assert.ok(Date.now() < end, "the ditch never ended");
  }
});

const base = (map, troops, foe, town = 1) => [
  ...[map, 2, 0, 0, ...troops, 3, 0, 0, ...foe, town],
  ...new Array(10).fill(town * 5),
];
const extra = (setup, moat) =>
  withMore(setup, { guns: [0, 0], kits: [], militia: 0, moat, riding: 0 });
const stakes = ({ w }) => {
  let n = 0;
  for (let i = 32; i < w[0]; i += 24) {
    n += Number(w[i] === 17);
  }
  return n;
};

test("A battle knows the works of the town, and those of before stay the same", () => {
  const setup = base(31, [20, 10, 5], [10, 10, 5]);
  assert.equal(extra(setup, 0), setup);
  assert.equal(stakes(new Field(setup)), 0);
  assert.equal(stakes(new Field(extra(setup, 3))), 0);
  assert.ok(stakes(new Field(extra(setup, 4))) > 10);
  // What was asked before does not stay for the next one.
  const wins = (all) => {
    const roll = Math.random;
    Math.random = () => 0.5;
    try {
      return reckon(all).won;
    } finally {
      Math.random = roll;
    }
  };
  let changed = 0;
  for (let men = 10; men < 60; men += 1) {
    const even = base(31, [men, 0, 0], [20, 10, 0]);
    const open = wins(even),
      shut = wins(extra(even, 10));
    assert.ok(open || !shut, "the works never help the one who attacks");
    changed += Number(open !== shut);
    assert.equal(wins(even), open);
  }
  assert.ok(changed > 0 && changed < 12, `${changed}`);
});

test("El navegador y el servidor dan lo mismo con zanja y con palo a pique", () => {
  for (const [map, moat] of [
    [30, 2],
    [71, 5],
    [32, 10],
    [33, 7],
  ]) {
    const setup = extra(base(map, [24, 14, 8], [18, 12, 6]), moat);
    setup[40] = 2;
    const field = new Field(setup),
      game = Game.battle(engine, setup, 0),
      rand = random(5);
    assert.equal(game.works, moat);
    for (let n = 1; n <= 1200 && !field.over; n++) {
      const men = game.all(0).filter((i) => game.w[i] < 5),
        post = game.all(1).find((i) => game.w[i] === 17);
      const turn = [];
      if (n === 1) {
        turn.push([0, [8, [], 0, 0, 0, 0]]);
      } else if (rand() < 0.04) {
        const some = men.filter(() => rand() < 0.4);
        turn.push([0, [2, some, post ?? 0, 0, 4, -8]]);
      }
      field.turn(turn);
      for (const [team, order] of turn) {
        game.issue(team, order);
      }
      game.step();
      game.step();
      if (n % 100 === 0) {
        assert.equal(game.fingerprint(), field.hash(), `${map}, turno ${n}`);
      }
    }
  }
});
