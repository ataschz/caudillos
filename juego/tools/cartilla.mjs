// Turns docs/cartilla into the pages of the Cartilla. What may be written there
// is told in docs/cartilla/LEEME.md. Every number stays between braces and is
// asked of the rules when it is read (src/hojas.js), except the ones that are
// in the code and not in the rules: those are taken from it here.
//
// Alone, it reads the pages and says what is wrong with them:
//   node juego/tools/cartilla.mjs [docs/cartilla/cabildo.md ...]
import { readdirSync, readFileSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import { rulebook } from "../src/game.js";
import { begun, parse, RATE, reader, waits } from "../src/hojas.js";
import { COME, marked } from "../src/rige.js";
import { OWN } from "../src/situacion.js";
import { unlisted } from "./fijos.js";
import { cityCards, madeIn, regionMap, regionTable } from "./laminas.mjs";

const ROOT = new URL("../../", import.meta.url),
  FOLDER = new URL("docs/cartilla/", ROOT);
/** The groups, in the order of the cover. */
export const GROUPS = [
  ["arboles", "Árboles"],
  ["empezar", "Empezar"],
  ["pueblo", "El pueblo"],
  ["gente", "La gente"],
  ["tropa", "La tropa"],
  ["guerra", "La guerra"],
  ["mapa", "El mapa"],
  ["comercio", "Comercio"],
  ["ciudades", "Ciudades históricas"],
  ["pueblos", "Pueblos originarios e Iglesia"],
  ["temporada", "Temporada y facciones"],
  ["otros", "Otros jugadores y ajustes"],
];
const SECTIONS = [
    "Qué es",
    "Cómo hago",
    "Números",
    "Palabras",
    "De dónde sale",
  ],
  NEEDED = SECTIONS.slice(0, 3),
  [, HOW, , WORDS, SOURCE] = SECTIONS;
const FIELDS = [
  "titulo",
  "grupo",
  "resumen",
  "buscar",
  "orden",
  "desde",
  "rige",
];
/** What a page may wait for: the revision, or its fights, 72 hours later. */
const STAGES = COME.abierta;
/** What only counts from then on, or until then: it begins like this. */
const WAITS = /^\{(rige|hasta) (\w+)\}\s*/;

// Numbers that are in the code --------------------------------------------------
const sources = new Map();
function source(name) {
  const [, where, file] =
    /^(servidor|juego|reglas)\/([\w-]+)$/.exec(name) ?? [];
  if (!where) throw new Error(`No se sabe qué archivo es «${name}»`);
  const path = {
    servidor: `servidor/src/${file}.ts`,
    juego: `juego/src/${file}.js`,
    reglas: `reglas/${file}.blood`,
  }[where];
  if (!sources.has(name))
    sources.set(name, readFileSync(new URL(path, ROOT), "utf8"));
  return sources.get(name);
}
/** What a constant of a file is worth. It may be a sum of others of the same
 * file, and nothing of it is run. */
export function constant(file, name, place) {
  const found = new RegExp(
    `(?:^|[\\s,])${name}(?::[^=\\n]+)?\\s*=\\s*(\\[[^\\]]*\\]|[^;,\\n]+)`,
    "m",
  ).exec(source(file))?.[1];
  const missing = () => new Error(`No está ${name} en ${file}`);
  if (!found) throw missing();
  let text = found.replaceAll(/(?<=\d)_(?=\d)/g, "").trim();
  if (place !== undefined) {
    if (!text.startsWith("[")) throw missing();
    text = text.slice(1, -1).split(",")[place]?.trim() ?? "";
  }
  if (!text || text.startsWith("[")) throw missing();
  return parse(text)({
    call: () => {
      throw new Error(`${name} de ${file} no es un número`);
    },
    value: (other) => constant(file, other),
  });
}
/** The words of a list of the code, such as the names of the cities. */
function wordsOf(path, name) {
  const found = new RegExp(`\\b${name} = (\\[[^\\]]*\\])`).exec(
    readFileSync(new URL(path, ROOT), "utf8"),
  )?.[1];
  if (!found) throw new Error(`No está ${name} en ${path}`);
  return JSON.parse(found.replace(/,\s*\]$/, "]"));
}
let engine;
const rule = (...asked) =>
  (engine ??= rulebook(
    new WebAssembly.Module(readFileSync(new URL("reglas/engine.wasm", ROOT))),
  ))(...asked);
