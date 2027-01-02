// The caudillo on the board: the respect they have earned, what it takes to
// earn more and the people who follow them for it. The numbers are in
// reglas/respeto.blood.
import { giftOf } from "../../reglas/mayores.js";
import { ask, bookLink } from "./ayuda.js";
import { NATIONS } from "./naciones.js";

/** What is said about somebody on each rung. */
export const RUNGS = [
  "Todavía no se habla de vos",
  "Ya te conocen",
  "Te respetan",
  "Te siguen de todos lados",
];
const NATION_RUNG = 2;
const FEAT = {
  gift: 0,
  treaty: 1,
  barter: 2,
  alms: 3,
  battle: 4,
  raid: 5,
  broken: 6,
  boys: 7,
  chapel: 8,
};
const total = (list) => list.reduce((a, b) => a + b, 0);
/** Nobody has earned anything until the world says so. */
export const NOBODY_YET = {
  abierta: true,
  asked: 0,
  batallas: 0,
  fights: 3,
  men: {},
  room: 6,
  town: 0,
  value: 0,
  victorias: 0,
};
/** Those who follow somebody, by kind of soldier: outlaws carry lances and the
 * people of the nations ride. */
export function ranks(men) {
  const { 0: outlaws = 0, ...riders } = men;
  return [outlaws, 0, total(Object.values(riders))];
}
/** The soldiers of a town who go wherever they are told, with or without their
 * caudillo. */
export const free = (town, respect = NOBODY_YET) => {
  const party = respect.town === town.id ? ranks(respect.men) : [0, 0, 0];
  return [0, 1, 2].map((k) => Math.max(0, town.troops[k] - party[k]));
};
/** The next rung, or nothing for whoever is on the last one. */
export function next(rule, value) {
  const rung = rule(230, value);
  return rung < 3
    ? { at: rule(231, rung + 1), men: rule(232, rung + 1), rung: rung + 1 }
    : undefined;
}

