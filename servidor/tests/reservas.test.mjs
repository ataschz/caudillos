import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test, { describe } from "node:test";
import { Game } from "../../juego/src/game.js";
import { past, rules } from "./past.mjs";
import "./workers.mjs";

// Armies larger than what fights at once: who waits for a place is somebody all
// the same, in the engine and on the compiled worker.

const { command, Field, reckon, SURRENDER, withMore } = await import(
  "../src/motor.ts"
);
const HOUR = 3_600_000;
const rule = await rules();
const sum = (list) => list.reduce((a, b) => a + b, 0);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const [ARMY, WALLS] = [rule(26, 0), rule(26, 1)];

/** The plain, with many of each on both sides and whatever else is asked. */
function setup(ours, theirs, more = {}, levels = undefined) {
  const base = [1, 2, 0, 1, ...ours, 2, 0, 0, ...theirs, levels ? 1 : 0];
  return withMore([...base, ...(levels ?? new Array(10).fill(0))], {
    crowded: true,
    guns: [0, 0],
    kits: [],
    militia: 0,
    moat: 0,
    riding: 0,
    ...more,
  });
}
const figures = ({ w }, team) => {
  let n = 0;
  for (let i = 32; i < w[0]; i += 24) {
    n += Number(w[i] > 1 && w[i] <= 4 && w[i + 1] === team);
  }
  return n;
};

test("Before anybody falls everybody is there, wherever they wait", () => {
  const field = new Field(
    setup([120, 80, 60], [90, 70, 30], {
      allied: [
        { hold: 10, n: 20 },
        { hold: 3, n: 6 },
      ],
      guns: [3, 2],
      militia: 15,
      riding: 50,
    })
  );
  assert.ok(figures(field, 0) <= ARMY + 1 && figures(field, 1) <= WALLS);
  // Whoever gives up takes home all that he brought.
  field.turn([[0, command(SURRENDER)]]);
  const { fresh, ...end } = field.outcome();
  assert.deepEqual(end, {
    allied: [20, 6],
    foe: [90, 70, 24],
    foeHero: false,
    guns: [3, 2],
    hero: true,
    left: [120, 80, 40],
    militia: 15,
    riding: 50,
    won: false,
  });
  assert.ok(sum(fresh) > 50 && fresh.every((n, k) => n <= end.foe[k]));
});

test("Nobody is added, on the field or on paper, and the winner is the same", () => {
  for (const [ours, theirs, levels] of [
    [[90, 60, 30], [20, 10, 0], new Array(10).fill(5)],
    [[140, 100, 60], [50, 40, 20], new Array(10).fill(8)],
    [[60, 20, 10], [100, 80, 40], new Array(10).fill(8)],
    [[180, 90, 60], [60, 40, 20], undefined],
  ]) {
    const plan = setup(ours, theirs, {}, levels);
    const field = new Field(plan);
    while (!field.over) {
      field.step();
      assert.ok(figures(field, 0) <= ARMY + 1 && figures(field, 1) <= WALLS);
    }
    assert.ok(field.w[1] < 300);
    const [led, paper] = [field.outcome(), reckon(plan)];
    assert.equal(led.won, paper.won);
    for (const end of [led, paper]) {
      assert.ok(end.left.every((n, k) => n >= 0 && n <= ours[k]));
      assert.ok(end.foe.every((n, k) => n >= 0 && n <= theirs[k]));
    }
    // What is left of the winner, as a part of all of them.
    const share = ({ foe, left, won }) =>
      won ? sum(left) / sum(ours) : sum(foe) / sum(theirs);
    assert.ok(Math.abs(share(led) - share(paper)) < 0.25);
  }
});

test("A battle with room for everybody says nothing new in its setup", () => {
  const plain = [1, 2, 0, 1, 40, 30, 20, 2, 0, 0, 50, 40, 20, 0];
  const none = { guns: [0, 0], kits: [], militia: 0, moat: 0, riding: 0 };
  assert.equal(withMore(plain, { ...none, crowded: false }), plain);
  assert.equal(new Field(plain).outcome().fresh, undefined);
});

/** Orders for all of a side, those who have just come in too. */
function advance({ w }, team, n) {
  const ids = [];
  for (let i = 32; i < w[0]; i += 24) {
    if (w[i] > 1 && w[i] <= 4 && w[i + 1] === team) {
      ids.push(i);
    }
  }
  const x = ((n * 7) % 40) - 20;
  return [team, [10, ids, 0, 0, x, 8 - x / 2]];
}
function follow(game, orders) {
  for (const [team, order] of orders) {
    game.issue(team, order);
  }
  game.advance(0.05);
  game.advance(0.05);
}
test("The two who direct it and the referee see the same, also after a restart", async () => {
  const engine = new WebAssembly.Module(
    await readFile(new URL("../../reglas/engine.wasm", import.meta.url))
  );
  const plan = setup([110, 70, 40], [90, 60, 30], {
    allied: [{ hold: 5, n: 10 }, undefined],
    guns: [9, 6],
  });
  const people = [0, 1].map(
    (me) => new Game(engine, 0, 0, 1, 0, { call: "deploy", me, setup: plan })
  );
  const room = new Field(plan);
  const waited = [0, 1].map((team) => people[team].cmd(17, team, 9));
  const kept = [];
  for (let n = 0; n < 900 && !room.over; n++) {
    const orders = [0, 1]
      .filter((team) => n % 25 === 10 * team)
      .map((team) => advance(room, team, n));
    kept.push(orders);
    room.turn(orders);
    for (const game of people) {
      follow(game, orders);
    }
    if (n % 30 === 0 || room.over) {
      for (const { w } of people) {
        assert.deepEqual(w, room.w);
      }
    }
  }
  for (const [team, game] of people.entries()) {
    assert.ok(game.cmd(17, team, 9) < waited[team]);
  }
  // The room forgot everything but the setup and the orders.
  const again = new Field(plan);
  for (const orders of kept) {
    again.turn(orders);
  }
  assert.equal(again.hash(), room.hash());
  assert.deepEqual(again.outcome(), room.outcome());
});