const citiesOf = () => wordsOf("servidor/src/mundo.ts", "CITY_NAMES");
function landsOf() {
  const lands = wordsOf("juego/src/mapa.js", "provinces");
  lands[30] = "Gran Chaco";
  lands[31] = "Tierra Adentro";
  return lands;
}
/** What is drawn out of the rules. Each piece may have when it begins and when
 * it ends. */
const DRAWN = {
  metropolis: () => cityCards(rule, citiesOf()),
  regiones: () => [
    {
      html:
        regionMap(rule, landsOf()) + regionTable(rule, landsOf(), citiesOf()),
    },
  ],
};
const drawn = new Map();

const CODE = /\bcodigo\(\s*([\w/-]+)\s*,\s*(\w+)\s*(?:,\s*(\d+)\s*)?\)/g;
/** Where a ware is made: `{tierras tabaco}`. */
const MADE = /\{tierras (\w+)\}/g;
/** One that is not there stays as it was written, and compile() tells. */
const resolved = (text) =>
  text
    .replace(CODE, (all, file, name, place) => {
      try {
        return String(constant(file, name, place && Number(place)));
      } catch {
        return all;
      }
    })
    .replace(MADE, (all, ware) => madeIn(rule, landsOf(), ware) || all);

// Words -------------------------------------------------------------------------
const safe = (text) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;
const inline = (text) =>
  safe(resolved(text))
    .replace(LINK, (_, label, to) =>
      /^https:\/\//.test(to)
        ? `<a href="${to}" target="_blank" rel="noopener">${label}</a>`
        : `<a href="/cartilla/${to}" data-cartilla="${to}">${label}</a>`,
    )
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
/** "cómo fundar" as part of an address. */
export const slug = (text) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Takes the mark of what waits out of a text, and gives it for its tag. */
const waiting = (text) => {
  const [all, mark, what] = WAITS.exec(text) ?? [""];
  return [text.slice(all.length), all && marked(mark, what), mark, what];
};

/** A list, and the ones inside it. */
function list(lines) {
  const items = [];
  for (const { text } of lines) {
    const [, pad, mark, whole] = /^(\s*)(-|\d+\.)\s+(.*)$/.exec(text) ?? [];
    if (mark) {
      const [said, when] = waiting(whole);
      items.push({ depth: pad.length, mark, said, when });
    } else if (items.length) items.at(-1).said += ` ${text.trim()}`;
  }
  let at = 0;
  const level = (depth) => {
    const tag = items[at].mark === "-" ? "ul" : "ol";
    let html = `<${tag}>`;
    while (at < items.length && items[at].depth >= depth) {
      const { said, depth: own, when } = items[at++];
      html += `<li${when}><span>${inline(said)}</span>${items[at]?.depth > own ? level(items[at].depth) : ""}</li>`;
    }
    return `${html}</${tag}>`;
  };
  return level(items[0].depth);
}
const cells = (row) =>
  row
    .trim()
    .replace(/^\||\|$/g, "")
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim().replaceAll("\\|", "|"));
function table(lines, span) {
  const [first, , ...rows] = lines.map(({ text }) => text),
    // The mark of its first cell is for the row, and in the head, for it all.
    [head, whole] = waiting(first.replace(/^\|\s*/, "")),
    row = (text, tag, n) => {
      const [own, when] = waiting(text.replace(/^\|\s*/, ""));
      return `<tr${when}>${cells(own)
        .map((cell) => {
          const said = n === undefined ? cell : atLevel(cell, n);
          return `<${tag}>${inline(said)}</${tag}>`;
        })
        .join("")}</tr>`;
    };
  const body = span
    ? Array.from({ length: span[1] - span[0] + 1 }, (_, i) =>
        rows.map((r) => row(r, "td", span[0] + i)).join(""),
      )
    : rows.map((r) => row(r, "td"));
  return `<div class="tabla"${whole}><table><thead>${row(head, "th")}</thead><tbody>${body.join("")}</tbody></table></div>`;
}
/** A cell of a table by levels, with `n` worth one of them. */
const atLevel = (cell, n) =>
  cell.replace(/\{[^{}]+\}/g, (token) => token.replace(/\bn\b/g, n));

