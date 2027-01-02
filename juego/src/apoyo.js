// Asking the friends of a group for goods or soldiers, and sending them. The chat
// only carries the key of each request: what is missing is told by the world.
import { helpers, SOLDIERS } from "./auxilio.js";
import { crammed } from "./mercado.js";
import { inbound } from "./reservas.js";

const HOUR = 3_600_000;
const sum = (list) => list.reduce((a, b) => a + b, 0);

/** A number written by hand, or 0 if it is not one. */
export const readNumber = (text) => {
  const n = Number(String(text).replace(/[\s.]/g, ""));
  return Number.isSafeInteger(n) && n > 0 ? n : 0;
};
/** How long a request stays open, without the seconds that would redraw it. */
export const remaining = (until, now) => {
  const hours = Math.floor((until - now) / HOUR);
  return hours < 1
    ? "Cierra en menos de una hora"
    : `Cierra en ${hours} ${hours === 1 ? "hora" : "horas"}`;
};
/** What fits in a store, besides what is on its way there. */
export const space = (cap, stock, loads) =>
  stock.map((v, r) =>
    Math.max(0, Math.floor(cap - v - sum(loads.map((m) => m.loot[r])))),
  );
/** What stops somebody from asking, or nothing. */
export function asking({ n, room, left, fmt }) {
  if (!n) return "Poné cuánto necesitás.";
  if (n > left)
    return left
      ? `Por hoy podés pedir hasta ${fmt(left)} más.`
      : "Por hoy ya pediste todo lo que se puede. Probá mañana.";
  if (n > room) return `En el galpón entran ${fmt(room)} más.`;
  return "";
}
/** What stops somebody from sending, or nothing. */
export function sending({ n, lacks, has, carts, fleet = Infinity, fmt }) {
  if (!n) return "Poné cuánto mandar.";
  if (n > lacks) return `Falta menos: ${fmt(lacks)}.`;
  if (n > has) return `Tenés ${fmt(has)}.`;
  if (n > carts) return crammed({ carts, load: n, fleet });
  return "";
}

/** What stops somebody from asking for soldiers. */
export const calling = ({ n }) => (n ? "" : "Poné cuántos soldados necesitás.");
/** What stops somebody from sending these soldiers. */
export function lending({ troops, lacks, has }) {
  const n = sum(troops);
  if (!n) return "Elegí cuántos mandar.";
  if (troops.some((many, k) => many > has[k])) return "No tenés tantos ahí.";
  if (n > lacks)
    return lacks === 1 ? "Falta uno solo." : `Faltan menos: ${lacks}.`;
  return "";
}
const RANKS = ["Lanceros", "Fusileros", "Jinetes"];

