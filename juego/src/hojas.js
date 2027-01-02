// The pages of the Cartilla, turned into what is read. They come from
// docs/cartilla, already as html (tools/cartilla.mjs), with every number still
// between braces: here the rules are asked for it. So the book cannot say a
// number that the game does not use. How a page is written: docs/cartilla/LEEME.md.
import { NAMED } from "../../reglas/unidades.js";
import { safe } from "./game.js";
import { marked, ruled, visible, waiting } from "./rige.js";
import { OWN, WORKS } from "./situacion.js";

const TROOPS = { lancero: 2, fusilero: 3, canon: 3.5, jinete: 4 };
const GOODS = { alimento: 0, madera: 1, oro: 2, piedra: 3, cueros: 4 };
const GENEROS = {
  ...{ tabaco: 0, aguardiente: 1, yerba: 2, coca: 3, tejidos: 4, tasajo: 5 },
  efectos: 6,
};
export const WARES = Object.keys(GOODS);
const NAMES = {
  ...Object.fromEntries(Object.entries(WORKS).map(([name, [n]]) => [name, n])),
  ...TROOPS,
  ...GOODS,
  ...GENEROS,
};
/** Other screens that a button may open, and what it says. */
export const DOORS = {
  mapa: "Ir al mapa",
  pueblo: "Ir al pueblo",
  charla: "Ir a la charla",
  marcador: "Ver el marcador",
  caudillo: "Ver a tu caudillo",
  cronica: "Leer la Crónica",
  menu: "Abrir el menú",
  practica: "Practicar una batalla",
};
/** What is done before having a town: for whoever plays and has none. */
export const LANDING = {
  faccion: "Elegir la facción",
  fundar: "Ir a fundar",
};
/** What is done without coming in: a link for whoever reads out of the game. */
export const OUTSIDE = {
  recuperar: ["Recuperar mi cuenta", "/login#recuperar"],
};
const to = (the) => (the.startsWith("el ") ? `al ${the.slice(3)}` : `a ${the}`);
const bare = (the) => the.replace(/^\S+ /, "");

export const WORDS =
  "cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte".split(
    " ",
  );
const number = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 });
const little = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 });
/** With tenths, or hundredths for what is less than one. */
export const figure = (n) =>
  (Math.abs(n) < 1 ? little : number).format(
    Math.abs(n) >= 1000 ? Math.round(n) : n,
  );
const and = (list) =>
  list.length < 2
    ? list.join("")
    : `${list.slice(0, -1).join(", ")} y ${list.at(-1)}`;
const upper = (text) => text[0].toUpperCase() + text.slice(1);

// Counting --------------------------------------------------------------------
const TOKEN = /\s*(?:(\d+(?:\.\d+)?)|([a-zñ_]\w*)|(.))/giuy;
/** The sum that somebody wrote, as a function of what its names mean. */
export function parse(text) {
  const all = [];
  TOKEN.lastIndex = 0;
  for (let m; TOKEN.lastIndex < text.length && (m = TOKEN.exec(text));)
    if (m[1]) all.push({ n: Number(m[1]) });
    else if (m[2]) all.push({ name: m[2] });
    else if (m[3].trim()) all.push({ sign: m[3] });
  let at = 0;
  const is = (sign) => all[at]?.sign === sign && ++at > 0,
    wrong = () => {
      throw new Error(`No se entiende la cuenta «${text.trim()}»`);
    };
  function atom() {
    const next = all[at++];
    if (!next) return wrong();
    if ("n" in next) return () => next.n;
    if (next.sign === "-") {
      const of = atom();
      return (on) => -of(on);
    }
    if (next.sign === "(") {
      const of = sum();
      return is(")") ? of : wrong();
    }
    if (!next.name) return wrong();
    if (!is("(")) return (on) => on.value(next.name);
    const given = [];
    if (!is(")")) {
      do given.push(sum());
      while (is(","));
      if (!is(")")) wrong();
    }
    return (on) => on.call(next.name, ...given.map((of) => of(on)));
  }
  const chain = (one, signs) => () => {
    let left = one();
    for (let s; (s = signs.find(([sign]) => is(sign)));) {
      const [a, b] = [left, one()];
      left = (on) => s[1](a(on), b(on));
    }
    return left;
  };
  const product = chain(atom, [
      ["*", (a, b) => a * b],
      ["/", (a, b) => a / b],
    ]),
    sum = chain(product, [
      ["+", (a, b) => a + b],
      ["-", (a, b) => a - b],
    ]);
  const of = sum();
  return at === all.length ? of : wrong();
}