/** Paragraphs, lists, tables and recipes. */
function blocks(lines, page, when) {
  const html = [];
  let held = [],
    kind = "",
    open = ""; // the recipe that waits
  const put = () => {
    if (!held.length) return;
    if (kind === "text") {
      const [said, own] = waiting(held.map((l) => l.text.trim()).join(" "));
      html.push(`<p${own}>${inline(said)}</p>`);
    } else html.push(kind === "list" ? list(held) : table(held));
    held = [];
  };
  const shut = () => {
    if (open) html.push("</div>");
    open = "";
  };
  for (const line of lines) {
    const { text } = line,
      title = /^###\s+(.*)$/.exec(text)?.[1];
    if (!text.trim() || title) {
      put();
      kind = "";
      if (title) {
        shut();
        const [name, own, ...mark] = waiting(title),
          id = slug(name);
        page.recipes.push({
          id,
          ...(own && { mark }),
          title: name,
          when,
        });
        if (own) html.push(`<div${own}>`);
        open = own;
        html.push(`<h3 id="${id}">${inline(name)}</h3>`);
      }
      continue;
    }
    const own = /^\s*(-|\d+\.)\s/.test(text)
      ? "list"
      : text.startsWith("|")
        ? "table"
        : kind === "list"
          ? "list"
          : "text";
    if (own !== kind) put();
    kind = own;
    held.push(line);
  }
  put();
  shut();
  return html.join("");
}
function words(lines, page, when) {
  for (const { text, n } of lines) {
    if (!text.trim()) continue;
    const [, word, said] = /^- \*\*(.+?):?\*\*:?\s+(.*)$/.exec(text) ?? [];
    if (!word) {
      page.wrong.push(`${n}: las palabras van como «- **Palabra:** qué es»`);
      continue;
    }
    page.words.push({ word, html: inline(said), when });
  }
  return page.words.length
    ? `<dl>${page.words
        .filter((w) => w.when === when)
        .map((w) => `<dt>${safe(w.word)}</dt><dd>${w.html}</dd>`)
        .join("")}</dl>`
    : "";
}

/** More rows than these do not fit with the rest: the table is folded, under
 * the line that announced it. */
const ROWS = 8;
const folded = (html) =>
  html.replace(
    /(?:<p>((?:(?!<\/p>)[^])*):<\/p>)?(<div class="tabla"[^>]*>(?:(?!<\/div>)[^])*<\/div>)/g,
    (all, title = "La tabla completa", table) =>
      table.split("<tr>").length - 2 > ROWS
        ? `<details class="tuck"><summary>${title}</summary>${table}</details>`
        : all,
  );
/** What goes one after the other for the same people, together. */
const joined = (parts) =>
  parts
    .reduce((all, part) => {
      const last = all.at(-1);
      if (
        last &&
        last.when === part.when &&
        last.until === part.until &&
        !last.mine &&
        !part.mine
      )
        last.html += part.html;
      else all.push({ ...part });
      return all;
    }, [])
    .map((part) => ({ ...part, html: folded(part.html) }));

