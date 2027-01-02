// Trading with other people: who is within reach, what fits in the carts and
// what is missing for a deal, in words.
import { wares } from "./game.js";
import { BEASTS, drove, HORSE, isBeast } from "./establo.js";
import { giftOf } from "../../reglas/mayores.js";
import { helped, isWare, WARE_NAMES, wareIn } from "./generos.js";
import { CARTS as CARTWRIGHTS, REACH } from "../../reglas/metropolis.js";
import { STORE, working } from "../../reglas/negocios.js";

const SHOP = 9,
  SAWMILL = 2;

export const OPENS = 3; // level of the market that starts making deals
export const KIN = -1; // an offer to nobody by name, only to one's own faction
export const CARTS = 0; // pace of the carts, for the rules
const number = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });
const fmt = (n) => number.format(Math.floor(n));
const total = (goods) => goods.reduce((a, b) => a + b, 0);

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** How far a market can deal. Friends are reached from twice as far, and with
 * animals everybody is much closer: they walk. */
export const reach = (rule, town, friend, herd = false) =>
  rule(49, town.levels[SHOP], friend ? 1 : 0) *
    (herd ? rule(332) : 1) *
    (1 + helped(rule, town, REACH)) +
  working({ shops: [], ...town }, STORE) +
  giftOf(rule, town, SHOP, 1);
/** What all the carts of a market take, with the great works of the town and
 * what a great city close by adds. */
export const fleetOf = (rule, town, level = town.levels[SHOP]) =>
  Math.floor(
    (rule(21, level) + giftOf(rule, town, SHOP, 2)) *
      (1 + helped(rule, town, CARTWRIGHTS) + giftOf(rule, town, SAWMILL, 1)),
  );
/** People a town can offer a deal to, the closest first. */
export function partners(rule, from, towns, faction, herd = false) {
  return towns
    .map((t) => ({ ...t, far: distance(from, t) }))
    .filter((t) => t.far <= reach(rule, from, t.faction === faction, herd))
    .sort((a, b) => a.far - b.far);
}
/** Those to choose from, friends apart: the closest and whoever is chosen. */
export function circles(near, faction, chosen, most = 60) {
  const some = near.filter((t, n) => n < most || t.id === chosen);
  return [
    some.filter((t) => t.faction === faction),
    some.filter((t) => t.faction !== faction),
  ];
}
/** Room left in the carts, also before the server says it. */
export const room = (rule, town) => town.carts ?? fleetOf(rule, town);

/** Why a load does not fit, and what to do about it. The carts are those of the
 * market: some may be away or keep what is on offer. `fleet` is what all of
 * them take, and `need` says what the load is. A price is `fixed`: nobody can
 * send less. */
export function crammed({ carts, load, fleet, need = "", fixed }) {
  const asks = need && `, y ${need} ${fmt(load)}`;
  if (load > fleet)
    return `Todas las carretas de tu mercado juntas llevan ${fmt(fleet)}${asks}. ${fixed ? "Ampliá" : "Mandá menos o ampliá"} el mercado.`;
  return carts < 1
    ? "Todas las carretas de tu mercado están de viaje o guardan lo que ofreciste. Esperá que vuelvan, retirá una oferta o ampliá el mercado."
    : `En las carretas libres de tu mercado entran ${fmt(carts)}${asks}. Las otras viajan o guardan lo que ofreciste: esperá que vuelvan, retirá una oferta o ampliá el mercado.`;
}
/** What stops a load from leaving, or nothing. */
export function loading({
  goods,
  has,
  carts,
  fleet = Infinity,
  chosen = "elegiste",
}) {
  const lack = goods.findIndex((v, r) => v > has[r]);
  if (lack >= 0) return `Tenés ${amountOf(lack, has[lack])}.`;
  const load = total(goods);
  if (load > carts) return crammed({ carts, load, fleet, need: chosen });
  return "";
}
/** An amount of anything that changes hands: "120 de oro" or "3 mulas". */
export const amountOf = (kind, n) =>
  isBeast(kind)
    ? drove(kind, Math.floor(n))
    : `${fmt(n)} de ${(isWare(kind) ? WARE_NAMES[wareIn(kind)] : wares[kind]).toLowerCase()}`;
/** What stops one side of a deal from leaving a town, or nothing. Animals go on
 * foot and take no room in the carts. */
function parting(kind, n, { has, ...more }) {
  if (isBeast(kind))
    return n > has[kind]
      ? `En el pueblo tenés ${has[kind] ? drove(kind, has[kind]) : `cero ${BEASTS[kind - HORSE].many}`}.`
      : "";
  const goods = has.map((_, r) => (r === kind ? n : 0));
  return loading({ goods, has, ...more });
}
/** What stops an offer from being made, or nothing. `worth` is what one of each
 * kind counts as. */
