// Levels 11 to 15 of every building, on the board: what each one gives and asks
// for, before and while it is raised. One at a time for each caudillo, in any of
// their towns. The numbers are in reglas/mayores.blood and the reasons in
// docs/obras-mayores.md.
import { rushing } from "./apuro.js";
import { bookLink } from "./ayuda.js";
import { WARES as NAMED } from "../../reglas/generos.js";
import {
  billOf,
  breachesOf,
  CHAPEL,
  fineOf,
  giftAt,
  giftOf,
  greatAt,
  masterOf,
  MOAT,
  patchOf,
  raisedAt,
  standingAt,
} from "../../reglas/mayores.js";
import { counters, tradeAt } from "../../reglas/negocios.js";

export { CHAPEL, finery, giftAt, giftOf } from "../../reglas/mayores.js";

const TOP = 10,
  GOLD = 2,
  STORE = 5;
/** The goods of other regions, to begin a line with. */
const WARES = NAMED.map(({ name }) => name[0].toUpperCase() + name.slice(1));
const percent = (v) => `${Math.round(v * 100)} %`;
const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
const number = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });

/** What n great works of a building give, in words. `k` are the gifts. */
const TELLS = {
  0: (_, k) => `${k[0]} lugares más en la partida de tu caudillo`,
  1: (_, k) =>
    `Todas las chacras del pueblo rinden ${percent(k[0])} más, y con sequía el pueblo pierde ${percent(k[1])} menos`,
  2: (_, k) =>
    `Todos los aserraderos del pueblo rinden ${percent(k[0])} más, y las carretas cargan ${percent(k[1])} más`,
  3: (rule, k) =>
    `Todas las minas del pueblo rinden ${percent(k[0])} más, y agotadas no bajan del ${percent(rule(398, TOP, 1) + k[1])}`,
  4: (rule, k) =>
    `Todas las canteras del pueblo rinden ${percent(k[0])} más, y agotadas no bajan del ${percent(rule(398, TOP, 1) + k[1])}`,
  5: (_, k) =>
    `Un depósito con ${number.format(k[0])} de cada recurso que nadie puede saquear, además de lo que ya esconde el galpón. Los géneros no entran`,
  6: (_, k) => `Un arrabal con lugar para ${k[0]} personas más`,
  7: (_, k) =>
    `Entrena ${k[0] + 1} tandas a la vez, y cada una tarda ${percent(k[1])} menos`,
  8: (_, k) => `Ve ${k[0]} leguas más lejos y descubre a más espías`,
  9: (_, k) =>
    `${many(k[0], "lugar más", "lugares más")} para negocios, con menos clientela, tratos ${k[1]} leguas más lejos y carretas para ${number.format(k[2])} más`,
  10: (_, k) =>
    `Todas las vaquerías del pueblo rinden ${percent(k[0])} más, en cueros y en carne`,
  11: (_, k) =>
    `Las carretas de este pueblo tardan ${percent(k[0])} menos en el camino`,
  12: (_, k) =>
    `${many(k[0], "mejora puede llegar", "mejoras pueden llegar")} al nivel 4`,
  13: (rule, k) =>
    `Se salva el ${percent(rule(266, TOP + k[0], 0, 0))} de los que caen, y el ${percent(rule(266, TOP + k[0], 0, 2))} si pierden lejos`,
  14: (_, k) =>
    `Mantiene ${many(k[0], "cañón más", "cañones más")}, y los cañones tardan ${percent(k[1])} menos en el camino`,
  20: (_, k) =>
    `Lugar para ${k[0]} más de cada animal, y los jinetes que salen de acá tardan ${percent(k[1])} menos`,
  21: (_, k) =>
    `Una muralla de adobe: para cercar este pueblo hacen falta ${percent(k[0])} más soldados`,
  22: (_, k) => `Este oficio rinde ${percent(k[0])} más`,
  30: (_, k, trade) =>
    `Este negocio rinde ${percent(k[fineOf(trade)])} más, con la misma gente adentro`,
  31: (_, k) => `Una iglesia: ${k[0]} puntos más de lealtad en el pueblo`,
};
export const tells = (rule, work, n, trade = 0) =>
  TELLS[work](
    rule,
    [0, 1, 2].map((k) => rule(724, work, n, k)),
    trade,
  );
const tradeIn = (t, place) => tradeAt(t.shops ?? [], place);

/** The level that a sign or a title shows. */
export const levelAt = (t, place) =>
  (place === CHAPEL ? TOP : (t.levels[place] ?? 0)) + raisedAt(t, place);
