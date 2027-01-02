// What somebody has in all their towns together, goods and soldiers, and which
// of them can send what another one is missing for a work.
import { GUNS } from "./artilleria.js";
import { abroad } from "./auxilio.js";
import { bookLink } from "./ayuda.js";

const FOOD = 0,
  GOLD = 2;
/** Hours of what a town spends that stay in it when another one asks. */
const KEEP = 24;
/** Towns that are offered at once. */
const MOST = 3;
/** Marches that leave their load where they arrive. */
const LADEN = ["comercio", "vuelta"];
/** Errands of one's own soldiers and settlers. */
const ERRANDS = [
  "ataque",
  "fundar",
  "guardia",
  "mangrullo",
  "persecucion",
  "cruce",
  "puesto",
  "refuerzo",
  "veta",
];
/** Everybody who is counted, in the order of a town: face and name. */
const RANKS = [
  ["lancero", "Lanceros"],
  ["fusilero", "Fusileros"],
  ["jinete", "Jinetes"],
  ["carreta", "Carretas de colonos"],
  ["canon", "Cañones"],
];
const NONE = RANKS.map(() => 0);
/** Settlers' carts are not prepared any more, and guns are for a few: only for
 * whoever has one. */
const ranks = (...counts) =>
  RANKS.map((rank, k) => [...rank, k]).filter(
    ([, , k]) => k < 3 || counts.some((n) => n[k]),
  );
const sum = (list) => list.reduce((a, b) => a + b, 0);
const add = (a, b) => a.map((n, r) => n + (b?.[r] ?? 0));

/** Loads of one's own, or bought, that are on their way to a town. */
export const inbound = (marches, incoming, t) => [
  ...marches.filter(
    (m) => LADEN.includes(m.kind) && m.x === t.x && m.y === t.y && sum(m.loot),
  ),
  ...incoming.filter((m) => m.town === t.id && sum(m.loot ?? [])),
];
/** Carts with goods that are nobody else's yet: help for a friend is a gift. */
export const isCart = (m) =>
  m.kind === "abasto" || m.kind === "comercio" || !!m.ayuda;
/** Carts on the way back are heading to the town they left. */
export const homebound = (m, towns) =>
  isCart(m) &&
  towns.some((o) => o.id === m.origin && o.x === m.x && o.y === m.y);
/** Who can still turn round. What was sold cannot, nor carts that did not leave
 * a town of one's own. */
export const recallable = (m, towns) =>
  ERRANDS.includes(m.kind) ||
  (isCart(m) && towns.some((o) => o.id === m.origin) && !homebound(m, towns));
/** What is still missing to pay a price, with what is about to arrive. */
export const missing = (price, stock, loads) => {
  const have = loads.reduce((all, m) => add(all, m.loot), stock);
  return price.map((v, r) => Math.max(0, Math.ceil(v - have[r])));
};
/** What a town can part with: nobody is left without bread or pay for a day. */
export const spare = (stock, rates) =>
  stock.map((v, r) =>
    Math.max(
      0,
      Math.floor(
        v - (r === FOOD || r === GOLD ? Math.max(0, -rates[r]) * KEEP : 0),
      ),
    ),
  );
/** What a town would send of what is missing, in the carts it has free. */
export function load(lack, has, carts) {
  let left = Math.floor(carts);
  return lack.map((v, r) => {
    const n = Math.min(v, has[r], left);
    left -= n;
    return n;
  });
}
/** Who can help, whoever sends everything first and then the closest. */
export const rank = (helpers) =>
  helpers
    .filter((h) => sum(h.goods))
    .sort((a, b) => b.whole - a.whole || a.seconds - b.seconds);

/** Where all the soldiers of somebody are, and those who are still training. */
export function roll({ towns, marches, posts = [], battles = [], auxilio }) {
  const all = (list) => list.reduce((n, o) => add(n, o.troops), NONE);
  const places = towns.map((t) => {
    const training = [...NONE];
    for (const j of t.jobs)
      if (j.kind === "tropa") training[j.what - 2] += j.qty;
      else if (j.kind === "pieza") training[GUNS] += j.qty;
    return { town: t, troops: add(NONE, t.troops), training };
  });
  const road = all(marches),
    guard = all(posts),
    lent = add(NONE, abroad({ auxilio })),
    // Those who defend are still counted in their town.
    fight = all(battles.filter((b) => b.side === 0 && b.troops));
  return {
    places,
    road,
    guard,
    lent,
    fight,
    total: [all(places), road, guard, lent, fight].reduce(add),
    training: places.reduce((n, p) => add(n, p.training), NONE),
  };
}

