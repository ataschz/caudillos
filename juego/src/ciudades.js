// What happens to the historic cities on the board and on the map: famines,
// epidemics, mutinies and fairs. Everybody hears about them. The numbers are in
// reglas/ciudades.blood and the words in crisis.js.
import { ShieldOff, Store, Thermometer, WheatOff } from "lucide";
import { clamp, safe } from "./game.js";
import { heads } from "./unidades.js";
import { FAIR, HISTORY, TROUBLES } from "./crisis.js";
import { pick, unchosen, wording } from "./cambio.js";
import { amountOf, crammed, fleetOf } from "./mercado.js";

const ICONS = [null, WheatOff, Thermometer, ShieldOff, Store];
const TINTS = ["", "#d98a3a", "#9fb08a", "#d8583f", "#e2c15a"];
const [TOLD, ON] = [0, 1];
/** Columns of the rules, and of their distances. */
const [DROP, HARVEST, WORKS, GOOD] = [2, 3, 4, 6];
const SHOP = 9;

/** The drawing of an icon, for the canvas. */
const drawn = new Map();
function strokes(kind) {
  if (!drawn.has(kind)) {
    const path = new Path2D();
    for (const [tag, a] of ICONS[kind])
      path.addPath(
        new Path2D(tag === "line" ? `M${a.x1} ${a.y1}L${a.x2} ${a.y2}` : a.d),
      );
    drawn.set(kind, path);
  }
  return drawn.get(kind);
}
/** A badge by each city where something happens, over the towns. It is dashed
 * until it begins. */
export function turmoil(chart, s) {
  const { c } = chart,
    r = clamp(s * 0.9, 11, 16);
  for (const { x: i, y: j, city, kind, soon } of chart.troubles) {
    const [a, b] = chart.screen(i + 0.5, j + 0.5);
    if (a < -40 || b < -40 || a > innerWidth + 40 || b > innerHeight + 40)
      continue;
    const size = clamp(
      s * (2 + chart.rule(28, city) * 0.35),
      16 + chart.rule(28, city) * 2.4,
      74,
    );
    const x = a + size * 0.42 + r * 0.4,
      y = b - size * 0.45;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fillStyle = "#171411ee";
    c.fill();
    c.strokeStyle = TINTS[kind];
    c.lineWidth = 2;
    c.setLineDash(soon ? [3.5, 3] : []);
    c.stroke();
    c.setLineDash([]);
    c.save();
    const k = (r * 1.2) / 24;
    c.translate(x - 12 * k, y - 12 * k);
    c.scale(k, k);
    c.strokeStyle = "#f4ead6";
    c.lineWidth = 2;
    c.lineCap = c.lineJoin = "round";
    c.stroke(strokes(kind));
    c.restore();
    chart.solid.push({ of: `c${city}`, box: [x - r, y - r, x + r, y + r] });
    if (s < 4) continue;
    chart.labels.push({
      of: `c${city}`,
      text: soon ? `${TROUBLES[kind].name}, pronto` : TROUBLES[kind].name,
      x,
      below: y + r + 3,
      above: y - r - 21,
      rank: 70,
      look: { bar: TINTS[kind] },
    });
  }
}

