// The tables of docs/obras-mayores.md, out of the rules. After changing a number
// of reglas/mayores.blood, this writes them again:
//
//   bun run reglas && node juego/tools/mayores.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { WARES } from "../../reglas/generos.js";
import { LANDS, PLACES, workAt } from "../../reglas/lugares.js";
import { billOf, SHOP } from "../../reglas/mayores.js";
import { STALLS, TRADES } from "../../reglas/negocios.js";
import { rulebook } from "../src/game.js";
import { CRAFT_PLACE } from "../src/generos.js";
import { bonusAt, tells } from "../src/mayores.js";
import { ledger } from "../src/poblacion.js";

const DOC = new URL("../../docs/obras-mayores.md", import.meta.url);
export const WORKS = {
  0: "Comandancia",
  1: "Chacra",
  2: "Aserradero",
  3: "Mina",
  4: "Cantera",
  5: "Galpón",
  6: "Casas",
  7: "Cuartel",
  8: "Mangrullo",
  9: "Mercado",
  10: "Vaquería",
  11: "Posta",
  12: "Herrería",
  13: "Hospital",
  14: "Parque de artillería",
  20: "Establo",
  21: "Zanja",
  22: "Oficio de la tierra",
  30: "Negocios (cada uno)",
  31: "Capilla",
};
const GOODS = ["alimento", "madera", "oro", "piedra", "cueros"];
const fmt = new Intl.NumberFormat("es-AR", {
  maximumFractionDigits: 0,
  useGrouping: "always",
}).format;
const upper = (text) => text[0].toUpperCase() + text.slice(1);

export function tables(rule) {
  return Object.entries(WORKS)
    .map(([work, name]) => {
      const rows = [1, 2, 3, 4, 5].map((n) => {
        const { goods, seconds, wares } = billOf(rule, Number(work), 10 + n);
        const asks = goods.flatMap((v, r) =>
          v ? [`${fmt(v)} ${GOODS[r]}`] : [],
        );
        const rare = wares.map(
          ([which, v]) => `${fmt(v)} ${WARES[which].name}`,
        );
        return `| ${10 + n} | ${asks.join(", ")} | ${rare.join(", ")} | ${String(seconds / 86_400).replace(".", ",")} | ${tells(rule, Number(work), n)}${Number(work) === SHOP ? `. Una platería, ${Math.round(100 * rule(724, SHOP, n, 1))} %` : ""} |`;
      });
      return `### ${upper(name)}\n\n| Nivel | Recursos | Géneros | Días | Qué da en total |\n| --- | --- | --- | --- | --- |\n${rows.join("\n")}\n`;
    })
    .join("\n");
}
// What level 11 pays back. Everything is counted in gold, one for each unit of
// the five goods, and what a ware is worth for the others.
const PEOPLE = 900;
/** Neighbours of each age, in a town where nobody is missing. */
const AGES = [43, 43, 21, 21, 21, 21, 354, 354, 11, 11];
const DAY = 24;
/** The first town of anybody, with everything in its level 10. Of the outskirts
 * it opened those of one kind before the others, and its shops are `shops`. */
function grown(rule, kind, shops, grand = {}) {
  const land = Array.from({ length: 14 }, (_, n) => rule(45, n));
  const lots = PLACES.flatMap((p, n) => (p && "lot" in p ? [[n, p.lot]] : []));
  const open = lots
    .slice(6)
    .sort(([, a], [, b]) => (land[b] === kind) - (land[a] === kind))
    .slice(0, rule(300, 10));
  const up = new Set([...lots.slice(0, 6), ...open].map(([n]) => n));
  const levels = PLACES.map((p, n) => {
    if (!p) return 0;
    if ("lot" in p) return up.has(n) ? 10 : 0;
    return "shop" in p && !shops[STALLS.indexOf(n)] ? 0 : 10;
  });
  const t = {
    calm: 0,
    crafts: [0, 0, 0, 0, 0],
    folk: [...AGES, ...new Array(10).fill(0)],
    grand,
    hands: [0, 0, 0, 0, 0],
    jobs: [],
    land,
    levels,
    mouths: 0,
    people: PEOPLE,
    rations: 0,
    res: new Array(5).fill(10_000),
    room: 1200,
    shops,
    sky: 1,
    // Halfway between the middle of nowhere and a road by a city.
    traffic: 0.5,
    troops: [0, 0, 0, 0],
    wages: 0,
    wares: { stock: new Array(WARES.length).fill(0) },
    // San Luis, where there is no craft: that one is counted apart.
    x: 60,
    y: 100,
  };
  t.gives = LANDS.map((work, r) =>
    levels.reduce(
      (all, level, n) =>
        level && workAt(n, land) === work
          ? all + rule(3, r, level, 0, 0, 0) * bonusAt(rule, t, n)
          : all,
      0,
    ),
  );
  t.meat = t.gives[4] * rule(48);
  return t;
}
const total = (all) => all.reduce((a, b) => a + b, 0);
/** Each work that leaves something every hour: what its level 11 costs and gives
 * in a day, and the days in which it pays for itself. */