// On the compiled worker ------------------------------------------------------

const LEVELS = [8, 6, 6, 6, 6, 9, 8, 6, 2, 1];
/** Cells of one row where people can live. */
function row(...distances) {
  for (let y = 186; y < 206; y++) {
    for (let x = 112; x < 130; x++) {
      const cells = distances.map((d) => [x + d, y]);
      if (cells.every(([a, b]) => rule(24, a, b) && !rule(90, a, b))) {
        return cells;
      }
    }
  }
  return assert.fail("There is no such place");
}
const PLACES = row(0, 4);
const town = (id, owner, troops) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: LEVELS,
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: new Array(5).fill(9000),
    rest: 0,
    troops,
    x: PLACES[id - 1][0],
    y: PLACES[id - 1][1],
  },
];

async function open(t, sent, home, after = []) {
  const { alive, write } = await past(t, {
    factions: [2, 0],
    rows: [town(1, 0, sent), town(2, 1, home)],
    world: "virreinato-2",
  });
  let world = await alive({ DOMINIOS_PRISA: "1" });
  const ask = async (n, order, refused) => {
    const { data, status } = await world.play(n, order);
    assert.equal(status, refused ? 409 : 200, JSON.stringify(data.error));
    assert.ok(!refused || data.error.includes(refused), data.error);
    return data;
  };
  const edit = async (...list) => {
    await world.close();
    await write(list.map((q) => (Array.isArray(q) ? q : [q, []])));
    world = await alive({ DOMINIOS_PRISA: "1" });
  };
  const wait = async (n, what) => {
    for (const end = Date.now() + 25_000; Date.now() < end; ) {
      const state = await ask(n, { op: "estado" });
      if (what(state)) {
        return state;
      }
      await sleep(60);
    }
    return assert.fail(`Waited too long for ${what}`);
  };
  await ask(0, { op: "estado" });
  await edit("UPDATE player SET home=0, shield=0", ...after);
  return { ask, edit, wait };
}
const attack = (troops) => ({
  hero: false,
  kind: "ataque",
  op: "marchar",
  play: false,
  town: 1,
  troops,
  x: PLACES[1][0],
  y: PLACES[1][1],
});
const arrive = () =>
  `UPDATE march SET depart=${Date.now() - HOUR}, arrive=${Date.now() - 1}`;
const told = (state) => state.reports.find((r) => r.kind === "batalla");

describe("Armies of any size", { concurrency: 2 }, () => {
  test("One of 200 sets out, wins and comes back with what it can carry", async (t) => {
    const { ask, edit, wait } = await open(
      t,
      [110, 70, 30, 0, 0],
      [20, 10, 5, 0, 0]
    );
    await ask(0, attack([rule(26, 2) + 1, 0, 0]), "tropas");
    const state = await ask(0, attack([100, 70, 30]));
    assert.deepEqual(state.towns[0].troops.slice(0, 3), [10, 0, 0]);
    assert.equal(sum(state.marches[0].troops), 200);
    await edit(arrive());
    const { marches, reports } = await wait(0, told);
    const fight = told({ reports });
    assert.equal(fight.won, true);
    assert.deepEqual(fight.sent, [100, 70, 30]);
    assert.ok(sum(fight.left) > 170 && sum(fight.left) < 200);
    const back = marches.find((m) => m.kind === "vuelta");
    // The prisoners, if any, walk with them.
    assert.ok(sum(back.troops) >= sum(fight.left));
    const room = sum(fight.left.map((n, k) => n * rule(11, k + 2)));
    assert.ok(sum(fight.loot) > 0 && sum(fight.loot) <= room);
  });
  test("A town with more than its walls hold sends them all", async (t) => {
    const { ask, edit, wait } = await open(
      t,
      [60, 20, 10, 0, 0],
      [90, 70, 40, 0, 0]
    );
    await ask(0, attack([60, 20, 10]));
    await edit(arrive());
    const state = await wait(1, told);
    const fight = told(state);
    assert.equal(fight.won, true);
    assert.deepEqual(fight.foe, [90, 70, 40]);
    assert.deepEqual(state.towns[0].troops.slice(0, 3), fight.foeLeft);
    assert.ok(sum(fight.foeLeft) > 120);
    // Of those who fell, some are wounded in the town.
    assert.equal(
      sum(state.towns[0].beds.map((b) => b.n)),
      rule(269, 200 - sum(fight.foeLeft), 0, 0, 1)
    );
  });
});
