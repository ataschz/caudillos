// The Cartilla for whoever has no game open: a page at /cartilla and one for
// each of docs/cartilla, written when the site is built, with the numbers that
// the rules give at that moment. They only know the rules, never a player.
//
// What begins later in the season is not in them. It waits in files of its own,
// and the page (lector.js) asks for them once that day came in the world that is
// being read.
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import { reader } from "../src/hojas.js";
import { cover } from "../src/indice.js";
import { bound, constant, GROUPS } from "../tools/cartilla.mjs";

const TITLE = "Cartilla del caudillo",
  SAYS =
    "Cómo funciona todo en Caudillos: obras, tropa, gente, guerra, ciudades y cómo hacer cada cosa, con los números del juego.";
const at = (path) => new URL(path, import.meta.url);

/** The worlds that there are, or that have a date. */
export function worlds(
  settings = readFileSync(at("../../servidor/wrangler.jsonc"), "utf8"),
) {
  const double = Date.parse(
    /"DOMINIOS_DOBLE":\s*"([^"]*)"/.exec(settings)?.[1] ?? "",
  );
  const DAY = constant("servidor/mundos", "DAY"),
    rest = constant("servidor/mundos", "REST") / DAY;
  return [
    {
      name: "Mundo 1",
      pace: 1,
      since: constant("servidor/mundos", "FIRST_MAY"),
    },
    ...(double ? [{ name: "Mundo 2", pace: 2, since: double }] : []),
  ].map((w) => ({ ...w, rest }));
}
const quoted = (text) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");

/** Everything to publish: the pages, and what each one will be later on. */
export function leaves({
  pages = bound(),
  places = worlds(),
  rule = rulebook(
    new WebAssembly.Module(readFileSync(at("../../reglas/engine.wasm"))),
  ),
} = {}) {
  const paces = places.map((w) => w.pace),
    on = (day) => reader({ pages, rule, paces, day }),
    first = on(0);
  const days = [
    ...new Set(
      pages
        .flatMap((p) => [
          p.desde,
          ...p.sections.flatMap((s) => s.parts.map((part) => part.when)),
        ])
        .filter(Boolean)
        .map(first.count)
        .filter((day) => day > 0),
    ),
  ].sort((a, b) => a - b);
  /** What something is at first, and each of the days when it changes. */
  const along = (make) => {
    const now = make(first);
    let last = now;
    return {
      now,
      later: days.flatMap((day) => {
        const then = make(on(day));
        if (then === last) return [];
        last = then;
        return [[day, then]];
      }),
    };
  };
  const times = `<p class="tiempos">Los tiempos son los de <span data-mundo>${places[0].name}</span>.</p>`;
  const index = {
    path: "/cartilla",
    page: "",
    title: `${TITLE} · Caudillos`,
    says: SAYS,
    head: `<h1>${TITLE}</h1><p>Cómo funciona todo, con los números del juego.</p>`,
    body: along(
      (book) => `<div class="indice">${cover(book, GROUPS)}</div>${times}`,
    ),
  };
  const each = pages.map((page) => {
    const begun = !!first.page(page.id);
    return {
      path: `/cartilla/${page.id}`,
      page: page.id,
      hidden: !begun,
      title: begun
        ? `${page.titulo} · Cartilla de Caudillos`
        : `${TITLE} · Caudillos`,
      says: begun ? page.resumen : SAYS,
      head: begun
        ? `<h1>${page.titulo}</h1><p>${page.resumen}</p>`
        : `<h1>${TITLE}</h1>`,
      body: along((book) =>
        book.page(page.id)
          ? `${begun ? "" : `<h2>${page.titulo}</h2>`}${book.body(page)}${times}`
          : "<p>Esta página todavía no llegó a este mundo. Volvé más adelante.</p>",
      ),
    };
  });
  return {
    pages: [index, ...each],
    search: along((book) => JSON.stringify(book.entries())),
    worlds: places.map((w) => ({ ...w, long: rule(73) })),
  };
}

/** One of them, over the page that they all share. `keep` puts a file in the
 * site and says where it is. */
export function dressed(template, leaf, { search, worlds: places }, keep) {
  const later = (list, kind) =>
    list.map(([day, text]) => [day, keep(text, kind)]);
  const data = {
    dias: later(leaf.body.later, "html"),
    mundos: places,
    ...(leaf.page
      ? {}
      : {
          buscar: [
            [0, keep(search.now, "json")],
            ...later(search.later, "json"),
          ],
        }),
  };
  const nav = leaf.page
    ? `<nav aria-label="Cartilla"><a href="/cartilla">Índice</a><button type="button" data-copia hidden>Copiar enlace</button><a href="/login?cartilla=${leaf.page}">Abrir en el juego</a></nav>`
    : `<input type="search" placeholder="¿Qué querés saber?" aria-label="Buscar en la cartilla" autocomplete="off" hidden><div class="hallado" aria-live="polite"></div>`;
  const parts = {
    cabeza: leaf.head,
    camino: leaf.path,
    cuerpo: `<div class="hojas" data-cartilla-datos="${quoted(JSON.stringify(data))}"><fieldset class="mundos" hidden><legend>Los tiempos de</legend></fieldset>${nav}<div class="lectura">${leaf.body.now}</div></div>`,
    pagina: leaf.page,
    resumen: quoted(leaf.says),
    robots: leaf.hidden ? '<meta name="robots" content="noindex" />' : "",
    titulo: quoted(leaf.title),
  };
  return template.replace(
    /<!--\[\[(\w+)\]\]-->|\[\[(\w+)\]\]/g,
    (_, a, b) => parts[a ?? b],
  );
}

/** For Vite: fills cartilla.html, once its styles are inside. */
export const library = () => ({
  name: "cartilla-publica",
  enforce: "post",
  generateBundle(_, bundle) {
    const template = bundle["cartilla.html"].source,
      all = leaves();
    delete bundle["cartilla.html"];
    const keep = (source, kind) =>
      `/${this.getFileName(this.emitFile({ type: "asset", name: `cartilla.${kind}`, source }))}`;
    for (const leaf of all.pages)
      this.emitFile({
        type: "asset",
        fileName: `${leaf.path.slice(1)}.html`,
        source: dressed(template, leaf, all, keep),
      });
  },
});
