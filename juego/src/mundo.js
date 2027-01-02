// The persistent world on screen: your settlements, the map of the viceroyalty
// and the news. The server keeps the truth and Blood sets every price. Nothing
// here has to stay open for the world to go on.
import { byHour, less, more } from "./cuenta.js";
import {
  Bell,
  Castle,
  ChevronDown,
  ChevronRight,
  Church,
  Eye,
  Flag,
  Hammer,
  Hourglass,
  Handshake,
  Landmark,
  Lock,
  Map as MapIcon,
  ListOrdered,
  Menu,
  MessageSquare,
  ScrollText,
  Search,
  Shield,
  Sun,
  CloudRain,
  MapPin,
  Swords,
  Trees,
  Users,
  WifiOff,
  X,
} from "lucide";
import { dangers, inflow, SHOUTS, sidebar, signal } from "./barra.js";
import { matches, seek, spell } from "./buscador.js";
import { shelter } from "./amparo.js";
import { bookLink, PAGE_OF } from "./ayuda.js";
import { goods, most, swap } from "./cambio.js";
import { boxes, listing } from "./casillas.js";
import { banner, shield } from "./caudillo.js";
import { ANYWHERE, FEET, pathfinder, stopAt, WHEELS } from "./caminos.js";
import { Talk } from "./charla.js";
import { civs, clamp, Game, safe, skills, unitName, wares } from "./game.js";
import { dateOf, dayOf } from "./cronica.js";
import {
  because,
  customs,
  effect,
  MAIL,
  MARCHES,
  OVER,
  PLUNDER,
  SHOP as SHOPPING,
  THEM,
  TRAINING,
  VOLUNTEERS,
  WORKS as BUILDING,
} from "./epoca.js";
import { LOTS } from "../../reglas/lugares.js";
import { HOMELANDS, joins } from "../../reglas/tierras.js";
import { decorated, merit } from "./insignia.js";
import { isBarred, landmarks, notThere } from "./lugares.js";
import { honour } from "./invitaciones.js";
import {
  elective,
  factionSize,
  gathers,
  MAIN,
  nextSeason,
  shelf,
} from "./mundos.js";
import { around, risen, later, news as unlike } from "./vista.js";
import { Chart, eitherOf, provinces, terrains } from "./mapa.js";
import { isRaid } from "./naciones.js";
import { clear } from "./niebla.js";
import { census } from "./barrio.js";
import {
  CHURCH,
  COUNTRY,
  EAST,
  FIELDS,
  moved,
  PLACED,
  FORGE,
  HOSPITAL,
  MOAT,
  PARK,
  SITES,
  stage as growth,
  stages,
  workOf,
} from "./plano.js";
import { attempt, meter } from "./medidor.js";
import {
  amountOf,
  arranging,
  circles,
  clockOf,
  DAILY,
  distance,
  EVERY,
  fleetOf,
  haggling,
  KIN,
  loading,
  nextTime,
  OPENS,
  partners,
  proposals,
  reach,
  rhythm,
  room,
  shortfall,
  taking,
  within,
} from "./mercado.js";
import { openings } from "./comandancia.js";
import { founding } from "./fundar.js";
import {
  callable,
  callUp,
  household,
  jobsFor,
  ledger,
  reaped,
  recruitable,
  roomAt,
} from "./poblacion.js";
import {
  BEASTS,
  favour,
  spareFrom,
  herdOf,
  HORSE,
  isBeast,
  lostAnimals,
  MULE,
  renown,
  STABLE,
  stable,
} from "./establo.js";
import { reports } from "./partes.js";
import {
  GUARDIA,
  MANGRULLO,
  outposts,
  POSTA,
  PUESTO,
  toll as fee,
} from "./puestos.js";
import { rerouted, routes, strayed } from "./rutas.js";
import { glances } from "./miradas.js";
import { findings } from "./hallazgos.js";
import { mineral, paused, mines } from "./minas.js";
import {
  begun,
  claimed,
  coming as gaining,
  held,
  inWords,
  lesson,
  offer,
  turn,
  worklist,
} from "./obras.js";
import { CAMP, veins } from "./vetas.js";
import { church, SAID } from "./iglesia.js";
import { horsemen, paceOf, saddled } from "./montados.js";
import {
  armOf,
  attach,
  chosen as picked,
  edgeOf,
  hasBegun,
  keep,
  paceIn,
  priceOf,
  reserve,
  shrink,
  told,
  treadOf,
  units as soldiery,
  unpack,
} from "./unidades.js";
import { CUTS } from "./corte.js";
import { habits } from "./costumbre.js";
import { provisions } from "./provisiones.js";
import { defence, smithy } from "./herreria.js";
import { inTheWay, worksAt, worksNext, worksPanel } from "./zanja.js";
import {
  artillery,
  CANNON,
  GUNS,
  kindOf as rankOf,
  lostGuns,
  pulled,
} from "./artilleria.js";
import {
  counters,
  tradeName,
  pitches,
  shops,
  STALLS,
  TRADES,
  SALTING,
  stallAt,
  STORE as EMPORIUM,
  usable,
  working,
} from "./negocios.js";
import { cares, nursed, ward } from "./salud.js";
import { craftName, crafts, gear, tools } from "./mejoras.js";
import { respect } from "./respeto.js";
import { council } from "./cabildo.js";
import { choosing, ruinAt } from "./eleccion.js";
import { commerce } from "./comercio.js";
import { cities } from "./ciudades.js";
import { loyalty, zeal } from "./lealtad.js";
import { ranks, spareRanks } from "./limite.js";
import { placeOf, situation, WORKS as BOOKED } from "./situacion.js";
import { homebound, isCart, recallable, stores } from "./reservas.js";
import { faceOf, marks, sorted, wayOf } from "./rumbo.js";
import { lands } from "./territorios.js";
import { peoples } from "./pueblos.js";
import { supplies } from "./viveres.js";
import { crossroads } from "./cruce.js";
import { encounters, strength } from "./encuentro.js";
import { support } from "./apoyo.js";
import { diplomacy, idle as freeRiders } from "./pactos.js";
import { sieges, unmet } from "./sitio.js";
import { alone, auxiliaries, camped } from "./auxiliares.js";
import { crowd, guests, sendBack, turnBack } from "./auxilio.js";
import { agenda, isWork, running } from "./enmarcha.js";
import {
  bonusAt,
  CHAPEL,
  giftOf,
  greatworks,
  levelAt,
  ongoing as raising,
} from "./mayores.js";
import { envelope } from "./recado.js";
import {
  CRAFT_PLACE,
  craftIn,
  FIRST_WARE,
  helped,
  isWare,
  lessFor,
  regional,
  saltsApart,
  WARE_FACES,
  WARE_KINDS,
  WARE_NAMES,
  wareIn,
  wareNow,
} from "./generos.js";
import { dealWorth } from "../../reglas/generos.js";
import { metropolises } from "./metropolis.js";
import {
  CHANGE,
  GUNS as GUNNERS,
  MULES as MULETEERS,
  SALES,
  HEALING,
} from "../../reglas/metropolis.js";
import { talkPage } from "./rueda.js";
import { budgetOf, NAPPING, townPace } from "./ritmo.js";
import { ambience, rainfall, say, setMood } from "./sonido.js";
import { showers, skyOf } from "./lluvia.js";
import { size } from "./tamano.js";
import { bogged, effects, mud, muddy, noted } from "./temporal.js";
import {
  built,
  describe,
  KINDS,
  kindOf,
  LYING,
  nextPlace,
  odds,
  outskirts,
  placesOf,
  riches,
  richIn,
  together,
  vacant,
} from "./tierra.js";
import { coming, errand, strain } from "./tropa.js";
import { Life } from "./vida.js";
import { cloth, livery } from "./pano.js";

const $ = (q) => document.querySelector(q);
const HOME = 0,
  STORE = 5,
  HOUSES = 6,
  BARRACKS = 7,
  TOWER = 8,
  SHOP = 9,
  RIDER = 4,
  CART = 5;
const NOBODY = 11;
/** How much the slanted view flattens the ground. */
const FLAT = 38 / Math.hypot(38, 41);
const GOODS = ["alimento", "madera", "oro", "piedra", "cueros"];
/** Horses and mules change hands too, and are counted after them. */
const DEALT = [...GOODS, ...BEASTS.map((b) => b.tile), ...WARE_FACES];
/** Errands of soldiers, whose list says who goes. */
const SOLDIERS = ["ataque", "persecucion", "refuerzo", "vuelta", "cruce"];
/** What the board shows for the last place of the header. */
const PEOPLE = GOODS.length;
/** What the bright number of a sign says, for whoever hears it. */
const INVITES = {
  "": "",
  ya: ", te alcanza para la obra",
  espera: ", te alcanza para dejarla en espera",
};
const FOOD = 0,
  WOOD = 1,
  GOLD = 2,
  HIDES = 4;