// Saying ----------------------------------------------------------------------
const UNITS = [
  [86400, "día", "días"],
  [3600, "hora", "horas"],
  [60, "minuto", "minutos"],
  [1, "segundo", "segundos"],
];
const units = (n, [, one, more]) => `${figure(n)} ${n === 1 ? one : more}`;
/** A stretch of time in its two largest units, from `top` down. */
export function lasting(seconds, top = 86400) {
  const left = Math.round(seconds),
    k = Math.max(
      UNITS.findIndex(([size]) => size <= top && size <= left),
      0,
    ),
    unit = left ? UNITS[k] : UNITS.at(-1),
    whole = Math.floor(left / unit[0]),
    rest = left - whole * unit[0],
    next = UNITS[k + 1],
    more = next ? Math.round(rest / next[0]) : 0;
  // Nobody needs the seconds of half an hour.
  if (whole > 9 && unit[0] === 60)
    return units(Math.round(left / unit[0]), unit);
  if (next && more * next[0] === unit[0]) return units(whole + 1, unit);
  return more
    ? `${units(whole, unit)} y ${units(more, next)}`
    : units(whole, unit);
}
/** Hours stay hours for three days, as the game counts them. */
const TIMES = {
  // What the server counts in, for the numbers that are taken from its code.
  ms: [0.001, (s) => lasting(s, s > 72 * 3600 ? 86400 : 3600)],
  segundos: [1, (s) => lasting(s)],
  minutos: [60, (s) => lasting(s)],
  horas: [3600, (s) => lasting(s, s > 72 * 3600 ? 86400 : 3600)],
  dias: [86400, (s) => lasting(s)],
};
const PARTS = [
  [1 / 2, "la mitad"],
  [1 / 3, "un tercio"],
  [2 / 3, "dos tercios"],
  [1 / 4, "la cuarta parte"],
  [3 / 4, "tres cuartos"],
  [1 / 5, "la quinta parte"],
];
const percent = (v) => `${figure(Math.round(v * 1000) / 10)}\u00a0%`;
const SAYS = {
  "%": percent,
  parte: (v) =>
    PARTS.find(([n]) => Math.abs(n - v) < 0.001)?.[1] ?? `el ${percent(v)}`,
  veces: (v) =>
    ({ 2: "el doble", 3: "el triple" })[v] ?? `${WORDS[v] ?? figure(v)} veces`,
  letras: (v) => WORDS[v] ?? figure(v),
  cuantos: (v) => (v ? figure(v) : "ninguno"),
};
export const FORMATS = [...Object.keys(TIMES), ...Object.keys(SAYS)];
/** What is given, eaten or paid by the hour or by the day. A faster world goes
 * through more of its hours in one of ours, so there it is more. What goes by
 * our clock in all of them, like a siege, is "por hora fija". */
export const RATE = /(?:^|\s+)por (?:hora(?: fija)?|d[ií]a)$/;

const plain = (html) =>
  html
    .replace(/<svg[^]*?<\/svg>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ ([.,:;)])/g, "$1")
    .trim();
/** Without accents nor capitals, so that nobody has to write them. */
export const loose = (text) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** The pages with what has already begun, without a trace of the rest: neither
 * that there is something more nor when. `reached` says it of each moment. */
export function begun(pages, reached) {
  const here = (list) =>
    list
      .filter(
        ({ until, when }) =>
          (!when || reached(when)) && !(until && reached(until)),
      )
      .map(({ until: _, when: __, ...rest }) => rest);
  return pages
    .filter(({ desde }) => !desde || reached(desde))
    .map(({ desde: _, ...page }) => ({
      ...page,
      recipes: here(page.recipes),
      words: here(page.words),
      sections: page.sections
        .map((s) => ({ ...s, parts: here(s.parts) }))
        .filter((s) => s.parts.length),
    }));
}
/** Whether a page keeps something for later, or has something that ends. */
export const waits = ({ desde, sections }) =>
  !!desde || sections.some((s) => s.parts.some((p) => p.when || p.until));

/** Of what waits, what has already begun: only the pages that are not the same
 * as the ones that anybody has. */
export function arrived(pages, reached) {
  const late = pages.filter(waits),
    before = new Map(begun(late, () => false).map((p) => [p.id, p]));
  return begun(late, reached).filter(
    (p) => JSON.stringify(p) !== JSON.stringify(before.get(p.id)),
  );
}
/** The pages that anybody has and the ones that arrived, in their order. */
export const together = (open, late) =>
  late.length
    ? [
        ...open.filter((p) => !late.some(({ id }) => id === p.id)),
        ...late,
      ].sort(
        (a, b) => a.orden - b.orden || a.titulo.localeCompare(b.titulo, "es"),
      )
    : open;

