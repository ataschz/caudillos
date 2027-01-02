// Measures on the field what a battle that nobody leads has to say on paper.
// Usage: node tools/unidades/papel.mjs [medir]
// With `medir` it looks for how many men of each kind are even with those of
// another and prints the table of reglas/papel.blood. Otherwise it fights the same
// battles in both ways and tells which ones do not agree. See «El papel y el campo» in docs/unidades.md.
import {
  ARM,
  GROUNDS,
  onPaper,
  PLAIN,
  playAll,
  recruits,
  setupOf,
  WOODED,
} from "./medir.mjs";
import { costs, NAMES, odds, only } from "./nivelar.mjs";

const LINE = ["lanceros", "fusileros", "jinetes"];
const arm = (n) => ({ mix: [0, 1, 2].map((k) => Number(k === n)) });
/** Everybody: the three of the line and then the eleven kinds. */
export const ALL = [
  ...LINE.map((name, n) => ({ name, army: arm(n), cost: costs.line[n] })),
  ...NAMES.map((name, n) => ({
    name,
    army: only(n + 1),
    cost: costs.kinds[n],
  })),
];
const BUDGETS = [3000, 5500],
  STEPS = 7,
  WIDEST = 2.6;

/** How many of a are even with one of b, for every pair. */
export async function even(pairs, grounds) {
  const low = pairs.map(() => -WIDEST),
    high = pairs.map(() => WIDEST);
  for (let step = 0; step < STEPS; step++) {
    const list = [],
      whose = [];
    pairs.forEach(([a, b], n) => {
      const more = 2 ** ((low[n] + high[n]) / 2);
      for (const ground of grounds)
        for (const money of BUDGETS)
          for (const turned of [false, true]) {
            const mine = recruits(money * Math.sqrt(more), a.army, costs),
              foe = recruits(money / Math.sqrt(more), b.army, costs);
            const sides = turned ? [foe, mine] : [mine, foe];
            list.push({ setup: setupOf({ ground, sides }) });
            whose.push([n, turned]);
          }
    });
    const won = pairs.map(() => 0);
    (await playAll(list)).forEach((r, i) => {
      const [n, turned] = whose[i];
      if (r.won !== turned) won[n]++;
    });
    const half = (grounds.length * BUDGETS.length * 2) / 2;
    won.forEach((w, n) => {
      const middle = (low[n] + high[n]) / 2;
      if (w > half) high[n] = middle;
      else if (w < half) low[n] = middle;
      else
        [low[n], high[n]] = [low[n] / 2 + middle / 2, high[n] / 2 + middle / 2];
    });
  }
  return pairs.map(
    ([a, b], n) => (2 ** ((low[n] + high[n]) / 2) * b.cost) / a.cost,
  );
}
// What the three of the line are worth against each other, in lancers, as always.
const LINES = [
  [1, 1, 1.2],
  [1.254, 0.57, 0.57],
  [1.24, 1.736, 1.24],
];
const arms = [0, 1, 2, ...ARM];
/** The table of the rules, out of how many of a are even with one of b: what each
 * one is worth against each other, in lancers. A battle only tells how two of them
 * compare; how much both count next to the rest comes from the line. */
function table(rate) {
  const line = (a, foe) =>
    a < 3 ? LINES[a][foe] : LINES[foe][arms[a]] / rate(a, foe);
  return ALL.map((_, a) =>
    ALL.map((_, b) =>
      b < 3
        ? line(a, b)
        : Math.sqrt((line(a, arms[b]) * line(b, arms[a])) / rate(a, b)),
    ),
  );
}
/** Several armies at once, on the field and on paper. */
async function both(armies, more) {
  const names = Object.keys(armies),
    pairs = [];
  names.forEach((a, i) =>
    names.slice(i + 1).forEach((b) => pairs.push([armies[a], armies[b], a, b])),
  );
  onPaper(false);
  const field = await odds(pairs, more);
  onPaper(true);
  const paper = await odds(pairs, more);
  return pairs.map(([, , a, b], n) => [a, b, field[n], paper[n]]);
}
const MIXES = {
  "las tres armas": { mix: [0.35, 0.35, 0.3] },
  "lanza y fusil": { mix: [0.5, 0.5, 0] },
  "fusil y caballo": { mix: [0, 0.6, 0.4] },
  "milicia mezclada": { kinds: { 1: 0.4, 2: 0.3, 3: 0.3 } },
  "correntinos y cazadores": { kinds: { 6: 0.4, 8: 0.6 } },
  "infantes y montoneros": { kinds: { 7: 0.6, 5: 0.4 } },
  "cazadores y granaderos": { kinds: { 8: 0.6, 10: 0.4 } },
};
if (process.argv[1]?.endsWith("papel.mjs")) {
  if (process.argv[2] === "medir") {
    const pairs = ALL.flatMap((_, a) =>
      ALL.map((_, b) => [a, b]).filter(([, b]) => a > b && a > 2),
    );
    const got = await even(
      pairs.map((pair) => pair.map((n) => ALL[n])),
      GROUNDS,
    );
    const rate = (a, b) => {
      if (a === b) return 1;
      const at = (x, y) => pairs.findIndex(([m, n]) => m === x && n === y);
      return a > b ? got[at(a, b)] : 1 / got[at(b, a)];
    };
    const rows = table(rate);
    rows.forEach((row, v) =>
      console.log(
        `${row.map((n) => n.toFixed(2)).join(",")}, // ${ALL[v].name}`,
      ),
    );
    // And in a crowd, as much more than the line of its arm as against the three.
    const bulk = rows.map((row, v) => {
      const plain = rows[arms[v]];
      const more = [0, 1, 2].reduce((n, k) => (n * row[k]) / plain[k], 1);
      return [1, 0.57, 1.24][arms[v]] * Math.cbrt(more);
    });
    console.log(`BULK ${bulk.map((n) => n.toFixed(2)).join(",")}`);
  } else {
    const armies = {
      ...Object.fromEntries(ALL.map(({ name, army }) => [name, army])),
      ...MIXES,
    };
    const got = await both(armies, {
      grounds: [PLAIN[0], WOODED[1], PLAIN[2], WOODED[3]],
      sizes: [3000, 5500],
    });
    const turned = got.filter(
      ([, , field, paper]) => field - 50 && field > 50 !== paper > 50,
    );
    const far = got.filter(
      ([, , field, paper]) => Math.abs(field - paper) >= 40,
    );
    const mean =
      got.reduce((n, [, , a, b]) => n + Math.abs(a - b), 0) / got.length;
    console.log(
      `${got.length} cruces, ${mean.toFixed(1)} puntos de diferencia en promedio, ${turned.length} con otro ganador`,
    );
    for (const row of new Set([...far, ...turned]))
      console.log(row.join(" | "));
  }
}
