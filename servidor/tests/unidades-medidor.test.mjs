import "./workers.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import {
  after,
  charge,
  costsIn,
  HORSE,
  PROVINCES,
} from "../../juego/tools/unidades/cruces.mjs";
import { NAMES } from "../../juego/tools/unidades/nivelar.mjs";
import { CLOTH, IMPORTS, noWares } from "../../reglas/generos.js";
import { haul } from "./provincias.mjs";
import { groups, host, MILITIA, sum } from "./unidades.mjs";

// What measures the balance of the units has to charge and count as the server
// does. Once it had its own prices, and a faction that won almost always looked
// like one more. Another time it charged everybody as if they lived by the port.

const { herded, joining, recruitPrice, scattered } = await import(
  "../src/unidades.ts"
);
const { rule } = await import("../src/motor.ts");
const { Regions } = await import("../src/regiones.ts");
const KINDS = [2, 3, 4, ...NAMES.map((_, n) => MILITIA + n)];
const LATER = 1e12;
const MANY = 20;
/** The same accounts as the world, for towns whose road to the port is known. */
function regions(cells) {
  const all = new Regions({
    chapters: () => 1,
    fame: () => 0,
    haste: 1,
    haulage: () => cells,
    reformed: () => 0,
    rows: () => [],
    write: () => undefined,
  });
  // Some great cities help whoever lives a few leagues away, for some time and as
  // much as they like them. That is not what the land costs.
  all.help = () => undefined;
  return all;
}
/** What the server takes for some of them in a cell, with its wares for what they
 * are worth, and the horses that they ride. */
function charged(kind, faction, [x, y, cells], kept) {
  const stock = noWares();
  for (const ware of kept) {
    stock[ware] = 1e6;
  }
  const town = { owner: "persona", wares: { stock }, x, y };
  const { price, wares } = regions(cells).recruits(
    town,
    kind,
    [0, 1, 2, 3, 4].map((r) => recruitPrice(kind, r, faction, town, true)),
    { count: MANY },
    LATER
  );
  return (
    (sum(price) + sum(wares.map((n, ware) => n * rule(633, ware)))) / MANY +
    HORSE * herded(joining(kind))
  );
}

test("The cells of each province are where carts say that they are", () => {
  for (const [land, cells] of Object.entries(PROVINCES)) {
    for (const [x, y, cost] of cells) {
      assert.equal(rule(13, x, y) % 32, Number(land));
      assert.ok(
        Math.abs(haul([x, y]) - cost) < 0.06,
        `${x},${y}: node servidor/tests/provincias.mjs guardar`
      );
    }
  }
});

test("An army that is measured costs what the server charges there", () => {
  for (const [land, cells] of Object.entries(PROVINCES)) {
    const where = Number(land);
    const isMade = rule(630, where) - 1 === CLOTH;
    for (const faction of [0, 2, 4]) {
      for (const cell of [cells[0], cells[11], cells[23]]) {
        for (const kind of KINDS) {
          const said = `${kind} ${faction} ${cell}`;
          assert.equal(
            charge(kind, faction, where, cell, false),
            charged(kind, faction, cell, [CLOTH, IMPORTS]),
            said
          );
          assert.equal(
            charge(kind, faction, where, cell, true),
            charged(kind, faction, cell, isMade ? [CLOTH] : []),
            said
          );
        }
      }
    }
  }
  // And it is not all the same: the port pays less for its arms, whoever is far
  // from it more, and horses are dear in the mountains.
  const [port, plains, north, andes] = [
    costsIn(1, 0),
    costsIn(1, 2),
    costsIn(8, 1),
    costsIn(12, 4),
  ];
  assert.ok(port.line[1] < plains.line[1] && plains.line[1] < north.line[1]);
  assert.ok(andes.line[2] > plains.line[2]);
});

test("Whoever gathers again in a campaign is who would in the game", () => {
  const nobody = { line: [1e9, 1e9, 1e9], kinds: NAMES.map(() => 1e9) };
  const army = { mix: [0, 0, 0], kinds: {} };
  for (const faction of [0, 1, 2, 3, 4]) {
    for (const many of [1, 3, 8, 10, 25, 26]) {
      const kinds = Object.fromEntries(NAMES.map((_, n) => [n + 1, many]));
      const next = after(
        {
          army: {
            ...army,
            kinds: Object.fromEntries(NAMES.map((_, n) => [n + 1, 0])),
          },
          creed: faction + 1,
          kinds,
          pays: nobody,
          troops: [many, many, many],
        },
        { kinds: {}, troops: [0, 0, 0] }
      );
      const fell = host(
        [many, many, many],
        Object.fromEntries(NAMES.map((_, n) => [MILITIA + n, many]))
      );
      const back = scattered(fell, faction) ?? host([0, 0, 0]);
      assert.deepEqual(
        [...next.troops, ...Object.values(next.kinds)],
        groups(back),
        `${faction} ${many}`
      );
    }
  }
});
