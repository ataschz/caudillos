// The tables of docs/obras-mayores.md, out of the rules. After changing a number
// of reglas/mayores.blood, this writes them again:
//
//   bun run reglas && node juego/tools/mayores.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { WARES } from "../../reglas/generos.js";
import { billOf } from "../../reglas/mayores.js";
import { tells } from "../src/mayores.js";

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
        return `| ${10 + n} | ${asks.join(", ")} | ${rare.join(", ")} | ${String(seconds / 86_400).replace(".", ",")} | ${tells(rule, Number(work), n)} |`;
      });
      return `### ${upper(name)}\n\n| Nivel | Recursos | Géneros | Días | Qué da en total |\n| --- | --- | --- | --- | --- |\n${rows.join("\n")}\n`;
    })
    .join("\n");
}
const [OPEN, SHUT] = ["<!-- tablas -->", "<!-- fin -->"];
/** What goes between its marks in the document. */
export const written = (text = readFileSync(DOC, "utf8")) =>
  text.slice(text.indexOf(OPEN) + OPEN.length, text.indexOf(SHUT)).trim();

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { rulebook } = await import("../src/game.js");
  const rule = rulebook(
    new WebAssembly.Module(
      readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
    ),
  );
  const text = readFileSync(DOC, "utf8");
  writeFileSync(
    DOC,
    `${text.slice(0, text.indexOf(OPEN) + OPEN.length)}\n\n${tables(rule).trim()}\n\n${text.slice(text.indexOf(SHUT))}`,
  );
}
