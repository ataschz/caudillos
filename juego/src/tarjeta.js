// A small card in the corner of the town and the map, for whatever is worth
// telling players without stopping them. It never leaves the game.
import { ChevronRight, ExternalLink, Megaphone, Minus, X } from "lucide";
import { DISCORD } from "./accounts.js";

/** Newest first. Each id is used once: it is what the browser remembers.
 * `action` is optional: `href` opens a page outside the game in another tab,
 * and `open` something of the game, by the name it has in main.js. */
export const NOTICES = [
  {
    id: "instalar",
    title: "Instalá el juego",
    text: "Se abre desde su ícono, sin las pestañas del navegador.",
    action: { label: "Instalar", open: "instalar" },
  },
  {
    id: "invitar",
    title: "Traé a tus amigos",
    text: "Con tu link arrancan en tu facción y cerca de tu pueblo.",
    action: { label: "Invitar", open: "invitar" },
  },
  {
    id: "celular",
    title: "Avisos en el celular",
    text: "Enterate cuando te atacan, termina una obra o se llena el galpón.",
    action: { label: "Elegir los avisos", open: "celular" },
  },
  {
    id: "discord",
    title: "Sumate al Discord",
    text: "Armá alianzas, avisá errores y proponé ideas.",
    action: {
      label: "Entrar al Discord",
      href: DISCORD,
    },
  },
];

const KEY = "caudillos-avisos",
  CLOSED = "cerrado",
  SMALL = "chico";
/** What was done with each notice: closed, made small or nothing yet. */
export function recall(store) {
  try {
    const kept = JSON.parse(store().getItem(KEY));
    return Object.fromEntries(
      Object.entries(kept ?? {}).filter(([, v]) => v === CLOSED || v === SMALL),
    );
  } catch {
    return {};
  }
}
/** A browser that cannot remember only forgets when the page is left. */
function keep(store, marks) {
  try {
    store().setItem(KEY, JSON.stringify(marks));
  } catch {}
  return marks;
}
/** The ones still to be shown, newest first. */
export const standing = (notices, marks) =>
  notices.filter((n) => marks[n.id] !== CLOSED);
/** Small only while there is nothing that arrived after making it so. */
export const tucked = (notices, marks) =>
  standing(notices, marks).every((n) => marks[n.id] === SMALL);
/** On a phone the open card would cover the town, so there it opens only when it
 * is tapped, however new the notice is. */
export const folded = (notices, marks, { phone, opened }) =>
  phone ? !opened : tucked(notices, marks);
export const close = (id, marks, store) =>
  keep(store, { ...marks, [id]: CLOSED });
/** Makes the card small, or big again, with everything it has. */
export function shrink(small, notices, marks, store) {
  const next = { ...marks };
  for (const { id } of standing(notices, marks))
    if (small) next[id] = SMALL;
    else delete next[id];
  return keep(store, next);
}

/** Puts the card next to the board. `doors` are the things of the game that a
 * notice can open, and `fits` tells the ones that are of use in this browser.
 * The styles decide where it goes and when it is in the way. Gives back how to
 * draw it again when that changes. */
export function noticeCard({
  icon,
  doors = {},
  fits = () => true,
  notices: all = NOTICES,
  store = () => localStorage,
}) {
  const board = document.querySelector("#board"),
    card = document.createElement("aside");
  // Where the board is a sheet and the card rests on it, as in the styles.
  const upright = matchMedia("(max-width: 860px) and (orientation: portrait)");
  let marks = recall(store),
    notices = all.filter(fits),
    opened = false, // tapped on this phone, since the page was loaded
    at = 0;
  card.id = "tarjeta";
  card.setAttribute("aria-label", "Avisos");
  board.before(card);
  // On a phone it rests on the board, which is as tall as what it tells. So
  // does the tab of the board.
  new ResizeObserver(() =>
    board.parentNode.style.setProperty("--tablero", board.offsetHeight + "px"),
  ).observe(board);

  /** `focus` is the button to go on from, once the one pressed is gone. */
  function draw(focus) {
    const list = standing(notices, marks),
      small = folded(notices, marks, { phone: upright.matches, opened });
    at = list.length ? at % list.length : 0;
    card.hidden = !list.length;
    card.className = small ? "chica" : "";
    if (!list.length) return card.replaceChildren();
    const { title, text, action } = list[at];
    card.innerHTML = small
      ? `<button type="button" data-do="show" aria-label="Ver avisos, hay ${list.length}" aria-expanded="false">${icon(Megaphone, 22)}<span>Avisos</span><b>${list.length}</b></button>`
      : `<header><h2>${title}</h2><button type="button" data-do="hide" aria-label="Minimizar">${icon(Minus, 18)}</button><button type="button" data-do="close" aria-label="Cerrar este aviso">${icon(X, 18)}</button></header>
      <p>${text}</p>
      ${
        !action
          ? ""
          : action.href
            ? `<a class="go" href="${action.href}" target="_blank" rel="noopener">${action.label}${icon(ExternalLink, 16)}</a>`
            : `<button type="button" class="go" data-do="open">${action.label}</button>`
      }
      ${list.length > 1 ? `<button type="button" class="next" data-do="next" aria-label="Aviso ${at + 1} de ${list.length}. Ver el siguiente">${at + 1} de ${list.length}${icon(ChevronRight, 16)}</button>` : ""}`;
    if (focus)
      card
        .querySelector(`[data-do="${focus}"]`)
        ?.focus({ preventScroll: true });
  }
  card.onclick = (e) => {
    const what = e.target.closest("[data-do]")?.dataset.do;
    if (!what) return;
    const notice = standing(notices, marks)[at];
    if (what === "open") return doors[notice.action.open]?.();
    if (what === "next") at++;
    else if (what === "close") {
      marks = close(notice.id, marks, store);
      at = 0;
    } else {
      opened = what === "show";
      marks = shrink(what === "hide", notices, marks, store);
      at = 0;
    }
    draw({ hide: "show", show: "hide" }[what] ?? what);
  };
  upright.addEventListener("change", () => draw());
  draw();
  return () => {
    notices = all.filter(fits);
    draw();
  };
}
