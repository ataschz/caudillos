// The cover of the Cartilla, the same in the game and in its public pages: what
// there is, in folds, so that on a phone it is read at a glance.
import { safe } from "./game.js";
import { badge, marked } from "./rige.js";

const link = (id, text) =>
  `<a href="/cartilla/${id}" data-cartilla="${id}">${text}</a>`;
const entry = (page) =>
  `<li>${link(page.id, `<b>${page.titulo}</b><small>${page.resumen}</small>${badge(page.rige)}`)}</li>`;
const fold = (name, inside, id) =>
  `<details class="tuck"${id ? ` id="${id}"` : ""}><summary>${name}</summary>${inside}</details>`;

/** One that waits alone, in a page that counts, is not there until then. */
const how = ({ id, mark, page, title }) =>
  `<li${mark ? marked(...mark) : ""}>${link(`${page.id}#${id}`, `${safe(title)}${badge(page.rige)}`)}</li>`;

/** What a search gives. */
export const hits = (found) =>
  found.length
    ? `<ul class="temas">${found.slice(0, 12).map(entry).join("")}</ul>`
    : "<p>No hay nada con esas palabras. Probá con una sola.</p>";

export function cover(book, groups) {
  const recipes = book.recipes(),
    words = book.words();
  const themes = groups
    .map(([id, name]) => {
      const pages = book.list(id);
      if (!pages.length) return "";
      const list = `<ul class="temas">${pages.map(entry).join("")}</ul>`;
      // The trees are where somebody who knows nothing begins.
      return id === "arboles"
        ? `<section><h2>${name}</h2>${list}</section>`
        : fold(name, list, id);
    })
    .join("");
  const steps = groups
    .map(([id, name]) => {
      const own = recipes.filter(({ page }) => page.grupo === id);
      return own.length
        ? `<h3>${name}</h3><ul>${own.map(how).join("")}</ul>`
        : "";
    })
    .join("");
  const glossary = words
    .map(
      (w) =>
        `<dt>${safe(w.word)}</dt><dd>${w.html} ${link(w.page.id, "Ver más")}${badge(w.page.rige)}</dd>`,
    )
    .join("");
  return book.shown(
    `${themes}${fold("Cómo hago…", `<div class="recetas">${steps}</div>`, "como")}${fold("Palabras", `<dl>${glossary}</dl>`, "palabras")}`,
  );
}
