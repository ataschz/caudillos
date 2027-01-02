// Measures the units against each other, spending the same, with the engine of the
// battles. Usage: node tools/unidades/nivelar.mjs [triangulo|region|milicia|...]
// With `papel` besides, nobody leads them. With no name it runs everything. What it printed the last time is in
// docs/unidades.md, and the numbers it measures are in reglas/unidades.blood.
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import {
  GROUNDS,
  PLAIN,
  WOODED,
  enlist,
  playAll,
  reckonAll,
  recruits,
  rule,
  setupOf,
} from "./medir.mjs";
import { HOMELANDS } from "../../../reglas/tierras.js";

export const NAMES = [
  ["milicia con lanza", "milicia con fusil", "milicia a caballo"],
  [
    "blandengues",
    "montoneros",
    "lanceros correntinos",
    "infantes montados",
    "cazadores",
    "llaneros",
    "granaderos a caballo",
    "gauchos",
  ],
].flat();
/** What the horse of the herd of the town that he takes with him is worth. */
export const HORSE = 60;
/** What a faction spends in one, with his horse, next to the port: what the
 * server asks for, from the same rule. */
export const spent = (k, faction) =>
  [0, 1, 2, 3, 4].reduce((n, r) => n + rule(673, k, r, faction, -1, -1), 0) +
  HORSE * rule(676, k);
/** A faction that pays what anybody does. */
export const ANYONE = 2;
const PORT = 0,
  INTERIOR = 4;
const book = [0, 1, 2, 3, 4].map((faction) => ({
  line: [2, 3, 4].map((k) => spent(k, faction)),
  kinds: NAMES.map((_, n) => spent(20 + n, faction)),
}));
export const costs = book[ANYONE];
/** What a doctrine pays by itself, without what its faction already had. */
const costsOf = (creed) => book[creed === 1 ? PORT : ANYONE];
/** What a faction pays, with its doctrine or as it was without any: what it had
 * before them, that its lancers are cheaper, is of the Interior alone. */
export const costsFor = (faction, creed) =>
  book[creed || faction === INTERIOR ? faction : ANYONE];
const SIZES = [2000, 3500, 5500];
/** Whether nobody leads them: with the word `papel` everything is measured so. */
let paper = process.argv.includes("papel");
export const onPaper = (yes) => (paper = yes);
// On paper what changes from one time to the next is luck.
const LUCK = [0.1, 0.3, 0.5, 0.7, 0.9].flatMap((a) =>
  [0.1, 0.3, 0.5, 0.7, 0.9].map((b) => [a, b, 0.5]),
);
const fightOnce = async (list) => (paper ? reckonAll(list) : playAll(list));
/** Fights all of them, and how often the attacker wins each one. */
async function fight(list) {
  if (!paper) return playAll(list);
  const out = reckonAll(
    list.flatMap((one) => LUCK.map((luck) => ({ ...one, luck }))),
  );
  return list.map((_, n) => {
    const mine = out.slice(n * LUCK.length, (n + 1) * LUCK.length);
    const often = mine.filter((r) => r.won).length / mine.length;
    return { ...mine[(LUCK.length - 1) / 2], often };
  });
}

/** How often a beats b with the same money, half of the times attacking. */
export async function odds(
  pairs,
  { grounds = GROUNDS, sizes = SIZES, more = {} } = {},
) {
  const list = [],
    whose = [];
  pairs.forEach(([a, b], n) => {
    for (const ground of grounds)
      for (const money of sizes)
        for (const turned of [false, true]) {
          const sides = (turned ? [b, a] : [a, b]).map((x) =>
            recruits(money * (x.share ?? 1), x, costsOf(x.creed)),
          );
          list.push({
            setup: setupOf({ ground, sides, ...more }),
            closed: sides.findIndex((s) => s.closed),
          });
          whose.push([n, turned]);
        }
  });
  const wins = pairs.map(() => 0),
    out = await fight(list);
  out.forEach((r, i) => {
    const [n, turned] = whose[i],
      often = r.often ?? Number(r.won);
    wins[n] += turned ? 1 - often : often;
  });
  return wins.map((w) =>
    Math.round((100 * w) / (grounds.length * sizes.length * 2)),
  );
}
const line = {
  lanceros: { mix: [1, 0, 0] },
  fusileros: { mix: [0, 1, 0] },
  jinetes: { mix: [0, 0, 1] },
};
export const only = (v) => ({ kinds: { [v]: 1 } });
const print = (head, rows) => {
  console.log(`\n${head.join(" | ")}`);
  for (const r of rows) console.log(r.join(" | "));
};

