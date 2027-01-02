// Founding another settlement: what an expedition takes, what it leaves behind
// and what the new place will need, all told before it leaves. And afterwards,
// how it is taking root. The numbers are those of reglas/raices.blood.
const FOOD = 0,
  GOLD = 2,
  STORE = 5,
  CART = 5,
  HOME = 0,
  GROUPS = 10,
  YOUNG = 4,
  MEN = 7;
const DAY = 24;
const sum = (list) => list.reduce((a, b) => a + b, 0);
const groups = (of) => Array.from({ length: GROUPS }, (_, g) => of(g));

/** Everything about an expedition for whoever already has so many towns, in
 * hours of the rules. */
export function expedition(rule, rank) {
  const folk = groups((g) => rule(127, g) * rule(281, rank)),
    people = sum(folk),
    hours = rule(282, rank) * rule(283),
    // The youngest eat less.
    bread = (people - sum(folk.slice(0, YOUNG)) * (1 - rule(131))) * rule(88),
    eats = rule(284, rank) + bread,
    load = [0, 1, 2, 3, 4].map((r) => rule(280, rank, r));
  return {
    barred: rule(286, rank),
    eats,
    folk,
    hours,
    lasts: load[FOOD] / eats,
    load,
    more: Math.max(0, eats * hours - load[FOOD]),
    people,
    share: rule(285, rank, rule(282, rank)),
  };
}
/** What is missing in a town to send it: the first thing, or nothing. */
export function lacking(rule, t, reach) {
  if (t.levels[HOME] < rule(10, CART)) return "home";
  if (reach.planned >= reach.limit) return "reach";
  const { folk, load } = expedition(rule, reach.planned);
  if (folk.some((n, g) => t.folk[g] < n)) return "folk";
  return load.some((v) => v > rule(4, t.levels[STORE])) ? "store" : "";
}
/** The same town without them. */
export const without = (t, folk) => ({
  ...t,
  folk: t.folk.map((n, g) => n - (folk[g] ?? 0)),
});

