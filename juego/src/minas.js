import { giftAt } from "../../reglas/mayores.js";

const DAY = 86_400_000;
const names = { 3: "mina", 4: "cantera" };
export const mineral = (kind) => kind === 2 || kind === 3;
export const paused = (t, n) => Boolean(t.minas?.[n]?.[2]);
export const manned = (t, levels = t.levels) =>
  levels.map((l, n) => (paused(t, n) ? 0 : l));

/** Project the wear until the work ends, then apply the new floor. */
export function life(rule, t, n, now, pace = 1, level = t.levels[n] || 1) {
  const current = t.levels[n] || 1;
  const days = (Math.max(0, now - t.at) / DAY) * pace;
  const seam = rule(397, t.x, t.y, n);
  const rest = rule(398, 0, 2);
  const wear = Math.min(
    1,
    Math.max(
      0,
      (t.minas?.[n]?.[0] ?? 0) +
        (paused(t, n) ? -days / rest : days / (seam * rule(398, current))),
    ),
  );
  const floor = rule(398, level, 1) + giftAt(rule, t, n, 1);
  return {
    floor,
    share: 1 - wear * (1 - floor),
    left: ((1 - wear) * seam * rule(398, level)) / pace,
    recovery: (wear * rest) / pace,
  };
}
const percent = (v) => Math.round(100 * v) + " %";
const span = (d) =>
  d === 0
    ? "0 días"
    : d < 1
      ? "menos de un día"
      : Math.round(d) === 1
        ? "un día"
        : Math.round(d) + " días";
export function mines({ fmt, now, pace, rule, safe }) {
  const at = (t, n, level, days = 0) =>
    life(rule(), t, n, now() + days * DAY, pace(), level);
  return {
    panel(t, n, kind, gives) {
      if (!mineral(kind)) return "";
      const level = t.levels[n];
      const { share, floor, left, recovery } = at(t, n);
      if (!level)
        return `<p>Empieza al 100 % y baja hasta el ${percent(floor)} en ${span(left)} de trabajo. Cada nivel sube el piso y frena la caída.</p>`;
      const idle = paused(t, n);
      return `<div class="step"><span>Rendimiento${idle ? " en descanso" : ""}<small>${idle ? "0" : fmt(Math.round(gives(level) * share * pace()))} por hora</small></span><b>${percent(share)}</b></div>
   <progress class="yield" aria-label="Rendimiento" max="1" value="${share}"></progress>
   <p>Piso del ${percent(floor)}. ${idle ? (recovery ? "Vuelve al 100 % en " + span(recovery) + "." : "Ya se recuperó.") : left ? "Llega al piso en " + span(left) + " de trabajo." : "Sigue produciendo en el piso."}</p>
   <button class="quiet" data-pit="${n}">${idle ? "Volver a trabajar" : "Dejar descansar"}</button>
   <p>En descanso no produce, libera a los peones y se recupera del piso al 100 % en ${span(rule()(398, 0, 2) / pace())}.</p>`;
    },
    step(t, n, kind, { days, gives }) {
      if (!mineral(kind) || !t.levels[n]) return "";
      const level = t.levels[n] + 1;
      const { share, floor, left } = at(t, n, level, days);
      return `<p>Al terminar la mejora, ${percent(share)} de rendimiento (${fmt(Math.round(gives(level) * share * pace()))} por hora en actividad). Piso del ${percent(floor)}${left ? " en " + span(left) + " de trabajo" : " desde el inicio"}.</p>`;
    },
    prospect(x, y) {
      return `<p>Las minas y canteras de nivel 1 llegan al piso del 20 % en unos ${span(rule()(397, x, y, -1) / pace())} de trabajo. En la sierra tardan el doble que en la pampa.</p>`;
    },
    headline(r) {
      if (r.kind !== "mina") return;
      if (!r.stage)
        return r.renewed
          ? "Las minas y canteras ya no se agotan"
          : "Aviso anterior sobre las vetas";
      if (!r.yields) return "Parte anterior de " + safe(r.place ?? "");
      return (
        safe(r.place) +
        (r.stage === 1
          ? " · Rendimiento al 50 %"
          : " · Se alcanzó el piso de producción")
      );
    },
    detail(r) {
      if (r.kind !== "mina") return;
      if (!r.stage)
        return "<p>Las minas y canteras siguen dando oro y piedra. Conservan su desgaste y las agotadas vuelven a trabajar en su piso. Cada nivel suma 3 puntos al piso y alarga un 10 % el tiempo de trabajo. Podés dejarlas descansar para recuperar rendimiento y liberar peones.</p>";
      if (!r.yields)
        return "<p>Este parte corresponde a la regla anterior. Consultá el rendimiento actual en el pueblo.</p>";
      return r.places
        .map(
          (n, i) =>
            `<p>La ${names[r.works[i]]} del lugar ${n + 1} de ${safe(r.place)} ${r.stage === 1 ? "bajó al" : "llegó a su piso del"} ${r.yields[i]} %. Podés mejorarla o dejarla descansar.</p>`,
        )
        .join("");
    },
  };
}
