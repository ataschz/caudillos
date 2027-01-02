// Whoever goes by on the map: who was meant by a tap and what is told about
// them. Of somebody else there is only what the server sends for the map: whose
// they are, whether they go on wheels and, from a mangrullo, how many. Nothing
// here may say more than that.
import { safe } from "./game.js";
import { isRaid, raid } from "./naciones.js";

/** What goes on wheels, of those of one's own. */
export const CARTS = new Set([
  "comercio",
  "venta",
  "fundar",
  "abasto",
  "guardia",
  "puesto",
  "veta",
]);
/** Not goods: people who are going to stay somewhere. */
const PEOPLE = ["fundar", "veta", "puesto", "guardia"];
/** How far from a rider a finger may land, in pixels. */
const FINGER = 22;
/** What stands still wins unless the rider is clearly closer. */
const EDGE = 4;

/** The one that was meant, among those on screen, or nothing. `rest` is how far
 * the closest town, post or place was. */
export function closest(walkers, px, py, rest = Infinity) {
  let best,
    far = Math.min(FINGER, rest - EDGE);
  for (const w of walkers) {
    const d = Math.hypot(w.px - px, w.py - py);
    if (d >= far) continue;
    far = d;
    best = w;
  }
  return best;
}
/** Those who are on top of a place, once each. */
export function around(walkers, x, y, except) {
  const seen = new Set([except]);
  return walkers.filter((w) => {
    if (seen.has(w.key) || Math.hypot(w.x - x, w.y - y) > 0.8) return false;
    seen.add(w.key);
    return true;
  });
}

/** How many come to attack, if a mangrullo saw them. */
export const strength = (size, plural) =>
  size === null
    ? "Vas a saber cuántos son si los ve un mangrullo tuyo."
    : `${plural(size, "hombre", "hombres")}.`;

const capital = (text) => text[0].toUpperCase() + text.slice(1);