const MARK = /\{([^{}]+)\}/g;
/** `pages` are the ones of the book, and `rule` answers with the numbers.
 * `paces` are how fast the worlds go: with more than one, what depends on it
 * keeps how it is in each of them. `mine` is the town of whoever reads, if they
 * are playing: see situacion.js. Without one, `homeless` says that they play and
 * have to found it, and `outside` that they are not in the game. All that is in the pages is read, so what has
 * not begun yet must not be in them: see `begun`. `stage` is how far the revision
 * got (rige.js): what is not for it is left out, or only hidden with `both`, for
 * a page that may be open when that changes. */
export function reader({
  both = false,
  homeless = false,
  mine = null,
  outside = false,
  paces = [1],
  pages,
  rule,
  stage = "abierta",
}) {
  const shown = (html) =>
    both ? ruled(html, stage) : visible(ruled(html, stage));
  const own = {
    ...Object.fromEntries(OWN.map((name) => [name, ""])),
    ...{ faccion: -1, habilidad: -1, negocios: 0 },
    ...mine?.values,
  };
  const on = {
    value(name) {
      const v = own[name] ?? NAMES[name];
      if (v === undefined) throw new Error(`No se conoce «${name}»`);
      return v;
    },
    call(name, ...of) {
      if (name === "regla") return rule(...of);
      if (name === "nivel") return mine ? mine.level(of[0]) : 1;
      if (name === "centro") return mine ? mine.center(of[0]) : 1;
      if (name === "entero") return Math.floor(of[0] + 1e-9);
      if (name === "min") return Math.min(...of);
      if (name === "max") return Math.max(...of);
      if (name === "redondo") return Math.round(of[0]);
      if (name === "precio") return price(...of);
      throw new Error(`No se conoce «${name}()»`);
    },
  };
  /** What a work costs at a level, or a soldier, who has none. Those come from no
   * land in particular: without a place, horses cost what they do anywhere. The
   * server charges by other prices from the revision on, so both are written. */
  function price(what, level) {
    const say = (cost) =>
      and(
        WARES.map((name, r) => [cost(r), name])
          .filter(([n]) => n > 0)
          .map(([n, name]) => `${figure(n)} de ${name}`),
      );
    if (level) return say((r) => rule(1, what, level, r));
    const now = say((r) => rule(673, what, r, own.faccion, -1, -1)),
      // The units have no older price: there were none.
      before = what < NAMED && say((r) => rule(8, what, r, own.faccion));
    return !before || before === now
      ? now
      : `<span${marked("hasta", "revision")}>${before}</span><span${marked("rige", "revision")}>${now}</span>`;
  }
  const count = (text) => parse(text)(on);

  /** "mercado en nivel 4", and how far whoever reads is from it. */
  function asks(text, first) {
    const [, name, rest] = /^(\S+)\s+([^]+)$/.exec(text) ?? [],
      work = WORKS[name];
    if (!work) throw new Error(`No se sabe qué pide «${text}»`);
    const level = count(rest),
      said = bare(work[1]),
      html = `<span class="pide">${first ? upper(said) : said} en nivel ${figure(level)}</span>`;
    if (!mine) return html;
    const has = mine.level(work[0]);
    return `${html} <em class="${has >= level ? "si" : "no"}">${has >= level ? "ya lo tenés" : has ? `tenés ${figure(has)}` : "te falta"}</em>`;
  }
  function door(name) {
    const button = (says) =>
      `<button type="button" class="ir" data-ir="${name}">${says}</button>`;
    if (LANDING[name]) return homeless ? button(LANDING[name]) : "";
    if (OUTSIDE[name]) {
      const [says, to] = OUTSIDE[name];
      return outside ? `<a class="ir" href="${to}">${says}</a>` : "";
    }
    const says =
      DOORS[name] ?? (WORKS[name] && upper(`ir ${to(WORKS[name][1])}`));
    if (!says) throw new Error(`No se sabe cómo ir a «${name}»`);
    return mine ? button(says) : "";
  }
  function say(inside) {
    const text = inside.trim(),
      order = /^(fijo|[Pp]ide|ir)\s+([^]+)$/.exec(text);
    if (order?.[1] === "fijo") return order[2];
    if (order?.[1] === "ir") return door(order[2].trim());
    if (order) return asks(order[2], order[1] === "Pide");
    const cut = text.lastIndexOf("|"),
      value = count(cut < 0 ? text : text.slice(0, cut)),
      how = cut < 0 ? "" : text.slice(cut + 1).trim();
    if (typeof value === "string") return value;
    if (!Number.isFinite(value)) throw new Error(`«${text}» no da un número`);
    const [unit, fixed] = how.split(/\s+/),
      time = TIMES[unit];
    if (time) {
      const at = (pace) => time[1]((value * time[0]) / (fixed ? 1 : pace));
      return fixed ? at(1) : paced(at);
    }
    const word = how.replace(RATE, ""),
      as = word ? SAYS[word] : figure;
    if (!as) throw new Error(`No se sabe decir un número como «${how}»`);
    return RATE.test(how) && !how.endsWith("fija")
      ? paced((pace) => as(value * pace))
      : as(value);
  }
  /** The same thing in each world, if it is not the same in all of them. */
  const paced = (at) =>
    paces.length > 1
      ? `<span class="plazo" ${paces.map((p) => `data-x${p}="${at(p)}"`).join(" ")}>${at(paces[0])}</span>`
      : at(paces[0]);
  /** One wrong number does not take the whole page away: the tests are who see
   * that there is none (tools/cartilla.mjs). */
  const fill = (html) =>
    html.replace(MARK, (_, inside) => {
      try {
        return say(inside);
      } catch {
        return "…";
      }
    });

  function part(piece) {
    if (!piece.mine) return fill(piece.html);
    const said = mine ? fill(piece.html) : "";
    // Of what the world has not begun yet there is nothing to say.
    return plain(said)
      ? `<aside class="tuyo"><b>Lo tuyo${mine.town ? `, en ${safe(mine.town)}` : ""}</b>${said}</aside>`
      : "";
  }
  function body(page) {
    // Whoever opens a tree comes for the tree.
    const tree = page.grupo === "arboles",
      last = ({ name }) => (tree && name === "Cómo hago" ? 1 : 0);
    const sheet = [...page.sections]
      .sort((a, b) => last(a) - last(b))
      .map(({ name, parts }) => {
        const inside = parts.map(part).join("");
        if (!inside) return "";
        return name === "De dónde sale"
          ? `<details class="tuck ask fuente"><summary>${name}</summary><div>${inside}</div></details>`
          : `<section><h2>${tree && name === "Números" ? "El árbol" : name}</h2>${inside}</section>`;
      })
      .join("");
    return shown((page.rige ? waiting(page.rige) : "") + sheet);
  }
  const text = (page) => plain(visible(body(page)));
  return {
    body,
    count,
    fill,
    say,
    shown,
    text,
    /** All of them, or only those of a group. */
    list: (group) => pages.filter((p) => !group || p.grupo === group),
    page: (id) => pages.find((p) => p.id === id),
    /** Every recipe, with the page where it is. */
    recipes: () =>
      pages.flatMap((page) => page.recipes.map((r) => ({ ...r, page }))),
    /** The glossary, in order. */
    words: () =>
      pages
        .flatMap((page) =>
          page.words.map((w) => ({ ...w, html: fill(w.html), page })),
        )
        .sort((a, b) => a.word.localeCompare(b.word, "es")),
    /** What `search` looks at. */
    entries: () =>
      pages.map((p) => ({
        id: p.id,
        titulo: p.titulo,
        resumen: p.resumen,
        buscar: [p.buscar, ...p.recipes.map((r) => r.title)].join(" "),
        texto: text(p),
        rige: p.rige,
      })),
  };
}

/** The pages where all the words are, the ones that are about them first. */
export function search(entries, asked) {
  const words = loose(asked)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
  if (!words.length) return [];
  const score = (e) => {
    let all = 0;
    for (const word of words) {
      // "jinetes" also finds the page that says "jinete".
      const stem = word.length > 4 ? word.replace(/(es|s)$/, "") : word,
        at = new RegExp(`(^|[^\\p{L}\\p{N}])${stem}`, "u"),
        found = [
          [e.titulo, 12],
          [e.buscar, 6],
          [e.resumen, 4],
          [e.texto, 1],
        ].reduce(
          (n, [where, worth]) => n + (at.test(loose(where)) ? worth : 0),
          0,
        );
      if (!found) return 0;
      all += found;
    }
    return all;
  };
  return entries
    .map((e) => [score(e), e])
    .filter(([n]) => n)
    .sort(([a], [b]) => b - a)
    .map(([, e]) => e);
}