/** How often a beat b: every pair was played only once, from both sides. */
const versus = (pairs, got, a, b) => {
  const at = (x, y) => got[pairs.findIndex((p) => p[0] === x && p[1] === y)];
  return a === b ? "-" : (at(a, b) ?? 100 - at(b, a));
};
/** The army of a campaign: two thirds of the line and one of militia, in money. */
const WAR = { mix: [0.25, 0.25, 0.2], kinds: { 1: 0.1, 2: 0.1, 3: 0.1 } };
/** The same when they are in their land: its units go instead of the common ones
 * of their arm, so what is measured is them and not another mix. */
function relief(own) {
  const mix = [...WAR.mix],
    kinds = { ...WAR.kinds };
  for (const arm of [0, 1, 2]) {
    const mine = own.filter((v) => rule(670, v + 19) === arm + 2);
    for (const v of mine) kinds[v] = WAR.mix[arm] / mine.length;
    if (mine.length) mix[arm] = 0;
  }
  return { kinds, mix };
}
const HOMES = HOMELANDS.map((lands) =>
  relief([
    ...new Set(lands.map((p) => rule(672, p) - 19).filter((v) => v > 0)),
  ]),
);
// Large enough for what the port saves to be somebody more, and of many sizes, or
// whether the last rider fits would decide.
// With only two in each ground a pair can move six points out of luck, and with
// eight it is three. `AMPLIO=1` is faster, to have an idea.
const WIDE = Number(process.env.AMPLIO ?? 4);
const LOTS = GROUNDS.map((_, n) =>
    Array.from({ length: WIDE }, (_, more) => [
      7000 + 900 * n + 230 * more,
      13850 - 900 * n - 230 * more,
    ]).flat(),
  ),
  AGAIN = 3000,
  ROUNDS = 4;
/** Where each pair of a campaign meets, from which side and with how much. */
const everywhere = () =>
  GROUNDS.flatMap((ground, n) =>
    [false, true].flatMap((turned) =>
      LOTS[n].map((lot) => ({ ground, turned, lot })),
    ),
  );
/** Battles won in campaigns of ROUNDS between every pair of doctrines. */
async function campaigns(pairs, creeds, passives, home, places = everywhere) {
  const wars = [];
  for (const [at, pair] of pairs.entries())
    for (const { ground, turned, lot } of places(at)) {
      const sides = pair
        .map((creed) => ({
          creed: creeds ? creed : 0,
          faction: passives ? creed - 1 : 2,
          army: home ? HOMES[creed - 1] : WAR,
          pays: passives
            ? costsFor(creed - 1, creeds)
            : costsOf(creeds ? creed : 0),
        }))
        .map((side) => ({
          ...side,
          ...enlist(lot, side.army, side.pays),
        }));
      wars.push({
        pair: at,
        ground,
        turned,
        sides,
        won: 0,
      });
    }
  for (let round = 0; round < ROUNDS; round++) {
    const flip = (w) => (round % 2 === 1) !== w.turned;
    const out = await fightOnce(
      wars.map((w, n) => ({
        luck: [0.1, 0.37, 0.53].map((k) => ((n + 1) * k + round * 0.31) % 1),
        setup: setupOf({
          ground: w.ground,
          sides: flip(w) ? [w.sides[1], w.sides[0]] : w.sides,
        }),
      })),
    );
    wars.forEach((w, i) => {
      const left = flip(w) ? [out[i].left[1], out[i].left[0]] : out[i].left;
      if (out[i].won !== flip(w)) w.won++;
      w.sides = w.sides.map((s, n) => after(s, left[n]));
    });
  }
  const trace = wars.map(({ sides, won }) => [
    won,
    ...sides.map((s) => [s.troops, Object.values(s.kinds)]),
  ]);
  const got = pairs.map((_, n) => {
    const mine = wars.filter((w) => w.pair === n);
    return Math.round(
      (100 * mine.reduce((t, w) => t + w.won, 0)) / (mine.length * ROUNDS),
    );
  });
  return { got, trace };
}
/** Every pair of factions, and how they fight: with no doctrine, with it and with
 * the units of their land too. `COLUMNA=tierra` leaves only one. */