// What is wrong -------------------------------------------------------------------
// With letters too: every number, and the parts and the times that say one.
const COUNTED = new RegExp(
  `(?<![\\p{L}\\p{M}])(?:${[
    "dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince",
    "dieci(?:séis|siete|ocho|nueve)|veinte|veinti\\p{L}+",
    "treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa",
    "cien|cientos?|\\p{L}*(?:cient|quinient)[oa]s|mil|miles|mill(?:ón|ones)",
    "decenas?|(?:media )?docenas?|quincenas?|centenas?|centenar(?:es)?",
    "mitad(?:es)?|dobles?|triples?|(?:cuádru|quíntu|séxtu)ples?",
    "(?:du|tri|cuadru|quintu)pli?(?:ca|can|car|que|có)",
    "tercios?|un cuarto|cuartos",
    "(?:tercera|cuarta|quinta|sexta|séptima|octava|novena|décima|centésima) parte",
    "(?:quint|sext|séptim|octav|noven|décim|centésim)os?",
    "medi[oa] (?:hora|día|minuto|segundo|punto|nivel|legua|millón|soldado|tiempo)",
    "\\p{L}+ y medi[oa]",
  ].join("|")})(?![\\p{L}\\p{M}])`,
  "giu",
);
/** The numbers that somebody wrote by hand. */
export function handwritten(text, section) {
  const said = text
    .replace(/\{[^{}]*\}/g, " ")
    .replace(LINK, " $1 ")
    .replace(/^\s*\d+\.\s/, " ");
  const found = [
    // Years are the only thing that history writes by itself.
    ...(section === SOURCE
      ? said.replace(/\b1[4-9]\d\d\b/g, " ")
      : said
    ).matchAll(/\d(?:[\d.,]*\d)?/g),
    ...(section === SOURCE ? [] : said.matchAll(COUNTED)),
  ];
  return found.map(([n]) => n);
}

/** What a number between braces has to ask, or it is one written by hand. */
const ASKS = new RegExp(
  `\\b(?:regla|codigo|precio|nivel|centro)\\(|\\b(?:negocios|${OWN.join("|")})\\b`,
);

/** What is given by the hour or by the day is more in a faster world, and only
 * whoever writes knows which one is. So it is asked wherever the words say it,
 * and of the rules that never give anything else. */
const PER = /(?<!\p{L})(?:por|cada) (?:hora|día)(?!\p{L})/iu,
  TIMED = /\|\s*(?:ms|segundos|minutos|horas|dias)\b/,
  HOURLY = [3, 7, 87, 88, 130, 214, 272, 284, 394],
  DAILY = [28, 337, 344];