export function paybacks(module) {
  const rule = rulebook(module),
    sums = ledger(module);
  const worth = (work) => {
    const { goods, wares } = billOf(rule, work, 11);
    return total(goods) + total(wares.map(([w, v]) => v * rule(633, w)));
  };
  const daily = (t) => DAY * total(sums(t).net);
  const row = (name, work, gives, more = 0) => {
    const costs = worth(work) + more;
    return { costs, days: costs / gives, gives, name, work };
  };
  const SHOPS = [1, 2, 3, 7, 0, 0, 0];
  const lots = LANDS.map((work, kind) => {
    const plain = grown(rule, kind, SHOPS),
      places = plain.levels.flatMap((level, n) =>
        level && workAt(n, plain.land) === work ? [n] : [],
      ),
      great = grown(rule, kind, SHOPS, { [places[0]]: 1 });
    return {
      ...row(
        `${WORKS[work]}, con ${places.length} lotes`,
        work,
        daily(great) - daily(plain),
      ),
      lots: places.length,
    };
  });
  const craft = row(
    WORKS[22],
    22,
    DAY * rule(631, 10, 0) * rule(633, 0) * rule(724, 22, 1, 0),
  );
  const shops = [1, 2, 3, 6, 7].map((trade) => {
    const has = [trade, 0, 0, 0, 0, 0, 0];
    return row(
      TRADES[trade],
      30,
      daily(grown(rule, 0, has, { [STALLS[0]]: 1 })) -
        daily(grown(rule, 0, has)),
    );
  });
  // A fifth shop, which also has to be raised to its level 10.
  const fifth = [6, 1, 3, 2].map((trade) => {
    const premises = total(
      Array.from({ length: 10 }, (_, n) =>
        total([0, 1, 2, 3, 4].map((r) => rule(301, 0, n + 1, r))),
      ),
    );
    const has = [4, 5, 7, 0, trade, 0, 0];
    return row(
      `Mercado, con ${TRADES[trade].toLowerCase()} nueva hasta el 10`,
      9,
      daily(grown(rule, 0, has)) - daily(grown(rule, 0, has.with(4, 0))),
      premises,
    );
  });
  return [...lots, craft, ...shops, ...fifth];
}
const PAID = ["<!-- se paga -->", "<!-- fin de se paga -->"];
const fine = new Intl.NumberFormat("es-AR", {
  maximumFractionDigits: 1,
}).format;
export const payTable = (module) =>
  `| Nivel 11 de | Cuesta, en oro | Deja por día, en oro | Se paga en |\n| --- | --- | --- | --- |\n${paybacks(
    module,
  )
    .map(
      ({ costs, days, gives, name }) =>
        `| ${name} | ${fmt(costs)} | ${fmt(gives)} | ${fine(days)} días |`,
    )
    .join("\n")}`;
const TABLES = ["<!-- tablas -->", "<!-- fin -->"];
const between = (text, [open, shut]) =>
  text.slice(text.indexOf(open) + open.length, text.indexOf(shut)).trim();
const swap = (text, [open, shut], inside) =>
  `${text.slice(0, text.indexOf(open) + open.length)}\n\n${inside.trim()}\n\n${text.slice(text.indexOf(shut))}`;
/** What goes between its marks in the document. */
export const written = (text = readFileSync(DOC, "utf8")) =>
  between(text, TABLES);
export const writtenPay = (text = readFileSync(DOC, "utf8")) =>
  between(text, PAID);

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const module = new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  );
  const text = readFileSync(DOC, "utf8");
  writeFileSync(
    DOC,
    swap(swap(text, TABLES, tables(rulebook(module))), PAID, payTable(module)),
  );
}