export const PAIRS = [0, 1, 2, 3, 4].flatMap((a) =>
  [0, 1, 2, 3, 4].filter((b) => b > a).map((b) => [a, b]),
);
export const COLUMNS = [
  ["sin doctrina", 0, false],
  ["con doctrina", 1, false],
  ["con lo de su tierra", 1, true],
];
const COLUMN = process.env.COLUMNA;
/** How many of every hundred battles the first of each pair wins. */
export const between = async (pairs, creeds, home) => {
  const own = pairs.map((p) => p.map((f) => f + 1));
  return (await campaigns(own, creeds, true, home)).got;
};
/** All of them, by the name of their column. */
export async function crosses() {
  const all = {};
  for (const [title, ...how] of COLUMNS)
    if (!COLUMN || title.includes(COLUMN))
      all[title] = await between(PAIRS, ...how);
  return all;
}
/** A few of those battles to the last soldier, in one word. Whatever changes what
 * somebody is worth changes it, and then the crosses have to be measured again:
 * they take too long to do it every time. */
export async function glimpse() {
  const traces = [];
  for (const [, creeds, home] of COLUMNS) {
    const own = PAIRS.map((p) => p.map((f) => f + 1));
    const { trace } = await campaigns(own, creeds, true, home, (at) => [
      {
        ground: GROUNDS[at % GROUNDS.length],
        turned: at % 2 === 1,
        lot: 7000 + 700 * at,
      },
    ]);
    traces.push(trace);
  }
  return createHash("sha256").update(JSON.stringify(traces)).digest("hex");
}
/** What was measured the last time, by `nivelar.mjs facciones guardar`. */
export const MEASURED = new URL("./cruces.json", import.meta.url);
/** What is left of a side for the next battle: who did not fall, who had only
 * scattered, counted as the server does, and who is recruited since then. */
export function after(side, left) {
  const back = (fell, loose) =>
    rule(689, fell, Number(loose > 0), side.creed - 1);
  const fresh = enlist(AGAIN, side.army, side.pays, side.change);
  return {
    ...side,
    change: fresh.change,
    troops: side.troops.map(
      (n, k) => left.troops[k] + back(n - left.troops[k], 0) + fresh.troops[k],
    ),
    kinds: Object.fromEntries(
      Object.entries(side.kinds).map(([v, n]) => [
        v,
        (left.kinds[v] ?? 0) +
          back(n - (left.kinds[v] ?? 0), rule(671, Number(v) + 19)) +
          fresh.kinds[v],
      ]),
    ),
  };
}

