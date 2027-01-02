// Measures the units against each other, spending the same, with the engine of the
// battles. Usage: node tools/unidades/nivelar.mjs [triangulo|region|milicia|...]
// With `papel` besides, nobody leads them. With no name it runs everything. What it
// printed the last time is in docs/unidades.md, and the numbers it measures are in
// reglas/unidades.blood. `GENERO=sin` is for whoever has no cloth nor wares.
import { writeFileSync } from "node:fs";
import {
  ANYONE,
  MEASURED,
  PAIRS,
  WAR,
  campaigns,
  costsIn,
  crosses,
  markOf,
  relief,
  spent,
} from "./cruces.mjs";
import { CLAIMS, KEPT, bouts, cardsMark, claims } from "./fichas.mjs";
import {
  GROUNDS,
  PLAIN,
  WOODED,
  isPaper,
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
const FACTIONS = [
  "Unitarios porteños",
  "Liga",
  "Bonaerenses",
  "Litoral",
  "Interior",
];
/** The provinces by their number, from 1. */
const LANDS = [
  "",
  "Buenos Aires",
  "Santa Fe",
  "Entre Ríos",
  "Corrientes",
  "Córdoba",
  "Santiago del Estero",
  "Tucumán",
  "Salta",
  "Catamarca",
  "La Rioja",
  "San Juan",
  "Mendoza",
  "San Luis",
  "Banda Oriental",
];
const PORT = 0;
const book = [0, 1, 2, 3, 4].map((faction) => ({
  line: [2, 3, 4].map((k) => spent(k, faction)),
  kinds: NAMES.map((_, n) => spent(20 + n, faction)),
}));
export const costs = book[ANYONE];
/** What a doctrine pays by itself, without what its faction already had. */
const costsOf = (creed) => book[creed === 1 ? PORT : ANYONE];
const SIZES = [2000, 3500, 5500];
// On paper what changes from one time to the next is luck.
const LUCK = [0.1, 0.3, 0.5, 0.7, 0.9].flatMap((a) =>
  [0.1, 0.3, 0.5, 0.7, 0.9].map((b) => [a, b, 0.5]),
);
/** Fights all of them, and how often the attacker wins each one. */
async function fight(list) {
  if (!isPaper()) return playAll(list);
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
  /** What the card of each unit promises, next to the common one of its arm. With
   * `guardar` it is kept for the test that looks at it. */
  async contras() {
    const got = await claims();
    if (process.argv.includes("guardar")) {
      const kept = JSON.stringify({ mark: cardsMark(), claims: got });
      writeFileSync(KEPT, `${kept}\n`);
    }
    print(
      ["unidad", "", "contra", "gana %", "la común de su familia"],
      CLAIMS.map(({ unit, what, who }, n) => [
        NAMES[unit - 1],
        what,
        who,
        ...got[n],
      ]),
    );
  },
  /** Attacking a town with a ditch and being inside, each one apart and against
   * the same riflemen with the same money. */
  async trinchera() {
    const more = { town: 4, moat: 4 },
      who = {
        lanceros: line.lanceros,
        jinetes: line.jinetes,
        montoneros: only(5),
        granaderos: only(10),
        gauchos: only(11),
      };
    const got = await bouts(
      Object.values(who).flatMap((a) =>
        [[false], [true]].map((turns) => ({
          a,
          b: line.fusileros,
          lands: [2],
          where: { grounds: PLAIN, more, turns },
        })),
      ),
    );
    print(
      ["contra fusileros, zanja 4", "ataca la zanja", "la defiende"],
      Object.keys(who).map((name, n) => [name, got[2 * n], got[2 * n + 1]]),
    );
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
    const long = (
      await campaigns(
        pairs.map((pair) => ({
          sides: pair.map((creed) => ({
            army: WAR,
            creed,
            faction: ANYONE,
            pays: costsOf(creed),
          })),
        })),
      )
    ).map(Math.round);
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
  /** What the army of a campaign costs in each province, next to what it does by
   * an open port with cloth, and the line one by one. */
  async precios() {
    const same = (pays) =>
      WAR.mix.reduce(
        (n, part, k) => n + part * (pays.line[k] / costs.line[k]),
        0,
      ) +
      Object.entries(WAR.kinds).reduce(
        (n, [v, part]) => n + part * (pays.kinds[v - 1] / costs.kinds[v - 1]),
        0,
      );
    print(
      ["provincia", "ejército", "lancero", "fusilero", "jinete", "su unidad"],
      HOMELANDS.flatMap((lands, faction) =>
        lands.map((land) => {
          const pays = costsIn(land, faction),
            unit = rule(672, land) - 19;
          return [
            `${FACTIONS[faction]}, ${LANDS[land]}`,
            `${Math.round(100 * same(pays))} %`,
            ...pays.line.map(Math.round),
            unit > 0
              ? `${NAMES[unit - 1]} ${Math.round(pays.kinds[unit - 1])}`
              : "",
          ];
        }),
      ),
    );
  },
  /** The factions, each one in its land. With `guardar` it is kept for the test
   * that looks at it. */
  async facciones() {
    const all = await crosses();
    if (process.argv.includes("guardar")) {
      const text = JSON.stringify({ mark: markOf(), crosses: all });
      writeFileSync(MEASURED, `${text}\n`);
    }
    for (const [title, { all: got, lands }] of Object.entries(all)) {
      print(
        [title, ...FACTIONS, "promedio"],
        FACTIONS.map((n, a) => {
          const row = FACTIONS.map((_, b) => versus(PAIRS, got, a, b));
          return [
            n,
            ...row,
            Math.round(
              row.filter((x) => x !== "-").reduce((x, y) => x + y) / 4,
            ),
          ];
        }),
      );
      print(
        ["cada provincia contra las demás facciones", "gana %"],
        lands.map((list, f) => [
          FACTIONS[f],
          list.map((g, n) => `${LANDS[HOMELANDS[f][n]]} ${g}`).join(", "),
        ]),
      );
    }
  },
};
if (process.argv[1]?.endsWith("nivelar.mjs")) {
  const partial = ["PARTE", "COLUMNA", "GENERO", "MOTOR"].filter(
    (name) => process.env[name],
  );
  if (process.argv.includes("guardar") && (partial.length || isPaper()))
    throw new Error(
      "Solo se guarda la medición entera, con el motor del juego",
    );
  console.log("cuestan", JSON.stringify(costs));
  const asked = process.argv.slice(2).filter((name) => tests[name]);
  for (const name of asked.length ? asked : Object.keys(tests))
    await tests[name]();
}