/** The cards and the two forms. They know the world through what they are given. */
export function support({
  cap,
  carts,
  fleet,
  fmt,
  goods,
  hoard,
  idle,
  look,
  market,
  muddy = () => "",
  now,
  safe,
  send,
  span,
  state,
  tile,
  travel,
  wares,
}) {
  let wanted = [], // keys of the requests in front
    known = new Map(),
    looked = new Set(), // those the world was already asked about
    chosen = {};
  const thing = (r) => (r === SOLDIERS ? "soldados" : wares[r].toLowerCase());
  const towns = () => state().towns;
  const plea = () => {
    const list = towns();
    return {
      town: list.find((t) => t.id === chosen.town) ?? list[0],
      what: chosen.what ?? 0,
    };
  };
  const helper = (card) => {
    const men = card.what === SOLDIERS,
      able = towns().filter(men ? (t) => sum(idle(t)) : market);
    // The one that can send the most, unless another was chosen.
    const most = (t) =>
      men ? sum(idle(t)) : Math.min(hoard(t)[card.what], carts(t));
    const town =
      able.find((t) => t.id === chosen.from) ??
      [...able].sort((a, b) => most(b) - most(a))[0];
    return { able, town };
  };
  const facts = (card, t) => ({
    lacks: card.asked - card.sent,
    has: Math.floor(hoard(t)[card.what]),
    carts: Math.floor(carts(t)),
    fleet: fleet(t),
    fmt,
  });
  const free = (t) =>
    space(
      cap(t),
      hoard(t),
      inbound(state().marches, state().incoming ?? [], t),
    );
  const options = (list, on) =>
    list
      .map(
        ([id, name]) =>
          `<option value="${id}"${id === on ? " selected" : ""}>${safe(name)}</option>`,
      )
      .join("");
  const load = (what, n) =>
    what === SOLDIERS
      ? `${fmt(n)} ${n === 1 ? "soldado" : "soldados"}`
      : `${fmt(n)} de ${thing(what)}`;
  /** What is asked for. Soldiers may be there from before, so it says how many
   * are missing. */
  const heading = (c) => {
    const lacks = c.asked - c.sent;
    if (c.what === SOLDIERS && c.open && lacks > 0)
      return `${lacks === 1 ? "Falta" : "Faltan"} ${load(c.what, lacks)}`;
    return `${fmt(Math.min(c.sent, c.asked))} de ${load(c.what, c.asked)}`;
  };
  /** A town asks for goods once at a time, and the same with soldiers. */
  const pending = (t, what) =>
    state().apoyo.open.find(
      (o) => o.town === t.id && (o.what === SOLDIERS) === (what === SOLDIERS),
    );
  const things = () => [
    ...wares.map((name, r) => [r, name]),
    [SOLDIERS, "Soldados"],
  ];
  /** How much still fits, under the form. */
  const limits = (t, what, left) => {
    if (what !== SOLDIERS)
      return `En el galpón entran ${fmt(free(t)[what])} más. Por hoy podés pedir hasta ${fmt(left)}.`;
    const there = helpers(state(), t);
    return `${there ? `Ya hay ${fmt(there)} de amigos. ` : ""}Defienden, comen de tu galpón y se quedan hasta que vos o su dueño los manden de vuelta.`;
  };
  const field = (name, label, value, more = "") =>
    `<label><span>${label}</span><input name="${name}" inputmode="numeric" maxlength="7" autocomplete="off" enterkeyhint="done" value="${value || ""}">${more}</label>`;
  /** Whom to send, in the order of the troops of a town. */
  const picked = (t) =>
    idle(t).map((has, k) => Math.min(has, readNumber(chosen[`k${k}`] ?? "")));
  function march(c, able, t) {
    const has = idle(t),
      lacks = c.asked - c.sent,
      going = picked(t);
    // With nobody chosen, what the slowest of them would take.
    const kinds = (sum(going) ? going : has).flatMap((n, k) =>
      n ? k + 2 : [],
    );
    return `<p>${safe(c.user)} pide soldados para defender ${safe(c.place)}. ${lacks === 1 ? "Falta uno" : `Faltan ${fmt(lacks)}`}.</p>
        <form data-do="mandar" class="plea troops"><label><span>Desde</span><select name="from">${options(
          able.map((o) => [o.id, o.name]),
          t.id,
        )}</select></label>${has
          .map((n, k) =>
            n ? field(`k${k}`, RANKS[k], going[k], `<i>de ${fmt(n)}</i>`) : "",
          )
          .join(
            "",
          )}<p class="why">Tardan ${span(travel(kinds, c.x, c.y, false, t))} en llegar${muddy()}.</p><button>Mandar</button></form>
        <p class="empty">Siguen siendo tuyos. Allá les dan de comer y vos les seguís pagando el sueldo. Se quedan hasta que los llames o el dueño del pueblo los mande de vuelta. Los heridos se curan en tu pueblo. Quien los recibe no puede atacar con ellos.</p>`;
  }

  return {
    /** What to ask the world about, while a card is in front. */
    get wanted() {
      return wanted;
    },
    want(keys) {
      wanted = keys.slice(-30);
      if (wanted.some((k) => !looked.has(k))) look();
    },
    /** Keeps what the world said about those it was asked for. */
    learn(cards, asked = []) {
      if (!cards) return;
      for (const key of asked) {
        looked.add(key);
        known.delete(key);
      }
      for (const card of cards) known.set(card.id, card);
    },
    forget() {
      wanted = [];
      known = new Map();
      looked = new Set();
      chosen = {};
    },
    card(key) {
      const c = known.get(key);
      if (!c)
        return `<div class="aid"><small>${looked.has(key) ? "Este pedido ya no está." : "Buscando el pedido…"}</small></div>`;
      const done = c.sent >= c.asked;
      const status = done
        ? "Completo"
        : c.open
          ? remaining(c.until, now())
          : "Cerrado";
      return `<div class="aid${c.open ? "" : " over"}">${tile(c.what === SOLDIERS ? "lancero" : goods[c.what])}<div><b>${heading(c)}</b><i style="--va:${Math.min(1, c.sent / c.asked)}"></i><small>${c.open ? `${safe(c.place)} (${c.x}, ${c.y}). ` : ""}${status}.</small>${c.gave.length ? `<small>${c.what === SOLDIERS ? "Hay o van" : "Mandaron"}: ${c.gave.map((g) => `${g.user ? safe(g.user) : "otros"} ${fmt(g.n)}`).join(", ")}.</small>` : ""}</div>${
        !c.open
          ? ""
          : c.mine
            ? `<button data-close="${c.id}">Cerrar</button>`
            : `<button class="yes" data-give="${c.id}">Mandar</button>`
      }</div>`;
    },
    /** The page to ask for something. `friends` are those who will read it. */
    ask(friends) {
      const { left, most, open } = state().apoyo ?? {};
      if (most === undefined) return "";
      const { town: t, what } = plea();
      const busy = pending(t, what),
        men = what === SOLDIERS;
      return `${
        friends
          ? `<form${busy ? "" : ` data-do="pedir"`} class="plea"><label><span>Para</span><select name="town">${options(
              towns().map((o) => [o.id, o.name]),
              t.id,
            )}</select></label><label><span>Qué</span><select name="what">${options(
              things(),
              what,
            )}</select></label>${
              busy
                ? `<p class="why">${safe(t.name)} ya tiene un pedido abierto de ${men ? "soldados" : "recursos"}. Cerralo para hacer otro.</p>`
                : `${field("n", men ? "Cuántos" : "Cuánto")}<p class="why">${limits(t, what, left)}</p><button>Pedir</button>`
            }</form>`
          : `<p class="empty">En este grupo no hay nadie más de tu facción. En la charla, los pedidos los leen los de tu facción.${state().pactos ? " Con un pacto, el otro ve los tuyos en su panel Pactos." : ""}</p>`
      }${
        open.length
          ? `<h3>Tus pedidos abiertos</h3>${open
              .map(
                (o) =>
                  `<p class="muted"><span>${load(o.what, o.asked)} para ${safe(o.place)}<small>${o.what === SOLDIERS ? `Hay o van ${fmt(o.sent)}` : `Mandaron ${fmt(o.sent)}`}. ${remaining(o.until, now())}.</small></span>${friends ? `<button data-tell="${o.id}">Mostrar acá</button>` : ""}<button data-close="${o.id}">Cerrar</button></p>`,
              )
              .join("")}`
          : ""
      }${
        friends
          ? `<p class="empty">El pedido dice qué te falta, en qué pueblo y dónde queda. Lo leen los de tu facción que están en este grupo${state().pactos ? " y quienes tengan un pacto con vos" : ""}, y no muestra nada más del mapa.${men ? "" : ` Entre todos te pueden mandar hasta ${fmt(most)} por día.`}</p>`
          : ""
      }`;
    },
    /** The page to answer a request. */
    give(key) {
      const c = known.get(key);
      if (!c?.open) return `<p class="empty">Este pedido ya no está.</p>`;
      if (state().shield > now())
        return `<p class="empty">Mientras dura tu protección de principiante podés pedir ayuda, pero no mandarla.</p>`;
      const { able, town: t } = helper(c);
      if (!t)
        return `<p class="empty">${c.what === SOLDIERS ? "No tenés soldados para mandar." : "Para mandar carretas necesitás un mercado."}</p>`;
      if (c.what === SOLDIERS) return march(c, able, t);
      const f = facts(c, t),
        n = Math.max(0, Math.min(f.lacks, f.has, f.carts));
      return `<p>${safe(c.user)} pide ${thing(c.what)} para ${safe(c.place)}. ${f.lacks === 1 ? "Falta" : "Faltan"} ${fmt(f.lacks)}.</p>
        <form data-do="mandar" class="plea"><label><span>Desde</span><select name="from">${options(
          able.map((o) => [o.id, o.name]),
          t.id,
        )}</select></label><label><span>Cuánto</span><input name="n" inputmode="numeric" maxlength="7" autocomplete="off" enterkeyhint="done" value="${n || ""}"></label><p class="why">Tenés ${fmt(f.has)} y en las carretas libres de tu mercado entran ${fmt(f.carts)}. Tardan ${span(travel([0], c.x, c.y, false, t))}${muddy()}.</p><button>Mandar</button></form>
        <p class="empty">Es un regalo: no vuelve. Si en el camino cobran peaje, una parte queda ahí.</p>`;
    },
    /** Something was chosen in a form. */
    choose({ name, value }) {
      if (["town", "what", "from"].includes(name)) chosen[name] = Number(value);
      if (/^k\d$/.test(name)) chosen[name] = value;
    },
    /** Asks for what the form says. Gives back what to say in the group. */
    async plead(text) {
      const { town: t, what } = plea(),
        n = readNumber(text);
      if (what === SOLDIERS) return this.muster(t, n);
      const stop = asking({
        n,
        room: free(t)[what],
        left: state().apoyo.left,
        fmt,
      });
      if (stop) return { stop };
      if (!(await send({ op: "pedir", town: t.id, what, n }))) return {};
      return this.words(pending(t, what)?.id);
    },
    /** Asks for more soldiers, besides those who are already there. */
    async muster(t, n) {
      const there = helpers(state(), t),
        stop = calling({ n });
      if (stop) return { stop };
      const what = SOLDIERS;
      if (!(await send({ op: "pedir", town: t.id, what, n: n + there })))
        return {};
      return this.words(pending(t, what)?.id);
    },
    words(key) {
      const o = state().apoyo.open.find((r) => r.id === key);
      return o
        ? {
            aid: o.id,
            text: `Necesito ${load(o.what, o.what === SOLDIERS ? o.asked - o.sent : o.asked)} en ${o.place}.`,
          }
        : {};
    },
    async help(key, text) {
      const c = known.get(key),
        n = readNumber(text);
      if (!c?.open) return { stop: "Este pedido ya no está." };
      const { town: t } = helper(c);
      if (c.what === SOLDIERS) {
        const troops = [0, 1, 2].map((k) => readNumber(chosen[`k${k}`] ?? ""));
        const stop = t
          ? lending({ troops, lacks: c.asked - c.sent, has: idle(t) })
          : "No tenés soldados para mandar.";
        if (stop) return { stop };
        const done = await send({
          op: "apoyar",
          town: t.id,
          pedido: key,
          troops,
        });
        if (done) for (const k of [0, 1, 2]) delete chosen[`k${k}`];
        return { done, said: "Salió la tropa." };
      }
      const stop = sending({ n, ...facts(c, t) });
      if (stop) return { stop };
      return {
        done: await send({ op: "apoyar", town: t.id, pedido: key, n }),
      };
    },
    close: (key) => send({ op: "desistir", pedido: key }),
  };
}
