// The hospital and the wounded on the board: how many of the fallen are saved,
// how long they take and who is in bed now. They need no orders. The numbers
// are in reglas/salud.blood and the reasons in docs/salud.md.
import { giftOf } from "../../reglas/mayores.js";
import { HOSPITAL } from "./plano.js";

const HOME = 0,
  AWAY = 1,
  BEATEN = 2,
  GREAT = 13; // the hospital, for the rules of great works
const percent = (n) => `${Math.round(n * 100)} %`;
/** How good the hospital of a town is, past the level 10 of the others. */
export const nursed = (rule, t) =>
  (t.levels[HOSPITAL] ?? 0) + giftOf(rule, t, GREAT);
/** What a hospital does, in the line that compares its levels. `sooner` is what
 * a great city close by takes off. */
export const cares = (rule, level, pace, sooner = 0) =>
  `Se salva el ${percent(rule(266, level, 0, HOME))}, en pie en ${Math.round((rule(267, level) * (1 - sooner)) / 3600 / pace)} h`;

/** The hospital and the beds. `on` gives what the board already knows. */
export function ward(on) {
  const { clockTag, plural } = on;
  const total = (beds) => beds.reduce((n, b) => n + b.n, 0);

  /** Who is in bed in a town, or nothing. */
  function beds(t) {
    if (!t.beds?.length) return "";
    return `<div class="line">${on.tile("hospital")}<span>${plural(total(t.beds), "herido se repone", "heridos se reponen")}</span>${clockTag(t.beds.at(-1).until)}</div>`;
  }
  function panel(t) {
    const { rule } = on,
      level = nursed(rule, t),
      part = (where, chapel = 0) => percent(rule(266, level, chapel, where)),
      row = (name, more, value) =>
        `<div class="step"><span>${name}<small>${more}</small></span><b>${value}</b></div>`;
    return `<section class="ward"><h3>De los que caen, se salvan</h3>
      ${row("Si defienden este pueblo", `Con capilla, ${part(HOME, 1)}`, part(HOME))}
      ${row("Si ganan lejos", "Los traen de vuelta", part(AWAY))}
      ${row("Si pierden lejos", "Quedan más en el campo", part(BEATEN))}
      ${beds(t) || `<p>Ahora no hay heridos.</p>`}
      <p class="why">Vuelven solos a la tropa o a su trabajo. Mientras tanto comen, pero no cobran, no pelean ni trabajan. Nunca se salva más de la mitad.</p></section>`;
  }
  /** What a report says of them. */
  function detail({ hurt }) {
    if (!hurt) return "";
    return `<p>${plural(hurt.n, "de los que cayeron está herido", "de los que cayeron están heridos")}. ${on.left(hurt.until) > 0 ? `Vuelven a la tropa en ${clockTag(hurt.until)}.` : "Ya volvieron a la tropa."}</p>`;
  }
  return { beds, detail, panel };
}
