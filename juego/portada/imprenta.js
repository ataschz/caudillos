// How a public page of the Cartilla is written. Whoever builds the site uses it
// for what can be read today (cartilla.js), and the server for what has begun
// since then (servidor/src/cartilla.ts). So nothing here reads a file.
import { arrived, begun, reader, together } from "../src/hojas.js";
import { cover } from "../src/indice.js";

const TITLE = "Cartilla del caudillo",
  SAYS =
    "Cómo funciona todo en Caudillos: obras, tropa, gente, guerra, ciudades y cómo hacer cada cosa, con los números del juego.";
const quoted = (text) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
/** What waits for the revision goes along, hidden or with its sign: the page may
 * be read when that has changed (lector.js). Nobody knows that the rules count
 * until somebody says so. */
const bookOf = ({ pages, places, rule, stage = "no" }) =>
  reader({
    both: true,
    outside: true,
    paces: places.map((w) => w.pace),
    pages,
    rule,
    stage,
  });

/** One page of a book, or its cover if `id` is empty. */
function leafOf(book, id, { groups, places }) {
  const page = id && book.page(id),
    times = `<p class="tiempos">Los tiempos son los de <span data-mundo>${places[0].name}</span>.</p><p class="tiempos">La historia de esta temporada la cuenta la Crónica, adentro del juego. <a href="/login?cronica">Leer la Crónica</a></p>`;
  return page
    ? {
        path: `/cartilla/${id}`,
        page: id,
        title: `${page.titulo} · Cartilla de Caudillos`,
        says: page.resumen,
        head: `<h1>${page.titulo}</h1><p>${page.resumen}</p>`,
        body: `${book.body(page)}${times}`,
      }
    : {
        path: "/cartilla",
        page: "",
        title: `${TITLE} · Caudillos`,
        says: SAYS,
        head: `<h1>${TITLE}</h1><p>Cómo funciona todo, con los números del juego.</p>`,
        body: `<div class="indice">${cover(book, groups)}</div>${times}`,
      };
}
/** The cover and every page. */
export function printed(on) {
  const book = bookOf(on);
  return {
    leaves: ["", ...on.pages.map((p) => p.id)].map((id) =>
      leafOf(book, id, on),
    ),
    search: JSON.stringify(book.entries()),
  };
}

/** One of them, over the page that they all share (cartilla.html). `more` says
 * whether the server may have something else, and `file` where the search is. */
export function dressed(template, leaf, { file, more, places }) {
  const data = {
    ...(leaf.page ? {} : { buscar: file }),
    mas: more,
    mundos: places,
  };
  const nav = leaf.page
    ? `<nav aria-label="Cartilla"><a href="/cartilla">Índice</a><button type="button" data-copia hidden>Copiar enlace</button><a href="/login?cartilla=${leaf.page}">Abrir en el juego</a></nav>`
    : `<input type="search" placeholder="¿Qué querés saber?" aria-label="Buscar en la cartilla" autocomplete="off" hidden><div class="hallado" aria-live="polite"></div>`;
  const parts = {
    cabeza: leaf.head,
    camino: leaf.path,
    cuerpo: `<div class="hojas" data-cartilla-datos="${quoted(JSON.stringify(data))}"><fieldset class="mundos" hidden><legend>Los tiempos de</legend></fieldset>${nav}<div class="lectura">${leaf.body}</div></div>`,
    pagina: leaf.page,
    resumen: quoted(leaf.says),
    titulo: quoted(leaf.title),
  };
  return template.replace(
    /<!--\[\[(\w+)\]\]-->|\[\[(\w+)\]\]/g,
    (_, a, b) => parts[a ?? b],
  );
}

// What begins later ----------------------------------------------------------------
/** What has begun in a world that goes through that `day` of its season, and is
 * not in what anybody has. */
export const since = ({ pages, rule }, day) => {
  const { count } = reader({ pages: [], rule });
  return arrived(pages, (when) => count(when) <= day);
};
/** What the server answers about a world: its new pages for the game, or how a
 * page or the search is there. Nothing at all if it is as anybody has it, and
 * it says the same of what has not begun and of what does not exist. */
export function news(on, day, { page = "", want }) {
  const late = since(on, day);
  if (!late.length) return null;
  if (want === "hojas") return JSON.stringify(late);
  const book = bookOf({
    ...on,
    pages: together(
      begun(on.pages, () => false),
      late,
    ),
  });
  if (want === "buscar") return JSON.stringify(book.entries());
  // The cover only says which pages, recipes and words there are.
  const open = new Map(
      begun(on.pages, () => false).map(({ id, recipes, words }) => [
        id,
        recipes.length + words.length,
      ]),
    ),
    told = ({ id, recipes, words }) =>
      open.get(id) === recipes.length + words.length;
  return (page ? late.some(({ id }) => id === page) : !late.every(told))
    ? leafOf(book, page, on).body
    : null;
}
/** A page that had to wait, once it has begun in one of the worlds: nobody
 * wrote it when the site was built. `days` are the ones of each world. */
export function latePage(template, on, days, id) {
  for (const day of days) {
    const late = since(on, day);
    if (late.some((p) => p.id === id)) {
      const pages = together(
        begun(on.pages, () => false),
        late,
      );
      return dressed(template, leafOf(bookOf({ ...on, pages }), id, on), {
        more: true,
        places: on.places,
      });
    }
  }
  return null;
}