/** The panels. `on` gives what the board already knows. */
export function encounters(on) {
  const { clockTag, plural } = on;
  /** Everything there is with that key. The first one tells more. */
  function find(key) {
    const { state, country } = on,
      is = (m) => String(m.id) === key;
    const own = state.marches.find(is);
    if (own) return { own };
    const ride = (state.rides ?? []).find((r) => rideKey(r) === key);
    if (ride) return { ride };
    const threat = state.threats.find(is);
    if (threat) return { threat };
    const thief = (state.robos ?? []).find(is);
    if (thief) return { thief };
    const guest = (state.incoming ?? []).find(is);
    if (guest) return { guest };
    const row = (country.armies ?? []).find(([id]) => String(id) === key);
    if (!row) return {};
    const [id, , , , , faction, cart, user, size] = row;
    return { other: { id, faction, cart, user, size } };
  }

  const whose = (user) => (isRaid(user) ? raid(user) : safe(user));
  const mine = (m) =>
    m.kind === "chasqui"
      ? m.jinetes > 1
        ? "Tus chasquis"
        : "Tu chasqui"
      : PEOPLE.includes(m.kind)
        ? "Tu gente"
        : CARTS.has(m.kind)
          ? "Tus carretas"
          : "Tu tropa";
  /** Riders whom nobody counted may be an army or only a chasqui. */
  const stranger = ({ cart, size, user, faction }) =>
    user === "Chasqui" && faction < 0 && !cart
      ? "Chasqui"
      : isRaid(user)
        ? capital(raid(user))
        : `${cart ? "Carretas" : size > 0 ? "Ejército" : "Jinetes"} de ${safe(user)}`;

  /** What they are called, without markup of its own. */
  function name(key) {
    const { own, ride, threat, thief, guest, other } = find(key);
    if (own) return mine(own);
    if (ride) return "Tu chasqui";
    if (guest)
      return `${guest.troops ? "Tropa" : "Carretas"} de ${safe(guest.user)}`;
    if (threat || thief) return capital(whose((threat ?? thief).user));
    return other ? stranger(other) : "";
  }

  const count = (size) =>
    size === null || size === undefined
      ? "Desde un mangrullo quizás los puedas contar."
      : size > 0
        ? `Son ${plural(size, "persona", "personas")}.`
        : "No llevan soldados.";
  const arrival = (at, word = "Llegan") =>
    `<div class="step"><span>Falta<small>${word} ${on.day(at)}</small></span><b>${clockTag(at)}</b></div>`;

  function about(key, spot) {
    const { own, ride, threat, thief, guest, other } = find(key),
      here = spot ? on.where(Math.round(spot.x), Math.round(spot.y)) : "",
      title = name(key),
      me = on.me().faction;
    if (own) {
      const rider = own.kind === "chasqui";
      return `${on.head(rider ? "chasqui" : CARTS.has(own.kind) ? "carreta" : "jinete", me, title, here)}
        ${rider ? on.errand(own) : `<div class="step"><span>${{ llega: "Llegan a", vuelve: "Vuelven a" }[on.way(own)] ?? "Van a"}</span><b>${on.name(own.x, own.y)}</b></div>${arrival(own.arrive)}${on.journey(own)}`}`;
    }
    if (ride)
      return `${on.head("chasqui", me, title, here)}<p>Trae noticias de tu tropa: vio algo nuevo. Cuando llegue, lo ves en el mapa.</p>${arrival(ride.arrive, "Llega")}`;
    if (guest)
      return `${on.head(guest.troops ? "jinete" : "carreta", me, title, here)}<p>Vienen a un pueblo tuyo.</p>${arrival(guest.arrive)}${on.visitor(guest)}`;
    if (threat || thief) {
      const { arrive, size, town } = threat ?? thief,
        place = safe(on.state.towns.find((t) => t.id === town)?.name ?? "");
      return `${on.head(isRaid((threat ?? thief).user) ? "lanza" : "jinete", 2, title, here)}
        <p>${threat ? `Vienen a atacar ${place || "un pueblo tuyo"}.` : `Se llevan lo de ${place || "un pueblo tuyo"}.`} ${count(size)}</p>${arrival(arrive)}
        <button class="quiet" data-tab="pueblo">Ver qué hacer</button>`;
    }
    if (!other)
      return "<h2>Ya no se ve</h2><p>Llegó a destino o salió de lo que ven los tuyos.</p>";
    const { cart, faction, size, user } = other,
      person = faction >= 0;
    if (!person && user === "Chasqui")
      return `${on.head("chasqui", -1, title, here)}<p>De lejos no se sabe de quién es. Para leer el recado, marcá Detener chasquis en la posta o en un puesto.</p>`;
    return `${on.head(cart ? "carreta" : "jinete", person ? faction : -1, title, `${person ? `${on.factionOf(faction)}. ` : ""}${here}`)}
      <p>${cart ? "Pueden llevar mercadería, víveres o gente: de afuera no se ve." : size > 0 ? "" : size === 0 ? "" : "Puede ser un ejército o un chasqui: desde lejos no se distingue."} ${cart && size === 0 ? "" : count(size)}</p>
      <p class="why">Los ves porque pasan cerca de los tuyos. A dónde van no se sabe.</p>
      ${person ? on.letter(user, faction) : ""}`;
  }
  /** Those who are in the same place, to choose any of them. */
  function crossing(x, y, except) {
    const all = around(on.walkers(), x, y, except).filter((w) => name(w.key));
    return all.length
      ? `<section class="crossing"><h3>${except ? "En el mismo lugar" : "Pasan por acá"}</h3>${all.map((w) => `<button class="write" data-rider="${w.key}">${name(w.key)}</button>`).join("")}</section>`
      : "";
  }
  return {
    card(key) {
      const spot = on.walkers().find((w) => w.key === key);
      return `${about(key, spot)}${on.cross?.challenge(key) ?? ""}${spot ? crossing(spot.x, spot.y, key) : ""}`;
    },
    crossing,
  };
}
/** News riders have no number of their own. */
export const rideKey = ({ arrive, depart }) => `r${depart}-${arrive}`;
