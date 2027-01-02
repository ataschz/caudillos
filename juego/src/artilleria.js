// The artillery on the board: the guns of each park, how they leave with an army
// and what became of them after a battle. The numbers are in
// reglas/artilleria.blood.
import { less, more } from "./cuenta.js";
import { herdOf } from "./establo.js";
import { spareRanks } from "./limite.js";
import { GUNS as GUNNERS } from "../../reglas/metropolis.js";
import { helped } from "./generos.js";
import { PARK } from "./plano.js";
import { recruitable } from "./poblacion.js";
import { priceOf } from "./unidades.js";
import { giftOf } from "../../reglas/mayores.js";

/** The park of guns, for the rules of the great works. */
const GREAT = 14;

/** Where the guns go in the list of the troops, and what the rules call them. */
export const GUNS = 4;
export const CANNON = 3.5;
const BATCH = 8; // the box where the order is typed: draft.n8
const total = (list) => list.reduce((a, b) => a + b, 0);

/** What the rules call whoever is in some place of an army. */
export const kindOf = (place) => (place === GUNS ? CANNON : place + 2);
/** How many people go in an army, with those who serve its guns. */
export const heads = (rule, troops) =>
  total(troops) + (troops[GUNS] ?? 0) * (rule(311) - 1);
/** Mules of the herd that pull the guns of an army. */
export const teams = (rule, troops) => (troops[GUNS] ?? 0) * rule(313);
/** Every gun of somebody, wherever it is, and how many they can look after. */
export function parks(rule, { towns, marches, battles = [] }) {
  const guns = (list) =>
    total(list.map(({ troops }) => (troops && troops[GUNS]) || 0));
  return {
    guns:
      guns([...towns, ...marches, ...battles]) +
      total(
        towns.flatMap((t) =>
          t.jobs.filter((j) => j.kind === "pieza").map((j) => j.qty),
        ),
      ),
    room: total(
      towns.map((t) => rule(310, t.levels[PARK] ?? 0) + giftOf(rule, t, GREAT)),
    ),
  };
}
/** The guns that leave with an army. They never go on their own. */
export const pulled = (t, wanted = 0, others = 0) =>
  others
    ? Math.max(0, Math.min(Math.floor(wanted) || 0, t.troops[GUNS] ?? 0))
    : 0;

/** What a report says about guns, or nothing if there were none. */
export function lostGuns(
  { guns, name, foeName, raid, side, won },
  plural,
  safe,
) {
  if (!guns) return "";
  const many = (n) => plural(n, "cañón", "cañones");
  const line = (who, had, left) =>
    had
      ? `<div class="step"><span>${who}</span><b>${left} <small>de ${had}</small></b></div>`
      : "";
  // Whoever lost has none left; the raiders leave some where they were.
  const [mine, theirs] = side ? [guns.foe, guns.sent] : [guns.sent, guns.foe],
    held = raid && !won && guns.foeLeft;
  const end = guns.taken
    ? won
      ? `Te quedaste con ${many(guns.taken)} de los suyos.`
      : `Se quedaron con ${many(guns.taken)} de los tuyos.`
    : held
      ? `No se llevaron los cañones: ${held === 1 ? "uno todavía sirve" : `${held} todavía sirven`}.`
      : (won ? theirs : mine)
        ? "Los cañones de quien perdió no se salvaron."
        : "";
  return `<h3>Cañones</h3>${line(safe(name), guns.sent, guns.left)}${line(safe(foeName), guns.foe, guns.foeLeft)}${end ? `<p>${end}</p>` : ""}`;
}

/** The panels. `on` gives what the rest of the board already knows how to do. */
export function artillery(on) {
  const { plural, span } = on;
  const many = (n) => plural(n, "cañón", "cañones");

  /** What a park makes, and what a gun is good for. */
  function panel(t) {
    const { rule } = on,
      { guns, room } = parks(rule, on.state),
      crew = rule(311),
      free = Math.max(0, room - guns),
      whole = priceOf(rule, CANNON, on.faction(), t),
      cheaper = helped(rule, t, GUNNERS),
      // Whoever serves it was a neighbour with something to wear.
      needs = { imports: rule(636, CANNON), less: cheaper },
      price = whole.map((v) => Math.ceil(v * (1 - cheaper) - 1e-6)),
      hands = Math.floor(recruitable(rule, t, 2) / crew),
      places = Math.floor(spareRanks(on.state) / crew),
      limit = Math.max(0, Math.min(free, hands, places)),
      most = on.region
        ? on.region.most(t, whole, needs, limit)
        : Math.min(
            limit,
            ...price.map((v, r) => (v ? Math.floor(on.has(t, r) / v) : 50)),
          ),
      count = Math.max(1, Math.min(on.draft[`n${BATCH}`] ?? 1, free || 1)),
      each = rule(9, CANNON, t.levels[PARK]) / on.pace();
    return `<section class="rack"><h3>Cañones</h3>
      <p>Rompen torres y edificios desde donde el mangrullo no llega, y lastiman a los que están apretados. Son lentos: todo el ejército va a su paso. De cerca no se defienden, así que mandalos con quien los cuide.</p>
      <div class="step"><span>Acá</span><b>${t.troops[GUNS] ?? 0}</b></div>
      <div class="step"><span>Entre todos tus pueblos</span><b>${guns} de ${room}</b></div>
      ${
        free
          ? `${on.priceTag(t, price)}
      <div class="count">${less}<input type="number" name="n${BATCH}" min="1" max="${free}" value="${count}" aria-label="Cantidad de cañones">${more}<button data-max="${BATCH}" data-n="${most}">Máx. ${most}</button><button class="go" data-do="piezas">Encargar <small>${span(each)} cada uno</small></button></div>
      <p class="why">${on.short(t, price) || (!hands ? `Faltan hombres: cada cañón lleva ${crew}.` : places ? "" : `No entran más artilleros en tu tropa. En el cuartel ves el límite de todos tus pueblos.`)}</p>
      <p class="why" data-outfit="${CANNON}">${on.region?.terms(t, whole, { ...needs, count }) ?? ""}</p>`
          : `<p class="why">No podés mantener más. Ampliá un parque.</p>`
      }
      <p class="why">Cada uno lleva ${crew} hombres, y ocupa ${crew} lugares del ejército. Para salir lo tiran ${rule(313)} mulas del Establo, que después vuelven. Si perdés la batalla, la mitad queda para el que gana.</p></section>`;
  }
  const order = (t) => [
    {
      count: Math.max(1, on.draft[`n${BATCH}`] ?? 1),
      op: "piezas",
      town: t.id,
    },
    "La maestranza ya está en eso.",
  ];

  /** The row to say how many leave with an army, below its soldiers. */
  function hitch(t) {
    const have = t.troops[GUNS] ?? 0;
    if (!have) return "";
    const some = Math.min(on.draft.guns ?? 0, have);
    const mules = herdOf(t).mules,
      need = some * on.rule(313);
    return `<label>${on.tile("canon")}<span>Cañones</span><input type="number" name="guns" min="0" max="${have}" value="${some}"><button type="button" data-guns="${have}">de ${have}</button></label>${some ? `<p class="why">Con cañones, todos van más despacio. Los tiran ${plural(need, "mula", "mulas")}${need > mules ? `, y en ${on.safe(t.name)} hay ${mules}. Se crían en el Establo` : ""}.</p>` : ""}`;
  }
  /** Whether there are no mules for the guns that were chosen. */
  const stuck = (t, troops) => teams(on.rule, troops) > herdOf(t).mules;
  return { hitch, order, panel, stuck };
}
