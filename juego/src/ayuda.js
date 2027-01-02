// The short answers to what people ask the most, each one on the screen where
// the question comes up. They are folded behind a question, and every number in
// them is asked of the rules. `body` is html.

/** A «?» that opens a page of the Cartilla, or the words that are given. Any link
 * to it opens over the game: src/cartilla.js sees to that. */
export const bookLink = (page, words) =>
  `<a class="${words ? "more" : "book"}" href="/cartilla${page && `/${page}`}" data-cartilla="${page}"${words ? "" : ' aria-label="Qué dice la cartilla"'}>${words ?? "?"}</a>`;

/** The page about each work, by its number in reglas/lugares.js. */
export const PAGE_OF = {
  ...{ 0: "arbol-obras", 1: "campo", 2: "campo", 3: "minas", 4: "minas" },
  ...{ 5: "galpon", 6: "gente", 7: "tropa", 8: "mapa", 9: "mercado" },
  ...{ 10: "campo", 11: "chasquis", 12: "herreria", 13: "hospital" },
  ...{ 14: "canones", 20: "establo", 21: "zanja", 22: "obras-mayores" },
};

/** A question that opens its answer, with the page that says more. On the board,
 * `key` is what keeps it open when the board is drawn again: the draft
 * remembers it. */
export const ask = (question, body, { key, draft, page } = {}) =>
  `<details class="tuck ask"${key ? ` data-fold="${key}"` : ""}${key && draft?.[key] ? " open" : ""}><summary>${question}</summary><div>${body}${page ? `<p>${bookLink(page, "Más en la cartilla")}</p>` : ""}</div></details>`;

/** Lines that begin with what each one is about. */
export const points = (rows) =>
  `<ul>${rows
    .filter(Boolean)
    .map(([name, text]) => `<li><b>${name}.</b> ${text}</li>`)
    .join("")}</ul>`;
