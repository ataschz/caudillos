// Chasquis and mangrullos on the board: who goes to have a look, who stays on
// watch and what they need. What each thing costs is in reglas/caminos.blood.
import { ask, bookLink, points } from "./ayuda.js";
import { reached, whereabouts } from "./caminos.js";
import { ago } from "./niebla.js";
import { through } from "./rutas.js";
import { safe } from "./game.js";
import { rideKey } from "./encuentro.js";
import { crammed, fleetOf } from "./mercado.js";
import { LOOK, SPY } from "./miradas.js";

export const POSTA = 16; // place of the posta in the plan
const SHOP = 9,
  FOOD = 0,
  HIDES = 4,
  RIDER = 6; // pace of a chasqui, for the rules
export const MANGRULLO = 1;
export const PUESTO = 2;
/** Soldiers who stand on a pass, without works. See reglas/pasos.blood. */
export const GUARDIA = 4;
const FACES = ["", "mangrullo", "puesto", "", "lancero"];
const CLOSED = -1;
export const CALLED = ["", "mangrullo", "puesto", "", "guardia"];
/** Those who stop whoever goes by, and with whom they are counted. */
const stopping = (kind) => kind === PUESTO || kind === GUARDIA;
const ranked = (kind) => (kind === GUARDIA ? PUESTO : kind);
/** Whether a town is next to a place: then it holds it from home. */
const beside = (t, x, y) =>
  Math.max(Math.abs(t.x - x), Math.abs(t.y - y)) === 1;
const total = (list) => list.reduce((a, b) => a + b, 0);

/** Food that some soldiers go through in a day. */
export const daily = (rule, troops) =>
  Math.ceil(total(troops.map((n, i) => n * rule(7, i + 2))) * 24);
/** Days that some food lasts them, in words. In a fast world they eat faster
 * too: food for a week is gone in half of one. */
export function lasting(rule, food, troops, pace = 1) {
  const each = daily(rule, troops);
  if (!each) return "";
  const days = food / each / pace;
  return days < 1.5
    ? `${Math.max(1, Math.round(days * 24))} horas`
    : `${Math.round(days)} días`;
}
/** Of a river: its name comes with the article. */
const by = (river) =>
  river.replace(/^el /, "del ").replace(/^(la|las|los) /, "de $1 ");
/** What an outpost asks, in words. */
export const toll = (n, trade) =>
  n === CLOSED
    ? "no pasa"
    : !n
      ? "gratis"
      : trade
        ? `${n} % de la carga`
        : `${n} de oro por soldado`;
/** Why somebody went by an outpost and left nothing. */
const EXCUSES = {
  fuera: "no le pagan a nadie",
  pagado: "ya había pagado acá",
  reglas: "así están tus reglas",
  vacia: "iban vacías",
  dos: "ya pagó dos peajes en el viaje",
  nuevo: "recién llega al juego",
  tope: "hoy ya te dejó todo lo que puede en un día",
};
/** The last ones who went by one of mine. Chasquis and those who go back home
 * look the same on the map, and here they are the same line without a name. */
export function passers(list, { loot, tile }) {
  if (!list?.length) return "<p>Todavía no pasó nadie.</p>";
  return list
    .map(({ cart, loot: left, user, why }) => {
      if (!user)
        return `<div class="line">${tile("jinete")}<span>Jinetes de paso<small>Gratis: volvían a su casa o llevaban noticias</small></span></div>`;
      const told = why
        ? `Gratis: ${EXCUSES[why] ?? ""}`
        : left
          ? total(left)
            ? "Dejaron"
            : "No tenían con qué pagar"
          : "Pagó el peaje";
      return `<div class="line">${tile(cart ? "carreta" : "jinete")}<span>${cart ? "Carretas" : "Tropa"} de ${safe(user)}<small>${told}</small>${left ? loot(left) : ""}</span></div>`;
    })
    .join("");
}
const TITLES = ["", "Mangrullos", "Puestos"];
/** How many of a kind there are and how many there may be, before reaching the
 * most, with what that depends on. Those on their way also count. */
export function tally({ rule, kind, limits, marches = [], isRevised = true }) {
  const like = ranked(kind),
    [have, most] = limits?.[CALLED[like]] ?? [];
  if (most === undefined) return "";
  let step = 1;
  while (step < 20 && !rule(56, like, step)) step++;
  const away = marches.filter(
    (m) => ranked(CALLED.indexOf(m.kind)) === like,
  ).length;
  return `<div class="step"><span>${TITLES[like]}<small>${isRevised && like === PUESTO ? "Los pasos que cuida tu tropa cuentan como un puesto. " : ""}Cada pueblo suma uno por cada ${step} niveles de su comandancia.${away ? ` ${away === 1 ? "Cuenta el que va" : `Cuentan los ${away} que van`} en camino.` : ""}</small></span><b>Tenés ${have} de ${most}</b></div>`;
}
/** What stops a garrison from leaving, or nothing. */
export function objection({
  rule,
  kind,
  town,
  troops,
  food,
  far,
  have,
  most,
  home = Infinity,
  close = false,
}) {
  const need = rule(55, kind, 2),
    [least, room, , store, reach] = [0, 1, 2, 3, 4].map((k) =>
      rule(55, kind, k),
    ),
    thing = CALLED[kind];
  if (!close && town.levels[0] < need)
    return `Necesitás la comandancia en nivel ${need}.`;
  if (!close && !town.levels[SHOP])
    return "Necesitás un mercado: los víveres van en carretas.";
  if (!close && have >= most)
    return `Ya tenés ${most === 1 ? "el único" : `los ${most}`} que podés mantener. Subí una comandancia para tener ${kind === GUARDIA ? "otra" : "otro"} ${thing}.`;
  if (far > reach) return "Queda demasiado lejos para llevarles víveres.";
  const men = total(troops);
  if (home < least)
    return `${home ? "Te queda un solo soldado" : "No tenés soldados"} en el pueblo y la guardia lleva ${least} o más. Entrenalos en el cuartel.`;
  if (men < least || men > room)
    return `Tienen que ir entre ${least} y ${room} soldados.`;
  const day = daily(rule, troops);
  if (close) return "";
  if (food < day) return `Para un día les hacen falta ${day} de alimento.`;
  if (food > store) return `Entran hasta ${store} de alimento.`;
  return "";
}

