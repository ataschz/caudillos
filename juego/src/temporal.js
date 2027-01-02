// Storms: while one lasts over a province its roads are mud. What it takes from
// a way is decided by reglas/lluvia.blood, and the server does the same sum when
// somebody sets out, so the time that is seen before is the one they take.
import { ANYWHERE } from "./caminos.js";

const RIVER = 1,
  FORD = 2,
  CARTS = 0,
  FOOT = 2,
  GUNS = 3.5,
  HORSE = 4;

/** By how much a way of { cost, route } takes longer for the slowest of some
 * kinds of traveller, with a storm over a province. */
export function mud(rule, storm, kinds, { cost, route, who }) {
  if (!storm || !kinds.length) return 1;
  let under = 0,
    fords = 0;
  for (let n = 0; n < route.length; n += 3) {
    const [x, y, share] = route.slice(n, n + 3);
    if (rule(13, x, y) % 32 !== storm.province) continue;
    if (n) under += ((share - route[n - 1]) / 10_000) * cost;
    // Until the revision only the fords with a name counted.
    if (who === ANYWHERE) fords += rule(52, x, y, 1) === FORD;
    else if (n && rule(601, route[n - 3], route[n - 2], x, y) === RIVER)
      fords++;
  }
  return Math.max(...kinds.map((k) => rule(485, k, cost, under, fords)));
}

const percent = (times) => `${Math.round((times - 1) * 100)}\u00a0%`;
/** Why some ways take longer today, next to the time that they take. */
export const bogged = (most, name) =>
  most > 1.004
    ? `<p class="epoca">Hay temporal en ${name}. Por el barro tardan hasta un ${percent(most)} más, y el tiempo ya lo cuenta.</p>`
    : "";
/** The same in a few words, right after the time of a way. */
export const muddy = (slow, name) =>
  slow > 1.004 ? `, un ${percent(slow)} más por el temporal en ${name}` : "";

const INSIDE = "<button";
/** Puts why it takes longer next to the first of some times that a page tells,
 * whichever form it is in: after its line, or before its button. */
export function noted(html, times, why) {
  if (!why) return html;
  const found = times
    .map((time) => html.search(new RegExp(`(?<![\\d:])${time}(?![\\d:])`)))
    .filter((n) => n >= 0);
  if (!found.length) return html;
  const at = Math.min(...found),
    before = html.slice(0, at),
    button = before.lastIndexOf(INSIDE);
  if (button > before.lastIndexOf("</button>"))
    return html.slice(0, button) + why + html.slice(button);
  // A row with the time at its end stays whole.
  const row =
      before.lastIndexOf('<div class="step') > before.lastIndexOf("</div>"),
    end = (row ? /<\/div>/ : /<\/(p|small|div)>/).exec(html.slice(at));
  if (!end) return html;
  const cut = at + end.index + end[0].length;
  return html.slice(0, cut) + why + html.slice(cut);
}

/** What a storm does, for whoever lives there. */
export const effects = (rule) => {
  const [carts, foot, horse, guns] = [CARTS, FOOT, HORSE, GUNS].map((k) =>
    percent(rule(485, k, 1, 1, 0)),
  );
  return `Quien sale tarda más por el barro: las carretas hasta un ${carts}, los cañones un ${guns}, a pie un ${foot} y a caballo un ${horse}. No cambia para los que ya salieron ni para los que vuelven. El campo da un ${percent(rule(486))} más de alimento.`;
};