export function haggling({
  give,
  given,
  ask,
  asked,
  has,
  carts,
  fleet,
  most,
  worth = () => 1,
}) {
  if (give === ask) return "Pedí algo distinto de lo que das.";
  if (!(given >= 1) || !(asked >= 1)) return "Poné cuánto das y cuánto pedís.";
  const stop = parting(give, given, { has, carts, fleet });
  if (stop) return stop;
  const mine = given * worth(give),
    theirs = asked * worth(ask);
  if (theirs > mine * most) {
    const top = Math.floor((mine * most) / worth(ask));
    return top
      ? `Podés pedir hasta ${most === 2 ? "el doble" : `${most} veces`} de lo que das: ${isBeast(ask) ? drove(ask, top) : fmt(top)}.`
      : `Es muy poco. Por ${amountOf(ask, 1)} ofrecé por lo menos ${amountOf(give, Math.ceil(worth(ask) / most / worth(give)))}.`;
  }
  if (mine > theirs * most) {
    const least = Math.ceil(mine / most / worth(ask));
    return `Estás regalando. Pedí por lo menos ${isBeast(ask) ? drove(ask, least) : fmt(least)}.`;
  }
  return "";
}
/** What stops somebody from taking an offer, or nothing. */
export function taking({ offer, has, carts, fleet, space }) {
  const stop = parting(offer.ask, offer.asked, {
    has,
    carts,
    fleet,
    chosen: "este trato pide",
  });
  if (stop) return { stop, note: "" };
  return {
    stop: "",
    note:
      !isBeast(offer.give) && !isWare(offer.give) && space < offer.given
        ? `Ojo: hoy en tu galpón entran solo ${fmt(Math.max(0, space))}.`
        : "",
  };
}
/** Of some offers only how far they come from is known. */
const away = (o, town) => (o.x === null ? o.far : distance(o, town));
/** Offers for a town, those made to it by name first and then the closest. */
export function within(offers, town) {
  return offers
    .filter((o) => !o.mine && o.takers.includes(town.id))
    .sort(
      (a, b) =>
        (b.to === town.id) - (a.to === town.id) ||
        away(a, town) - away(b, town),
    );
}
/** Offers somebody made to one of my towns by name. */
export const proposals = (offers, towns) =>
  offers.filter((o) => !o.mine && towns.some((t) => t.id === o.to));

/** Hours between the loads that leave on their own. Zero is only once. */
export const EVERY = [0, 1, 2, 3, 4, 6, 8, 12, 24];
export const DAILY = 24;
export const CONVOYS = 5; // that each market may have
const two = (n) => String(n).padStart(2, "0");
/** An hour of the day as the clock of whoever is looking says it. */
export const clockOf = (t) => {
  const date = new Date(t);
  return `${two(date.getHours())}:${two(date.getMinutes())}`;
};
/** Next time that clock says an hour, from a moment on. */
export function nextTime(clock, now) {
  const [h, m] = /^\d\d:\d\d/.test(clock) ? clock.split(":").map(Number) : [];
  if (h === undefined) return null;
  const date = new Date(now);
  date.setHours(h, m, 0, 0);
  if (date.getTime() <= now) date.setDate(date.getDate() + 1);
  return date.getTime();
}
export const rhythm = (every, at) =>
  every === DAILY
    ? `Todos los días a las ${clockOf(at)}`
    : every === 1
      ? "Cada hora"
      : `Cada ${every} horas`;
/** What stops some loads from being arranged, or nothing. What is in the store
 * now does not matter: each one takes what there is. */
export function arranging({ goods, most, already }) {
  if (already >= CONVOYS)
    return `Ya programaste ${CONVOYS} envíos desde este mercado. Cancelá uno para sumar otro.`;
  const load = total(goods);
  if (load > most)
    return `Por viaje entran ${fmt(most)}, y elegiste ${fmt(load)}.`;
  return "";
}
/** How the last one went, if it did not take everything. */
export function shortfall({ loot, sent, why }) {
  if (why === "demora")
    return "El anterior todavía está en viaje. Sale en la próxima vuelta.";
  if (sent < 0 || sent >= total(loot)) return "";
  const cause =
    {
      carretas: "faltaban carretas libres",
      cerco: "el pueblo tiene el cerco cerrado",
      lleno: "allá no entraba más",
    }[why] ?? "no había más en el galpón";
  return sent
    ? `La última salió con ${fmt(sent)}: ${cause}.`
    : `La última no salió: ${cause}.`;
}
