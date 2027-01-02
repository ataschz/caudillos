// Soldiers that a friend lends to defend a town: who has whose, how to send
// them back and what the reports say. Also those who go without being asked,
// with their own food. The numbers are in reglas/auxilio.blood and the reasons
// in docs/auxilio.md.
import { appetite } from "./provisiones.js";
import { groups, NAMED, UNITS } from "./unidades.js";

/** What a request asks for when it is not one of the goods. */
export const SOLDIERS = 5;
const KINDS = [
  ["lancero", "lanceros"],
  ["fusilero", "fusileros"],
  ["jinete", "jinetes"],
];
const sum = (list) => list.reduce((a, b) => a + b, 0);

/** Soldiers of friends that a town asked for, with those on their way. */
export const helpers = ({ auxilio, incoming }, t) =>
  sum(
    [...(auxilio?.aca ?? []), ...(incoming ?? []).filter((m) => m.ayuda)]
      .filter((g) => g.town === t.id && g.troops && !g.sinpedir)
      .map((g) => sum(g.troops)),
  );
/** Soldiers of one's own that are in the towns of others. */
export const abroad = ({ auxilio }) =>
  [0, 1, 2].map((k) =>
    sum((auxilio?.afuera ?? []).map(({ troops }) => troops[k])),
  );
/** "3 lanceros y 1 jinete". */
export function crowd(troops, fmt = String) {
  const parts = groups(troops).map(({ k, n }) => {
    const { one, many } = UNITS[k - NAMED] ?? {};
    return `${fmt(n)} ${n === 1 ? (one ?? KINDS[k - 2][0]) : (many ?? KINDS[k - 2][1])}`;
  });
  return [parts.slice(0, -1).join(", "), parts.at(-1)]
    .filter(Boolean)
    .join(" y ");
}
/** The order to send some of them back, from either side. */
export const sendBack = (id) => ({ op: "devolver", prestada: Number(id) });
/** The same for those who are still on their way to one's town. */
export const turnBack = (id) => ({ op: "devolver", march: Number(id) });
/** What some soldiers eat and how long it lasts, in hours of the world. `go` and
 * `back` are what the way takes them. */
export function larder(rule, { back, food, go, troops }) {
  const each = appetite(rule, troops),
    lasts = each ? food / each : 0;
  return {
    each,
    least: rule(290, each, go),
    // With what it takes to come back, and a day there.
    usual: rule(290, each, go + back) + each * 24,
    stay: Math.max(0, lasts - go),
    /** How long they can stay so that all of them come back. */
    safe: Math.max(0, lasts - go - Math.max(0, back - rule(342))),
  };
}
/** Why they went home, for whoever lent them and for whoever had them. */
const WHY = {
  ataque: ["Uno atacó al otro.", "Uno atacó al otro."],
  bando: [
    "Ya no tienen cómo ayudarse: no son de la misma facción.",
    "Ya no tienen cómo ayudarse: no son de la misma facción.",
  ],
  comida: ["Allá se quedaron sin comida.", "No quedaba comida para darles."],
  pacto: ["Terminó el pacto que tenían.", "Terminó el pacto que tenían."],
  plazo: ["Se cumplió el tiempo.", "Se cumplió el tiempo."],
  pueblo: [
    "Ese pueblo ya no es de quien los pidió.",
    "Ese pueblo ya no es tuyo.",
  ],
  sitio: [
    "Se levantó el sitio y ya no hacían falta.",
    "Se levantó el sitio y ya no hacían falta.",
  ],
  rechazo: ["Te los mandaron de vuelta.", "Los mandaste de vuelta."],
  tranquera: [
    "Ese caudillo ya no recibe tropa que no pidió.",
    "Ya no recibís tropa que no pediste.",
  ],
  viveres: ["Se les terminaron los víveres.", "Se les terminaron los víveres."],
  sueldo: ["No quedaba oro para el sueldo.", "Les dejaron de pagar el sueldo."],
};

