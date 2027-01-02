// The wares of each region on screen: what there is of them in a town, what its
// people ask for, the craft of the land and what arms cost there. What each one
// is called is in reglas/generos.js and the reasons are in docs/generos.md.
import {
  AT_EASE,
  CRAFT_PLACE,
  craftOf,
  FIRST_WARE,
  JERKY,
  knownFor,
  noWares,
  outfitting,
  saltingAt,
  VICES,
  WARES,
  wareIn,
  waresSlots,
} from "../../reglas/generos.js";
import { giftAt } from "../../reglas/mayores.js";
import { cheaperWith, helpWith } from "../../reglas/metropolis.js";
import { ask, points } from "./ayuda.js";

export { CRAFT_PLACE, FIRST_WARE, wareIn };
export const isWare = (kind) => wareIn(kind) >= 0;
const capital = (text) => text[0].toUpperCase() + text.slice(1);
/** What each one looks like, in the order of the rules. */
export const WARE_FACES = WARES.map(({ name }) => name);
export const WARE_NAMES = WARES.map(({ name }) => capital(name));
/** How a deal calls all of them. */
export const WARE_KINDS = WARES.map((_, n) => FIRST_WARE + n);
/** Numbers of the rules about what one thing takes. */
const [CLOTH_LASTS, DRIED, FILLING] = [1, 3, 4];
/** Different vices that count, at most. */
const ENOUGH = 3;
const GOLD = 2,
  HOUR = 3.6e6;
/** Where `live` is told what the craft makes in an hour, among its slots. */
const MADE = 7;
const sum = (list) => list.reduce((a, b) => a + b, 0);
const AGES = 1e9;
const NONE = { stock: noWares() };
export const depotOf = (t) => t.wares ?? NONE;

/** How much a great city close by helps a town with one thing. */
export const helped = (rule, t, perk) => helpWith(rule, t.region?.help, perk);
/** How much cheaper it makes one kind of troop. Units count as their arm too. */
export const lessFor = (rule, t, kind) =>
  Math.max(
    0,
    ...cheaperWith(rule, kind, rule(670, kind)).map((perk) =>
      helped(rule, t, perk),
    ),
  );
/** Of one of them, as it is now. A full store keeps what it has. */
export function wareNow(t, which, { cap, now, pace }) {
  const had = depotOf(t).stock[which] ?? 0,
    flow = t.region?.flow[which] ?? 0,
    v = had + (flow * pace * (now - t.at)) / HOUR;
  return Math.max(0, Math.min(v, Math.max(cap, had)));
}
/** What a town pays for doing without them. Nothing in the first days. */
export const armouryOf = ({ region }, now) =>
  region && region.free <= now
    ? { far: region.far, shame: region.shame }
    : AT_EASE;
/** What some soldiers or an improvement take, as the server works it out: the
 * goods, with the gold for whatever is missing, and the wares. */
export function kit(
  rule,
  t,
  price,
  { cloth = 0, imports = 0, count = 1, less = 0, rifles = 0 },
  { now, stock },
) {
  const own = Math.min(count, rifles),
    cost = (v, n) => Math.ceil(v * n * (1 - less) - 1e-6),
    goods = price.map((v) => cost(v, count)),
    { arms, bare, gold, wares } = outfitting(
      rule,
      { stock },
      {
        cloth: cloth * count,
        imports: imports * count,
        owned: imports * own,
        price: sum(goods),
      },
      armouryOf(t, now),
    );
  goods[GOLD] = cost(price[GOLD], count - own);
  goods[GOLD] += gold;
  return { arms, bare, gold, price: goods, wares };
}
/** What `live` has to know of a town: see reglas/generos.blood. */
export function slotsOf(rule, t) {
  const slots = waresSlots(rule, {
    clad: t.clad ?? 0,
    land: landOf(rule, t),
    level: t.levels[CRAFT_PLACE] ?? 0,
    // Before they begin nobody is asked for cloth.
    spare: t.region?.spare ?? AGES,
    wares: depotOf(t),
  });
  slots[MADE] *= 1 + giftAt(rule, t, CRAFT_PLACE);
  return slots;
}

const landOf = (rule, { x, y }) => rule(13, x, y, 0, 0, 0) % 32;
/** What works the land where a town is, or nothing. */
export const craftIn = (rule, t) =>
  WARES[knownFor(rule, landOf(rule, t))]?.craft;
/** What comes out of it, in the middle of a sentence, or nothing. */
export const knownIn = (rule, t) =>
  WARES[knownFor(rule, landOf(rule, t))]?.name;