/** The panels. `on` gives what the rest of the board already knows how to do. */
export function respect(on) {
  const { clockTag, fmt, safe, tile } = on;
  const mine = () => on.state.respeto ?? NOBODY_YET;
  const point = (n) =>
    new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 }).format(n);
  const points = (n) =>
    `${point(n)} ${Number(point(n).replace(",", ".")) === 1 ? "punto" : "puntos"}`;
  /** A day of the world, which is shorter in the fast one. */
  const day = () =>
    on.pace() > 1 ? `cada ${fmt(24 / on.pace())} horas` : "por día";
  const worth = (what) => Math.abs(on.rule(233, FEAT[what]));
  const count = () => total(Object.values(mine().men));
  const most = () =>
    on.rule(232, on.rule(230, mine().value)) +
    Math.max(0, ...(on.state.towns ?? []).map((t) => giftOf(on.rule, t, 0)));
  /** Those who are in a town, by kind of soldier. */
  const camped = (t) => (mine().town === t.id ? ranks(mine().men) : [0, 0, 0]);
  const spare = (t) => free(t, mine());
  /** Who they are, in words. */
  const who = (list = ranks(mine().men)) =>
    [
      list[0] && on.plural(list[0], "lancero", "lanceros"),
      list[2] && on.plural(list[2], "jinete", "jinetes"),
    ]
      .filter(Boolean)
      .join(" y ");

  /** In the form of an army, below whether the caudillo goes. */
  const along = (t) =>
    on.draft.hero && total(camped(t))
      ? `<label class="check"><input type="checkbox" name="partida" ${on.draft.partida === false ? "" : "checked"}><span>Con su partida: ${who(camped(t))}</span></label>`
      : "";

  /** What a town cannot send without its caudillo. */
  const bound = (t) =>
    total(camped(t))
      ? `<p class="why">${who(camped(t))} de la partida solo ${total(camped(t)) === 1 ? "sale" : "salen"} con ${safe(on.leader())}.</p>`
      : "";

  const scale = (value) =>
    `<div class="bond fame" role="img" aria-label="${fmt(value)} de 100"><i style="left:${value}%"></i>${[1, 2, 3].map((n) => `<u style="left:${on.rule(231, n)}%"></u>`).join("")}</div>`;

  function followers() {
    const { abierta, men, town } = mine(),
      n = count(),
      room = most();
    const where = on.state.towns.find((t) => t.id === town);
    const rows = Object.entries(men).map(
      ([nation, many]) =>
        `<div class="line">${tile(Number(nation) ? "jinete" : "lancero")}<span>${Number(nation) ? NATIONS[nation].name : "Bandoleros"}<small>${Number(nation) ? "Van a caballo" : "Van de lanceros"}</small></span><b>${fmt(many)}</b></div>`,
    );
    return `<section><h3>Su partida</h3>
      ${n ? `<div class="step"><span>Lo siguen</span><b>${fmt(n)}${room ? ` de ${fmt(room)}` : ""}</b></div>${rows.join("")}<p>${where ? `Están en ${safe(where.name)}, contados con la tropa.` : "Van de camino con la tropa."} Comen y cobran como los demás, y solo salen con tu caudillo.</p>` : `<p>${room ? `Hay lugar para ${fmt(room)}. Llevá a tu caudillo a pelear contra bandoleros: si gana y queda en pie, algunos se van con él.` : `Con ${fmt(on.rule(231, 1))} de respeto lo empiezan a seguir los bandoleros que derrote.`}</p>`}
      ${room ? `<div class="orders"><button class="quiet" data-party="abrir" data-open="${abierta ? 0 : 1}" aria-pressed="${abierta}">${abierta ? "No sumar más bandoleros" : "Volver a sumar bandoleros"}</button>${n && where ? (on.draft.farewell ? "" : '<button class="quiet" data-farewell="1">Despedir a todos</button>') : ""}</div>` : ""}
      ${n && where && on.draft.farewell ? `<div class="recall"><p>Se van ${who()} y no vuelven.</p><button class="go" data-party="despedir">Sí, despedirlos</button><button class="quiet" data-farewell="">No</button></div>` : ""}</section>`;
  }

  const row = (text, n) =>
    `<div class="step"><span>${text}</span><b>${n}</b></div>`;
  /** How it is earned and how it is lost, before anything else about it. */
  const lessons = () =>
    ask(
      "¿Cómo se gana respeto?",
      `${row("Tratado con un pueblo vecino", `+${worth("treaty")}`)}${row("Defender un pueblo tuyo de un malón", `+${worth("raid")}`)}${row("Ayudar a una ciudad en crisis", `hasta +${on.rule(234, 1e6)}`)}${row("Pelear parejo con tu caudillo presente", `+${worth("battle")}`)}${row("Algunas respuestas en el Cabildo", `+${on.rule(289, 7)}`)}${row("Obsequio, trueque o limosna", `+${worth("gift")}`)}
        <p>Son ${on.rule(235, 0, 24, 0)} puntos ${day()} como mucho, y hasta ${on.rule(235, 0, 24, 1)} por pelear. Una batalla es pareja si el otro tenía al menos la mitad de tu fuerza. Si perdés también suma, cuando vos tenías al menos la mitad de la suya. Vale lo mismo si la dirigís vos o se resuelve sola. Atacar a otro jugador no suma ni resta.</p>
        <p>La reputación en una ciudad es otra cosa: es una por ciudad, y sube al comerciar con ella o ayudarla.</p>`,
      { key: "gana", draft: on.draft, page: "respeto" },
    ) +
    ask(
      "¿Cómo se pierde?",
      `${row("Romper un tratado", `−${worth("broken")}`)}${row("Llamar a los muchachos", `−${worth("boys")}`)}${row("Saquear un pueblo con capilla", `−${worth("chapel")}`)}
        <p>Además baja solo un punto cada ${fmt(48 / on.pace())} horas, nunca a menos de tres cuartos de lo mejor que tuviste. Cada temporada arranca de cero.</p>`,
      { key: "pierde", draft: on.draft, page: "respeto" },
    );

  /** Everything about the caudillo. */
  function card() {
    const { batallas, room, value, victorias } = mine(),
      rung = on.rule(230, value),
      ahead = next(on.rule, value);
    return `<header>${on.face()}<div><h2>${safe(on.leader())}${bookLink("respeto")}</h2><small>${on.status()}<br>${on.skill()}</small></div></header>
      ${on.merit()}
      <div class="step stand"><span>Respeto</span><b>${RUNGS[rung]} · ${point(value)}</b></div>${scale(value)}
      <p>${ahead ? `Con ${fmt(ahead.at)} lo ${ahead.rung === 1 ? "siguen" : "pueden seguir"} hasta ${fmt(ahead.men)}${ahead.rung === NATION_RUNG ? ", también jinetes de los pueblos que tengan tratado y amistad con vos" : ""}.` : `Lo pueden seguir hasta ${fmt(most())}, y no hay más arriba.`} ${room >= 0.05 ? `Ahora podés ganar ${points(room)} más.` : `Ya ganaste todo lo que se puede ${day()}.`}</p>
      ${lessons()}
      ${followers()}
      <section><h3>Sus batallas</h3>${row("Peleó tu gente", fmt(batallas))}${row("Ganaron", fmt(victorias))}</section>`;
  }
  /** Its line in the page of a town. */
  const list = () => {
    const n = count();
    return `<button class="chief" data-chief="1">${on.face()}<div><h3>${safe(on.leader())}</h3><small>${on.status()}<br>${on.skill()}<br>Respeto ${fmt(mine().value)}${n ? ` · Lo ${n === 1 ? "sigue" : "siguen"} ${fmt(n)}` : ""}<br>Tocá para ver cómo se gana</small></div></button>`;
  };

  /** To invite riders of a nation: how many would come, for how much food, and
   * what stops them. */
  function guests({ until, value }, t) {
    const { asked, men, town } = mine(),
      now = on.now();
    const room = Math.max(0, most() - count()),
      many = Math.min(on.rule(240, 0), room || on.rule(240, 0));
    const why =
      until <= now
        ? "Primero hace falta un tratado."
        : value < on.rule(108, 2)
          ? "Todavía no confían tanto en vos."
          : on.rule(230, mine().value) < NATION_RUNG
            ? `Tu caudillo necesita ${fmt(on.rule(231, NATION_RUNG))} de respeto y tiene ${fmt(mine().value)}.`
            : !on.ready(t)
              ? `Tu caudillo tiene que estar sano y en ${safe(t.name)}.`
              : total(Object.values(men)) && town !== t.id
                ? "Su partida está en otro lado."
                : !room
                  ? "En su partida no entra más gente."
                  : asked > now
                    ? `Hay que esperar ${clockTag(asked)}`
                    : "";
    return { food: many * on.rule(240, 1), many, why };
  }

  /** What a report of a battle says about it. */
  const detail = (r) =>
    (r.followers
      ? `<p>${r.followers === 1 ? "Un bandolero se sumó" : `${fmt(r.followers)} bandoleros se sumaron`} a la partida de tu caudillo.</p>`
      : "") +
    (r.respect >= 0.05
      ? `<p>Ganaste ${points(r.respect)} de respeto.</p>`
      : "");

  return { along, bound, camped, card, detail, guests, list, spare };
}