/** The level that a great work brings, whatever happened under it since. */
export const nextAt = (t, place) => TOP + (t.grand?.[place] ?? 0) + 1;
/** What the lot of a place gives over its level 10. */
export const bonusAt = (rule, t, place) => 1 + giftAt(rule, t, place);
/** The great work that somebody has going on, with its town, if there is one. */
export const ongoing = (towns) => {
  for (const t of towns) {
    const job = t.jobs.find((j) => j.kind === "mayor");
    if (job) return { job, t };
  }
};

/** The panels. They know the board through what they are given. */
export function greatworks(on) {
  const { clockTag, fmt, priceTag, safe, short, span } = on;
  const stock = (t, which) => Math.floor(t.wares?.stock?.[which] ?? 0);
  const row = (name, note, value, kind = "") =>
    `<div class="step ${kind}"><span>${name}${note ? `<small>${note}</small>` : ""}</span><b>${value}</b></div>`;
  const takes = (t, seconds) => (seconds * on.slow(t)) / on.pace();

  /** What a place already has over its level 10. Those of a lot are for all the
   * lots of its kind. */
  const today = (t, place) => {
    const { rule } = on,
      other = masterOf(t, place),
      from = other < 0 ? place : other,
      n = raisedAt(t, from),
      counts = standingAt(t, from);
    if (!n) return "";
    const has = row(
      "Por sus obras mayores",
      counts
        ? `${tells(rule, greatAt(from, t.land), counts, tradeIn(t, from))}.`
        : "Con tantas brechas, la muralla no cuenta.",
      `Nivel ${TOP + n}`,
      "gift",
    );
    return place === STORE ? has + safeguarded(t) : has;
  };
  /** All that nobody can take out of a great store, and what they still can. */
  function safeguarded(t) {
    const { rule } = on,
      vault = giftOf(rule, t, STORE),
      hidden = rule(5, t.levels[STORE]),
      shown = counters(t.levels);
    return row(
      "A salvo de un saqueo",
      `${shown ? `De oro, ${fmt(vault + Math.floor(hidden * rule(306, shown)))}, porque los negocios lo muestran. ` : ""}De los géneros, solo lo que esconde cualquier galpón.`,
      `${fmt(vault + hidden)} de cada recurso`,
    );
  }
  /** The breaches that the guns left in the walls, and how to close them. */
  function breaches(t, place) {
    const n = place === MOAT ? breachesOf(t) : 0;
    if (!n) return "";
    const job = t.jobs.find((j) => j.kind === "brecha"),
      open = n - (job?.qty ?? 0),
      { goods, seconds } = patchOf(on.rule),
      price = goods.map((v) => v * open);
    return `<section class="grand"><h3>${many(n, "brecha", "brechas")} en la muralla</h3>
      <p>Las abren los cañones de un sitio. Cada una le saca un nivel de efecto, pero lo construido no se pierde.</p>
      ${job ? `<div class="line">${on.hammer}<span>Cerrando ${many(job.qty, "brecha", "brechas")}</span>${clockTag(job.done + (job.qty - 1) * job.each)}</div>` : ""}
      ${
        open > 0
          ? `${priceTag(t, price)}<button class="go" data-do="patch" ${price.some((v, r) => v > (t.res[r] ?? 0)) ? "disabled" : ""}>${open === 1 ? "Cerrar la brecha" : `Cerrar las ${open}`} <small>${span(takes(t, seconds * open))}</small></button>
      <p class="why" data-why="${price}">${short(t, price)}</p>
      <p class="why">No ocupa a tu maestro de obra ni a tus cuadrillas. Con el pueblo sitiado no se puede.</p>`
          : ""
      }</section>`;
  }
  /** The rest of the levels, for whoever is choosing what to begin. */
  function ladder(work, from, t, trade) {
    const most = on.rule(725, 0);
    if (from > most) return "";
    const rows = Array.from({ length: most - from + 1 }, (_, i) => {
      const n = from + i,
        { seconds, wares } = billOf(on.rule, work, TOP + n);
      return `<li><b>Nivel ${TOP + n}</b> ${tells(on.rule, work, n, trade)}.<small>${span(takes(t, seconds))}. ${wares.map(([which, v]) => `${WARES[which]}: ${fmt(v)}`).join(". ")}.</small></li>`;
    });
    return `<details class="tuck" data-fold="mayores" ${on.draft.mayores ? "open" : ""}><summary>Qué dan los niveles que siguen</summary><ul class="ladder">${rows.join("")}</ul></details>`;
  }
  /** The one that is being raised here, and how to call it off. */
  function working(t, job) {
    const { done, id, what } = job;
    const level = nextAt(t, what),
      work = greatAt(what, t.land),
      { goods, wares } = billOf(on.rule, work, level),
      back = on.rule(472);
    const asked =
      on.draft.halt === id
        ? `<section class="halting"><h3>¿Cancelar esta obra mayor?</h3><p>Vuelve la mitad de lo que costó:</p>${on.loot(goods.map((v) => Math.floor(v * back)))}<p>${wares.map(([which, v]) => `${WARES[which]}: ${fmt(Math.floor(v * back))}`).join(". ")}. De los otros recursos, lo que no entre en tu galpón se pierde.</p>
          <div class="sure"><button class="go" data-do="fell" data-job="${id}">Sí, cancelar</button><button class="quiet" data-do="unhalt">Seguir la obra</button></div></section>`
        : "";
    return `<section class="grand"><div class="line">${on.hammer}<span>Obra mayor: nivel ${level}<small>${tells(on.rule, work, level - TOP, tradeIn(t, what))}.</small></span>${asked ? "" : `<button class="quiet halt" data-do="halt" data-job="${id}" aria-label="Cancelar la obra mayor">Cancelar</button>`}${clockTag(done)}</div>${asked || rushing(on, t, job, level)}</section>`;
  }
  const here = (t, place) => {
    const going = ongoing(on.state.towns);
    return going?.t.id === t.id && going.job.what === place && going.job;
  };
  /** What goes over the next level of a building that is not in its level 10:
   * a siege brought it down, or the great works are in another lot. */
  const over = (t, place) => {
    const job = here(t, place);
    return (
      (masterOf(t, place) < 0 ? "" : today(t, place)) +
      breaches(t, place) +
      (job ? working(t, job) : "")
    );
  };
  /** What goes in the panel of a building that reached its level 10. */
  function panel(t, place) {
    // Before the revision begins, the tenth is still the last one.
    if (!t.grand)
      return place === CHAPEL ? "" : "<p>Ya está en el nivel máximo.</p>";
    const { rule } = on,
      work = greatAt(place, t.land),
      n = nextAt(t, place) - TOP,
      going = ongoing(on.state.towns),
      first = today(t, place) + breaches(t, place),
      job = here(t, place),
      other = masterOf(t, place);
    if (job) return first + working(t, job);
    if (other >= 0)
      return `${first}<p>Las obras mayores valen para todos los lotes iguales, y las de este pueblo van en otro.</p><button class="quiet" data-site="${other}">Ver ese lote</button>`;
    if (n > rule(725, 0)) return `${first}<p>Ya está en el nivel máximo.</p>`;
    const level = TOP + n,
      { goods, seconds, wares } = billOf(rule, work, level),
      home = rule(725, 2);
    const lacks = wares.some(([which, v]) => stock(t, which) < v);
    const why = going
      ? `Tu maestro de obra hace una obra mayor a la vez, y ya tiene una en ${safe(going.t.name)}.`
      : t.levels[0] < home
        ? `Necesitás la comandancia en nivel ${home}.`
        : place !== CHAPEL && t.levels[place] < TOP
          ? `Primero tiene que terminar el nivel ${TOP}.`
          : "";
    return `${first}<section class="grand"><h3>Obra mayor: nivel ${level}${bookLink("obras-mayores")}</h3>
      <p>${tells(rule, work, n, tradeIn(t, place))}.</p>
      ${priceTag(t, goods)}
      ${wares.map(([which, v]) => row(WARES[which], `Tenés ${fmt(stock(t, which))}`, fmt(v), stock(t, which) < v ? "lack" : "")).join("")}
      <button class="go" data-do="mayor" data-place="${place}" data-level="${level}" ${why || lacks ? "disabled" : ""}>Empezar <small>${span(takes(t, seconds))}</small></button>
      <p class="why" data-why="${goods}">${short(t, goods)}</p>
      ${why ? `<p class="why">${why}</p>` : lacks ? '<p class="why">Lo que no se hace en tu tierra se consigue con tratos del mercado o en las ciudades.</p>' : ""}
      <p class="why">Se hace una a la vez entre todos tus pueblos, y una temporada no alcanza para todas: elegí en qué se destaca este.</p>
      ${ladder(work, n + 1, t, tradeIn(t, place))}${on.bring(t, goods)}</section>`;
  }
  return { over, panel, today };
}
