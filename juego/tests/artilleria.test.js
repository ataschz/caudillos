import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  artillery,
  behind,
  CANNON,
  GUNS,
  heads,
  lostGuns,
  parks,
  pulled,
} from "../src/artilleria.js";
import { CANNON as KIND } from "../src/elenco.js";
import { Actor, serve } from "../src/actuar.js";
import { Skeleton } from "../src/esqueleto.js";
import { Game, names, rulebook } from "../src/game.js";
import { parse } from "../src/glb.js";
import { Groups } from "../src/grupos.js";
import { formations, infantry, postures } from "../src/orders.js";
import { PARK } from "../src/plano.js";
import { outfit } from "../src/provisiones.js";

const engine = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(engine);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const town = (more = {}) => {
  const levels = new Array(20).fill(1);
  levels[PARK] = 3;
  return {
    folk: [5, 5, 5, 5, 5, 5, 30, 30, 5],
    id: 1,
    jobs: [],
    levels,
    res: [500, 500, 900, 500, 500],
    troops: [4, 0, 0, 0, 1],
    ...more,
  };
};
const board = (towns, draft = {}) =>
  artillery({
    clockTag: (at) => `[${at}]`,
    draft,
    each: (fn) => [0, 1, 2, 3, 4].map(fn),
    has: (t, r) => t.res[r],
    pace: () => 1,
    plural,
    priceTag: (_, price) => `[${price}]`,
    rule,
    safe: (s) => s,
    short: () => "",
    span: (s) => `${s} s`,
    state: { towns, marches: [], battles: [] },
    tile: (name) => `<i>${name}</i>`,
  });
/** A battle with guns on the first side. */
const field = (guns) => {
  const setup = new Array(44).fill(0);
  setup.splice(0, 13, 1, 0, 0, 0, 6, 4, 0, 1, 0, 0, 6, 4, 0);
  setup[40] = guns;
  return setup;
};

