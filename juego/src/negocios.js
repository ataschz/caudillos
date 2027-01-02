// The shops of a town, among its houses. Each place takes the trade that the
// player wants, once in each town. What they give is asked to the same sums that
// the server makes, so a card tells what that trade would leave in this town.
import {
  CORNERS,
  INN,
  MILL,
  PUB,
  SALTING,
  SILVER,
  STALLS,
  stallAt,
  STORE,
  TANNERY,
  TRADES,
  tradeAt,
} from "../../reglas/negocios.js";
import { giftOf } from "../../reglas/mayores.js";
import { JERKY } from "../../reglas/generos.js";
import { saltsApart } from "./generos.js";
import { levelAt } from "./mayores.js";
import { bookLink } from "./ayuda.js";
import { claimed, held } from "./obras.js";

export { SALTING, STALLS, stallAt, STORE, tradeAt, TRADES };
export { counters, working } from "../../reglas/negocios.js";

const HOME = 0,
  MARKET = 9,
  TOP = 10,
  LAST = 15; // with its great works
/** How many shops fit in a town, one of each trade. On the plains the Saladero
 * is not one of them. */
const limitOf = (rule, t) => STALLS.length - (saltsApart(rule, t) ? 1 : 0);
/** Its icon, what it is and when it is worth it, by the number of the trade. */
const SHOPS = {
  [PUB]: [
    "pulperia2",
    "Vende yerba, tabaco y aguardiente.",
    "Cuanta más gente viva acá, más deja.",
    "la pulpería",
  ],
  [INN]: [
    "fonda",
    "Da cama y comida al que viaja.",
    "Rinde cerca de un camino o de una ciudad.",
    "la fonda",
  ],
  [MILL]: [
    "tahona2",
    "Muele el trigo y hornea el pan.",
    "El pueblo gasta menos alimento.",
    "la tahona",
  ],
  [SALTING]: [
    "saladero",
    "Sala la carne y la vende para afuera.",
    "Compra el alimento que te sobra cada hora.",
    "el saladero",
  ],
  [TANNERY]: [
    "curtiembre",
    "Hace suelas y correas.",
    "Compra los cueros que te sobran cada hora.",
    "la curtiembre",
  ],
  [SILVER]: [
    "plateria",
    "Hace mates, estribos y cuchillos.",
    "Pide un pueblo grande, con gente que gaste.",
    "la platería",
  ],
  [STORE]: [
    "almacen",
    "Vende de todo un poco.",
    "El mercado cambia mejor y llega más lejos.",
    "el almacén",
  ],
};
export const faceOf = (trade) => SHOPS[trade]?.[0] ?? "pulperia";
/** The trade of a place, also of one that waits for its work. */
const tradeIn = (t, place) =>
  tradeAt(t.shops ?? [], place) ||
  (held(t)?.what === place ? held(t).trade : 0);
export const tradeName = (t, place) => TRADES[tradeIn(t, place)] || "Negocio";
const shut = (t, place) => (t.shops?.[stallAt(place)] ?? 0) < 0;

/** The places for shops of a town. The last ones only open with the great works
 * of the mercado, so nobody hears of them before those begin. */
const lotsFor = (rule, t) =>
  t.grand ? STALLS : STALLS.slice(0, rule(303, TOP));
/** How many shops fit with the mercado at a level, past the tenth ones too. Those
 * it has are counted without asking. */
const placesAt = (rule, t) => {
  const has = rule(303, t.levels[MARKET]) + giftOf(rule, t, MARKET);
  return (level) =>
    Math.min(
      limitOf(rule, t),
      Math.max(
        has,
        rule(303, Math.min(level, TOP)) +
          (level > TOP ? rule(724, MARKET, level - TOP, 0) : 0),
      ),
    );
};
/** Which places are taken, which can be opened now, and which one is next. */
export function pitches(rule, t) {
  const busy = claimed(t);
  const all = lotsFor(rule, t),
    last = t.grand ? LAST : TOP,
    taken = all.filter((n) => t.levels[n] || busy.includes(n)),
    free = all.filter((n) => !taken.includes(n)),
    most = placesAt(rule, t),
    room = Math.max(0, most(0) - taken.length);
  let next = 1;
  while (next <= last && most(next) <= taken.length + room) next++;
  return {
    taken,
    open: free.slice(0, room),
    // Seen before it can be used, so that it is known what the mercado brings.
    shut: t.levels[MARKET] && next <= last ? free.slice(room, room + 1) : [],
    next: next > last ? 0 : next,
    total: Math.min(all.length, limitOf(rule, t)),
  };
}
/** The trades that are not in the town yet, those that ask for a bigger
 * comandancia included. */
