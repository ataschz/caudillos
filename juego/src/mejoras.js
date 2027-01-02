// What the smithy improves for a whole town: what its soldiers carry and the
// tools of whoever works. The numbers are in reglas/herreria.blood and the
// reasons in docs/herreria.md.
import { giftOf } from "../../reglas/mayores.js";
import { SOONER } from "../../reglas/metropolis.js";
import { helped } from "./generos.js";
import { FORGE } from "./plano.js";

/** The smithy, for the rules of the great works. */
const GREAT = 12;

/** Each improvement: its name, how it is told, and what it does. */
const CRAFTS = [
  { name: "Armas", some: "las armas", does: (n) => `Pega ${n} % más fuerte` },
  { name: "Ropa", some: "la ropa", does: (n) => `Recibe ${n} % menos daño` },
  { name: "Arados", some: "los arados", does: (n) => `${n} % más de alimento` },
  {
    name: "Hachas y sierras",
    some: "las hachas y sierras",
    does: (n) => `${n} % más de madera`,
  },
  {
    name: "Picos",
    some: "los picos",
    does: (n) => `${n} % más de oro y piedra`,
  },
];
/** The two branches, by the first improvement of each. */
const BRANCHES = [
  ["Tropa", 0, 2],
  ["Herramientas", 2, 5],
];
const what = (rule, i, level) =>
  CRAFTS[i].does(Math.round(rule(265, i, level) * 100));

/** What an improvement is called while it is being made. */
export const craftName = (i) => CRAFTS[i]?.name ?? "Mejora";
/** What the tools of a town add to a good. */
export const tools = (rule, t, r) =>
  (t.crafts ?? []).reduce((n, level, i) => n + rule(264, r, i, level), 0);

/** What each side carried, for whoever reads about a battle. */
export function gear({ kits, side }) {
  if (!kits) return "";
  const [mine, theirs] = side ? [kits[1], kits[0]] : kits;
  const tell = ([arms, clothes]) =>
    [arms && `armas de nivel ${arms}`, clothes && `ropa de nivel ${clothes}`]
      .filter(Boolean)
      .join(" y ") || "sin mejoras";
  return `<p>Mejoras de tu tropa: ${tell(mine)}. Del otro lado: ${tell(theirs)}.</p>`;
}

/** The last level that an improvement can reach in a town. Each great work of its
 * smithy teaches one of them a level more. */
export function summit(rule, t, i) {
  const usual = rule(263),
    taught = t.crafts.filter((level) => level > usual).length;
  return t.crafts[i] > usual || taught < giftOf(rule, t, GREAT)
    ? rule(263, 1)
    : usual;
}

/** The section of the smithy. `on` gives what the board already knows. */
export function crafts(on) {
  const { clockTag, span } = on;

  function row(t, i, busy) {
    const { rule } = on,
      level = t.crafts[i],
      top = summit(rule, t, i),
      open = on.draft.craft === i && level < top;
    const head = `<span>${CRAFTS[i].name}<small>${level ? what(rule, i, level) : "Sin mejorar"}</small></span><b>${level} de ${top}${level < top && !open ? "<small>Mejorar</small>" : ""}</b>`;
    if (level >= top) return `<div class="step craft">${head}</div>`;
    const button = `<button class="step craft" data-craft="${i}" aria-expanded="${open}">${head}</button>`;
    if (!open) return button;
    const need = rule(262, i, level + 1),
      usual = on.each((r) => rule(260, i, level + 1, r)),
      needs = { imports: rule(637, level + 1) },
      // With what the iron costs there: see generos.js.
      price = on.region?.pay(t, usual, needs).price ?? usual,
      terms = on.region?.terms(t, usual, needs),
      takes =
        (rule(261, i, level + 1) * (1 - helped(rule, t, SOONER))) / on.pace();
    return `${button}<div class="upgrade"><p>Nivel ${level + 1}: ${what(rule, i, level + 1).replace(/^./, (c) => c.toLowerCase())}.</p>${
      t.levels[FORGE] < need
        ? `<p class="why">Necesitás la herrería en nivel ${need}.</p>`
        : `${on.priceTag(t, price)}<button class="go" data-do="mejorar" ${busy ? "disabled" : ""}>Mejorar <small>${span(takes)}</small></button><p class="why">${busy ? "El herrero hace una mejora a la vez." : on.short(t, price)}</p>${terms ? `<p class="why">${terms}</p>` : ""}`
    }</div>`;
  }

  function panel(t) {
    const job = t.jobs.find((j) => j.kind === "mejora");
    return `<section class="crafts"><h3>Mejoras</h3>
      <p>Valen para todo el pueblo. Se hace una a la vez: elegí cuál va primero.</p>
      ${job ? `<div class="line">${on.tile("herreria")}<span>Mejorando ${CRAFTS[job.what].some}</span>${clockTag(job.done)}</div>` : ""}
      ${BRANCHES.map(
        ([name, from, to]) =>
          `<h4>${name}</h4>${CRAFTS.slice(from, to)
            .map((_, k) => row(t, from + k, job))
            .join("")}`,
      ).join("")}
      <p class="why">La tropa pelea con lo que tenía al salir. Contra quien le gana no ayuda: el fusil voltea igual a un lancero bien armado.</p></section>`;
  }

  const order = (t) => [
    { op: "mejorar", town: t.id, what: on.draft.craft },
    "El herrero ya está en eso.",
  ];
  return { order, panel };
}
