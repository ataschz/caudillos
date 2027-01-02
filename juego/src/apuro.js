// A great work in a hurry: the switch that turns it on, what each hour spends
// and when it would end with it and without it. Everything is said before it is
// touched. The rule is in reglas/mayores.blood and the sums, which the server
// shares, in reglas/mayores.js.
import { foresee, greatAt, hurryOf } from "../../reglas/mayores.js";

const HOUR = 3_600_000;
/** @param {string[]} all */
const listed = (all) =>
  all.length < 2
    ? all.join("")
    : `${all.slice(0, -1).join(", ")} y ${all.at(-1)}`;

/** How a great work would go in a hurry. Hours are those of the world, which are
 * shorter where everything goes faster; `goods` is for one of the clock.
 * @param {*} on
 * @param {*} t
 * @param {{ apuro?: number, done: number, each: number, what: number }} job
 * @param {number} level that it brings */
export function outlook(on, t, { apuro, done, each, what }, level) {
  const beat = HOUR / on.pace(),
    now = on.now(),
    hurry = hurryOf(on.rule, greatAt(what, t.land), level, each / beat),
    left = Math.max(0, done - now) / beat,
    turn = apuro ? Math.max(0, apuro - now) / beat : 1,
    { end, lacks, slow } = foresee(hurry, {
      cap: on.cap(t),
      left,
      rates: t.rates,
      res: [0, 1, 2, 3, 4].map((r) => on.has(t, r)),
      turn,
    });
  return {
    end: now + end * beat,
    goods: hurry.goods.map((v) => Math.round(v * on.pace())),
    // There is no hour left to hurry.
    isOver: left <= turn,
    lacks,
    slow: Math.ceil(slow / on.pace()),
  };
}

/** The switch, under the work that is going on. */
export function rushing(on, t, job, level) {
  const { end, goods, isOver, lacks, slow } = outlook(on, t, job, level),
    isOn = Boolean(job.apuro);
  if (isOver && !isOn) return "";
  const missing = listed(lacks.map((r) => on.wares[r].toLowerCase()));
  const state = !isOn
    ? `Así como va, termina ${on.when(job.done)}. Apurada terminaría ${on.when(end)}.`
    : lacks.length
      ? `<b>Sin apuro por falta de ${missing}.</b> Sigue a su ritmo, no gasta nada de más y se apura sola cuando haya.`
      : `<b>Apurada.</b> Termina ${on.when(end)}. Si le sacás el apuro, ${on.when(job.done)}.`;
  const short =
    slow && !(isOn && lacks.length)
      ? `<p class="why">Con lo que tenés y producís, ${slow === 1 ? "una hora va" : `${on.fmt(slow)} horas van`} a ir al ritmo de siempre.</p>`
      : "";
  return `<div class="rush"><label class="check"><input type="checkbox" role="switch" data-rush="${job.id}" ${isOn ? "checked" : ""}><span>Apurar<small>Cada hora avanza como dos y gasta esto, además de lo que ya pagaste:</small></span></label>
    ${on.loot(goods)}<p class="${isOn && lacks.length ? "lack" : ""}" role="status">${state}</p>${short}
    <p class="why">${goods[0] ? "También gasta alimento: fijate que le quede a tu gente. " : ""}Si falta algo, la obra no se para. Podés sacarle el apuro cuando quieras: lo que avanzó queda y lo que gastó no vuelve.</p></div>`;
}
