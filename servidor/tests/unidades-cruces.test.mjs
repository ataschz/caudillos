import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { enlist } from "../../juego/tools/unidades/medir.mjs";
import {
  costsFor,
  crosses,
  glimpse,
  MEASURED,
  PAIRS,
} from "../../juego/tools/unidades/nivelar.mjs";

// No faction beats another one much more often than not, in campaigns where both
// spend the same: with no doctrine, with it and with the units of their land.
// Averages are not enough, since a faction that loses to one and beats another
// looks like one more. The tables are in docs/unidades.md. If this fails, a number
// of the rules has to change, and then: nivelar.mjs facciones guardar.

const NAMES = ["Porteños", "Liga", "Bonaerenses", "Litoral", "Interior"];
const [LEAST, MOST] = [40, 60];
const sum = (list) => list.reduce((a, b) => a + b, 0);

test("In a campaign everybody spends the same", () => {
  const army = { kinds: { 1: 0.1, 2: 0.1, 3: 0.1 }, mix: [0.25, 0.25, 0.2] };
  for (const faction of [0, 1, 2, 3, 4]) {
    for (const first of [7000, 9700, 13_850]) {
      const { kinds: each, line } = costsFor(faction, true);
      const cheapest = Math.min(...line, ...each);
      let [change, given, paid] = [undefined, 0, 0];
      for (const money of [first, 3000, 3000, 3000]) {
        const more = enlist(money, army, costsFor(faction, true), change);
        ({ change } = more);
        given += money;
        paid +=
          sum(more.troops.map((n, k) => n * line[k])) +
          sum(Object.entries(more.kinds).map(([v, n]) => n * each[v - 1]));
        assert.equal(given - paid, change.purse);
        assert.ok(paid <= given && given - paid < cheapest, `${faction}`);
      }
    }
  }
});

test("No faction beats another too often", {
  skip: "se está midiendo",
}, async () => {
  const known = JSON.parse(readFileSync(MEASURED, "utf8"));
  // Nobody fights otherwise than when it was measured, or it is done again.
  const isSame = known.glimpse === (await glimpse());
  const all = isSame ? known.crosses : await crosses();
  const out = Object.entries(all).flatMap(([name, got]) =>
    PAIRS.flatMap(([a, b], n) =>
      got[n] < LEAST || got[n] > MOST
        ? [`${name}: ${NAMES[a]} ${got[n]}, ${NAMES[b]} ${100 - got[n]}`]
        : []
    )
  );
  assert.deepEqual(
    Object.values(all).map((got) => got.length),
    [10, 10, 10]
  );
  assert.deepEqual(out, []);
});