/** The panels. `on` gives what the rest of the board already knows how to do. */
export function cities(on) {
  const { clockTag, fmt, icon, span, tile } = on;
  const all = () => on.state?.ciudades ?? [];
  const of = (city) => (city ? all().find((e) => e.city === city) : undefined);
  /** Only what is already felt. */
  const felt = (city) => {
    const e = of(city);
    return e?.stage === ON ? e : undefined;
  };
  const effect = (kind, what) => on.rule(162, kind, what);
  const drop = (kind) => Math.round(effect(kind, DROP) * 100);
  const spot = (city) => [on.rule(22, city, 0), on.rule(22, city, 1)];
  const missing = (e) => Math.max(0, e.need - e.got);

  /** For the map. */
  const marks = () =>
    all().map(({ city, kind, stage }) => {
      const [x, y] = spot(city);
      return { city, kind, soon: stage === TOLD, x, y };
    });
  /** When any of them changes, to look again. */
  const dates = () =>
    all().map(({ since, stage, until }) => (stage === TOLD ? since : until));
  /** What the works and the harvest of a city are left with. */
  const works = (t) => (felt(t.city) ? effect(felt(t.city).kind, WORKS) : 1);
  /** Of the defenders of a city, those who are at their post. */
  const steady = (city, troops) => {
    const e = felt(city);
    return e ? troops.map((n) => on.rule(163, e.kind, n)) : troops;
  };
  /** What its market gives, if a fair is on. */
  const rate = (t, usual) =>
    felt(t.city)?.kind === FAIR ? Math.max(usual, on.rule(167)) : usual;
  /** Whether nobody arrives because of this and not of something else. */
  const shut = (t) => {
    const e = felt(t.city);
    return !!e && t.barred === e.until;
  };

  // Helping and trading ---------------------------------------------------------

  /** Sums that are ready for the form: as much as it needs and there is. */
  function helping(e) {
    const t = on.town(),
      good = effect(e.kind, GOOD),
      own = t.city === e.city,
      free = own ? Infinity : on.carts(t),
      most = Math.floor(Math.min(missing(e), on.has(t, good), free));
    // Not everything there is: those at home eat too.
    on.draft.aid ??= Math.max(
      0,
      Math.min(most, Math.ceil(on.has(t, good) / 2)),
    );
    return { good, most, own, t, amount: Number(on.draft.aid) || 0 };
  }
  /** Why the carts would not arrive in time, or nothing. */
  function late(e, seconds) {
    const there = on.now() + seconds * 1000;
    if (there >= e.until)
      return "Las carretas llegarían cuando ya terminó. Probá desde un pueblo más cercano.";
    if (e.kind === FAIR && there < e.since)
      return `Llegarían antes de que abra. Podés mandarlas dentro de ${span((e.since - there) / 1000)}.`;
    return "";
  }
  const shopless = (t) =>
    t.levels[SHOP] ? "" : `${safe(t.name)} no tiene mercado ni carretas.`;
  function unhelpful(e) {
    const { amount, good, own, t } = helping(e),
      least = Math.min(on.rule(171), missing(e));
    if (!own && shopless(t)) return shopless(t);
    if (!Number.isInteger(amount) || amount < least)
      return `Elegí cuánto, desde ${fmt(least)}.`;
    if (amount > missing(e)) return `Hacen falta ${fmt(missing(e))}, no más.`;
    if (amount > on.has(t, good))
      return `En ${safe(t.name)} tenés ${fmt(on.has(t, good))}.`;
    if (own) return "";
    if (amount > on.carts(t))
      return crammed({
        carts: on.carts(t),
        load: amount,
        fleet: fleetOf(on.rule, t, t.levels[SHOP]),
      });
    return late(e, on.travel([0], ...spot(e.city)));
  }
  function bartering() {
    const { amount = 500, give, take } = on.draft;
    return { amount: Number(amount) || 0, give, take };
  }
  /** The words of the button. */
  function deal() {
    const { amount, give, take } = bartering();
    return wording("Mandar", {
      amount,
      give,
      got: amount * on.rule(167),
      into: take === undefined ? null : (n) => amountOf(take, n),
    });
  }
  function unsold(e) {
    const t = on.town(),
      { amount, give, take } = bartering();
    if (shopless(t)) return shopless(t);
    if (unchosen(give, take)) return unchosen(give, take);
    if (!Number.isInteger(amount) || amount < on.rule(171))
      return `Elegí cuánto, desde ${fmt(on.rule(171))}.`;
    if (amount > on.has(t, give))
      return `En ${safe(t.name)} tenés ${fmt(on.has(t, give))}.`;
    if (amount > on.carts(t))
      return crammed({
        carts: on.carts(t),
        load: amount,
        fleet: fleetOf(on.rule, t, t.levels[SHOP]),
      });
    return late(e, on.travel([0], ...spot(e.city)));
  }

  function help(e) {
    if (!missing(e))
      return "<p>Ya juntaron lo que hacía falta. En pocas horas termina.</p>";
    const { amount, good, most, own, t } = helping(e),
      stop = unhelpful(e);
    const seconds = own ? 0 : on.travel([0], ...spot(e.city));
    return `<form data-form="socorrer" class="army"><h3>${own ? "Dar del galpón de la ciudad" : `${TROUBLES[e.kind].plea} desde ${safe(t.name)}`}</h3>
      <label>${tile(on.goods[good])}<span>${on.wares[good]}</span><input type="number" name="aid" min="1" max="${missing(e)}" value="${amount}"><button type="button" data-aid="${Math.max(0, most)}">de ${fmt(on.has(t, good))}</button></label>
      ${own ? "" : (on.cross?.escort(t, "socorrer") ?? "") + on.passage(true)}<p class="why" data-check="socorrer">${stop}</p>
      <button class="go" ${stop ? "disabled" : ""}>${own ? "Dar" : `Mandar <small>${span(seconds)}</small>`}</button>
      <p class="why">Es una ayuda: no te dan nada a cambio, pero suma reputación en la ciudad.${own ? "" : " Si llega tarde o sobra, la carga vuelve."}</p></form>`;
  }
  function stall(e) {
    const t = on.town();
    if (t.city === e.city)
      return e.stage === ON
        ? `<p>Cambiá en el mercado de la ciudad: hoy dan ${percent()} por cada 100.</p>`
        : "";
    const { amount, give, take } = bartering(),
      stop = unsold(e),
      seconds = on.travel([0], ...spot(e.city));
    return `<form data-form="feriar" class="army"><h3>Mandar carretas desde ${safe(t.name)}</h3>
      <div class="swap"><input name="amount" type="number" min="1" value="${amount}" aria-label="Cantidad"><select name="give" aria-label="Das">${pick(on.wares, give, { hint: "Das…" })}</select>
      <span>por <output data-rate="${on.rule(167)}">${fmt(amount * on.rule(167))}</output></span><select name="take" aria-label="Recibís">${pick(on.wares, take, { hint: "Recibís…", except: give })}</select></div>
      ${on.cross?.escort(t, "feriar") ?? ""}${on.passage(true)}<p class="why" data-check="feriar">${stop}</p>
      <button class="go" ${stop ? "disabled" : ""}><span data-words="feriar">${deal()}</span> <small>${span(seconds)} de ida</small></button>
      <p class="why">Las carretas cambian allá y vuelven con lo que elegiste.</p></form>`;
  }
  const percent = () => Math.round(on.rule(167) * 100);

  // What is read ----------------------------------------------------------------

  const clock = (e) =>
    e.stage === TOLD
      ? `<div class="step"><span>Empieza en</span><b>${clockTag(e.since)}</b></div><div class="step"><span>Dura</span><b>${span((e.until - e.since) / 1000)}</b></div>`
      : `<div class="step"><span>Termina en</span><b>${clockTag(e.until)}</b></div>`;
  const progress = (e) => {
    const { what } = TROUBLES[e.kind];
    return `<div class="fund" role="img" aria-label="Juntaron ${fmt(e.got)} de ${fmt(e.need)}"><i style="width:${Math.min(100, (e.got / e.need) * 100)}%"></i></div>
      <p>Juntaron ${fmt(e.got)} de ${fmt(e.need)} ${what}${e.mine ? `, ${fmt(e.mine)} tuyos` : ""}. Cuando lleguen a eso, termina antes.</p>`;
  };
  const defence = (e) =>
    drop(e.kind)
      ? `<div class="step"><span>Defensa</span><b>${drop(e.kind)} % menos</b></div>
        <p>${TROUBLES[e.kind].away} No se pierde a nadie: cuando termina, vuelven a su puesto.</p>`
      : `<div class="step"><span>Precio</span><b>${percent()} por cada 100</b></div>`;

  /** For the page of a city. */
  function card(city, mine) {
    const e = of(city);
    if (!e) return "";
    const it = TROUBLES[e.kind],
      past = HISTORY[e.kind][city];
    return `<section class="turmoil" style="--tinte:${TINTS[e.kind]}"><h3>${icon(ICONS[e.kind], 18)}${e.stage === TOLD ? `Se anuncia: ${it.name.toLowerCase()}` : it.name}</h3>
      <p>${it.text}</p>${clock(e)}${defence(e)}
      ${mine ? `<p>${it.ruler(effect(e.kind, HARVEST), effect(e.kind, WORKS))}</p>` : ""}
      ${past ? `<p class="epoca">${past}</p>` : ""}
      ${on.town() ? (e.kind === FAIR ? stall(e) : progress(e) + help(e)) : ""}</section>`;
  }
  /** For whoever rules it, among what needs attention. */
  function alarm(t) {
    const e = of(t.city);
    if (!e) return "";
    const it = TROUBLES[e.kind],
      name = safe(t.name),
      soon = e.stage === TOLD;
    const left = soon
      ? `Empieza en ${clockTag(e.since)}`
      : `Termina en ${clockTag(e.until)}`;
    return `<section class="alarm event">${icon(ICONS[e.kind], 18)}<div><h3>${soon ? it.soon(name) : it.now(name)}</h3>
      <small>${drop(e.kind) ? `La ciudad se defiende con un ${drop(e.kind)} % menos de tropa. ` : ""}${left}</small>
      <button class="go" data-post="${spot(t.city).join()}">${e.kind === FAIR || !missing(e) ? "Ver la ciudad" : "Ver cómo ayudar"}</button></div></section>`;
  }

  // Reports ---------------------------------------------------------------------

  const place = (r) => safe(r.place ?? "");
  function headline(r) {
    if (r.kind !== "ciudad") return;
    const it = TROUBLES[r.what];
    return {
      anuncio: () => it.soon(place(r)),
      empieza: () => it.now(place(r)),
      termina: () => it.over(place(r)),
      gracias: () => `${place(r)} te agradece la ayuda`,
      tarde: () => `Las carretas a ${place(r)} llegaron tarde`,
      cambio: () => `Cambiaste en la feria de ${place(r)}`,
    }[r.stage]?.();
  }
  function detail(r) {
    if (r.kind === "batalla") {
      const away = heads(r.apart ?? []);
      if (!r.crisis) return "";
      return `<p>La ciudad estaba en crisis: ${TROUBLES[r.crisis].name.toLowerCase()}.${away ? ` ${fmt(away)} de los tuyos no estaban en su puesto y no pelearon. ${r.conquered ? "Van camino a otro pueblo tuyo." : "Siguen en la ciudad."}` : " Se defendió con menos tropa."}</p>`;
    }
    if (r.kind !== "ciudad") return "";
    const it = TROUBLES[r.what];
    const see = r.city
      ? `<button class="quiet" data-post="${spot(r.city).join()}">Ver en el mapa</button>`
      : "";
    if (r.stage === "gracias")
      return `<p>Llegó y ya la están repartiendo.${r.rest ? ` Sobraron ${fmt(r.rest)}: vuelven en las carretas.` : ""}</p>${on.loot(r.loot)}`;
    if (r.stage === "tarde")
      return `<p>Ya no hacía falta. La carga vuelve entera.</p>${r.loot ? on.loot(r.loot) : ""}`;
    if (r.stage === "cambio")
      return `<p>Dejaron:</p>${on.loot(r.gave)}<p>Y vuelven con:</p>${on.loot(r.loot)}`;
    if (r.stage === "termina")
      return `<p>${
        r.what === FAIR
          ? "Los arrieros levantaron los puestos."
          : `${r.cut ? "Terminó antes, gracias a la ayuda que llegó. " : ""}La guarnición volvió a su puesto.`
      }</p>${r.role === "ayudo" ? "<p>Vos ayudaste, y en la ciudad se acuerdan.</p>" : ""}`;
    const less = drop(r.what);
    return `<p>${it.text}${less ? ` ${r.stage === "anuncio" ? "Mientras dure, se va a defender" : "Se defiende"} con un ${less} % menos de tropa.` : ""}</p>${see}`;
  }

  // Orders ----------------------------------------------------------------------

  /** What the form of a city asks for, and what to say once it is done. */
  function order(form, city) {
    const e = of(city),
      t = on.town(),
      { pass } = on.draft;
    if (!e) return;
    const base = { event: e.id, op: form, paso: pass, town: t.id };
    if (form === "feriar")
      return [{ ...base, ...bartering() }, "Salieron las carretas a la feria."];
    const { amount, own } = helping(e);
    return [
      { ...base, amount },
      own
        ? "Lo repartieron. En la ciudad te lo agradecen."
        : `Salió la ayuda para ${on.name(city)}.`,
    ];
  }
  /** What stops that form, or nothing. */
  function check(form, city) {
    const e = of(city);
    if (!e) return "Eso ya terminó.";
    return form === "feriar" ? unsold(e) : unhelpful(e);
  }
  /** What a cart with something for a city is doing. */
  const load = (m) => {
    const { aid, fair } = m.para ?? {};
    return fair
      ? `Carretas a la feria de ${m.name}`
      : aid
        ? `Ayuda para ${m.name}`
        : "";
  };

  return {
    alarm,
    card,
    check,
    deal,
    dates,
    detail,
    headline,
    load,
    marks,
    order,
    rate,
    shut,
    steady,
    works,
  };
}
