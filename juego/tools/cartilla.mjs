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
import { parse, reader } from "../src/hojas.js";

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
const FIELDS = ["titulo", "grupo", "resumen", "buscar", "orden", "desde"];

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
const CODE = /\bcodigo\(\s*([\w/-]+)\s*,\s*(\w+)\s*(?:,\s*(\d+)\s*)?\)/g;
/** One that is not there stays as it was written, and compile() tells. */
const resolved = (text) =>
  text.replace(CODE, (all, file, name, place) => {
    try {
      return String(constant(file, name, place && Number(place)));
    } catch {
      return all;
    }
  });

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

/** A list, and the ones inside it. */
function list(lines) {
  const items = [];
  for (const { text } of lines) {
    const [, pad, mark, said] = /^(\s*)(-|\d+\.)\s+(.*)$/.exec(text) ?? [];
    if (mark) items.push({ depth: pad.length, mark, said });
    else if (items.length) items.at(-1).said += ` ${text.trim()}`;
  }
  let at = 0;
  const level = (depth) => {
    const tag = items[at].mark === "-" ? "ul" : "ol";
    let html = `<${tag}>`;
    while (at < items.length && items[at].depth >= depth) {
      const { said, depth: own } = items[at++];
      html += `<li><span>${inline(said)}</span>${items[at]?.depth > own ? level(items[at].depth) : ""}</li>`;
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
  const [head, , ...rows] = lines.map(({ text }) => text),
    row = (text, tag, n) =>
      `<tr>${cells(text)
        .map((cell) => {
          const said = n === undefined ? cell : atLevel(cell, n);
          return `<${tag}>${inline(said)}</${tag}>`;
        })
        .join("")}</tr>`;
  const body = span
    ? Array.from({ length: span[1] - span[0] + 1 }, (_, i) =>
        rows.map((r) => row(r, "td", span[0] + i)).join(""),
      )
    : rows.map((r) => row(r, "td"));
  return `<div class="tabla"><table><thead>${row(head, "th")}</thead><tbody>${body.join("")}</tbody></table></div>`;
}
/** A cell of a table by levels, with `n` worth one of them. */
const atLevel = (cell, n) =>
  cell.replace(/\{[^{}]+\}/g, (token) => token.replace(/\bn\b/g, n));

/** Paragraphs, lists, tables and recipes. */
function blocks(lines, page, when) {
  const html = [];
  let held = [],
    kind = "";
  const put = () => {
    if (!held.length) return;
    html.push(
      kind === "list"
        ? list(held)
        : kind === "table"
          ? table(held)
          : `<p>${inline(held.map((l) => l.text.trim()).join(" "))}</p>`,
    );
    held = [];
  };
  for (const line of lines) {
    const { text } = line,
      title = /^###\s+(.*)$/.exec(text)?.[1];
    if (!text.trim() || title) {
      put();
      kind = "";
      if (title) {
        const id = slug(title);
        page.recipes.push({ id, title, when });
        html.push(`<h3 id="${id}">${inline(title)}</h3>`);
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
    /(?:<p>((?:(?!<\/p>)[^])*):<\/p>)?(<div class="tabla">(?:(?!<\/div>)[^])*<\/div>)/g,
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
      if (last && last.when === part.when && !last.mine && !part.mine)
        last.html += part.html;
      else all.push({ ...part });
      return all;
    }, [])
    .map((part) => ({ ...part, html: folded(part.html) }));

// What is wrong -------------------------------------------------------------------
const COUNTED =
  /(?<![\p{L}\p{M}])(dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieciséis|dieciocho|veinte|veinti\p{L}+|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa|cien|ciento|mil|mitad|doble|triple|tercio|cuarta parte|tres cuartos)(?![\p{L}\p{M}])/giu;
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

/** One page, out of what somebody wrote. */
export function compile(id, written) {
  const page = { id, sections: [], recipes: [], words: [], wrong: [] },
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
      if (["titulo", "resumen"].includes(name))
        for (const number of handwritten(value))
          wrong(n, `«${number}» está escrito a mano`);
    }
  for (const name of FIELDS.slice(0, 3))
    if (!page[name]) wrong(1, `falta «${name}»`);
  if (!GROUPS.some(([name]) => name === page.grupo))
    wrong(1, `no hay un grupo «${page.grupo}»`);
  page.orden = Number(page.orden) || 50;
  page.buscar ??= "";
  page.desde &&= resolved(page.desde);

  let section, // { name, parts }
    block = null, // what is between ::: and :::
    loose = [];
  const add = (html, { when, mine } = {}) => {
    if (html) section.parts.push({ html, when, mine });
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
      if (!["arbol", "niveles", "tuyo", "desde"].includes(block.kind))
        wrong(n, `no hay un bloque «${block.kind}»`);
      continue;
    }
    if (fence) {
      if (!block) {
        wrong(n, "este ::: no cierra nada");
        continue;
      }
      const own = block.lines.filter((l) => l.text.trim());
      if (!own.length) wrong(block.n, "el bloque está vacío");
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
      if (!/\p{L}/u.test(inside.split("|")[0]))
        wrong(
          n,
          `${token} no le pregunta a nadie: si no es una regla, va con «fijo»`,
        );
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
  // Somebody with everything, so that what is for them is also read.
  const mine = { level: () => 10, values: {} };
  for (const page of all) {
    const say = (what) => wrong.push(`${page.id}.md: ${what}`);
    for (const on of [null, mine]) {
      const book = reader({ pages: all, rule, mine: on, day: Infinity });
      for (const { html, when } of page.sections.flatMap((s) => s.parts)) {
        for (const [token, inside] of html.matchAll(/\{([^{}]+)\}/g))
          try {
            const said = book.say(inside);
            if (on) continue;
            if (/undefined|NaN|Infinity/.test(said) || said === "")
              if (!/^\s*ir\s/.test(inside)) say(`${token} no dice nada`);
            if (
              /^(0(?![\d,])|-)/.test(said) &&
              !/nivel\(|^\s*fijo/.test(inside)
            )
              say(`${token} da «${said}»: revisá que la regla exista`);
          } catch (err) {
            if (on || !/nivel/.test(inside)) say(`${token}: ${err.message}`);
          }
        if (when && !on)
          try {
            book.count(when);
          } catch (err) {
            say(`desde ${when}: ${err.message}`);
          }
        if (!on)
          for (const [, to] of html.matchAll(/data-cartilla="([^"]+)"/g)) {
            const [id, part] = to.split("#");
            if (!known.has(id) || (part && !known.get(id).includes(part)))
              say(`no hay una página «${to}»`);
          }
      }
    }
  }
  return [...new Set(wrong)];
}

/** What goes with the game: without what is wrong. */
export const bound = (all = pages()) =>
  all.map(({ wrong: _, ...page }) => page);
const VIRTUAL = "virtual:cartilla";
/** For Vite: `import { GROUPS, PAGES } from "virtual:cartilla"`. */
export const cartilla = () => ({
  name: "cartilla",
  resolveId: (id) => (id === VIRTUAL ? `\0${VIRTUAL}` : undefined),
  load(id) {
    if (id !== `\0${VIRTUAL}`) return;
    for (const name of readdirSync(FOLDER))
      this.addWatchFile?.(fileURLToPath(new URL(name, FOLDER)));
    return `export const GROUPS = ${JSON.stringify(GROUPS)};\nexport const PAGES = ${JSON.stringify(bound())};`;
  },
});

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { rulebook } = await import("../src/game.js"),
    rule = rulebook(
      new WebAssembly.Module(readFileSync(new URL("reglas/engine.wasm", ROOT))),
    ),
    asked = process.argv.slice(2).map((path) => basename(path, ".md")),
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
  const wrong = faults(all, rule).filter(
    (w) => !asked.length || asked.some((id) => w.startsWith(`${id}.md`)),
  );
  console.log(
    wrong.length
      ? `\nPara corregir:\n${wrong.map((w) => `  ${w}`).join("\n")}`
      : `\nEstá bien${asked.length ? "" : `: ${all.length} páginas`}.`,
  );
  process.exitCode = wrong.length ? 1 : 0;
}