/** The lists and the reports. `on` gives what the board already knows. */
export function guests(on) {
  const { clockTag, plural, safe } = on;

  function line(g, mine) {
    const face = KINDS[g.troops.indexOf(Math.max(...g.troops))][0],
      sure = on.draft.lent === g.id,
      word = mine ? "Que vuelvan" : "Mandar de vuelta";
    const title = mine
      ? `En ${safe(g.place)}, de ${safe(g.user)}`
      : `De ${safe(g.user)}`;
    const orders = g.busy
      ? "<p>Están peleando.</p>"
      : sure
        ? `<div class="recall"><p>${mine ? `${safe(g.place)} se queda sin ellos.` : "Dejan de defender tu pueblo."}</p>${late(g)}<button class="go" data-dismiss="${g.id}">Sí, que vuelvan</button><button class="quiet" data-lent="0">Que se queden</button></div>`
        : `<div class="orders"><button class="quiet" data-lent="${g.id}">${word}</button></div>`;
    return `<div class="line"${mine ? ` data-go="${g.x},${g.y}"` : ""}>${on.tile(face)}<span>${title}<small>${crowd(g.troops, on.fmt)}</small></span>${g.until ? clockTag(g.until) : ""}</div>${ration(g, mine)}${orders}`;
  }
  /** Whether hunger would take some of them on the way home. */
  const late = (g) =>
    g.sinpedir && on.left(g.salvo) <= 0
      ? '<p class="why">No les alcanza la comida para volver: en el camino van a morir algunos.</p>'
      : "";
  /** What is left of what they brought. */
  function ration(g, mine) {
    if (!g.sinpedir) return "";
    const back =
      mine && !g.busy && g.salvo < g.until
        ? on.left(g.salvo) > 0
          ? ` Para que vuelvan todos, tienen que salir en ${clockTag(g.salvo)}.`
          : " Si vuelven ahora, en el camino van a morir algunos de hambre."
        : "";
    return `<p class="why">Comen lo que trajeron: les queda ${on.fmt(g.viveres)} de alimento. Cuando se termine, se van.${back}</p>`;
  }
  /** Those who came to help a town, and those one has in the towns of others. */
  function list(t) {
    const { aca = [], afuera = [] } = on.state.auxilio ?? {},
      here = aca.filter((g) => g.town === t.id),
      asked = here.filter((g) => !g.sinpedir).length,
      fed = afuera.some((g) => !g.sinpedir);
    return `${
      here.length
        ? `<section class="lent"><h3>Tropa de amigos en ${safe(t.name)}</h3>${here.map((g) => line(g, false)).join("")}<p class="why">Defienden el pueblo con los tuyos${asked === here.length ? " y comen de tu galpón" : asked ? ". Los que pediste comen de tu galpón" : ""}. No podés atacar con ellos.</p></section>`
        : ""
    }${
      afuera.length
        ? `<section class="lent"><h3>Tu tropa en otros pueblos</h3>${afuera.map((g) => line(g, true)).join("")}<p class="why">${fed ? "A los que te pidieron, allá les dan de comer. " : ""}El sueldo lo seguís pagando vos.</p></section>`
        : ""
    }`;
  }

  /** Those who are still on their way to one's town. */
  function coming(m) {
    if (!m.troops) return "";
    return on.draft.lent === `m${m.id}`
      ? `<div class="recall"><p>Pegan la vuelta sin llegar.${m.sinpedir ? " Comen lo que les queda." : ""}</p><button class="go" data-turnback="${m.id}">Sí, que vuelvan</button><button class="quiet" data-lent="0">Que vengan</button></div>`
      : `<div class="orders"><button class="quiet" data-lent="m${m.id}">Mandar de vuelta</button></div>`;
  }
  /** What they take to eat, in the form that sends them. `go` and `back` are the
   * hours of the way. It returns its part of the form and what stops it. */
  function pack({ back, food: chosen, go, has, troops }) {
    if (!sum(troops)) return { food: 0, html: "", stop: "" };
    const first = larder(on.rule, { back, food: 0, go, troops }),
      food = chosen ?? Math.max(0, Math.min(has, Math.ceil(first.usual))),
      {
        least,
        safe: whole,
        stay,
      } = larder(on.rule, { back, food, go, troops });
    const span = (hours) => on.span((hours * 3600) / on.pace());
    const stop =
      food > has
        ? `En tu galpón hay ${on.fmt(has)} de alimento.`
        : food < least
          ? `Para llegar necesitan ${on.fmt(least)} de alimento.`
          : "";
    const tale =
      whole > 0
        ? whole >= stay
          ? `Alcanzan para quedarse ${span(stay)} y volver todos.`
          : `Alcanzan para quedarse ${span(stay)}. Para que vuelvan todos, llamalos antes de ${span(whole)} de haber llegado.`
        : `Alcanzan para llegar y quedarse ${span(stay)}, pero no para volver: en el camino van a morir algunos de hambre.`;
    return {
      food,
      html: `<label>${on.tile("alimento")}<span>Víveres</span><input type="number" name="racion" min="0" max="${has}" value="${food}"><small>de ${on.fmt(has)}</small></label>${stop ? `<p class="why halt">${stop}</p>` : `<p class="why">${tale}</p>`}`,
      stop,
    };
  }
  /** Whether soldiers may come without being asked for. */
  function door() {
    const { abierta } = on.state.auxilio ?? {};
    if (abierta === undefined) return "";
    return `<details class="tuck" data-fold="tranquera" ${on.draft.tranquera ? "open" : ""}><summary>Tropa que no pediste</summary>
      <p>Los de tu facción${on.state.pactos ? " y quienes tengan un pacto con vos" : ""} pueden mandarte tropa para defender tus pueblos, aunque no estés. Traen su comida y no gastan la tuya.</p>
      <label class="check"><input type="checkbox" data-gatepost ${abierta ? "checked" : ""}><span>Recibir tropa que no pedí</span></label>
      <p>Si no la recibís, se van los que ya vinieron. Los que pidas vienen igual.</p></details>`;
  }

  function headline(r) {
    if (r.kind !== "auxilio") return;
    const [place, user] = [safe(r.place ?? ""), safe(r.user ?? "")];
    if (r.que === "salida") return `${user} manda tropa a defender ${place}`;
    if (r.que === "hambre")
      return sum(r.left)
        ? `Tu tropa pasó hambre camino a ${place}`
        : `Tu tropa murió de hambre camino a ${place}`;
    if (r.que === "llegada")
      return r.side
        ? `Llegó tropa de ${user} a defender ${place}`
        : `Tu tropa llegó a ${place}`;
    if (r.que === "siguen") return `Tu tropa se queda en ${place}`;
    if (r.que === "batalla")
      return r.won
        ? `Tu tropa ayudó a defender ${place}`
        : `Tu tropa perdió en ${place}`;
    return r.side
      ? `La tropa de ${user} se fue de ${place}`
      : `Tu tropa vuelve de ${place}`;
  }
  function detail(r) {
    if (r.kind !== "auxilio") return;
    const troops = `<p>${crowd(r.troops, on.fmt)}.</p>`,
      left = r.until && on.left(r.until) > 0,
      unasked = r.sinpedir && r.side ? "<p>No la pediste. " : "",
      choose =
        '<button class="quiet" data-gatepost="ver">Elegir si recibís tropa que no pediste</button>';
    if (r.que === "salida")
      return `${troops}${left ? `<p>Llega en ${clockTag(r.until)}.</p>` : ""}${unasked}Trae su comida y podés mandarla de vuelta cuando quieras.</p>${choose}`;
    if (r.que === "hambre") {
      const fell = sum(r.troops) - sum(r.left);
      return `<p>No les alcanzaron los víveres. ${fell === 1 ? "Murió uno" : `Murieron ${on.fmt(fell)}`} de ${on.fmt(sum(r.troops))}.</p>`;
    }
    if (r.que === "batalla") {
      const alive = sum(r.left);
      return `<p>Pelearon ${crowd(r.troops, on.fmt)}. ${alive ? `Quedan en pie ${crowd(r.left, on.fmt)}.` : "No quedó nadie en pie."}</p>${on.wounded(r)}${r.horses ? `<p>${plural(r.horses, "caballo de los caídos vuelve", "caballos de los caídos vuelven")} a tu pueblo.</p>` : ""}`;
    }
    if (r.que === "llegada" || r.que === "siguen")
      return `${troops}${r.que === "siguen" ? `<p>${safe(r.user ?? "")} volvió a pedir ayuda.</p>` : ""}${left ? `<p>${r.sinpedir ? "Tienen comida para" : `Se ${r.side ? "van" : "vuelven"} en`} ${clockTag(r.until)}.</p>` : ""}${unasked ? `${unasked}Come lo que trajo.</p>${choose}` : ""}`;
    const why = WHY[r.why]?.[r.side ? 1 : 0];
    return `${troops}${why ? `<p>${why}</p>` : ""}`;
  }
  /** What the report of whoever has them says about them. */
  function stood({ lent }) {
    if (!lent) return "";
    const [came, left] = lent,
      fell = came - left;
    return `<p>${plural(came, "soldado era", "soldados eran")} de tus amigos. ${fell ? `${fell === 1 ? "Cayó" : "Cayeron"} ${on.fmt(fell)}.` : "No cayó ninguno."}</p>`;
  }
  return { coming, detail, door, headline, list, pack, stood };
}