/** Whether the Saladero has a place of its own there and is not a shop. */
export const saltsApart = (rule, t) =>
  !!t.region && knownFor(rule, landOf(rule, t)) === JERKY;
/** What `street` has to know of it. */
export const saltingOf = (rule, t) => ({
  level: saltingAt(rule, {
    land: landOf(rule, t),
    level: t.levels[CRAFT_PLACE] ?? 0,
    wares: t.wares,
  }),
  more: giftAt((op, a, b, c) => rule(op, a, b, c, 0, 0), t, CRAFT_PLACE),
});

/** The panels. `on` gives what the rest of the board already knows how to do. */
export function regional(on) {
  const { clockTag, fmt, plural, span, tile } = on;
  const has = (t, which) => on.has(t, FIRST_WARE + which);
  const land = (t) => landOf(on.rule, t);
  const stock = (t) => WARES.map((_, n) => has(t, n));
  const percent = (part) => `${fmt(Math.round(part * 100))} %`;
  const hourly = (n) => {
    const all = Math.abs(n * on.pace());
    return all >= 10
      ? fmt(Math.round(all))
      : String(Math.round(all * 10) / 10).replace(".", ",");
  };
  const told = (n) => on.rule(639, n);

  /** What an order takes, for so many of something. */
  const pay = (t, price, needs) =>
    kit(on.rule, t, price, needs, { now: on.now(), stock: stock(t) });
  /** The most that can be paid for, up to some. */
  function most(t, price, needs, limit) {
    let n = Math.max(0, limit);
    while (
      n &&
      pay(t, price, { ...needs, count: n }).price.some(
        (v, r) => v > on.has(t, r),
      )
    )
      n--;
    return n;
  }
  /** In words, what an order takes besides its price: the wares of the store, or
   * the gold for doing without them, each part with its reason and then all. */
  function terms(t, price, needs) {
    if (!t.region) return "";
    const { arms, bare, gold, price: whole, wares } = pay(t, price, needs),
      spent = wares.flatMap((n, k) =>
        n ? [`${fmt(n)} de ${WARES[k].name}`] : [],
      );
    const why = [
      bare && `${fmt(bare)} porque faltan tejidos`,
      arms &&
        `${fmt(arms)} porque las armas vienen de ${on.city(t.region.port)}`,
    ].filter(Boolean);
    return [
      spent.length ? `Salen del galpón ${spent.join(" y ")}.` : "",
      gold
        ? `Se suman al oro ${why.join(" y ")}. En total son ${fmt(whole[GOLD])} de oro.`
        : "",
    ]
      .filter(Boolean)
      .join(" ");
  }

  // The craft of the land ---------------------------------------------------------

  const ware = (t) => knownFor(on.rule, land(t));
  /** Whether it is the Saladero of the plains, which works the meat that is left
   * of the harvest instead of the ground. */
  const cured = (t) => ware(t) === JERKY;
  /** What the craft of a town is called. */
  const craft = (t) => craftIn(on.rule, t) ?? "Oficio de la tierra";
  const gives = (t, level) =>
    cured(t)
      ? on.salted(
          { ...t, wares: { ...depotOf(t), shut: undefined } },
          CRAFT_PLACE,
          level,
        )
      : `${hourly(on.rule(631, level, ware(t)) * (level === t.levels[CRAFT_PLACE] ? 1 + giftAt(on.rule, t, CRAFT_PLACE) : 1))} de ${WARES[ware(t)].name} por hora`;
  const about = (t) =>
    ware(t) < 0
      ? "En esta tierra no hay uno."
      : cured(t)
        ? "Sala la carne: compra el alimento que te sobra cada hora. Acá no ocupa un lugar de negocio."
        : `Da ${WARES[ware(t)].name}, lo que se sabe hacer en esta tierra.`;
  /** What a place of the map is known for, before settling there and after. */
  function native(spot) {
    const made = knownIn(on.rule, spot);
    return `<div class="step"><span>Género de la tierra<small>${
      made
        ? `${made === WARES[JERKY].name ? "Lo hace el saladero, con la carne que sobra" : `Lo da el ${craftIn(on.rule, spot).toLowerCase()}`}. Los demás se compran o se cambian.`
        : "Acá no hay ninguno propio. Se compran o se cambian."
    }</small></span><b>${made ? capital(made) : "Ninguno"}</b></div>`;
  }
  /** What is told of it in its own panel, between its name and the next level. */
  function works(t) {
    const which = ware(t),
      level = t.levels[CRAFT_PLACE] ?? 0;
    if (which < 0) return "";
    const shut = depotOf(t).shut;
    const today = level
      ? cured(t)
        ? `<div class="step"><span>Hoy<small>${shut ? "Está cerrado: no ocupa gente ni deja nada." : `${gives(t, level)}. Lo atienden ${plural(level * on.rule(307), "vecino", "vecinos")}.`}</small></span></div>
        <div class="keep"><button class="quiet" data-ware="${shut ? "abrir" : "cerrar"}">${shut ? "Volver a abrir" : "Cerrar por un tiempo"}</button></div>${salting(t)}`
        : `<div class="step"><span>Hoy${shut ? "<small>Está cerrado: no ocupa gente ni da nada.</small>" : `<small>Lo atienden ${plural(level * on.rule(307), "vecino", "vecinos")}.</small>`}</span><b>${shut ? "–" : gives(t, level)}</b></div>
        <div class="step"><span>En el galpón</span><b>${fmt(has(t, which))} de ${WARES[which].name}</b></div>
        <div class="keep"><button class="quiet" data-ware="${shut ? "abrir" : "cerrar"}">${shut ? "Volver a abrir" : "Cerrar por un tiempo"}</button></div>`
      : "";
    if (cured(t))
      return `${today}${level || has(t, JERKY) ? `<p>El tasajo se vende en las metrópolis o a otros caudillos.</p>${on.buyers(t, JERKY)}` : ""}`;
    return `${today}<p>${USES[which]} Lo que sobra se vende en las metrópolis o a otros caudillos. Cuanto más lejos de donde se hace, mejor lo pagan.</p>
      ${level || has(t, which) ? on.buyers(t, which) : ""}`;
  }
  /** What the Saladero does with the meat, where they know how to dry it. */
  function salting(t) {
    if (!saltsApart(on.rule, t)) return "";
    const dry = !!depotOf(t).dry,
      choice = (que, label, on) =>
        `<button data-ware="${que}" aria-pressed="${on}">${label}</button>`;
    return `<section class="counter"><h3>Qué hace con la carne</h3><div role="group" aria-label="Qué hace el saladero con la carne">${choice("vender", "La vende", !dry)}${choice("tasajo", "Hace tasajo", dry)}</div>
      <p>${
        dry
          ? `Cada ${fmt(told(DRIED))} de alimento dan 1 de tasajo, que alimenta como ${fmt(told(FILLING))}. Para una marcha pide la tercera parte de las mulas, y en las metrópolis lo cambian por efectos. Tenés ${fmt(has(t, JERKY))}.`
          : "Te deja oro todas las horas, como siempre. Si hace tasajo no te deja oro, pero lo guardás para viajar o para vender lejos."
      }</p></section>`;
  }

  // The store ---------------------------------------------------------------------

  /** One of them: how much there is, and whether it grows. */
  function row(t, which) {
    const n = has(t, which),
      flow = t.region?.flow[which] ?? 0,
      rate = flow * on.pace();
    const goes =
      Math.abs(rate) < 0.05
        ? ""
        : rate > 0
          ? `+${hourly(flow)} por hora`
          : `−${hourly(flow)} por hora${n > 0 ? `, alcanza para ${span((n / -rate) * 3600)}` : ""}`;
    return `<div class="line">${tile(WARE_FACES[which])}<span>${WARE_NAMES[which]}<small>${goes || USES[which]}</small></span><b>${fmt(n)}</b></div>`;
  }
  /** Where its arms come from, and what they cost there. */
  function supply(t) {
    const { blocked, cells, far, free, port } = t.region;
    const week =
      free > on.now()
        ? `<p>Por ${clockTag(free)} nadie te pide ropa ni efectos: podés jugar como siempre.</p>`
        : "";
    return `<div class="step"><span>Puerto más a mano<small>${blocked ? "El tuyo está bloqueado: este queda más lejos." : "Por ahí llegan los efectos de ultramar."}</small></span><b>${on.city(port)}, a ${fmt(Math.round(cells))} leguas de camino</b></div>
      <div class="step"><span>Armas sin efectos<small>La tropa con fusil, los cañones y las mejoras de la herrería. La milicia no paga.</small></span><b>${far >= 0.005 ? `${percent(far)} más caras` : "Al precio de siempre"}</b></div>${week}`;
  }
  /** What the army asks for because it has nothing to wear. */
  const bare = (t) =>
    t.region?.naked > 0.01
      ? `<p class="why">${t.region.naked > 0.99 ? "Tu tropa no tiene" : "Parte de tu tropa no tiene"} ropa y cobra ${hourly(t.region.disgrace)} de oro más por hora. Con tejidos en el galpón se arregla: cada soldado gasta uno cada ${fmt(told(CLOTH_LASTS) / 24)} días.</p>`
      : "";
  /** In the Galpón. */
  function depot(t) {
    if (!t.region) return "";
    const some = WARES.flatMap((_, n) =>
      has(t, n) >= 1 || Math.abs(t.region.flow[n]) > 1e-3 ? [n] : [],
    );
    return `<section class="wares"><h3>Géneros</h3>
      ${some.length ? some.map((n) => row(t, n)).join("") : "<p>Todavía no tenés ninguno. Son lo que se hace en cada región: tabaco, aguardiente, yerba, coca, tejidos, tasajo y los efectos que llegan por mar.</p>"}
      <div class="step"><span>Vicios que no faltan<small>Con tabaco, aguardiente, yerba o coca la gente está más contenta. Cuentan hasta ${ENOUGH}.</small></span><b>${t.region.vices} de ${ENOUGH}</b></div>
      ${bare(t)}${supply(t)}${ask(
        "¿Cómo consigo los que no se hacen acá?",
        points([
          [
            "Con otros caudillos",
            "En el mercado, en Tratos. Los géneros viajan en las carretas.",
          ],
          [
            "En las metrópolis",
            "Tocá una en el mapa: dice qué vende y qué compra en estos años.",
          ],
          [
            "Peleando",
            "El que gana una batalla se queda con parte de las armas del vencido, y un saqueo también se lleva géneros.",
          ],
          [
            "Con la herrería",
            "Recompone algunas de las armas de tus caídos. No hace armas nuevas.",
          ],
        ]),
        { draft: on.draft, key: "generos", page: "generos" },
      )}</section>`;
  }
  /** And on the board of the town, in a line. */
  function brief(t) {
    if (!t.region) return "";
    const some = WARES.flatMap((_, n) => (has(t, n) >= 1 ? [n] : []));
    const { naked } = t.region;
    if (!some.length && !(naked > 0.01)) return "";
    return `<section><h3>Géneros en ${on.safe(t.name)}</h3>${some.length ? `<button class="summed recursos" data-site="5" aria-label="Ver los géneros del galpón">${some.map((n) => `<span title="${WARE_NAMES[n]}">${tile(WARE_FACES[n])}<b>${fmt(has(t, n))}</b></span>`).join("")}</button>` : ""}${bare(t)}</section>`;
  }

  // Reports -----------------------------------------------------------------------

  /** What became of the arms of those who fell, and of what was in the store. */
  function detail({ arms, generos, side }) {
    const all = [0, 0, 0, 0, 0, 0, 0, ...(generos ?? [])];
    return [
      generos
        ? `<p>${side ? "También se llevaron" : "También te llevaste"}:</p>${on.loot(all)}`
        : "",
      arms?.mended
        ? `<p>Tu herrería recompuso armas de los caídos: ${fmt(arms.mended)} de efectos de ultramar.</p>`
        : "",
      arms?.seized
        ? `<p>Con las armas del vencido sumaste ${fmt(arms.seized)} de efectos de ultramar.</p>`
        : "",
    ].join("");
  }

  const ORDERS = {
    abrir: "Volvieron al trabajo.",
    cerrar: "Cerrado. Los vecinos vuelven al campo.",
    tasajo: "El saladero empieza a guardar tasajo.",
    vender: "El saladero vuelve a vender la carne.",
  };
  const order = (t, que) => [{ op: "oficio", que, town: t.id }, ORDERS[que]];

  return {
    about,
    brief,
    craft,
    cured,
    depot,
    detail,
    gives,
    most,
    native,
    order,
    pay,
    salting,
    terms,
    works,
  };
}
/** What each of them is good for, in a few words. */
export const USES = [
  "Es un vicio: lo que la gente fuma.",
  "Es un vicio: lo que la gente toma.",
  "Es un vicio: la del mate.",
  "Es un vicio en el Alto Perú.",
  "Visten a la tropa y a los reclutas.",
  "Comida que no se pudre, para viajar o para vender lejos.",
  "Armas y herramientas que llegan por mar.",
];
/** The first ones of the list are those that people ask for. */
export const isVice = (which) => which < VICES;