/** What a chasqui takes to another caudillo. */
const LETTERS = {
  auxilio: (user) => `Lleva tu pedido de ayuda a ${user}`,
  denuncia: (user) => `Le avisa a ${user} que el pacto termina`,
  propuesta: (user) => `Lleva tu propuesta de pacto a ${user}`,
};

/** The panels. `on` gives what the rest of the board already knows how to do. */
export function outposts(on) {
  const { fmt, span, tile, plural } = on;
  const cost = (kind) => [0, 1, 2, 3, 4].map((r) => on.rule(54, kind, r));
  const riders = () => on.state.riders ?? 0;

  /** Chasquis of a town, in its posta. */
  function stable(t) {
    const { rule } = on,
      level = t.levels[POSTA],
      beds = rule(59, 0, level),
      coming = total(
        t.jobs.filter((j) => j.kind === "chasqui").map((j) => j.qty),
      ),
      price = [0, 1, 2, 3, 4].map((r) =>
        r === FOOD ? rule(59, 1) : r === HIDES ? rule(59, 2) : 0,
      ),
      full = t.riders + coming >= beds;
    return `<div class="step"><span>Chasquis</span><b>${t.riders} de ${beds}</b></div>
      ${free(t)}
      <p>Traen lo nuevo que ve tu tropa en el camino, y van a mirar adonde los mandes. Lo que vieron queda en el mapa. Si van a espiar o de visita, te llega un parte.</p>
      ${afoot()}
      ${
        full
          ? `<p class="why">${coming ? "Se están entrenando." : "No entra nadie más. Ampliá la posta."}</p>`
          : `${on.priceTag(t, price)}<button class="go" data-ride="hire">Entrenar un chasqui <small>${span(rule(59, 3) / on.pace())}</small></button><p class="why">${on.short(t, price)}</p>`
      }`;
  }
  /** How many are at home, of all of them and of this town. */
  function free(t) {
    const { towns, marches } = on.state,
      all = total(towns.map((o) => o.riders ?? 0));
    if (!all) return "";
    const away = total(
      marches
        .filter((m) => m.kind === "chasqui" && m.origin === t.id)
        .map((m) => m.jinetes ?? 1),
    );
    const here = Math.max(0, Math.min(riders(), t.riders - away));
    return `<div class="step"><span>Libres${towns.length > 1 ? `<small>Entre todos tus pueblos. Desde ${safe(t.name)} podés mandar ${here}</small>` : ""}</span><b>${riders()} de ${all}</b></div>`;
  }
  /** All of mine who are away, also those who left on their own, and the way to
   * see each of them on the map. The first one is the first to be back. */
  function afoot() {
    const { marches, rides = [], towns } = on.state;
    const row = (key, way, title, said, at) =>
      `<button class="line" data-trail="${key}">${on.mark(way)}${tile("chasqui")}<span>${title}<small>${said}</small></span>${on.clockTag(at)}</button>`;
    const lines = [
      ...marches
        .filter((m) => m.kind === "chasqui")
        .map((m) => {
          const { title, how, resting, back, way } = doing(m),
            from = towns.length > 1 && towns.find((t) => t.id === m.origin);
          return [
            m.arrive,
            row(
              m.id,
              way,
              title,
              `${how}${resting || back ? "" : `. ${m.jinetes > 1 ? "Llegan" : "Llega"} en ${on.clockTag((m.depart + m.arrive) / 2)}`}${from ? `. Es de ${safe(from.name)}` : ""}`,
              m.arrive,
            ),
          ];
        }),
      ...rides.map((r) => {
        const [x, y] = r.route.slice(-3);
        return [
          r.arrive,
          row(
            rideKey(r),
            "llega",
            `Chasqui a ${on.name(x, y)}`,
            `Salió solo: tu tropa vio algo nuevo${r.from ? ` ${r.from.back ? "volviendo" : "yendo"} a ${on.name(r.from.x, r.from.y)}` : ""}`,
            r.arrive,
          ),
        ];
      }),
    ].sort(([a], [b]) => a - b);
    return lines.length
      ? `<section class="afoot"><h3>En camino</h3><p>A la derecha, cuánto falta para que esté de vuelta. Tocá uno para verlo en el mapa.</p>${lines.map(([, line]) => line).join("")}</section>`
      : "";
  }
  /** Where one of those rows is at this moment, or nothing if it got home. */
  function spot(key) {
    const { marches, rides = [] } = on.state,
      who =
        marches.find((m) => String(m.id) === key) ??
        rides.find((r) => rideKey(r) === key);
    if (!who || who.arrive <= on.now()) return null;
    const { x, y } = whereabouts(who, on.now());
    return [x, y];
  }
  /** Sends somebody to see how a place is. Of a town, also whose it is and what
   * is known of it, to spy on it or to visit it. */
  function scout(x, y, who = {}) {
    const t = on.town(),
      { glances } = on,
      all = glances.ways(who),
      way = glances.chosen(all),
      before = glances.memory(x, y);
    if (!way) return before && `<section class="scout">${before}</section>`;
    const far = Math.hypot(x - t.x, y - t.y),
      going = on.state.marches.find(
        (m) => m.kind === "chasqui" && m.x === x && m.y === y,
      );
    if (going)
      return `<section class="scout"><h3>Hay un chasqui en camino</h3>${errand(going)}${before}</section>`;
    let stop = "";
    if (!t.levels[POSTA])
      stop = `Con una posta en ${safe(t.name)} tenés chasquis para mandar a mirar.`;
    else if (!t.riders)
      stop = `Entrená un chasqui en la posta de ${safe(t.name)}.`;
    else if (!riders()) stop = "Todos tus chasquis están en camino.";
    else if (far > on.rule(59, 5))
      stop = "Queda demasiado lejos para un chasqui.";
    const away = total(
      on.state.marches
        .filter((m) => m.kind === "chasqui" && m.origin === t.id)
        .map((m) => m.jinetes ?? 1),
    );
    const later =
      stop ||
      glances.objection(way, who.user, Math.min(riders(), t.riders - away));
    const seconds = 2 * on.travel([RIDER], x, y);
    return `<section class="scout"><h3>${way === SPY && glances.count(way) > 1 ? "Mandar chasquis" : "Mandar un chasqui"}</h3>
      ${before}
      ${
        stop
          ? `<p>${way === LOOK ? "Va, mira y vuelve a contarte." : "Sirve para saber qué hay en ese pueblo."}</p><p class="why">${stop}</p>${t.levels[POSTA] ? "" : `<button class="quiet" data-site="${POSTA}">Ver la posta</button>`}`
          : `${glances.choice(all, way)}${
              way === LOOK
                ? `<p>Va, mira y vuelve. Entonces lo que vio aparece en el mapa. No pelea ni lo pueden atacar.</p><label class="check"><input type="checkbox" name="mail" ${on.draft.mail ? "checked" : ""}><span>Que haga el correo: va cada ${on.rule(59, 4) / on.pace()} horas<small>Vuelve siempre acá y mantiene al día esta parte del mapa. Ocupa a ese chasqui hasta que lo cortes en la posta.</small></span></label>`
                : `${glances.plan(way, { ...who, x, y })}<p>Cuando vuelva te llega un parte, y también lo leés acá.</p>`
            }${later ? `<p class="why">${later}</p>` : ""}
        <button class="go" data-ride="${x},${y}" data-way="${way}" ${later ? "disabled" : ""}>${{ [LOOK]: "Mandar", [SPY]: "Espiar" }[way] ?? "Visitar"} <small>ida y vuelta ${span(seconds)}</small></button>`
      }</section>`;
  }
  /** Armies on their way that could be told to come here instead. */
  function redirect(x, y) {
    const armies = on.state.marches.filter(
      (m) =>
        m.kind === "ataque" &&
        !m.word &&
        !(m.x === x && m.y === y) &&
        m.arrive > on.now(),
    );
    if (!armies.length || !riders()) return "";
    return `<section class="scout"><h3>Cambiar el rumbo de un ejército</h3>${armies
      .map(
        (m) =>
          `<button class="write" data-divert="${m.id}">Que venga el que va a ${on.name(m.x, m.y)}</button>`,
      )
      .join(
        "",
      )}<p>Les lleva la orden un chasqui. Cambian de rumbo cuando los alcanza.</p></section>`;
  }
  /** Whoever is on the way could be told to go by here. */
  function detour(x, y) {
    const all = on.state.marches.filter(
      (m) =>
        !/^(chasqui|vuelta)$/.test(m.kind) &&
        !m.word &&
        !(m.x === x && m.y === y) &&
        !m.ruta?.por?.some(([a, b]) => a === x && b === y) &&
        m.arrive > on.now(),
    );
    if (!(on.revised() && all.length && riders())) return "";
    return `<section class="scout"><h3>Que pasen por acá</h3>${all
      .map(
        (m) =>
          `<button class="write" data-detour="${m.id}">Los que van a ${on.name(m.x, m.y)}</button>`,
      )
      .join(
        "",
      )}<p>Les lleva la orden un chasqui. Cambian de camino cuando los alcanza.</p></section>`;
  }
  /** What a chasqui is up to, in words. */
  function doing(m) {
    const resting = m.depart > on.now(),
      // Whoever was called back has his own town as the end of the way.
      called = m.x === m.fx && m.y === m.fy && !m.orden,
      back = called || on.now() > (m.depart + m.arrive) / 2,
      many = m.jinetes > 1,
      { what, how } = m.carta
        ? {
            what: "Chasqui",
            how:
              LETTERS[m.carta.que]?.(safe(m.carta.user)) ??
              "Lleva un pedido de ayuda",
          }
        : m.mira
          ? on.glances.errand(m)
          : m.orden
            ? {
                what: "Chasqui",
                how: m.orden.way
                  ? "Lleva la orden de cambiar de camino"
                  : `Lleva a tu tropa la orden de ir a ${safe(m.orden.to || on.name(m.orden.x, m.orden.y))}`,
              }
            : { what: m.mail ? "Correo" : "Chasqui", how: "Va a mirar" };
    return {
      back,
      resting,
      way: resting ? "espera" : back ? "vuelve" : "va",
      title: `${called && many ? `${on.fmt(m.jinetes)} chasquis` : what} a ${on.name(m.x, m.y)}`,
      how: resting
        ? `Descansa. Sale en ${on.clockTag(m.depart)}`
        : called
          ? `${many ? "Vuelven" : "Vuelve"} sin haber llegado`
          : !back
            ? how
            : m.carta
              ? "Vuelve de llevar tu mensaje"
              : m.orden
                ? "Vuelve de llevar una orden"
                : `${many ? "Vuelven" : "Vuelve"} con noticias`,
    };
  }
  /** A line about a chasqui on his way, with what can be asked of him. With
   * `from`, the town he left, only the line. */
  function errand(m, from) {
    const { back, how, resting, title, way } = doing(m);
    return `<div class="trip"><div class="line" data-go="${m.x},${m.y}">${on.mark(way)}${tile("chasqui")}<span>${title}${from ? `<small>${from}</small>` : ""}<small>${how}</small></span>${resting ? "" : on.clockTag(m.arrive)}</div>${
      from
        ? ""
        : m.mail
          ? `<div class="orders"><button class="quiet" data-whistle="${m.id}" aria-label="Cortar el correo: ${title}">Cortar el correo</button></div>`
          : back
            ? ""
            : `<div class="orders"><button class="quiet" data-whistle="${m.id}" aria-label="Que vuelva: ${title}">Que vuelva</button></div>${m.orden ? '<p class="why">Si lo hacés volver, la orden se cancela.</p>' : m.carta ? '<p class="why">Si lo hacés volver, el mensaje no llega.</p>' : ""}`
    }</div>`;
  }

  const verdict = (kind, x, y) => {
    const t = on.town(),
      { draft } = on;
    const ruin = on.state.posts.find((p) => p.x === x && p.y === y),
      close = kind === GUARDIA && beside(t, x, y);
    // Two cannot be in one place, and who only looks on does not hold the pass.
    const other =
      kind === GUARDIA &&
      (ruin && total(ruin.troops) && !stopping(ruin.kind)
        ? ruin
        : on
            .known()
            .find(
              (p) => p.x === x && p.y === y && p.kind === MANGRULLO && !p.at,
            ));
    if (other)
      return other === ruin
        ? "Acá ya está tu mangrullo. Desarmalo antes de apostar una guardia."
        : `Acá hay un mangrullo de ${safe(other.user)}. Atacalo antes de apostar una guardia.`;
    const [have, most] = on.state.limits?.[CALLED[ranked(kind)]] ?? [0, 0];
    const why = objection({
      rule: on.rule,
      kind,
      town: t,
      troops: on.going(t).troops,
      food: draft.food ?? 0,
      far: Math.hypot(x - t.x, y - t.y),
      have,
      most,
      home: total(on.spare(t)),
      close,
    });
    if (why) return why;
    if (close)
      return on.short(t, [daily(on.rule, on.going(t).troops), 0, 0, 0, 0]);
    const price = ruin ? [0, 0, 0, 0, 0] : cost(kind);
    price[FOOD] += draft.food;
    const carts = on.carts(t);
    if (total(price) > carts)
      return crammed({
        carts,
        load: total(price),
        fleet: fleetOf(on.rule, t, t.levels[SHOP]),
        need: "hacen falta",
        fixed: true,
      });
    return on.short(t, price);
  };
  /** Outposts of others that somebody has seen, with what they ask. */
  const barriers = (trade) =>
    on
      .known()
      .filter((p) => stopping(p.kind))
      .map((p) => ({ ...p, asks: p.fee?.[trade ? 0 : 1] ?? 0 }))
      .filter((p) => p.asks);
  /** Those that they would rather not meet on the way to a place. */
  const avoided = (trade, x, y, pass = "pagar", thrifty = false) => {
    if (pass === "fuerza" && !trade) return [];
    return barriers(trade)
      .filter((p) => thrifty || pass === "rodear" || p.asks === CLOSED)
      .filter((p) => !(p.x === x && p.y === y))
      .map((p) => [p.x, p.y]);
  };
  /** Which outposts are on the way that was just looked at. */
  function crossed(trade) {
    const way = on.heading() ?? { route: [] },
      { x, y } = way;
    return barriers(trade).filter(
      (p) => !(p.x === x && p.y === y) && reached(on.rule, way, p.x, p.y) >= 0,
    );
  }
  /** The same, and what to do about them. Those who only go to defend somebody
   * are `calm`: they do not fight on the way. */
  function passage(trade, calm = trade) {
    // Carts always begin by paying: only soldiers go as they usually do.
    const pass = trade ? (on.draft.pass ?? "pagar") : on.usual.pass(on.draft),
      met = crossed(trade);
    const words = { pagar: "Pagar", rodear: "Rodear", fuerza: "Pelear" };
    const choice = `<fieldset class="stance pass"><legend>${met.length ? "Qué hacen" : "Si alguien cobra peaje en el camino"}</legend>${Object.entries(
      words,
    )
      .filter(([way]) => !(calm && way === "fuerza"))
      .map(
        ([way, text]) =>
          `<label><input type="radio" name="pass" value="${way}" ${way === pass ? "checked" : ""}><span>${text}</span></label>`,
      )
      .join("")}</fieldset>`;
    if (met.length)
      return `${met
        .map(
          (p) =>
            `<div class="step toll"><span>Pasan por ${safe(p.name)}<small>De ${safe(p.user)}</small></span><b>${toll(p.asks, trade)}</b></div>`,
        )
        .join("")}${choice}${on.lanes.chooser()}`;
    return `${on.lanes.chooser()}<details class="pass" ${on.draft.pass ? "open" : ""}><summary>Si hay un puesto en el camino: ${words[pass].toLowerCase()}</summary>${choice}</details>`;
  }
  /** What could be seen from a place, or how far it stops people. */
  function ring([x, y]) {
    const own = on.state.posts?.find((p) => p.x === x && p.y === y),
      kind =
        own?.kind ??
        { mangrullo: MANGRULLO, puesto: PUESTO, guardia: GUARDIA }[
          on.draft.counter
        ] ??
        0;
    if (!kind) return null;
    return stopping(kind)
      ? { x, y, far: on.rule(57), square: true }
      : { x, y, far: on.rule(53, kind) };
  }

  /** What the postas, fords and passes that the map shows are good for. */
  function stop([x, y, kind, name, river]) {
    const { rule } = on,
      need = (k) => fmt(rule(55, PUESTO, k)),
      price = (r) => fmt(rule(54, PUESTO, r)),
      what = [
        /^Posta/.test(name) ? "Es una posta" : "Es una parada",
        on.revised() ? "Es un vado" : "Es un cruce de río",
        "Es un paso de montaña",
        "Es un paso de canoas",
        "Es un puente",
      ][kind],
      over = !on.revised()
        ? ""
        : rule(600, x, y) === 4
          ? "La cordillera se cruza solo por sus pasos: son el único lugar para ir de un lado al otro."
          : kind && kind !== 2
            ? "Los ríos grandes se cruzan solo por un vado, un paso de canoas o un puente. Los arroyos, por cualquier lado."
            : "",
      paved = rule(58, x, y),
      crossing = on.revised() && rule(600, x, y) > 0;
    return `<p>${what}${river ? ` ${by(river)}` : " de los caminos viejos"}.${over ? ` ${over}` : ""}${crossing ? " Acá podés levantar un puesto de avanzada o apostar tropa." : paved ? " Acá podés levantar un puesto de avanzada." : ""}</p>${crossing ? held(x, y) : ""}${ask(
      "¿Para qué sirve este lugar?",
      `${points(
        [
          [
            "El camino",
            "Por camino se viaja más rápido que a campo, así que por acá pasan ejércitos y carretas. No hace falta tomar la posta para usarlo.",
          ],
          [
            "El puesto",
            `Quien lo levanta decide qué hacer con los que pasan a ${fmt(rule(57))} leguas o menos: cobrarles peaje, dejarlos pasar o cerrarles el paso. También se puede en cualquier otro punto de un camino${crossing ? " y en cualquier paso. En un paso solo para a quien lo cruza" : ""}.`,
          ],
          [
            "Qué pide",
            `Comandancia en nivel ${need(2)}, un mercado y de ${need(0)} a ${need(1)} soldados de guardia. Cuesta ${price(1)} de madera, ${price(2)} de oro y ${price(3)} de piedra, más los víveres. Tiene que quedar a ${need(4)} leguas o menos de tu pueblo.`,
          ],
          crossing && [
            "La guardia",
            `En un paso también podés apostar tropa, sin levantar nada. Come de lo que lleva y se vuelve cuando se le acaba. Si tu pueblo está pegado, come de tu galpón.`,
          ],
          ["Bandoleros", "Nunca acampan en estos lugares."],
        ].filter(Boolean),
      )}<p>No es la Posta de tu pueblo, que es el edificio donde se entrenan los chasquis.</p>`,
      {
        key: "paradas",
        draft: on.draft,
        page: "puestos",
      },
    )}`;
  }

  /** Those who stop people at a pass: whoever is on it or close by. */
  const near = (x, y) => (p) =>
    stopping(p.kind) &&
    Math.max(Math.abs(p.x - x), Math.abs(p.y - y)) <= on.rule(57);
  /** Somebody else who has a pass. Who is on it goes before who is next to it. */
  const holder = (x, y) => {
    const all = on.known().filter(near(x, y));
    return all.find((p) => p.x === x && p.y === y) ?? all[0];
  };
  /** Who has a pass, as far as anybody of mine can tell. */
  function held(x, y) {
    const mine = on.state.posts?.find((p) => near(x, y)(p) && total(p.troops)),
      other = holder(x, y);
    const said = mine
      ? "Este paso es tuyo."
      : other
        ? `Lo tiene ${safe(other.user)}, ${on.side(other.faction)}.`
        : "Que se sepa, no lo tiene nadie: se pasa gratis. El primero que llega se lo queda.";
    return `<p>${said}${on.rule(611, x, y) ? " Es paso de una metrópolis: nadie lo puede cerrar." : ""} ${bookLink("pasos", "Más en la cartilla")}</p>`;
  }

  /** Soldiers, wood and food to raise something here. */
  function raise(kind, x, y, ruin) {
    const t = on.town(),
      { draft, rule } = on,
      [least, room] = [rule(55, kind, 0), rule(55, kind, 1)];
    if (draft.guard !== kind) {
      // The smallest garrison, with food for a week or so.
      draft.guard = kind;
      const spare = on.spare(t),
        first = [0, 1, 2].findIndex((i) => spare[i] >= least);
      draft.troops = [0, 1, 2].map((i) => (i === first ? least : 0));
      draft.food = Math.min(
        rule(55, kind, 3),
        Math.ceil((daily(rule, draft.troops) * 7) / 10) * 10,
      );
    }
    const { kinds, troops } = on.going(t),
      stop = verdict(kind, x, y),
      price = ruin ? [0, 0, 0, 0, 0] : cost(kind),
      guard = kind === GUARDIA,
      close = guard && beside(t, x, y);
    price[FOOD] += close ? daily(rule, troops) : draft.food;
    // Whoever is next to a pass holds it too, and has to be thrown out.
    const foe = guard && holder(x, y);
    const wait = lasting(rule, draft.food, troops, on.pace()),
      seconds = kinds.length ? on.march(kinds, x, y, false, t, true) : 0;
    return `<form data-form="levantar" class="army"><h3>${ruin ? "Volver a ocuparlo" : guard ? "Apostar tropa" : `Levantar un ${CALLED[kind]}`} desde ${safe(t.name)}</h3>
      <p>${
        guard
          ? `Cuidan el paso: vos decidís quién cruza gratis, quién paga y quién no. ${close ? `Viven al lado, así que comen del galpón de ${safe(t.name)} y no cuentan como un puesto.` : "No levantan nada, comen de lo que llevan y se vuelven cuando se les acaba."}${foe ? ` Ahora lo tiene ${safe(foe.user)}: hay que sacarlo peleando${rule(600, x, y) < 4 ? ", y quien ataca arranca con media tropa todavía del otro lado" : ""}.` : ""}`
          : kind === PUESTO
            ? `Para a quien pase por el camino, a ${rule(57)} leguas de acá. Vos decidís a quién cobrarle, a quién dejar pasar y a quién no.`
            : `Desde arriba se ve todo lo que pasa a ${rule(53, kind)} leguas a la redonda.`
      } Quedan de guardia de ${least} a ${room} soldados, y comen.</p>
      ${close ? "" : tally({ rule, kind, limits: on.state.limits, marches: on.state.marches, isRevised: on.revised() })}
      ${ruin ? "" : on.warning(x, y)}${ruin ? "" : `<label><span>Nombre</span><input name="name" type="text" minlength="2" maxlength="24" required placeholder="${guard ? "Guardia del Paso" : kind === PUESTO ? "Puesto de la Cruz" : "Mangrullo del Sauce"}" value="${safe(draft.name ?? "")}"></label>`}
      ${on.muster(t)}
      ${close ? "" : `<label>${tile("alimento")}<span>Víveres</span><input type="number" name="food" min="0" max="${rule(55, kind, 3)}" value="${draft.food}"><small>${wait && `para ${wait}`}</small></label>`}
      ${on.priceTag(t, price)}
      ${kinds.length ? passage(false) : ""}
      <p class="why halt" data-check="levantar">${stop}</p>
      ${on.usual.note(draft, { pass: kinds.length })}
      <button class="go" ${stop ? "disabled" : ""}>Mandar <small>${kinds.length ? span(seconds) : "elegí la guardia"}</small></button></form>`;
  }

  /** What an outpost has charged and who has to pay. */
  function till(p, t) {
    const { draft, rule } = on;
    draft.rules ??= structuredClone(p.rules);
    // Nobody may close the passes of the great cities. Until the revision any
    // outpost could, and nothing else was told of them.
    const isRevised = on.revised(),
      open = isRevised && rule(611, p.x, p.y) > 0;
    const pick = (key, value, trade) =>
      `<select data-rule="${key}" aria-label="${trade ? "Carretas" : "Ejércitos"}">${(trade
        ? [0, 5, 10, 15, 20, CLOSED]
        : [0, 1, 2, 3, 4, CLOSED]
      )
        .filter((n) => !(open && n === CLOSED))
        .map(
          (n) =>
            `<option value="${n}" ${n === value ? "selected" : ""}>${n === CLOSED ? "No pasan" : !n ? "Gratis" : trade ? `${n} %` : `${n} de oro`}</option>`,
        )
        .join("")}</select>`;
    const row = (name, key, fee, drop = "") =>
      `<tr><th>${name}${drop}</th><td>${pick(`${key}.0`, fee[0], true)}</td><td>${pick(`${key}.1`, fee[1], false)}</td></tr>`;
    const { aliados, faccion, resto, salvo } = draft.rules;
    return `<h3>${isRevised ? "En el cofre" : "Lo cobrado"}</h3>${
      p.chest.some((n) => n >= 1) || p.fusiles
        ? `${on.loot(p.chest.map(Math.floor))}${p.fusiles ? `<p>Fusiles recuperados: ${p.fusiles}</p>` : ""}<button class="go" data-pack="collect">Llevarlo a ${safe(t.name)}</button>`
        : "<p>Todavía no pasó nadie que pague.</p>"
    }
      <h3>Los últimos que pasaron</h3>${passers(p.pasaron, on)}
      ${on.cross?.guard(-p.id) ?? ""}
      <form data-form="reglas" class="army rules"><h3>Quién pasa</h3>
        <table><thead><tr><th></th><th>Carretas</th><th>Ejércitos</th></tr></thead><tbody>
        ${row("Tu facción", "faccion", faccion)}${on.state.pactos ? row("Con pacto", "aliados", aliados) : ""}${row("Los demás", "resto", resto)}
        ${salvo.map((o, n) => row(safe(o.user), `salvo.${n}.pago`, o.pago, `<button type="button" class="quiet" data-deals="${n}">Quitar</button>`)).join("")}
        </tbody></table>
        <div class="named"><input name="guest" type="text" maxlength="24" placeholder="Trato aparte con…" value="${safe(draft.guest ?? "")}" aria-label="Nombre de otra persona"><button type="button" class="quiet" data-deals="add">Agregar</button></div>
        ${on.state.pactos ? "<p>Con quien tengas un pacto pasa gratis, salvo que elijas otra cosa o le pongas un trato aparte.</p>" : ""}
        <p>Las carretas dejan parte de la carga. Los ejércitos pagan en oro por cada soldado.</p>
        <p>Nunca pagan los chasquis, quienes vuelven a su casa, las carretas vacías, los malones y bandoleros, quien recién llega al juego ni quien ya pagó dos peajes en el viaje.${isRevised ? " En un día, cada uno te deja como mucho lo mismo que podés pedir de ayuda. Pasado eso, cruza gratis." : ""}</p>
        ${open ? "<p>Es paso de una metrópolis: se puede cobrar, pero no cerrar.</p>" : ""}
        <p>Se cobra a ${on.rule(57)} leguas o menos. Tu guardia ve hasta ${on.rule(53, p.kind)}: a quien ${isRevised ? "da un rodeo" : "rodea el puesto"} lo ves pasar cerca, pero no paga.</p>
        <button class="go">Guardar</button></form>`;
  }
  /** One of the rules changed: "resto.0" or "salvo.2.pago.1". */
  function write(key, value) {
    const path = key.split("."),
      last = path.pop();
    path.reduce((o, k) => o[k], on.draft.rules)[last] = Number(value);
  }
  /** Adds somebody with a deal of their own, or takes them away. */
  function deals(what) {
    const { draft } = on,
      { salvo } = draft.rules,
      user = (draft.guest ?? "").trim();
    if (what !== "add") salvo.splice(Number(what), 1);
    else if (user && !salvo.some((o) => o.user === user)) {
      salvo.push({ user, pago: [0, 0] });
      draft.guest = "";
    }
  }
  /** One of mine: how they are doing and what can be sent to them. */
  function mine(p) {
    const { draft, rule } = on,
      t = on.town(),
      most = rule(55, p.kind, 3);
    const head = on.head(
      FACES[p.kind],
      on.me().faction,
      p.name,
      `Tu ${CALLED[p.kind]}${p.kind === GUARDIA ? " en el paso" : ""}. ${on.where(p.x, p.y)}`,
    );
    if (!total(p.troops))
      return `${head}${on.state.cruce?.places.includes(-p.id) ? (on.cross?.guard(-p.id) ?? "") : ""}<p>${p.busy ? "La guardia está peleando." : `Está vacío y se viene abajo en ${on.clockTag(p.until)}`}</p>
        ${p.busy ? "" : raise(p.kind, p.x, p.y, true) + '<button class="quiet" data-pack="1">Desarmarlo</button>'}`;
    const coming = on.state.marches.filter(
      (m) =>
        m.kind === "abasto" && !m.paraColumna && m.x === p.x && m.y === p.y,
    );
    const each = daily(rule, p.troops),
      guard = p.kind === GUARDIA,
      home =
        guard &&
        on.state.towns.find((o) => o.id === p.town && beside(o, p.x, p.y));
    p.escolta?.forEach((n, i) => {
      draft["abasto_" + i] ??= n;
    });
    draft.food ??= Math.min(p.refill || each * 7, Math.floor(most));
    const stop = resupply(p, t),
      lasts = lasting(rule, draft.food, p.troops, on.pace());
    return `${head}
      ${home ? "" : `<div class="step"><span>Víveres para</span><b>${on.clockTag(p.until)}</b></div>`}
      <div class="step"><span>Quedan ${fmt(p.food)} de ${fmt(most)}<small>Comen ${fmt(each * on.pace())} por día</small></span></div>
      ${stopping(p.kind) ? till(p, t) : ""}
      <h3>De guardia</h3>${on.party(p.troops)}
      ${coming.map((m) => `<div class="line">${tile("carreta")}<span>${fmt(m.loot[FOOD])} de alimento en camino</span>${on.clockTag(m.arrive)}</div>`).join("")}
      ${
        guard
          ? `<p>${home ? `Comen del galpón de ${safe(home.name)}.` : "No se les puede mandar más comida: cuando se les acaba, se vuelven y el paso queda libre."}</p>`
          : `<form data-form="abastecer" class="army"><h3>Mandar víveres desde ${safe(t.name)}</h3>
        <label>${tile("alimento")}<span>Alimento</span><input type="number" name="food" min="1" max="${most}" value="${draft.food}"><small>${lasts && `para ${lasts}`}</small></label>
        <label class="check"><input type="checkbox" name="refill" ${(draft.refill ?? p.refill > 0) ? "checked" : ""}><span>Mandar lo mismo cada vez que les quede para medio día</span></label>
        ${p.escolta ? `<p>Escolta programada de ${total(p.escolta)}.</p>` : ""}${on.cross?.escort(t, "abasto") ?? ""}
        <p class="why" data-check="abastecer">${stop}</p>
        <button class="go" ${stop ? "disabled" : ""}>Mandar <small>${span(on.travel([0], p.x, p.y))}</small></button></form>`
      }
      ${p.refill ? '<button class="quiet" data-pack="stop">No mandar más solo</button>' : ""}
      ${on.army(p.x, p.y, "refuerzo")}
      ${
        draft.pack
          ? `<div class="recall"><p>La guardia vuelve con lo que quede${guard ? " y el paso queda libre" : ` y el ${CALLED[p.kind]} se desarma`}.</p><button class="go" data-pack="1">Sí, que vuelvan</button><button class="quiet" data-pack="0">Dejarlos ahí</button></div>`
          : `<button class="quiet" data-pack="ask">${guard ? "Que vuelvan" : "Que vuelvan y lo desarmen"}</button>`
      }`;
  }
  const resupply = (p, t) => {
    const food = on.draft.food ?? 0;
    if (food < 1) return "Elegí cuánto mandar.";
    if (food > on.rule(55, p.kind, 3))
      return `Entran hasta ${fmt(on.rule(55, p.kind, 3))}.`;
    if (!t.levels[SHOP]) return `${safe(t.name)} no tiene mercado ni carretas.`;
    if (food > on.carts(t))
      return crammed({
        carts: on.carts(t),
        load: food,
        fleet: fleetOf(on.rule, t, t.levels[SHOP]),
      });
    return on.short(t, [food, 0, 0, 0, 0]);
  };
  /** Somebody else's. */
  function theirs({ kind, x, y, faction, name, user, at, fee, shut }) {
    return `${on.head(
      FACES[kind],
      faction >= 0 ? faction : 11,
      name,
      `${kind === GUARDIA ? "Una" : "Un"} ${CALLED[kind]} de ${safe(user)}, ${on.side(faction)}. ${on.where(x, y)}`,
    )}
      ${at ? stale(at) : `<p>Hay soldados de guardia. ${stopping(kind) ? `Paran a quien pase por ${on.revised() ? "acá" : "el camino"}.` : "Ven a todo el que pasa cerca."}</p>`}
      ${shut && on.revised() ? `<p class="why">${safe(user)} cerró ${on.rule(600, x, y) ? "este paso" : "el camino"}.</p>` : ""}
      ${fee ? `<div class="step"><span>Tus carretas</span><b>${toll(fee[0], true)}</b></div><div class="step"><span>Tus ejércitos</span><b>${toll(fee[1], false)}</b></div>` : ""}
      ${on.gate(user, faction, () =>
        on.revised() && on.rule(600, x, y) && stopping(kind)
          ? seize(x, y)
          : on.road(x, y) + on.army(x, y, "ataque"),
      )}
      ${at ? scout(x, y) : ""}`;
  }
  /** A pass that somebody else holds: to throw them out, or to stay in it. */
  const seize = (x, y) => {
    const crossing = on.rule(600, x, y) < 4;
    return on.choices([
      [
        "ataque",
        "Atacar",
        () => {
          if (on.draft.guard) {
            // Those who were going to stay are not the ones who attack.
            delete on.draft.guard;
            on.draft.troops = [0, 0, 0];
          }
          return `<p>${crossing ? "Quien ataca un paso de río arranca con media tropa todavía del otro lado. " : ""}Si ganan, la guardia se va y tu tropa vuelve.</p>${on.road(x, y)}${on.army(x, y, "ataque")}`;
        },
      ],
      ["guardia", "Quedarse con el paso", () => raise(GUARDIA, x, y)],
    ]);
  };
  const stale = (at) =>
    `<p class="seen">Avistado ${ago(on.now() - at)}. Desde entonces puede haber cambiado.</p>`;

  /** All of them but those at work, to see at a glance who is about to run out of food. */
  function list() {
    const { posts = [], rides = [], marches } = on.state;
    const lines = [
      ...posts
        .filter((p) => FACES[p.kind])
        .map(
          (p) =>
            `<button class="line" data-post="${p.x},${p.y}">${tile(FACES[p.kind], on.me().faction)}<span>${safe(p.name)}<small>${p.busy ? "La guardia está peleando" : total(p.troops) ? `${plural(total(p.troops), "soldado", "soldados")}, víveres para` : "Vacío. Se viene abajo en"}</small></span>${p.busy ? "" : on.clockTag(p.until)}</button>`,
        ),
      ...marches.filter((m) => m.kind === "chasqui").map((m) => errand(m)),
      ...rides.map(
        ({ arrive, from }) =>
          // Those who left before an update do not say where they come from.
          `<div class="trip"><div class="line">${on.mark("llega")}${tile("chasqui")}<span>Un chasqui trae noticias de tu tropa${from ? `<small>La que ${from.back ? "vuelve" : "va"} a ${on.name(from.x, from.y)}. Vio algo nuevo</small>` : ""}</span>${on.clockTag(arrive)}</div></div>`,
      ),
    ];
    return lines.length
      ? `<section><h3>Puestos y chasquis</h3>${lines.join("")}</section>`
      : "";
  }

  /** The order of a form, ready to be sent. */
  function order(form, [x, y]) {
    const t = on.town(),
      { draft } = on,
      post = on.state.posts.find((p) => p.x === x && p.y === y);
    if (form === "levantar")
      return {
        op: "levantar",
        town: t.id,
        kind: CALLED[draft.guard],
        x,
        y,
        troops: on.going(t).troops,
        food:
          draft.guard === GUARDIA && beside(t, x, y) ? undefined : draft.food,
        name: post?.name ?? draft.name,
        paso: on.usual.pass(draft),
        ...(draft.guard === GUARDIA && on.betrayal()),
      };
    if (form === "reglas")
      return { op: "reglas", post: post.id, ...draft.rules };
    if (form === "abastecer")
      return {
        op: "abastecer",
        ...on.cross?.chosen("abasto"),
        town: t.id,
        post: post.id,
        food: draft.food,
        repetir: draft.refill ?? post.refill > 0,
      };
  }
  /** What becomes of whatever a chasqui was taking. */
  function called(id) {
    const { carta, orden } = on.state.marches.find((m) => m.id === id) ?? {};
    if (orden) return "El chasqui vuelve y la orden queda cancelada.";
    return carta ? "El chasqui vuelve sin dar tu mensaje." : "Le avisamos.";
  }
  /** What a button asks for, or nothing if it was only about the panel. */
  function press({ detour, divert, ride, way, whistle, pack }, cell) {
    const t = on.town(),
      { draft } = on;
    if (divert)
      return [
        {
          op: "desviar",
          march: Number(divert),
          x: cell[0],
          y: cell[1],
          ...(draft.traicion && { traicion: true }),
        },
        "Salió un chasqui con la orden.",
      ];
    if (detour) {
      const m = on.state.marches.find(({ id }) => id === Number(detour));
      return [
        {
          op: "desviar",
          march: m.id,
          x: m.x,
          y: m.y,
          // Whatever else they had been told still counts.
          ruta: { ...m.ruta, por: through(m.route, m.ruta?.por ?? [], cell) },
        },
        "Salió un chasqui con la orden.",
      ];
    }
    if (ride === "hire")
      return [{ op: "chasquis", town: t.id, count: 1 }, "Se está entrenando."];
    if (ride)
      return [
        {
          op: "chasqui",
          town: t.id,
          x: cell[0],
          y: cell[1],
          ...(way === LOOK ? { correo: !!draft.mail } : on.glances.order(way)),
        },
        way === LOOK && draft.mail
          ? "Salió el correo."
          : way === SPY && on.glances.count(way) > 1
            ? "Salieron los chasquis."
            : "Salió el chasqui.",
      ];
    if (whistle)
      return [
        { op: "volver", march: Number(whistle) },
        called(Number(whistle)),
      ];
    if (pack === "ask" || pack === "0") {
      draft.pack = pack === "ask";
      return null;
    }
    const post = on.state.posts.find((p) => p.x === cell[0] && p.y === cell[1]);
    if (pack === "stop")
      return [
        {
          op: "abastecer",
          town: t.id,
          post: post.id,
          food: 0,
          repetir: false,
          ya: false,
        },
        "Ya no salen carretas solas.",
      ];
    if (pack === "collect")
      return [
        { op: "recaudar", post: post.id, town: t.id },
        FACES[post.kind]
          ? "Salieron las carretas con lo cobrado."
          : "Salió la carreta con lo que juntaron.",
      ];
    return [{ op: "desarmar", post: post.id }, "Vuelven a casa."];
  }
  /** Says again what is wrong with what is being typed. */
  function check(form, [x, y]) {
    const post = on.state.posts.find((p) => p.x === x && p.y === y);
    return form === "levantar"
      ? verdict(on.draft.guard, x, y)
      : resupply(post, on.town());
  }
  return {
    avoided,
    barriers,
    check,
    crossed,
    deals,
    detour,
    errand,
    known: () => on.known(),
    list,
    mine,
    order,
    passage,
    press,
    raise,
    redirect,
    ring,
    scout,
    spot,
    stable,
    stale,
    stop,
    theirs,
    write,
  };
}
