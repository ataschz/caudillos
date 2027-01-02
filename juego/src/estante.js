// The Cartilla over the game: its cover, its search and its pages, with the
// numbers of the world being played. Whoever has a town also reads how far they
// are from each thing. It comes in its own file, the first time it is opened.
import { Link, List, ChevronLeft } from "lucide";
import { GROUPS, MORE, PAGES } from "virtual:cartilla";
import { DOORS, reader, search, together } from "./hojas.js";
import { cover, hits } from "./indice.js";
import { safe } from "./game.js";
import { pageIn } from "./cartilla.js";
import { known } from "./rige.js";
import "./cartilla.css";

/** The pages that there are in a world today. What begins during the season is
 * not in the game: the server gives it when its day comes. Without an answer
 * there is still everything else. */
export async function pagesIn(realm, more = MORE) {
  if (!more) return PAGES;
  try {
    const answer = await fetch(
      `/api/dominios/cartilla?mundo=${encodeURIComponent(realm)}&ver=hojas`,
      { signal: AbortSignal.timeout(5000) },
    );
    return answer.status === 200 ? together(PAGES, await answer.json()) : PAGES;
  } catch {
    return PAGES;
  }
}

/** How far the revision got. The world being played already knows, by what it
 * says of it, and otherwise the server is asked. Without an answer nothing of
 * it counts: a sign too many is better than a rule that is not there. */
export async function stageOf(revision, now = Date.now()) {
  if (revision !== undefined)
    return !revision ? "no" : revision.abre <= now ? "abierta" : "rige";
  try {
    const answer = await fetch("/api/dominios/cartilla?ver=rige", {
        signal: AbortSignal.timeout(5000),
      }),
      { estado } = await answer.json();
    return known(estado) ? estado : "no";
  } catch {
    return "no";
  }
}

/** Where the history behind it all is told, up to where it got. */
const CHRONICLE = `<p class="tiempos">La historia de esta temporada la cuenta la Crónica. <button type="button" class="ir" data-ir="cronica">${DOORS.cronica}</button></p>`;

const BACK = (icon) =>
  `<button type="button" id="cartilla-atras">${icon(ChevronLeft, 18)}Volver</button>`;

/** `guest` is whoever came from something else that waits for them, like the
 * news: then the cover has a way back too, and not only the pages. */
export function shelf({
  address,
  back,
  go,
  guest,
  homeless,
  icon,
  mine,
  notice,
  pace,
  pages,
  read,
  rule,
  sheet,
  stage,
  title,
  world,
}) {
  const book = reader({ pages, rule, paces: [pace], homeless, mine, stage }),
    // The pages they came through, to go back one by one.
    trail = [];
  let entries,
    wanted = "";
  const dialog = () => document.querySelector("#dialog");
  const times = `<p class="tiempos">Los tiempos son los de ${safe(world)}.${mine?.town ? ` Lo que tenés y lo que te falta es de ${safe(mine.town)}.` : ""}</p>${mine ? CHRONICLE : ""}`;

  function show(to) {
    const [id, part] = to.split("#"),
      page = id && book.page(id);
    if (page) paper(page, part);
    else index(id && "Esa página no está. Quizá la encuentres acá.");
    read(page ? id : "");
    dialog().querySelector(".hojas").onclick = (e) => {
      const link = e.target.closest("a[href]"),
        next = link && pageIn(link.href);
      if (link && next !== null) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        return open(next);
      }
      const door = e.target.closest("[data-ir]");
      if (door) go(door.dataset.ir);
    };
  }
  function open(to) {
    trail.push(to);
    show(to);
  }
  function previous() {
    trail.pop();
    if (trail.length) show(trail.at(-1));
    else back();
  }

  function index(lost) {
    sheet(
      title,
      `<div class="hojas">
        ${guest ? `<nav aria-label="Cartilla">${BACK(icon)}</nav>` : ""}
        ${lost ? `<p>${lost}</p>` : ""}
        <input type="search" id="cartilla-busca" value="${safe(wanted)}" placeholder="¿Qué querés saber?" aria-label="Buscar en la cartilla" autocomplete="off" enterkeyhint="search">
        <div class="hallado" aria-live="polite"></div>
        <div class="indice">${cover(book, GROUPS)}</div>
        ${times}
      </div>`,
    );
    if (guest) dialog().querySelector("#cartilla-atras").onclick = previous;
    const root = dialog(),
      box = root.querySelector("#cartilla-busca"),
      found = root.querySelector(".hallado"),
      all = root.querySelector(".indice");
    const look = () => {
      wanted = box.value;
      const some = wanted.trim();
      all.hidden = !!some;
      found.innerHTML = some
        ? book.shown(hits(search((entries ??= book.entries()), some)))
        : "";
    };
    box.oninput = look;
    box.onkeydown = (e) => {
      // Enter opens the first one. What is typed is not for the game.
      if (e.key === "Enter") found.querySelector("a")?.click();
      if (e.key !== "Escape" || !box.value) return;
      e.stopPropagation();
      box.value = "";
      look();
    };
    if (wanted) look();
  }
  function paper(page, part) {
    sheet(
      page.titulo,
      `<div class="hojas">
        <nav aria-label="Cartilla">
          ${BACK(icon)}
          <button type="button" id="cartilla-indice">${icon(List, 18)}Índice</button>
          <button type="button" id="cartilla-enlace">${icon(Link, 18)}Copiar enlace</button>
        </nav>
        ${book.body(page)}
        ${times}
      </div>`,
    );
    const root = dialog();
    root.querySelector("#cartilla-atras").onclick = previous;
    root.querySelector("#cartilla-indice").onclick = () => open("");
    root.querySelector("#cartilla-enlace").onclick = async () => {
      const link = address(page.id);
      try {
        await navigator.clipboard.writeText(link);
        notice("Enlace copiado. En la charla se abre sin salir del juego.");
      } catch {
        notice(link, 8000);
      }
    };
    const spot = part && document.getElementById(part),
      fold = spot?.closest("details");
    if (fold) fold.open = true;
    spot?.scrollIntoView({ block: "center" });
  }
  return { open };
}