const untaken = (rule, t) => {
  const have = pitches(rule, t).taken.map((n) => tradeIn(t, n));
  if (saltsApart(rule, t)) have.push(SALTING);
  return TRADES.flatMap((_, trade) =>
    trade && !have.includes(trade) ? [trade] : [],
  );
};
/** Whether something can be opened in an empty place, or its shop can grow. */
export const usable = (rule, t, place) =>
  claimed(t).includes(place) || t.levels[place]
    ? !shut(t, place)
    : pitches(rule, t).open.includes(place) &&
      untaken(rule, t).some((trade) => t.levels[HOME] >= rule(304, trade));
/** The town as it would be with a trade in a place, at some level. */
const as = (t, place, trade, level) => ({
  ...t,
  shops: STALLS.map((n, i) => (n === place ? trade : (t.shops?.[i] ?? 0))),
  levels: t.levels.with(place, level),
});
/** What a shop changes in an hour: what comes in of each good with it, less what
 * comes in without it. The Saladero of the plains is asked for by its place. */
export function worth(sums, t, place, trade, level) {
  const none = sums(as(t, place, 0, 0)),
    some = sums(as(t, place, trade, level));
  return {
    goods: some.net.map((n, r) => n - none.net[r]),
    jerky: some.wares.flow[JERKY] - none.wares.flow[JERKY],
    missing: Math.ceil(some.needed - some.covered - 0.01),
  };
}

