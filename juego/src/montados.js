// Soldiers who learn something else, and those who take horses of the town for
// an errand. The numbers are in reglas/montados.blood, and the server has the
// last word (servidor/src/montados.ts).
import { less, more } from "./cuenta.js";
import { GUNS } from "./artilleria.js";
import { herdOf, STABLE } from "./establo.js";
import { groups, kindsIn, onFoot, priceOf, reserve } from "./unidades.js";

const LANCER = 2;
const RIFLEMAN = 3;
const RIDER = 4;

/** How many horses go with some soldiers, out of the ones that were asked for.
 * Riders and lancers have their own. */
export const saddled = (t, troops, asked = 0) =>
  Math.max(0, Math.min(asked, herdOf(t).horses, onFoot(troops)));
/** The kinds that set the pace. Whoever rides is no slower than a rider. */
export const paceOf = (troops, mounts) => {
  const ridden = mounts > 0 && mounts >= onFoot(troops);
  return [
    ...new Set(
      kindsIn(troops).map((k) => (ridden && k === RIFLEMAN ? RIDER : k)),
    ),
  ];
};
/** What it takes to make a lancer into something else, in a town. */
export const lesson = (rule, what, faction, barracks, town) => {
  const now = priceOf(rule, LANCER, faction, town);
  return {
    price: priceOf(rule, what, faction, town).map((v, r) =>
      Math.max(0, v - now[r]),
    ),
    seconds: rule(322, what, barracks),
  };
};

export function horsemen(on) {
  const { fmt, plural, tile } = on;
  const some = (n) => plural(n, "lancero", "lanceros");

  const shooters = (n) => plural(n, "fusilero", "fusileros");

  /** The row of the horses in the form of an army, and what it means. */
  function row(t, { all, mounts }, attack = false) {
    const { horses } = herdOf(t),
      foot = onFoot(all);
    // Without riflemen at home there is nobody to ride them.
    if (!(horses && onFoot(t.troops))) return "";
    const shown = foot ? mounts : Math.min(on.draft.horses, horses);
    return `<label>${tile("caballo")}<span>Caballos</span><input type="number" name="horses" min="0" max="${horses}" value="${shown}"><button type="button" data-horses="${horses}">de ${fmt(horses)}</button></label>${foot ? told(all, mounts, attack) : ""}`;
  }
  function told(all, mounts, attack) {
    const foot = onFoot(all),
      // Some of a unit walk too, and nobody can lend them a horse.
      slow = all[GUNS] || groups(all).some(({ k }) => k === 21 || k === 27);
    if (!mounts)
      return `<p class="riding">${slow ? `Con ${all[GUNS] ? "cañones" : "otra gente a pie"}, los caballos no apuran la marcha.` : "Los lanceros y los jinetes ya van montados. Con un caballo para cada fusilero, van más rápido."}</p>`;
    const pace =
      mounts >= foot
        ? `Van todos ${slow ? "los fusileros " : ""}a caballo${slow ? `, pero al paso de ${all[GUNS] ? "los cañones" : "los demás de a pie"}` : ", al paso de los jinetes"}.`
        : `A caballo: ${shooters(mounts)}. A pie: ${shooters(foot - mounts)}. Van al paso de los ${all[GUNS] ? "cañones" : "de a pie"}.`;
    return `<p class="riding"><b>${pace}</b>${attack ? " Los fusileros se bajan para pelear." : ""}</p>`;
  }

  /** Lancers of the line who can learn: nobody of a unit changes. */
  const free = (t) => reserve(t.troops, on.spare(t)).common[LANCER - 2];
  /** What some of them cost, with the arms from overseas. */
  const bill = (t, what, price, count = 1) =>
    on.kit?.(t, what, price, count) ?? price.map((v) => v * count);
  /** How many could learn something, with what there is. */
  function most(t, what) {
    const { price } = lesson(on.rule, what, on.faction(), on.barracks(t), t);
    let n = Math.max(
      0,
      Math.min(50, free(t), what === RIDER ? herdOf(t).horses : 50),
    );
    while (n && bill(t, what, price, n).some((v, r) => v > on.has(t, r))) n--;
    return n;
  }
  /** What lancers can become, in the window of the barracks. */
  function school(t) {
    const open = [3, RIDER].filter((k) => on.barracks(t) >= on.rule(10, k)),
      lancers = free(t);
    if (!(open.length && lancers)) return "";
    const what = open.includes(on.draft.oficio) ? on.draft.oficio : open[0],
      max = most(t, what),
      count = Math.max(1, Math.min(50, on.draft.alumnos ?? 1)),
      { price, seconds } = lesson(
        on.rule,
        what,
        on.faction(),
        on.barracks(t),
        t,
      );
    const { horses } = herdOf(t),
      terms = on.terms?.(t, what, price, count);
    return `<form data-form="especializar" class="school"><h3>Especializar lanceros</h3>
      <p>Aprenden otro oficio y pagás solo la diferencia. Tenés ${some(lancers)} para elegir.</p>
      <div class="counter"><div role="group" aria-label="Qué aprenden">${open.map((k) => `<button type="button" data-oficio="${k}" aria-pressed="${k === what}">${k === RIDER ? "Jinetes" : "Fusileros"}</button>`).join("")}</div></div>
      ${on.priceTag(t, bill(t, what, price))}${terms ? `<p class="why">${terms}</p>` : ""}<small>${on.takes(t, seconds)} cada uno${what === RIDER ? `. Cada uno se queda con un caballo: tenés ${fmt(horses)}` : ""}</small>
      <div class="count">${less}<input type="number" name="alumnos" min="1" max="50" value="${count}" aria-label="Cuántos lanceros">${more}<button type="button" data-alumnos="${max}">Máx. ${max}</button><button class="go" ${max ? "" : "disabled"}>Especializar</button></div>
      ${what === RIDER && !horses ? `<button type="button" class="quiet" data-site="${STABLE}">Criar caballos</button>` : ""}</form>`;
  }
  /** The order that the form of the barracks gives, and what to say after. */
  const order = (t) => {
    const open = [3, RIDER].filter((k) => on.barracks(t) >= on.rule(10, k)),
      what = open.includes(on.draft.oficio) ? on.draft.oficio : open[0],
      count = Math.max(1, Math.min(50, on.draft.alumnos ?? 1));
    return [
      { op: "especializar", town: t.id, what, count },
      `${some(count)} ${count === 1 ? "empezó" : "empezaron"} a aprender.`,
    ];
  };

  /** The line of those who are on their way. After a victory there may be more
   * horses than people to ride them. */
  const line = ({ montados, troops }) => {
    if (!montados) return "";
    const loose = Math.max(0, montados - onFoot(troops));
    return `<small>${[
      loose < montados && `A caballo: ${shooters(montados - loose)}`,
      loose && plural(loose, "caballo suelto", "caballos sueltos"),
    ]
      .filter(Boolean)
      .join(". ")}</small>`;
  };
  /** What a report says of the lancers who fought on horseback. */
  function detail({ astride, side }) {
    if (!astride) return "";
    const [sent, left] = astride,
      whose = side ? "de sus lanceros" : "de tus lanceros";
    return `<p>${sent === 1 ? `Uno ${whose} peleó` : `${fmt(sent)} ${whose} pelearon`} a caballo. ${left ? `${left === 1 ? "Quedó" : "Quedaron"} ${fmt(left)}.` : "No quedó ninguno."}</p>`;
  }
  return { detail, line, order, row, school };
}
