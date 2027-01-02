// Changing one good for another: what is chosen, what stops it and the words of
// the button, which says what is about to happen.
import { wares } from "./game.js";
import { amountOf } from "./mercado.js";

/** What there is to choose from. It begins with nothing chosen, and leaves out
 * what is already on the other side. */
export const pick = (names, chosen, { hint, except, only }) =>
  `<option value="" disabled ${chosen === undefined ? "selected" : ""}>${hint}</option>${names
    .map((name, i) =>
      i === except || (only && !only.includes(i))
        ? ""
        : `<option value="${i}" ${i === chosen ? "selected" : ""}>${name}</option>`,
    )
    .join("")}`;

/** The same at one's own market, where all of them fit: one tap instead of a
 * list. What is on the other side stays in its place, but cannot be chosen. */
export const goods = (names, chosen, { name, title, face, except }) =>
  `<fieldset class="goods-in"><legend>${title}</legend>${names
    .map(
      (it, i) =>
        `<label><input type="radio" name="${name}" value="${i}" ${i === chosen ? "checked" : ""} ${i === except ? "disabled" : ""}>${face(i)}<span>${it}</span></label>`,
    )
    .join("")}</fieldset>`;

/** The most that can be given: what there is, unless less already fills the
 * storehouse. */
export const most = ({ has, rate, space }) =>
  Math.max(1, Math.floor(Math.min(has, Math.ceil(space / rate))));

/** What is left to choose, or nothing. */
export const unchosen = (give, take) =>
  give === undefined
    ? take === undefined
      ? "Elegí qué das y qué recibís."
      : "Elegí qué das."
    : take === undefined
      ? "Elegí qué recibís."
      : give === take
        ? "Pedí algo distinto de lo que das."
        : "";

/** The words of a button. Until everything is chosen, only what it does. */
export const wording = (verb, { amount, give, got, into }) =>
  give === undefined || !into || !(amount > 0)
    ? verb
    : `${verb} ${amountOf(give, amount)} por ${into(got)}`;

/** A change at one's own market. `space` is what still fits in the storehouse:
 * what does not fit is lost, so it has to be said before. */
export function swap({ amount, give, take, has, rate, space }) {
  const full = Math.floor(amount * rate),
    got = Math.max(0, Math.min(full, Math.floor(space)));
  const stop =
    unchosen(give, take) ||
    (!Number.isInteger(amount) || amount < 1
      ? "Elegí cuánto."
      : amount > has
        ? `Tenés ${amountOf(give, has)}.`
        : full < 1
          ? "Con tan poco no te dan nada."
          : got < 1
            ? `En el galpón no entra más ${wares[take].toLowerCase()}.`
            : "");
  const into = take === undefined ? null : (n) => amountOf(take, n);
  return {
    stop,
    said: `${wording("Cambiar", { amount, give, got, into })}${!stop && got < full ? " <small>No entra más en el galpón</small>" : ""}`,
  };
}