const tokens = (text) =>
  [...text.replaceAll("\\|", "|").matchAll(/\{([^{}]+)\}/g)]
    .map(([, inside]) => inside.trim())
    .filter(
      (inside) =>
        !/^(?:fijo|ir|[Pp]ide|rige|hasta|tierras)\s|^precio\(|^n$/.test(
          inside,
        ) && !TIMED.test(inside),
    );
const paced = (inside) => RATE.test(inside);
/** Whether there are numbers and none of them says that it goes by the hour. */
const still = (text) => {
  const all = tokens(text);
  return all.length > 0 && !all.some(paced);
};
/** What the words say, whatever there is between braces. */
const hourlike = (text) => PER.test(text.replace(/\{[^{}]*\}/g, ""));
function unpaced(lines) {
  const wrong = [];
  let head = null,
    before = "",
    hourly = false;
  for (const { n, text } of lines) {
    let said = false;
    const say = (what) => {
      if (!said)
        wrong.push(
          `${n}: ${what}, y en un mundo más rápido es más: agregale «por hora» o «por día» después de la barra`,
        );
      said = true;
    };
    for (const inside of tokens(text)) {
      const [, asked] = /^regla\(\s*(\d+)\s*,/.exec(inside) ?? [],
        unit = HOURLY.includes(Number(asked))
          ? "hora"
          : DAILY.includes(Number(asked)) && "día";
      // One over another says how much more it is, whatever the world.
      if (unit && !paced(inside) && !inside.includes("/"))
        say(`{${inside}} es por ${unit}`);
    }
    if (text.trim().startsWith("|")) {
      const row = cells(text);
      if (!head) {
        head = row;
        // "Por hora, con todos sus peones:" is about the table that follows.
        const last = before.split(/(?<=[.;])\s/).at(-1);
        hourly = hourlike(row[0]) || (/:$/.test(last) && hourlike(last));
        before = "";
      } else if (!/^[\s|:-]+$/.test(text)) {
        const [name, ...rest] = row,
          // Of a name that already has the number, the rest is something else.
          all = (hourly || hourlike(name)) && !tokens(name).some(paced);
        if (
          (all && still(rest.join(" "))) ||
          row.some(
            (cell, i) =>
              (hourlike(cell) || (i > 0 && hourlike(head[i]))) && still(cell),
          )
        )
          say("esto va por hora o por día");
      }
      continue;
    }
    head = null;
    if (!text.trim() || text.startsWith(":::")) continue;
    before = text.trim();
    if (text.split(/(?<=[.;])\s/).some((one) => hourlike(one) && still(one)))
      say("esto va por hora o por día");
  }
  return wrong;
}

// What the revision brings ----------------------------------------------------------
/** The rules that only count since it begins, or since its fights do, and the
 * words that are only said of them. Whatever asks for one or says the other
 * tells so, or people would read it as something that is already there. */
const NEWS = {
  revision: {
    rules: [
      [500, 511],
      [520, 524],
      [530, 537],
      [600, 615],
      [630, 657],
      [670, 688],
      [720, 724],
      [728, 729],
    ],
    words:
      /metr[óo]polis?|(?<!\p{L})(?:pactos?|tributos?|lealtad|obras? mayor(?:es)?|g[ée]neros?|efectos de ultramar|tasajo|oficio de la tierra|rezagados?|pasos? de (?:r[íi]o|la cordillera)|milicias?|blandengues?|montoner[oa]s?|correntinos|infantes? montados?|llaneros?|granaderos?)(?!\p{L})|\]\((?:caminos|pasos|unidades|unidades-tabla|doctrinas)[)#]/iu,
  },
  pelea: {
    rules: [
      [550, 569],
      [580, 599],
      [726, 727],
    ],
    words:
      /(?<!\p{L})(?:hostig\p{L}+|(?:salir|sal[íe]s?|salen|salga) al cruce|escoltas?|(?:a?sitia|asedia|sublev|capitul)\p{L}*|cercos?|pueblos? libres?)(?!\p{L})|\]\((?:sitio|conquista|capital)[)#]/iu,
  },
};
/** What a line says of them, and there is nothing that tells when it counts.
 * `waited` is what the page waits for, or nothing. */
function unsaid(lines, waited) {
  const wrong = [];
  let recipe, // what the recipe waits for, or the table, or the item above
    table,
    items = [];
  for (const { n, text } of lines) {
    const title = /^(#{2,3})\s+/.exec(text)?.[1],
      row = text.startsWith("|"),
      [, pad, item] = /^(\s*)(-|\d+\.)\s/.exec(text) ?? [],
      [, , mark, what] = waiting(
        text.replace(/^[\s|]*(?:(?:-|\d+\.|###)\s+)?/, ""),
      ),
      own = mark && { mark, what };
    if (title) {
      recipe = own;
      items = [];
    }
    if (!row) table = undefined;
    else if (table === undefined) table = own ?? null;
    if (item) {
      items = items.filter(({ depth }) => depth < pad.length);
      if (own) items.push({ ...own, depth: pad.length });
    } else if (text.trim()) items = [];
    const marks = [own, recipe, table, ...items].filter(Boolean);
    if (mark === "rige" && waited === what)
      wrong.push(
        `${n}: la página entera ya dice «rige: ${waited}»: sin esta marca se lee antes, con su cartel`,
      );
    for (const [stage, { rules, words }] of Object.entries(NEWS)) {
      // The fights open after the revision has begun.
      const covers = (on) => on === "pelea" || on === stage;
      if (covers(waited) || marks.some((m) => covers(m.what))) continue;
      const asked = [...text.matchAll(/\bregla\(\s*(\d+)/g)].find(([, r]) =>
          rules.some(([from, to]) => r >= from && r <= to),
        )?.[0],
        said = words.exec(text.replace(/\{[^{}]*\}/g, " "))?.[0];
      if (asked || said)
        wrong.push(
          `${n}: «${asked ? `${asked})` : said}» es de la revisión: la página lleva «rige: ${stage}», o este renglón empieza con {rige ${stage}}`,
        );
    }
  }
  return wrong;
}

const BLOCKS = ["arbol", "niveles", "tuyo", "desde", "hasta"];
/** One page, out of what somebody wrote. */
export function compile(id, written) {
  const page = {
      ...{ id, sections: [], recipes: [], words: [], wrong: [] },
      // Only for whoever writes: see clean().
      fixed: [
        ...new Set(
          [...written.matchAll(/\{fijo\s+([^{}]+)\}/g)].map(([, v]) =>
            v.trim(),
          ),
        ),
      ],
    },
    lines = written.split(/\r?\n/).map((text, i) => ({ n: i + 1, text })),
    wrong = (n, what) => page.wrong.push(`${n}: ${what}`);
  let at = 1;
  if (lines[0].text.trim() !== "---") wrong(1, "falta el encabezado entre ---");
  else
    for (; at < lines.length && lines[at].text.trim() !== "---"; at++) {
      const { n, text } = lines[at],
        [, name, value] = /^(\w+):\s*(.*)$/.exec(text) ?? [];
      if (!FIELDS.includes(name)) wrong(n, `no se entiende «${text}»`);
      else page[name] = value.trim();
      if (!["titulo", "resumen"].includes(name)) continue;
      for (const number of handwritten(value))
        wrong(n, `«${number}» está escrito a mano`);
      // They are read as they are, in the cover and in a search.
      if (/[[\]{}*]/.test(value))
        wrong(n, `«${name}» va sin enlaces ni negritas`);
    }
  for (const name of FIELDS.slice(0, 3))
    if (!page[name]) wrong(1, `falta «${name}»`);
  if (!GROUPS.some(([name]) => name === page.grupo))
    wrong(1, `no hay un grupo «${page.grupo}»`);
  if (page.rige !== undefined && !STAGES.includes(page.rige))
    wrong(1, `«rige» es ${STAGES.join(" o ")}`);
  page.orden = Number(page.orden) || 50;
  page.buscar ??= "";
  page.desde &&= resolved(page.desde);

  let section, // { name, parts }
    block = null, // what is between ::: and :::
    loose = [];
  const add = (html, { when, mine, until } = {}) => {
    if (html) section.parts.push({ html, when, mine, until });
  };
  const build = (own, when) =>
    section.name === WORDS ? words(own, page, when) : blocks(own, page, when);
  const flush = () => {
    if (section) add(build(loose));
    loose = [];
  };
  for (const line of lines.slice(at + 1)) {
    const { n, text } = line,
      head = /^##\s+(.*)$/.exec(text)?.[1].trim(),
      fence = /^:::\s*(\S*)\s*(.*)$/.exec(text);
    if (head) {
      flush();
      if (block) wrong(n, "falta cerrar un bloque con :::");
      block = null;
      if (!SECTIONS.includes(head)) wrong(n, `no hay una parte «${head}»`);
      else if (
        page.sections.some(
          (s) => SECTIONS.indexOf(s.name) >= SECTIONS.indexOf(head),
        )
      )
        wrong(n, `«${head}» está fuera de orden`);
      section = { name: head, parts: [] };
      page.sections.push(section);
      continue;
    }
    if (!section) {
      if (text.trim()) wrong(n, "va adentro de una parte, como «## Qué es»");
      continue;
    }
    if (fence?.[1]) {
      if (block) wrong(n, "un bloque no puede ir adentro de otro");
      flush();
      block = { kind: fence[1], of: resolved(fence[2]), n, lines: [] };
      if (
        ![...BLOCKS, ...Object.keys(DRAWN)].includes(block.kind) ||
        (block.kind === "hasta" && !block.of)
      )
        wrong(n, `no hay un bloque «${block.kind}»`);
      continue;
    }
    if (fence) {
      if (!block) {
        wrong(n, "este ::: no cierra nada");
        continue;
      }
      const own = block.lines.filter((l) => l.text.trim());
      const draw = DRAWN[block.kind];
      if (draw) {
        if (own.length) wrong(block.n, "esto sale de las reglas: va vacío");
        if (!drawn.has(block.kind)) drawn.set(block.kind, draw());
        for (const { html, ...when } of drawn.get(block.kind)) add(html, when);
      } else if (!own.length) wrong(block.n, "el bloque está vacío");
      else if (block.kind === "arbol")
        add(`<div class="arbol">${list(own)}</div>`);
      else if (block.kind === "niveles") {
        const span = block.of.split(/\s+/).map(Number);
        if (span.length !== 2 || !(span[0] <= span[1]))
          wrong(block.n, "se escribe «::: niveles 1 10»");
        else add(table(own, span));
      } else {
        const when = block.kind === "desde" ? block.of : undefined;
        add(build(block.lines, when), {
          when,
          until: block.kind === "hasta" ? block.of : undefined,
          mine: block.kind === "tuyo" || undefined,
        });
      }
      block = null;
      continue;
    }
    (block?.lines ?? loose).push(line);
    for (const number of handwritten(text, section.name))
      wrong(
        n,
        `«${number}» está escrito a mano: pedilo a las reglas o marcalo con {fijo ${number}}`,
      );
    for (const [token, inside] of text.matchAll(/\{([^{}]+)\}/g))
      if (
        !/^\s*(?:fijo|ir|[Pp]ide|rige|hasta|tierras)\s/.test(inside) &&
        !ASKS.test(inside) &&
        !(block?.kind === "niveles" && /\bn\b/.test(inside))
      )
        wrong(
          n,
          `${token} no le pregunta a nadie: si no es una regla, va con «fijo»`,
        );
    const [, , mark, what] = waiting(
      text.replace(/^[\s|]*(?:(?:-|\d+\.|###)\s+)?/, ""),
    );
    if (mark && !STAGES.includes(what))
      wrong(n, `«${mark}» es ${STAGES.join(" o ")}`);
    for (const [, file, name, place] of text.matchAll(CODE))
      try {
        constant(file, name, place && Number(place));
      } catch (err) {
        wrong(n, err.message);
      }
    if (/[—–]/.test(text)) wrong(n, "los guiones largos no van");
  }
  flush();
  if (block) wrong(block.n, "falta cerrar el bloque con :::");
  page.wrong.push(
    ...unpaced(lines.slice(at + 1)),
    ...unsaid(lines.slice(at + 1), page.rige),
  );
  for (const s of page.sections) s.parts = joined(s.parts);
  const empty = (name) =>
    !page.sections.find((s) => s.name === name)?.parts.length;
  for (const name of NEEDED) if (empty(name)) wrong(1, `falta «## ${name}»`);
  for (const { title } of page.recipes)
    if (!/^Cómo /.test(title))
      wrong(1, `la receta «${title}» empieza con «Cómo»`);
  if (!page.recipes.length)
    wrong(1, `en «${HOW}» falta al menos un «### Cómo…»`);
  return page;
}

/** All the pages, in the order of the cover. */
export function pages(folder = FOLDER) {
  sources.clear();
  drawn.clear();
  engine = null;
  return readdirSync(folder)
    .filter((name) => name.endsWith(".md") && name !== "LEEME.md")
    .map((name) =>
      compile(
        basename(name, ".md"),
        readFileSync(new URL(name, folder), "utf8"),
      ),
    )
    .sort(
      (a, b) =>
        place(a) - place(b) ||
        a.orden - b.orden ||
        a.titulo.localeCompare(b.titulo, "es"),
    );
}
const place = ({ grupo }) => GROUPS.findIndex(([name]) => name === grupo);

/** What the pages say wrong, with the rules in hand. */
export function faults(all, rule) {
  const wrong = all.flatMap((p) => p.wrong.map((w) => `${p.id}.md:${w}`)),
    known = new Map(all.map((p) => [p.id, p.recipes.map((r) => r.id)]));
  const later = new Set(all.filter((p) => p.desde).map((p) => p.id));
  // Somebody with everything, so that what is for them is also read.
  const mine = { center: () => 10, level: () => 10, values: { negocios: 9 } };
  for (const page of all) {
    const say = (what) => wrong.push(`${page.id}.md: ${what}`);
    for (const on of [null, mine]) {
      const book = reader({ pages: all, rule, mine: on });
      for (const { html, until, when } of page.sections.flatMap(
        (s) => s.parts,
      )) {
        for (const [token, inside] of html.matchAll(/\{([^{}]+)\}/g))
          try {
            const said = book.say(inside);
            if (on) continue;
            if (/undefined|NaN|Infinity/.test(said) || said === "")
              if (!/^\s*ir\s/.test(inside) && !OWN.includes(inside))
                say(`${token} no dice nada`);
            if (
              /^(0(?![\d,])|-)/.test(said) &&
              !/(?:nivel|centro)\(|^\s*fijo/.test(inside)
            )
              say(`${token} da «${said}»: revisá que la regla exista`);
          } catch (err) {
            if (on || !/nivel|centro/.test(inside))
              say(`${token}: ${err.message}`);
          }
        for (const day of on ? [] : [when, until].filter(Boolean))
          try {
            book.count(day);
          } catch (err) {
            say(`desde o hasta ${day}: ${err.message}`);
          }
        if (!on)
          for (const [, to] of html.matchAll(/data-cartilla="([^"]+)"/g)) {
            const [id, part] = to.split("#");
            if (!known.has(id) || (part && !known.get(id).includes(part)))
              say(`no hay una página «${to}»`);
            // Its name would tell that it is coming.
            else if (later.has(id) && !later.has(page.id) && !when)
              say(
                `«${to}» todavía no llegó: el enlace va adentro de un «desde»`,
              );
          }
      }
    }
  }
  return [...new Set(wrong)];
}

/** The book without what is wrong, which is only for whoever writes it. */
export const clean = (all = pages()) =>
  all.map(({ fixed: _, wrong: __, ...page }) => page);
/** What anybody may have: nothing of what begins later in a season. */
export const bound = (all = clean()) => begun(all, () => false);
/** Whether there is something for later, which only the server has. */
export const sealed = (all = clean()) => all.some(waits);

const OPEN = "virtual:cartilla",
  WHOLE = "virtual:cartilla-entera";
/** For Vite. The game asks for "virtual:cartilla", which has GROUPS, PAGES and
 * MORE: whether to ask the server for the rest. Only the server takes
 * "virtual:cartilla-entera", with every page. `sheet` is the html of a public
 * one, for those that are written there. */
export const cartilla = ({ read = clean, sheet = "" } = {}) => ({
  name: "cartilla",
  resolveId: (id) => ([OPEN, WHOLE].includes(id) ? `\0${id}` : undefined),
  load(id) {
    if (![OPEN, WHOLE].includes(id.slice(1)) || !id.startsWith("\0")) return;
    for (const name of readdirSync(FOLDER))
      this.addWatchFile?.(fileURLToPath(new URL(name, FOLDER)));
    const all = read(),
      late = sealed(all),
      has =
        id.slice(1) === OPEN
          ? { GROUPS, MORE: late, PAGES: bound(all) }
          : // Nobody would ask for it, so the server does not carry it.
            { GROUPS, PAGES: late ? all : [], SHEET: late ? sheet : "" };
    return Object.entries(has)
      .map(
        ([name, value]) => `export const ${name} = ${JSON.stringify(value)};`,
      )
      .join("\n");
  },
});

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const asked = process.argv.slice(2).map((path) => basename(path, ".md")),
    all = pages(),
    book = reader({ pages: all, rule });
  for (const id of asked) {
    const page = all.find((p) => p.id === id);
    if (!page) throw new Error(`No está docs/cartilla/${id}.md`);
    console.log(`\n${page.titulo.toUpperCase()}\n${page.resumen}`);
    console.log(
      book
        .body(page)
        .replace(/<\/(td|th)>/g, " | ")
        .replace(/<h[23][^>]*>/g, "\n\n## ")
        .replace(/<(p|li|tr|dt|summary)[^>]*>/g, "\n")
        .replace(/<[^>]+>/g, "")
        .replaceAll("&gt;", ">")
        .replaceAll("&lt;", "<")
        .replaceAll("&amp;", "&"),
    );
  }
  const wrong = [...faults(all, rule), ...unlisted(all)].filter(
    (w) => !asked.length || asked.some((id) => w.startsWith(`${id}.md`)),
  );
  console.log(
    wrong.length
      ? `\nPara corregir:\n${wrong.map((w) => `  ${w}`).join("\n")}`
      : `\nEstá bien${asked.length ? "" : `: ${all.length} páginas`}.`,
  );
  process.exitCode = wrong.length ? 1 : 0;
}
