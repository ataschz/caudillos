// The Cartilla over the game: its cover, its search and its pages, with the
// numbers of the world being played. Whoever has a town also reads how far they
// are from each thing. It comes in its own file, the first time it is opened.
import { Link, List, ChevronLeft } from "lucide";
import { GROUPS, PAGES } from "virtual:cartilla";
import { reader, search } from "./hojas.js";
import { cover, hits } from "./indice.js";
import { safe } from "./game.js";
import { pageIn } from "./cartilla.js";
import "./cartilla.css";

export function shelf({
  address,
  back,
  day,
  go,
  icon,
  mine,
  notice,
  pace,
  read,
  rule,
  sheet,
  title,
  world,
}) {
  const book = reader({ pages: PAGES, rule, paces: [pace], day, mine }),
    // The pages they came through, to go back one by one.
    trail = [];
  let entries,
    wanted = "";
  const dialog = () => document.querySelector("#dialog");
  const times = `<p class="tiempos">Los tiempos son los de ${safe(world)}.${mine?.town ? ` Lo que tenés y lo que te falta es de ${safe(mine.town)}.` : ""}</p>`;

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
        ${lost ? `<p>${lost}</p>` : ""}
        <input type="search" id="cartilla-busca" value="${safe(wanted)}" placeholder="¿Qué querés saber?" aria-label="Buscar en la cartilla" autocomplete="off" enterkeyhint="search">
        <div class="hallado" aria-live="polite"></div>
        <div class="indice">${cover(book, GROUPS)}</div>
        ${times}
      </div>`,
    );
    const root = dialog(),
      box = root.querySelector("#cartilla-busca"),
      found = root.querySelector(".hallado"),
      all = root.querySelector(".indice");
    const look = () => {
      wanted = box.value;
      const some = wanted.trim();
      all.hidden = !!some;
      found.innerHTML = some
        ? hits(search((entries ??= book.entries()), some))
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
          <button type="button" id="cartilla-atras">${icon(ChevronLeft, 18)}Volver</button>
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
    if (part)
      document.getElementById(part)?.scrollIntoView({ block: "center" });
  }
  return { open };
}