const tests = {
  async triangulo() {
    const all = { ...line, mezcla: { mix: [0.4, 0.3, 0.3] } },
      names = Object.keys(all);
    const got = await odds(
      names.flatMap((a) => names.map((b) => [all[a], all[b]])),
    );
    print(
      ["triángulo", ...names],
      names.map((a, i) => [
        a,
        ...names.map((_, j) => got[i * names.length + j]),
      ]),
    );
  },
  /** The same triangle when who should lose has each doctrine and is of each
   * faction. What an arm beats it has to beat always. */
  async giros() {
    const rows = [0, 1, 2, 3, 4, 5];
    const pairs = rows.flatMap((creed) =>
      [2, 1, 0].map((prey, i) => {
        const mix = (k) => [0, 1, 2].map((n) => Number(n === k));
        const own = { creed, faction: creed ? creed - 1 : 2 };
        return [{ mix: mix([0, 2, 1][i]) }, { mix: mix(prey), ...own }];
      }),
    );
    const got = await odds(pairs);
    print(
      [
        "pierde quien tiene",
        "lancero a jinete",
        "jinete a fusilero",
        "fusilero a lancero",
      ],
      rows.map((c) => [c || "ninguna", ...got.slice(c * 3, c * 3 + 3)]),
    );
  },
  /** Each kind against the three of the line, in the open and among trees. */
  async region() {
    const foes = Object.values(line),
      kinds = NAMES.map((_, n) => n + 1);
    const pairs = kinds.flatMap((v) => foes.map((f) => [only(v), f]));
    const [open, woods] = await Promise.all([
      odds(pairs, { grounds: PLAIN }),
      odds(pairs, { grounds: WOODED }),
    ]);
    print(
      ["llano / monte", "cuesta", ...Object.keys(line)],
      kinds.map((v, i) => [
        NAMES[i],
        costs.kinds[i],
        ...foes.map((_, j) => `${open[i * 3 + j]}/${woods[i * 3 + j]}`),
      ]),
    );
  },
  /** Whom each unit beats and who beats it, next to the common one of its arm. */
  async contras() {
    const arm = ["lanceros", "fusileros", "jinetes"],
      three = { mix: [0.4, 0.4, 0.2] };
    const raid = { mix: [0, 0, 1], creed: 9 },
      militia = { kinds: { 1: 0.5, 2: 0.5 } };
    const woods = { grounds: WOODED },
      field = { grounds: PLAIN };
    const square = { ...line.fusileros, closed: true };
    const moat = {
      more: { town: 4, moat: 4 },
      sizes: [3500, 5500],
      grounds: PLAIN,
    };
    const cases = [
      [4, "le gana", "milicia a caballo", only(3), field],
      [4, "le gana", "montoneros", only(5), field],
      [4, "le gana", "malón", raid, field],
      [4, "pierde con", "lanceros", line.lanceros, field],
      [4, "pierde con", "fusileros en fila cerrada", square, field],
      [5, "le gana", "fusileros sueltos", line.fusileros, field],
      [
        5,
        "pierde con",
        "fusileros detrás de una zanja",
        { ...line.fusileros, share: 0.8 },
        moat,
      ],
      [5, "pierde con", "fusileros en fila cerrada", square, field],
      [5, "pierde con", "lanceros", line.lanceros, field],
      [6, "le gana", "jinetes en el monte", line.jinetes, woods],
      [6, "pierde con", "fusileros", line.fusileros, field],
      [7, "le gana", "milicia a caballo", only(3), field],
      [7, "le gana", "montoneros", only(5), field],
      [7, "pierde con", "fusileros en fila cerrada", square, field],
      [7, "pierde con", "jinetes de línea", line.jinetes, field],
      [8, "le gana", "jinetes", line.jinetes, field],
      [8, "pierde con", "montoneros", only(5), field],
      [8, "pierde con", "granaderos a caballo", only(10), field],
      [9, "le gana", "milicia a pie", militia, field],
      [9, "le gana", "jinetes", line.jinetes, field],
      [9, "pierde con", "fusileros", line.fusileros, field],
      [10, "le gana", "fusileros sueltos", line.fusileros, field],
      [10, "pierde con", "fusileros en fila cerrada", square, field],
      [10, "pierde con", "las tres armas", three, field],
      [10, "pierde con", "lanceros", line.lanceros, field],
      [11, "le gana", "jinetes en el monte", line.jinetes, woods],
      [11, "le gana", "fusileros en el monte", line.fusileros, woods],
      [11, "pierde con", "lanceros", line.lanceros, field],
      [11, "pierde con", "jinetes a campo abierto", line.jinetes, field],
      [11, "pierde con", "las tres armas", three, field],
    ];
    const rows = await Promise.all(
      cases.map(async ([v, what, who, foe, how]) => {
        const k = [0, 1, 2, 2, 2, 0, 1, 1, 0, 2, 2][v - 1];
        const [mine, common] = await odds(
          [
            [only(v), foe],
            [line[arm[k]], foe],
          ],
          how,
        );
        return [NAMES[v - 1], what, who, mine, common];
      }),
    );
    print(["unidad", "", "contra", "gana %", "la común de su familia"], rows);
  },
  /** The militia away and at home, where whoever attacks has to come in. */
  async milicia() {
    const all = {
      lanza: [only(1), line.lanceros],
      fusil: [only(2), line.fusileros],
      "a caballo": [only(3), line.jinetes],
      mezcla: [{ kinds: { 1: 0.4, 2: 0.3, 3: 0.3 } }, { mix: [0.4, 0.3, 0.3] }],
    };
    const list = [],
      n = [];
    for (const [name, [raw, regular]] of Object.entries(all))
      for (const ground of GROUNDS)
        for (const money of SIZES) {
          const a = recruits(money, regular, costs),
            b = recruits(money, raw, costs);
          list.push(
            { setup: setupOf({ ground, sides: [b, a] }) },
            { setup: setupOf({ ground, sides: [a, b] }) },
            { setup: setupOf({ ground, sides: [a, b], town: 1 }) },
            { setup: setupOf({ ground, sides: [a, a], town: 1 }) },
          );
          n.push(name);
        }
    const out = await playAll(list),
      sum = {};
    n.forEach((name, i) => {
      const s = (sum[name] ??= [0, 0, 0, 0, 0]);
      s[0] += out[4 * i].won;
      s[1] += !out[4 * i + 1].won;
      s[2] += !out[4 * i + 2].won;
      s[3] += !out[4 * i + 3].won;
      s[4]++;
    });
    print(
      [
        "milicia",
        "ataca a la línea",
        "la espera en el campo",
        "defiende su pueblo",
        "lo mismo con línea",
      ],
      Object.entries(sum).map(([k, s]) => [
        k,
        ...s.slice(0, 4).map((x) => Math.round((100 * x) / s[4])),
      ]),
    );
  },
  /** What whoever attacks a town wins with the same money, as its ditch grows. */
  async zanja() {
    const three = { mix: [0.35, 0.35, 0.3] },
      all = {
        ...line,
        "las tres armas": three,
        montoneros: only(5),
        gauchos: only(11),
      },
      names = Object.keys(all),
      moats = [0, 3, 7];
    const list = [],
      whose = [];
    for (const [n, name] of names.entries())
      for (const [m, moat] of moats.entries())
        for (const ground of GROUNDS)
          for (const money of [3500, 5500]) {
            const sides = [
              recruits(money * 1.2, all[name], costs),
              recruits(money, three, costs),
            ];
            list.push({ setup: setupOf({ ground, sides, town: 4, moat }) });
            whose.push([n, m]);
          }
    const out = await playAll(list);
    print(
      ["ataca con un 20 % más", "sin zanja", "zanja 3", "palo a pique 7"],
      names.map((name, n) => [
        name,
        ...moats.map((_, m) => {
          const mine = out.filter(
            (_, i) => whose[i][0] === n && whose[i][1] === m,
          );
          return Math.round(
            (100 * mine.filter((r) => r.won).length) / mine.length,
          );
        }),
      ]),
    );
  },
  /** Every mix against every other one. None may beat all of them. */
  async mezclas() {
    const all = {
      L: { mix: [1, 0, 0] },
      F: { mix: [0, 1, 0] },
      J: { mix: [0, 0, 1] },
      LF: { mix: [0.5, 0.5, 0] },
      FJ: { mix: [0, 0.6, 0.4] },
      LJ: { mix: [0.5, 0, 0.5] },
      LFJ: { mix: [0.35, 0.35, 0.3] },
      mil: { kinds: { 1: 0.4, 2: 0.3, 3: 0.3 } },
      "F+mil": { mix: [0, 0.6, 0], kinds: { 1: 0.4 } },
      corr: only(6),
      inf: only(7),
      caz: only(8),
      gran: only(10),
      mont: only(5),
      "corr+caz": { kinds: { 6: 0.4, 8: 0.6 } },
      "caz+gran": { kinds: { 8: 0.6, 10: 0.4 } },
      "caz+blan": { kinds: { 8: 0.6, 4: 0.4 } },
      "inf+mont": { kinds: { 7: 0.6, 5: 0.4 } },
      "llan+gau+F": { mix: [0, 0.4, 0], kinds: { 9: 0.3, 11: 0.3 } },
    };
    const names = Object.keys(all),
      pairs = [],
      at = [];
    names.forEach((a, i) =>
      names.forEach((b, j) => {
        if (i < j) {
          pairs.push([all[a], all[b]]);
          at.push([i, j]);
        }
      }),
    );
    const got = await odds(pairs, {
      grounds: [PLAIN[0], PLAIN[1], WOODED[2], PLAIN[3]],
      sizes: [3000, 5000],
    });
    const table = names.map(() => names.map(() => 50));
    got.forEach((g, n) => {
      const [i, j] = at[n];
      table[i][j] = g;
      table[j][i] = 100 - g;
    });
    print(
      ["mezcla", ...names, "promedio", "pierde con"],
      names.map((a, i) => [
        a,
        ...table[i],
        Math.round(table[i].reduce((x, y) => x + y) / names.length),
        names.filter((_, j) => table[i][j] < 50).join(" ") || "NADIE",
      ]),
    );
  },
  /** Each unit in the army of a campaign, instead of the common ones of its arm,
   * against the same army with nobody of any land. */
  async relevos() {
    const own = [4, 5, 6, 7, 8, 9, 10, 11];
    const got = await odds(own.map((v) => [relief([v]), WAR]));
    print(
      ["en un ejército, en vez de la común", "gana %"],
      own.map((v, n) => [NAMES[v - 1], got[n]]),
    );
  },
  /** The doctrines. A campaign is four battles between the same two, with what was
   * left of the one before, whoever gathered again and the same money to recruit:
   * that is where a montonera or a port are worth something. Every faction fights
   * with the same passives, those of none of them. */
  async doctrinas() {
    const names = [
      "ninguna",
      "el puerto",
      "las tres armas",
      "veteranos",
      "montonera",
      "remonta",
    ];
    const pairs = [];
    for (let a = 0; a < 6; a++)
      for (let b = a + 1; b < 6; b++) pairs.push([a, b]);
    const one = await odds(
      pairs.map(([a, b]) => [
        { ...WAR, creed: a },
        { ...WAR, creed: b },
      ]),
      { sizes: [5000, 9000] },
    );
    const { got: long } = await campaigns(pairs, 1);
    const table = (got) =>
      names.map((n, a) => {
        const row = names.map((_, b) => versus(pairs, got, a, b));
        const nums = row.slice(1).filter((x) => x !== "-");
        return [
          n,
          ...row,
          Math.round(nums.reduce((x, y) => x + y) / nums.length),
        ];
      });
    print(["una batalla", ...names, "promedio sin «ninguna»"], table(one));
    print(
      ["campaña de cuatro", ...names, "promedio sin «ninguna»"],
      table(long),
    );
  },
  /** The same with what each faction already had, as it is today and with this. */
  async facciones() {
    const names = [
        "Unitarios porteños",
        "Liga",
        "Bonaerenses",
        "Litoral",
        "Interior",
      ],
      pairs = PAIRS;
    const all = await crosses();
    if (process.argv.includes("guardar")) {
      const text = JSON.stringify({ glimpse: await glimpse(), crosses: all });
      writeFileSync(MEASURED, `${text}\n`);
    }
    for (const [title, got] of Object.entries(all)) {
      print(
        [title, ...names, "promedio"],
        names.map((n, a) => {
          const row = names.map((_, b) => versus(pairs, got, a, b));
          return [
            n,
            ...row,
            Math.round(
              row.filter((x) => x !== "-").reduce((x, y) => x + y) / 4,
            ),
          ];
        }),
      );
    }
  },
};
if (process.argv[1]?.endsWith("nivelar.mjs")) {
  console.log("cuestan", JSON.stringify(costs));
  const asked = process.argv.slice(2).filter((name) => tests[name]);
  for (const name of asked.length ? asked : Object.keys(tests))
    await tests[name]();
}