/** The panels. They know the board through what they are given. */
export function stores({
  cap,
  carts,
  clockTag,
  crossed,
  draft,
  fmt,
  goods,
  hoard,
  leader,
  now,
  pace,
  safe,
  span,
  state,
  tile,
  travel,
  wares,
}) {
  const towns = () => state().towns;
  const loads = (t) => inbound(state().marches, state().incoming ?? [], t);
  const nothing = () => goods.map(() => 0);
  const signed = (n) => {
    const r = Math.round(n * pace());
    return `${r < 0 ? "−" : "+"}${fmt(Math.abs(r))}/h`;
  };
  /** Everything there is, what comes in and what is on the road. */
  const total = () => ({
    stock: towns().reduce((all, t) => add(all, hoard(t)), nothing()),
    rates: towns().reduce((all, t) => add(all, t.rates), nothing()),
    road: towns()
      .flatMap(loads)
      .reduce((all, m) => add(all, m.loot), nothing()),
  });

  /** Who could send what a price is missing. */
  function helpers(t, price) {
    const lack = missing(price, hoard(t), loads(t));
    return rank(
      towns()
        .filter((o) => o !== t)
        .map((o) => {
          const send = load(lack, spare(hoard(o), o.rates), carts(o));
          return {
            town: o,
            goods: send,
            whole: send.every((n, r) => n === lack[r]),
            // The way is only looked for if there is something to carry.
            seconds: sum(send) ? travel([0], t.x, t.y, false, o) : 0,
            gates: sum(send) ? crossed() : [],
          };
        }),
    ).slice(0, MOST);
  }
  const parcel = (load) =>
    `<div class="party">${load.map((n, r) => (n ? `<span>${tile(goods[r])}${fmt(n)}</span>` : "")).join("")}</div>`;
  /** Offers to bring from other towns what a work is missing. */
  function bring(t, price) {
    if (towns().length < 2 || price.some((v) => v > cap(t))) return "";
    const stock = hoard(t);
    if (!price.some((v, r) => v > stock[r])) return "";
    const coming = loads(t).filter((m) =>
        m.loot.some((n, r) => n && price[r] > stock[r]),
      ),
      lack = missing(price, stock, loads(t));
    const road = coming.length
      ? `<p>${sum(lack) ? "Ya viene una parte en camino" : "Lo que falta ya está en camino"}. Llega en ${clockTag(Math.max(...coming.map((m) => m.arrive)))}.</p>`
      : "";
    if (!sum(lack)) return `<section class="bring">${road}</section>`;
    const found = helpers(t, price);
    if (found.length)
      return `<section class="bring"><h3>Traer lo que falta</h3>${road}${found
        .map(
          ({
            town,
            goods: send,
            seconds,
            whole,
            gates,
          }) => `<div class="offer"><div><b>${safe(town.name)}</b>${parcel(send)}${whole ? "" : "<small>Es una parte.</small>"}${gates.map((g) => `<small>Pasa por ${safe(g.name)}, que cobra ${g.asks} %.</small>`).join("")}</div>
          <button class="go" data-bring="${town.id}" data-price="${price}" aria-label="Traer desde ${safe(town.name)}">Traer <small>${span(seconds)}</small></button></div>`,
        )
        .join("")}</section>`;
    // Somebody has it, but nobody to take it.
    const stuck = towns().find(
      (o) => o !== t && sum(load(lack, spare(hoard(o), o.rates), Infinity)),
    );
    const why =
      stuck &&
      (stuck.levels[9]
        ? `En ${safe(stuck.name)} hay de lo que falta, pero sus carretas están ocupadas.`
        : `En ${safe(stuck.name)} hay de lo que falta. Con un mercado allá, lo podrías traer.`);
    return road || why
      ? `<section class="bring">${road}${why ? `<p>${why}</p>` : ""}</section>`
      : "";
  }

  /** The sum of all the towns, next to how everything goes. */
  function brief() {
    if (towns().length < 2) return "";
    const { stock } = total(),
      force = roll(state()).total;
    const row = (view, label, cells) =>
      `<button class="summed ${view}" data-everything="${view}" aria-label="${label}">${cells.map(([face, name, n]) => `<span title="${name}">${tile(face)}<b>${fmt(n)}</b></span>`).join("")}</button>`;
    return `<section><h3>En tus ${towns().length} pueblos</h3>${row(
      "recursos",
      "Ver los recursos de cada pueblo",
      stock.map((n, r) => [goods[r], wares[r], n]),
    )}${row(
      "tropa",
      "Ver la tropa de cada pueblo",
      ranks(force).map(([face, name, k]) => [face, name, force[k]]),
    )}</section>`;
  }
  /** What there is of a good in each town. */
  function shared(r) {
    if (towns().length < 2) return "";
    const { stock, rates, road } = total();
    return `<section><h3>En tus ${towns().length} pueblos</h3>${towns()
      .map(
        (t) =>
          `<button class="line" data-visit="${t.id}"><span>${safe(t.name)}<small>${signed(t.rates[r])}, entran ${fmt(cap(t))}</small></span><b>${fmt(hoard(t)[r])}</b></button>`,
      )
      .join("")}
      <div class="step total"><span>En total<small>${signed(rates[r])}</small></span><b>${fmt(stock[r])}</b></div>
      ${road[r] ? `<div class="step"><span>Además, en camino</span><b>${fmt(road[r])}</b></div>` : ""}
      <button class="quiet" data-everything="recursos">Ver todos los recursos</button></section>`;
  }
  const title = (text, span, note = "") =>
    `<tr><th colspan="${span}" scope="rowgroup">${text}${note ? `<small>${note}</small>` : ""}</th></tr>`;
  const visit = (t) => `<button data-visit="${t.id}">${safe(t.name)}</button>`;
  const columns = (list) =>
    `<thead><tr>${list.map(([face, name]) => `<th scope="col" title="${name}" aria-label="${name}">${tile(face)}</th>`).join("")}</tr></thead>`;
  /** Every good in every town. */
  function riches() {
    const { stock, rates, road } = total(),
      span = goods.length;
    const cells = (list, gain, full = () => false) =>
      `<tr>${list.map((n, r) => `<td class="${full(n) ? "full" : ""}">${fmt(n)}${gain ? `<small class="${gain[r] * pace() < -0.5 ? "falling" : ""}">${signed(gain[r])}</small>` : ""}</td>`).join("")}</tr>`;
    return `<table class="stores">${columns(goods.map((g, r) => [g, wares[r]]))}
      <tbody class="all">${title("En total", span)}${cells(stock, rates)}</tbody>
      ${sum(road) ? `<tbody>${title("Además, en camino", span)}${cells(road)}</tbody>` : ""}
      ${towns()
        .map(
          (t) =>
            `<tbody>${title(visit(t), span)}${cells(hoard(t), t.rates, (n) => n >= cap(t))}</tbody>`,
        )
        .join("")}</table>
      <p>En amarillo, lo que ya no entra en el galpón. Para mandar de un pueblo a otro, usá el mercado.</p>`;
  }
  /** How many fit among all the towns. In the barracks it is told why. */
  function limit() {
    const { most, used } = state().tropa ?? {};
    return most
      ? `<div class="step total"><span>Límite entre todos tus pueblos<small>Con los heridos y los que se entrenan, y sin la partida de tu caudillo ni los auxiliares</small></span><b>${fmt(used)} de ${fmt(most)}</b></div>`
      : "";
  }
  /** Every soldier, wherever they are. */
  function army() {
    const {
        places,
        road,
        guard,
        lent,
        fight,
        total: all,
        training,
      } = roll(state()),
      { hero, marches } = state(),
      shown = ranks(all, training),
      span = shown.length;
    const cells = (list, extra = []) =>
      `<tr>${shown
        .map(
          ([, , k]) =>
            `<td class="${list[k] ? "" : "none"}">${fmt(list[k])}${extra[k] ? `<small>+${fmt(extra[k])}</small>` : ""}</td>`,
        )
        .join("")}</tr>`;
    const chief = `Con ${safe(leader())}${hero.healed > now() ? ", herido" : ""}`,
      away = marches.some((m) => m.hero);
    const elsewhere = [
      ["En camino", road, away && chief],
      ["De guardia en puestos y mangrullos", guard],
      ["Defendiendo pueblos de amigos", lent],
      ["En batalla", fight],
    ].filter(([, n, note]) => sum(n) || note);
    return `<table class="stores">${columns(shown)}
      <tbody class="all">${title("En total", span)}${cells(all, training)}</tbody>
      ${elsewhere.map(([text, n, note]) => `<tbody>${title(text, span, note || "")}${cells(n)}</tbody>`).join("")}
      ${places
        .map(
          ({ town, troops, training: more }) =>
            `<tbody>${title(visit(town), span, hero.home === town.id ? chief : "")}${cells(troops, more)}</tbody>`,
        )
        .join("")}</table>
      ${limit()}
      <p>${sum(training) ? "Con un +, los que se están entrenando. " : ""}Para juntar la tropa en un pueblo, entrá y tocá Traer tropa.</p>`;
  }
  /** Everything one has, one thing at a time. */
  function everything() {
    const at = draft().counter === "tropa" ? "tropa" : "recursos";
    return `<header>${tile(at === "tropa" ? "cuartel" : "galpon")}<div><h2>${at === "tropa" ? "Tu tropa" : "Tus recursos"}${bookLink(at === "tropa" ? "limite" : "envios")}</h2><small>Lo que hay en tus ${towns().length} pueblos.</small></div></header>
      <div class="counter"><div role="group" aria-label="Qué mirar">${[
        ["recursos", "Recursos"],
        ["tropa", "Tropa"],
      ]
        .map(
          ([id, label]) =>
            `<button data-counter="${id}" aria-pressed="${id === at}">${label}</button>`,
        )
        .join("")}</div>${at === "tropa" ? army() : riches()}</div>`;
  }
  return { bring, brief, everything, helpers, shared };
}
