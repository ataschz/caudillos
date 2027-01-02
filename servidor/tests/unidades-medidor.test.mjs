import "./workers.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import {
  ANYONE,
  after,
  costs,
  costsFor,
  HORSE,
  NAMES,
  spent,
} from "../../juego/tools/unidades/nivelar.mjs";
import { groups, host, MILITIA, sum } from "./unidades.mjs";

// What measures the balance of the units has to charge and count as the server
// does. Once it had its own prices, and a faction that won almost always looked
// like one more.

const { herded, joining, recruitPrice, scattered } = await import(
  "../src/unidades.ts"
);
const KINDS = [2, 3, 4, ...NAMES.map((_, n) => MILITIA + n)];
const NOWHERE = { x: -1, y: -1 };
/** What the server charges for one of them, and the horse that he takes. */
const charged = (kind, faction) =>
  sum(
    [0, 1, 2, 3, 4].map((r) => recruitPrice(kind, r, faction, NOWHERE, true))
  ) +
  HORSE * herded(joining(kind));

test("An army that is measured costs what the server charges", () => {
  for (const faction of [0, 1, 2, 3, 4]) {
    const { kinds, line } = costsFor(faction, true);
    for (const [n, kind] of KINDS.entries()) {
      assert.equal(spent(kind, faction), charged(kind, faction));
      assert.equal([...line, ...kinds][n], charged(kind, faction), `${kind}`);
    }
  }
  assert.deepEqual(costs, costsFor(ANYONE, true));
  // And it is not all the same: the port and the Interior pay less for some.
  assert.ok(costsFor(0, true).line[1] < costs.line[1]);
  assert.ok(costsFor(4, true).line[0] < costs.line[0]);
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
