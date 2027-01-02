// The cover of the Cartilla, the same in the game and in its public pages: what
// there is, in folds, so that on a phone it is read at a glance.
import { safe } from "./game.js";

const link = (id, text) =>
  `<a href="/cartilla/${id}" data-cartilla="${id}">${text}</a>`;
const entry = (page) =>
  `<li>${link(page.id, `<b>${page.titulo}</b><small>${page.resumen}</small>`)}</li>`;
const fold = (name, inside, id) =>
  `<details class="tuck"${id ? ` id="${id}"` : ""}><summary>${name}</summary>${inside}</details>`;

/** What a search gives. */
export const hits = (found) =>
  found.length
    ? `<ul class="temas">${found.slice(0, 12).map(entry).join("")}</ul>`
    : "<p>No hay nada con esas palabras. Probá con una sola.</p>";

/** `late` says what goes where a page has not come yet. */
export function cover(book, groups, late = () => "") {
  const recipes = book.recipes(),
    words = book.words();
  const themes = groups
    .map(([id, name]) => {
      const pages = book.list(id);
      if (!pages.length) return late(id);
      const list = `<ul class="temas">${pages.map(entry).join("")}</ul>`;
      // The trees are where somebody who knows nothing begins.
      return id === "arboles"
        ? `<section><h2>${name}</h2>${list}</section>`
        : fold(name, list, id);
    })
    .join("");
  const how = groups
    .map(([id, name]) => {
      const own = recipes.filter(({ page }) => page.grupo === id);
      return own.length
        ? `<h3>${name}</h3><ul>${own.map((r) => `<li>${link(`${r.page.id}#${r.id}`, safe(r.title))}</li>`).join("")}</ul>`
        : "";
    })
    .join("");
  const glossary = words
    .map(
      (w) =>
        `<dt>${safe(w.word)}</dt><dd>${w.html} ${link(w.page.id, "Ver más")}</dd>`,
    )
    .join("");
  return `${themes}${fold("Cómo hago…", `<div class="recetas">${how}</div>`, "como")}${fold("Palabras", `<dl>${glossary}</dl>`, "palabras")}`;
}