/** The panels. They know the board through what they are given. */
export function shops(on) {
  const { each, fmt, pace, priceTag, span, tile, wares } = on;
  const FOOD = 0,
    GOLD = 2,
    HIDES = 4;
  const rated = (n) => Math.round(n * pace());
  /** "40 de oro por hora, 90 menos de alimento." */
  function words(t, place, trade, level) {
    const { goods, jerky } = worth(on.sums, t, place, trade, level),
      gold = rated(goods[GOLD]),
      gain = rated(jerky)
        ? `${fmt(rated(jerky))} de tasajo por hora`
        : gold > 0
          ? `${fmt(gold)} de oro por hora`
          : gold < 0
            ? `Hoy se pierden ${fmt(-gold)} de oro por hora`
            : "Hoy no deja oro";
    const rest = [FOOD, HIDES].flatMap((r) => {
      const n = rated(goods[r]);
      return Math.abs(n) >= 1
        ? [
            `${fmt(Math.abs(n))} ${n < 0 ? "menos" : "más"} de ${wares[r].toLowerCase()}`,
          ]
        : [];
    });
    return [gain, rest.join(" y ")].filter(Boolean).join(", ");
  }
  const reach = (level) =>
    `Cada cambio da hasta un ${level} % más y los tratos llegan ${level === 1 ? "una legua" : `${level} leguas`} más lejos`;

  /** The trades to choose from, with what each one would leave here. */
  function choices(t, place) {
    const home = t.levels[HOME];
    return `<div class="trades" role="group" aria-label="Qué negocio poner">${untaken(
      on.rule,
      t,
    )
      .map((trade) => {
        const [face, about, when] = SHOPS[trade],
          need = on.rule(304, trade);
        return `<button data-trade="${trade}" aria-pressed="${on.draft.trade === trade}" ${home < need ? "disabled" : ""}>${tile(face)}<span><b>${TRADES[trade]}</b><small>${about} ${when}</small><em>${home < need ? `Pide la comandancia en nivel ${need}` : words(t, place, trade, 1)}</em></span></button>`;
      })
      .join("")}</div>`;
  }
  /** What the next level costs, and the button to pay for it. */
  function works(t, place, trade, level) {
    const price = each((r) => on.rule(301, 0, level, r)),
      seconds = (on.rule(302, 0, level, t.levels[HOME]) * on.slow(t)) / pace();
    return `<div class="step"><span>Nivel ${level}<small>${words(t, place, trade, level)}</small></span></div>
      ${trade === STORE ? `<p>${reach(level)}.</p>` : ""}
      ${on.glimpse(t, place, level, trade)}
      ${priceTag(t, price)}
      ${on.ask(t, place, { price, takes: seconds, label: level > 1 ? "Ampliar" : `Abrir ${SHOPS[trade][3]}` })}
      ${on.reason(t)}${on.bring(t, price)}`;
  }
  const head = (face, name, about) =>
    `<header>${tile(face)}<div><h2>${name}${bookLink("negocios")}</h2><small>${about}</small></div></header>`;
  const cost = (place) =>
    `${stallAt(place) < CORNERS ? "" : `<p>Este lugar lo abrió el mercado grande y queda a trasmano: cada nivel vende hasta ${fmt(rated(on.rule(728)))} de oro por hora.</p>`}<p>Cada nivel ocupa a ${on.clerks() === 1 ? "un vecino" : `${on.clerks()} vecinos`}. A la vista queda más oro: lo que esconde el galpón baja un poco con cada nivel.</p>`;

  function panel(t, place) {
    const level = t.levels[place],
      trade = tradeIn(t, place),
      waits = held(t)?.what === place,
      // One that could not begin only says why.
      lost = !waits && t.espera?.what === place ? on.held(t) : "",
      job = t.jobs.find((j) => j.kind === "obra" && j.what === place),
      building = job
        ? `<div class="line">${on.hammer}<span>En obra</span>${on.halt(t, job)}${on.clockTag(job.done)}</div>${on.halting(t, job)}`
        : "";
    if (!level && !job && !waits) {
      const { open, next, taken, total } = pitches(on.rule, t);
      if (!open.length)
        return `${head("pulperia", "Un lugar para un negocio", "Entre las casas del pueblo.")}
          <p>${next ? `Para abrir ${taken.length ? "otro" : "un"} negocio necesitás el mercado en nivel ${next}. En total entran ${total}, y ninguno se repite.` : `Ya tenés tus ${total} negocios.`}</p>
          ${next ? `<button class="quiet" data-site="${MARKET}">Ver el mercado</button>` : ""}`;
      const chosen = on.draft.trade,
        // With nobody to spare, a new shop takes hands away from the country.
        { missing } = worth(on.sums, t, place, chosen || 1, 1);
      return `${lost}${head(chosen ? faceOf(chosen) : "pulperia", "Un negocio nuevo", `Entran ${total} en el pueblo y no se repiten. Elegí los que le sirvan al tuyo.`)}
        ${missing > 0 ? `<p class="why">En el pueblo falta gente: el que atienda un negocio deja el campo, y el campo rinde menos.</p>` : ""}
        ${choices(t, place)}
        ${chosen ? works(t, place, chosen, 1) : ""}${cost(place)}`;
    }
    const [face, about, when] = SHOPS[trade] ?? ["pulperia", "", ""],
      closed = shut(t, place),
      next = on.planned(t, place) + 1;
    const { missing } = worth(on.sums, t, place, trade, level || 1);
    return `${head(face, TRADES[trade], `${level ? `Nivel ${levelAt(t, place)}. ` : ""}${about} ${when}`)}
      ${level ? `<div class="step"><span>Hoy<small>${closed ? "Está cerrado: no ocupa gente ni deja nada." : words(t, place, trade, level)}</small></span></div>` : ""}
      ${level && !closed && trade === STORE ? `<p>${reach(level)}.</p>` : ""}
      ${level && !closed && missing > 0 ? `<p class="why">En el pueblo falta gente. Mientras tanto podés cerrar: los vecinos vuelven al campo.</p>` : ""}
      ${building}
      ${lost}${waits ? on.held(t) : next > TOP ? on.great(t, place) : works(t, place, trade, next)}
      ${
        level
          ? `<div class="keep"><button class="quiet" data-shop="${closed ? "abrir" : "cerrar"}">${closed ? "Volver a abrir" : "Cerrar por un tiempo"}</button>${
              job
                ? ""
                : `<button class="quiet" data-shop="${on.draft.leaving === place ? "dejar" : "preguntar"}">${on.draft.leaving === place ? "Sí, dejarlo" : "Dejar este negocio"}</button>`
            }</div>${on.draft.leaving === place ? `<p class="why">Se pierde lo que gastaste y el lugar queda libre para otro.</p>` : ""}`
          : ""
      }
      ${cost(place)}`;
  }
  /** Whether a town is known for its trade. Only a name: it changes nothing. */
  const fame = (t) => STALLS.reduce((n, p) => n + (t.levels[p] ?? 0), 0) >= 8;
  return { fame, panel, words };
}