/** Something for each good. */
const each = (fn) => GOODS.map((_, r) => fn(r));
// Name, icon and what it is for. src/plano.js says where each one stands.
const WORKS = [
  ["Comandancia", "comandancia", "Acelera las obras y abre edificios."],
  ["Chacra", "granja", "Da alimento."],
  ["Aserradero", "monte", "Da madera."],
  ["Mina", "veta", "Da oro."],
  ["Cantera", "cantera", "Da piedra."],
  ["Galpón", "galpon", "Guarda más recursos y esconde una parte."],
  ["Casas", "casa", "Dan lugar para más gente."],
  ["Cuartel", "cuartel", "Recluta soldados entre los hombres del pueblo."],
  ["Mangrullo", "mangrullo", "Vigila y dispara cuando te atacan."],
  ["Mercado", "pulperia", "Cambia, manda y negocia recursos."],
  ["Vaquería", "vaqueria", "Caza ganado cimarrón: da cueros y algo de carne."],
  ["Posta", "posta", "Mantiene chasquis: van a mirar y traen noticias."],
  ["Herrería", "herreria", "Forja lanzas y mejora armas y herramientas."],
  ["Hospital", "hospital", "Salva a más heridos y los cura antes."],
  ["Parque de artillería", "parque", "Hace cañones y los mantiene."],
];
WORKS[20] = ["Establo", "establo", "Cría caballos para tus jinetes, y mulas."];
WORKS[21] = [
  "Zanja y palo a pique",
  "zanja",
  "Rodean el pueblo y frenan al que ataca.",
];
// What it is called, and what it gives, depends on the land: see src/generos.js.
WORKS[22] = ["Oficio de la tierra", "frutales", ""];
/** The works that give each of the goods, in the middle of a sentence. */
const PLACES = [
  { the: "las chacras", at: "en las chacras", many: true },
  { the: "los aserraderos", at: "en los aserraderos", many: true },
  { the: "las minas", at: "en las minas", many: true },
  { the: "las canteras", at: "en las canteras", many: true },
  { the: "las vaquerías", at: "en las vaquerías", many: true },
];
/** What the comandancia opens, by its name. */
const NAMES = { trades: TRADES, works: WORKS.map(([name]) => name) };
const inCountry = (n) => FIELDS.includes(n);
/** What the camera can look at: the town, its country and the outskirts. */
const AREAS = ["Centro", "Campo", "Afueras"];
const areaOf = (n) => (EAST.includes(n) ? 2 : inCountry(n) ? 1 : 0);
const TALL = [
  3.6, 1.8, 3.4, 2.4, 2.6, 2.1, 1.9, 2.3, 4.6, 2, 2.2, 2, 2.3, 2.6, 2.4,
];
TALL[20] = 1.6;
TALL[21] = 2.2;
TALL[22] = 2;
const nothing = () => ({
  troops: [0, 0, 0],
  units: [],
  goods: DEALT.map(() => 0),
  horses: 0,
  count: 1,
});
const TROOPS = [
  "",
  "",
  "Lanceros",
  "Fusileros",
  "Jinetes",
  "Carretas de colonos",
  "Cañones",
];
const CREW = ["lancero", "fusilero", "jinete", "carreta de colonos", "cañón"];
const FACES = ["", "", "lancero", "fusilero", "jinete", "carreta", "canon"];
const GIFTS = [
  "de alimento",
  "de madera",
  "de oro",
  "de piedra",
  "de velocidad de entrenamiento",
  "de velocidad de marcha",
];
const FOUNDED = [
  0, 1580, 1573, 1730, 1588, 1573, 1553, 1565, 1582, 1683, 1591, 1562, 1561,
  1594, 1724, 1537, 1548, 1571, 1538, 1545, 1561, 1544, 1541, 1550, 1772, 1554,
  1719, 1593, 1574, 1606, 1680, 1536, 1783, 1786, 1570, 1744, 1737,
];
const number = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });
const fmt = (n) => number.format(Math.floor(n));
const sum = (list) => list.reduce((a, b) => a + b, 0);
export function span(seconds) {
  const s = Math.max(0, Math.ceil(seconds)),
    [d, h, m] = [
      Math.floor(s / 86400),
      Math.floor(s / 3600) % 24,
      Math.floor(s / 60) % 60,
    ];
  const two = (n) => String(n).padStart(2, "0");
  return d
    ? `${d} d ${h} h`
    : h
      ? `${h}:${two(m)}:${two(s % 60)}`
      : `${m}:${two(s % 60)}`;
}
const lasting = inWords(span);
const hour = (t) =>
  new Date(t).toLocaleTimeString("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
const day = (t) => {
  const date = new Date(t);
  return date.toDateString() === new Date().toDateString()
    ? hour(t)
    : date.toLocaleDateString("es-AR", { day: "numeric", month: "short" }) +
        ", " +
        hour(t);
};
/** The same inside a sentence. */
const onDay = (t) =>
  day(t) === hour(t) ? `hoy a las ${hour(t)}` : `el ${day(t)}`;
const plural = (n, one, many) => `${fmt(n)} ${n === 1 ? one : many}`;

export function realm({
  accounts,
  icon,
  tile,
  portrait,
  notice,
  phone,
  play,
  stage,
  engine,
  fight,
  menu,
  chronicle,
  score,
  modal,
  close: shut,
  waiting,
  rig,
  saving,
  idle,
}) {
  let rule,
    module,
    sums, // makes the accounts of a town
    hiring, // the orders that are about to be given
    planning,
    ways, // finds the way between two places
    heading = null, // the last way that was looked at, to draw it
    trip = null, // who goes there and where from
    mired = [], // the ways on the board that a storm holds back: [time, how much]
    chart,
    state,
    offset = 0,
    here = 0, // settlement on screen
    tab = "pueblo",
    focus = null,
    draft = nothing(),
    country = { towns: [], cleared: [], dry: [], posts: [], armies: [] },
    countryAt = 0,
    timer,
    busy = false,
    village,
    villageKey = "",
    world,
    drag = null,
    area = 0, // the town or its country
    rich = null, // places of the map that give almost only one thing
    showRich = true,
    lag = 0,
    last = 0,
    heard = 0,
    heardAt = 0, // when the server answered for the last time
    lost = null, // why it does not now: one of CUTS
    dripped = 0,
    second = 0,
    // Who invited them, until they have a town.
    host = null,
    framed = null, // where the camera was put, to know if somebody moved it
    detour = null, // where it was before a card came over the town
    peek = null, // the work that is shown as if it were done
    aside = null; // the town as it is, while that is on screen
  const bar = sidebar();
  const root = document.createElement("div");
  root.id = "realm";
  root.hidden = true;
  root.innerHTML = `
    <canvas id="pais" hidden></canvas>
    <a id="sources" href="/mapa" target="_blank" hidden>Fuentes del mapa</a>
    <div id="plots"></div>
    <div id="vista" role="status" hidden><p><b></b><span></span></p><button>Volver</button></div>
    <div id="places" role="group" aria-label="Qué mirar">${AREAS.map((name, n) => `<button data-area="${n}">${name}</button>`).join("")}<span></span></div>
    <button id="riches" aria-pressed="true" hidden>Tierras ricas</button>
    <header id="crown">
      <button id="r-leader" data-tip="Tu caudillo" aria-label="Tu caudillo"><span class="pennant"></span></button>
      <label id="r-town"><select aria-label="Asentamiento"></select>${icon(ChevronDown, 15)}</label>
      <div id="r-stock">${GOODS.map((g, r) => `<button data-good="${r}">${tile(g)}<span><b></b><small></small></span><i></i></button>`).join("")}<button data-good="${PEOPLE}">${icon(Users, 18)}<span><b></b><small>gente</small></span></button></div>
      <form id="r-find" role="search" hidden>${icon(Search, 17)}<input name="find" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" maxlength="40" role="combobox" aria-expanded="false" aria-controls="found" aria-autocomplete="list" placeholder="Lugar, jugador o X, Y" aria-label="Buscar en el mapa: un lugar, un jugador, o X e Y"><ul id="found" role="listbox" aria-label="Lo que encontró" hidden></ul></form>
      <button id="r-score" data-tip="El marcador" aria-label="Marcador" hidden>${icon(ListOrdered, 18)}<span>Marcador</span></button>
      <button id="r-era" data-tip="La crónica" hidden><span></span></button>
      <button id="r-menu" aria-label="Menú">${icon(Menu, 20)}</button>
    </header>
    <p id="r-gone" role="status" hidden>${icon(WifiOff, 17)}<span><b></b> Última noticia: <time></time></span></p>
    <nav id="tabs">${[
      ["pueblo", "Pueblo", Castle],
      ["mapa", "Mapa", MapIcon],
      ["partes", "Partes", ScrollText],
      ["charla", "Charla", MessageSquare],
    ]
      .map(
        ([id, label, i]) =>
          `<button data-tab="${id}">${icon(i, 21)}<span>${label}</span><b hidden></b></button>`,
      )
      .join(
        "",
      )}<button id="r-running" aria-haspopup="dialog">${icon(Hourglass, 21)}<span>Marcha</span><b hidden></b></button></nav>
    <section id="news" hidden></section>
    <section id="talk" aria-label="Charla" hidden></section>
    <div id="asa" hidden><button id="r-fold" aria-controls="board">${icon(ChevronRight, 20)}</button><button id="r-signal" hidden></button></div>
    <aside id="board"></aside>`;
  $("#interface").after(root);
  const board = root.querySelector("#board"),
    tongue = root.querySelector("#asa"),
    arrow = root.querySelector("#r-fold"),
    warning = root.querySelector("#r-signal"),
    gone = root.querySelector("#r-gone"),
    plots = root.querySelector("#plots"),
    glass = root.querySelector("#vista"),
    pais = root.querySelector("#pais"),
    sources = root.querySelector("#sources"),
    news = root.querySelector("#news"),
    field = $("#field");
  // Another person may have entered since: their rooms are not these.
  let speaker = "",
    ground = ""; // the world on screen
  /** Requests between friends of a group. */
  const help = support({
    cap: (t) => cap(t),
    carts: (t) => room(rule, t, SHOP),
    fleet: (t) => wagons(t),
    fmt,
    goods: GOODS,
    hoard: (t) => hoard(t),
    idle: (t) => fame.spare(t).slice(0, 3),
    look: () => {
      // Several cards may come into sight at once.
      clearTimeout(timer);
      timer = setTimeout(poll, 50);
    },
    market: (t) => t.levels[SHOP] > 0,
    muddy: () => muddy(heading?.slow ?? 1, provinces[storm()?.province]),
    now: () => now(),
    safe,
    send: (order) => send(order),
    span,
    state: () => state,
    tile,
    travel: (...a) => travel(...a),
    wares,
  });
  const talk = new Talk({
      change(what) {
        if (!state || root.hidden) return;
        if (tab === "charla") page.draw();
        if (what !== "line") badges();
      },
      warn(text, back) {
        if (back) page.restore(back);
        notice(text, 4000);
      },
    }),
    page = talkPage({
      root: root.querySelector("#talk"),
      talk,
      day,
      notice,
      faction: () => me().faction,
      help,
      team: {
        name: () => `${me().first} ${me().last}`,
        send: accounts.tell,
      },
    });
  plots.innerHTML =
    PLACED.map((n) => `<button data-site="${n}"></button>`).join("") +
    "<button data-church hidden></button>";
  const signs = plots.querySelectorAll("[data-site]"),
    bell = plots.querySelector("[data-church]");

  // Time and numbers --------------------------------------------------------
  const now = () => Date.now() + offset;
  const town = () => state?.towns.find((t) => t.id === here) ?? state?.towns[0];
  // Whoever has a caudillo has the same one everywhere, but each world knows
  // with which faction.
  const me = () => {
    const leader = accounts.player.caudillo;
    return { ...leader, faction: state?.faction ?? leader.faction };
  };
  const pace = () => state.prisa || 1;
  const left = (t) => (t - now()) / 1000;
  const cap = (t) => rule(4, t.levels[STORE]);
  const has = (t, r) => {
    if (isBeast(Number(r)))
      return herdOf(t)[Number(r) === HORSE ? "horses" : "mules"];
    if (isWare(Number(r)))
      return wareNow(t, wareIn(Number(r)), {
        cap: cap(t),
        now: now(),
        pace: pace(),
      });
    const v = t.res[r] + (t.rates[r] * pace() * (now() - t.at)) / 3.6e6;
    return clamp(v, 0, Math.max(cap(t), t.res[r]));
  };
  const land = (x, y) => rule(13, x, y) % 32;
  const terrain = (x, y) => terrains[Math.floor(rule(13, x, y) / 32)];
  const jobs = (t, kind) => t.jobs.filter((j) => j.kind === kind);
  /** Level a building will have once its queued works finish. */
  const planned = (t, what) => t.levels[what] + gaining(t, what);
  const offers = () => state.offers ?? [];
  /** What all the carts of a market take. */
  const wagons = (t, level = t.levels[SHOP]) => fleetOf(rule, t, level);
  const hoard = (t) => each((r) => has(t, r));
  /** And its horses and mules after them. */
  const holding = (t) => DEALT.map((_, r) => has(t, r));
  const yields = (t, r, level) => {
    const rules = state.towns.some((o) => o.city && o.city === land(t.x, t.y));
    // No city helps with the hides: the fifth gift is about training.
    const full = rule(
      3,
      r,
      level,
      me().faction,
      me().skill,
      (r === HIDES ? 0 : state.boosts[r]) +
        (rules ? rule(30) : 0) +
        tools(rule, t, r),
    );
    return Math.floor(
      full *
        turmoil.works(t) *
        (t.raiz?.share ?? 1) *
        (r === FOOD ? harvest(t) : 1),
    );
  };
  /** Part of the food that a drought, or a famine, leaves. */
  const harvest = (t) => t.sky ?? 1;
  /** What so many hides, or whatever a kind of land gives, look like. */
  const output = (t, kind, amount) =>
    byHour(
      fmt,
      amount,
      pace(),
      kind === HIDES ? rule(48) * harvest(t) : undefined,
    );
  /** By how much history multiplies a kind of thing in a town. */
  const times = (kind, t = town()) =>
    state.era
      ? rule(78, kind, dayOf(state.era, now(), pace()), land(t.x, t.y))
      : 1;
  /** Why something goes better or worse these days. */
  const reason = (kind, t = town()) => {
    const why =
      state.era &&
      because(rule, dayOf(state.era, now(), pace()), kind, land(t.x, t.y));
    return why ? `<p class="epoca">${why}</p>` : "";
  };
  const peace = () => age()?.reign === OVER;
  /** Somebody else in the Coalition, if this caudillo is in it. */
  /** The storm of now: the towns hear of it before the map does. */
  const storm = () => {
    const wet = state?.towns.find((t) => t.storm > now());
    if (wet) return { province: land(wet.x, wet.y), until: wet.storm };
    return country.storm?.until > now() ? country.storm : undefined;
  };
  const sworn = (user) => !!state.restaurador?.aliados?.includes(user);
  /** What a great cuartel leaves of the time that training takes. */
  const drilled = (t) => 1 - giftOf(rule, t, BARRACKS, 1);
  /** Part of the road that the great works of a town spare to what leaves. */
  const spared = (t, kind) => {
    if (!t) return 0;
    if (kind === 0) return giftOf(rule, t, 11);
    if (treadOf(kind) === RIDER) return giftOf(rule, t, 20, 1);
    return kind === CANNON ? giftOf(rule, t, 14, 1) : 0;
  };
  const slowness = (kinds, hero, t = town()) => {
    // Chasquis know the way of their caudillo even when they go alone.
    const guide = hero || kinds[0] === 6 ? me().skill : 0;
    const slow = Math.max(
      ...kinds.map(
        (k) => paceIn(rule, k, me().faction, guide) * (1 - spared(t, k)),
      ),
    );
    // The gift of the cities is for soldiers: carts go at their own pace.
    return (
      (slow *
        times(kinds[0] === 6 ? MAIL : MARCHES, t) *
        (kinds[0] === 0 ? 1 : 1 - state.boosts[5])) /
      pace()
    );
  };
  /** Seconds that somebody takes by a way, and how much of it is mud. */
  const walk = ({ hero, kinds, t }, way) => {
    const treads = [...kinds, ...(hero ? [RIDER] : [])].map(treadOf),
      slow = mud(rule, storm(), treads, way);
    return { slow, seconds: way.cost * slowness(kinds, hero, t) * slow };
  };
  /** Seconds that it takes to get to a place, by the way that was chosen. Those
   * who take wood or tools with them are `heavy`. */
  const travel = (
    kinds,
    x,
    y,
    hero,
    t = town(),
    pass = draft.pass,
    heavy = false,
  ) => {
    const carts = kinds[0] === 0 || (kinds[0] === CART && !t.troops[3]),
      wheels = heavy || carts || kinds.some((k) => k === CART || k === CANNON);
    trip = {
      // Nobody stops a chasqui, and he always takes the shortest way.
      free: kinds[0] === 6,
      hero,
      kinds,
      men: carts ? 0 : sum(going(t).all.slice(0, 3)),
      pass,
      t,
      // The carts of an expedition pay like any others with a load.
      trade: carts,
      who: wheels ? WHEELS : FEET,
      x,
      y,
    };
    const way = ways(
        [t.x, t.y],
        [x, y],
        trip.free
          ? { who: pacts.started() ? FEET : ANYWHERE }
          : lanes.voyage(trip),
      ),
      { seconds, slow } = walk(trip, way);
    if (slow > 1) mired.push([span(seconds), slow]);
    heading = { ...way, x, y, seconds, slow };
    return seconds;
  };
  /** The same for soldiers, who treat the outposts as they usually do. */
  const march = (kinds, x, y, hero, t = town(), heavy = false) =>
    travel(kinds, x, y, hero, t, usual.pass(draft), heavy);
  /** Carts to somebody who offers something, also if nobody knows where. */
  const drive = (o) => {
    if (o.x !== null) return travel([0], o.x, o.y);
    // Without knowing the way, as if all of it were mud.
    const { x, y } = town(),
      wet = storm()?.province === land(x, y),
      slow = wet ? rule(485, 0, o.far, o.far, 0) : 1,
      seconds = o.far * slowness([0]) * slow;
    if (slow > 1) mired.push([span(seconds), slow]);
    return seconds;
  };
  const ready = (t) => state.hero.home === t.id && state.hero.healed <= now();
  /** Whoever was chosen to go. */
  function going(t) {
    const hero = !!draft.hero && ready(t),
      troops = picked(draft, reserve(t.troops, fame.spare(t)));
    // Those who follow the caudillo are not among the ones to choose.
    const partida = draft.partida !== false,
      party = hero && partida ? fame.camped(t) : [0, 0, 0],
      men = troops.map((n, i) => n + party[i]),
      guns = pulled(t, draft.guns, sum(men) + hero),
      all = attach([...men, 0, guns], troops.units);
    const mounts = saddled(t, all, draft.horses),
      kinds = paceOf(all, mounts);
    if (hero) kinds.push(4);
    // Those of an ally go with somebody, never alone.
    const allied = draft.auxiliares && kinds.length ? camped(state, t) : 0;
    if (allied) kinds.push(4);
    return {
      all,
      allied,
      guns,
      hero,
      kinds,
      mounts,
      partida,
      troops,
      ...told(troops, t.troops),
    };
  }
  /** How long the way to a place is, also before choosing who goes. */
  function road(x, y) {
    const t = town(),
      { hero, kinds } = going(t);
    const row = (seconds, note) =>
      `<div class="step road"><span>Viaje desde ${safe(t.name)}<small>${note}</small></span><b>${span(seconds)}</b></div>${reason(MARCHES)}`;
    if (kinds.length) {
      const seconds = march(kinds, x, y, hero);
      return row(
        seconds,
        `Con la tropa elegida, llega ${day(now() + seconds * 1000)}.`,
      );
    }
    const spare = fame.spare(t),
      there = [2, 3, 4].filter((k) => spare[k - 2]);
    if (!there.length)
      return ready(t)
        ? row(march([4], x, y, true), "Si va solo tu caudillo.")
        : row(march([2], x, y), "Lo que tardarían unos lanceros.");
    // Everyone goes at the pace of the slowest.
    const [slow] = there.sort(
      (a, b) =>
        paceIn(rule, b, me().faction, 0) - paceIn(rule, a, me().faction, 0),
    );
    const riders =
      slow !== 4 && there.includes(4)
        ? ` Solo jinetes: ${span(march([4], x, y))}.`
        : "";
    return row(
      march([slow], x, y),
      `Al paso de tus ${TROOPS[slow].toLowerCase()}.${riders}`,
    );
  }
  /** What stops somebody from paying, in words, or nothing. */
  function short(t, price) {
    const lack = price
      .map((v, r) => [r, v - has(t, r)])
      .filter(([, v]) => v > 0);
    if (!lack.length) return "";
    if (price.some((v) => v > cap(t)))
      return "No entra en tu galpón. Ampliálo.";
    const wait = Math.max(
      ...lack.map(([r, v]) =>
        t.rates[r] > 0 ? (v / t.rates[r] / pace()) * 3600 : Infinity,
      ),
    );
    return wait === Infinity
      ? "Te falta " +
          wares[lack.find(([r]) => t.rates[r] <= 0)[0]].toLowerCase() +
          " y no estás produciendo."
      : "Te alcanza en " + span(wait) + ".";
  }
  const priceTag = (t, price) =>
    `<div class="price" data-t="${t.id}">${price
      .map((v, r) =>
        v
          ? `<span class="${has(t, r) < v ? "lack" : ""}" data-r="${r}" data-v="${v}">${tile(DEALT[r])}${fmt(v)}</span>`
          : "",
      )
      .join("")}</div>`;
  const clockTag = (t) => `<time data-until="${t}">${span(left(t))}</time>`;
  const workTag = (t) =>
    `<time data-until="${t}" data-lasting>${lasting(left(t))}</time>`;
  const sinceTag = (t) => `<time data-since="${t}">${span(-left(t))}</time>`;
  const party = (troops, extra = "") =>
    `<div class="party">${ranksOf.list(troops)}${extra}</div>`;

  // Talking to the world ------------------------------------------------------
  async function ask(order, quiet = false) {
    // Somebody got somewhere, or turned where only the server knows.
    const moved =
      [...(state?.marches ?? []), ...(state?.rides ?? [])].some(
        (m) => m.arrive <= now(),
      ) || (country.armies ?? []).some((a) => a[9] <= now());
    const wantsMap =
      tab === "mapa" &&
      (moved || Date.now() - countryAt > 25_000 || order.op !== "estado");
    const from = accounts.place,
      pedidos =
        tab === "charla" && help.wanted.length ? [...help.wanted] : undefined;
    const fresh = await accounts
      .world(
        envelope(order, {
          pedidos,
          mapa: wantsMap || !countryAt,
          en: tab,
          registro: ongoing.open || undefined,
        }),
      )
      .catch((err) => {
        // A refused order is an answer too.
        if (from === accounts.place)
          cut(err.refused ? null : err.mute ? "mute" : "away");
        throw err;
      });
    heardAt = Date.now();
    cut(null);
    // They went to another world meanwhile: this is no longer what they see.
    if (from !== accounts.place) return state;
    const first = !state;
    unpack(fresh);
    keep(fresh);
    if (!first) announce(state, fresh);
    state = fresh;
    help.learn(fresh.tarjetas, pedidos);
    help.learn(fresh.pactos?.pedidos);
    pacts.learn(fresh);
    offset = fresh.now - Date.now();
    if (fresh.map) {
      country = { ...fresh.map, now: fresh.now };
      countryAt = Date.now();
    }
    if (!state.towns.some((t) => t.id === here)) here = state.towns[0]?.id ?? 0;
    if (first || !quiet) draft.error = "";
    refresh();
    plan();
    return fresh;
  }
  /** Says that there is no connection, or that the server does not answer, for as
   * long as it lasts, and how old is what is on screen. */
  function cut(why) {
    if (why === lost || (why && !state)) return;
    if (why) {
      gone.querySelector("b").textContent = CUTS[why].said;
      gone.querySelector("time").textContent = hour(heardAt);
    } else notice(CUTS[lost].back);
    lost = why;
    gone.hidden = !why;
    root.classList.toggle("cut", !!why);
    // The numbers and the scale of the map make room too.
    if (root.hidden) return;
    inset(true);
    chart.redraw();
  }
  /** Somebody shouts when works end or an enemy shows up. */
  function announce(old, fresh) {
    const known = new Set(dangers(old).map((o) => o.id)),
      sudden = dangers(fresh).filter((o) => !known.has(o.id));
    if (sudden.length && !bar.shows(focus))
      notice(SHOUTS[sudden[0].kind], 5000);
    if (sudden.some((o) => !o.mine && o.kind !== "robo"))
      return say("aviso_ataque", 0.7);
    for (const t of fresh.towns) {
      const was = old.towns.find((o) => o.id === t.id),
        job = was && begun(was, t);
      if (job)
        notice(
          `Empezó sola en ${t.name}: ${titleOf(t, job.what)}. Se pagó recién ahora.`,
          5000,
        );
    }
    const before = old.towns.find((t) => t.id === here),
      after = fresh.towns.find((t) => t.id === here);
    if (before && after && sum(after.levels) > sum(before.levels))
      say("aviso_obra", 0.55);
  }
  /** An order given with a button. Says what went wrong next to it. */
  async function send(order, done) {
    if (busy) return;
    busy = true;
    board.classList.add("busy");
    try {
      // Whoever goes somewhere goes by the way that is on screen.
      const way = "paso" in order && !("ruta" in order) ? lanes.take() : null;
      await ask(way ? { ...order, ruta: way.ruta } : order);
      // Whoever goes to settle somewhere goes only once.
      if (!/^(levantar|faena)$/.test(order.op)) way?.keep();
      play(order.op === "construir" ? 1 : 0);
      done?.();
      return true;
    } catch (err) {
      notice(err.message, 4500);
    } finally {
      busy = false;
      board.classList.remove("busy");
    }
  }
  /** Looks again at the next event, or in half a minute. */
  function plan() {
    clearTimeout(timer);
    if (root.hidden || document.hidden) return;
    const events = [
      ...state.marches.flatMap((m) => (m.word ? [m.word.at] : [])),
      ...state.towns.flatMap((t) => t.jobs.map((j) => j.done)),
      ...state.marches.map((m) => m.arrive),
      ...state.threats.map((m) => m.arrive),
      ...(state.alarms ?? []).map((m) => m.arrive),
      ...(state.rides ?? []).map((m) => m.arrive),
      ...(tab === "mapa"
        ? (country.armies ?? []).map((a) => Math.max(a[9], now() + 4000))
        : []),
      ...(state.robos ?? []).map((m) => m.arrive),
      ...state.battles.map((b) => b.until),
      ...state.deals.map((d) => d.until),
      ...parish.dates(),
      ...turmoil.dates(),
      ...trades.dates(),
      ...siege.dates(),
      ...offers().map((o) => o.until),
      ...(state.convoys ?? []).map((c) => c.at),
      ...(state.incoming ?? []).map((m) => m.arrive),
      ...state.towns.flatMap((t) => [t.dry, t.drying?.from].filter(Boolean)),
      ...(storm() ? [storm().until] : []),
      ...(state.eleccion ? [state.eleccion.until] : []),
      ...(state.pactos?.peligros ?? []).map((m) => m.arrive),
    ].filter((t) => t > now() - 5000);
    const next = Math.min(...events) - now() + 400;
    timer = setTimeout(poll, clamp(next, 1500, 30_000));
  }
  async function poll() {
    if (root.hidden || document.hidden) return;
    if (!busy)
      try {
        await ask({ op: "estado" }, true);
        return;
      } catch (err) {
        if (err.refused) notice(err.message, 4000);
      }
    timer = setTimeout(poll, 15_000);
  }

  const mark = marks(icon);
  /** Whether a town has nothing at a place, nor ever will: not every land has a
   * craft of its own. */
  const absent = (t, n) => n === CRAFT_PLACE && !(t.region && craftIn(rule, t));
  /** What can be done now with the next level of a place, if there is enough to
   * pay for it: begin it ("ya"), leave it waiting ("espera") or nothing. */
  function offered(t, n) {
    const level = planned(t, n) + 1,
      can = offer(rule, t, n, { has, level, price: priceAt(t, n, level) });
    if (!can || absent(t, n)) return "";
    if (STALLS.includes(n)) return usable(rule, t, n) ? can : "";
    return t.levels[HOME] < rule(19, workOf(n, t.land)) || afield(t).shut(n)
      ? ""
      : can;
  }
  /** Somewhere to use what a town has: a work it can pay, or its soldiers. */
  function outlet(t) {
    const site = [HOUSES, HOME, 1, 2, 3, 4, BARRACKS].find(
      (n) => offered(t, n) === "ya",
    );
    if (typeof site === "number") return { label: "Usarlo en una obra", site };
    return t.levels[BARRACKS]
      ? { label: "Usarlo en tropa", site: BARRACKS }
      : { label: "Ver las obras", site: HOME };
  }
  const truce = shelter({
    bell: () => phone.wants("ataque"),
    clockTag,
    fmt,
    hoard,
    icon: icon(Shield, 18),
    now,
    over: peace,
    planned,
    rule: () => rule,
    safe,
    shops: (t) => counters(t.levels),
    spend: outlet,
    state: () => state,
    store: () => shelf(accounts.realm.id, undefined, accounts.realm.season),
    vault: (t) => giftOf(rule, t, STORE),
  });
  // Who has given their word to whom, and what nobody may do meanwhile.
  const pacts = diplomacy({
    get draft() {
      return draft;
    },
    get rule() {
      return rule;
    },
    get state() {
      return state;
    },
    clockTag,
    day,
    faction: () => me().faction,
    fmt,
    give: (key) => help.give(key),
    icon: icon(Handshake, 18),
    loot: (goods) => loot(goods),
    now,
    places: (user) => known().filter((p) => p.user === user),
    plural,
    request: (key) => help.card(key),
    safe,
    side: (faction) => civs[faction]?.[0] ?? "Sin facción",
    span,
    sworn: (user) => sworn(user),
    tile,
    traitors: () => country.traidores,
    travel: (kinds, x, y, t) => travel(kinds, x, y, false, t),
  });
  const usual = habits();
  // Whoever camps around a town, and where the capital is.
  const siege = sieges({
    get draft() {
      return draft;
    },
    get rule() {
      return rule;
    },
    get state() {
      return state;
    },
    clockTag,
    commander: (t) => commander(t),
    dries: (t) => larder.dries(t),
    fmt,
    going,
    guns: (t) => guns.hitch(t),
    has,
    horses: (t) => cavalry.row(t, going(t)),
    icon: icon(Swords, 18),
    leads: () => usual.play(draft),
    loot: (goods) => loot(goods),
    marks: () => country?.sitios ?? [],
    muster: (t) => muster(t),
    now,
    pace,
    pact: (user) => pacts.bond(user) === "pacto",
    party: (troops) => party(troops),
    /** What keeps me from fighting somebody, and whether it still does. */
    peace: (user) => {
      const faction = known().find((t) => t.user === user)?.faction;
      return pacts.bond(user, faction)
        ? {
            html: pacts.gate(user, faction, () => ""),
            stop: draft.traicion !== user,
          }
        : null;
    },
    people: (place) => neighbours(place),
    plural,
    rush: () => state.revision?.prisa ?? 1,
    safe,
    side: (faction) => civs[faction]?.[0] ?? "Sin facción",
    slow: () => heading?.slow ?? 1,
    span,
    stance: () => stance("play", usual.play(draft)),
    tile,
    town,
    when: (at) => onDay(at),
  });
  /** Caudillos whose towns are known, those who would help first. */
  function neighbours(place) {
    const mates = pacts.mates(),
      near = new Map();
    for (const { faction, user, x, y } of known()) {
      if (!user || user === accounts.player.user) continue;
      const far = distance(place, { x, y });
      if (!(near.get(user)?.far <= far)) near.set(user, { faction, far, user });
    }
    const rank = ({ faction, user }) =>
      mates.has(user) ? 0 : faction === me().faction ? 1 : 2;
    return [...near.values()]
      .sort((a, b) => rank(a) - rank(b) || a.far - b.far)
      .slice(0, 40)
      .map((who) => ({
        note: ["pacto", "tu facción", civs[who.faction]?.[0]][rank(who)],
        user: who.user,
      }));
  }
  // Chasquis and mangrullos: their panels know the board through this.
  const sly = glances({
    get rule() {
      return rule;
    },
    get state() {
      return state;
    },
    get draft() {
      return draft;
    },
    clockTag,
    fmt,
    hour: (at) => hour(at),
    now,
    opened: () => pacts.opened(),
    pacts: () => pacts.started(),
    plural,
    tile,
    works: WORKS,
  });
  const saddlebag = findings({
    get rule() {
      return rule;
    },
    plural,
    side: (faction) => civs[faction]?.[0] ?? "sin facción",
    tile,
  });
  const cross = crossroads({
    state: () => state,
    country: () => country,
    draft: () => draft,
    town,
    spare: (t) => fame.spare(t),
    clock: clockTag,
    rule: (...args) => rule(...args),
    troops: (t) =>
      muster(t) + cavalry.row(t, going(t), true) + guns.hitch(t) + commander(t),
  });
  const lanes = routes({
    get rule() {
      return rule;
    },
    get draft() {
      return draft;
    },
    avoided: ({ pass, trade, x, y }, thrifty) =>
      camp.avoided(trade, x, y, pass, thrifty),
    barriers: (trade) => camp.barriers(trade),
    cities: () =>
      (country.towns ?? [])
        .filter((o) => rule(14, o[1], o[2]))
        .map((o) => [o[1], o[2], 0, o[5]]),
    find: ({ t, x, y }, how) => ways([t.x, t.y], [x, y], how),
    name: (x, y) => stopAt(x, y, old())?.[3] ?? nameOf(x, y),
    /** Places of others that are on the map. */
    neighbours: () => {
      const mine = new Set(state.towns.map((o) => o.id));
      return [
        ...(country.towns ?? [])
          .filter((o) => !mine.has(o[0]) && !rule(14, o[1], o[2]))
          .map((o) => [o[1], o[2], o[5]]),
        ...(country.posts ?? [])
          .filter((p) => !state.posts.some((q) => q.id === p[0]))
          .map((p) => [p[2], p[3], p[5]]),
      ];
    },
    pace,
    revised: () => pacts.started(),
    seconds: (who, way) => walk(who, way).seconds,
    span,
    mates: () => pacts.mates(),
    strangers: () => {
      const mine = new Set(state.towns.map((o) => o.id)),
        mates = pacts.mates();
      return (country.towns ?? [])
        .filter((o) => o[6] && !mine.has(o[0]) && !mates.has(o[6]))
        .map((o) => [o[1], o[2]]);
    },
    toll: fee,
    trip: () => trip,
  });
  const camp = outposts({
    lanes,
    cross,
    glances: sly,
    get rule() {
      return rule;
    },
    get state() {
      return state;
    },
    get draft() {
      return draft;
    },
    army: (...a) => army(...a),
    march: (...a) => march(...a),
    usual,
    carts: (t) => room(rule, t, SHOP),
    clockTag,
    fmt,
    gate: (...a) => pacts.gate(...a),
    betrayal: () => pacts.betrayal(),
    going,
    heading: () => heading,
    revised: () => pacts.started(),
    choices: (...a) => choices(...a),
    known: () =>
      (country.posts ?? []).map(
        ([id, kind, x, y, faction, name, user, at, fee, shut]) => ({
          id,
          kind,
          x,
          y,
          faction,
          name,
          user,
          at,
          fee,
          shut,
        }),
      ),
    loot: (goods) => loot(goods),
    head: (...a) => head(...a),
    mark,
    me,
    muster: (t) => muster(t),
    horses: (t) => cavalry.row(t, going(t), true),
    spare: (t) => fame.spare(t),
    name: (x, y) => nameOf(x, y),
    now,
    pace,
    party,
    plural,
    priceTag,
    road,
    short,
    side: (faction) => civs[faction]?.[0] ?? "sin facción",
    span,
    tile,
    town,
    travel: (...a) => travel(...a),
    warning: (x, y) => folk.warning(x, y, "post"),
    where: (x, y) => where(x, y),
  });
  const pits = mines({
    fmt,
    now,
    pace,
    rule: () => rule,
    safe,
  });
  const lodes = veins({
    get rule() {
      return rule;
    },
    get state() {
      return state;
    },
    get draft() {
      return draft;
    },
    army: (...a) => army(...a),
    choices: (options) => choices(options),
    clockTag,
    day: (at) => day(at),
    fmt,
    found: () => country.vetas ?? [],
    gate: (...a) => pacts.gate(...a),
    betrayal: () => pacts.betrayal(),
    going,
    head: (...a) => head(...a),
    known: () => camp.known(),
    loot: (goods) => loot(goods),
    march: (...a) => march(...a),
    me,
    muster: (t) => muster(t),
    now,
    pace,
    party,
    pass: () => usual.pass(draft),
    passage: () => camp.passage(false),
    plural,
    priceTag,
    road,
    scout: (x, y) => camp.scout(x, y),
    short,
    side: (faction) => civs[faction]?.[0] ?? "sin facción",
    span,
    spare: (t) => fame.spare(t),
    stale: (at) => camp.stale(at),
    tile,
    town,
    where: (x, y) => where(x, y),
  });
  // The indigenous nations, the same way.
  const heart = loyalty({
    draft: () => draft,
    fmt,
    pace,
    plural,
    rule: () => rule,
    span,
  });
  const home = household({
    clockTag,
    day: () => age()?.day,
    draft: () => draft,
    fmt,
    goods: GOODS,
    has: (t, r) => has(t, r),
    heart,
    icon: icon(Users, 18),
    now,
    pace,
    plague: (t) => turmoil.shut(t),
    plural,
    rule: () => rule,
    safe,
    span,
    state: () => state,
    sums: () => sums,
    tile,
    wares,
    works: PLACES,
  });
  const ranch = stable({
    draft: () => draft,
    fmt,
    market: (t) => t.levels[SHOP] > 0,
    pace,
    rule: () => rule,
    sums: () => sums,
    tile,
  });
  const ranksOf = soldiery({
    get draft() {
      return draft;
    },
    get rule() {
      return rule;
    },
    clockTag,
    faces: { ...FACES, 3.5: "canon" },
    faction: () => me().faction,
    fmt,
    left,
    levying: (...a) => levying(...a),
    names: { ...TROOPS, 3.5: "Cañones" },
    pace,
    plural,
    priceTag: (t, price) => priceTag(t, price),
    safe,
    span,
    tile,
    words: (k) =>
      k === 3.5 ? ["cañón", "cañones"] : [CREW[k - 2], TROOPS[k].toLowerCase()],
  });
  const force = ranks({
    fmt,
    percent: (n) => `${Math.round(n * 100)} %`,
    plural,
    rule: () => rule,
    safe,
    state: () => state,
  });
  const settling = founding({
    another: (rank) => force.another(rank),
    fmt,
    has: (t, r) => has(t, r),
    icon: icon(Users, 18),
    now,
    pace,
    plural,
    priceTag: (t, price) => priceTag(t, price),
    rule: () => rule,
    safe,
    short: (t, price) => short(t, price),
    span,
    state: () => state,
    sums: () => sums,
    wares,
  });
  const depot = stores({
    cap: (t) => cap(t),
    carts: (t) => room(rule, t, SHOP),
    clockTag,
    crossed: () => camp.crossed(true),
    draft: () => draft,
    fmt,
    goods: GOODS,
    hoard: (t) => hoard(t),
    leader: () => `${me().first} ${me().last}`,
    now,
    pace,
    safe,
    span,
    state: () => state,
    tile,
    travel: (...a) => travel(...a),
    wares,
  });
  const folk = peoples({
    get country() {
      return country;
    },
    get draft() {
      return draft;
    },
    get rule() {
      return rule;
    },
    get state() {
      return state;
    },
    clockTag,
    commander: (t) => commander(t),
    fmt,
    going,
    guests: (p, t) => fame.guests(p, t),
    auxiliaries: (n, p, size) => mounted.offer(n, p, size),
    head: (...a) => head(...a),
    loot: (goods) => loot(goods),
    me,
    muster: (t) => muster(t),
    horses: (t) => cavalry.row(t, going(t), true),
    now,
    pace,
    revised: () => pacts.started(),
    plural,
    priceTag,
    short,
    span,
    stance: () => stance("play", usual.play(draft)),
    usual: () => usual.note(draft, { play: true }),
    tile,
    town,
  });
  // The Church: no soldiers, only a good or a bad word.
  const parish = church({
    get country() {
      return country;
    },
    get draft() {
      return draft;
    },
    get rule() {
      return rule;
    },
    get state() {
      return state;
    },
    clockTag,
    fmt,
    great: (...a) => greats.panel(...a),
    head: (...a) => head(...a),
    month: () => rule(70, age()?.day ?? 0),
    now,
    pace,
    priceTag,
    short,
    side: (faction) => civs[faction]?.[0] ?? "sin facción",
    span,
    tile,
    town,
    travel: (...a) => travel(...a),
  });

  // The caudillo, their respect and whoever follows them.
  const assembly = council({
    faces: GOODS,
    family: () => sum(Array.from({ length: 10 }, (_, g) => rule(127, g))),
    fmt,
    icon: icon(Landmark, 18),
    pace,
    safe,
    span,
    state: () => state,
    tile,
    wares,
  });
  const bench = {
    get draft() {
      return draft;
    },
    get rule() {
      return rule;
    },
    get state() {
      return state;
    },
    clockTag,
    each,
    faction: () => me().faction,
    has: (t, r) => has(t, r),
    left: (t) => left(t),
    pace,
    plural,
    priceTag,
    /** It is made further down. */
    get region() {
      return region;
    },
    safe,
    short,
    shy: (t) => heart.shy(t),
    span,
    tile,
  };
  const forge = smithy(bench);
  const craft = crafts(bench);
  const care = ward(bench);
  const allies = guests({
    get draft() {
      return draft;
    },
    get state() {
      return state;
    },
    get rule() {
      return rule;
    },
    clockTag,
    fmt,
    left: (t) => bench.left(t),
    pace,
    plural,
    safe,
    span,
    tile: (name) => tile(name),
    wounded: (r) => care.detail(r) + region.detail(r),
  });
  const guns = artillery(bench);
  /** What a place is called, also a shop that is not open yet. */
  const titleOf = (t, what, trade) =>
    what === CRAFT_PLACE
      ? region.craft(t)
      : (WORKS[workOf(what, t.land)]?.[0] ??
        (TRADES[trade] || tradeName(t, what)));
  /** What the next works of a place cost. */
  const priceAt = (t, what, level) =>
    each((r) =>
      STALLS.includes(what)
        ? rule(301, 0, level, r)
        : rule(1, workOf(what, t.land), level, r),
    );
  const queueing = lesson();
  const works = worklist({
    bring: (t, price) => depot.bring(t, price),
    cap: (t) => cap(t),
    each,
    fmt,
    glimpse: (...a) => glimpse(...a),
    halting: () => draft.halt,
    has: (t, r) => has(t, r),
    icons: { wait: icon(Hourglass, 16) },
    loot: (goods) => loot(goods),
    name: titleOf,
    next: (t, what) => planned(t, what) + 1,
    price: priceAt,
    priceTag,
    room: (t) =>
      rule(
        4,
        t.levels[STORE] +
          jobs(t, "obra").filter((j) => j.what === STORE).length,
      ),
    rule: (...a) => rule(...a),
    safe,
    short,
    span: lasting,
    wares,
  });
  /** Levels 11 to 15 of everything. */
  const greats = greatworks({
    bring: (t, price) => depot.bring(t, price),
    clockTag: workTag,
    get draft() {
      return draft;
    },
    fmt,
    hammer: icon(Hammer, 16),
    loot: (goods) => loot(goods),
    pace,
    priceTag,
    rule: (...a) => rule(...a),
    safe,
    short,
    slow: (t) => times(BUILDING, t),
    span: lasting,
    get state() {
      return state;
    },
  });
  const street = shops({
    ask: (...a) => works.ask(...a),
    halt: (t, j) => works.halt(t, j),
    held: (t) => works.panel(t),
    halting: (t, j) => works.sure(t, j),
    bring: (t, price) => depot.bring(t, price),
    clerks: () => rule(307),
    clockTag: workTag,
    get draft() {
      return draft;
    },
    each,
    fmt,
    glimpse: (...a) => glimpse(...a),
    great: (...a) => greats.panel(...a),
    hammer: icon(Hammer, 16),
    pace,
    planned: (t, n) => planned(t, n),
    priceTag,
    reason: (t) => reason(BUILDING, t),
    rule: (...a) => rule(...a),
    short,
    slow: (t) => times(BUILDING, t),
    span,
    sums: (...a) => sums(...a),
    tile,
    wares,
  });
  const mounted = auxiliaries({
    get draft() {
      return draft;
    },
    get rule() {
      return rule;
    },
    get state() {
      return state;
    },
    clockTag,
    fmt,
    now,
    plural,
    safe,
    tile: (name) => tile(name),
  });
  const meetings = encounters({
    cross,
    get country() {
      return country;
    },
    get state() {
      return state;
    },
    clockTag,
    day,
    errand: (m) => camp.errand(m),
    factionOf: (n) => civs[n][0],
    head: (...a) => head(...a),
    journey: (m) => journey(m),
    letter: (user, faction) => letter(user, faction),
    me,
    name: (x, y) => nameOf(x, y),
    plural,
    visitor: (m) => visitor(m),
    way: (m) => wayOf(m, state.towns, town()),
    walkers: () => chart?.walkers ?? [],
    // They may be crossing a river.
    where: (x, y) => (provinces[land(x, y)] ? where(x, y) : ""),
  });
  const fame = respect({
    get draft() {
      return draft;
    },
    get rule() {
      return rule;
    },
    get state() {
      return state;
    },
    clockTag,
    face: () => decorated(accounts.player.user, portrait(me().portrait)),
    fmt,
    leader: () => `${me().first} ${me().last}`,
    merit: () =>
      merit(accounts.player.user) + pacts.brand(accounts.player.user),
    now,
    pace,
    plural,
    ready: (t) => ready(t),
    safe,
    skill: () => skills[me().skill][0],
    status: () => whereabouts(),
    tile,
  });

  // What those who go far take to eat.
  const larder = provisions({
    slow: () => heading?.slow ?? 1,
    get draft() {
      return draft;
    },
    get rule() {
      return rule;
    },
    fmt,
    has: (t, r) => has(t, r),
    market: (t) => t.levels[SHOP],
    now,
    pace,
    plural,
    safe,
    span,
    tile,
  });

  // The horses that go with an army, and what lancers can learn.
  const cavalry = horsemen({
    get draft() {
      return draft;
    },
    get rule() {
      return rule;
    },
    barracks: (t) => t.levels[BARRACKS],
    faction: () => me().faction,
    fmt,
    has: (t, r) => has(t, r),
    plural,
    priceTag,
    // They had something to wear already.
    kit: (t, k, price, count) =>
      region.pay(t, price, { ...needsOf(t, k, true), count }).price,
    terms: (t, k, price, count) =>
      region.terms(t, price, { ...needsOf(t, k, true), count }),
    spare: (t) => fame.spare(t),
    takes: (t, seconds) =>
      span(
        (seconds * (1 - state.boosts[4]) * drilled(t) * times(TRAINING, t)) /
          pace(),
      ),
    tile,
  });

  // What happens to the historic cities, whoever rules them.
  const turmoil = cities({
    cross,
    get draft() {
      return draft;
    },
    get rule() {
      return rule;
    },
    get state() {
      return state;
    },
    carts: (t) => room(rule, t, SHOP),
    clockTag,
    fmt,
    goods: GOODS,
    has: (t, r) => has(t, r),
    icon: (...a) => icon(...a),
    loot: (goods) => loot(goods),
    name: (city) =>
      nameOf(rule(22, city, 0), rule(22, city, 1)).replace(/<[^>]*>/g, ""),
    now,
    passage: (trade) => camp.passage(trade),
    span,
    tile,
    town,
    travel: (...a) => travel(...a),
    wares,
  });
  /** As it is known, without the marks of a page. */
  const cityName = (city) =>
    nameOf(rule(22, city, 0), rule(22, city, 1)).replace(/<[^>]*>/g, "");
  // Trade with those same cities, and the houses that are opened there.
  const trades = commerce({
    cross,
    cheapMules: (t) => helped(rule, t, MULETEERS) + helped(rule, t, GUNNERS),
    extra: (t) => helped(rule, t, SALES),
    fleet: wagons,
    great: (city) => lonja.great(city),
    hasDroves: (city) => lonja.hasDroves(city),
    isShut: (city) => lonja.isShut(city),
    rate: (...a) => lonja.rate(...a),
    get draft() {
      return draft;
    },
    get rule() {
      return rule;
    },
    get state() {
      return state;
    },
    carts: (t) => room(rule, t, SHOP),
    clockTag,
    day,
    fmt,
    has: (t, r) => has(t, r),
    icon: (...a) => icon(...a),
    loot: (goods) => loot(goods),
    name: (city) =>
      nameOf(rule(22, city, 0), rule(22, city, 1)).replace(/<[^>]*>/g, ""),
    now,
    over: () => peace(),
    pace,
    passage: (trade) => camp.passage(trade),
    plural,
    priceTag,
    settled: (x, y) => country.towns.some((o) => o[1] === x && o[2] === y),
    side: (faction) => civs[faction]?.[0] ?? "Sin facción",
    span,
    tile,
    town,
    travel: (...a) => travel(...a),
    wares,
  });
  // What each region makes, and the great cities where it is changed.
  const region = regional({
    get draft() {
      return draft;
    },
    get rule() {
      return rule;
    },
    buyers: (t, ware) => lonja.buyers(t, ware),
    city: (n) => safe(cityName(n)),
    clockTag,
    fmt,
    has: (t, r) => has(t, r),
    loot: (goods) => loot(goods),
    now,
    pace,
    plural,
    safe,
    salted: (t, place, level) => street.words(t, place, SALTING, level),
    span,
    tile,
  });
  const lonja = metropolises({
    cross,
    get draft() {
      return draft;
    },
    get rule() {
      return rule;
    },
    get state() {
      return state;
    },
    carts: (t) => room(rule, t, SHOP),
    extra: (t) => helped(rule, t, SALES),
    fleet: wagons,
    fmt,
    goods: GOODS,
    has: (t, r) => has(t, r),
    icon: (...a) => icon(...a),
    loot: (goods) => loot(goods),
    moved: (r) => election.moved(r),
    name: cityName,
    over: () => peace(),
    passage: (trade) => camp.passage(trade),
    safe,
    side: (faction) => civs[faction]?.[0] ?? "Sin facción",
    span,
    tile,
    town,
    travel: (...a) => travel(...a),
    wares,
  });
  /** Whoever founded several towns with carts keeps one. */
  const election = choosing({
    clockTag,
    day: onDay,
    fmt,
    icon: icon(Landmark, 18),
    loot: (...a) => loot(...a),
    modal,
    notice,
    now,
    pace,
    party,
    plain: (id) => state.towns.find((t) => t.id === id)?.name ?? "",
    plural,
    safe,
    send,
    state: () => state,
  });
  const { facing, gang, headline, knows, the, wild } = reports({
    provinces,
    safe,
    // The first one that has a title for a report gives it.
    tellers: [
      lodes,
      settling,
      home,
      pits,
      sly,
      saddlebag,
      allies,
      mounted,
      folk,
      larder,
      parish,
      turmoil,
      lonja,
      trades,
      election,
      pacts,
      siege,
    ],
  });

  // The settlement --------------------------------------------------------------
  /** The country from side to side. */
  const WHOLE = [COUNTRY[0][0], COUNTRY[0][1], COUNTRY[1][2], COUNTRY[0][3]];
  /** How far a town is seen from. Battles keep the limit of the camera. */
  const FARTHEST = 0.46;
  const quiet = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  /** How it rains in a town, and how wet its ground is. */
  const sky = (t) =>
    skyOf(rule, land(t.x, t.y), age()?.day, !!t.dry, !!t.storm);
  /** The clouds come and go while somebody looks. */
  function overcast() {
    if (tab === "mapa")
      return chart?.wetten(
        showers(
          rule,
          age()?.day,
          country.dry.map(([p]) => p),
          storm()?.province,
        ),
      );
    if (tab !== "pueblo" || !village) return;
    Object.assign(village, sky(town()));
    village.life.pour(village.rain);
  }
  function raise() {
    if (!town() || !world) return;
    // With a work to look at, everything else is as it is.
    const { town: t, doing } = peek
      ? later(town(), peek, underway(town()))
      : { town: town(), doing: underway(town()) };
    const crowd = t.troops.slice(0, 3).map((n) => Math.ceil(n / 4) * 4),
      hero = ready(t);
    const chapel = parish.state(t),
      herd = herdOf(t);
    // Its people, in steps: nothing is made again for every newborn.
    const people = census(
      { people: t.people, mouths: t.mouths, room: t.room, folk: t.folk },
      saving(),
    );
    const key = [
      ...[t.id, t.levels, t.land, t.shops, crowd, hero, doing, !!t.dry, chapel],
      ...Object.values(people),
      // The animals too, a few at a time.
      ...(t.levels[STABLE]
        ? [herd.mares, herd.horses, herd.mules].map((n) => Math.ceil(n / 4))
        : []),
    ].join();
    if (key === villageKey && world.game === village) return;
    const same = village?.town === t.id && world.game === village;
    const camera = [world.x, world.z, world.zoom];
    const settle = () => {
      world.load(village);
      // Only now is it done. If something failed on the way, it is tried again.
      villageKey = key;
      if (same) [world.x, world.z, world.zoom] = camera;
      else frame(false);
      world.focus();
    };
    rig.least = FARTHEST;
    if (!peek) {
      const kept = aside;
      aside = null;
      // Nothing happened while they looked: it was all left as it was.
      if (kept?.key === key) {
        village = kept.village;
        return settle();
      }
    }
    const before = same ? village.life : null;
    village = Game.village(module, {
      map: rule(18, t.x, t.y),
      civ: me().faction,
      hero,
      troops: t.troops.slice(0, 3),
      levels: t.levels,
    });
    village.town = t.id;
    village.dry = !!t.dry;
    Object.assign(village, sky(t));
    const { w } = village;
    // The rules know the town as it was before its streets were turned.
    for (const i of village.all())
      [w[i + 2], w[i + 3]] = moved(w[i + 2], w[i + 3]);
    village.life = new Life({
      id: t.id,
      map: village.map,
      rule,
      levels: t.levels,
      lots: t.land,
      troops: t.troops.slice(0, 3),
      hero,
      tint: livery[me().faction].tint,
      busy: doing,
      chapel,
      crowd: people,
      herd: t.herd,
      shops: t.shops,
      craft: curing(t),
      rain: village.rain,
      before,
      // What is only being looked at does not go up in front of anybody.
      still: quiet() || !!peek,
      solid: village
        .all()
        .map((i) => ({ x: w[i + 2], z: w[i + 3], r: w[i + 6] })),
    });
    village.plan = village.life.plan;
    settle();
  }
  const underway = (t) => jobs(t, "obra").map((j) => j.what);

  // A work before it is made -----------------------------------------------------
  /** How long it stays on screen if nobody touches it. */
  const GLIMPSE = 10_000;
  /** What a work would change in the picture, or null. */
  /** The trade of the craft of the land, where it is a Saladero. */
  const curing = (t) => (saltsApart(rule, t) ? SALTING : 0);
  const difference = (t, what) =>
    unlike(t, later(t, what).town, {
      map: rule(18, t.x, t.y),
      chapel: parish.state(t),
      craft: curing(t),
    });
  /** The button to see it, only where there is something to see. */
  function glimpse(t, site, level, trade) {
    if (!difference(t, { site, level, trade })) return "";
    return `<button class="vista" data-peek="${site}" data-level="${level}" data-trade="${trade ?? 0}">${icon(Eye, 17)}Ver cómo queda</button>`;
  }
  /** Shows the town with that work done. Nobody else hears about it. */
  function preview(site, level, trade) {
    const t = town(),
      seen = difference(t, { site, level, trade });
    if (!seen || !village || tab !== "pueblo") return;
    const { x, z, zoom } = rig.goal ?? world;
    peek = {
      ...{ town: t.id, from: t.levels[site], site, level, trade },
      back: { x, z, zoom },
    };
    aside = { village, key: villageKey };
    const name = titleOf(t, site, trade);
    glass.querySelector("b").textContent =
      `Vista previa: ${name}, nivel ${level}`;
    glass.querySelector("span").textContent = seen.grown
      ? `Con esta obra pasa a ser ${seen.grown > 1 ? "una" : "un"} ${stages[seen.grown].toLowerCase()}. Todavía no gastaste nada.`
      : "Todavía no construiste ni gastaste nada.";
    glass.hidden = false;
    root.classList.add("peeking");
    fold();
    // The card goes away first: a slow machine takes a moment for the rest.
    const mine = peek;
    setTimeout(() => {
      if (peek !== mine) return;
      attempt(raise);
      aim(around(seen, site));
      // Among so many roofs it has to be told which one is new.
      for (const wait of [700, 2000])
        setTimeout(() => {
          if (peek === mine)
            for (const [x, z] of risen(seen, site)) world.target(x, z, [2.4]);
        }, wait);
    }, 40);
    linger();
    glass.querySelector("button").focus({ preventScroll: true });
  }
  /** Takes the camera to what changes, over the card that tells about it. */
  function aim(box) {
    const [above, , below] = edges(),
      [top, bottom] = [
        above + 56 * size.now,
        below + ((sheet() ? 56 : 0) + glass.offsetHeight + 24) * size.now,
      ],
      was = [world.x, world.z, world.zoom],
      to = clamp(fit(box, innerWidth, innerHeight - top - bottom), 0.5, 1.5),
      unit = world.unit * to;
    [world.x, world.z, world.zoom] = was;
    world.focus();
    rig.go(
      (box[0] + box[2]) / 2,
      (box[1] + box[3]) / 2 + ((bottom - top) / 2 / unit - 1.2) / FLAT,
      to,
    );
  }
  /** Whoever moves around is still looking. */
  function linger() {
    clearTimeout(glass.timer);
    glass.timer = setTimeout(goHome, GLIMPSE);
  }
  /** Forgets it. The town is made again by whoever calls. */
  function lower() {
    if (!peek) return;
    clearTimeout(glass.timer);
    const { x, z, zoom } = peek.back;
    peek = null;
    glass.hidden = true;
    root.classList.remove("peeking");
    // On another part of the game nothing travels: it has to be there already.
    if (world.game === village)
      rig.go(x, z, zoom, tab !== "pueblo" || undefined);
  }
  /** Back to the town as it is, and to the card of that work. */
  function goHome() {
    if (!peek) return;
    const { site } = peek,
      held = glass.contains(document.activeElement);
    lower();
    if (root.hidden) return;
    attempt(raise);
    labels();
    show();
    if (held)
      board
        .querySelector(`[data-peek="${site}"]`)
        ?.focus({ preventScroll: true });
  }
  glass.querySelector("button").onclick = () => {
    play();
    goHome();
  };
  const rest = () =>
    townPace({
      level: saving(),
      busy: rig.busy,
      lively: world.figures?.shown > 0,
      idle: idle(),
    });
  /** The zoom that fits a part of the field, and puts the camera there. */
  function fit([x1, z1, x2, z2], w, h) {
    [world.x, world.z, world.zoom] = [(x1 + x2) / 2, (z1 + z2) / 2, 1];
    world.focus();
    return Math.min(
      w / ((x2 - x1 + 3) * world.unit),
      h / (((z2 - z1) * FLAT + 5) * world.unit),
    );
  }
  /** Fits the town or its country between the header and the board. */
  function frame(glide = true) {
    const [right, bottom] = taken();
    // On a phone the switch and the name take a good part of the height.
    const top =
        edges()[0] + (sheet() ? 120 : innerHeight < 520 ? 88 : 44) * size.now,
      [w, h] = [innerWidth - right, innerHeight - bottom - top];
    const [ox, oz, oldZoom] = [world.x, world.z, world.zoom];
    const grown = growth(town().levels);
    // The frame opens as the place grows.
    const fits = (box) => fit(box, w, h);
    rig.stop();
    // A wide screen has room for the whole country at once.
    const whole = area === 1 && fits(WHOLE) > 0.72;
    const zoom = clamp(
        fits(
          whole
            ? WHOLE
            : area
              ? COUNTRY[area - 1]
              : [
                  [-25, 7, -6, 23],
                  [-26, 6, -6, 24],
                  [-27, 6, -6, 25],
                  [-30, 5, -4, 26],
                  [-32, 4, -2, 27],
                ][grown],
        ),
        0.62,
        1.5,
      ),
      unit = world.unit * zoom;
    const to = {
      x: world.x + right / 2 / unit,
      z: world.z + ((bottom - top) / 2 / unit - 1.2) / FLAT,
      zoom,
      whole,
    };
    framed = to;
    detour = null;
    if (glide) {
      [world.x, world.z, world.zoom] = [ox, oz, oldZoom];
      rig.go(to.x, to.z, to.zoom);
    } else rig.go(to.x, to.z, to.zoom, true);
    world.focus();
    for (const b of root.querySelectorAll("[data-area]"))
      b.setAttribute("aria-pressed", Number(b.dataset.area) === area);
  }
  /** Is the camera still there, or on its way? */
  const settled = (at) => {
    const seen = rig.goal ?? world;
    return (
      !!at &&
      Math.hypot(seen.x - at.x, seen.z - at.z) < 0.1 &&
      Math.abs(seen.zoom / at.zoom - 1) < 0.01
    );
  };
  /** The board was put away or brought back, and `before` is what it took. The
   * town goes to the middle of what is left. The map does not move: there is
   * only more of it, or less. */
  function recentre(before) {
    if (tab === "mapa") inset(true);
    if (!village) return;
    const glide = tab === "pueblo";
    if (settled(framed)) return frame(glide);
    const [right, bottom] = taken(),
      { x, z, zoom } = rig.goal ?? world,
      unit = (world.unit * zoom) / world.zoom;
    rig.go(
      x + (right - before[0]) / 2 / unit,
      z + (bottom - before[1]) / 2 / unit / FLAT,
      zoom,
      glide ? undefined : true,
    );
  }
  /** With the board away, a card may come over the very building it is about.
   * The town makes room for it, and goes back when it closes. */
  function makeRoom({ site, church }) {
    const spot = church ? CHURCH : SITES[site];
    if (!spot || !village || tab !== "pueblo") return;
    const { x, z, zoom } = rig.goal ?? world,
      unit = (world.unit * zoom) / world.zoom,
      [right, bottom] = sheet()
        ? [
            innerWidth,
            innerHeight - edges()[2] - (56 + board.offsetHeight) * size.now,
          ]
        : [innerWidth - edges()[1] - column(), innerHeight];
    const over = innerWidth / 2 + (spot[0] - x) * unit + 80 - right,
      under = innerHeight / 2 + (spot[1] - z) * FLAT * unit + 50 - bottom;
    if (over <= 0 && under <= 0) return;
    const to = {
      x: x + Math.max(0, over) / unit,
      z: z + Math.max(0, under) / unit / FLAT,
      zoom,
    };
    detour = { from: settled(detour?.to) ? detour.from : { x, z, zoom }, to };
    rig.go(to.x, to.z, to.zoom);
  }
  function goBack() {
    if (settled(detour?.to)) {
      const { x, z, zoom } = detour.from;
      rig.go(x, z, zoom);
    }
    detour = null;
  }
  function wander(to) {
    // The whole country may be on screen already.
    if (area === to || (area && to && settled(framed) && framed.whole)) return;
    area = to;
    frame();
  }
  /** The switch follows whatever is on screen. */
  function follow() {
    if (rig.goal) return;
    const seen = world.z >= -1 ? 0 : world.x > 9 && world.z < -7 ? 2 : 1;
    if (seen === area) return;
    area = seen;
    for (const b of root.querySelectorAll("[data-area]"))
      b.setAttribute("aria-pressed", Number(b.dataset.area) === area);
  }
  function labels() {
    const t = town();
    if (!t) return;
    const doing = new Map();
    for (const j of jobs(t, "obra"))
      if (!doing.has(j.what)) doing.set(j.what, j);
    const great = jobs(t, "mayor")[0];
    if (great) doing.set(great.what, great);
    const { shut } = outskirts(rule, t.levels, claimed(t)),
      waits = held(t)?.what,
      row = pitches(rule, t);
    signs.forEach((el) => {
      const n = Number(el.dataset.site);
      if (STALLS.includes(n))
        return stall(el, n, t, row, doing.get(n), n === waits);
      const level = t.levels[n],
        work = workOf(n, t.land),
        job = doing.get(n),
        closed = shut(n),
        // Some places wait for what will be built on them one day.
        soon = (!level && rule(19, work) > 10) || absent(t, n),
        can = soon ? "" : offered(t, n);
      el.hidden = soon;
      if (soon) return;
      el.className = [
        level ? "" : "empty",
        job
          ? "doing"
          : n === waits
            ? "waits"
            : can
              ? "ready"
              : closed || paused(t, n)
                ? "shut"
                : "",
        focus?.site === n ? "chosen" : "",
      ].join(" ");
      const html = `<b>${job ? icon(Hammer, 13) : n === waits ? icon(Hourglass, 12) : closed ? icon(Lock, 11) : levelAt(t, n) || "+"}</b><span>${titleOf(t, n)}${paused(t, n) ? " en descanso" : ""}</span>${job ? `<time data-until="${job.done}">${span(left(job.done))}</time>` : ""}`;
      const said = html.replace(/>[\d: dh]+<\/time>/, "") + can;
      if (el.dataset.html !== said) {
        el.dataset.html = said;
        el.innerHTML = html;
        el.setAttribute(
          "aria-label",
          `${titleOf(t, n)}${paused(t, n) ? " en descanso" : ""}, ${level ? "nivel " + levelAt(t, n) : closed ? "todavía cerrado" : "sin construir"}${n === waits ? ", con una obra en espera" : job ? "" : INVITES[can]}`,
        );
      }
    });
    toll(t);
    eaves = null;
  }
  /** The sign of a shop. An empty place only shows when it is of some use. */
  function stall(el, n, t, row, job, waits) {
    const level = t.levels[n],
      closed = row.shut.includes(n);
    el.hidden = !level && !job && !waits && !closed && !row.open.includes(n);
    if (el.hidden) return;
    const name = tradeName(t, n),
      asleep = level && t.shops[stallAt(n)] < 0,
      can = offered(t, n);
    el.className = [
      level ? "" : "empty",
      job
        ? "doing"
        : waits
          ? "waits"
          : can
            ? "ready"
            : closed || asleep
              ? "shut"
              : "",
      focus?.site === n ? "chosen" : "",
    ].join(" ");
    const html = `<b>${job ? icon(Hammer, 13) : waits ? icon(Hourglass, 12) : closed ? icon(Lock, 11) : levelAt(t, n) || "+"}</b><span>${name}</span>${job ? `<time data-until="${job.done}">${span(left(job.done))}</time>` : ""}`;
    const said = html.replace(/>[\d: dh]+<\/time>/, "") + can;
    if (el.dataset.html === said) return;
    el.dataset.html = said;
    el.innerHTML = html;
    el.setAttribute(
      "aria-label",
      `${name}, ${level ? `nivel ${levelAt(t, n)}${asleep ? ", cerrado" : ""}` : closed ? "todavía no se puede abrir" : "lugar libre"}${waits ? ", con una obra en espera" : job ? "" : INVITES[can]}`,
    );
  }
  /** The chapel has a sign when there is one, or when they ask for a plot. */
  function toll(t) {
    const up = parish.state(t),
      asked = parish.asked(t);
    bell.hidden = !up && !asked;
    if (bell.hidden) return;
    bell.className = [
      up ? "" : "empty",
      up === 1 ? "doing" : "",
      focus?.church ? "chosen" : "",
    ].join(" ");
    const until = parish.chapel(t)?.done;
    const html = `<b>${up === 1 ? icon(Hammer, 13) : up ? icon(Church, 13) : "+"}</b><span>Capilla</span>${up === 1 ? `<time data-until="${until}">${span(left(until))}</time>` : ""}`;
    if (bell.dataset.html === `${up}/${until}`) return;
    bell.dataset.html = `${up}/${until}`;
    bell.innerHTML = html;
    bell.setAttribute(
      "aria-label",
      ["Capilla, te piden una parcela", "Capilla, en obra", "Capilla"][up],
    );
  }
  /** Stands a sign on a point of the screen, whatever size it is drawn at. */
  const stand = (x, y) =>
    `translate(${(x / size.now).toFixed(1)}px,${(y / size.now).toFixed(1)}px) translate(-50%,-100%)`;
  /** Where the slips and the buttons are that go over the picture. */
  const hanging = (more) =>
    [
      ...root.querySelectorAll(
        "#r-town, #r-era, #r-score, #tabs, #tarjeta, #asa button, " + more,
      ),
    ]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width);
  const hoverNames = matchMedia("(hover: hover) and (min-width: 861px)");
  /** What hangs over the town, and how big each sign is, in pixels of the
   * screen. It is looked at once per second and not on every frame. */
  let eaves = null,
    sizes = [],
    rightEdge,
    looked = 0;
  function roofs() {
    eaves = hanging("#crown, #places, #places span");
    rightEdge =
      board.inert || sheet() ? innerWidth : board.getBoundingClientRect().left;
    sizes = [...signs].map((el) => {
      const name = hoverNames.matches && el.querySelector(".ready > span");
      return [
        el.offsetWidth * size.now,
        el.offsetHeight * size.now,
        name && name.offsetWidth * size.now,
        name && el.firstElementChild.offsetWidth * size.now,
      ];
    });
  }
  /** Whether a sign standing there would be partly behind any of them. */
  const hiddenBy = (x, y, [w, h]) =>
    eaves.some(
      (r) =>
        x + w / 2 > r.left &&
        x - w / 2 < r.right &&
        y > r.top &&
        y - h < r.bottom,
    );
  function place() {
    // While the view moves, a few times per second are enough for what is behind.
    const now = performance.now(),
      look = !eaves || now - looked > 200;
    if (!eaves) roofs();
    if (look) looked = now;
    const { levels, land } = town();
    // From afar there is only room for the levels.
    const far = plots.classList.toggle("far", world.unit < 20);
    if (!bell.hidden) {
      const [x, y] = world.screen(CHURCH[0], 3.4, CHURCH[1]);
      bell.style.transform = stand(x, y);
      if (look)
        bell.toggleAttribute(
          "data-under",
          hiddenBy(x, y, [28 * size.now, 28 * size.now]),
        );
    }
    signs.forEach((el, i) => {
      const n = Number(el.dataset.site);
      const [x, y] = world.screen(
        SITES[n][0],
        (TALL[workOf(n, land)] ?? 2) * (levels[n] ? 1 : 0.2) + 0.5,
        SITES[n][1],
      );
      el.style.transform = stand(x, y);
      if (look) el.toggleAttribute("data-under", hiddenBy(x, y, sizes[i]));
      const [, height, name, seal] = sizes[i];
      if (!name) return;
      // Up close the whole sign is centred. From afar only the seal is.
      const gap = 8 * size.now,
        reach = far ? seal / 2 + gap + name : (seal + name) / 2,
        left = x + reach + gap > rightEdge;
      el.toggleAttribute("data-left", left);
      if (far && look) {
        const center = x + (left ? -1 : 1) * (seal / 2 + gap + name / 2),
          bottom = y - height - 18 * size.now;
        el.toggleAttribute(
          "data-above",
          bottom > height && !hiddenBy(center, bottom, [name, height]),
        );
      }
    });
  }
  field.addEventListener("pointerdown", (e) => {
    if (root.hidden || e.button) return;
    if (peek) linger();
    field.setPointerCapture(e.pointerId);
    if (rig.down(e)) return void (drag = null);
    rig.stop();
    drag = { x: e.clientX, y: e.clientY, far: 0 };
  });
  field.addEventListener("pointermove", (e) => {
    if (root.hidden || rig.move(e) || !drag) return;
    const [dx, dy] = [e.clientX - drag.x, e.clientY - drag.y];
    drag.far = Math.max(drag.far, Math.hypot(dx, dy));
    if (drag.far < 6) return;
    if (rig.held) rig.drag(e.clientX, e.clientY);
    else rig.grab(e.clientX, e.clientY);
  });
  field.addEventListener("pointerup", (e) => {
    if (root.hidden || rig.up(e) || !drag) return;
    rig.drop();
    const tapped = drag.far < 6;
    drag = null;
    if (!tapped) return;
    if (peek) return goHome();
    const [x, z] = world.point(e.clientX, e.clientY);
    const hidden = [...signs]
      .filter((el) => el.hidden)
      .map((el) => Number(el.dataset.site));
    const near = PLACED.filter((n) => !hidden.includes(n))
      .map((n) => [
        n,
        Math.hypot(
          SITES[n][0] - x,
          SITES[n][1] - z - (TALL[workOf(n, town().land)] ?? 2) * 0.4,
        ) - (inCountry(n) ? 1.5 : 0),
      ])
      .sort((a, b) => a[1] - b[1])[0];
    const temple = village?.life.church,
      door = temple ? Math.hypot(temple[0] - x, temple[1] - z - 1) : 9;
    if (door < Math.min(3, near[1])) return look({ church: true });
    // Its works are touched anywhere around the town.
    if (near[1] > 1.2 && town().levels[MOAT] && inTheWay(x, z) < 0.3)
      return look({ site: MOAT });
    look(near[1] < 3 ? { site: near[0] } : null);
  });
  // As in the map: no click after the touch, or it presses the board.
  field.addEventListener("touchend", (e) => {
    if (!root.hidden && e.cancelable) e.preventDefault();
  });
  field.addEventListener("wheel", (e) => {
    if (root.hidden) return;
    if (peek) linger();
    rig.wheel(e);
  });
  root.querySelector("#places").onclick = (e) => {
    const to = e.target.closest("[data-area]")?.dataset.area;
    if (to === undefined) return;
    play();
    look(null);
    area = Number(to);
    frame();
  };
  plots.onclick = (e) => {
    const site = e.target.closest("[data-site]")?.dataset.site;
    if (site) look({ site: Number(site) });
    else if (e.target.closest("[data-church]")) look({ church: true });
  };

  // The board: whatever is chosen, or how everything goes ------------------------
  function look(what) {
    if (peek) {
      lower();
      attempt(raise);
    }
    if (
      what?.site === BARRACKS &&
      town()?.troops.some(Boolean) &&
      focus?.site !== BARRACKS
    )
      say("orden", 0.48);
    focus = what;
    if (what?.site !== undefined && tab === "pueblo") wander(areaOf(what.site));
    if (what) draft = nothing();
    if (chart) chart.followed = what?.rider;
    chart?.select(what?.cell ?? null);
    document.body.classList.toggle("boarded", !!what);
    show();
    labels();
    if (!board.inert) board.scrollTop = 0;
    const met = chart?.walkers.find((w) => w.key === what?.rider),
      at = met ? [met.x, met.y] : what?.cell;
    if (at && sheet()) uncover(...at);
    else if (!bar.hidden) return;
    else if (at) sidestep(...at);
    else if (what) makeRoom(what);
    else goBack();
  }
  /** The arrow of the board, or its key. */
  function flip() {
    if (!state?.towns.length || root.hidden || tongue.offsetParent === null)
      return;
    const before = taken();
    play();
    if (!bar.press(focus)) return look(null);
    if (bar.hidden) look(null);
    else {
      show();
      board.scrollTop = 0;
    }
    recentre(before);
  }
  arrow.onclick = flip;
  warning.onclick = () => {
    play();
    look({ urgent: true });
    board.querySelector(".back")?.focus({ preventScroll: true });
  };
  /** Puts the board on screen or away. `within` tells that the keyboard was in
   * there, so that it does not get lost. */
  function fold(within) {
    const founded = state.towns.length > 0,
      open = !founded || (!peek && bar.shows(focus));
    tongue.hidden = !founded;
    board.inert = !open;
    root.classList.toggle("folded", !open);
    const name = open ? "Esconder el panel" : "Mostrar el panel";
    arrow.setAttribute("aria-label", name);
    arrow.setAttribute("aria-expanded", open);
    arrow.dataset.tip = name + "\nCon el teclado: P";
    flag(open ? null : signal(state, matters().length));
    if (within && !open) arrow.focus({ preventScroll: true });
  }
  /** What cannot wait, on the tab of the board while it is away. */
  function flag(what) {
    warning.hidden = !what;
    if (!what) return;
    const { kind, until, count } = what,
      [label, face, tale] = {
        batalla: ["Batalla", Swords, "Hay una batalla para dirigir"],
        ataque: ["Ataque", Shield, "Viene un ataque"],
        robo: ["Robo", Flag, "Se están llevando lo tuyo"],
        aviso: ["Atender", Bell, "Hay algo para atender"],
      }[kind];
    const html = `${icon(face, 18)}<span>${label}</span>${until ? clockTag(until) : ""}${count > 1 ? `<b>${count}</b>` : ""}`;
    const key = [kind, until, count].join();
    if (warning.dataset.key === key) return;
    warning.dataset.key = key;
    warning.className = kind === "aviso" ? "" : "danger";
    warning.innerHTML = html;
    warning.setAttribute(
      "aria-label",
      `${tale}${count > 1 ? `, y ${plural(count - 1, "cosa", "cosas")} más` : ""}. Ver`,
    );
  }
  /** Moves the map just enough, if the board came over the chosen place. */
  function sidestep(x, y) {
    const [across] = chart.screen(x + 0.5, y + 0.5),
      over = across + 60 - (innerWidth - column());
    if (over <= 0) return;
    chart.x += over / chart.scale;
    chart.redraw();
  }
  /** Moves the map if the sheet hides the place that was tapped. */
  function uncover(x, y) {
    // Not where it is now: it may still be coming.
    const top = innerHeight - edges()[2] - (56 + board.offsetHeight) * size.now,
      [across, at] = chart.screen(x + 0.5, y + 0.5);
    const high = chart.inset.top;
    // The name of the town covers a corner.
    const covered = at < high + 44 * size.now && across < 170 * size.now;
    if (at < top - 24 && !covered && Math.abs(across - innerWidth / 2) < 150)
      return;
    chart.x += (across - innerWidth / 2) / chart.scale;
    chart.y += (at - (high + 24 + top) / 2) / chart.scale;
    chart.redraw();
  }
  /** Seconds that a level of a building takes. */
  const buildTime = (t, n, level) =>
    (rule(2, workOf(n, t.land), level, t.levels[HOME]) * times(BUILDING, t)) /
    pace();
  function building(n) {
    if (STALLS.includes(n)) return street.panel(town(), n);
    const t = town(),
      work = workOf(n, t.land),
      kind = kindOf(n, t.land),
      salting = n === CRAFT_PLACE && region.cured(t),
      text = WORKS[work][2],
      face = salting ? "saladero" : WORKS[work][1],
      name = titleOf(t, n),
      about = n === CRAFT_PLACE ? region.about(t) : text,
      level = t.levels[n],
      next = planned(t, n) + 1,
      need = rule(19, work),
      price = each((r) => rule(1, work, next, r)),
      job = jobs(t, "obra").find((j) => j.what === n),
      edge = EAST.includes(n) && next === 1 ? afield(t) : null,
      over = paused(t, n);
    // With the peons there are: another level asks for more of them.
    const gives = (l) => {
      const levels = t.levels.with(n, l);
      const base = yields(t, kind, l) * bonusAt(rule, t, n);
      if (!mineral(kind))
        return Math.round(Math.floor(base) * reaped(sums, t, levels));
      // Preview a paused pit with its crew back at work.
      const active = { ...t, levels, minas: { ...t.minas, [n]: [0, 0] } };
      const { share, hands, zeal: will } = sums(active);
      return (
        base *
        share *
        will *
        (1 + rule(86, hands[kind], jobsFor(rule, active, kind)))
      );
    };
    const effect = (l) => {
      if (n === HOME)
        return `Obras ${4 * Math.max(0, l - 1)} % más rápidas${rule(300, l) > rule(300, l - 1) && l > level ? " y otro lugar en las afueras" : ""}`;
      if (kind >= 0)
        return mineral(kind) && level ? "" : output(t, kind, gives(l));
      if (n === STORE)
        return `Guarda ${fmt(rule(4, l))}, esconde ${fmt(rule(5, l))}${counters(t.levels) ? `, y de oro ${fmt(rule(5, l) * rule(306, counters(t.levels)))}` : ""}`;
      if (n === HOUSES) return `Lugar para ${fmt(roomAt(rule, t, HOUSES, l))}`;
      if (n === BARRACKS)
        return `Entrena ${6 * Math.max(0, l - 1)} % más rápido`;
      if (n === TOWER)
        return `${l ? plural(Math.ceil(l / 2), "torre", "torres") : "Sin torres"}, ve a ${rule(53, 0, l)} leguas`;
      if (n === STABLE) return `Lugar para ${fmt(rule(271, l))} de cada animal`;
      if (n === POSTA)
        return `Lugar para ${plural(rule(59, 0, l), "chasqui", "chasquis")}`;
      if (n === FORGE)
        return `Lugar para ${plural(rule(250, l), "lanza", "lanzas")}`;
      if (n === PARK)
        return `Mantiene ${plural(rule(310, l), "cañón", "cañones")}`;
      if (n === HOSPITAL)
        return cares(
          rule,
          l === level ? nursed(rule, t) : l,
          pace(),
          helped(rule, t, HEALING),
        );
      if (n === MOAT) return worksAt(rule, l);
      if (n === CRAFT_PLACE) return region.gives(t, l);
      return l ? `Carretas para ${fmt(wagons(t, l))}` : "Sin carretas";
    };
    let action,
      lacking = "";
    if (held(t)?.what === n) action = works.panel(t);
    else if (next > 10) action = greats.panel(t, n);
    else if (t.levels[HOME] < need)
      action = `<p>Necesitás la comandancia en nivel ${need}.</p>${glimpse(t, n, next)}`;
    else if (edge?.shut(n))
      action = edge.next
        ? `<p>${edge.taken ? "Para trabajar otro lugar de las afueras" : "Para trabajar las afueras"} necesitás la comandancia en nivel ${edge.next}. Vos elegís cuál de los ${EAST.length}.</p><button class="quiet" data-site="${HOME}">Ver la comandancia</button>${glimpse(t, n, next)}`
        : `<p>Ya elegiste tus ${edge.taken} lugares de las afueras.</p>`;
    else {
      lacking = turn(rule, t, n) === "ya" ? short(t, price) : "";
      const takes = buildTime(t, n, next),
        soon = t.levels.map((_, site) => planned(t, site));
      action = `<div class="step"><span>Nivel ${next}${salting ? `<small>${effect(next)}</small></span>` : `</span><b>${effect(next)}</b>`}</div>
        ${n === MOAT ? `<p>${worksNext(rule, next)}</p>` : ""}
        ${glimpse(t, n, next)}
        ${
          next === level + 1
            ? pits.step(t, n, kind, {
                days: takes / 86_400,
                gives,
              })
            : ""
        }
        ${kind >= 0 ? home.asks(t, soon, soon.with(n, next)) : ""}
        ${priceTag(t, price)}
        ${works.ask(t, n, { price, takes, label: level ? "Ampliar" : "Construir" })}
        ${edge ? `<p>Te ${edge.limit - edge.taken === 1 ? "queda un lugar" : `quedan ${edge.limit - edge.taken} lugares`} para abrir en las afueras. Pensá en qué querés volcar el pueblo: en total son ${rule(300, 10)} de ${EAST.length}.</p>` : ""}
        ${reason(BUILDING, t)}${depot.bring(t, price)}`;
    }
    const recruits = n === BARRACKS && level ? [2, 3, 4] : [];
    // People come here to recruit: a level that is still to be afforded folds.
    const later =
      recruits.length && lacking
        ? `<details class="tuck upgrade" data-fold="ampliar" ${draft.ampliar ? "open" : ""}><summary>Ampliar al nivel ${next}<small>${lacking}</small></summary>${action}</details>`
        : action;
    return `<header>${tile(face, me().faction)}<div><h2>${name}${bookLink(PAGE_OF[work])}</h2><small>${level ? `Nivel ${levelAt(t, n)}. ` : ""}${about}</small></div></header>
      ${level && !over && !mineral(kind) && n !== CRAFT_PLACE ? `<div class="step"><span>Hoy${kind >= 0 && sums(t).share < 0.995 ? `<small>Con los peones completos y pagos daría ${fmt(yields(t, kind, level) * bonusAt(rule, t, n) * zeal(rule, t) * pace())}.</small>` : ""}</span><b>${effect(level)}</b></div>` : ""}
      ${pits.panel(t, n, kind, gives)}
      ${kind >= 0 && !level ? `<p class="epoca">${LYING[kind]}</p>` : ""}
      ${kind >= 0 ? settling.reason(t) + kindred(t, kind) : ""}
      ${kind >= 0 && level && !over ? home.crew(t, kind, draft.hire) : ""}
      ${(kind === FOOD || kind === HIDES) && t.dry ? `<p>Hay sequía: ${kind ? "la carne" : ""} rinde ${t.wells ? "un poco menos, gracias a los pozos" : "la mitad"}.</p>` : ""}
      ${n === SHOP && level ? market(t) : ""}
      ${n === POSTA && level ? camp.stable(t) + reason(MAIL, t) : ""}
      ${n === POSTA ? cross.guard(t.id) + sly.guests() : ""}
      ${n === STABLE ? ranch.window(t) : ""}
      ${n === FORGE && level ? forge.panel(t) + craft.panel(t) : ""}
      ${n === HOSPITAL && level ? care.panel(t) : ""}
      ${n === PARK && level ? guns.panel(t) : ""}
      ${n === MOAT ? worksPanel(rule, level) : ""}
      ${n === CRAFT_PLACE ? region.works(t) : ""}
      ${n === STORE ? region.depot(t) : ""}
      ${LINES[n] ? ongoing.line(t, LINES[n]) : ""}
      ${job ? `<div class="line">${icon(Hammer, 16)}<span>En obra</span>${works.halt(t, job)}${workTag(job.done)}</div>${works.sure(t, job)}` : ""}
      ${t.espera?.why && t.espera.what === n ? works.panel(t) : ""}
      ${next > 10 && held(t)?.what !== n ? "" : greats.over(t, n)}
      ${later}
      ${recruits.length ? reason(TRAINING, t) : ""}
      ${n === BARRACKS && level ? `<div class="step levy"><span>Hombres para reclutar<small>De 18 a 49 años. Ya hay ${home.serving(t)}.</small></span><b>${fmt(recruitable(rule, t, 2))}</b></div>${force.panel(t)}${ranksOf.doctrine()}${ranksOf.haul(t)}` : ""}
      ${n === BARRACKS && level && hasBegun() ? "<h3>De línea</h3><p>Los lanceros van a caballo. Solos, igual que los jinetes, no cierran el cerco de una ciudad histórica ni la asaltan.</p>" : ""}
      ${recruits.map((k) => recruit(t, k)).join("")}
      ${n === BARRACKS && level ? levies(t) : ""}
      ${n === BARRACKS && level ? cavalry.school(t) : ""}
      ${n === BARRACKS && level ? conscription(t) : ""}
      ${n === BARRACKS ? dismissal(t) : ""}
      ${n === HOME ? openings(rule, level, { ...NAMES, works: NAMES.works.with(workOf(CRAFT_PLACE), absent(t, CRAFT_PLACE) ? undefined : region.craft(t)) }) : ""}
      ${n === HOME ? settling.brief(t) : ""}
      ${n === HOME ? allies.door() : ""}
      ${n === HOME && !t.city ? `<form data-form="nombrar" class="inline"><input name="name" maxlength="24" minlength="2" required value="${safe(draft.name ?? t.name)}" aria-label="Nombre del pueblo"><button>Renombrar</button></form>` : ""}`;
  }
  /** What of the outskirts is taken, and what is still shut. */
  const afield = (t) => outskirts(rule, t.levels, claimed(t));
  /** The form to send soldiers back to the plough. */
  const dismissal = (t) =>
    sum(t.troops.slice(0, 3))
      ? `<form data-form="licenciar" class="army dismiss"><h3>Licenciar</h3><p>Vuelven a trabajar en el pueblo. Dejan de cobrar, y los jinetes dejan su caballo en el pueblo. Lo que costó entrenarlos no se recupera.</p>${muster(t)}${fame.bound(t)}<button class="go" ${sum(going(t).troops) ? "" : "disabled"}>Licenciar</button></form>`
      : "";
  /** How many works of a kind there are, and what they give together. */
  function kindred(t, kind) {
    const places = placesOf(kind, t.land).length,
      up = built(kind, t.land, t.levels).length,
      { many } = KINDS[kind],
      over = placesOf(kind, t.land).filter((n) => paused(t, n)).length;
    if (places < 2) return "";
    const all =
      up > 1
        ? `<div class="step"><span>Tus ${up} ${many}</span><b>${output(
            t,
            kind,
            over < up
              ? Math.round(
                  mineral(kind)
                    ? sums(t).gross[kind]
                    : together(kind, t.land, t.levels, (l, at) =>
                        Math.floor(yields(t, kind, l) * bonusAt(rule, t, at)),
                      ) * reaped(sums, t),
                )
              : 0,
          )}</b></div>`
        : "";
    return `${all}<p>${
      up === places
        ? `Ya ocupaste los ${places} lugares que da esta tierra.`
        : `En esta tierra entran ${places} ${many}. ${up ? `Tenés ${up}.` : "Todavía no hay."}`
    }${over ? ` ${over === 1 ? "Una está en descanso" : `${over} están en descanso`}.` : ""}</p>`;
  }
  /** Whom a kind of soldier is good against, and whom it should avoid. */
  const matchup = (k) => {
    const prey = { 2: 4, 3: 2, 4: 3 }[k],
      fear = { 2: 3, 3: 4, 4: 2 }[k],
      times = rule(77, k, prey),
      them = `a los ${TROOPS[prey].toLowerCase()}`;
    return `<p class="versus">${
      times === 1
        ? `Les gana ${them}: llega rápido y los voltea.`
        : `Les gana ${them}: les pega ${Number.isInteger(times) ? (["", "", "el doble", "el triple"][times] ?? `${times} veces más`) : `un ${Math.round((times - 1) * 100)} % más`}.`
    } Pierde con los ${TROOPS[fear].toLowerCase()}.</p>`;
  };
  /** What training one takes in a town, and how many there could be. */
  function training(t, k) {
    const whole = priceOf(rule, k, me().faction, t);
    return {
      max: region.most(
        t,
        whole,
        needsOf(t, k),
        Math.min(
          50,
          recruitable(rule, t, armOf(k)),
          spareRanks(state),
          rule(676, k) ? herdOf(t).horses : 50,
        ),
      ),
      price: cheaper(t, k, whole),
      // Each one that was recovered saves the gold of a common rifleman.
      rifles: k === 3 ? (state.cruce?.rifles ?? 0) : 0,
      seconds:
        (rule(674, k, t.levels[BARRACKS]) *
          (1 - state.boosts[4]) *
          drilled(t) *
          times(TRAINING, t)) /
        pace(),
    };
  }
  /** The unit of the land, and the militia. */
  function levies(t) {
    if (!hasBegun()) return "";
    const [home, ...militia] = ranksOf.offered(land(t.x, t.y)),
      card = (k) =>
        ranksOf.card(t, k, {
          ...training(t, k),
          level: t.levels[BARRACKS],
          outfit: (count) => outfitted(t, k, count),
          ranks: spareRanks(state),
          value: clamp(draft["n" + k] ?? 1, 1, 50),
        });
    const own = home > 22;
    return `${own ? `<h3>De esta tierra</h3><p>Solo se reclutan en los pueblos de ${provinces[land(t.x, t.y)]} y su región, sea cual sea tu facción.</p>${card(home)}` : ""}
      <h3>Milicia</h3><p>Barata y sin sueldo. Pelea suelta: cuida bien tu pueblo, pero sola no gana una batalla formal.</p>${(own ? militia : [home, ...militia]).map(card).join("")}`;
  }
  function recruit(t, k) {
    const need = rule(10, k),
      level = t.levels[BARRACKS],
      label = hasBegun() ? TROOPS[k] : unitName(k, me().faction);
    if (level < need)
      return `<section class="recruit off">${tile(FACES[k], me().faction)}<div><h3>${label}</h3><small>Con el cuartel en nivel ${need}</small></div>${matchup(k)}</section>`;
    const { max, price, rifles, seconds } = training(t, k);
    const count = clamp(draft["n" + k] ?? 1, 1, 50);
    return `<section class="recruit">${tile(FACES[k], me().faction)}<div><h3>${label}</h3><small>${span(seconds)} cada uno</small></div>
      ${matchup(k)}
      ${priceTag(t, price)}
      ${rifles ? `<p>Tenés ${plural(rifles, "fusil recuperado", "fusiles recuperados")}. Con cada uno reclutás un fusilero sin pagar el oro.</p>` : ""}
      ${k === RIDER ? `<div data-mounts>${ranch.mounts(t, count)}</div>` : ""}
      <div class="count">${less}<input type="number" name="n${k}" min="1" max="50" value="${count}" aria-label="Cantidad de ${TROOPS[k].toLowerCase()}">${more}<button data-max="${k}" data-n="${max}">Máx. ${max}</button><button class="go" data-do="train" data-k="${k}" ${spareRanks(state) ? "" : "disabled"}>Reclutar</button></div>
      <p class="why" data-outfit="${k}">${outfitted(t, k, count)}</p>
      <p class="why" data-toll="${k}">${levying(t, k, count)}</p></section>`;
  }
  /** What a great city takes off each kind of soldier, if it is close. */
  const discount = (t, k) => lessFor(rule, t, k);
  const cheaper = (t, k, price) =>
    price.map((v) => Math.ceil(v * (1 - discount(t, k)) - 1e-6));
  /** What the rules ask for to dress and arm one of them. */
  const needsOf = (t, k, dressed) => ({
    cloth: dressed ? 0 : rule(682, k),
    imports: rule(636, k),
    less: discount(t, k),
    // Those brought back from the road are for new ones.
    rifles: (!dressed && k === 3 && state.cruce?.rifles) || 0,
  });
  const outfitted = (t, k, count, dressed) =>
    region.terms(t, priceOf(rule, k, me().faction, t), {
      ...needsOf(t, k, dressed),
      count,
    });
  const levying = (t, k, count) =>
    force.full() ||
    (recruitable(rule, t, armOf(k))
      ? home.toll(
          t,
          k,
          Math.min(count, recruitable(rule, t, armOf(k)), spareRanks(state)),
        )
      : home.nobody(t));
  const levied = () => clamp(draft.leva ?? 1, 1, 50);
  /** The boys, only when there are no men left. */
  const conscription = (t) => {
    const whole = priceOf(rule, 2, me().faction, t),
      price = cheaper(t, 2, whole);
    return home.lastResort(t, {
      afford: region.most(t, whole, needsOf(t, 2), 50),
      count: levied(),
      least: state.leva,
      places: spareRanks(state),
      price: priceTag(t, price),
      sure: draft.sure === t.id,
      time: span(
        (rule(9, 2, t.levels[BARRACKS]) *
          rule(129) *
          (1 - state.boosts[4]) *
          drilled(t) *
          times(TRAINING, t)) /
          pace(),
      ),
    });
  };
  const options = (chosen) =>
    wares
      .map(
        (r, i) =>
          `<option value="${i}" ${i === chosen ? "selected" : ""}>${r}</option>`,
      )
      .join("");
  /** The same with what comes from other regions, and with horses and mules,
   * which only change hands among people. */
  const dealt = (chosen) =>
    `${options(chosen)}${state.metropolis ? WARE_KINDS.map((k, n) => `<option value="${k}" ${k === chosen ? "selected" : ""}>${WARE_NAMES[n]}</option>`).join("") : ""}${BEASTS.map(({ name }, k) => `<option value="${HORSE + k}" ${HORSE + k === chosen ? "selected" : ""}>${name}</option>`).join("")}`;
  /** What is done at the market, one thing at a time. */
  function market(t) {
    const level = t.levels[SHOP],
      waiting = within(offers(), t),
      carts = room(rule, t, SHOP),
      at =
        draft.counter ??
        (waiting.some((o) => o.to === t.id) ? "tratos" : "cambiar");
    const body = {
      cambiar: () => trade(t),
      mandar: () => shipping(t),
      tratos: () => haggle(t, waiting),
      ciudades: () => lonja.summary(t) + trades.summary(t),
    }[at]();
    return `${carts < wagons(t) ? `<div class="step"><span>En las libres entran</span><b>${fmt(carts)}</b></div>` : ""}
      <section class="counter"><div role="group" aria-label="Qué hacer en el mercado">${[
        ["cambiar", "Cambiar"],
        ["mandar", "Mandar"],
        ["tratos", "Tratos"],
        ["ciudades", "Ciudades"],
      ]
        .map(
          ([id, label]) =>
            `<button data-counter="${id}" aria-pressed="${id === at}">${label}${id === "tratos" && waiting.length ? `<b>${waiting.length}</b>` : ""}</button>`,
        )
        .join("")}</div>${body}</section>`;
  }
  /** What the pulpería gives for each unit these days. */
  const change = (t) => turmoil.rate(t, bettered(t, rate(t)));
  /** A great city close by betters it, but never up to what is given. */
  const bettered = (t, usual) =>
    Math.max(
      usual,
      Math.min(rule(652, 2), usual * (1 + helped(rule, t, CHANGE))),
    );
  const rate = (t) =>
    rule(
      308,
      rule(
        81,
        t.levels[SHOP],
        state.era ? dayOf(state.era, now(), pace()) : 0,
        customs(state.restaurador, me().faction),
      ),
      working({ shops: [], ...t }, EMPORIUM),
    );
  /** What is in the form. Nobody chooses the goods but whoever plays. */
  const swapping = () => ({
    amount: draft.amount ?? 100,
    give: draft.give,
    take: draft.take,
  });
  const swapped = (t) => {
    const { amount, give, take } = swapping();
    return swap({
      amount,
      give,
      take,
      has: give === undefined ? 0 : has(t, give),
      rate: change(t),
      space: take === undefined ? 0 : cap(t) - has(t, take),
    });
  };
  function trade(t) {
    const side = customs(state.restaurador, me().faction),
      rate = change(t),
      { amount, give, take } = swapping(),
      { said, stop } = swapped(t),
      face = (r) => tile(GOODS[r]),
      top =
        give === undefined
          ? 0
          : most({
              has: has(t, give),
              rate,
              space: take === undefined ? Infinity : cap(t) - has(t, take),
            });
    return `<form data-form="cambiar" class="swap">
      ${goods(wares, give, { name: "give", title: "Das", face })}
      ${goods(wares, take, { name: "take", title: `Recibís <small>${Math.floor(rate * 100)} por cada 100</small>`, face, except: give })}
      <div class="count"><button type="button" data-step="-50" aria-label="50 menos">−</button><input name="amount" type="number" min="1" max="${Math.floor(cap(t))}" value="${amount}" aria-label="Cantidad"><button type="button" data-step="50" aria-label="50 más">+</button><button type="button" data-amount="${top}" ${give === undefined ? "disabled" : ""}>Máx.${give === undefined ? "" : ` ${fmt(top)}`}</button></div>
      <p class="why" data-check="cambiar">${stop}</p><button class="go" data-words="cambiar" ${stop ? "disabled" : ""}>${said}</button></form>${reason(SHOPPING)}${side ? `<p class="epoca">${side === 1 ? "La aduana es de tu facción: te dan un 15 % más." : `La aduana es de ${THEM[state.restaurador.faction]}: te dan un 15 % menos.`}</p>` : ""}`;
  }
  /** Sends goods to another settlement of the same person. */
  function shipping(t) {
    const others = state.towns.filter((o) => o.id !== t.id);
    if (!others.length)
      return "<p>Cuando tengas otro pueblo, desde acá le mandás lo que te sobre.</p>";
    const to = others.find((o) => o.id === draft.sto) ?? others[0];
    return `<form data-form="enviar" class="army"><select name="sto" aria-label="A qué pueblo">${others
      .map(
        (o) =>
          `<option value="${o.id}" ${o === to ? "selected" : ""}>A ${safe(o.name)}</option>`,
      )
      .join("")}</select>${cargo(t, to.x, to.y)}</form>${convoys(t)}`;
  }
  /** Loads that leave a town on their own, while both are still mine. */
  const convoysOf = (t) =>
    (state.convoys ?? []).filter(
      (c) => c.town === t.id && state.towns.some((o) => o.id === c.target),
    );
  function convoys(t) {
    const all = convoysOf(t);
    return all.length
      ? `<h3>Envíos programados</h3>${all
          .map((c) => {
            const last = shortfall(c);
            return `<div class="line pledge"><span>${safe(state.towns.find((o) => o.id === c.target)?.name ?? "un pueblo que ya no es tuyo")}: ${c.loot
              .flatMap((n, r) => (n ? [amountOf(r, n)] : []))
              .join(
                ", ",
              )}<small>${rhythm(c.every, c.at)}. Sale en ${clockTag(c.at)}</small>${c.escolta ? `<small>Escolta de ${c.escolta.reduce((a, b) => a + b, 0)}</small>` : ""}${c.way?.via ? `<small>Pasa por ${safe(c.way.via.map(([x, y]) => stopAt(x, y, old())?.[3] ?? nameOf(x, y)).join(" y por "))}</small>` : ""}${last ? `<small class="why">${last}</small>` : ""}</span><button class="quiet" data-suspend="${c.id}">Cancelar</button></div>`;
          })
          .join("")}`
      : "";
  }
  /** Rows to choose what goes in the carts, and the button. */
  function cargo(t, x, y) {
    const stop = overload(t),
      seconds = travel([0], x, y),
      every = draft.every ?? 0;
    // Animals are sent one time after another, and only if there are any.
    const kinds = [
      ...wares.map((name, i) => [name, i]),
      ...BEASTS.map(({ name }, k) => [name, HORSE + k]).filter(
        ([, i]) => !every && has(t, i),
      ),
      ...WARE_NAMES.map((name, k) => [name, FIRST_WARE + k]).filter(
        ([, i]) => has(t, i) >= 1,
      ),
    ];
    return `${kinds
      .map(
        ([r, i]) =>
          `<label>${tile(DEALT[i])}<span>${r}</span><input type="number" name="g${i}" min="0" value="${draft.goods[i]}"><button type="button" data-fill="${i}">de ${fmt(has(t, i))}</button></label>`,
      )
      .join(
        "",
      )}${cross.escort(t, "envio")}<div class="again"><span>Cuándo</span><select name="every" aria-label="Cuándo mandar">${EVERY.map(
      (n) =>
        `<option value="${n}" ${n === every ? "selected" : ""}>${n === DAILY ? "Cada día" : n ? rhythm(n) : "Ahora, una vez"}</option>`,
    ).join(
      "",
    )}</select>${every === DAILY ? `<input type="time" name="clock" required aria-label="A qué hora" value="${safe((draft.clock ??= clockOf(now())))}">` : ""}</div>
      ${every ? `<p>${every === DAILY ? "" : "La primera sale ahora. "}Siguen saliendo aunque cierres el juego. Llevan hasta lo que elegiste: menos si falta o si allá no entra, y nunca lo que tu gente necesita para comer.</p>` : ""}
      ${camp.passage(true)}<p class="why" data-check="enviar">${stop}</p>
      <button class="go" ${stop ? "disabled" : ""}>${every ? "Programar" : "Mandar"} <small>${span(seconds)}${every ? " de viaje" : ""}</small></button>`;
  }
  /** What was chosen, goods and animals apart. */
  const chosenLoad = () => {
    const generos = draft.goods.slice(FIRST_WARE);
    return {
      goods: draft.goods.slice(0, HORSE),
      horses: draft.goods[HORSE],
      mules: draft.goods[MULE],
      ...(sum(generos) && { generos }),
    };
  };
  /** All that goes in the carts: the animals walk. */
  const inCarts = () => draft.goods.map((n, kind) => (isBeast(kind) ? 0 : n));
  const overload = (t) =>
    sum(draft.every ? inCarts() : draft.goods)
      ? draft.every
        ? draft.every === DAILY && !nextTime(draft.clock ?? "", now())
          ? "Elegí a qué hora."
          : arranging({
              goods: inCarts(),
              most: wagons(t),
              already: convoysOf(t).length,
            })
        : BEASTS.map(({ many }, k) =>
            draft.goods[HORSE + k] > has(t, HORSE + k)
              ? `Tenés ${fmt(has(t, HORSE + k))} ${many}.`
              : "",
          ).find(Boolean) ||
          loading({
            goods: inCarts(),
            has: holding(t),
            carts: room(rule, t, SHOP),
            fleet: wagons(t),
          })
      : `Elegí qué mandar. En las carretas entran ${fmt(room(rule, t, SHOP))}.`;
  /** Offers of other people, my own and the form to make one. */
  function haggle(t, waiting) {
    const level = t.levels[SHOP];
    if (level < OPENS)
      return `<p>Con el mercado en nivel ${OPENS} hacés tratos con los pueblos que tengas cerca. Con los de tu facción, desde el doble de lejos, y podés ofrecerles solo a ellos.</p>`;
    const mine = offers().filter((o) => o.mine && o.town === t.id);
    const others = state.towns.filter(
      (o) => o !== t && within(offers(), o).some((d) => !waiting.includes(d)),
    );
    return `${waiting.length ? waiting.map((o) => bid(t, o)).join("") : "<p>Nadie de por acá ofrece nada por ahora. Podés empezar vos.</p>"}
      ${others.length ? `<p>También hay tratos a mano desde ${others.map((o) => safe(o.name)).join(", ")}.</p>` : ""}
      ${mine.length ? `<h3>Lo que ofrecés</h3>${mine.map(pledge).join("")}` : ""}
      ${proposal(t)}`;
  }
  const only = (good, amount) => DEALT.map((_, r) => (r === good ? amount : 0));
  /** An offer that this town can take. */
  function bid(t, o) {
    const { stop, note } = taking({
      offer: o,
      has: holding(t),
      carts: room(rule, t, SHOP),
      fleet: wagons(t),
      space: cap(t) - has(t, o.give),
    });
    return `<div class="offer"><h3>${safe(o.name)}</h3>
      <small>De ${safe(o.user)}, ${civs[o.faction][0]}. ${o.to === t.id ? "Te lo propone a vos." : o.to === KIN ? "Es solo para tu facción." : ""}</small>
      <div class="swapped"><div><small>Recibís</small>${loot(only(o.give, o.given))}</div><div><small>Das</small>${priceTag(t, only(o.ask, o.asked))}</div></div>
      <small>${isBeast(o.give) ? "Tardan" : "Las carretas tardan"} ${span(drive(o))}. Vence en ${clockTag(o.until)}</small>
      ${stop || note ? `<p class="why">${stop || note}</p>` : ""}
      ${cross.escort(t, "trato" + o.id)}
      <button class="go" data-accept="${o.id}" ${stop ? "disabled" : ""}>Aceptar</button>
      ${o.x === null ? "<small>Todavía no sabés dónde queda. Van con sus baqueanos.</small>" : `<button class="quiet" data-go="${o.x},${o.y}">Ver en el mapa</button>`}</div>`;
  }
  const pledge = (o) =>
    `<div class="line pledge"><span>${amountOf(o.give, o.given)} por ${amountOf(o.ask, o.asked)}<small>${o.to === KIN ? "Solo para tu facción" : o.to ? `Para ${safe(country.towns.find((c) => c[0] === o.to)?.[5] ?? "un pueblo")}` : "Para cualquiera"}. Vence en ${clockTag(o.until)}</small></span><button class="quiet" data-withdraw="${o.id}">Retirar</button></div>`;
  /** Everybody this town can deal with. With animals they are many more. */
  const nearby = (t, herd) =>
    partners(
      rule,
      t,
      country.towns
        .filter((o) => o[6] && !state.towns.some((m) => m.id === o[0]))
        .map(([id, x, y, , faction, name, user]) => ({
          id,
          x,
          y,
          faction,
          name,
          user,
        })),
      me().faction,
      herd,
    );
  /** What is being offered. It starts with what the town has most and least of. */
  function terms(t) {
    const order = each((r) => r).sort((a, b) => has(t, b) - has(t, a));
    const give = (draft.ogive ??= order[0]),
      ask = (draft.oask ??= order.at(-1)),
      herd = isBeast(give) || isBeast(ask),
      rare = herd || isWare(give) || isWare(ask);
    // With animals it starts with one, for what it is worth.
    const given =
      draft.ogiven ??
      (herd
        ? isBeast(give)
          ? 1
          : Math.ceil(worth(ask) / worth(give))
        : rare
          ? Math.ceil(200 / worth(give))
          : 100);
    const fair = Math.max(1, Math.round((given * worth(give)) / worth(ask)));
    return { give, given, ask, asked: draft.oasked ?? (rare ? fair : 100) };
  }
  /** What one of anything counts as in a deal. */
  const worth = (kind) =>
    isWare(kind) ? dealWorth(rule, wareIn(kind)) : rule(331, kind);
  /** The animal that a town has the most of. */
  const finest = (t) => (has(t, HORSE) > has(t, MULE) ? HORSE : MULE);
  const objection = (t) => {
    const deal = terms(t);
    return haggling({
      ...deal,
      has: holding(t),
      carts: room(rule, t, SHOP),
      fleet: wagons(t),
      most: rule(50),
      worth,
    });
  };
  function proposal(t) {
    const { give, given, ask, asked } = terms(t),
      herd = isBeast(give) || isBeast(ask),
      bales = [give, ask].filter(isWare),
      near = nearby(t, herd || bales.length > 0),
      to = near.find((o) => o.id === draft.oto),
      kin = draft.oto === KIN,
      [friends, others] = circles(near, me().faction, draft.oto),
      stop = objection(t);
    const group = (label, towns) =>
      towns.length
        ? `<optgroup label="${label}">${towns
            .map(
              (o) =>
                `<option value="${o.id}" ${o === to ? "selected" : ""}>${safe(o.name)}, de ${safe(o.user)}</option>`,
            )
            .join("")}</optgroup>`
        : "";
    const farther = `podés tratar con pueblos ${rule(332) === 3 ? "tres" : fmt(rule(332))} veces más lejos`;
    return `<form data-form="ofrecer" class="swap haggle"><h3>Proponer un trato</h3>
      <span>Das</span><input name="ogiven" type="number" min="1" value="${given}" aria-label="Cuánto das"><select name="ogive" aria-label="Qué das">${dealt(give)}</select>
      <span>Pedís</span><input name="oasked" type="number" min="1" value="${asked}" aria-label="Cuánto pedís"><select name="oask" aria-label="Qué pedís">${dealt(ask)}</select>
      ${cross.escort(t, "oferta")}
      <span>A</span><select name="oto" class="wide" aria-label="A quién"><option value="0">Cualquiera que esté cerca</option><option value="${KIN}" ${kin ? "selected" : ""}>Solo tu facción</option>${group("De tu facción", friends)}${group("De otras facciones", others)}</select>
      ${kin && !friends.length ? "<p>Por ahora no conocés a nadie de tu facción a mano. Podés ofrecer igual.</p>" : ""}
      ${bales.length ? `<p>${bales.map((k) => `Uno de ${WARE_NAMES[wareIn(k)].toLowerCase()} cuenta como ${worth(k)}`).join(". ")}.</p>` : ""}
      <p>${herd ? `Un caballo cuenta como ${rule(331, HORSE)} y una mula como ${rule(331, MULE)}. Van caminando.` : bales.length ? `Los géneros van en las carretas, y ${farther}.` : `Con caballos${state.metropolis ? ", mulas o géneros" : " o mulas"} ${farther}.`}</p>
      <p class="why" data-check="ofrecer">${stop}</p>
      <button class="go" ${stop ? "disabled" : ""}>Proponer ${to ? `<small>${span(travel([0], to.x, to.y))} de carreta</small>` : ""}</button>
      <p>${to ? `${safe(to.name)} tiene que tener un mercado en nivel ${OPENS}. ` : kin ? `La ven solo los de tu facción con mercado en nivel ${OPENS}. ` : ""}${isBeast(give) ? "Los animales quedan apartados" : "Lo que das sale del galpón y queda en las carretas"} hasta ${long(2)}. Si nadie acepta, ${isBeast(give) ? "vuelven" : "vuelve"}.</p></form>`;
  }
  /** Checks again what is being typed, without drawing the form again. */
  function verify() {
    for (const said of board.querySelectorAll("[data-toll]")) {
      const k = Number(said.dataset.toll),
        text = levying(town(), k, clamp(draft["n" + k] || 1, 1, 50));
      if (said.dataset.said === text) continue;
      said.dataset.said = text;
      said.innerHTML = text;
    }
    for (const said of board.querySelectorAll("[data-outfit]")) {
      const k = Number(said.dataset.outfit),
        count = clamp(draft["n" + (k === CANNON ? 8 : k)] || 1, 1, 50),
        text = outfitted(town(), k, count, k === CANNON);
      if (said.textContent !== text) said.textContent = text;
    }
    const mounts = board.querySelector("[data-mounts]");
    if (mounts)
      mounts.innerHTML = ranch.mounts(
        town(),
        clamp(draft["n" + RIDER] || 1, 1, 50),
      );
    const levy = board.querySelector("[data-levy]");
    if (levy)
      levy.innerHTML = home.toll(
        town(),
        2,
        Math.min(levied(), callable(town()), spareRanks(state)),
        true,
      );
    for (const said of board.querySelectorAll("[data-words]")) {
      const text = dealing(said.dataset.words);
      if (said.dataset.said === text) continue;
      said.dataset.said = text;
      said.innerHTML = text;
    }
    // A city may have more than one thing to send to.
    for (const said of board.querySelectorAll("[data-check]")) recheck(said);
  }
  /** The words of a button that says what is about to be changed. */
  const dealing = (kind) =>
    kind === "cambiar"
      ? swapped(town()).said
      : (kind === "feriar" ? turmoil : trades).deal(rule(14, ...focus.cell));
  function recheck(said) {
    const { check } = said.dataset,
      stop =
        check === "enviar"
          ? overload(town())
          : check === "cambiar"
            ? swapped(town()).stop
            : check === "ofrecer"
              ? objection(town())
              : check === "lonja"
                ? lonja.check(rule(14, ...focus.cell))
                : check === "socorrer" || check === "feriar"
                  ? turmoil.check(check, rule(14, ...focus.cell))
                  : /^(comerciar|arrear|acopiar)$/.test(check)
                    ? trades.check(check, rule(14, ...focus.cell))
                    : check === "faena"
                      ? lodes.check(focus.cell)
                      : camp.check(check, focus.cell);
    if (said.textContent !== stop) said.textContent = stop;
    said.closest("form").querySelector(".go").disabled = !!stop;
  }

  const head = (face, skin, title, text, user, page) =>
    `<header>${face ? decorated(user, tile(face, skin)) : ""}<div><h2>${safe(title)}${page ? bookLink(page) : ""}</h2><small>${text}</small></div></header>`;
  const where = (x, y) =>
    provinces[land(x, y)]
      ? `${provinces[land(x, y)]}. ${terrain(x, y)}.`
      : "Fuera del mapa.";
  /** A place in words: its name, or at least the province. */
  const nameOf = (x, y) =>
    safe(
      [...state.towns, ...(state.posts ?? [])].find(
        (o) => o.x === x && o.y === y,
      )?.name ??
        country.towns.find((o) => o[1] === x && o[2] === y)?.[5] ??
        (country.posts ?? []).find((o) => o[2] === x && o[3] === y)?.[5] ??
        `un lugar de ${provinces[land(x, y)] || "la costa"}`,
    );
  /** Every place with a name that this caudillo knows, their own first, and who
   * has it: what is not on their map is not here either. */
  const known = () => [
    ...[...state.towns, ...(state.posts ?? [])].map(({ x, y, name }) => ({
      x,
      y,
      name,
      faction: me().faction,
      user: accounts.player.user,
    })),
    // The country also brings their own towns, which are already above.
    ...country.towns
      .filter(([id]) => !state.towns.some((t) => t.id === id))
      .map(([, x, y, city, faction, name, user]) => ({
        x,
        y,
        city,
        faction,
        name,
        user,
      }))
      .sort((a, b) => !!b.city - !!a.city),
    ...(country.posts ?? []).map(([, , x, y, faction, name, user]) => ({
      x,
      y,
      faction,
      name,
      user,
    })),
    ...parish.marks(),
    ...landmarks(pacts.started()),
    ...provinces.flatMap((name, p) => {
      const at = name && chart.centres[p]?.map(Math.floor);
      return at ? [{ name, x: at[0], y: at[1], wide: true }] : [];
    }),
  ];
  /** Several things to do at a place, one at a time. */
  function choices(options) {
    const at = options.find(([id]) => id === draft.counter) ?? options[0];
    return `<section class="counter"><div role="group" aria-label="Qué hacer acá">${options
      .map(
        ([id, label]) =>
          `<button data-counter="${id}" aria-pressed="${id === at[0]}">${label}</button>`,
      )
      .join("")}</div>${at[2]()}</section>`;
  }
  /** What is sent to a town of their own side. With somebody camping around it,
   * it may go for them instead. */
  function relieved(id, way, label, send) {
    if (!siege.held(id)) return send();
    const [, x, y] = country.towns.find((t) => t[0] === id) ?? [];
    const { x: a = x, y: b = y } = state.towns.find((t) => t.id === id) ?? {};
    return choices([
      [way, label, send],
      ["cerco", "Atacar el cerco", () => army(a, b, "ataque")],
    ]);
  }
  /** What the rules are told of the land: 1 until the revision, and then 0. */
  const old = () => Number(!pacts.started());
  const lookout = (x, y) => [
    "mangrullo",
    "Mangrullo",
    () => camp.raise(MANGRULLO, x, y),
  ];
  const barrier = (x, y) => [
    ...(pacts.started() && rule(600, x, y)
      ? [["guardia", "Guardia", () => camp.raise(GUARDIA, x, y)]]
      : []),
    ...(rule(58, x, y) || (pacts.started() && rule(600, x, y))
      ? [["puesto", "Puesto", () => camp.raise(PUESTO, x, y)]]
      : []),
  ];
  const scouting = (x, y) => ["chasqui", "Chasqui", () => camp.scout(x, y)];
  /** Nobody of mine is looking at this place. */
  const misty = (x, y) => country.sight && !clear(country.sight, x, y);

  const letter = (user, faction) =>
    talk.on
      ? `<button class="write" data-letter="${safe(user)}" data-faction="${faction}">Escribirle a ${safe(user)}</button>`
      : "";
  function cell([x, y]) {
    const own = (state.posts ?? []).find((p) => p.x === x && p.y === y);
    if (own) return own.kind === CAMP ? lodes.working(own) : camp.mine(own);
    const post = (country.posts ?? []).find((p) => p[2] === x && p[3] === y);
    if (post) {
      const [id, kind, , , faction, name, user, at, fee, shut] = post;
      const seen = { id, kind, x, y, faction, name, user, at, fee, shut };
      return kind === CAMP ? lodes.theirs(seen) : camp.theirs(seen);
    }
    const vein = state.towns.length ? lodes.at(x, y) : null;
    if (vein) return lodes.place(vein);
    const mine = state.towns.find((t) => t.x === x && t.y === y),
      other = country.towns.find((t) => t[1] === x && t[2] === y),
      p = land(x, y),
      level = other ? 0 : rule(15, x, y, old()),
      wiped =
        rule(15, x, y, old()) > 0 &&
        country.cleared.some(([a, b]) => a === x && b === y);
    if (other || mine) {
      const seen = other ?? [
          mine.id,
          x,
          y,
          mine.city,
          me().faction,
          mine.name,
          accounts.player.user,
        ],
        great = lonja.great(seen[3]);
      // Nobody rules a great city, whatever somebody remembers of it.
      const [id, , , city, faction, name, user, , sheltered, at = 0] =
        great && other ? [...seen.slice(0, 4), -1, seen[5], ""] : seen;
      const empire = p >= 24;
      const owner = mine
        ? "Es tuyo."
        : at < 0
          ? "No sabés quién la gobierna."
          : user
            ? `De ${safe(user)}, ${civs[faction][0]}.`
            : empire
              ? "Del Imperio del Brasil."
              : great
                ? "Es una metrópoli."
                : siege.orphan(id, city) ||
                  "Sin caudillo que la gobierne. Para tomarla tenés que vencer a su guarnición. Podés mandar la tropa sin tu caudillo.";
      const info =
        (mine ? `<p>Tierra: ${describe(mine.land)}.</p>` : "") +
        (mine?.region ? region.native(mine) : "") +
        (at < 0
          ? '<p class="seen">Nadie tuyo pasó cerca todavía. Mandá un chasqui para saber cómo está.</p>'
          : at && !mine
            ? camp.stale(at)
            : "") +
        (city
          ? turmoil.card(city, !!mine) +
            lonja.card(city) +
            trades.card(city) +
            (great
              ? `<div class="step"><span>Fundada en</span><b>${FOUNDED[city]}</b></div>`
              : cityInfo(city, user || mine) + (mine ? "" : siege.how(city))) +
            parish.influence(city)
          : "") +
        (mine || at < 0
          ? ""
          : parish.sacred(id, user && !pacts.bond(user, faction))) +
        siege.card(id);
      const title = mine?.name ?? name;
      const top =
        head(
          city ? "comandancia" : "casa",
          faction >= 0 ? faction : empire ? 10 : 11,
          title,
          `${owner} ${where(x, y)}`,
          user,
          city ? "ciudades" : mine ? "" : "atacar",
        ) +
        merit(user) +
        (mine ? "" : pacts.brand(user));
      const note = user && !mine ? letter(user, faction) : "";
      const dealer =
        user &&
        !mine &&
        [town(), ...state.towns].find(
          (t) =>
            t.levels[SHOP] >= OPENS &&
            distance(t, { x, y }) <=
              reach(rule, t, faction === me().faction, true),
        );
      // From so far there are only animals to deal with.
      const herd =
        dealer &&
        distance(dealer, { x, y }) >
          reach(rule, dealer, faction === me().faction);
      const barter = dealer
        ? `<button class="write" data-barter="${dealer.id}" data-to="${id}" ${herd ? "data-herd" : ""}>${herd ? `Comerciar ${state.metropolis ? "animales o géneros" : "caballos o mulas"}` : "Proponerle un trato"}</button>`
        : "";
      if (mine)
        return `${top}${info}${id === town().id ? '<button class="go" data-tab="pueblo">Ver el pueblo</button>' : `<button class="go" data-visit="${id}">Ir a ${safe(title)}</button>${road(x, y)}${relieved(id, "refuerzo", "Mandar tropa", () => army(x, y, "refuerzo"))}${carts(x, y)}`}`;
      // Whoever rules a place may be somebody that nobody here may attack.
      const bond = pacts.bond(user, faction),
        ally = !!bond,
        mate = pacts.helps(user, faction) || siege.called(id),
        succour = () =>
          relieved(id, "defender", "Mandar a defender", () => defend(x, y));
      const news = camp.scout(x, y, { ally, near: !at, sheltered, user });
      if (great) return `${top}${road(x, y)}${info}${news}${note}`;
      const treaty = pacts.card(user),
        attack = () => army(x, y, "ataque");
      if (bond)
        return `${top}${info}${treaty}${pacts.gate(user, faction, () => road(x, y) + attack())}${mate && !draft.traicion ? succour() : ""}${barter}${note}${news}`;
      if (sheltered && !city && !at)
        return `${top}${road(x, y)}<p>Está bajo protección de recién llegado. Todavía no se puede atacar.</p>${treaty}${mate ? defend(x, y) : ""}${barter}${note}${news}`;
      return (
        top +
        road(x, y) +
        info +
        treaty +
        news +
        barter +
        note +
        (city ? "" : reason(PLUNDER, { x, y })) +
        // A mate of the faction may be defended, and nothing else stops a fight.
        (mate
          ? choices([
              ["defender", "Mandar a defender", () => defend(x, y)],
              ["ataque", "Atacar", attack],
            ])
          : attack())
      );
    }
    if (parish.at(x, y)) return parish.place([x, y]);
    const deal = state.deals.find((d) => d.x === x && d.y === y);
    if (deal)
      return `${head("carreta", NOBODY, "Contrabandistas", where(x, y), "", "contrabandistas")}
        ${road(x, y)}
        <p>${deal.town === town().id ? "Te ofrecen un trato desde el pueblo. " : ""}También podés mandar tropa y decomisar la carga: son ${fmt(rule(17, deal.level))} de cada recurso.</p>
        <h3>La cuidan</h3>${party([2, 3, 4].map((k) => rule(16, deal.level, k)))}${army(x, y, "ataque")}`;
    if (level && !wiped) {
      const empire = p >= 24;
      return `${head(level > 3 ? "jinete" : "lancero", empire ? 10 : 11, empire ? "Patrulla imperial" : "Bandoleros", where(x, y), "", "bandoleros")}
        ${road(x, y)}
        ${party([2, 3, 4].map((k) => rule(16, level, k)))}
        <p>Si los vencés te llevás ${fmt(rule(17, level))} de cada recurso.</p>${army(x, y, "ataque")}`;
    }
    // The postas, fords and passes that the map shows along the roads.
    const stop = stopAt(x, y, old()),
      halt = stop ? camp.stop(stop) + camp.detour(x, y) : "";
    if (!p)
      return head("", 0, "Fuera del territorio", "Acá no llega el virreinato.");
    if (
      folk.camps().some((c) => c.x === x && c.y === y) ||
      (!rule(24, x, y, old() || 2) && !wiped && folk.whose(x, y))
    )
      return folk.place(
        [x, y],
        halt + choices([scouting(x, y), lookout(x, y), ...barrier(x, y)]),
      );
    if (!rule(24, x, y, old()))
      return `${head(
        "",
        0,
        wiped ? "Campamento vacío" : (stop?.[3] ?? provinces[p]),
        p >= 24 && p < 27
          ? "Tierra del Imperio. No se puede fundar, pero sus ciudades se conquistan."
          : wiped
            ? "Los bandoleros van a volver."
            : notThere(rule, [x, y], pacts.started()),
      )}${halt}${choices([lookout(x, y), ...barrier(x, y), scouting(x, y)])}`;
    const t = town();
    const crowded = country.towns.some(
      (o) => Math.abs(o[1] - x) <= 1 && Math.abs(o[2] - y) <= 1,
    );
    const kind = richIn(rule, x, y);
    const settle = () => {
      if (parish.beside(x, y))
        return "<p>Hay una misión pegada. Buscá un lugar un poco más allá.</p>";
      if (crowded)
        return "<p>Hay un vecino pegado. Buscá un lugar con aire alrededor.</p>";
      const seconds = travel([CART], x, y),
        unseen = misty(x, y);
      if (!t.troops[3])
        return `${folk.warning(x, y, "town")}${settling.plan(t, { name: draft.name, seconds, unseen })}${prospects(x, y, kind)}`;
      return `${folk.warning(x, y, "town")}<p>Tenés una carreta de colonos preparada en ${safe(t.name)}. Funda como antes, sin expedición.</p><form data-form="fundar" class="inline"><input name="name" minlength="2" maxlength="24" required placeholder="Nombre del pueblo" value="${safe(draft.name ?? "")}"><button class="go">Fundar</button></form><p>La carreta llega en ${span(seconds)}. ${unseen ? "No ves si ya vive alguien: si está ocupado, vuelven con todo." : ""}</p>${prospects(x, y, kind)}`;
    };
    const ruin = ruinAt(country, x, y),
      past = ruin
        ? `<p>Acá estuvo ${safe(ruin[2])}, que quedó abandonado ${onDay(ruin[3])}. No hay nada para llevarse, y el lugar está libre.</p>`
        : "";
    return `${head("", 0, stop ? stop[3] : kind < 0 ? "Tierra libre" : `Tierra rica en ${wares[kind].toLowerCase()}`, misty(x, y) ? `${where(x, y)} Hoy nadie tuyo la está viendo.` : where(x, y), "", "fundar")}${past}${halt}${choices(
      [
        ["fundar", "Fundar", settle],
        lookout(x, y),
        ...barrier(x, y),
        scouting(x, y),
      ],
    )}${folk.within(p)}`;
  }
  /** What a free place could give to whoever settles there. */
  function prospects(x, y, rich) {
    const all = odds(rule, x, y);
    const known = renown(rule, x, y);
    return `<section class="odds"><h3>Qué puede dar esta tierra</h3>
      ${state.metropolis ? region.native({ x, y }) : ""}
      ${known ? `<p>${known}</p>` : ""}
      ${rich < 0 ? "" : `<p>Es de las que dan casi todo de una sola cosa: ${KINDS[rich].many}.</p>`}
      <ul>${all
        .map(
          ({ kind, percent }) =>
            `<li>${tile(KINDS[kind].face)}<span>${KINDS[kind].name}</span><i><i style="width:${percent}%"></i></i><b>${percent} %</b></li>`,
        )
        .join("")}</ul>
      <p>Todo pueblo tiene lugar para una chacra, un aserradero, una mina y una cantera. Cuando llegan los colonos se sortean seis lugares más y las tres zonas de las afueras, con estas chances.</p>${pits.prospect(x, y)}</section>`;
  }
  /** Who defends a city that nobody rules. Somebody may have just fought them,
   * and then whoever sees it knows who is left. */
  function guard(city) {
    const [, l, f, j, back] =
        (country?.milicias ?? []).find(([c]) => c === city) ?? [],
      left = l === undefined ? undefined : [l, f, j],
      troops = left ?? [2, 3, 4].map((k) => rule(25, city, k));
    return `<h3>La defienden</h3>${sum(troops) ? party(turmoil.steady(city, troops)) : "<p>Ahora, nadie.</p>"}${left ? `<p>Perdió gente peleando. ${back ? `Si no le cierran el cerco, su milicia se completa en ${clockTag(back)}` : "Con el cerco cerrado no le llega más gente."}</p>` : ""}`;
  }
  function cityInfo(city, ruled) {
    const weight = rule(28, city),
      gift = rule(27, city);
    const joins = [2, 3].map((k) => times(VOLUNTEERS) * rule(31, city, k));
    const lots = Array.from({ length: LOTS }, (_, i) => rule(46, city, i));
    return `<div class="step"><span>Fundada en ${FOUNDED[city]}</span><b>+${weight * 2} % ${GIFTS[gift]}</b></div>
      ${ruled ? "" : `<p>Tierra: ${describe(lots)}.</p>`}
      <p>Quien la gobierna le da esa ventaja a toda su facción${city <= 26 ? `, y produce un 25 % más en ${provinces[city]}` : ""}.</p>
      ${
        ruled
          ? ""
          : `${guard(city)}<p>Si la ${siege.open() ? "tomás" : "reclamás"} se te suman ${joins[0]} lanceros y ${joins[1]} fusileros, y te quedás con su galpón.</p>${reason(VOLUNTEERS)}`
      }`;
  }
  /** A row for each kind of soldier in a town, to say how many go. */
  const muster = (t) => ranksOf.muster(t, fame.spare(t));
  const commander = (t) =>
    ready(t)
      ? `<label class="check"><input type="checkbox" name="hero" ${draft.hero ? "checked" : ""}><span>Va ${safe(me().first + " " + me().last)}</span></label>${fame.along(t)}`
      : fame.bound(t);
  /** What the attack on screen is for, when it is about a siege. */
  let mission = "";
  /** The form that sends an army somewhere. */
  function army(x, y, kind) {
    const t = town(),
      attack = kind === "ataque";
    if (attack && peace())
      return "<p>La guerra terminó en Caseros. Ya no se ataca a nadie.</p>";
    if (!sum(t.troops.slice(0, 3)) && !ready(t))
      return `<p>No tenés tropa en ${safe(t.name)}.</p>`;
    const to = state.towns.find((o) => o.x === x && o.y === y),
      rides = attack || !!to;
    // At an outpost there is no place for horses without a rider.
    if (!rides) draft.horses = 0;
    const chosen = going(t),
      { all, allied, hero, kinds, mounts, troops } = chosen,
      own = sum(all.slice(0, 3));
    const seconds = kinds.length ? march(kinds, x, y, hero) : 0;
    if (heading) heading.hostile = attack;
    const theirs = country.towns.find((o) => o[1] === x && o[2] === y);
    const task =
      attack &&
      (to || theirs) &&
      siege.errand({
        city: to?.city ?? theirs?.[3],
        helps: pacts.helps(theirs?.[6], theirs?.[4]),
        id: to?.id ?? theirs?.[0],
        own: !!to,
        party: { allied, hero, mounts, troops: all },
        seconds,
        side:
          !!to ||
          (draft.traicion !== theirs?.[6] &&
            !!pacts.bond(theirs?.[6], theirs?.[4])),
        t,
      });
    // Only those who go to fight take anything with them, and whoever camps says
    // for how long.
    const { html, stop } =
      task?.hace === "sitiar"
        ? { html: "", stop: false }
        : attack
          ? larder.pack(t, { all, allied, mounts, troops }, seconds)
          : { html: "", stop: guns.stuck(t, all) };
    mission = task ? task.hace : "";
    return `${attack ? camp.redirect(x, y) : ""}<form data-form="${kind}" class="army"><h3>${attack ? "Atacar" : "Mandar tropa"} desde ${safe(t.name)}${bookLink(task && task.hace !== "atacar" ? "sitio" : attack ? "provisiones" : "atacar")}</h3>
      ${task ? task.html : ""}
      ${muster(t)}${rides ? cavalry.row(t, chosen, attack) : ""}
      ${rule(15, x, y, old()) && !rule(14, x, y) ? "" : guns.hitch(t)}
      ${commander(t)}${rides ? mounted.along(t, own, attack) : ""}
      ${kinds.length ? camp.passage(false) : ""}
      ${state.cruce ? `<label class="check"><input type="checkbox" name="volver" ${draft.volver ? "checked" : ""}><span>Volver si les salen al cruce</span></label>` : ""}
      ${attack && task?.fights !== false ? stance("play", usual.play(draft)) + grove(x, y) : ""}
      ${task ? task.supplies : ""}
      ${attack && state.shield > now() && !rule(15, x, y, old()) ? '<p class="why">Si atacás a otra persona se termina tu protección de recién llegado.</p>' : ""}
      ${to && !attack ? burden(to, t) : ""}
      ${attack ? trades.warning(x, y) : ""}
      ${html}
      ${usual.note(draft, { play: attack, pass: kinds.length })}
      ${leave(attack ? task?.label || "Marchar" : "Mandar", seconds, stop || !!(task && task.stop) || (attack && alone(rule, allied, own)))}</form>`;
  }
  /** Whoever was chosen to defend a town of the faction, and what they take. */
  function volunteers(x, y) {
    const t = town(),
      spare = fame.spare(t),
      troops = picked(draft, reserve(t.troops, spare));
    // They go to help, so they never fight on the way.
    if (draft.pass === "fuerza") delete draft.pass;
    const kinds = paceOf(attach([...troops, 0, 0], troops.units), 0),
      seconds = kinds.length ? march(kinds, x, y, false) : 0,
      hours = (seconds * pace()) / 3600;
    const pack = allies.pack({
      // Mud only holds back those who set out.
      back: hours / (heading?.slow ?? 1),
      food: draft.racion,
      go: hours,
      has: Math.floor(hoard(t)[0]),
      troops,
    });
    return {
      ...pack,
      kinds,
      seconds,
      spare,
      troops,
      ...told(troops, t.troops),
    };
  }
  /** The form that sends them, although nobody asked for them. */
  function defend(x, y) {
    const t = town();
    if (state.shield > now())
      return "<p>Mientras dura tu protección de principiante no podés mandar tropa a defenderlo.</p>";
    const { html, kinds, seconds, spare, stop } = volunteers(x, y);
    if (!sum(spare.slice(0, 3)))
      return `<p>No tenés tropa en ${safe(t.name)} para mandar a defenderlo.</p>`;
    return `<form data-form="defender" class="army"><h3>Mandar a defender desde ${safe(t.name)}${bookLink("ayuda")}</h3>
      ${muster(t)}
      ${kinds.length ? camp.passage(false, true) : ""}
      ${html}
      <p>Siguen siendo tuyos y les pagás vos. Comen solo lo que llevan. El dueño no los pidió: los puede mandar de vuelta cuando quiera.</p>
      ${usual.note(draft, { pass: kinds.length })}
      ${leave("Mandar a defender", seconds, stop)}</form>`;
  }
  /** The button of an army, with how long it takes once somebody is chosen. */
  const leave = (label, seconds, stop = false) =>
    `<button class="go" ${seconds && !stop ? "" : "disabled"}>${label} <small>${seconds ? `${span(seconds)}, llega ${day(now() + seconds * 1000)}` : "elegí la tropa"}</small></button>`;
  /** What the town where they arrive will be short of. */
  function burden(to, from) {
    const { broke, crowded, hungry, places } = strain({
      allied: going(from).allied,
      rule,
      to,
      troops: going(from).all,
      marches: state.marches,
    });
    const name = safe(to.name);
    return [
      crowded &&
        `En ${name} ${places ? `hay lugar para ${fmt(places)}` : "ya no queda lugar"}. Entran igual, pero no va a llegar más gente.`,
      (hungry || broke) &&
        `En ${name} no va a alcanzar ${[hungry && "el alimento para darles de comer", broke && "el oro para pagarles"].filter(Boolean).join(" ni ")}.`,
    ]
      .filter(Boolean)
      .map((text) => `<p class="why">${text}</p>`)
      .join("");
  }
  /** Between which towns the open form of the town on screen moves soldiers. */
  const moving = () =>
    focus ? null : errand(state.towns, town(), draft.move, draft.mto);
  /** Sends soldiers to another settlement of the same person, or brings them. */
  function transfer() {
    if (state.towns.length < 2) return "";
    const tabs = `<div role="group" aria-label="Mover tropa">${[
      ["mandar", "Mandar tropa"],
      ["traer", "Traer tropa"],
    ]
      .map(
        ([id, label]) =>
          `<button data-move="${id}" aria-pressed="${id === draft.move}">${label}</button>`,
      )
      .join("")}</div>`;
    const trip = moving();
    if (!trip) return `<div class="counter troop">${tabs}</div>`;
    const { from, to, other, others } = trip,
      bring = from === other,
      { all, hero, kinds } = going(from);
    const seconds = kinds.length ? march(kinds, to.x, to.y, hero, from) : 0;
    const some = sum(from.troops.slice(0, 3)) || ready(from);
    return `<div class="counter troop">${tabs}<form data-form="mover" class="army">
      <select name="mto" aria-label="${bring ? "De qué pueblo" : "A qué pueblo"}">${others
        .map(
          (o) =>
            `<option value="${o.id}" ${o === other ? "selected" : ""}>${bring ? "De" : "A"} ${safe(o.name)}${bring ? ` (${fmt(sum(o.troops.slice(0, 3)))})` : ""}</option>`,
        )
        .join("")}</select>
      ${
        some
          ? `${muster(from)}${cavalry.row(from, going(from))}${guns.hitch(from)}${commander(from)}${mounted.along(from)}
      ${kinds.length ? camp.passage(false) : ""}
      ${burden(to, from)}
      ${usual.note(draft, { pass: kinds.length })}
      ${leave(bring ? "Traer" : "Mandar", seconds, guns.stuck(from, all))}`
          : `<p>No tenés tropa en ${safe(from.name)}.</p>`
      }</form></div>`;
  }
  /** Who goes in a march, in words. */
  const crew = (m) => {
    const all = ranksOf.words(m.troops);
    if (m.auxiliares) all.push(plural(m.auxiliares, "auxiliar", "auxiliares"));
    if (m.hero) all.push(safe(me().first + " " + me().last));
    return all.join(", ").replace(/, ([^,]*)$/, " y $1");
  };
  /** Soldiers who will be in a town before long. */
  const arrivals = (t) =>
    coming(state.marches, t)
      .map((m) => {
        const n = sum(m.troops) + m.hero > 1 ? "n" : "",
          from = m.kind === "refuerzo" && m.from;
        return `<div class="trip"><div class="line" data-go="${m.x},${m.y}">${mark(wayOf(m, state.towns, t))}${tile(faceOf(m))}<span>${m.kind === "vuelta" ? "Vuelve" : "Viene"}${n}${from ? ` de ${safe(from)}` : ""}<small>${crew(m)}. Llega${n} ${day(m.arrive)}</small></span>${clockTag(m.arrive)}</div></div>`;
      })
      .join("");
  /** Whoever chooses troops wants to know that there will be trees. */
  const grove = (x, y) =>
    rule(360, x, y)
      ? `<p class="why">${icon(Trees, 14)} Ahí se pelea con monte: los caballos y los cañones se atascan entre los árboles.</p>`
      : "";
  const stance = (name, value) =>
    `<fieldset class="stance"><legend>La batalla</legend>${[
      [1, "La dirijo yo"],
      [0, "Que se resuelva sola"],
    ]
      .map(
        ([v, text]) =>
          `<label><input type="radio" name="${name}" value="${v}" ${!!value === !!v ? "checked" : ""}><span>${text}</span></label>`,
      )
      .join("")}</fieldset>`;
  function carts(x, y) {
    const t = town();
    if (!t.levels[SHOP]) return "";
    return `<form data-form="enviar" class="army"><h3>Mandar recursos</h3>${cargo(t, x, y)}</form>`;
  }

  /** The next thing worth doing, for somebody who has just arrived. */
  function advice(t) {
    const hunts = placesOf(HIDES, t.land),
      east = afield(t),
      crowded = home.counsel(t),
      // While peons are missing, no other work of the country is worth it.
      lacking = home.missing(t) > 0,
      // Whether there is one already, or it is too soon for it.
      watched = !state.limits?.mangrullo[1] || state.limits.mangrullo[0] > 0,
      place = (site) =>
        site === 2 ? [2, 3, 4].find((n) => !t.levels[n]) : site;
    const steps = [
      ...(crowded ? [[false, ...crowded]] : []),
      [
        lacking || (t.levels[2] && t.levels[3] && t.levels[4]),
        2,
        "Levantá un aserradero, una mina y una cantera para tener de todo.",
      ],
      [
        t.levels[HOME] >= 2,
        HOME,
        "Subí la comandancia a nivel 2 para poder hacer un cuartel.",
      ],
      [
        t.levels[BARRACKS],
        BARRACKS,
        "Construí un cuartel para entrenar tropa.",
      ],
      [
        lacking || !hunts.length || hunts.some((n) => planned(t, n)),
        hunts[0],
        "Armá una vaquería en el campo. Los jinetes se entrenan con cueros.",
      ],
      [
        planned(t, STABLE),
        STABLE,
        "Hacé un establo. Cada jinete necesita un caballo, y ahí se crían.",
      ],
      [
        t.levels[HOUSES],
        HOUSES,
        "Hacé casas: viene más gente, y de ahí salen los soldados.",
      ],
      [
        state.reports.some((r) => r.kind === "batalla"),
        -1,
        "Buscá bandoleros cerca en el mapa y atacalos. Dejan recursos.",
      ],
      [
        t.levels[STORE] >= 2,
        STORE,
        "Ampliá el galpón para guardar más mientras no estás.",
      ],
      [
        lacking || FIELDS.filter((n) => planned(t, n)).length > 5,
        KINDS.map((_, k) => nextPlace(k, t.land, t.levels, east.shut)).find(
          (n) => n > 9,
        ),
        "Tu tierra tiene lugar para más. Levantá otra obra en el campo.",
      ],
      [
        lacking || east.taken >= east.limit,
        EAST.find((n) => !planned(t, n)),
        "Podés trabajar un lugar nuevo en las afueras. Elegí cuál te conviene.",
      ],
      [
        sum(t.hands) || sums(t).idle < 4 || t.rates[2] < 20,
        placesOf(FOOD, t.land).find((n) => t.levels[n]) ?? 1,
        "Tenés gente sin tarea. Conchabá a algunos en una chacra para que rinda más.",
      ],
      [t.levels[SHOP], SHOP, "Hacé un mercado para cambiar lo que te sobra."],
      [
        planned(t, POSTA) || state.towns.length > 1,
        POSTA,
        "Hacé una posta. Sus chasquis van a mirar lejos y te traen noticias.",
      ],
      [
        watched || sum(fame.spare(t)) >= rule(55, 1, 0),
        BARRACKS,
        "Entrená dos lanceros. Con ellos de guardia podés levantar un mangrullo en el mapa.",
      ],
      [
        watched,
        -1,
        "Elegí un lugar en el mapa y levantá un mangrullo para ver quién pasa.",
      ],
      [
        state.towns.some((o) => o.city),
        -1,
        "Juntá un ejército y reclamá una ciudad histórica para tu facción.",
      ],
    ];
    // With both crews busy, the next thing can already be left waiting.
    const waits = queueing.due(rule, t, state.towns);
    const step = waits
      ? [
          false,
          steps
            .filter(([done, site]) => !done && site >= 0)
            .map(([, site]) => place(site))
            .find((n) => !jobs(t, "obra").some((j) => j.what === n)) ?? HOUSES,
          "Tus dos cuadrillas están ocupadas. Dejá otra obra en espera: empieza sola, aunque no estés.",
        ]
      : steps.find(([done]) => !done);
    if (!step) return "";
    const [, site, text] = step;
    const target = waits ? site : place(site);
    return `<button class="advice" ${site < 0 ? 'data-tab="mapa"' : `data-site="${target}"`}><small>Para seguir</small>${text}</button>`;
  }
  /** Whether there is a person on the other side: nobody is going to come in for
   * a gang, a malón or a city without a caudillo. */
  function contested(b) {
    if (b.side) return !b.raid;
    const town = country.towns.find((t) => t[1] === b.x && t[2] === b.y);
    return town ? !!town[6] : !wild(b.place);
  }
  /** Whoever comes in first begins it, and the computer leads who is not there. */
  const waited = (b) =>
    !contested(b)
      ? "Empieza cuando entres."
      : "Si el otro entra antes, empieza ahí, y la IA maneja tu tropa hasta que entres.";
  /** What somebody has to decide before it is too late. */
  function perils() {
    const out = [];
    for (const b of state.battles) {
      const attack = b.side === 0;
      out.push(`<section class="alarm">${icon(Swords, 18)}<div><h3>${attack ? "Tu ejército está frente " + facing(b.place) : `${b.raid ? the(b.user) : safe(b.user)} ${b.raid && gang(b.user) ? "llegaron" : "llegó"} a ${safe(b.place)}`}</h3>
        <small>${b.live ? "La batalla ya empezó." : `Se resuelve sola en ${clockTag(b.until)} si no entra nadie. ${waited(b)}`}</small>
        <button class="go" data-fight="${b.id}">${b.live ? "Entrar a la batalla" : "Dirigir la batalla"}</button>
        ${b.live || !b.play ? "" : `<button class="quiet" data-skip="${b.id}">Que se resuelva sola</button>`}</div></section>`);
    }
    const howMany = (size) => strength(size, plural);
    for (const m of state.threats) {
      const target = state.towns.find((o) => o.id === m.town);
      if (!target) continue;
      out.push(`<section class="alarm">${icon(Shield, 18)}<div><h3>${marching(m, target.name)}</h3>
        ${m.nation ? folk.warned(m, target) : `<small>${m.unseen ? "No sabés de dónde vienen. " : ""}${howMany(m.size)} Llega en ${clockTag(m.arrive)}</small>`}
        ${stanceSwitch("march", m.id, m.play, "La defiendo yo")}
        ${m.price ? `<div class="offer"><small>${gang(m.user) ? "Si les pagás, no atacan." : "Con raciones y plata se vuelven, como en los tratados de frontera."}</small>${priceTag(target, m.price)}<button class="go" data-parley="${m.id}" data-town="${m.town}">${gang(m.user) ? "Pagar para que se vayan" : "Parlamentar"}</button></div>` : ""}${m.nation ? folk.raids(m.nation) : ""}</div></section>`);
    }
    for (const m of state.alarms ?? [])
      out.push(`<section class="alarm">${icon(Shield, 18)}<div><h3>${marching(m, m.place)}</h3>
        <small>${howMany(m.size)} Llega en ${clockTag(m.arrive)}</small>
        ${stanceSwitch("march", m.id, m.play, "La defiendo yo")}
        <button class="quiet" data-post="${m.x},${m.y}">Ver en el mapa</button></div></section>`);
    for (const m of state.robos ?? []) out.push(folk.robbery(m));
    return out;
  }
  /** Who can send food to a place without roots: where its people came from, or
   * whoever has the most. */
  const feeder = (to) =>
    state.towns
      .filter((o) => o !== to && o.levels[SHOP])
      .sort(
        (a, b) =>
          (b.id === to.raiz?.origin) - (a.id === to.raiz?.origin) ||
          has(b, FOOD) - has(a, FOOD),
      )[0];
  /** Who comes to attack and what. Of the alarms, no one can be bought off. */
  const marching = ({ price, user }, place) =>
    `${price ? the(user) : safe(user)} ${price && gang(user) ? "marchan" : "marcha"} hacia ${safe(place)}`;
  /** What they should know, though it can wait a little. */
  function matters() {
    const t = town(),
      out = [];
    const add = (task) => out.push(attempt(task));
    add(() => cross.letters());
    add(election.card);
    add(truce.card);
    for (const alarm of siege.alarms()) add(alarm);
    for (const alarm of pacts.alarms()) add(alarm);
    for (const d of state.deals) add(() => bargain(d));
    for (const o of proposals(offers(), state.towns)) add(() => proposed(o));
    add(() => assembly.hearing(t));
    if (t.dry || t.drying) add(() => drought(t));
    if (t.storm) add(() => tempest(t));
    for (const o of state.towns) {
      add(() => turmoil.alarm(o));
      add(() => settling.progress(o, feeder(o)));
      add(() => home.alarm(o, o !== t));
    }
    return out.filter(Boolean);
  }
  /** Only that, for whoever has the board away. */
  const urgent = () =>
    `<h2 class="urgent">Para atender</h2>${[...attempt(perils, []), ...matters()].join("")}`;
  /** Two levels of the same building go one after the other. */
  const after = (t, j) =>
    j.kind === "obra" &&
    jobs(t, "obra").some((o) => o.what === j.what && o.id < j.id)
      ? "<small>Arranca cuando termine el nivel anterior.</small>"
      : "";
  /** Where the caudillo is. */
  function whereabouts() {
    const { hero } = state;
    return hero.healed > now()
      ? `Herido, se repone en ${clockTag(hero.healed)}`
      : hero.home
        ? "En " + safe(state.towns.find((o) => o.id === hero.home)?.name ?? "")
        : "En marcha";
  }
  /** The face and the name of something that is being made. */
  function making(t, j) {
    if (isWork(j))
      return [
        icon(Hammer, 16),
        j.what === CHAPEL ? "Iglesia" : titleOf(t, j.what),
      ];
    if (j.kind === "brecha")
      return [
        icon(Hammer, 16),
        `Cerrar ${plural(j.qty, "brecha", "brechas")} de la muralla`,
      ];
    if (j.kind === "chasqui") return [tile("chasqui"), "Chasqui"];
    if (j.kind === "pieza")
      return [tile("canon"), plural(j.qty, "cañón", "cañones")];
    if (j.kind === "lanza")
      return [tile("herreria"), plural(j.qty, "lanza", "lanzas")];
    if (j.kind === "mejora")
      return [tile("herreria"), `Mejora: ${craftName(j.what).toLowerCase()}`];
    return [ranksOf.face(j.what, -1), ranksOf.count(j.what, j.qty)];
  }
  /** The animals of a load. */
  const driven = ({ animales, generos }) =>
    [
      animales && lostAnimals([0, ...animales]),
      ...(generos ?? []).map((n, k) => n && amountOf(FIRST_WARE + k, n)),
    ]
      .filter(Boolean)
      .map((load) => `<small>Con ${load}</small>`)
      .join("");
  /** Somebody of mine on their way: what for, with what and for how long. */
  const journey = (m, bare) => {
    if (m.kind === "chasqui")
      return bare
        ? camp.errand(m, `<b>${safe(m.from || "Tu pueblo")}</b>`)
        : [];
    const what = {
      mangrullo: "A levantar " + m.name,
      puesto: "A levantar " + m.name,
      guardia: "A cuidar un paso: " + m.name,
      abasto: carting(m) || (siege.road(m.cerco) ?? "Víveres a ") + m.name,
      ataque:
        (siege.road(m.cerco) ?? "Ataque a ") +
        (m.to ||
          (state.deals.some((d) => d.x === m.x && d.y === m.y)
            ? "contrabandistas"
            : "bandoleros")),
      refuerzo: `${m.prestada ? "Tropa para defender" : "Tropa a"} ${m.to}`,
      fundar: "Colonos a " + m.name,
      veta: "Gente a trabajar: " + m.name,
      comercio: `${m.animales && !sum(m.loot) ? "Arreo" : "Carretas"} ${homebound(m, state.towns) ? "de vuelta " : ""}a ${m.to}`,
      venta:
        (m.ayuda
          ? "Ayuda a "
          : m.animales
            ? "Animales vendidos a "
            : "Mercadería vendida a ") + m.to,
      vuelta: `${sum(m.troops) + m.hero ? "Tropa" : m.gente ? "Gente" : "Carretas"} de vuelta a ${m.to}`,
      cruce: m.alcruce === "hostigar" ? "A hostigar" : "A pelear en el camino",
      persecucion: "Persecución",
    }[m.kind];
    // Where they left from, for whoever has more than one place, and who goes.
    const from =
        m.from &&
        (bare || state.towns.length > 1 || m.from !== state.towns[0]?.name)
          ? `Desde ${safe(m.from)}`
          : "",
      who = SOLDIERS.includes(m.kind) ? crew(m) : "";
    return `<div class="trip"><div class="line" data-go="${m.x},${m.y}">${mark(wayOf(m, state.towns, town()))}${tile(faceOf(m))}<span>${safe(what)}${m.gente ? `<small>${fmt(m.gente)} personas${m.kind === "veta" ? " y su guardia" : " con sus cosas"}</small>` : ""}${from || who ? `<small>${[from, who].filter(Boolean).join(": ")}</small>` : ""}${m.word ? `<small>Un chasqui les lleva la orden de ${m.word.way ? "cambiar de camino" : `ir a ${nameOf(m.word.x, m.word.y)}`}. Los alcanza en ${clockTag(m.word.at)}</small>` : ""}${driven(m)}${cavalry.line(m)}${larder.line(m)}${starving(m)}</span>${clockTag(m.arrive)}</div>${!bare && recallable(m, state.towns) ? marchOrders(m, what) : ""}${bare ? "" : cross.answer(m) + supplies({ state, draft, cross, rule, town: town(), has, now: now(), ways, pace, clock: clockTag, cartMs: (t) => 1000 * slowness([0], false, t), weather: storm()?.until, seconds: (t, way) => walk({ t, kinds: [0] }, way).seconds }, m)}</div>`;
  };
  /** Those who will die of hunger before they get there. */
  const starving = ({ llegan, troops }) =>
    llegan < sum(troops)
      ? `<small>No les alcanza la comida: ${llegan ? `van a llegar ${fmt(llegan)} de ${fmt(sum(troops))}` : "no va a llegar nadie"}</small>`
      : "";
  /** The same about somebody who comes to one of my towns. */
  const visitor = (m, bare) =>
    `<div class="trip"><div class="line" data-go="${m.x},${m.y}">${mark("llega")}${tile(faceOf(m))}<span>${m.troops ? "Tropa" : m.ayuda ? "Ayuda" : m.animales ? "Animales" : "Mercadería"} de ${safe(m.user)} a ${safe(state.towns.find((o) => o.id === m.town)?.name ?? "tu pueblo")}${m.troops ? `<small>${crowd(m.troops, fmt)}</small>` : ""}${m.sinpedir ? "<small>No la pediste. Trae su comida.</small>" : ""}${driven(m)}</span>${clockTag(m.arrive)}</div>${bare ? "" : allies.coming(m)}</div>`;
  /** Whoever comes to attack, as the alarm above says it. What can be done about
   * them is there. */
  const attacker = (m) => {
    const place = m.place ?? state.towns.find((o) => o.id === m.town)?.name;
    return `<div class="trip"><div class="line" data-go="${m.x},${m.y}">${mark("ataca")}${tile(isRaid(m.user) ? "lanza" : "lancero")}<span>${marching(m, place ?? "tu pueblo")}</span>${clockTag(m.arrive)}</div></div>`;
  };
  /** Everybody on the road, by the way they go. `bare`, without what can be
   * asked of them, and with those who are only told in the posta. */
  function traffic(bare) {
    const rows = state.marches.map((m) => ({
      at: m.arrive,
      html: attempt(() => journey(m, bare), []),
      way: wayOf(m, state.towns, town()),
    }));
    for (const m of state.incoming ?? [])
      rows.push({ at: m.arrive, html: visitor(m, bare), way: "llega" });
    for (const m of [...state.threats, ...(state.alarms ?? [])])
      rows.push({ at: m.arrive, html: attacker(m), way: "ataca" });
    const shown = rows.filter((r) => r.html.length);
    return shown.length
      ? `<section class="roads">${bare ? "<h2>En camino</h2>" : "<h3>En camino</h3>"}${sorted(shown)}</section>`
      : "";
  }
  /** Where each kind of thing is made. */
  const MAKERS = {
    brecha: MOAT,
    chasqui: POSTA,
    lanza: FORGE,
    mejora: FORGE,
    pieza: PARK,
    tropa: BARRACKS,
  };
  /** The places that show what they are making, and in what order. */
  const LINES = {
    [BARRACKS]: ["tropa"],
    [PARK]: ["pieza"],
    [POSTA]: ["chasqui"],
  };
  const ongoing = agenda({
    ask: () => ask({ op: "estado" }, true),
    attempt,
    clockTag,
    close: shut,
    day,
    faceOf,
    icons: { wait: icon(Hourglass, 16), work: icon(Hammer, 16) },
    making,
    market: SHOP,
    modal,
    now,
    plural,
    safe,
    siteOf: (j) => (isWork(j) ? j.what : MAKERS[j.kind]),
    soldiers: (k) => [1, 2].map((n) => ranksOf.name(k, n)),
    state: () => state,
    tile,
    titleOf: (...a) => titleOf(...a),
    traffic: () => traffic(true),
    /** From one of its rows to the building, or to the place on the map. */
    visit({ go, place, town: id }) {
      if (go) {
        switchTo("mapa");
        chart.go(...go.split(",").map(Number), 15);
        return;
      }
      here = Number(id);
      switchTo("pueblo");
      look({ site: Number(place) });
    },
    workTag,
  });
  function overview() {
    const t = town();
    const lines = [];
    for (const j of t.jobs) {
      const [face, name] = making(t, j);
      lines.push(
        `<div class="line">${face}<span>${name}${after(t, j)}${works.alone(t, j)}</span>${isWork(j) ? works.halt(t, j) + workTag(j.done) : clockTag(j.done + (j.qty - 1) * j.each)}</div>${j.kind === "obra" ? works.sure(t, j) : ""}`,
      );
    }
    const part = (task) => attempt(task, "") ?? "";
    lines.push(
      part(
        () =>
          works.row(t) ||
          (queueing.due(rule, t, state.towns) ? "" : works.hint(t)),
      ),
    );
    return `${part(truce.line)}${[...attempt(perils, []), ...matters()].join("")}${part(() => advice(t))}
      ${lines.some(Boolean) ? `<section><h3>En ${safe(t.name)}</h3>${lines.join("")}</section>` : ""}
      ${part(() => heart.section(t))}
      ${part(() => traffic())}
      <section><h3>Tropa en ${safe(t.name)}</h3>${sum(t.troops) ? party(t.troops) : "<p>No queda nadie en el pueblo.</p>"}${part(() => care.beds(t))}${part(() => arrivals(t))}${part(transfer)}</section>
      ${part(() => mounted.list(t))}${part(() => allies.list(t))}
      ${part(() => depot.brief())}${part(() => region.brief(t))}
      ${part(() => siege.capital(t))}
      ${part(pacts.brief)}${part(siege.deals)}
      ${part(() => lodes.list())}${part(() => camp.list())}${part(() => folk.list())}${part(() => parish.list())}
      <section><h3>Tierra de ${safe(t.name)}</h3><div class="ground">${KINDS.map(
        ({ face, many }, kind) => {
          const places = placesOf(kind, t.land).length,
            up = built(kind, t.land, t.levels).length;
          return places
            ? `<button data-site="${nextPlace(kind, t.land, t.levels, afield(t).shut)}" title="${many[0].toUpperCase() + many.slice(1)}: ${up} de ${places}" aria-label="${many}, ${up} de ${places}">${tile(face)}<span><b>${up}</b>/${places}</span></button>`
            : "";
        },
      ).join(
        "",
      )}</div>${part(() => (t.region ? region.native(t) : ""))}</section>
      ${part(() => fame.list())}
      ${state.shield > now() && !truce.tells() ? `<p class="why">Nadie puede atacar tus pueblos por ${clockTag(state.shield)}. Si atacás a otra persona, la protección termina.</p>` : ""}`;
  }
  /** Smugglers near a town: a trade, or a load to seize. */
  function bargain(d) {
    const t = state.towns.find((o) => o.id === d.town);
    // It was with a city that is no longer theirs.
    if (!t) return "";
    const [give, given, ask, asked] = d.terms,
      space = cap(t) - has(t, give);
    return `<section class="alarm event">${tile("carreta", NOBODY)}<div><h3>Contrabandistas cerca de ${safe(t.name)}${bookLink("contrabandistas")}</h3>
      <small>Se van en ${clockTag(d.until)}</small>
      <div class="swapped"><div><small>Te dan</small>${loot(only(give, given))}</div><div><small>Les das</small>${priceTag(t, only(ask, asked))}</div></div>
      ${space < given ? `<small>En tu galpón entran solo ${fmt(Math.max(0, space))}.</small>` : ""}
      <button class="go" data-deal="1" data-town="${t.id}">Aceptar el trato</button>
      <button class="quiet" data-seize="${d.x},${d.y}" data-town="${t.id}">Decomisar la carga</button>
      <button class="quiet" data-deal="0" data-town="${t.id}">Dejar que sigan</button></div></section>`;
  }
  /** Somebody asks one of my towns for a deal by name. */
  function proposed(o) {
    const t = state.towns.find((t) => t.id === o.to);
    return `<section class="alarm event">${tile("carreta")}<div><h3>${safe(o.user)} le propone un trato a ${safe(t.name)}</h3>
      <small>Desde ${safe(o.name)}. Vence en ${clockTag(o.until)}</small>
      <div class="swapped"><div><small>Recibís</small>${loot(only(o.give, o.given))}</div><div><small>Das</small>${priceTag(t, only(o.ask, o.asked))}</div></div>
      <button class="go" data-barter="${t.id}">Ir al mercado</button></div></section>`;
  }
  function drought(t) {
    const price = each((r) => rule(38, t.levels[1], r)),
      where = provinces[land(t.x, t.y)];
    const [title, about, when] = t.dry
      ? [
          `Sequía en ${where}`,
          t.wells
            ? "Los pozos salvan casi toda la cosecha."
            : "Las chacras rinden la mitad.",
          `Vuelve a llover en ${clockTag(t.dry)}`,
        ]
      : [
          `Se viene una sequía en ${where}`,
          t.wells
            ? "Tus pozos ya están listos para toda la sequía."
            : "Las chacras van a rendir la mitad. Si cavás pozos ahora, sirven para toda la sequía.",
          `Empieza en ${clockTag(t.drying.from)} y dura ${plural(rule(520, 0) / pace(), "hora", "horas")}.`,
        ];
    return `<section class="alarm event dry">${icon(Sun, 18)}<div><h3>${title}${bookLink("sequias")}</h3>
      <small>${about} ${when}</small>
      ${t.wells ? "" : `<div class="offer">${priceTag(t, price)}<button class="go" data-do="wells">Cavar pozos</button></div>`}</div></section>`;
  }
  const tempest = (t) =>
    `<section class="alarm event wet">${icon(CloudRain, 18)}<div><h3>Temporal en ${provinces[land(t.x, t.y)]}${bookLink("clima")}</h3>
      <small>Escampa en ${clockTag(t.storm)}</small><p>${effects(rule)}</p></div></section>`;
  const stanceSwitch = (kind, id, on, text) =>
    `<label class="check"><input type="checkbox" data-stance="${kind}" data-id="${id}" ${on ? "checked" : ""}><span>${text}</span></label>`;
  const carting = (m) => turmoil.load(m) || lonja.load(m) || trades.load(m);
  /** What somebody should know before the carts turn round. */
  function regrets(m) {
    const home = state.towns.find((o) => o.id === m.origin);
    if (!home) return "";
    return [
      m.kind === "abasto" &&
        !carting(m) &&
        (m.paraColumna
          ? "La columna se queda sin esos víveres."
          : "La guardia se queda sin esos víveres."),
      m.ayuda && "El pedido vuelve a contar lo que falta.",
      convoysOf(home).some((c) =>
        state.towns.some(
          (o) => o.id === c.target && o.x === m.x && o.y === m.y,
        ),
      ) && "El envío programado sigue como está.",
      m.loot.some((n, r) => n && n > cap(home) - has(home, r)) &&
        `En ${safe(home.name)} ahora no entra todo: lo que sobre se pierde.`,
    ]
      .filter(Boolean)
      .map((text) => `<p>${text}</p>`)
      .join("");
  }
  /** What can still be changed in those who are on their way. */
  const marchOrders = (m, what) => {
    const attack = m.kind === "ataque",
      // Those that go for what a house has made are still empty.
      cart = isCart(m) && !m.para?.trade?.hold;
    // Not if they lost their town, or fought their way through an outpost.
    const same = state.towns.some(
      (o) => o.id === m.origin && o.x === m.fx && o.y === m.fy,
    );
    if (draft.recall === m.id)
      return `<div class="recall"><p>Vuelven ${attack ? "sin pelear" : cart || m.gente ? "con toda la carga" : "sin llegar"}. ${same ? `Tardan lo que llevan de viaje: ${sinceTag(m.depart)}` : "Van a un pueblo tuyo por el mejor camino."}</p>${cart ? regrets(m) : ""}
        <button class="go" data-recall="${m.id}">Sí, que vuelvan</button><button class="quiet" data-keep>${attack ? "Seguir con el ataque" : "Que sigan viaje"}</button></div>`;
    return `<div class="orders">${attack ? stanceSwitch("march", m.id, m.play, "La dirijo yo") : ""}<button class="quiet" data-halt="${m.id}" aria-label="${attack ? "Cancelar" : "Que vuelvan"}: ${safe(what)}">${attack ? "Cancelar ataque" : "Que vuelvan"}</button></div>`;
  };
  /** Days of the season as they are lived in this world. */
  const long = (days) =>
    days % pace()
      ? `${(days * 24) / pace()} horas`
      : plural(days / pace(), "día", "días");
  /** The faction for this world, until the first town. */
  const picksSide = () => elective(accounts.realm) || !!state?.fuera;
  const banners = () =>
    `<div class="banners" role="group" aria-label="Facción en este mundo">${[
      2, 3, 4, 0, 1,
    ]
      .map(
        (n) =>
          `<button data-side="${n}" aria-pressed="${n === me().faction}" aria-label="${civs[n][0]}" title="${civs[n][0]}">${shield(n, me().emblem)}${country.sizes ? `<small>${fmt(country.sizes[n])}</small>` : ""}</button>`,
      )
      .join(
        "",
      )}</div>${factionSize(country.sizes, me().faction)}<p><b>${civs[me().faction][0]}.</b> ${edgeOf(me().faction, rule, civs[me().faction][1])}</p>`;
  /** Whoever invited them, and whether to begin next to that town. */
  const beside = () =>
    !!host?.room && joins(host.faction, me().faction) && draft.junto !== false;
  /** Whether to begin close to their faction. It is only what the game suggests:
   * a friend, or a province that they chose, goes first. */
  const amongKin = () =>
    gathers(accounts.realm) &&
    !beside() &&
    (draft.cerca ?? !allowed().includes(draft.province ?? host?.province));
  async function invited() {
    const from = await accounts.host();
    if (!from || ground !== accounts.place || state?.towns.length) return;
    host = from;
    // What they chose meanwhile is worth more.
    if (draft.province || draft.cerca !== undefined) draft.junto ??= false;
    charted();
    show();
  }
  function friend() {
    if (!host) return "";
    const name = safe(host.user);
    if (!host.province)
      return `<p class="convite"><b>${name}</b> te invitó, pero todavía no tiene un pueblo en este mundo.</p>`;
    return `<div class="convite"><p><b>${name}</b> te invitó. Su pueblo está en ${provinces[host.province]} y está con ${THEM[host.faction]}.</p>
      ${!joins(host.faction, me().faction) ? "" : host.room ? `<label class="check"><input type="checkbox" name="junto" ${beside() ? "checked" : ""}><span>Fundar cerca de ${name}</span></label>` : "<p>Ya no queda lugar cerca.</p>"}
      ${host.faction === me().faction ? "" : `<p class="why">Vos estás con ${THEM[me().faction]}. ${elective(accounts.realm) ? "Para fundar cerca tenés que ser de los suyos: tocá su escudo acá abajo." : "Para fundar cerca tenés que ser de los suyos: en el menú, Editar caudillo, antes de fundar."}</p>`}</div>`;
  }
  /** The provinces of their faction, those where they may begin now, which are
   * the neighbours when their land is full, and the one they chose. The server
   * knows which ones have room, and holds everybody to it. */
  const homeland = () => HOMELANDS[me().faction];
  const allowed = () => country.lands?.[me().faction] ?? homeland();
  const chosen = () =>
    [draft.province, host?.province].find((p) => allowed().includes(p)) ??
    allowed()[0];
  const spilled = () => !homeland().some((p) => allowed().includes(p));
  function soil() {
    const them = THEM[me().faction];
    return `<p>${them[0].toUpperCase()}${them.slice(1)} ${me().faction === 1 ? "arranca" : "arrancan"} en su tierra: ${eitherOf(homeland())}.${
      allowed().length && spilled()
        ? ` <b>Ya no queda lugar ahí.</b> Podés fundar al lado, en ${eitherOf(allowed())}.`
        : ""
    }</p>`;
  }
  const kinship = () =>
    gathers(accounts.realm) && !beside()
      ? `<div class="convite"><label class="check"><input type="checkbox" name="cerca" ${amongKin() ? "checked" : ""}><span>Fundar cerca de tu facción</span></label>${amongKin() ? `<p>Te buscamos un lugar libre cerca de los tuyos. Si todavía no hay nadie, en ${provinces[homeland()[0]]}.</p>` : ""}</div>`
      : "";
  function arrival() {
    const p = chosen(),
      left = allowed().length > 0;
    return `${siege.farewell()}<h2>Llegaste con un puñado de soldados</h2>
      <p>Tu caudillo trae seis lanceros y dos fusileros. ${beside() || amongKin() ? "Ponele nombre a tu pueblo." : "Elegí dónde plantarte: tocá en el mapa una de las provincias claras."}</p>
      ${age()?.reign === OVER && state.era.next ? `<p class="why"><b>La temporada terminó.</b> ${nextSeason(state.era.next)}</p>` : ""}
      ${friend()}
      ${picksSide() ? banners() : ""}
      ${beside() ? "" : soil()}
      ${kinship()}
      <form data-form="fundacion"><label${beside() || amongKin() ? " hidden" : ""}>Provincia<select name="province">${[
        ...new Set([...homeland(), ...allowed()]),
      ]
        .map((i) =>
          allowed().includes(i)
            ? `<option value="${i}" ${i === p ? "selected" : ""}>${provinces[i]}</option>`
            : `<option disabled>${provinces[i]} (sin lugar)</option>`,
        )
        .join("")}</select></label>
      ${left ? "" : '<p class="full"><b>No queda lugar para otro pueblo en todo el país.</b></p>'}
      <label>Nombre del pueblo<input name="name" minlength="2" maxlength="24" required autocomplete="off" value="${safe(draft.name ?? "")}" placeholder="Fortín Esperanza"></label>
      <button class="go" ${left || beside() ? "" : "disabled"}>Fundar</button></form>
      <p class="why">El mundo sigue aunque cierres el juego. En cualquier provincia tu primer pueblo tiene la misma tierra${left && !beside() && !amongKin() && rule(330, rule(22, p, 0), rule(22, p, 1)) === 1 ? ", aunque en esta nacen más mulas" : ""}. Durante ${long(3)} nadie puede atacarte.</p>`;
  }
  function show() {
    if (!state) return;
    const kept = document.activeElement,
      name = board.contains(kept) ? kept.name : "";
    heading = trip = null;
    // It was all seen to: the card goes away on its own.
    if (focus?.urgent && !signal(state, matters().length)) {
      focus = null;
      document.body.classList.remove("boarded");
    }
    fold(board.contains(kept) && kept.matches(":focus-visible"));
    chart.folk = focus?.nation;
    // While it is away nobody reads it: it keeps what it had as it leaves.
    if (!board.inert) {
      write(kept, name);
      truce.saw(board.querySelector("[data-stage]")?.dataset.stage);
    }
    chart.ring = tab === "mapa" && focus?.cell ? camp.ring(focus.cell) : null;
    if (tab !== "mapa") return;
    // The way they would take is on the map before anybody leaves.
    const [x, y] = focus?.cell ?? [];
    const shown =
      heading && heading.x === x && heading.y === y && heading.route.length > 3;
    chart.preview = shown ? { ...heading, note: span(heading.seconds) } : null;
    chart.redraw();
  }
  /** What the board is about now. */
  function facade() {
    return !state.towns.length
      ? arrival()
      : focus?.urgent
        ? urgent()
        : focus?.site !== undefined
          ? building(focus.site)
          : focus?.good !== undefined
            ? focus.good === PEOPLE
              ? home.census(town())
              : home.account(town(), focus.good) + depot.shared(focus.good)
            : focus?.everything
              ? depot.everything()
              : focus?.chief
                ? fame.card()
                : focus?.cerco !== undefined
                  ? siege.panel(focus.cerco)
                  : focus?.pacts && pacts.started()
                    ? pacts.panel()
                    : focus?.nation
                      ? folk.card(focus.nation)
                      : focus?.church
                        ? parish.home()
                        : focus?.mission
                          ? parish.card(focus.mission)
                          : focus?.rider
                            ? meetings.card(focus.rider)
                            : focus?.cell
                              ? cell(focus.cell) +
                                meetings.crossing(...focus.cell)
                              : overview();
  }
  /** The whole board, as text. */
  function whole() {
    mired = [];
    const page = attempt(
      facade,
      "<p>Esta parte no se pudo mostrar. El resto del juego sigue andando, y ya quedó anotado para arreglarlo.</p>",
    );
    const html = noted(
      page,
      mired.map(([time]) => time),
      bogged(
        Math.max(1, ...mired.map(([, slow]) => slow)),
        provinces[storm()?.province],
      ),
    );
    return (
      (focus
        ? `<button class="back" aria-label="Cerrar">${icon(X, 18)}</button>`
        : "") +
      (focus?.cell
        ? `<button class="coords" data-copy="${spell(...focus.cell)}" aria-label="Copiar X ${focus.cell[0]}, Y ${focus.cell[1]}">X ${focus.cell[0]} · Y ${focus.cell[1]}</button>`
        : "") +
      `<div>${html}</div>`
    );
  }
  const { draw, resume } = boxes(board, { render: whole, about: () => draft });
  /** Fills the board. Whoever was in a field called `name` goes on. */
  function write(kept, name) {
    if (draw() || !name || kept.type === "checkbox") return;
    // Whoever chooses with the arrows goes on from there.
    if (kept.type === "radio")
      board
        .querySelector(`[name="${name}"]:checked`)
        ?.focus({ preventScroll: true });
    else resume(board.querySelector(`[name="${name}"]`));
  }
  board.oninput = (e) => {
    const { name, value, checked, dataset } = e.target;
    if (name === "desde") {
      draft.desde = Number(value);
      delete draft.carga;
      return show();
    }
    if (dataset.guardia) {
      const key = Number(dataset.guardia);
      return send(
        {
          op: "vigilar",
          detener: checked,
          ...(key > 0 ? { town: key } : { post: -key }),
        },
        () =>
          notice(
            checked
              ? "La guardia va a detener chasquis."
              : "La guardia los deja pasar.",
          ),
      );
    }
    // What is sent to whoever asked for it, in the panel of the pacts.
    if (e.target.form?.dataset.do === "mandar") {
      help.choose(e.target);
      if (name === "from") show();
      return;
    }
    if (dataset.stance) {
      send({
        op: "postura",
        [dataset.stance]: Number(dataset.id),
        play: checked,
      });
      return;
    }
    if (dataset.muster) {
      const [what, said] = forge.muster(Number(dataset.muster), checked);
      return send(what, () => notice(said));
    }
    if (dataset.doors) {
      const [what, said] = sly.admit(dataset.doors, checked);
      return send(what, () => notice(said));
    }
    if ("gatepost" in dataset)
      return send({ op: "tranquera", abierta: checked }, () =>
        notice(
          checked
            ? `${pacts.started() ? "Los de tu facción y tus pactos" : "Los de tu facción"} pueden mandarte tropa.`
            : "Ya no recibís tropa que no pediste.",
        ),
      );
    if (dataset.tax)
      return send(
        { op: "gobernar", city: Number(dataset.tax), tax: Number(value) },
        () => notice("Rige desde ahora."),
      );
    if (name === "hire") return hire(Number(dataset.good), Number(value));
    if (name[0] === "t" && name.length === 2)
      draft.troops[name[1]] = Math.max(0, Math.floor(value) || 0);
    else if (/^u\d+$/.test(name))
      draft.units[name.slice(1)] = Math.max(0, Math.floor(value) || 0);
    else if (/^g\d+$/.test(name))
      draft.goods[name.slice(1)] = Math.max(0, Math.floor(value) || 0);
    else if (name === "horses" || name === "alumnos")
      draft[name] = Math.max(0, Math.floor(value) || 0);
    else if (name === "mira" || name === "cuantos") {
      draft[name] = value;
      return show();
    } else if (
      /^(hero|partida|auxiliares|demas|tasajo|mail|refill|entra|volver)$/.test(
        name,
      )
    )
      draft[name] = checked;
    else if (name === "junto") {
      draft.junto = checked;
      charted();
      return show();
    } else if (name === "cerca") {
      draft.cerca = checked;
      charted();
      return show();
    } else if (lanes.write(name, value)) return show();
    else if (name === "pass") draft.pass = value;
    else if (dataset.rule) camp.write(dataset.rule, value);
    else if (name === "food" || name === "racion")
      draft[name] = Math.max(0, Math.floor(value) || 0);
    else if (name === "play") draft.play = value === "1";
    else if (
      /^(province|give|take|amount|brazos|cuanto|every|leva|beast|heads|paga|sto|oto|mto|ogiven?|oask(ed)?|guns|parte)$/.test(
        name,
      ) ||
      /^n\d+$/.test(name)
    )
      draft[name] = Number(value);
    else draft[name] = value;
    // Of something else there is another amount, and another price.
    if (name === "trato") {
      delete draft.cuanto;
      delete draft.paga;
    }
    // The same is never on both sides.
    if (name === "give" && draft.take === draft.give) delete draft.take;
    if (name === "province") charted();
    // Another town has other soldiers.
    if (name === "mto" && draft.move === "traer")
      [draft.troops, draft.units, draft.guns] = [[0, 0, 0], [], 0];
    if (name === "amount") {
      const out = board.querySelector("output");
      if (out) out.textContent = fmt(value * Number(out.dataset.rate));
    }
    // Travel time depends on who goes and where.
    if (
      /^(t\d|u\d+|guns|hero|horses|partida|auxiliares|demas|tasajo|food|racion|pass|play|sto|oto|ogive|oask|mto|every|beast|heads|brazos|give|take|trato|cuanto|paga|parte|sitio|dura|vecino|entra|aliado)$/.test(
        name,
      )
    )
      show();
    else verify();
  };
  /** Says at once what so many hands would do, and gives the order when whoever
   * is choosing stops. */
  function hire(good, count) {
    const t = town();
    draft.hire = count;
    board.querySelector("[name=hire]").value = count;
    board.querySelector(".deal").innerHTML = home.deal(t, good, count);
    clearTimeout(hiring);
    hiring = setTimeout(async () => {
      if (busy) return hire(good, count);
      await send({ op: "conchabar", town: t.id, good, count }, () => {
        if (draft.hire === count) delete draft.hire;
      });
    }, 600);
  }
  /** Some of the explanations are folded, and stay as they were left. */
  board.addEventListener(
    "toggle",
    ({ target }) => {
      if (target.dataset.fold) draft[target.dataset.fold] = target.open;
    },
    true,
  );
  /** Every touch moves one part of the foals. The order goes out when whoever is
   * choosing stops. */
  function raiseFor(kind, less) {
    const t = town();
    draft.plan = (less ? spareFrom : favour)(
      draft.plan ?? herdOf(t).plan,
      kind,
    );
    show();
    clearTimeout(planning);
    const { plan } = draft;
    planning = setTimeout(async function tell() {
      if (busy) return void (planning = setTimeout(tell, 600));
      await send({ op: "criar", town: t.id, plan }, () => {
        if (draft.plan === plan) delete draft.plan;
      });
    }, 600);
  }
  board.onsubmit = (e) => {
    e.preventDefault();
    if (e.target.dataset.do === "mandar")
      return void help
        .help(draft.dar, e.target.elements.n?.value)
        .then(({ done, said, stop }) => {
          if (stop) return notice(stop, 4000);
          if (!done) return;
          delete draft.dar;
          show();
          notice(said ?? "Salieron las carretas.");
        });
    const kind = e.target.dataset.form,
      t = town(),
      [x, y] = focus?.cell ?? [];
    if (kind === "viveres") {
      const fields = new FormData(e.target),
        from = Number(fields.get("desde"));
      return send(
        {
          op: kind,
          town: from,
          march: Number(e.target.dataset.march),
          food: Number(fields.get("carga")),
          ...cross.chosen(
            kind,
            state.towns.find((o) => o.id === from),
          ),
        },
        () => {
          draft = nothing();
          show();
          notice("Salió la carreta con víveres.");
        },
      );
    }
    if (kind === "fundacion")
      return send(
        {
          op: "fundacion",
          name: draft.name,
          ...(beside()
            ? { junto: true }
            : amongKin()
              ? { cerca: true }
              : { province: chosen() }),
        },
        () => {
          draft = nothing();
          switchTo("pueblo");
        },
      ).then(async (done) => {
        if (done || busy || state.towns.length) return;
        // The last place may have just gone: look again where there is room.
        countryAt = 0;
        await ask({ op: "estado" }, true).catch(() => {});
        show();
      });
    if (kind === "nombrar")
      return send({ op: "nombrar", town: t.id, name: draft.name ?? t.name });
    if (kind === "cambiar")
      return send({
        op: "cambiar",
        town: t.id,
        ...swapping(),
      });
    if (kind === "enviar") {
      const { every } = draft,
        daily = every === DAILY;
      return send(
        {
          op: every ? "programar" : "enviar",
          ...cross.chosen("envio"),
          ...(every && { every }),
          ...(daily && { first: nextTime(draft.clock, now()) }),
          town: t.id,
          to: (
            state.towns.find((o) =>
              focus.cell ? o.x === x && o.y === y : o.id === draft.sto,
            ) ?? state.towns.find((o) => o !== t)
          ).id,
          ...chosenLoad(),
          ...(every && { horses: undefined, mules: undefined }),
          paso: draft.pass,
        },
        () => {
          notice(
            daily
              ? `Listo: salen todos los días a las ${draft.clock}.`
              : every
                ? "Listo: se repite solo desde ahora."
                : "Salieron las carretas.",
          );
          if (focus.cell) return look(null);
          draft.goods = nothing().goods;
          draft.every = 0;
          show();
        },
      );
    }
    if (kind === "licenciar")
      return send(
        {
          op: "licenciar",
          town: t.id,
          troops: going(t).troops,
          ...told(going(t).troops, t.troops),
        },
        () => {
          [draft.troops, draft.units] = [[0, 0, 0], []];
          show();
          notice("Dejaron las armas y volvieron con los suyos.");
        },
      );
    if (kind === "especializar") {
      const [what, said] = cavalry.order(t);
      return send(what, () => {
        delete draft.alumnos;
        show();
        notice(said);
      });
    }
    if (kind === "faenar")
      return send(
        {
          op: "faenar",
          town: t.id,
          animal: draft.beast ?? 0,
          count: draft.heads || 1,
        },
        () => {
          delete draft.heads;
          show();
          notice("Los cueros y la carne ya están en el galpón.");
        },
      );
    if (kind === "ofrecer")
      return send(
        {
          op: "ofrecer",
          ...cross.chosen("oferta"),
          town: t.id,
          ...terms(t),
          ...(draft.oto ? { to: draft.oto } : {}),
        },
        () => {
          notice("Trato propuesto. Te avisamos en los partes.");
          draft = { ...nothing(), counter: "tratos" };
          show();
        },
      );
    if (kind === "reglas")
      return send(camp.order(kind, [x, y]), () =>
        notice("La guardia ya sabe a quién dejar pasar."),
      );
    if (kind === "cruce") {
      const post = Number(e.target.dataset.salida) || undefined;
      const { troops, guns, hero, mounts, partida, unidades } = post
        ? cross.detached(post)
        : going(t);
      return send(
        {
          op: "cruce",
          post,
          town: t.id,
          march: Number(e.target.dataset.march),
          orden: e.submitter?.value,
          troops,
          unidades,
          canones: guns,
          hero,
          caballos: mounts,
          partida,
        },
        () => {
          draft = nothing();
          look(null);
          notice("La tropa salió al cruce.");
        },
      );
    }
    if (kind === "perseguir")
      return send(
        {
          op: "perseguir",
          town: t.id,
          march: draft.chase,
          ...going(t),
          caballos: going(t).mounts,
          play: usual.play(draft),
        },
        () => {
          usual.sent(draft, true);
          draft = nothing();
          show();
          notice("La tropa salió a cortarles el paso.");
        },
      );
    if (/^(socorrer|feriar|comerciar|arrear|acopiar)$/.test(kind)) {
      const panel = /^(socorrer|feriar)$/.test(kind) ? turmoil : trades,
        order = panel.order(kind, rule(14, x, y));
      if (order)
        send({ ...order[0], ...cross.chosen(kind) }, () => {
          draft = { ...nothing(), fold: draft.fold };
          show();
          notice(order[1]);
        });
      return;
    }
    if (kind === "cerco") {
      const [order, said] = siege.submit(e.target.dataset);
      return send(order, () => {
        if (order.play !== undefined) usual.sent(draft, true);
        draft = nothing();
        show();
        notice(said);
      });
    }
    if (kind === "lonja") {
      const [order, said] = lonja.order(rule(14, x, y));
      send({ ...order, ...cross.chosen(kind) }, () => {
        draft = { ...nothing(), fold: draft.fold };
        show();
        notice(said);
      });
      return;
    }
    if (kind === "levantar" || kind === "abastecer")
      return send(camp.order(kind, [x, y]), () => {
        if (kind === "levantar") usual.sent(draft, false);
        look(null);
        notice(
          kind === "levantar" ? "La guardia salió." : "Salieron las carretas.",
        );
      });
    if (kind === "faena")
      return send(lodes.order([x, y]), () => {
        usual.sent(draft, false);
        look(null);
        notice("Tu gente salió, con su guardia.");
      });
    if (kind === "defender") {
      const { food, troops, unidades } = volunteers(x, y);
      return send(
        {
          op: "defender",
          town: t.id,
          x,
          y,
          troops,
          unidades,
          food,
          paso: usual.pass(draft),
        },
        () => {
          usual.sent(draft, false);
          look(null);
          notice("La tropa salió a defenderlo.");
        },
      );
    }
    if (kind === "mover") {
      const { from, to } = moving(),
        { allied, guns: canones, hero, mounts, troops, unidades } = going(from);
      return send(
        {
          op: "marchar",
          town: from.id,
          kind: "refuerzo",
          x: to.x,
          y: to.y,
          troops,
          unidades,
          canones,
          hero: !!hero,
          caballos: mounts,
          partida: draft.partida !== false,
          auxiliares: !!allied,
          paso: usual.pass(draft),
        },
        () => {
          usual.sent(draft, false);
          draft = nothing();
          show();
          // Up there is what is on the way, with how to call them back.
          board.scrollTop = 0;
          notice(`La tropa salió hacia ${to.name}.`);
        },
      );
    }
    const what = kind === "ataque" ? mission : "";
    send(
      {
        op: "marchar",
        volver: !!draft.volver,
        town: t.id,
        kind,
        x,
        y,
        troops: going(t).troops,
        unidades: going(t).unidades,
        canones: going(t).guns,
        hero: !!draft.hero,
        caballos: going(t).mounts,
        partida: draft.partida !== false,
        auxiliares: !!going(t).allied,
        // Only an attack asks who leads.
        play: kind === "ataque" ? usual.play(draft) : true,
        name: draft.name,
        // Families who go to settle were not asked about the outposts.
        paso: kind === "fundar" ? draft.pass : usual.pass(draft),
        demas: !!draft.demas,
        ...(kind === "ataque" && larder.dries(t) && { tasajo: true }),
        ...(kind === "ataque" && { ...pacts.betrayal(), ...siege.order(what) }),
      },
      () => {
        if (kind !== "fundar") usual.sent(draft, kind === "ataque");
        look(null);
        notice(
          kind === "fundar"
            ? "Las familias salieron a fundar."
            : siege.sent(what) || "La tropa salió.",
        );
      },
    );
  };
  /** What was just unfolded opens, and its arrow turns. The board was drawn
   * again, so there is nothing for a transition to start from: it is told once,
   * after the touch, and never when the board is drawn again by itself. */
  function unfold(id) {
    const head = board.querySelector(`.fold[data-que="${id}"]`);
    if (!head || quiet()) return;
    const open = head.getAttribute("aria-expanded") === "true",
      turn = ["none", "rotate(180deg)"],
      how = { duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" };
    head.lastElementChild.animate(
      { transform: open ? turn : turn.reverse() },
      how,
    );
    if (!open) return;
    const body = head.nextElementSibling;
    body.animate(
      [
        { height: 0, paddingBlock: 0, opacity: 0, overflow: "clip" },
        { height: `${body.offsetHeight}px`, opacity: 1, overflow: "clip" },
      ],
      how,
    );
  }
  // The reports have some of the same buttons.
  news.onclick = board.onclick = (e) => {
    const b = e.target.closest("button, [data-go], [data-post]");
    if (!b) return;
    const { dataset: d } = b,
      t = town();
    if (d.reponer) {
      draft.reponer = Number(d.reponer);
      delete draft.carga;
      return show();
    }
    const action = cross.action(d);
    if (action) return send(action, () => notice("Orden recibida."));
    if (b.classList.contains("back")) look(null);
    else if (d.elect) election.open();
    else if (d.peek) {
      play();
      preview(Number(d.peek), Number(d.level), Number(d.trade) || undefined);
    } else if (d.comercio) {
      const order = trades.press(d);
      if (!order) {
        show();
        if (d.comercio === "abrir") unfold(d.que);
        return;
      }
      send(order[0], () => {
        delete draft.closing;
        show();
        notice(order[1]);
      });
    } else if (d.ware) {
      const [what, said] = region.order(t, d.ware);
      send(what, () => notice(said));
    } else if (d.copy)
      navigator.clipboard.writeText(d.copy).then(
        () =>
          notice(
            `Copiaste ${d.copy}. Quien lo pegue en el buscador llega acá.`,
          ),
        () => notice(`No se pudo copiar. Es ${d.copy}.`),
      );
    else if (d.side)
      send({ op: "bando", faction: Number(d.side) }, () => {
        if (accounts.place === MAIN)
          accounts.player.caudillo.faction = state.faction;
        // The faction's room is another one now.
        talk.close();
        talkHere();
      });
    else if (d.nation) {
      const n = Number(d.nation),
        { x, y } = lands(chart)[n - 1];
      if (tab !== "mapa") switchTo("mapa");
      chart.go(x, y);
      look({ nation: n });
    } else if (d.pact)
      send(
        { op: "pueblo", town: t.id, nation: Number(d.with), que: d.pact },
        () =>
          notice(
            {
              obsequio: "Recibieron el obsequio.",
              tratado: "Hay tratado. Mientras dure, hay paz.",
              trueque: "Trueque hecho.",
              auxiliares: `Los auxiliares ya están en ${t.name}.`,
              partida: "Se sumaron a tu partida.",
            }[d.pact],
          ),
      );
    else if (d.rider) look({ rider: d.rider });
    else if (d.chief) look({ chief: true });
    else if (d.thanks === "volver")
      send(
        {
          op: "pueblo",
          town: t.id,
          nation: state.auxiliares.nation,
          que: "despedir",
        },
        () => {
          draft = nothing();
          show();
          notice("Se volvieron a su tierra.");
        },
      );
    else if (d.thanks !== undefined) {
      draft.thanks = !!d.thanks;
      show();
    } else if (d.farewell !== undefined) {
      draft.farewell = !!d.farewell;
      show();
    } else if (d.party)
      send({ op: "partida", que: d.party, abierta: d.open === "1" }, () => {
        draft = nothing();
        show();
        notice(
          d.party === "despedir"
            ? "La partida se despidió y cada uno siguió su camino."
            : d.open === "1"
              ? "Los bandoleros que derrotes se pueden sumar."
              : "No se suman más bandoleros.",
        );
      });
    else if (d.rite)
      send(
        {
          op: "iglesia",
          town: t.id,
          que: d.rite,
          mision: Number(d.mission) || undefined,
        },
        () => {
          draft = nothing();
          show();
          notice(SAID[d.rite]);
        },
      );
    else if (d.mission) {
      const id = Number(d.mission),
        seen = parish.marks().find((m) => m.id === id);
      if (seen) {
        if (tab !== "mapa") switchTo("mapa");
        chart.go(seen.x, seen.y);
        look({ cell: [seen.x, seen.y] });
      } else look({ mission: id });
    } else if (d.bond) {
      if (d.bond === "ver") return look({ pacts: true });
      const order = pacts.press(d);
      if (!order) {
        show();
        // Who is near is only asked for when somebody wants to know.
        if (d.bond === "amparo")
          ask({ op: "estado", protectores: true }, true).catch((err) =>
            notice(err.message, 4000),
          );
        return;
      }
      send(order[0], () => {
        for (const key of ["pactar", "denuncia", "parte"]) delete draft[key];
        show();
        notice(order[1]);
      });
    } else if (d.cerco) {
      if (d.cerco === "panel") {
        const id = Number(d.town);
        // Its soldiers are the ones who may go out.
        if (state.towns.some((o) => o.id === id)) here = id;
        return look({ cerco: id });
      }
      const order = siege.press(d);
      if (!order) return show();
      send(order[0], () => {
        draft = nothing();
        show();
        notice(order[1]);
      });
    } else if (d.give) {
      draft.dar = d.give;
      show();
    } else if (d.raze) {
      draft.raze = Number(d.raze);
      show();
    } else if (d.move) {
      draft = { ...nothing(), move: d.move === draft.move ? "" : d.move };
      show();
      board
        .querySelector(".troop")
        ?.scrollIntoView({ block: sheet() ? "start" : "nearest" });
    } else if (d.chase) {
      // Both forms choose soldiers, so only one is open.
      if (draft.move) draft = nothing();
      draft.chase = Number(d.chase);
      show();
    } else if (d.deals) {
      camp.deals(d.deals, focus.cell);
      show();
    } else if (d.doors) {
      if (e.target.type === "checkbox") return;
      if (d.doors === "ver") {
        switchTo("pueblo");
        look({ site: POSTA });
        draft.puerta = true;
        return show();
      }
      const order = sly.admit(d.doors);
      if (order)
        send(order[0], () => {
          delete draft.visita;
          show();
          notice(order[1]);
        });
    } else if (d.via) {
      lanes.drop(Number(d.via));
      show();
    } else if (d.ride || d.whistle || d.pack || d.divert || d.detour) {
      const order = camp.press(d, focus?.cell);
      if (order)
        send(order[0], () => {
          notice(order[1]);
          if (focus?.cell) look(null);
        });
      else show();
    } else if (d.post) {
      const at = d.post.split(",").map(Number);
      switchTo("mapa");
      chart.go(...at, 15);
      look({ cell: at });
    } else if (d.trail) {
      const at = camp.spot(d.trail);
      if (!at) return notice("Ya llegó.");
      switchTo("mapa");
      chart.go(...at, 15);
      look({ rider: d.trail });
      // Not drawn there yet: the board could not know that it hides it.
      if (sheet()) uncover(...at);
    } else if (d.tab) switchTo(d.tab);
    else if (d.good) look({ good: Number(d.good) });
    else if (d.everything) {
      look({ everything: true });
      draft.counter = d.everything;
      show();
    } else if (d.bring) {
      // It is counted again: time went by since it was offered.
      const from = depot
        .helpers(t, d.price.split(",").map(Number))
        .find((h) => h.town.id === Number(d.bring));
      if (!from) return show();
      send(
        {
          op: "enviar",
          town: from.town.id,
          to: t.id,
          goods: from.goods,
          paso: draft.pass,
          ruta: {},
        },
        () => notice(`Salieron las carretas de ${from.town.name}.`),
      );
    } else if (d.pit) {
      const what = Number(d.pit);
      send({ op: "pausarmina", town: t.id, what, paused: !paused(t, what) });
    } else if (d.hire) {
      const { dataset, max, value } = board.querySelector("[name=hire]");
      hire(
        Number(dataset.good),
        clamp(Number(value) + Number(d.hire), 0, Number(max)),
      );
    } else if (d.trade) {
      draft.trade = Number(d.trade);
      show();
    } else if (d.shop === "preguntar") {
      draft.leaving = focus.site;
      show();
    } else if (d.shop) {
      delete draft.leaving;
      const name = tradeName(t, focus.site);
      send({ op: "negocio", town: t.id, what: focus.site, que: d.shop }, () =>
        notice(
          {
            abrir: `${name}: abierto otra vez.`,
            cerrar: `${name}: cerrado. Podés volver a abrir cuando quieras.`,
            dejar: "El lugar quedó libre.",
          }[d.shop],
        ),
      );
    } else if (d.foals) raiseFor(Number(d.foals), d.less);
    else if (d.letter) {
      const room = talk.write({
        user: d.letter,
        name: d.letter,
        faction: Number(d.faction),
      });
      switchTo("charla");
      page.enter(room);
      page.focus();
    } else if (d.site) {
      switchTo("pueblo");
      look({ site: Number(d.site) });
    } else if (d.do === "build" || d.do === "wait")
      send({
        op: "construir",
        town: t.id,
        what: focus.site,
        trade: t.levels[focus.site] ? undefined : draft.trade,
        nivel: Number(d.level),
        espera: d.do === "wait" || undefined,
      });
    else if (d.do === "unwait")
      send({ op: "quitarobra", town: t.id, what: Number(d.what) }, () =>
        notice("La quitaste. No habías pagado nada."),
      );
    else if (d.do === "mayor")
      send({
        op: "mayor",
        town: t.id,
        what: Number(d.place),
        nivel: Number(d.level),
      });
    else if (d.do === "patch")
      send({ op: "mayor", que: "reparar", town: t.id });
    else if (d.do === "fell") {
      delete draft.halt;
      send(
        { op: "mayor", que: "cancelar", town: t.id, obra: Number(d.job) },
        () => {
          notice("Cancelaste la obra mayor. Volvió la mitad.");
          show();
        },
      );
    } else if (d.do === "halt" || d.do === "unhalt") {
      draft.halt = d.do === "halt" ? Number(d.job) : undefined;
      show();
    } else if (d.do === "halted") {
      const obra = Number(d.job),
        job = t.jobs.find((j) => j.id === obra),
        name = job ? titleOf(t, job.what) : "La obra";
      delete draft.halt;
      send({ op: "cancelarobra", town: t.id, obra }, () => {
        const next = begun(
          t,
          state.towns.find((o) => o.id === t.id),
        );
        notice(
          `${name}: obra cancelada.${next ? ` Empezó la que esperaba: ${titleOf(t, next.what)}.` : ""}`,
          5000,
        );
        show();
      });
    } else if (d.do === "train")
      send({
        op: "entrenar",
        town: t.id,
        what: Number(d.k),
        count: clamp(draft["n" + d.k] ?? 1, 1, 50),
      });
    else if (d.craft) {
      draft.craft =
        draft.craft === Number(d.craft) ? undefined : Number(d.craft);
      show();
    } else if (d.do === "lanzas" || d.do === "mejorar") {
      const [what, said] = (d.do === "lanzas" ? forge : craft).order(t);
      send(what, () => notice(said));
    } else if (d.do === "piezas") {
      const [what, said] = guns.order(t);
      send(what, () => notice(said));
    } else if (d.guns) {
      draft.guns = Number(d.guns);
      show();
    } else if (d.do === "llamar" || d.do === "noleva" || d.do === "leva") {
      const order = callUp(d, {
        draft,
        least: state.leva,
        taps: e.detail,
        town: t.id,
      });
      if (order)
        send(order, () => {
          delete draft.sure;
          delete draft.leva;
          show();
        });
      else show();
    } else if (d.step) {
      const input = b.parentNode.querySelector("input"),
        { min, max } = input;
      input.value = clamp(
        (Number(input.value) || 0) + Number(d.step),
        Number(min) || 0,
        max === "" ? Infinity : Number(max),
      );
      // As if it had been written.
      input.dispatchEvent(new Event("input", { bubbles: true }));
    } else if (d.max) {
      draft["n" + d.max] = Math.max(1, Number(d.n));
      show();
    } else if (d.amount) {
      draft.amount = Number(d.amount);
      show();
    } else if (d.all) {
      const from = moving()?.from ?? t;
      draft.troops[d.all] = reserve(from.troops, fame.spare(from)).common[
        d.all
      ];
      show();
    } else if (d.unit) {
      const from = moving()?.from ?? t;
      draft.units[d.unit] = reserve(from.troops, fame.spare(from)).units[
        d.unit
      ];
      show();
    } else if (d.horses) {
      draft.horses = Number(d.horses);
      show();
    } else if (d.alumnos) {
      draft.alumnos = Math.max(1, Number(d.alumnos));
      show();
    } else if (d.oficio) {
      draft.oficio = Number(d.oficio);
      show();
    } else if (d.lesson) {
      larder.press(d.lesson === "1");
      show();
    } else if (d.fit) {
      Object.assign(draft, shrink(draft, d.fit.split(",").map(Number)));
      show();
    } else if (d.aid) {
      draft.aid = Number(d.aid);
      show();
    } else if (d.fill) {
      const rest = sum(inCarts()) - draft.goods[d.fill];
      draft.goods[d.fill] = isBeast(Number(d.fill))
        ? has(t, d.fill)
        : Math.floor(clamp(room(rule, t, SHOP) - rest, 0, has(t, d.fill)));
      show();
    } else if (d.counter) {
      draft.counter = d.counter;
      show();
    } else if (d.feed) {
      here = Number(d.from);
      switchTo("pueblo");
      look({ site: SHOP });
      draft.counter = "mandar";
      draft.sto = Number(d.feed);
      show();
    } else if (d.barter) {
      here = Number(d.barter);
      switchTo("pueblo");
      look({ site: SHOP });
      draft.counter = "tratos";
      draft.oto = Number(d.to ?? 0);
      if ("herd" in d) [draft.ogive, draft.oask] = [finest(town()), GOLD];
      show();
      // Whoever came to propose something finds the form at once.
      if (d.to)
        board
          .querySelector("[data-form=ofrecer]")
          ?.scrollIntoView({ block: "start" });
    } else if ("drover" in d) {
      look({ site: SHOP });
      draft.counter = t.levels[SHOP] < OPENS ? "ciudades" : "tratos";
      [draft.ogive, draft.oask] = [finest(t), GOLD];
      show();
      board
        .querySelector("[data-form=ofrecer]")
        ?.scrollIntoView({ block: "start" });
    } else if ("muleteer" in d) {
      look({ site: SHOP });
      // The cities that sell them, and the form for a deal, in case it is one.
      draft.counter = "ciudades";
      [draft.ogive, draft.oask] = [GOLD, MULE];
      show();
      board.querySelector("[data-herds]")?.scrollIntoView({ block: "center" });
    } else if (d.accept) {
      // The other deals stay in sight, even if none of them is for you.
      draft.counter = "tratos";
      send(
        {
          op: "aceptar",
          town: t.id,
          offer: Number(d.accept),
          ...cross.chosen("trato" + d.accept),
        },
        () => notice("Trato hecho. Ya salieron para allá."),
      );
    } else if (d.suspend)
      send({ op: "suspender", convoy: Number(d.suspend) }, () =>
        notice("Cancelaste el envío. Lo que ya salió llega igual."),
      );
    else if (d.withdraw)
      send({ op: "retirar", offer: Number(d.withdraw) }, () =>
        notice("Retiraste el trato y volvió lo que ofrecías."),
      );
    else if (d.truce === "cerrar") {
      truce.close();
      show();
    } else if (d.truce === "avisos") phone.open();
    else if (d.truce) {
      here = Number(d.town);
      switchTo("pueblo");
      look({ site: Number(d.place) });
    } else if (d.visit) {
      here = Number(d.visit);
      switchTo("pueblo");
    } else if (d.fight) fight(d.fight);
    else if (d.skip) send({ op: "postura", battle: d.skip, play: false });
    else if (d.deal)
      send(
        { op: "tratar", town: Number(d.town), play: d.deal === "1" },
        () => d.deal === "1" && notice("Trato hecho. Acá nadie vio nada."),
      );
    else if (d.parley)
      send(
        { op: "parlamentar", town: Number(d.town), march: Number(d.parley) },
        () => notice("Aceptaron y se vuelven."),
      );
    else if (d.lent) {
      // Those who are still on their way have an "m" before their number.
      draft.lent = d.lent[0] === "m" ? d.lent : Number(d.lent);
      show();
    } else if ("gatepost" in d) {
      if (d.gatepost !== "ver") return;
      switchTo("pueblo");
      look({ site: HOME });
      draft.tranquera = true;
      return show();
    } else if (d.turnback)
      send(turnBack(d.turnback), () => notice("Pegaron la vuelta."));
    else if (d.dismiss)
      send(sendBack(d.dismiss), () => notice("Se van para su pueblo."));
    else if (d.halt || "keep" in d) {
      draft.recall = Number(d.halt);
      show();
    } else if (d.verdict)
      send({
        op: "cabildo",
        asunto: Number(d.matter),
        fallo: Number(d.verdict),
      });
    else if (d.recall)
      send({ op: "volver", march: Number(d.recall) }, () =>
        notice("Pegaron la vuelta."),
      );
    else if (d.do === "wells") send({ op: "pozos", town: t.id });
    else if (d.seize) {
      const [x, y] = d.seize.split(",").map(Number);
      here = Number(d.town);
      switchTo("mapa");
      chart.go(x, y, 18);
      look({ cell: [x, y] });
    } else if (d.go) {
      switchTo("mapa");
      chart.go(...d.go.split(",").map(Number), 15);
    }
  };

  // News ------------------------------------------------------------------------
  const loot = (goods) =>
    goods && sum(goods)
      ? `<div class="party">${goods.map((v, r) => (v ? `<span>${tile(DEALT[r])}${fmt(v)}</span>` : "")).join("")}</div>`
      : "";
  function detail(r) {
    if (!knows(r)) return "";
    if (r.kind === "oferta") {
      const [give, given, ask, asked] = r.terms;
      return `<p>Desde ${safe(r.from ?? "")} te dan ${amountOf(give, given)} y piden ${amountOf(ask, asked)}. Se acepta en el mercado.</p>`;
    }
    if (r.kind === "peaje")
      return r.tolls
        .map(
          (t) =>
            `<p>En ${safe(t.place)}, de ${safe(t.user)}:</p>${loot(t.loot) || "<p>No tenían nada que cobrar.</p>"}`,
        )
        .join("");
    const turned = rerouted(r, {
      name: (x, y) => stopAt(x, y, old())?.[3] ?? nameOf(x, y),
      span,
    });
    if (turned) return turned;
    if (r.kind === "cerrado")
      return `<p>El puesto es de ${safe(r.user)} y no había otro camino.</p>`;
    if (r.kind === "partida") {
      const [soldiers, villagers] = [r.gone.slice(0, 3), r.gone[3]];
      return `${sum(soldiers) ? `<p>No había con qué pagarles o darles de comer, y dejaron las armas:</p>${party(soldiers)}` : ""}${villagers ? `<p>Por hambre se ${villagers === 1 ? "fue un aldeano" : `fueron ${fmt(villagers)} aldeanos`}.</p>` : ""}${r.back ? `<p>No había qué comer, y ${r.back === 1 ? "una persona se volvió" : `${fmt(r.back)} personas se volvieron`} a ${safe(r.home ?? "tu otro pueblo")}.</p>` : ""}${r.dead ? `<p>No hubo comida y ${r.dead === 1 ? "murió una persona" : `murieron ${fmt(r.dead)} personas`}. Los más chicos y los mayores son los que menos aguantan.</p>` : ""}${sum(r.animals ?? []) ? `<p>Faltó comida para los animales y se perdieron ${lostAnimals(r.animals)}. Los que no tienen pasto comen del galpón: si no alcanza, faená algunos en el Establo.</p>` : ""}`;
    }
    if (r.kind === "escasez")
      return `<p>Tienen hasta las ${hour(r.until)}. Mandales una carreta desde el mapa.</p>`;
    if (r.kind === "fundar" && r.land)
      return `<p>La tierra tiene lugar para ${describe(r.land)}.</p>`;
    if (r.kind !== "batalla")
      return (
        lodes.detail(r) ||
        sly.detail(r) ||
        saddlebag.detail(r) ||
        settling.detail(r) ||
        home.detail(r, state.towns) ||
        pits.detail(r, state.towns) ||
        allies.detail(r) ||
        mounted.detail(r) ||
        folk.detail(r) ||
        parish.detail(r) ||
        strayed(r) ||
        larder.detail(r) ||
        turmoil.detail(r) ||
        lonja.detail(r) ||
        trades.detail(r) ||
        election.detail(r) ||
        pacts.detail(r) ||
        siege.detail(r) ||
        `${r.troops && sum(r.troops) ? party(r.troops) : ""}${loot(r.loot)}`
      );
    const row = (name, before, after, hero, fell) =>
      `<tr><th>${name}</th>${before.map((n, i) => `<td>${n ? `${after[i]} <small>de ${n}</small>` : "–"}</td>`).join("")}<td>${hero ? (fell ? "Herido" : "En pie") : "–"}</td></tr>`;
    return `<table><thead><tr><th>Quedaron</th><th>Lanceros</th><th>Fusileros</th><th>Jinetes</th><th>Caudillo</th></tr></thead><tbody>
      ${row(safe(r.name), r.sent, r.left, r.hero, r.heroFell)}${row(safe(r.foeName), r.foe, r.foeLeft, r.foeHero, r.foeHeroFell)}</tbody></table>${ranksOf.roll(r)}${lostGuns(r, plural, safe)}${cavalry.detail(r)}${defence(r, bench)}${mounted.stood(r)}${allies.stood(r)}${care.detail(r)}${ranksOf.gathered(r)}${gear(r)}${sum(r.loot) ? `<p>${r.side ? "Se llevaron" : "Te llevaste"}</p>` : ""}${loot(r.loot)}${region.detail(r)}${r.spoils ? `<p>Dejaron atrás</p>${loot(r.spoils)}` : ""}${parish.detail(r)}${turmoil.detail(r)}${r.horses ? `<p>${r.horses === 1 ? "Te quedaste con un caballo" : `Te quedaste con ${fmt(r.horses)} caballos`} de los caídos.</p>` : ""}${larder.detail(r)}${fame.detail(r)}`;
  }
  function paper() {
    news.innerHTML = `<h1>Partes</h1>${
      state.reports.length
        ? state.reports
            .map((r) => {
              // One that cannot be told does not hide the others.
              const body = attempt(() => detail(r) + unmet(r), "");
              const tone = r.kind === "batalla" ? (r.won ? "won" : "lost") : "";
              return `<details class="${tone} ${r.seen ? "" : "fresh"}" ${r.id === draft.open ? "open" : ""}><summary><span>${attempt(() => headline(r), "Parte")}</span><small>${day(r.at)}</small></summary>${body}</details>`;
            })
            .join("")
        : "<p>Todavía no hay noticias.</p>"
    }`;
  }

  // Whole screen ------------------------------------------------------------------
  function charted() {
    if (!chart || !state) return;
    const own = new Set(state.towns.map((t) => t.id)),
      mates = pacts.mates();
    const towns = country.towns
      .filter((t) => !own.has(t[0]))
      .map(([id, x, y, city, faction, name, user, size, , at = 0]) => ({
        id,
        at,
        friend: mates.has(user),
        x,
        y,
        city,
        faction,
        name,
        size,
      }));
    for (const t of state.towns)
      towns.push({
        ...t,
        at: 0,
        faction: me().faction,
        mine: true,
        size: sum(t.levels.slice(0, 10)),
      });
    if (showRich && state.towns.length) rich ??= riches(rule);
    chart.rich =
      showRich && state.towns.length
        ? vacant(rich, [...towns, ...parish.marks()])
        : [];
    chart.update({
      towns,
      cleared: country.cleared,
      isRevised: pacts.started(),
      marches: [
        ...state.marches,
        ...(state.incoming ?? []).map((m) => ({ ...m, kind: "venta" })),
        ...state.threats.map((m) => ({ ...m, kind: "ataque", hostile: true })),
        ...(state.robos ?? []).map((m) => ({
          ...m,
          kind: "vuelta",
          hostile: true,
        })),
      ],
      me: me().faction,
      rides: state.rides,
      camps: state.towns.length ? folk.camps() : [],
      missions: state.towns.length ? parish.marks() : [],
      ruins: country.ruinas ?? [],
      troubles: turmoil.marks(),
      sieges: country.sitios ?? [],
      sight: state.towns.length ? country.sight : null,
      veins: state.towns.length ? lodes.marks() : [],
      posts: [
        ...(state.posts ?? []).map((p) => ({
          ...p,
          faction: me().faction,
          mine: true,
          empty: !sum(p.troops),
          shut: isBarred(p.rules?.resto, pacts.started()),
        })),
        ...(country.posts ?? [])
          .filter((p) => !(state.posts ?? []).some((o) => o.id === p[0]))
          .map(([id, kind, x, y, faction, name, user, at, fee, shut]) => ({
            shut: isBarred(fee, pacts.started(), shut),
            id,
            kind,
            x,
            y,
            faction,
            name,
            user,
            at,
          })),
      ].filter((p) => p.kind !== CAMP),
      armies: (country.armies ?? []).map(
        ([id, x, y, vx, vy, faction, cart, user, size, until]) => ({
          id,
          x,
          y,
          vx,
          vy,
          faction,
          cart,
          user,
          size,
          until,
          since: country.now,
        }),
      ),
      deals: state.deals,
      dry: country.dry,
      drying: country.drying,
      storm: storm(),
      rain: showers(
        rule,
        age()?.day,
        country.dry.map(([p]) => p),
        storm()?.province,
      ),
      province:
        state.towns.length || beside() || amongKin() ? 0 : (chosen() ?? 0),
      lands: state.towns.length ? [] : allowed(),
    });
  }
  /** Those of a town who work somewhere else. */
  const outside = (t) =>
    sum(
      (state.posts ?? [])
        .filter((p) => p.kind === CAMP && p.town === t.id)
        .map((p) => p.hands),
    );
  function counts() {
    const t = town();
    const folks = t.people + t.mouths;
    root.querySelector("#places span").innerHTML =
      `<b>${stages[growth(t.levels)]}${street.fame(t) ? "<i> comercial</i>" : ""}</b> ${plural(folks, "habitante", "habitantes")}`;
    const s = sums(t);
    root.querySelectorAll("#r-stock > button").forEach((el, r) => {
      const b = el.querySelector("b"),
        small = el.querySelector("small");
      if (r === PEOPLE) {
        const lacking = home.missing(t),
          want = `${lacking === 1 ? "falta" : "faltan"} ${fmt(lacking)}`;
        b.textContent = `${fmt(folks)}/${fmt(t.room)}`;
        small.textContent = lacking ? want : "gente";
        el.classList.toggle("lacking", lacking > 0);
        el.dataset.tip = `Gente: ${fmt(folks)}, hay lugar para ${fmt(t.room)}\n${lacking ? `${want[0].toUpperCase() + want.slice(1)} ${lacking === 1 ? "peón" : "peones"}: el pueblo rinde menos\n` : ""}${fmt(s.idle)} sin tarea\n${fmt(recruitable(rule, t, 2))} hombres para reclutar\n${fmt(t.mouths - outside(t))} de tropa${outside(t) ? `\n${fmt(outside(t))} trabajando afuera` : ""}${heart.tip(t)}`;
        el.setAttribute("aria-label", el.dataset.tip);
        return;
      }
      const v = has(t, r),
        limit = cap(t),
        rate = t.rates[r] * pace();
      b.textContent = fmt(v);
      small.textContent = inflow(v, limit, rate, fmt);
      el.classList.toggle("full", v >= limit);
      el.classList.toggle("falling", rate < 0);
      el.lastElementChild.style.transform = `scaleX(${clamp(v / limit, 0, 1)})`;
      el.dataset.tip = `${wares[r]}\nEntran ${fmt(rate)} por hora${r === FOOD ? ", ya descontado lo que se come" : r === GOLD ? ", ya descontado lo que se paga" : r === WOOD && s.burnt ? ", ya descontada la leña" : ""}\nCapacidad ${fmt(limit)}${v >= limit ? ". Galpón lleno." : rate > 0 ? `, se llena en ${span(((limit - v) / rate) * 3600)}` : rate < 0 && v > 0 ? `, se termina en ${span((v / -rate) * 3600)}` : ""}`;
      el.setAttribute("aria-label", el.dataset.tip);
    });
  }
  /** What moment of history this world goes through. */
  function age() {
    if (!state?.era || !rule) return;
    const day = dayOf(state.era, now(), pace());
    const reign = rule(80, day);
    return {
      // Once it is over there is one more: how this world ended.
      begun: rule(71, day) + (reign === OVER ? 1 : 0),
      day,
      next: state.era.next,
      pace: pace(),
      prologue: rule(71, 0),
      reign,
      rule,
    };
  }
  function dated() {
    const button = root.querySelector("#r-era"),
      era = age();
    button.hidden = root.querySelector("#r-score").hidden = !era;
    if (!era) return;
    const text = dateOf(rule(70, era.day));
    if (button.textContent !== text) button.firstChild.textContent = text;
    const fresh = waiting() > 0;
    button.classList.toggle("nuevo", fresh);
    const turn = effect(rule, rule(71, era.day) - 1);
    button.dataset.tip = `${fresh ? "Hay un capítulo nuevo" : "La crónica"}${turn && era.reign !== OVER ? `\n${turn}` : ""}`;
  }
  /** The clocks and the prices of the board. */
  function reckon() {
    for (const el of board.querySelectorAll("[data-since]"))
      el.textContent = span(-left(Number(el.dataset.since)));
    const t = town();
    for (const el of board.querySelectorAll(".price [data-r]")) {
      const payer =
        state.towns.find((o) => o.id === Number(el.parentNode.dataset.t)) ?? t;
      el.classList.toggle(
        "lack",
        has(payer, el.dataset.r) < Number(el.dataset.v),
      );
    }
    const wait = board.querySelector("[data-held]");
    if (wait && t.espera) wait.textContent = works.now(t);
    const why = board.querySelector("[data-why]");
    if (why) why.textContent = short(t, why.dataset.why.split(",").map(Number));
    verify();
  }
  function ticking() {
    attempt(dated);
    if (!state) return;
    attempt(overcast);
    if (!state.towns.length) return;
    attempt(counts);
    for (const el of document.querySelectorAll(
      ":is(#realm, #dialog.enmarcha, #dialog.eleccion) [data-until]",
    ))
      el.textContent = ("lasting" in el.dataset ? lasting : span)(
        left(Number(el.dataset.until)),
      );
    if (!board.inert) attempt(reckon);
    if (tab === "pueblo") attempt(labels);
    if (
      tab === "mapa" &&
      (state.marches.length ||
        state.threats.length ||
        state.robos?.length ||
        state.incoming?.length ||
        state.rides?.length ||
        country.armies?.length)
    )
      chart.redraw();
  }
  function badges() {
    const fresh = state.reports.filter((r) => !r.seen).length,
      alarms =
        state.battles.length +
        state.threats.length +
        (state.robos?.length ?? 0) +
        (state.alarms?.length ?? 0) +
        state.deals.length +
        proposals(offers(), state.towns).length;
    for (const [which, n, what] of [
      ['[data-tab="partes"]', tab === "partes" ? 0 : fresh, "sin leer"],
      ['[data-tab="pueblo"]', alarms, "por atender"],
      ['[data-tab="charla"]', tab === "charla" ? 0 : talk.waiting, "sin leer"],
      ["#r-running", running(state), "en curso"],
    ]) {
      const button = root.querySelector(which),
        b = button.querySelector("b");
      b.hidden = !n;
      b.textContent = n > 99 ? "99+" : n;
      // Read aloud, the name and the number would be one word: «Partes1».
      const name = button.querySelector("span").textContent;
      if (n) button.setAttribute("aria-label", `${name}, ${n} ${what}`);
      else button.removeAttribute("aria-label");
    }
    document.title =
      (alarms + fresh ? `(${alarms + fresh}) ` : "") + "Caudillos";
  }
  function refresh() {
    const founded = state.towns.length > 0;
    root.classList.toggle("landing", !founded);
    if (!founded && tab !== "mapa") tab = "mapa";
    // What they were looking at is over: another town, another part of the
    // game, or it was already built.
    if (
      peek &&
      (tab !== "pueblo" ||
        town()?.id !== peek.town ||
        town().levels[peek.site] !== peek.from)
    )
      lower();
    // What hangs from the header leaves room for the numbers of the columns.
    root.classList.toggle("charted", tab === "mapa");
    finder.hidden = !founded;
    const leader = me();
    document.documentElement.style.setProperty(
      "--divisa",
      cloth(leader.faction),
    );
    root.querySelector(".pennant").innerHTML = shield(
      leader.faction,
      leader.emblem,
      honour(accounts.player.brought),
    );
    const select = root.querySelector("select[aria-label='Asentamiento']");
    listing(
      select,
      state.towns
        .map((t) => `<option value="${t.id}">${safe(t.name)}</option>`)
        .join(""),
      here,
    );
    for (const b of root.querySelectorAll("nav [data-tab]"))
      b.setAttribute("aria-pressed", b.dataset.tab === tab);
    pais.hidden = sources.hidden = tab !== "mapa";
    plots.hidden = tab !== "pueblo";
    root.querySelector("#places").hidden = tab !== "pueblo";
    root.querySelector("#riches").hidden = tab !== "mapa" || !founded;
    news.hidden = tab !== "partes";
    root.querySelector("#talk").hidden = tab !== "charla";
    setMood(founded && growth(town().levels) > 1 ? "pueblo" : "campo");
    field.style.visibility = tab === "pueblo" ? "visible" : "hidden";
    // Each part by itself: something odd in one of them is counted, and the
    // rest of the game goes on.
    const parts = [
      founded && counts,
      tab === "pueblo" && raise,
      tab === "pueblo" && labels,
      tab === "mapa" && inset,
      tab === "mapa" && charted,
      tab === "partes" && paper,
      tab === "charla" && (() => page.refresh()),
      show,
      badges,
      ongoing.draw,
    ];
    for (const part of parts) if (part) attempt(() => part());
  }
  // On an upright phone the board is a sheet at the bottom, else a column.
  const sheet = () => innerWidth <= 860 && innerHeight >= innerWidth;
  const column = () => (innerWidth <= 860 ? 270 : 312) * size.now;
  /** What the notch, the clock and the round corners of the screen take from
   * above, the right, below and the left: see bordes.css. */
  const edges = () => {
    const { paddingTop, paddingRight, paddingBottom, paddingLeft } =
      getComputedStyle(root);
    return [paddingTop, paddingRight, paddingBottom, paddingLeft].map(
      (p) => (parseFloat(p) || 0) * size.now,
    );
  };
  /** What the board takes from the right and from below. A card that comes by
   * itself does not count: it goes over the picture, without moving it. */
  const taken = () => {
    const [, right, bottom] = edges();
    return sheet()
      ? [0, bottom + 56 * size.now + (bar.hidden ? 0 : innerHeight * 0.32)]
      : [bar.hidden ? 0 : right + column(), 0];
  };
  function inset(still = false) {
    const low = sheet(),
      founded = state.towns.length > 0,
      tabs = root.querySelector("#tabs"),
      [above, aside, below, left] = edges();
    const room = {
      low,
      right: low || (founded && bar.hidden) ? 0 : aside + column(),
      bottom: low
        ? below + (56 + (founded ? 0 : board.offsetHeight)) * size.now
        : 0,
      top: above + (lost ? 76 : 44) * size.now,
      left,
      tabs: below + tabs.offsetHeight * size.now,
      size: size.now,
    };
    if (still) chart.refit(room);
    else chart.inset = room;
    sources.style.right = low ? "8px" : "auto";
    sources.style.left = low ? "auto" : "8px";
    sources.style.bottom = low ? "auto" : `${tabs.offsetHeight + 42}px`;
    sources.style.top = low ? "120px" : "auto";
    // Newcomers see the whole country before choosing.
    if (!state.towns.length && !chart.moved) chart.scale = chart.least;
  }
  function switchTo(id) {
    if (!state) return;
    const from = tab;
    tab = id;
    focus = null;
    draft = { ...nothing(), province: draft.province };
    document.body.classList.remove("boarded");
    refresh();
    board.scrollTop = 0;
    if (id === "mapa") {
      const t = town();
      if (from !== "mapa" && t) chart.go(t.x, t.y, 15);
      chart.select(null);
      if (Date.now() - countryAt > 25_000) poll();
    }
    if (id === "charla") page.enter();
    if (id === "partes" && state.reports.some((r) => !r.seen)) {
      draft.open = state.reports[0].id;
      paper();
      ask({ op: "leer" }, true).catch(() => {});
    }
  }
  root.querySelector("nav").onclick = (e) => {
    const b = e.target.closest("[data-tab]");
    if (b) {
      switchTo(b.dataset.tab);
      play();
    }
  };
  root.querySelector("#r-running").onclick = () => {
    if (!state) return;
    play();
    ongoing.show();
  };
  root.querySelector("select").onchange = (e) => {
    here = Number(e.target.value);
    area = 0;
    draft = nothing();
    look(null);
    refresh();
    if (tab === "mapa") chart.go(town().x, town().y);
  };
  root.querySelector("#r-stock").onclick = (e) => {
    const good = Number(e.target.closest("button")?.dataset.good ?? -1);
    if (good < 0) return;
    if (tab !== "pueblo" && tab !== "mapa") switchTo("pueblo");
    play();
    look(focus?.good === good ? null : { good });
  };
  const finder = root.querySelector("#r-find"),
    asked = finder.elements.find,
    list = finder.querySelector("#found");
  let finds = [],
    marked = -1;
  /** Which one of the list goes with Enter. */
  const choose = (n) => {
    marked = n;
    [...list.children].forEach((li, i) =>
      li.setAttribute("aria-selected", i === n),
    );
    if (n < 0) asked.removeAttribute("aria-activedescendant");
    else asked.setAttribute("aria-activedescendant", `found-${n}`);
    list.children[n]?.scrollIntoView({ block: "nearest" });
  };
  const suggest = (places) => {
    finds = places;
    list.innerHTML = places
      .map(({ name, x, y, user, faction, wide }, n) => {
        const whose = user
          ? `De ${safe(user)}, ${civs[faction][0]}`
          : wide
            ? "Provincia"
            : provinces[land(x, y)] || "";
        return `<li id="found-${n}" role="option">${user ? banner(faction) : icon(MapPin, 20)}<span>${safe(name)}<small>${whose}</small></span></li>`;
      })
      .join("");
    list.hidden = !places.length;
    asked.setAttribute("aria-expanded", !list.hidden);
    choose(-1);
  };
  const goTo = (at) => {
    suggest([]);
    // On a phone the keyboard would hide the place.
    asked.blur();
    play();
    if (tab !== "mapa") switchTo("mapa");
    chart.go(at.x, at.y, at.wide ? 9 : 18);
    look(at.wide ? null : { cell: [at.x, at.y] });
  };
  asked.oninput = asked.onfocus = () =>
    suggest(matches(asked.value, known()).slice(0, 20));
  asked.onblur = () => suggest([]);
  asked.onkeydown = (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step && finds.length) {
      e.preventDefault();
      const n = marked < 0 && step < 0 ? 0 : marked;
      choose((n + step + finds.length) % finds.length);
    } else if (e.key === "Escape" && finds.length) {
      e.preventDefault();
      e.stopPropagation();
      suggest([]);
    }
  };
  // The list goes away when the box loses the focus: it has to keep it. On an
  // iPhone only stopping mousedown does it, and not pointerdown.
  list.onmousedown = (e) => e.preventDefault();
  list.onclick = (e) => {
    const li = e.target.closest("li");
    if (li) goTo(finds[[...list.children].indexOf(li)]);
  };
  finder.onsubmit = (e) => {
    e.preventDefault();
    const at =
      finds[marked] ?? seek(asked.value, known(), [chart.cols, chart.rows]);
    if (at.error) {
      asked.select();
      return notice(at.error, 4500);
    }
    goTo(at);
  };
  root.querySelector("#riches").onclick = (e) => {
    showRich = !showRich;
    e.currentTarget.setAttribute("aria-pressed", showRich);
    play();
    charted();
    // From far away they are not drawn: get close enough to see them.
    if (showRich) chart.closer();
  };
  root.querySelector("#r-menu").onclick = menu;
  root.querySelector("#r-era").onclick = chronicle;
  root.querySelector("#r-score").onclick = score;
  root.querySelector("#r-leader").onclick = () => {
    switchTo("pueblo");
  };
  addEventListener("resize", () => {
    if (root.hidden || !state) return;
    inset();
    chart.redraw();
  });
  addEventListener("offline", () => cut("away"));
  addEventListener("online", () => poll());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden || root.hidden || !state) return;
    poll();
    talk.wake();
    if (tab === "charla") page.draw();
  });

  const talkHere = () =>
    talk.open(
      location.origin.replace(/^http/, "ws") +
        "/api/dominios/charla?mundo=" +
        accounts.place,
    );
  /** Another world: nothing of the one before is of any use. */
  function forget() {
    help.forget();
    state = undefined;
    country = { towns: [], cleared: [], dry: [], posts: [], armies: [] };
    countryAt = here = area = 0;
    draft = nothing();
    focus = heading = null;
    tab = "pueblo";
    if (chart) chart.moved = 0;
  }
  return {
    /** Nothing is happening that somebody has to see at once. */
    get peace() {
      return !!state && !dangers(state).length;
    },
    get on() {
      return !root.hidden;
    },
    /** The interface is drawn at another size: what is under it makes room. */
    resize(change) {
      const before = !root.hidden && state && taken();
      change();
      if (!before) return;
      recentre(before);
      if (tab !== "mapa") return;
      inset();
      chart.redraw();
    },
    /** Whether caudillos may already sign pacts here. */
    get pacts() {
      return pacts.started();
    },
    get sieges() {
      return siege.open();
    },
    /** Which part of the world is on screen. */
    get tab() {
      return tab;
    },
    /** Something is on its way, or half written. */
    get engaged() {
      return (
        busy ||
        page.writing ||
        [...root.querySelectorAll("input, textarea")].some(
          (el) =>
            /^(text|number)/.test(el.type) && el.value !== el.defaultValue,
        )
      );
    },
    async open(report) {
      const loaded = await engine();
      module = loaded.module;
      rule = loaded.rule;
      ways ??= pathfinder(module);
      sums ??= ledger(module);
      world = await stage();
      if (!chart) {
        chart = new Chart(pais, rule, (x, y) => {
          if (state.towns.length) return look({ cell: [x, y] });
          const p = land(x, y);
          if (allowed().includes(p)) {
            draft.province = p;
            draft.junto = draft.cerca = false;
            charted();
            show();
          } else if (allowed().length)
            notice(`Tu facción arranca en ${eitherOf(allowed())}.`);
        });
        chart.clock = now;
        chart.slips = () =>
          hanging("#riches, #r-find, #sources").map((r) => ({
            box: [r.left, r.top, r.right, r.bottom],
          }));
        chart.meet = (rider) => look({ rider });
      }
      villageKey = "";
      if (ground !== accounts.place) forget();
      ground = accounts.place;
      document.body.classList.add("reign");
      document.body.classList.remove("entry", "fighting", "boarded");
      focus = null;
      root.hidden = false;
      try {
        await ask({ op: "estado" });
        host = null;
        switchTo(state.towns.length ? (report ? "partes" : "pueblo") : "mapa");
        if (!state.towns.length) invited();
        const who = accounts.player.user + " " + accounts.place;
        if (speaker !== who) {
          talk.close();
          talk.reset();
          page.forget();
          speaker = who;
        }
        const chat = accounts.player.chat;
        root.querySelector("[data-tab=charla]").hidden = !chat;
        if (chat) talkHere();
      } catch (err) {
        root.hidden = true;
        throw err;
      }
    },
    close() {
      root.hidden = true;
      lower();
      talk.close();
      setMood(null);
      clearTimeout(timer);
      // The drops fade out, and then they stop.
      rainfall(0, 0.4);
      setTimeout(() => root.hidden && rainfall(0, 6), 5000);
      field.style.visibility = "";
      document.body.classList.remove("reign", "boarded");
      document.title = "Caudillos";
    },
    /** Opens the towns to choose from, for whoever has to. */
    elect: () => election.greet(),
    chatSettings() {
      switchTo("charla");
      page.settings();
    },
    /** The clock of the server. */
    get now() {
      return now();
    },
    /** When the revision began and until when a faction is a shield, null if it
     * has not begun, or nothing while the world has not answered. */
    get revision() {
      return state ? (state.revision ?? null) : undefined;
    },
    /** What the Cartilla says of whoever reads it: see situacion.js. */
    get standing() {
      const t = town();
      return t
        ? situation({
            leader: me(),
            many: state.towns.length > 1,
            rule,
            town: t,
            world: {
              city: cityName,
              fame: (n) => state.comercio?.fama[n]?.[0] ?? rule(202),
              free: freeRiders(state, t),
              guarded: state.shield > now(),
              moving: state.marches.length,
              now: now(),
              pacts: state.pactos && {
                asked: state.pactos.recibidas.length,
                have: state.pactos.vigentes.length,
                most: state.pactos.tope,
              },
              posts: state.limits?.puesto,
              raising: !!raising(state.towns),
            },
          })
        : null;
    },
    /** To the screen that a page of the Cartilla talks about. */
    go(where) {
      const work = BOOKED[where],
        site = work && placeOf(town(), work[0]);
      switchTo(work || where === "caudillo" ? "pueblo" : where);
      if (where === "caudillo") look({ chief: true });
      else if (site !== undefined) look({ site });
      else if (work)
        notice(`La tierra de ${town().name} no da para ${work[1]}.`);
    },
    /** Puts the board away, or brings it back. */
    flip,
    escape() {
      if (peek) goHome();
      else if (focus) look(null);
      else menu();
    },
    get era() {
      return age();
    },
    /** The faction they have in this world. */
    get faction() {
      return state?.faction;
    },
    /** What the cities of their faction give to all of it. */
    get boosts() {
      return state?.boosts;
    },
    /** The points of each faction, which only travel when they are asked for. */
    async score() {
      const { marcador } = await ask({ op: "estado", marcador: true }, true);
      if (!marcador) throw new Error("El marcador todavía no está listo.");
      return marcador;
    },
    /** Joins those who want the Restorer out. */
    async swear() {
      const { marcador } = await ask({ op: "coalicion", marcador: true });
      return marcador;
    },
    /** Who goes first, near the end, and whether they are against them. */
    get power() {
      return state?.restaurador;
    },
    get leaderLocked() {
      return !!state?.towns.length;
    },
    /** The faction is chosen when founding. */
    get picksSide() {
      return picksSide();
    },
    /** The keys that move the camera, while the map is on screen. */
    sail(way, dt) {
      if (tab === "mapa") chart?.sail(way, dt);
    },
    frame(t, covered) {
      if (!state) return false;
      if (t - second > 1000) {
        second = t;
        ticking();
      }
      // It stops being heard when they go somewhere else.
      const wet = tab === "pueblo" && village && !covered ? village.rain : 0;
      if (t - dripped > 400) {
        rainfall(wet, Math.min(1, (t - dripped) / 1000));
        dripped = t;
      }
      if (tab !== "pueblo" || !village || covered) return false;
      const pause = rest();
      if (t - last < pause && !world.blank) return false;
      const gap = last ? t - last : 0,
        dt = Math.min(0.2, gap / 1000);
      last = t;
      lag += dt;
      const began = performance.now();
      while (lag >= 0.05) {
        village.step();
        lag -= 0.05;
      }
      meter.sim += (performance.now() - began - meter.sim) * 0.1;
      village.events.length = 0;
      if (rig.step(dt)) follow();
      const nap = pause === NAPPING && saving() < 2;
      // Drops that fall in jumps would be a flicker.
      world.drowsy = nap;
      if (!nap) world.adapt(gap, t, budgetOf(pause));
      world.draw([], 0, dt, lag / 0.05);
      place();
      heard += dt;
      if (heard > 0.24) {
        const reach = Math.max(9, innerWidth / 2 / world.unit + 3);
        ambience(village.life, { x: world.x, z: world.z, reach }, heard);
        heard = 0;
      }
      return nap ? "siesta" : true;
    },
    /** For the workshop panel. */
    get facts() {
      if (!state) return [];
      const life = village?.life;
      return [
        [
          "Pantalla",
          {
            pueblo: "Pueblo",
            mapa: "Mapa",
            partes: "Partes",
            charla: "Charla",
          }[tab],
        ],
        ["Pueblos", fmt(state.towns.length)],
        ...(life && tab === "pueblo"
          ? [["Gente y animales", fmt(life.agents.length)]]
          : []),
        ["Marchas a la vista", fmt(state.marches.length)],
        ["Reloj", (offset > 0 ? "+" : "") + fmt(offset) + " ms"],
        ...(pace() > 1 ? [["Prisa", "×" + pace()]] : []),
      ];
    },
    get mapCost() {
      return tab === "mapa" ? chart?.cost : 0;
    },
  };
}
