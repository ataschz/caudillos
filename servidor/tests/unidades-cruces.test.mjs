import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { cardOf, NAMED } from "../../juego/src/unidades.js";
import {
  COLUMNS,
  costsIn,
  MEASURED,
  markOf,
  PAIRS,
  WAR,
} from "../../juego/tools/unidades/cruces.mjs";
import {
  CLAIMS,
  cardsMark,
  ENOUGH,
  KEPT,
} from "../../juego/tools/unidades/fichas.mjs";
import { enlist } from "../../juego/tools/unidades/medir.mjs";
import { HOMELANDS } from "../../reglas/tierras.js";

// No faction beats another one much more often than not, in campaigns where each
// recruits in its own land and both spend the same: with no doctrine, with it and
// with the units of their land. Averages of a faction are not enough, since one
// that loses to one and beats another looks like one more. And the card of a unit
// promises nothing that does not happen. To fight all of it takes minutes, so what
// was measured is kept, with the mark of the engine and of whatever measures. The
// tables are in docs/unidades.md.

const NAMES = ["Porteños", "Liga", "Bonaerenses", "Litoral", "Interior"];
const [LEAST, MOST] = [40, 60];
const AGAIN = "node juego/tools/unidades/nivelar.mjs facciones contras guardar";
const sum = (list) => list.reduce((a, b) => a + b, 0);
const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const fresh = (mark, now, file) =>
  assert.equal(
    mark,
    now,
    `${file} es de otro motor o de otro medidor: lo que dice ya no vale. Volvé a medir, tarda unos minutos: ${AGAIN}`
  );

test("In a campaign everybody spends the same", () => {
  for (const [faction, lands] of HOMELANDS.entries()) {
    for (const land of lands) {
      for (const first of [7000, 9700, 13_850]) {
        const pays = costsIn(land, faction);
        const cheapest = Math.min(...pays.line, ...pays.kinds);
        let [change, given, paid] = [undefined, 0, 0];
        for (const money of [first, 3000, 3000, 3000]) {
          const more = enlist(money, WAR, pays, change);
          ({ change } = more);
          given += money;
          paid +=
            sum(more.troops.map((n, k) => n * pays.line[k])) +
            sum(
              Object.entries(more.kinds).map(([v, n]) => n * pays.kinds[v - 1])
            );
          assert.ok(Math.abs(given - paid - change.purse) < 0.001);
          assert.ok(given - paid > -0.001 && given - paid < cheapest);
        }
      }
    }
  }
});

test("No faction beats another too often, each one in its land", () => {
  const { crosses, mark } = read(MEASURED);
  fresh(mark, markOf(), "cruces.json");
  assert.deepEqual(
    Object.keys(crosses),
    COLUMNS.map(([title]) => title)
  );
  const out = Object.entries(crosses).flatMap(([name, { all }]) => {
    assert.equal(all.length, PAIRS.length);
    return PAIRS.flatMap(([a, b], n) =>
      all[n] >= LEAST && all[n] <= MOST
        ? []
        : [`${name}: ${NAMES[a]} ${all[n]}, ${NAMES[b]} ${100 - all[n]}`]
    );
  });
  assert.deepEqual(out, []);
});

test("The card of each unit promises what happens", () => {
  const { claims, mark } = read(KEPT);
  fresh(mark, cardsMark(), "fichas.json");
  assert.equal(claims.length, CLAIMS.length);
  const out = CLAIMS.flatMap(({ says, unit, what, who }, n) => {
    assert.ok(cardOf(NAMED + unit - 1).includes(says), `${unit}: ${says}`);
    const [least, most] = ENOUGH[what];
    const [often] = claims[n];
    return often >= least && often <= most
      ? []
      : [`${unit} ${what} ${who}: ${often}`];
  });
  assert.deepEqual(out, []);
  // Nobody is left without a word of whom it beats and whom it loses to.
  for (let unit = 1; unit <= 11; unit++) {
    assert.ok(CLAIMS.some((c) => c.unit === unit && c.what === "pierde con"));
    assert.ok(
      unit === 2 ||
        CLAIMS.some((c) => c.unit === unit && c.what !== "pierde con")
    );
  }
});