test("Los cañones se cuentan estén donde estén, y con quien los sirve", () => {
  const making = town({ jobs: [{ kind: "pieza", qty: 2 }] });
  assert.deepEqual(
    parks(rule, {
      towns: [making, town({ troops: [1, 0, 0, 0] })],
      marches: [{ troops: [3, 0, 0, 0, 2] }],
    }),
    { guns: 5, room: 2 * rule(310, 3) },
  );
  assert.equal(heads(rule, [4, 2, 1, 0, 2]), 7 + 2 * rule(311));
  assert.equal(heads(rule, [4, 2, 1, 0]), 7);
});
test("Un cañón nunca sale solo", () => {
  const t = town({ troops: [4, 0, 0, 0, 2] });
  assert.equal(pulled(t, 2, 0), 0);
  assert.equal(pulled(t, 9, 1), 2);
  assert.equal(pulled(t, undefined, 1), 0);
  assert.equal(pulled(town({ troops: [4, 0, 0, 0] }), 1, 1), 0);
});
test("El parque ofrece los que faltan y lo dice cuando no entran más", () => {
  const t = town();
  const some = board([t]).panel(t);
  assert.match(some, /1 de 3/);
  assert.match(some, /data-do="piezas"/);
  assert.match(some, /max="2"/);
  const full = town({ troops: [0, 0, 0, 0, 3] });
  assert.doesNotMatch(board([full]).panel(full), /data-do="piezas"/);
  assert.deepEqual(board([t], { n8: 2 }).order(t)[0], {
    count: 2,
    op: "piezas",
    town: 1,
  });
  assert.equal(board([t]).hitch(town({ troops: [4, 0, 0, 0, 0] })), "");
  assert.match(board([t], { guns: 1 }).hitch(t), /van más despacio/);
});
test("Para salir, a cada cañón lo tiran mulas del pueblo", () => {
  const each = rule(313);
  const t = town({
    herd: { mules: each },
    name: "Luján",
    troops: [4, 0, 0, 0, 2],
  });
  const panel = board([t], { guns: 2 });
  assert.match(panel.hitch(t), new RegExp(`${2 * each} mulas.*hay ${each}`));
  assert.equal(panel.stuck(t, [4, 0, 0, 0, 2]), true);
  assert.equal(panel.stuck(t, [4, 0, 0, 0, 1]), false);
  // Near, that is all they take. Far, also the ones for the food.
  const near = outfit(rule, [4, 0, 0, 0, 1], 1, false),
    far = [0, 1].map((n) => outfit(rule, [40, 0, 0, 0, n], 9, false));
  assert.deepEqual([near.light, near.food, near.mules], [true, 0, each]);
  assert.ok(far[1].mules >= far[0].mules + each);
  assert.ok(far[1].food > far[0].food);
});
test("El parte dice quién se quedó con los cañones", () => {
  const tell = (report) =>
    lostGuns({ name: "Ana", foeName: "Luz", ...report }, plural, (s) => s);
  assert.equal(tell({ won: true }), "");
  const guns = { foe: 3, foeLeft: 0, left: 0, sent: 0, taken: 2 };
  assert.match(tell({ guns, won: true, side: 0 }), /Te quedaste con 2 cañones/);
  assert.match(
    tell({
      guns: { ...guns, foe: 0, sent: 1, taken: 1 },
      won: false,
      side: 0,
    }),
    /Se quedaron con 1 cañón de los tuyos/,
  );
});
test("En la batalla se eligen como tropa, pero no forman", () => {
  assert.equal(CANNON, KIND);
  assert.equal(names[CANNON], "Cañón");
  const game = Game.battle(engine, field(2), 0),
    { w } = game,
    guns = game.all(0).filter((i) => w[i] === CANNON),
    groups = new Groups();
  assert.equal(guns.length, 2);
  assert.equal(postures(game, guns).length, 1);
  assert.deepEqual(formations(game, guns), []);
  assert.equal(infantry(game, guns), false);
  groups.keep(1, guns, w);
  assert.equal(groups.all(w)[0].kind, CANNON);
  // Told to go, it moves; and while it moves it cannot fire.
  const [gun] = guns,
    from = [w[gun + 2], w[gun + 3]];
  game.order([gun], 0, from[0] + 3, from[1] - 3);
  for (let n = 0; n < 20; n++) game.step();
  assert(Math.hypot(w[gun + 2] - from[0], w[gun + 3] - from[1]) > 0.5);
  assert.equal(w[gun + 10], rule(316, 0, 1));
  assert.equal(GUNS, 4);
});
test("La figura rueda, retrocede con el tiro y vuelve a su lugar", () => {
  const b = readFileSync(
    new URL("../public/caudillos/figuras/canon.glb", import.meta.url),
  );
  const { clips } = new Skeleton(
      parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)),
    ),
    gun = new Actor(clips, 0.3),
    run = (now, seconds) => {
      for (let t = 0; t < seconds; t += 0.05) {
        serve(gun, now);
        gun.tick(0.05, 0);
      }
    };
  serve(gun, { pace: 1 });
  assert.equal(gun.playing, "walk");
  run({ pace: 0 }, 1);
  assert.equal(gun.playing, "idle");
  serve(gun, { pace: 0, struck: true });
  run({ pace: 0 }, 0.5);
  assert.equal(gun.playing, "shoot");
  run({ pace: 0 }, 1.6);
  assert.equal(gun.playing, "idle");
});

test("Quien no entra en la batalla espera, y se sabe cuántos antes de salir", () => {
  assert.equal(behind(rule, [60, 20, 10, 0, 0]), 0);
  assert.equal(behind(rule, [60, 20, 10, 0, 0], 4), 4);
  // The crew of a gun takes the place of three.
  assert.equal(behind(rule, [60, 20, 10, 0, 2]), 6);
  const place = [...new Array(10).fill(3), 0, 0, 0];
  for (const crowded of [0, 1]) {
    const setup = [1, 2, 0, 1, 120, 50, 30, 2, 0, 0, 20, 10, 5, 1, ...place];
    while (setup.length < 53) setup.push(0);
    const game = new Game(engine, 0, 0, 1, 0, {
      call: "deploy",
      setup: [...setup, crowded],
    });
    game.battle = {};
    assert.equal(game.waiting(), crowded ? behind(rule, [120, 50, 30]) : 0);
  }
});