/** The panels. They know the board through what they are given. */
export function founding({
  another,
  fmt,
  has,
  icon,
  now,
  pace,
  plural,
  priceTag,
  rule,
  safe,
  short,
  span,
  state,
  sums,
  wares,
}) {
  const row = (name, value, note = "") =>
    `<div class="step"><span>${name}${note ? `<small>${note}</small>` : ""}</span><b>${value}</b></div>`;
  const days = (hours) => {
    const n = hours / pace() / DAY;
    return n < 1.5 ? span(n * 86_400) : plural(Math.round(n), "día", "días");
  };
  const daily = (n) => fmt(Math.round((n * DAY * pace()) / 10) * 10);
  const percent = (n) => `${Math.round(n * 100)} %`;
  const why = {
    folk: (t, e) =>
      `En ${safe(t.name)} no alcanza la gente: hacen falta ${fmt(e.folk[MEN])} hombres y ${fmt(e.folk[MEN - 1])} mujeres de 18 a 49 años, con sus familias.`,
    home: (t) =>
      `Se puede con la comandancia de ${safe(t.name)} en nivel ${rule()(10, CART)}.`,
    reach: () =>
      "Ya fundaste todo lo que podés. Llevá una comandancia al próximo nivel 5 o 10.",
    store: (t, e) =>
      `En el galpón de ${safe(t.name)} no entra todo lo que se llevan: hace falta que guarde ${fmt(Math.max(...e.load))}.`,
  };
  /** Why they cannot leave yet, right where the order is given. */
  function held(t, e, not) {
    const poor = short(t, e.load);
    if (!not && !poor) return "";
    const lack = e.load
      .map((v, r) => [v - Math.floor(has(t, r)), r])
      .filter(([v]) => v > 0)
      .map(([v, r]) => `${fmt(v)} de ${wares[r].toLowerCase()}`);
    const last = lack.pop();
    return `<section class="verdict short"><h3>Todavía no podés fundar</h3><p>${
      not
        ? why[not](t, e)
        : `En ${safe(t.name)} te falta juntar ${lack.length ? `${lack.join(", ")} y ` : ""}${last}. ${poor}`
    }</p></section>`;
  }
  /** What the town they leave stops having. */
  function loss(t, e) {
    const before = sums()(t),
      after = sums()(without(t, e.folk)),
      worse = Math.round((1 - after.share / before.share) * 100),
      gold = Math.round((before.net[GOLD] - after.net[GOLD]) * pace()),
      hired = Math.round(sum(before.hands) - sum(after.hands));
    return [
      worse > 0
        ? `Van a faltar peones y todas sus obras van a rendir un ${worse} % menos.`
        : "Quedan peones para todas sus obras.",
      hired > 0 &&
        `${hired === 1 ? "Un conchabado deja" : `${fmt(hired)} conchabados dejan`} su trabajo.`,
      gold > 0 && `Entran ${fmt(gold)} de oro menos por hora.`,
      `Quedan ${plural(t.folk[MEN] - e.folk[MEN], "hombre", "hombres")} para la tropa.`,
      `Por ${days(e.barred)} no llega gente nueva.`,
    ]
      .filter(Boolean)
      .join(" ");
  }
  /** Everything there is to know before sending them, and the order itself. */
  function plan(t, { name, seconds, unseen }) {
    const rank = state().reach.planned,
      e = expedition(rule(), rank),
      not = lacking(rule(), t, state().reach);
    const reason = held(t, e, not);
    if (not === "home" || not === "reach")
      return `<p>${why[not](t, e)}</p><p>Fundar otro pueblo es una decisión grande. Se van familias enteras y hay que mantenerlo hasta que se sostenga solo.</p>`;
    return `<div class="expedition"><p>Se van familias enteras de ${safe(t.name)}, y el pueblo nuevo arranca solo con lo que lleven.</p>
      ${row("Se van", plural(e.people, "persona", "personas"), `De ${fmt(t.people)} que viven en ${safe(t.name)}`)}
      <h3>Se llevan</h3>${priceTag(t, e.load)}
      <h3>En ${safe(t.name)}</h3><p>${loss(t, e)}</p>
      <h3>El pueblo nuevo</h3>
      ${row("Echa raíces en", days(e.hours), "Hasta entonces rinde muy poco")}
      ${row("Come por día", `${daily(e.eats)} de alimento`, `Lo que llevan alcanza para ${days(e.lasts)}`)}
      ${row("Vas a tener que mandarle", `unos ${fmt(Math.round(e.more / 100) * 100)}`, "De alimento en total. Menos si levanta chacras")}
      ${row("Después rinde", percent(e.share), "De lo que rinden las mismas obras en tu primer pueblo. Es para siempre")}
      ${state().revision ? "<p>Como no va a ser tu capital, rinde según su lealtad, salvo el alimento y los negocios. Con poca lealtad y sin guarnición, se subleva y lo perdés.</p>" : ""}
      ${another?.(rank) ?? ""}
      <p>Si le falta el alimento, la gente se vuelve de a poco a ${safe(t.name)}. Nadie muere, y sigue cuando vuelva a llegar.</p>
      ${reason}
      <form data-form="fundar" class="inline"><input name="name" minlength="2" maxlength="24" required placeholder="Nombre del pueblo" value="${safe(name ?? "")}"><button class="go" ${reason ? "disabled" : ""}>Fundar</button></form>
      <p>Llegan en ${span(seconds)}. En el camino los podés hacer volver. ${unseen ? "No ves si ya vive alguien: si está ocupado, vuelven con todo." : ""}</p></div>`;
  }
  /** In the comandancia: that it can be done, and what it is. */
  function brief(t) {
    const { planned } = state().reach,
      e = expedition(rule(), planned),
      not = lacking(rule(), t, state().reach);
    return `<section class="recruit ${not === "home" || not === "reach" ? "off" : ""}"><div><h3>Fundar otro pueblo</h3><small>${
      not === "home" || not === "reach"
        ? why[not](t, e)
        : `Se van ${fmt(e.people)} personas con ${fmt(sum(e.load))} en recursos, y hay que alimentarlos ${days(e.hours)}. Con un solo pueblo bien cuidado también se juega.`
    }</small></div>${not === "home" || not === "reach" ? "" : '<button class="quiet" data-tab="mapa">Elegir un lugar en el mapa</button>'}</section>`;
  }
  /** Hours that the food of a place lasts, or nothing if it is enough. */
  const pantry = (t) => {
    const net = sums()(t).net[FOOD];
    return net < -0.01 ? has(t, FOOD) / -net : Infinity;
  };
  /** How a place without roots is doing, and what it needs. */
  function progress(t, helper) {
    const { raiz } = t;
    if (!raiz?.at) return "";
    const left = raiz.steps - raiz.step,
      hours = pantry(t),
      empty = has(t, FOOD) < 1 && hours < Infinity,
      need = Math.max(0, -sums()(t).net[FOOD]),
      room = rule()(4, t.levels[STORE]),
      from = state().towns.find((o) => o.id === raiz.origin)?.name;
    const time =
      (raiz.at - now()) / 3.6e6 + ((left - 1) * rule()(283)) / pace();
    const food = empty
      ? `No queda alimento: no avanza, y la gente se está volviendo${from ? ` a ${safe(from)}` : ""}.`
      : hours === Infinity
        ? "Ya produce lo que come."
        : `Tiene alimento para ${span((hours / pace()) * 3600)}. Necesita ${daily(need)} por día${need * DAY * pace() > room ? `, y en su galpón entran ${fmt(room)}. Conviene ampliarlo` : ""}.`;
    return `<section class="alarm event roots ${empty ? "empty" : ""}">${icon}<div><h3>${safe(t.name)} está echando raíces</h3>
      <i class="growth" role="progressbar" aria-label="Raíces" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round((raiz.step / raiz.steps) * 100)}"><i style="width:${(raiz.step / raiz.steps) * 100}%"></i></i>
      <small>${empty ? "" : `Le ${Math.round(time / DAY) === 1 ? "falta" : "faltan"} ${days(time * pace())} si no le falta alimento. Hoy rinde el ${percent(raiz.share)}. `}${food}</small>
      ${helper && hours < Infinity ? `<button class="go" data-feed="${t.id}" data-from="${helper.id}">Mandarle ${wares[FOOD].toLowerCase()} desde ${safe(helper.name)}</button>` : ""}</div></section>`;
  }
  /** Why the works of a place give less than those of the first one. */
  const reason = (t) =>
    t.raiz
      ? `<p>${t.raiz.at ? "Todavía está echando raíces: sus obras rinden" : "Es un pueblo lejos de tu caudillo: sus obras rinden"} el ${percent(t.raiz.share)}.</p>`
      : "";
  function headline(r) {
    const place = safe(r.place ?? "");
    return {
      arraigo: `${place} echó raíces`,
      sinpan: `En ${place} no hay qué comer`,
    }[r.kind];
  }
  function detail(r) {
    return {
      arraigo: "<p>Ya se sostiene con lo suyo, si su gente tiene chacras.</p>",
      sinpan: `<p>Dejó de echar raíces y las familias empiezan a volverse${r.home ? ` a ${safe(r.home)}` : ""}. Si les mandás alimento, se quedan.</p>`,
    }[r.kind];
  }
  return { brief, detail, headline, plan, progress, reason };
}
