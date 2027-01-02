// The indigenous nations on the board and on the map: who they are, how they
// stand with somebody and what can be agreed. Where they live and what each
// thing costs is in reglas/pueblos.blood.
import { ago } from "./niebla.js";
import { safe, wares } from "./game.js";
import {
  HOMES,
  NATIONS,
  raid,
  raids,
  sighting,
  STANCES,
  They,
  they,
  verb,
  WITHIN,
} from "./naciones.js";
import chozas from "../art/pueblos/chozas.webp";
import ogas from "../art/pueblos/ogas.webp";
import rukas from "../art/pueblos/rukas.webp";
import techos from "../art/pueblos/techos.webp";
import toldos from "../art/pueblos/toldos.webp";

const VIEWS = { chozas, ogas, rukas, techos, toldos };
const TONES = ["war", "wary", "even", "friend", "ally"];
const [TREATY, SWAP, NEWS] = [0, 1, 2];
const GOODS = [0, 1, 2, 3, 4];
const HOURS = { treaty: 3, gift: 4, swap: 5, renew: 7 };
/** The panels. `on` gives what the rest of the board already knows how to do. */
export function peoples(on) {
  const { clockTag, fmt, span, tile } = on;
  const size = (t) => t.levels.slice(0, 10).reduce((a, b) => a + b, 0);
  const only = (r, n) => GOODS.map((g) => (g === r ? n : 0));
  const whose = (x, y) => on.rule(90, x, y);
  const home = (n) => HOMES[on.rule(94, n, 3)];
  const known = (n) => (on.state.pueblos ?? []).find((p) => p.id === n);
  const hours = (what) => (on.rule(106, HOURS[what]) * 3600) / on.pace();
  const stand = (n) => {
    const base = on.rule(95, n, on.me().faction),
      p = known(n);
    return {
      gift: 0,
      near: false,
      spears: 0,
      swap: 0,
      until: 0,
      value: base,
      ...p,
      base,
    };
  };
  const face = (n) => tile(home(n));

  /** A bar with a mark: war to the left, alliance to the right. */
  const scale = (value) =>
    `<div class="bond" role="img" aria-label="${value} entre menos 100 y 100"><i style="left:${(value + 100) / 2}%"></i></div>`;
  /** Why they stand like that, in words. */
  function reasons(n, { base, value, until }) {
    const out = [];
    if (base >= 10) out.push("Tu facción ya tenía trato con ellos.");
    else if (base <= -10) out.push("Tu facción viene de pelear con ellos.");
    else out.push("Con tu facción no tienen deudas ni pleitos.");
    if (value > base) out.push("Lo que hiciste desde que llegaste los acercó.");
    if (value < base) out.push("Lo que hiciste desde que llegaste los alejó.");
    if (until > on.now())
      out.push(`Hay un tratado. Vence en ${clockTag(until)}`);
    return out.join(" ");
  }
  const kin = (n, sign) =>
    NATIONS.flatMap((o, i) =>
      o &&
      i !== n &&
      Math.sign(on.rule(96, n, i)) === sign &&
      Math.abs(on.rule(96, n, i)) >= 15
        ? [`<button class="name" data-nation="${i}">${o.name}</button>`]
        : [],
    ).join(", ");

  /** Something to agree on: what it is, its price and what stops it. */
  function deal(n, que, title, text, price, stop, extra = "") {
    const t = on.town(),
      why = stop || on.short(t, price);
    return `<div class="pact"><h3>${title}</h3><p>${text}</p>${on.priceTag(t, price)}${extra}
      <button class="go" data-pact="${que}" data-with="${n}" ${why ? "disabled" : ""}>${{ obsequio: "Mandar el obsequio", tratado: "Parlamentar", trueque: "Hacer el trueque", auxiliares: "Pedir auxiliares", partida: "Invitarlos" }[que]}</button>
      ${why ? `<p class="why">${why}</p>` : ""}</div>`;
  }
  /** Riders who would go wherever the caudillo goes. */
  function follow(n, p, t) {
    const { food, many, why } = on.guests(p, t);
    return deal(
      n,
      "partida",
      "Invitar a tu partida",
      `${fmt(many)} ${many === 1 ? "jinete suyo sigue" : "jinetes suyos siguen"} a tu caudillo adonde vaya. Si rompés el tratado, se vuelven.`,
      only(0, food),
      why,
    );
  }
  /** Riders who fight for whoever has a treaty, as long as it lasts. */
  function call(n, p, t) {
    const offer = on.auxiliaries(n, p, size(t));
    return offer
      ? deal(
          n,
          "auxiliares",
          "Auxiliares",
          offer.text,
          only(0, offer.food),
          offer.stop,
        )
      : "";
  }
  function parley(n, p) {
    const t = on.town(),
      s = size(t),
      { rule } = on,
      now = on.now(),
      trusts = (k) => p.value >= rule(108, k);
    if (!p.near)
      return `<p class="why">Todavía no tenés cómo hablar con ellos. Hace falta un pueblo tuyo cerca de donde acampan, o que alguien tuyo haya visto dónde están. Un chasqui puede ir a buscarlos.</p>`;
    const wait = (until) =>
      until > now ? `Hay que esperar ${clockTag(until)}` : "";
    const [gives, takes] = [rule(94, n, 1), rule(94, n, 2)];
    const running = p.until - now,
      renew = hours("renew") * 1000;
    return `<section class="parley"><p>Hablás desde ${safe(t.name)}. Lo que se da sale de su galpón.</p>
      ${deal(
        n,
        "tratado",
        running > 0 ? "Renovar el tratado" : "Tratado de paz",
        `Raciones a cambio de paz por ${span(hours("treaty"))}. Mientras dura no te atacan, y si un malón suyo viene en camino, se vuelve.`,
        GOODS.map((r) => rule(102, s, p.value, r)),
        !trusts(TREATY)
          ? "No quieren parlamentar. Empezá por un obsequio."
          : running > renew
            ? `Sigue en pie. Se renueva en ${clockTag(p.until - renew)}`
            : "",
      )}
      ${deal(
        n,
        "obsequio",
        "Obsequio",
        "Yerba, tabaco y telas para los jefes, como era costumbre. Mejora el trato.",
        GOODS.map((r) => rule(101, s, r)),
        wait(p.gift),
      )}
      ${deal(
        n,
        "trueque",
        "Trueque",
        `Te dan ${fmt(rule(103, s, p.value, 1))} de ${wares[gives].toLowerCase()}. Cuanto mejor se llevan, mejor es el cambio.`,
        only(takes, rule(103, s, p.value, 0)),
        trusts(SWAP) ? wait(p.swap) : "No quieren comerciar con vos.",
      )}
      ${call(n, p, t)}
      ${follow(n, p, t)}</section>`;
  }
  /** Everything about a nation. `place` adds what can be done right there. */
  function card(n, { title, note = "", place = "" } = {}) {
    const nation = NATIONS[n],
      p = stand(n),
      mood = on.rule(99, p.value),
      friends = kin(n, 1),
      foes = kin(n, -1);
    return `<article class="nation"><img src="${VIEWS[home(n)]}" alt="" width="960" height="400">
      ${on.head(home(n), -1, title ?? nation.name, `${nation.self}. ${nation.land}.`, "", "naciones")}
      ${note}
      <p>${nation.text}</p>${nation.war ? `<p>${nation.war}</p>` : ""}
      <div class="step stand ${TONES[mood]}"><span>Con vos</span><b>${STANCES[mood]}</b></div>${scale(p.value)}
      <p class="why">${reasons(n, p)}</p>
      ${p.until > on.now() && p.value >= on.rule(108, NEWS) ? "<p>Te avisan de lo que pasa cerca de donde acampan.</p>" : ""}
      ${friends ? `<p>Se llevan bien con: ${friends}.</p>` : ""}${foes ? `<p>Están enfrentados con: ${foes}.</p>` : ""}
      ${raids(on, n)}${place}${parley(n, p)}
      <p class="note">Los límites del mapa son aproximados. Los nombres y la historia salen de trabajos de historiadores y antropólogos.</p></article>`;
  }
  /** What a place of theirs is, before the rest of its card. */
  function place([x, y], options) {
    const camp = camps().find((c) => c.x === x && c.y === y),
      n = camp?.nation ?? whose(x, y);
    if (!n) return "";
    const founded = on.rule(24, x, y, Number(!on.revised())) > 0;
    const note = camp
      ? `${camp.at ? `<p class="seen">Los vieron acá ${ago(on.now() - camp.at)}. ${camp.settled ? "" : "Puede que ya se hayan mudado."}</p>` : `<p>${camp.settled ? "Viven acá todo el año." : "Acampan acá por esta temporada."}</p>`}<p>No se puede atacar a las familias que viven acá.</p>`
      : `<p class="seen">${founded ? "Es tierra de ellos." : "Es tierra de ellos. Por ahora no se puede fundar acá."}</p>`;
    return card(n, {
      title: camp ? NATIONS[n].camp : `Tierra de ${they(n)}`,
      note,
      place: options,
    });
  }
  /** What to know before settling or watching from a place of theirs. */
  function warning(x, y, what) {
    const n = whose(x, y);
    if (!n) return "";
    const treaty = stand(n).until > on.now();
    return `<p class="why trespass">Es tierra de ${they(n)}. ${what === "town" ? "Fundar" : "Levantar algo"} acá los ofende${treaty ? " y rompe el tratado que tenés con ellos" : ""}, pero se puede.</p>`;
  }
  const camps = () =>
    (on.country.camps ?? []).map(([id, nation, x, y, settled, at]) => ({
      id,
      nation,
      x: Math.round(x),
      y: Math.round(y),
      settled,
      at,
    }));
  /** Who lives inside a province, for the page of a free place. */
  const within = (province) =>
    WITHIN.filter(([, , , list]) => list.includes(province))
      .map(
        ([name, , , , text]) =>
          `<details class="within"><summary>${name}</summary><p>${text}</p></details>`,
      )
      .join("");

  /** Those one can talk to, for the page of a town. */
  function list() {
    const lines = (on.state.pueblos ?? [])
      .filter((p) => p.near || p.until > on.now())
      .map((p) => {
        const mood = on.rule(99, p.value);
        return `<button class="line folk ${TONES[mood]}" data-nation="${p.id}">${face(p.id)}<span>${NATIONS[p.id].name}<small>${STANCES[mood]}${p.until > on.now() ? ", con tratado" : ""}</small></span>${p.until > on.now() ? clockTag(p.until) : ""}</button>`;
      });
    return lines.length
      ? `<section><h3>Pueblos vecinos</h3>${lines.join("")}</section>`
      : "";
  }
  /** What is known of the warriors who come, and whom to talk to. */
  function warned(m, town) {
    const p = stand(m.nation);
    return `<small>${sighting(m, town, on.now())}${m.size === null || m.size === undefined ? "" : ` Son ${on.plural(m.size, "lanza", "lanzas")}.`} Llega en ${clockTag(m.arrive)}</small>
      <div class="orders">${m.route ? `<button class="quiet" data-go="${Math.round(m.seen?.x ?? m.fx)},${Math.round(m.seen?.y ?? m.fy)}">Ver en el mapa</button>` : ""}<button class="quiet" data-nation="${m.nation}">${p.near ? "Hablar con ellos" : "Quiénes son"}</button></div>`;
  }
  /** Warriors on their way home with what was somebody's. */
  function robbery(m) {
    const t = on.town(),
      from = on.state.towns.find((o) => o.id === m.town),
      open = on.draft.chase === m.id,
      kinds = open ? on.going(t).kinds : [];
    return `<section class="alarm">${tile("lanza")}<div><h3>${raid(m.user).replace(/^e/, "E")} se lleva lo de ${safe(from?.name ?? "tu pueblo")}</h3>
      <small>${on.plural(m.size, "lanza", "lanzas")}. Con el arreo van despacio: llegan a sus toldos en ${clockTag(m.arrive)}</small>${on.loot(m.loot)}
      ${
        open
          ? `<form data-form="perseguir" class="army"><h3>Salir desde ${safe(t.name)}</h3>${on.muster(t) || "<p>No hay tropa en este pueblo.</p>"}${on.horses(t)}${on.commander(t)}${on.stance()}${on.usual()}
          <button class="go" ${kinds.length ? "" : "disabled"}>Perseguirlos <small>${kinds.length ? "si los alcanzan, pelean" : "elegí la tropa"}</small></button><button type="button" class="quiet" data-chase="0">Dejarlos ir</button></form>`
          : `<div class="orders"><button class="go" data-chase="${m.id}">Perseguirlos</button><button class="quiet" data-go="${m.fx},${m.fy}">Ver en el mapa</button></div>`
      }</div></section>`;
  }

  /** What a report says about a nation, or nothing if it is not about one. */
  function headline(r) {
    if (!NATIONS[r.nation]) return;
    const place = safe(r.place ?? "");
    if (r.kind === "visita")
      return `${They(r.nation)} ${verb(r.nation, "vinieron", "vino")} a comerciar a ${place}`;
    if (r.kind === "agravio")
      return r.broken
        ? `Rompiste el tratado con ${they(r.nation)}`
        : `${They(r.nation)} ${verb(r.nation, "toman", "toma")} ${place} como una ofensa`;
  }
  function detail(r) {
    if (!NATIONS[r.nation]) return "";
    const more = `<button class="quiet" data-nation="${r.nation}">Ver a ${they(r.nation)}</button>`;
    if (r.kind === "visita")
      return `<p>Dejaron esto y contaron dónde acampan.</p>${on.loot(r.loot)}${more}`;
    if (r.kind === "agravio")
      return `<p>${safe(r.place ?? "Ese lugar")} está en su tierra.${r.broken ? " Para ellos el tratado terminó." : ""}</p>${more}`;
    if (r.kind === "malon" || r.kind === "pacto") return more;
    return "";
  }
  return {
    camps,
    card,
    detail,
    headline,
    list,
    place,
    raids: (n) => raids(on, n),
    robbery,
    warned,
    warning,
    whose,
    within,
  };
}
