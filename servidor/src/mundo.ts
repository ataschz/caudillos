import type {
  DurableObjectState,
  SqlStorage,
  SqlStorageValue,
} from "@cloudflare/workers-types";
import {
  bale,
  CLOTH,
  CRAFT_PLACE,
  CRAFT_WORK,
  FIRST_WARE,
  IMPORTS,
  JERKY,
  knownFor,
  LAST_KIND,
  noWares,
  saltingAt,
  WARES,
  type Wares,
  wareIn,
} from "../../reglas/generos.js";
import {
  FIXED,
  LANDS,
  LOTS,
  OUTER,
  OUTSKIRTS,
  PLACES,
  workAt,
  ZONES,
} from "../../reglas/lugares.js";
import { CHAPEL, finery, giftAt } from "../../reglas/mayores.js";
import {
  CARTS as CARTWRIGHTS,
  CHANGE,
  GREAT,
  HEALING,
  isMetropolis,
  REACH,
  SALES,
  SOONER,
} from "../../reglas/metropolis.js";
import {
  counters,
  STORE as EMPORIUM,
  SALTING,
  STALLS,
  stallAt,
  street,
  TRADES,
  tradeAt,
  working,
} from "../../reglas/negocios.js";
import type { Report } from "../../reglas/partes.js";
import { HOMELANDS, joins } from "../../reglas/tierras.js";
import { ARMY, FIRST_UNIT } from "../../reglas/unidades.js";
import {
  GIVER,
  mostGiven,
  type Plea,
  readTroops,
  SOLDIERS,
  SUPPORT,
  Support,
} from "./apoyo";
import { amongKin, cradleOf, openTo } from "./arraigo";
import { VOLUNTEERING, Volunteers } from "./arrimo";
import {
  type Army,
  army,
  barrage,
  CANNON,
  GUNS,
  heads,
  kept,
  teams,
  whole,
  worth,
} from "./artilleria";
import type { Campo } from "./asalto";
import { Asedio, type Task } from "./asedio";
import {
  ALLIED,
  Allies,
  type Why as Farewell,
  kin,
  type Riders,
} from "./auxiliares";
import {
  type Aid,
  type Guest,
  Guests,
  LENT,
  offered,
  portions,
  RATIONED,
  RATIONS,
  ROAD,
  rest,
  safeUntil,
  starved,
  together,
  type Why,
} from "./auxilio";
import { type Notice, notify } from "./avisos";
import type { Fight, Side } from "./batalla";
import { type Affairs, COUNCIL, Council, isHeard, spacesOf } from "./cabildo";
import {
  ANYWHERE,
  ahead,
  backwards,
  bankOf,
  crossings,
  FEET,
  onwards,
  type Route,
  resting,
  roundTrip,
  routeOf,
  type Spot,
  searched,
  type Trip,
  travel,
  type Voyage,
  WARRIORS,
  WHEELS,
  whereabouts,
} from "./camino";
import { census, DEEDS, deed, type Rows, recall, sheet, weigh } from "./censo";
import {
  FAIR,
  FORTUNE,
  FORTUNES,
  type Fortune,
  Fortunes,
  ON,
  OVER,
  TOLD,
} from "./ciudades";
import { DUES, Dues, trimmed } from "./cobros";
import { Commerce, TRADING, type Errand as Trading } from "./comercio";
import { Crossings, type Orders } from "./cruce";
import { WATCH } from "./cruce-chasquis";
import { borders as limitsOf, position, siegeMessage } from "./cruce-enganches";
import type { Bindings } from "./cuentas";
import {
  both,
  CHOICE,
  Choices,
  grandest,
  type Move,
  merge,
  merged,
  type Side as Share,
} from "./eleccion";
import { Embassy } from "./embajada";
import { type Held, QUICK, Queue, WAITING } from "./espera";
import {
  BARN,
  bredAt,
  bringHerd,
  caught,
  type Drove,
  dowry,
  drove,
  HERD,
  type Herd,
  HORSE,
  isBeast,
  isWare,
  lendHerd,
  lendMules,
  MULE,
  openStable,
  priceOf,
  readPlan,
  STABLE,
  slaughter,
  wholeLoad,
  worthOf,
} from "./establo";
import { FAVOUR, Favour } from "./favor";
import {
  ARRIVALS,
  asJerky,
  charge as chargeWares,
  credit,
  DEPOT,
  type Depot,
  driedFrom,
  exposed,
  jerkyBack,
  loaded,
  mended,
  seized,
  unlessNone,
  slotsOf as waresSlots,
} from "./generos";
import { SMITHY, Smithy, type Toll } from "./herreria";
import { Church, FAITHFUL, type Mission } from "./iglesia";
import {
  attacked,
  CAUSE,
  type Cause,
  cares,
  type Loyalty,
  lasting,
  MOOD,
  type Mood,
  type Pace,
  reasons,
  seatOf,
  serious,
  slotsOf,
  steady,
} from "./lealtad";
import { crowded, muster } from "./limite";
import { BOURSE, Lonja } from "./lonja";
import { SCORE, Score, seasonDay } from "./marcador";
import {
  churchOf,
  GRAND,
  type Grand,
  giftOf,
  Masters,
  patched,
  raise,
  raze,
  vaultOf,
  WORK,
} from "./mayores";
import { BARE, CRAFTED, CRAFTS, Crafts, nextCraft } from "./mejoras";
import { stumble } from "./metricas";
import {
  DUG,
  type Dug,
  dig,
  manned,
  migrated,
  nextFloor,
  normalize,
  omens,
  pits,
  yieldAt,
} from "./minas";
import {
  type Aim,
  GLANCES,
  Glances,
  MANNERS,
  type Picture,
  spyOn,
  visitTo,
} from "./miradas";
import { dismount, everyoneRides, lesson, riding, saddle } from "./montados";
import {
  type Allied,
  type Kit,
  MOAT,
  type Outcome,
  reckon,
  rule,
  type Troops,
  withMore,
} from "./motor";
import {
  elective,
  gathers,
  levyAge,
  MAIN,
  type Realm,
  seasons,
  turnOf,
} from "./mundos";
import {
  beside,
  cellOf,
  type Eye,
  type Finding,
  findings,
  hear,
  learn,
  learnMissions,
  type Memory,
  type News,
  nothingKnown,
  type Place,
  sees,
  type Watch,
  worthTelling,
} from "./niebla";
import { type Letter, PACTS } from "./pactos";
import {
  due,
  GUARD,
  groundOf,
  isBeside,
  isPass,
  isPublic,
  isShut,
  passBy,
  passesBy,
  reached,
  signOf,
} from "./pasos";
import {
  CLOSED,
  DEALS,
  doorstep,
  type Excuse,
  entrance,
  feeFor,
  type Manner,
  NOTHING,
  noted,
  type Passer,
  plainRules,
  type Rules,
  readFee,
  softer,
  within,
} from "./peaje";
import {
  crew,
  type Dependents,
  type Draw,
  dwell,
  type Folk,
  families,
  formerly,
  grace,
  green,
  headcount,
  heard,
  joined,
  type Land,
  lads,
  men,
  novice,
  onlyLads,
  onlyMen,
  roomFor,
  rooted,
  shunned,
  usual,
  WAGE,
  warned,
} from "./poblacion";
import {
  appetite,
  type Load,
  leftover,
  outfit,
  quarter,
  salted,
} from "./provisiones";
import {
  BOND,
  type Bond,
  type Camp,
  cutOff,
  FAITH,
  type Host,
  homeland,
  NATIONS,
  nationOf,
  Peoples,
  raidName,
  sighted,
  type Watcher,
  warriors,
} from "./pueblos";
import {
  type Camp as Expedition,
  expedition,
  huts,
  ROOTS,
  Roots,
  travellers,
} from "./raices";
import { Regions } from "./regiones";
import { Log, NO_LOG } from "./registro";
import { RENOWN, Renown } from "./respeto";
import { PACT, Reign } from "./restaurador";
import { begunAt, isOpen as isRevised, opensAt } from "./revision";
import { astray, strays } from "./rezagados";
import {
  type Choice,
  isChosen,
  nearest,
  readWay,
  WARNED,
  WAY,
  type Wait,
  type Way,
} from "./rutas";
import { FELL, type Hurt, rescued, WARDS, Wards } from "./salud";
import { Droughts } from "./sequias";
import { PAID, SIEGES } from "./sitio";
import { tablesOf } from "./tablas";
import { LUSH, type Storm, Storms, treads } from "./temporales";
import type { Removal } from "./traslado";
import { TRIBUTE } from "./tributo";
import {
  add,
  clothed,
  count,
  creedOf,
  drawn,
  fighters,
  firearms,
  foreign,
  forNothing,
  herded,
  isUnit,
  joining,
  kindsIn,
  less,
  levelOf,
  owned,
  paceOf,
  recruitPrice,
  regroup,
  rides,
  rough,
  scattered,
  secondsOf,
  spared,
  split,
  sum,
  tidy,
  unitsOf,
  VETERANS,
  wages,
  written,
} from "./unidades";
import { isAsked, plain } from "./unidades-atras";
import {
  huts as cabins,
  crewOf,
  fewest,
  fits,
  grown,
  hired,
  isMine,
  lode,
  type Prospector,
  VEIN_NAMES,
  VEINS,
  type Vein,
  Veins,
  reach as wayTo,
} from "./vetas";
import { recordHunger, spareFood, storeFood, supplyTrip } from "./viveres";

// The shared world. One object keeps every settlement, march and battle, and
// wakes up only when something is due. All amounts come from the Blood rules.
/** Where the first world lived until the end of 2026, before it moved closer to
 * everybody. It is only named to be emptied. */
export const BEFORE = "virreinato-1";
/** Today this means the east of North America, the nearest that there is. */
const NEAR = { locationHint: "sam" } as const;
const HOUR = 3_600_000;
const TRUST = HOUR / 6;
const GUESTS = 5000;
/** What each order counts for the limit of ways that one may ask for. Whoever
 * is told to go somewhere else has to be found first. */
const SEARCHES = new Map<unknown, number>([
  ["desviar", 5],
  ["viveres", 5],
  ["cruce", 5],
  ...[
    "abastecer",
    "acopiar",
    "aceptar",
    "apoyar",
    "chasqui",
    "comerciar",
    "defender",
    "enviar",
    "faena",
    "feriar",
    "levantar",
    "marchar",
    "pactar",
    "programar",
    "socorrer",
    "visitas",
  ].map((op): [string, number] => [op, 1]),
]);
/** Since the revision these look for ways too. */
const LATE_SEARCHES = new Set<unknown>(["perseguir", "recaudar"]);
/** How much of all that in a minute. */
const MOST_SEARCHES = 90;
/** Since the revision an order that counts one may look for many ways, as for
 * each place to go by. Each that was not already found counts this much. */
const EACH_WAY = 0.3;
const SHIELD = 72 * HOUR;
/** Whoever gave a sign of life so recently is still there. */
const HERE = HOUR / 12;
const WOUND = 6 * HOUR;
const BAND_BACK = 8 * HOUR;
const MILITIA_BACK = 12 * HOUR;
/** How long an army waits for whoever wanted to lead it. */
const WAIT = 2 * HOUR;
const FIGHT_LIMIT = 13 * 60_000;
/** Nothing happens to somebody who has not come back for this long. */
const ASLEEP = 10 * 24 * HOUR;
/** Rich places only turn up near those who came back in this time. */
const AWAY = 3 * 24 * HOUR;
// What fate brings, by rule 39. A 2 is smugglers, who also fill in for the rest.
const RAID = 1;
/** Since the revision, only in test worlds: the sky sends them by itself. */
const DROUGHT = 3;
const STORM = 4;
/** Spans of rule 40. */
const [WARNING, STAY, DRY, REST, WHIM, FIRST] = [0, 1, 2, 3, 4, 5];
/** Raids that set out before the nations had their camps on the map. */
const CHACO = 30;
const CITIES = 36;
const EMPIRE = 24;
const NO_ROOM = "No queda lugar para otro pueblo en todo el país.";
/** How far from whoever invited them a guest may begin. */
const NEARBY = 10;
const TOP = 10;
/** The work that gives each of the goods. */
const YIELDS = LANDS;
/** The posta came last, so its place goes after those of the country. */
const POSTA = 16;
/** And after it the smithy. */
const FORGE = 17;
/** Then the hospital, and then the park of artillery. */
const HOSPITAL = 18;
const PARK = 19;
/** What a chasqui is, for rule 12. */
const RIDER = 6;
/** Whatever is seen within this time travels together. */
const BUNCH = 10 * 60_000;
/** Places that a chasqui tells about when he is back, and how many of those
 * reports are kept: they must not push out the ones of the battles. */
const FOUND = 8;
const HOME = 0;
const STORE = 5;
const HOUSES = 6;
const BARRACKS = 7;
const TOWER = 8;
const SHOP = 9;
/** Where `live` reads how much the craft of the land makes, among its slots. */
const MADE = 7;
const FARM = 1;
const LANCER = 2;
const MOUNTED = 4;
const CART = 5;
const DRILL = 4;
const ROADS = 5;
const HIDES = 4;
/** From this level on, a market deals with other people. */
const DEALER = 3;
const OFFERS = 5;
/** What an offer has for a town when it is only for one's own faction. No town
 * has this id, so the offers from before still mean the same. */
const KIN = -1;
const OPEN = 48 * HOUR;
/** Cells from which a deal about animals is counted as one between regions. */
const REMOTE = 30;
/** Loads that each market may have going out on their own. */
const CONVOYS = 5;
/** Hours between two of them. The last one goes out at the same time every day. */
const EVERY = [1, 2, 3, 4, 6, 8, 12, 24];
/** Kinds of post, as in rules 53 to 56. */
const LOOKOUT = 1;
const OUTPOST = 2;
const POST_KINDS = ["", "mangrullo", "puesto", "", "guardia"];
/** Those who work a rich place, and whoever looks after them. They eat from their
 * town. Of these posts, `food` is what the ground still has, `chest` what is
 * ready to go home and `warned` when the next cart leaves. */
const CAMP = 3;
/** Between two carts, in rule 395. */
const CARTS = 4;
const GOLD = 2;
const STONE = 3;
/** How long before they go hungry somebody does something about it. */
const HUNGER = 12 * HOUR;
/** An empty mangrullo stands for a while, in case somebody comes back. */
const RUIN = 72 * HOUR;
/** What everybody remembered when the fog came down. */
const OLD_SIGHT = 25;
/** The map goes stale after this. */
const PICTURE = 60_000;
/** In how many steps to look for how many people a town can feed. */
const STEPS = 20;
/** What a town that existed before the hides finds in its store. */
const OLD_HIDES = 600;

/** With the game open, a page says so every half a minute at least. */
const GLANCE = 45_000;
/** Between one notice about a store and the next. */
const SPARE = 6 * HOUR;
/** How the works and the goods are called in a notice. */
const WORK_NAMES = [
  "Comandancia",
  "Chacra",
  "Aserradero",
  "Mina",
  "Cantera",
  "Galpón",
  "Casas",
  "Cuartel",
  "Mangrullo",
  "Mercado",
  "Vaquería",
  "Posta",
  "Herrería",
  "Hospital",
  "Parque de artillería",
];
WORK_NAMES[BARN] = "Establo";
WORK_NAMES[21] = "Zanja y palo a pique";
WORK_NAMES[CRAFT_WORK] = "Oficio de la tierra";
const GOOD_NAMES = ["alimento", "madera", "oro", "piedra", "cueros"];
/** What a place of a town is called, also a shop that is not open yet. */
const nameOf = (
  { land, shops }: Pick<Town, "land" | "shops">,
  { trade = 0, what }: { trade?: number; what: number }
) =>
  what === CHAPEL
    ? "Iglesia"
    : TRADES[tradeAt(shops, what) || trade] || WORK_NAMES[workAt(what, land)];
/** "madera, oro y piedra". */
const listed = (words: string[]) =>
  words.length > 1
    ? `${words.slice(0, -1).join(", ")} y ${words.at(-1)}`
    : (words[0] ?? "");
/** Works that go on at once in a town. */
const crews = () => rule(470);
/** A page looks again at its town every half a minute. */
const UNSEEN = 45_000;

export type Goods = [number, number, number, number, number];
/** Whoever leaves to fight, or may have to on the way. */
const equipped = (kind: Errand, troops: Army) =>
  ARMED.has(kind) || (TRADE.has(kind) && count(troops) > 0);
const ARMED = new Set<string>([
  "ataque",
  "persecucion",
  "refuerzo",
  "cruce",
  "guardia",
]);
/** Errands that keep the carts of a market busy. */
const HAULS = new Set<string>([
  "abasto",
  "comercio",
  "guardia",
  "mangrullo",
  "puesto",
  "venta",
]);
/** What is given, how much, what is asked for and how much. After the goods come
 * the horses and the mules. */
type Terms = [number, number, number, number];
type Row = Record<string, SqlStorageValue>;
interface Leader {
  emblem: number;
  faction: number;
  first: string;
  last: string;
  portrait: number;
  skill: number;
}
export interface Seat {
  caudillo: Leader;
  id: string;
  user: string;
}
/** A session that was already checked, and until when to trust it. */
export interface Pass {
  key: string;
  until: number;
}
export interface Player {
  healed: number;
  home: number;
  id: string;
  leader: Leader;
  shield: number;
  user: string;
}
export interface Town {
  at: number;
  /** Until then nobody comes to live here: it sent its boys to the war. */
  barred: number;
  /** Until then nobody leaves for lack of pay, or dies of hunger. */
  calm: number;
  city: number;
  /** What is gone of the vein of each mine and quarry. */
  dug: Dug;
  /** The villagers by age and sex. It always adds up to `people`. */
  folk: Folk;
  /** Levels 11 to 15 of its buildings: see mayores.ts. */
  grand: Grand;
  /** Hands wanted for each of the goods, besides those a work needs. */
  hands: Goods;
  /** Mares, horses and mules that are in it. Those of the riders are not. */
  herd: Herd;
  id: number;
  land: number[];
  levels: number[];
  /** How loyal it is, and what it remembers. */
  mood: Mood;
  name: string;
  owner: string | null;
  /** Villagers. The troops, wherever they are, are apart. */
  people: number;
  res: Goods;
  rest: number;
  /** Chasquis who live in it, also those who are away. */
  riders: number;
  /** The trade of each shop, under zero while it is closed. */
  shops: number[];
  troops: Army;
  /** What it has from the regions: see generos.ts. */
  wares: Depot;
  /** Until then it needs no firewood. */
  warm: number;
  x: number;
  y: number;
}
/** Who arrives with a caudillo to found the first settlement. */
const BAND = army([6, 2]);
type Errand =
  | "abasto"
  | "ataque"
  | "chasqui"
  | "cruce"
  | "comercio"
  | "fundar"
  | "guardia"
  | "mangrullo"
  | "persecucion"
  | "puesto"
  | "refuerzo"
  | "venta"
  | "veta"
  | "vuelta";
/** The order that a chasqui takes: which army it is for, and where it has to go. */
interface Bid {
  march?: number;
  way?: Way;
  x: number;
  y: number;
}
type TravelLoad = Load & Orders;
export interface March {
  arrive: number;
  depart: number;
  foeplay: number;
  fx: number;
  fy: number;
  hero: number;
  id: number;
  kind: Errand;
  loot: Goods;
  name: string;
  origin: number;
  owner: string;
  play: number;
  /** The way it follows. Those who left before the roads have none. */
  trip: TravelLoad & {
    /** The trouble of a city that this load is meant for. */
    aid?: number;
    /** Horses without a rider that go with it, and mules that carry its food, or
     * those that somebody sends or sells. */
    horses?: number;
    mules?: number;
    /** One of the loads that leave again and again. Nobody is told of each. */
    auto?: boolean;
    /** Where the army that a chasqui is after has to go. Only to tell it. */
    bid?: Bid;
    /** What some chasquis are going to do in a town, and when they get there. */
    aim?: Aim & { at: number };
    /** What one of them says about a pact, and when he gets there. */
    carta?: Letter & { at: number };
    /** What they have to do at a town that is besieged, or is going to be. */
    cerco?: Task;
    /** What they saw. It is only told once they are back. */
    picture?: Picture & Aim & { at: number; place: string; user: string };
    /** How many of them go together, if there is more than one. */
    riders?: number;
    /** The families of an expedition, who are not soldiers. */
    camp?: Expedition;
    /** People who go to work a rich place, or come back from it. */
    crew?: Folk;
    /** The fair where it is going to be sold, and what to bring back. */
    fair?: { event: number; take: number };
    /** What the soldiers carry, from the smithy of the town they left. */
    kit?: Kit;
    /** Help for this person, and for nobody else who takes their town. */
    gift?: string;
    /** The request it answers. */
    plea?: Plea;
    /** Soldiers that nobody asked for, also on their way back. They live off
     * what they took, and starve without it. */
    offered?: boolean;
    /** Milliseconds off the roads before a fight that they won on the way. */
    astray?: number;
    /** The schedule that it leaves with, again and again. */
    run?: string;
    /** Somebody who goes back as soon as they rest. */
    mail?: boolean;
    /** By how much the mud held them back when they set out. */
    mud?: number;
    /** Milliseconds that each cell of open ground takes, without mud. */
    pace?: number;
    /** Outposts that already let it through. */
    paid?: number[];
    /** What each outpost of their way asked when they set out. If it asks for
     * more later, they had already agreed. */
    deals?: [post: number, fee: number][];
    /** Carts on their way back, whatever they take. */
    homeward?: boolean;
    /** Outposts that already wrote it down. It changes nothing about paying. */
    noted?: number[];
    /** Whether those who follow the caudillo are among them. */
    party?: boolean;
    /** What to do when somebody asks for a toll. */
    pass?: Manner;
    route?: Route;
    /** Who they are for the ground they cross. Those who left before it counted
     * have none, and lose nobody on the way. */
    tread?: number;
    /** In front of an outpost, until it opens. */
    wait?: Wait;
    /** The way they chose, until they get there. */
    way?: Way;
    /** Outposts it is going around. */
    shun?: [number, number][];
    /** The march that a party of riders is after. */
    prey?: number;
    /** Faction of its owner. */
    side?: number;
    /** When they were told to go where they go, if it was not when they left. */
    since?: number;
    /** The city that somebody took while it was on its way there. */
    fell?: number;
    /** What it is going to change in a city, or to fetch from a house there. */
    trade?: Trading;
    /** How much of the way, from 0 to 10.000, was already told. */
    told?: number;
    /** From which town warriors are taking the cattle away. */
    victim?: number;
    /** What they take of each ware of the regions. */
    wares?: Wares;
    /** What was paid on the way, to tell it at the end. */
    tolls?: { loot: Goods; place: string; user: string }[];
    /** Where a chasqui is telling them to go, and when he reaches them. */
    word?: {
      at: number;
      blocked?: boolean;
      since?: number;
      way?: Way;
      x: number;
      y: number;
    };
  };
  troops: Army;
  x: number;
  y: number;
}
/** Soldiers of somebody on a cell of the map, with what they have to eat. */
export interface Post {
  at: number;
  botin?: Drove & { rifles?: number };
  /** What was charged and nobody has taken home yet. */
  chest: Goods;
  /** When something has to be done about the food. */
  due: number;
  food: number;
  id: number;
  kind: number;
  name: string;
  owner: string;
  /** The last ones who went by an outpost. */
  passed: Passer[];
  /** How much its town sends when they are about to run out, or 0. */
  refill: number;
  /** Only of an outpost. */
  rules: Rules | null;
  town: number;
  troops: Troops;
  /** Whether that was already tried. */
  warned: number;
  x: number;
  y: number;
}
/** Soldiers the walls had no room for, animals, and whether the party of the
 * caudillo and the riders of an ally were there. */
interface Before {
  allied: boolean;
  crowd: Army;
  horses: number;
  mules: number;
  party: boolean;
}
export interface Battle {
  foe: Troops;
  foehero: number;
  foeowner: string | null;
  foeplay: number;
  hero: number;
  id: string;
  origin: number;
  owner: string;
  play: number;
  post: number;
  since: number;
  town: number;
  /** What they carried, and where they were going if this was on their way. */
  trip: Load & {
    /** Those of them whom friends had lent. They are counted in `foe` too. */
    aids?: Aid[];
    /** Riders of an ally of whoever defends, and with how many left they turn
     * back. Those of the attack go in `allied`, and are not in `troops`. */
    foeallied?: Allied;
    hold?: number;
    /** Defenders who are in the town but not at their post. */
    apart?: Troops;
    /** What it has to do with a siege, if it is part of one. */
    campo?: Campo;
    /** What else was in the town when it began. The rest came later. */
    before?: Before;
    /** The animals that go with them, as in a march. */
    horses?: number;
    mounts?: number;
    mules?: number;
    /** What those who defend carry. */
    /** 1 if it began with the units: the older ones go on with their rules. */
    era?: number;
    foekit?: Kit;
    /** What those who attack carry, since they set out. */
    kit?: Kit;
    /** Guns of whoever defends. */
    guns?: number;
    loot?: Goods;
    /** Warriors who were caught on their way home, with what they took. */
    prey?: { camp: number; loot: Goods; troops: Army; victim?: number };
    /** Neighbours who came out to defend their town. */
    militia?: number;
    onward?: Pick<March, "kind" | "name" | "play" | "trip" | "x" | "y">;
    /** Whether those who follow the caudillo are among the attackers. */
    party?: boolean;
    /** Wares of the regions that they had with them. */
    wares?: Wares;
  };
  troops: Army;
  until: number;
  x: number;
  y: number;
}
/** Something that lasts a while: smugglers, a drought, the wells against it or
 * an offer in a market, whose level is the town it is meant for, 0 if it is
 * for anybody or KIN if it is only for the faction of whoever makes it. */
export interface Happening {
  id: number;
  kind:
    | "amago"
    | "nublado"
    | "oferta"
    | "pozos"
    | "raso"
    | "sequia"
    | "temporal"
    | "trato";
  level: number;
  owner: string;
  province: number;
  since: number;
  terms: Terms;
  town: number;
  until: number;
  x: number;
  y: number;
}
/** An offer and whoever makes it. */
interface Stall extends Happening {
  grand: Grand;
  land: number[];
  leader: Leader;
  levels: number[];
  name: string;
  shops: number[];
  user: string;
}
/** Goods that leave for another town of the same person again and again. */
interface Convoy {
  /** When the next one leaves. */
  at: number;
  every: number;
  id: number;
  loot: Goods;
  owner: string;
  pass: Manner;
  /** How much the last one took, or -1 if none has left. */
  sent: number;
  target: number;
  town: number;
  /** Whether its owner was told that it takes longer than it should. */
  warned: number;
  way: Way;
  /** What kept the last one from taking everything. */
  why: "" | "carretas" | "cerco" | "demora" | "galpon" | "lleno";
}
/** What came of bringing a town up to date. */
interface Growth extends Dependents, Land {
  barred: number;
  calm: number;
  /** Soldiers who are not at home, and wear out cloth all the same. */
  clad: number;
  /** What the region gives and who is dressed: see waresFrom. */
  craft?: ReturnType<typeof dwell>["wares"];
  draw: Draw;
  fire: [number, number];
  /** Three kinds of soldiers who left, and the dead. */
  gone: number[];
  /** Mares, horses and mules. */
  lost: number[];
  /** Nothing in the old cities, where it does not count yet. */
  loyalty?: Loyalty;
  rates: number[];
}
/** A town with what it is known to give and to need now. */
type TownToday = Town & {
  gives: number[];
  jobs: Job[];
  mouths: number;
  rates: number[];
  wagons: number;
};
interface Job {
  done: number;
  each: number;
  id: number;
  kind:
    | "brecha"
    | "chasqui"
    | "lanza"
    | "mayor"
    | "mejora"
    | "obra"
    | "pieza"
    | "tropa";
  qty: number;
  /** 1 if it began by itself, after waiting. */
  sola?: number;
  start: number;
  town: number;
  what: number;
}
/** Those of the master builder: a great work, and mending the walls. */
const MASTERLY: ReadonlySet<Job["kind"]> = new Set(["brecha", "mayor"]);
/** A work that could begin now: what it costs and how long it takes. */
interface Plan {
  level: number;
  price: Goods;
  seconds: number;
  /** What to open there, for a shop that is new. */
  trade: number;
  what: number;
}

/** A refusal the player can read. */
export class Refusal extends Error {}
class ExpiredEscort extends Refusal {
  readonly offer: Happening;
  constructor(offer: Happening) {
    super("Ese trato ya no está.");
    this.offer = offer;
  }
}
const refuse = (text: string): never => {
  throw new Refusal(text);
};
/** An order this world does not know comes from a page that was left open since
 * before an update. Pages from then can only show what they are told. */
const outdated = () =>
  refuse(
    "El juego se actualizó y tu página quedó vieja. Recargala y probá de nuevo."
  );

/** How many people somebody would count in an army. */
const marchers = ({
  hero,
  trip: { allied = 0 },
  troops,
}: Pick<March, "hero" | "trip" | "troops">) => heads(troops) + allied + hero;
/** What some chasquis do when they get there, and when that is. */
const halfway = <T extends object>(task: T | undefined, at: number) =>
  task && { ...task, at: Math.round(at) };
const NEVER = { at: Number.POSITIVE_INFINITY };
/** What became of those who fell on one side: the wounded, those who gather
 * again and how many of all of them were riders. */
interface Saved {
  hurt?: Hurt;
  loose?: Hurt;
  /** Everybody who is alive, of each kind. */
  saved: number[];
}
/** What the ground of a battle says since there are units. See niebla.blood. */
const NEW_ERA = 1280;
/** An order that asks only for common soldiers. */
const NO_UNITS = new Array(ARMY - FIRST_UNIT).fill(0);
const RIFLE = 3;
/** The map, and what the land of that cell has. See niebla.blood. Those that were
 * going on when the units came do not have them. */
const fieldOf = ({ trip, x, y }: Battle, forced: boolean) =>
  trip.era ? groundOf({ x, y }, forced) : rule(361, x, y) - NEW_ERA;
/** Lancers on horses of the herd, in a battle from before every one had his. */
const astride = ({ trip, troops }: Pick<Battle, "trip" | "troops">) =>
  trip.era ? 0 : riding(troops, trip.mounts);
/** How many chasquis are in a march. */
const ridersIn = ({ kind, trip }: Pick<March, "kind" | "trip">) =>
  kind === "chasqui" ? (trip.riders ?? 1) : 0;
const below = (n: number) => n < 0;
const natural = (n: unknown, max: number): n is number =>
  Number.isInteger(n) && (n as number) >= 0 && (n as number) <= max;
const naturals = (list: unknown, length: number, max: number) =>
  Array.isArray(list) &&
  list.length === length &&
  list.every((n) => natural(n, max));
const goods = (amount: (r: number) => number) =>
  YIELDS.map((_, r) => amount(r)) as Goods;
const nothing = () => goods(() => 0);
/** What each of those who defended is left with, once the soldiers that were lent
 * are told apart from those of the place. */
function apart(battle: Battle, outcome: Outcome) {
  const { aids } = battle.trip;
  if (!aids) {
    return { alone: { battle, outcome }, others: [] };
  }
  const mine = own(battle.foe, aids);
  const [alive, ...others] = portions(
    [mine, ...aids.map((a) => a.troops)],
    outcome.foe
  );
  return {
    alone: {
      battle: { ...battle, foe: mine },
      outcome: { ...outcome, foe: alive },
    },
    others,
  };
}
/** Of some defenders, those who are not lent. */
const own = (foe: Troops, aids: Aid[] = []) => less(foe, together(aids));
const only = (which: number, amount: number) =>
  goods((r) => (r === which ? amount : 0));
/** Units of anything that take room in the carts. Animals walk. */
const freight = (kind: number, amount: number) => (isBeast(kind) ? 0 : amount);
/** Horses and mules of a load, or nothing if there are none. */
const beasts = ({ horses = 0, mules = 0 }: Drove) =>
  horses + mules ? [horses, mules] : undefined;
/** So many of anything, as a march takes it. */
const loadOf = (kind: number, amount: number) => ({
  loot: isBeast(kind) || isWare(kind) ? nothing() : only(kind, amount),
  trip: drove(kind, amount),
});
const cost = (building: number, level: number) =>
  goods((r) => rule(1, building, level, r));
/** What the next level of a place costs, a shop or anything else. */
const costOf = ({ land }: Pick<Town, "land">, what: number, level: number) =>
  stallAt(what) >= 0
    ? goods((r) => rule(301, 0, level, r))
    : cost(workAt(what, land), level);
const covers = (stock: number[], price: number[]) =>
  price.every((v, r) => stock[r] >= v);
const TOO_DEAR = "No entra en tu galpón. Ampliálo primero.";
/** Whether a price can ever be gathered in a town, with the store it will have
 * once its works end. */
const isWithin = (
  { levels, res }: Pick<Town, "levels" | "res">,
  price: number[],
  jobs: Job[]
) => {
  const stores = levels[STORE] + jobs.filter((j) => j.what === STORE).length;
  const cap = rule(4, Math.min(TOP, stores));
  return price.every((v, r) => v <= Math.max(cap, res[r]));
};
/** How big a settlement looks from outside. The outer works do not count: they
 * bring goods, and raids would grow past what any town can hold. */
const bulk = (town: Town) => sum(town.levels.slice(0, 10));
const lots = (kind: (n: number) => number) =>
  Array.from({ length: LOTS }, (_, n) => kind(n));
/** Lots of a place that is not the first of anybody: what the ground gives. A
 * zone of the outskirts has a single thing, so luck decides once for it. */
function lotsOf(x: number, y: number) {
  const find = () => rule(44, x, y, Math.random());
  const zones = ZONES.map(find);
  return lots((n) =>
    n < OUTSKIRTS ? find() : zones[ZONES.findIndex((z) => z.includes(n))]
  );
}
/** The land that a town had, and what is beyond it now. */
function wider(land: number[], x: number, y: number) {
  const first = land.every((kind, n) => kind === rule(45, n));
  const all = first ? lots((n) => rule(45, n)) : lotsOf(x, y);
  return all.map((kind, n) => land[n] ?? kind);
}
const bare = () => new Array(PLACES.length - FIXED).fill(0);
const province = (x: number, y: number) => rule(13, x, y) % 32;
interface Meadow {
  cell: number;
  land: number;
  x: number;
  y: number;
}
const everyMeadow: Meadow[][] = [];
/** Every cell of the provinces where a town fits, as it is now or, in 1, as it was
 * until the revision, when it could also be on a pass. */
const meadows = (before: number) => {
  let list = everyMeadow[before];
  if (!list) {
    const [cols, rows] = [rule(23, 0), rule(23, 1)];
    list = [];
    everyMeadow[before] = list;
    for (let cell = 0; cell < cols * rows; cell++) {
      const [x, y] = [cell % cols, Math.floor(cell / cols)];
      const land = province(x, y);
      if (land > 0 && land < EMPIRE && rule(24, x, y, before)) {
        list.push({ cell, land, x, y });
      }
    }
  }
  return list;
};
let everyBorder: Map<number, Set<number>> | undefined;
/** The provinces next to each one. */
const borders = () => {
  if (!everyBorder) {
    everyBorder = new Map();
    const [cols, rows] = [rule(23, 0), rule(23, 1)];
    for (let cell = 0; cell < cols * rows; cell++) {
      const [x, y] = [cell % cols, Math.floor(cell / cols)];
      const land = province(x, y);
      for (const [a, b] of [
        [x + 1, y],
        [x, y + 1],
      ]) {
        const other = a < cols && b < rows ? province(a, b) : 0;
        if (land !== other && Math.min(land, other) > 0) {
          everyBorder.set(
            land,
            (everyBorder.get(land) ?? new Set()).add(other)
          );
          everyBorder.set(
            other,
            (everyBorder.get(other) ?? new Set()).add(land)
          );
        }
      }
    }
  }
  return everyBorder;
};
/** Cells between two places when one can go across. */
const reachOf = (dx: number, dy: number) =>
  Math.max(Math.abs(dx), Math.abs(dy));
/** Raids and smugglers have no account. They sign with a mark no id carries. */
const raiders = (from: number) => `~m${from}`;
const smugglers = (level: number) => `~c${level}`;
const outsider = (id: string | null) => (id?.startsWith("~") ? id : undefined);
function alias(id: string | null) {
  const warriorsOf = nationOf(id);
  if (warriorsOf) {
    return raidName(warriorsOf.nation);
  }
  if (id === raiders(CHACO)) {
    return "Malón del Chaco";
  }
  if (id === raiders(CHACO + 1)) {
    return "Malón de Tierra Adentro";
  }
  return id?.startsWith("~c") ? "Contrabandistas" : "Bandoleros";
}
const TOWN_NAME = /^\p{L}[\p{L}\p{M}\d '’.-]{1,23}$/u;
function readName(value: unknown) {
  const name = typeof value === "string" ? value.trim().normalize("NFC") : "";
  return TOWN_NAME.test(name)
    ? name
    : refuse("Usá de 2 a 24 letras para el nombre.");
}

/** Whether a way ends in a town. */
const leads = (route: Route | undefined, { x, y }: Pick<Town, "x" | "y">) =>
  route?.at(-3) === x && route.at(-2) === y;

/** Soldiers for the town of a friend, and not for one's own. */
const isLent = ({ kind, trip }: Pick<March, "kind" | "trip">) =>
  kind === "refuerzo" && trip.gift !== undefined;

/** Who defends a town that has no caudillo: the militia of an old city, or
 * those who live in a town that nobody rules. */
const locals = ({ city }: Town, empire: boolean) => {
  const militia = empire ? "Imperio del Brasil" : "Milicia de la ciudad";
  return city ? militia : "Vecinos";
};
/** What comes to an end or is paid at its time. See embajada.ts. */
const PROMISES = new Set(["pact", "tribute"]);
/** What an army has to do with a siege, while it is on its way there. */
const taskOf = ({ kind, trip }: { kind: Errand; trip?: March["trip"] }) =>
  kind === "ataque" || kind === "abasto" ? trip?.cerco : undefined;
/** Whether an army goes against a place, and not to help those inside, to take
 * food to those outside or to stay in one that nobody rules. */
const strikes = ({ kind, trip }: Pick<March, "kind" | "trip">) =>
  kind === "ataque" && (!trip.cerco || trip.cerco.hace === "sitiar");
/** Help is only for who asked for it, and paid goods for whoever rules. */
const isFor = ({ trip: { gift } }: March, { owner }: Town) =>
  !gift || owner === gift;
/** By where somebody was told to go, without what is already behind. */
const guidance = (march: March, now: number) => {
  const { mode, shut, via } = march.trip.way ?? {};
  return (
    march.trip.way && {
      cierre: shut,
      modo: mode,
      por: via && ahead(march, via, now),
    }
  );
};

/** Carts with something for a city, and not for a post. */
const forCity = ({ kind, trip }: March) =>
  kind === "abasto" && Boolean(trip.aid || trip.fair || trip.trade);

/** Levels of the works that give each of the goods. */
const crops = ({ land, levels }: Pick<Town, "land" | "levels">) =>
  goods((r) => sum(levels.filter((_, i) => workAt(i, land) === YIELDS[r])));
/** Levels of the works in the outskirts. */
const beyond = (levels: number[]) => sum(OUTER.map((n) => levels[n] ?? 0));
/** How many people fit in a settlement, troops and all. */
const roomOf = (town: Pick<Town, "land" | "levels"> & { grand?: Grand }) =>
  roomFor(town.levels[HOUSES], town.levels[HOME], crops(town)) +
  giftOf(town, WORK.houses);

/** Part of the road that whoever rides or the guns of a town are spared. */
const sparedOn = (town: Town, kind: number, reformed: boolean) => {
  if (rides(kind, reformed)) {
    return giftOf(town, WORK.stable, 1);
  }
  return kind === CANNON ? giftOf(town, WORK.guns, 1) : 0;
};
/** Seconds per cell of the carts of a town, which a great posta makes fewer. */
const carting = (faction: number | undefined, town?: Town) =>
  rule(12, 0, faction, 0) * (1 - (town ? giftOf(town, WORK.posta) : 0));
/** How good the hospital of a town is, past the level 10 that others have. */
const nursed = (town: Pick<Town, "grand" | "land" | "levels">) =>
  town.levels[HOSPITAL] + giftOf(town, WORK.hospital);
/** Cells that are seen from a town. */
const farFrom = (town: Pick<Town, "grand" | "land" | "levels">) =>
  rule(53, 0, town.levels[TOWER]) + giftOf(town, WORK.tower);

const LAND = "land TEXT NOT NULL DEFAULT '[0,1,2,3,4,4]'";
const RIDERS = "riders INTEGER NOT NULL DEFAULT 0";
const PEOPLE = "people INTEGER NOT NULL DEFAULT 0";
const SHOPS = "shops TEXT NOT NULL DEFAULT '[0,0,0,0]'";
const HANDS = "hands TEXT NOT NULL DEFAULT '[0,0,0,0,0]'";
const CALM = "calm INTEGER NOT NULL DEFAULT 0";
const FOLK = "folk TEXT NOT NULL DEFAULT '[]'";
const BARRED = "barred INTEGER NOT NULL DEFAULT 0";
const WARM = "warm INTEGER NOT NULL DEFAULT 0";
const PASSED = "passed TEXT NOT NULL DEFAULT '[]'";
/** Whether a work began by itself, from the ones that wait. */
const ALONE = "sola INTEGER NOT NULL DEFAULT 0";
const TRIP = "trip TEXT NOT NULL DEFAULT '{}'";
/** Whoever is asked for a part of the load instead of gold. */
const TRADE = new Set<string>(["abasto", "comercio", "venta"]);
/** Carts with a load, also those of whoever is going to found a place. */
const laden = ({ kind, trip }: { kind: string; trip?: March["trip"] }) =>
  TRADE.has(kind) || trip?.camp !== undefined;
/** Carts with goods and nobody to look after them. */
const CARGO = new Set<string>(["abasto", "comercio"]);
/** What looks like carts to whoever sees them go by. */
const onWheels = ({ kind }: { kind: string }) =>
  HAULS.has(kind) || kind === "fundar" || kind === "veta";
type Walker = Pick<March, "kind" | "owner"> & {
  trip?: March["trip"];
  troops?: Army;
};
/** What leaving the road costs them. */
const treadOf = ({ kind, owner, trip, troops = army([]) }: Walker) => {
  if (outsider(owner)) {
    return WARRIORS;
  }
  const isHeavy = troops[3] > 0 || troops[GUNS] > 0 || trip?.camp;
  return onWheels({ kind }) || isHeavy ? WHEELS : FEET;
};
/** The same errand without the way that was chosen, which was only to go. */
const undone = (trip: March["trip"] = {}): March["trip"] => ({
  ...trip,
  astray: undefined,
  deals: undefined,
  homeward: true,
  wait: undefined,
  way: undefined,
});
/** They go where somebody is going to be. */
const MEETING = new Set<string>(["cruce", "persecucion"]);
/** Nobody stops them. */
const FREE = new Set<string>(["chasqui", "vuelta"]);
const POST = "post INTEGER NOT NULL DEFAULT 0";
const SCHEMA = `
CREATE TABLE IF NOT EXISTS player (id TEXT PRIMARY KEY, user TEXT NOT NULL, leader TEXT NOT NULL, shield INTEGER NOT NULL, home INTEGER NOT NULL, healed INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS town (id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT, name TEXT NOT NULL, x INTEGER NOT NULL, y INTEGER NOT NULL, city INTEGER NOT NULL, levels TEXT NOT NULL, res TEXT NOT NULL, at INTEGER NOT NULL, troops TEXT NOT NULL, rest INTEGER NOT NULL, ${LAND}, ${RIDERS}, ${PEOPLE}, ${HANDS}, ${CALM}, ${FOLK}, ${BARRED}, ${HERD}, ${WARM}, ${DUG}, ${GRAND}, ${DEPOT}, ${MOOD}, UNIQUE (x, y));
CREATE INDEX IF NOT EXISTS town_owner ON town (owner);
CREATE TABLE IF NOT EXISTS job (id INTEGER PRIMARY KEY AUTOINCREMENT, town INTEGER NOT NULL, kind TEXT NOT NULL, what INTEGER NOT NULL, qty INTEGER NOT NULL, start INTEGER NOT NULL, each INTEGER NOT NULL, done INTEGER NOT NULL, ${ALONE});
CREATE INDEX IF NOT EXISTS job_done ON job (done);
CREATE TABLE IF NOT EXISTS march (id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL, kind TEXT NOT NULL, origin INTEGER NOT NULL, x INTEGER NOT NULL, y INTEGER NOT NULL, fx INTEGER NOT NULL, fy INTEGER NOT NULL, troops TEXT NOT NULL, hero INTEGER NOT NULL, loot TEXT NOT NULL, name TEXT NOT NULL, play INTEGER NOT NULL, foeplay INTEGER NOT NULL DEFAULT 0, depart INTEGER NOT NULL, arrive INTEGER NOT NULL, ${TRIP});
CREATE INDEX IF NOT EXISTS march_arrive ON march (arrive);
CREATE INDEX IF NOT EXISTS march_owner ON march (owner);
CREATE INDEX IF NOT EXISTS march_place ON march (x, y);
CREATE INDEX IF NOT EXISTS march_origin ON march (origin);
CREATE INDEX IF NOT EXISTS job_town ON job (town);
CREATE TABLE IF NOT EXISTS battle (id TEXT PRIMARY KEY, owner TEXT NOT NULL, origin INTEGER NOT NULL, town INTEGER NOT NULL, x INTEGER NOT NULL, y INTEGER NOT NULL, troops TEXT NOT NULL, hero INTEGER NOT NULL, foeowner TEXT, foe TEXT NOT NULL, foehero INTEGER NOT NULL, play INTEGER NOT NULL, foeplay INTEGER NOT NULL, until INTEGER NOT NULL, since INTEGER NOT NULL, ${POST}, ${TRIP});
CREATE TABLE IF NOT EXISTS post (id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL, kind INTEGER NOT NULL, x INTEGER NOT NULL, y INTEGER NOT NULL, name TEXT NOT NULL, town INTEGER NOT NULL, troops TEXT NOT NULL, food REAL NOT NULL, at INTEGER NOT NULL, due INTEGER NOT NULL, warned INTEGER NOT NULL, refill INTEGER NOT NULL, rules TEXT NOT NULL DEFAULT 'null', chest TEXT NOT NULL DEFAULT '[0,0,0,0,0]', ${PASSED}, UNIQUE (x, y));
CREATE TABLE IF NOT EXISTS known (owner TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS band (x INTEGER NOT NULL, y INTEGER NOT NULL, until INTEGER NOT NULL, PRIMARY KEY (x, y));
CREATE TABLE IF NOT EXISTS report (id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL, at INTEGER NOT NULL, data TEXT NOT NULL, seen INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS report_owner ON report (owner, id);
CREATE TABLE IF NOT EXISTS fate (owner TEXT PRIMARY KEY, at INTEGER NOT NULL, seen INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS happening (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, owner TEXT NOT NULL, town INTEGER NOT NULL, province INTEGER NOT NULL, x INTEGER NOT NULL, y INTEGER NOT NULL, level INTEGER NOT NULL, terms TEXT NOT NULL, since INTEGER NOT NULL, until INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS town_city ON town (city) WHERE city>0;
CREATE INDEX IF NOT EXISTS battle_until ON battle (until);
CREATE INDEX IF NOT EXISTS battle_owner ON battle (owner);
CREATE INDEX IF NOT EXISTS battle_foe ON battle (foeowner);
CREATE INDEX IF NOT EXISTS battle_origin ON battle (origin);
CREATE INDEX IF NOT EXISTS battle_town ON battle (town);
CREATE INDEX IF NOT EXISTS band_until ON band (until);
CREATE TABLE IF NOT EXISTS seca (province INTEGER PRIMARY KEY, ended INTEGER NOT NULL, had INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS fate_at ON fate (at);
CREATE INDEX IF NOT EXISTS happening_until ON happening (until);
CREATE INDEX IF NOT EXISTS happening_owner ON happening (owner);
CREATE INDEX IF NOT EXISTS happening_town ON happening (town);
CREATE INDEX IF NOT EXISTS happening_land ON happening (province);
CREATE INDEX IF NOT EXISTS happening_kind ON happening (kind);
CREATE TABLE IF NOT EXISTS convoy (id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL, town INTEGER NOT NULL, target INTEGER NOT NULL, loot TEXT NOT NULL, every INTEGER NOT NULL, at INTEGER NOT NULL, pass TEXT NOT NULL, ${WAY}, sent INTEGER NOT NULL, why TEXT NOT NULL, ${WARNED});
CREATE INDEX IF NOT EXISTS convoy_at ON convoy (at);
CREATE INDEX IF NOT EXISTS convoy_owner ON convoy (owner);
CREATE TABLE IF NOT EXISTS era (start INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS lleno (town INTEGER PRIMARY KEY, goods TEXT NOT NULL, at INTEGER NOT NULL);
${SCORE}
${PACT}
${BOND}
${FAITHFUL}
${RENOWN}
${SMITHY}
${CRAFTED}
${WARDS}
${FORTUNE}
${TRADING}
${ARRIVALS}
${BOURSE}
${FAVOUR}
${ROOTS}
${VEINS}
${COUNCIL}
${WAITING}
${SUPPORT}
${DUES}
${LENT}
${VOLUNTEERING}
${ALLIED}
${GLANCES}
${CHOICE}
${PACTS}
${WATCH}
${TRIBUTE}
${SIEGES}
DROP TABLE IF EXISTS mudanza;
CREATE TABLE IF NOT EXISTS annal (day TEXT NOT NULL, what TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, what));
${DEEDS}
`;
// Kinds of things that history changes, as reglas/epoca.blood counts them.
const MARCHES = 1;
const PLUNDER = 2;
const TRAINING = 3;
const WORKING = 4;
const VOLUNTEERS = 5;
const SHOPPING = 6;
const MAIL = 7;
export const CITY_NAMES = [
  "Buenos Aires",
  "Santa Fe",
  "Paraná",
  "Corrientes",
  "Córdoba",
  "Santiago del Estero",
  "San Miguel de Tucumán",
  "Salta",
  "Catamarca",
  "La Rioja",
  "San Juan",
  "Mendoza",
  "San Luis",
  "Montevideo",
  "Asunción",
  "La Paz",
  "Cochabamba",
  "Chuquisaca",
  "Potosí",
  "Santa Cruz",
  "La Serena",
  "Santiago de Chile",
  "Concepción",
  "Porto Alegre",
  "São Paulo",
  "Cuiabá",
  "Jujuy",
  "Tarija",
  "Oruro",
  "Colonia del Sacramento",
  "Valparaíso",
  "Concepción del Uruguay",
  "Río Cuarto",
  "Villa Rica",
  "Copiapó",
  "Rio Grande",
];

/** Of world_migration: nobody rules the great cities any more. */
const RELEASE = 630;
const WORLD_MIGRATION =
  "CREATE TABLE IF NOT EXISTS world_migration (version INTEGER PRIMARY KEY)";
/** And whoever had carts that leave on their own knows by where they go. */
const SHOWN = 600;
/** And that the towns began to care for whom they work, and the sky to be
 * looked at. */
const HEART = 500;
/** And that the old cities began to, because they can be besieged. */
const PRIDE = 501;
/** What was made of the arms of those who fell, in goods from overseas. */
interface Arms {
  mended: number;
  seized: number;
}

/** The day in Argentina, which does not change its clocks. */
export const dayOf = (time: number) =>
  new Date(time - 3 * HOUR).toISOString().slice(0, 10);

/** Asks the world for something from another part of the site. */
export async function world<T>(
  env: Bindings,
  action: string,
  body: unknown,
  realm: Realm
): Promise<T> {
  const worlds = env.DOMINIOS_MUNDO;
  const response = await worlds
    .get(worlds.idFromName(realm.store), NEAR)
    .fetch(`https://mundo/${action}`, {
      body: JSON.stringify(body),
      method: "POST",
    });
  const data = (await response.json()) as T & { error?: string };
  if (!response.ok) {
    throw new Refusal(data.error ?? "El mundo no respondió.");
  }
  return data;
}

/** The screens a page may say it is at. */
const SCREENS = new Set(["batalla", "charla", "mapa", "partes", "pueblo"]);
interface Sight {
  at: number;
  faction: number;
  where: string;
}

/** Something that happens at some moment. */
interface Due {
  id: string;
  kind: string;
  t: number;
}

type Told = Report & {
  at: number;
  id: number;
};

/** What is known of a post and since when, 0 if it is in sight. */
const dated = (
  [id, kind, x, y, faction, name, user, fee, shut]: Watch,
  at: number
) => [
  ...[id, kind, x, y, faction, name, user, at, fee],
  // Only since the revision it is said whether it is closed.
  ...(shut === undefined ? [] : [shut]),
];

/** A city whose ruler is not known. Everybody knows where they stand. */
const veiled = ([id, x, y, city, , name]: Place) => [
  id,
  x,
  y,
  city,
  -1,
  name,
  "",
  0,
  0,
  -1,
];

export class Mundo {
  private readonly ctx: DurableObjectState;
  private readonly sql: SqlStorage;
  /** What each faction gains from its cities, until one changes hands. */
  private readonly gains = new Map<number, number[]>();
  /** What each caudillo was told, until there is something new. */
  private readonly news = new Map<string, Told[]>();
  /** Who holds each session. The accounts live on the other side of the
   * planet, and asking them again for every order is most of the wait. */
  private readonly guests = new Map<string, { seat: Seat; until: number }>();
  /** Where each one was last seen. Only for the staff, and never stored. */
  private readonly seen = new Map<string, Sight>();
  /** What has to reach the phones, once what it tells is stored. */
  private outbox: Notice[] = [];
  /** Attacks that somebody already heard about, and when. */
  private readonly alerts = new Map<string, number>();
  /** Rows read since it woke up. The plan of the server pays for them. */
  private reads = 0;
  private picture:
    | {
        at: number;
        cleared: [number, number][];
        dry: [number, number][];
        /** The droughts that were announced, and from when to when. */
        drying: [number, number, number][];
        storm: Storm | null;
        towns: { owner: string | null; place: Place }[];
      }
    | undefined;
  /** Everybody who is on the road, read once and followed from then on. */
  private roster: Map<number, March> | undefined;
  private watches: Map<number, Post> | undefined;
  /** Which outpost each march gets to next, and when. */
  private gates: Map<number, { post: number; t: number }> | undefined;
  /** What each caudillo remembers of what is out of sight. */
  private readonly minds = new Map<string, Memory>();
  /** The next load that leaves on its own, or null if there is none. */
  private convoy: Due | null | undefined;
  /** The offers of every market, until one of them changes. */
  private stalls: Stall[] | undefined;
  /** The points of each faction, and who gave them. */
  private readonly score = new Score({
    freed: () => this.released,
    haste: () => this.haste,
    rows: (query, ...values) => this.rows(query, ...values),
    write: (query, ...values) => {
      this.sql.exec(query, ...values);
    },
  });
  /** Who goes first, and who joined against them. */
  private readonly reign = new Reign({
    day: (now) => this.dayAt(now),
    first: (now) => this.score.first(now),
    rows: (query, ...values) => this.rows(query, ...values),
    write: (query, ...values) => {
      this.sql.exec(query, ...values);
    },
  });
  /** When the season began. */
  private start: number | undefined;
  /** Some worlds run faster, and those of the tests much more. */
  private readonly haste: number;
  /** What people need does not run faster, except in the tests. */
  private readonly rush: number;
  /** Which of the worlds this is, and in which season. Those of the tests may
   * be none. */
  private readonly realm: Realm | undefined;
  /** What the sign of this world says, for a while. */
  private board: { at: number; people: number; sizes: number[] } | undefined;
  /** Test worlds may know what comes next. */
  private readonly omens: number[];
  private readonly calm: boolean;
  /** Lots are only drawn where there is luck: see strays(). */
  private readonly lot: () => number;
  private readonly env: Bindings;
  private readonly peoples: Peoples;
  private readonly church: Church;
  private readonly renown: Renown;
  private readonly smithy: Smithy;
  private readonly crafts: Crafts;
  private readonly wards: Wards;
  private readonly lent: Guests;
  private readonly volunteers: Volunteers;
  private readonly allies: Allies;
  private readonly fortunes: Fortunes;
  private readonly commerce: Commerce<Town>;
  private readonly lonja: Lonja<Town>;
  private readonly favour: Favour;
  private readonly regions: Regions;
  private readonly roots: Roots;
  private readonly veins: Veins;
  private readonly storms: Storms;
  private readonly droughts: Droughts;
  private readonly council: Council;
  private readonly waiting: Queue;
  private readonly masters: Masters<Town>;
  private readonly log: Log;
  private readonly support: Support<Town>;
  private readonly tolls: Dues;
  private readonly glances: Glances;
  private readonly choices: Choices;
  private readonly crossing: Crossings;
  private readonly embassy: Embassy<Town>;
  /** See asedio.ts. */
  private readonly sieges: Asedio;
  readonly refuse = refuse;

  constructor(ctx: DurableObjectState, env: Bindings) {
    this.ctx = ctx;
    this.env = env;
    this.sql = ctx.storage.sql;
    const { DOMINIOS_MUNDO: worlds } = env;
    const isNamed = (name: string) =>
      ctx.id.equals(worlds.idFromName(name) as never);
    // A day more, in case somebody arrives with a clock ahead of this one.
    this.realm = seasons(env, Date.now() + 24 * HOUR)
      .flat()
      .find((r) => isNamed(r.store));
    this.rush = Number(env.DOMINIOS_PRISA) || 1;
    this.haste = this.rush * (this.realm?.haste ?? 1);
    this.calm = env.DOMINIOS_SUERTE === "calma";
    this.lot = env.DOMINIOS_SUERTE ? () => 1 : Math.random;
    this.omens = [...(env.DOMINIOS_SUERTE ?? "")].map(Number).filter(Boolean);
    this.sql.exec(SCHEMA);
    const host: Host = {
      famed: (owner, now) => this.catchUp(this.player(owner)?.home ?? 0, now),
      haste: this.haste,
      rows: (query, ...values) => this.rows(query, ...values),
      write: (query, ...values) => {
        this.sql.exec(query, ...values);
      },
      renamed: (owner, now) => this.renamed(owner, now),
    };
    this.peoples = new Peoples(host);
    this.church = new Church(host);
    this.renown = new Renown(host, (owner) =>
      Math.max(0, ...this.townsOf(owner).map((t) => giftOf(t, WORK.home)))
    );
    this.smithy = new Smithy(host);
    this.crafts = new Crafts(host);
    this.wards = new Wards(host);
    this.lent = new Guests(host);
    this.volunteers = new Volunteers(host);
    this.allies = new Allies(host);
    this.fortunes = new Fortunes(host, CITIES, !env.DOMINIOS_SUERTE);
    this.regions = new Regions({
      ...host,
      chapters: (now) => rule(71, this.dayAt(now)),
      fame: (owner, city, now) => this.commerce.value(owner, city, now),
      haulage: (from, to) => this.haulage(from, to),
      reformed: (now) => this.reformed(now),
    });
    this.favour = new Favour(host, (now) => this.score.settle(now));
    this.commerce = this.merchants(host);
    this.lonja = this.bourse(host);
    this.roots = new Roots(host);
    this.veins = new Veins(host, !env.DOMINIOS_SUERTE);
    this.storms = new Storms(host, !env.DOMINIOS_SUERTE);
    this.droughts = new Droughts(host, !env.DOMINIOS_SUERTE);
    this.council = new Council(host);
    this.waiting = new Queue(host);
    this.masters = this.builders();
    this.log = new Log(host);
    this.glances = new Glances(host);
    this.support = this.friends();
    this.tolls = this.duties();
    this.choices = new Choices(host, this.rush);
    this.embassy = this.envoys(host);
    this.sieges = new Asedio(this, host, this.rush);
    this.crossing = this.crossroads(host);
    ctx.storage.transactionSync(() => this.modernize());
    recall(this.sql, dayOf(Date.now()));
    this.seed();
    this.fortunes.begin(Date.now(), this.began);
    this.commerce.begin(Date.now());
    this.veins.begin(Date.now());
    if (this.storms.idle()) {
      this.cloud(Math.max(Date.now(), this.began));
    }
    if (!(env.DOMINIOS_SUERTE || this.choices.begun)) {
      ctx.storage.transactionSync(() => this.callToChoose(Date.now()));
    }
  }

  async fetch(request: Request): Promise<Response> {
    const action = new URL(request.url).pathname.slice(1);
    if (action === "vaciar") {
      return await this.wipe();
    }
    const body = await request.json();
    try {
      const now = Date.now();
      // Either everything an order does is stored, or nothing is.
      if (now < this.next) {
        this.ctx.storage.transactionSync(() => this.run(now));
        this.send();
      }
      const result = this.ctx.storage.transactionSync(() =>
        this.answer(action, body as never, now)
      );
      this.send();
      return Response.json(result ?? {});
    } catch (cause) {
      // What was undone must not be remembered.
      this.forgetAll();
      if (cause instanceof ExpiredEscort) {
        // Refund the seller only after rolling back the buyer's entire order.
        this.ctx.storage.transactionSync(() =>
          this.expire(cause.offer, Date.now())
        );
      }
      if (cause instanceof Refusal) {
        return Response.json({ error: cause.message }, { status: 409 });
      }
      throw cause;
    } finally {
      await this.wake();
    }
  }

  /** What was told goes out to the phones. The world does not wait for it. */
  private send() {
    const { outbox, realm } = this;
    if (!outbox.length) {
      return;
    }
    this.outbox = [];
    const other = realm && realm.id !== MAIN ? realm : undefined;
    this.ctx.waitUntil(
      notify(this.env, outbox, other).catch((cause) =>
        stumble(this.env.DOMINIOS_DB, `Avisos: ${cause}`).catch(() => undefined)
      )
    );
  }

  private forgetAll() {
    this.outbox = [];
    this.holdings.clear();
    this.alerts.clear();
    this.gains.clear();
    this.score.drop();
    this.reign.drop();
    this.church.drop();
    this.renown.drop();
    this.crafts.drop();
    this.wards.drop();
    this.lent.drop();
    this.allies.drop();
    this.fortunes.drop();
    this.commerce.drop();
    this.favour.drop();
    this.regions.drop();
    this.roots.drop();
    this.waiting.drop();
    this.veins.drop();
    this.storms.drop();
    this.droughts.drop();
    this.peoples.drop();
    this.choices.drop();
    this.embassy.drop();
    this.sieges.drop();
    this.crossing.guards.drop();
    this.gates = undefined;
    this.start = undefined;
    this.news.clear();
    this.minds.clear();
    this.picture = undefined;
    this.roster = undefined;
    this.watches = undefined;
    this.convoy = undefined;
    this.stalls = undefined;
    this.released = false;
    this.dawned.clear();
    this.early = false;
  }

  /** What stayed behind when the first world moved, with accounts that may have
   * left since then. Nobody plays there, and no other world can be emptied. */
  private async wipe() {
    const { DOMINIOS_MUNDO: worlds } = this.env;
    if (!this.ctx.id.equals(worlds.idFromName(BEFORE) as never)) {
      return Response.json({ error: "Orden desconocida." }, { status: 409 });
    }
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
    return Response.json({});
  }

  async alarm() {
    if (Date.now() >= this.next) {
      return;
    }
    try {
      this.ctx.storage.transactionSync(() => this.run(Date.now()));
      this.send();
    } catch (cause) {
      this.forgetAll();
      throw cause;
    }
    await this.wake();
  }

  private answer(
    action: string,
    body: {
      apartados?: { id: string; until: number }[];
      host?: string;
      id: string;
      name: string;
      ids: string[];
      order: Record<string, unknown>;
      out: string[];
      outcome: Outcome;
      pass?: Pass;
      seat: Seat;
      since: string;
    },
    now: number
  ) {
    switch (action) {
      case "conocido": {
        const guest = this.guests.get(body.id);
        return guest && guest.until > now && guest.seat.user === body.name
          ? {
              id: guest.seat.id,
              state: this.heed(guest.seat, body.order, now),
            }
          : {};
      }
      case "orden": {
        const seat = this.asHere(body.seat);
        this.greet(seat);
        this.trust(seat, body.pass, now);
        return this.heed(seat, body.order, now, body.host);
      }
      case "anfitrion":
        return this.inviter(body.id);
      case "asentados":
        return {
          ids: this.rows<{ owner: string }>(
            `SELECT DISTINCT owner FROM town WHERE owner IN (SELECT value FROM json_each(?)) AND json_extract(levels,'$[${HOME}]')>=${rule(10, CART)}`,
            JSON.stringify(body.ids)
          ).map((t) => t.owner),
        };
      case "cartel":
        return this.sign(now);
      case "bando":
        return {
          faction: this.player(body.id)?.leader.faction ?? null,
          settled: this.townsOf(body.id).length > 0,
        };
      case "salir":
        return this.distrust(body.id);
      case "apartados":
        return this.setAside(body.apartados ?? [], now);
      case "entrar":
        return this.enter(this.asHere(body.seat), body.id, now);
      case "resultado":
        return this.settleBattle(body.id, body.outcome, now, true);
      case "faccion":
        return {
          faction: this.townsOf(body.id).length
            ? this.player(body.id)?.leader.faction
            : null,
        };
      case "consumo":
        return { reads: this.reads };
      case "caudillos":
        return {
          ids: this.rows<Player>("SELECT id FROM player").map((p) => p.id),
        };
      case "censo":
        return census(this.reader, body.since, body.out ?? [], now);
      case "presentes":
        return { seen: this.sights(body.ids) };
      case "ficha":
        return sheet(this.reader, body.id, (town) =>
          this.grow(town as Town, now)
        );
      case "pactos":
        return {
          pacts: [
            ...this.embassy.among(body.ids),
            ...this.sieges.parley.among(body.ids),
          ],
        };
      case "traspasos":
        return {
          swaps: this.sieges.conquest.swaps(),
          tolls: this.tolls.view(now),
        };
      case "galpones":
        return this.storesOf(body.ids, now);
      case "cierre":
        return { next: this.next };
      case "recuerdos":
        return { keepsakes: this.keepsakes(now) };
      case "respaldo":
        return this.copy(now);
      case "olvidar":
        return this.forget(body.id, now);
      case "trasladar":
        return this.uproot(body as unknown as Removal, now);
      default:
        return refuse("Orden desconocida.");
    }
  }

  // Storage -------------------------------------------------------------------

  private rows<T>(query: string, ...values: SqlStorageValue[]): T[] {
    const cursor = this.sql.exec<Row>(query, ...values);
    const found = cursor.toArray();
    this.reads += cursor.rowsRead;
    return found.map((row) => {
      for (const field of [
        "land",
        "levels",
        "res",
        "troops",
        "loot",
        "foe",
        "leader",
        "terms",
        "trip",
        "rules",
        "chest",
        "botin",
        "hands",
        "folk",
        "shops",
        "herd",
        "dug",
        "grand",
        "mood",
        "passed",
        "wares",
        "way",
      ]) {
        if (typeof row[field] === "string") {
          row[field] = JSON.parse(row[field]);
        }
      }
      if (row.troops) {
        row.troops = whole(row.troops as unknown as number[]) as never;
      }
      return row as T;
    });
  }

  private readonly reader: Rows = (query, ...values) =>
    this.rows(query, ...values);

  private player(id: string | null): Player | undefined {
    return id
      ? this.rows<Player>("SELECT * FROM player WHERE id=?", id)[0]
      : undefined;
  }

  private town(id: number): Town | undefined {
    return this.rows<Town>("SELECT * FROM town WHERE id=?", id)[0];
  }

  private townAt(x: number, y: number): Town | undefined {
    return this.rows<Town>("SELECT * FROM town WHERE x=? AND y=?", x, y)[0];
  }

  private townsOf(owner: string): Town[] {
    return this.rows<Town>(
      "SELECT * FROM town WHERE owner=? ORDER BY id",
      owner
    );
  }

  private store(town: Town) {
    this.sql.exec(
      "UPDATE town SET owner=?, name=?, levels=?, res=?, at=?, troops=?, rest=?, riders=?, people=?, hands=?, folk=?, barred=?, shops=?, herd=?, dug=?, grand=?, wares=?, mood=? WHERE id=?",
      town.owner,
      town.name,
      JSON.stringify(town.levels),
      JSON.stringify(town.res),
      town.at,
      written(town.troops),
      town.rest,
      town.riders,
      town.people,
      JSON.stringify(town.hands),
      JSON.stringify(town.folk),
      town.barred,
      JSON.stringify(town.shops),
      JSON.stringify(town.herd),
      JSON.stringify(town.dug),
      JSON.stringify(town.grand),
      JSON.stringify(town.wares),
      JSON.stringify(town.mood),
      town.id
    );
    // A work that waits for goods begins as soon as they are there.
    const held = this.waiting.live(town.id);
    if (
      held &&
      held.at > town.at &&
      covers(town.res, costOf(town, held.what, this.nextLevel(town, held)))
    ) {
      this.waiting.keep({ ...held, at: town.at });
    }
  }

  private storeHero({ healed, home, id, shield }: Player, now: number) {
    const before = this.player(id)?.home ?? 0;
    if (before !== home) {
      // Neither the town they leave nor the one they get to had them until now
      // as it will from now on.
      this.catchUp(before, now);
      this.catchUp(home, now);
    }
    this.sql.exec(
      "UPDATE player SET home=?, healed=?, shield=? WHERE id=?",
      home,
      healed,
      shield,
      id
    );
  }

  private hasColumn(table: string, column: string) {
    return (
      this.rows(
        `SELECT 1 FROM pragma_table_info('${table}') WHERE name='${column}'`
      ).length > 0
    );
  }

  /** Before 2027 there were four goods and no lots in the country. Whatever is
   * still like that catches up, and the rest is left alone. */
  private modernize() {
    // Bringing a town up to date takes knowing what time of the year it is.
    this.dawn();
    // Works used to wait for whatever else was being built.
    this.sql.exec(
      `UPDATE job SET start=?1, done=?1+each WHERE kind='obra' AND start>?1
       AND NOT EXISTS (SELECT 1 FROM job AS other WHERE other.town=job.town
       AND other.kind='obra' AND other.what=job.what AND other.id<job.id)`,
      Date.now()
    );
    for (const [table, name, column] of [
      ["town", "land", LAND],
      ["town", "shops", SHOPS],
      ["town", "wares", DEPOT],
      ["town", "riders", RIDERS],
      ["town", "grand", GRAND],
      ["post", "passed", PASSED],
      ["apoyo", "giver", GIVER],
      ["post", "botin", "botin TEXT"],
      ["guardia_fija", "warned", WARNED],
      ["job", "sola", ALONE],
      ["espera", "before", QUICK],
      ["rescate", "total", PAID],
    ]) {
      if (!this.hasColumn(table, name)) {
        this.sql.exec(`ALTER TABLE ${table} ADD COLUMN ${column}`);
      }
    }
    this.pave();
    if (isAsked(this.env)) {
      console.warn("Sin unidades", JSON.stringify(plain(this.sql)));
    }
    if (!this.hasColumn("auxilio", "food")) {
      this.sql.exec(`ALTER TABLE auxilio ADD COLUMN ${RATIONS}`);
      this.sql.exec(`ALTER TABLE auxilio ADD COLUMN ${RATIONED}`);
      this.sql.exec(`ALTER TABLE auxilio ADD COLUMN ${ROAD}`);
    }
    const endless = !this.hasColumn("town", "dug");
    if (endless) {
      this.sql.exec(`ALTER TABLE town ADD COLUMN ${DUG}`);
    }
    if (!this.hasColumn("town", "mood")) {
      this.sql.exec(`ALTER TABLE town ADD COLUMN ${MOOD}`);
    }
    const unherded = !this.hasColumn("town", "herd");
    if (unherded) {
      this.sql.exec(`ALTER TABLE town ADD COLUMN ${HERD}`);
    }
    for (const { city, id, land, levels, owner, res, x, y } of this.rows<Town>(
      `SELECT * FROM town WHERE json_array_length(levels)<${PLACES.length} OR json_array_length(land)<${LOTS} OR json_array_length(res)<${YIELDS.length}`
    )) {
      const hides = owner || !city ? OLD_HIDES : this.coffers(city)[HIDES];
      this.sql.exec(
        "UPDATE town SET land=?, levels=?, res=? WHERE id=?",
        JSON.stringify(
          city ? lots((n) => rule(46, city, n)) : wider(land, x, y)
        ),
        JSON.stringify([...levels, ...bare()].slice(0, PLACES.length)),
        JSON.stringify([...res, hides].slice(0, YIELDS.length)),
        id
      );
    }
    for (const { id, loot } of this.rows<March>(
      `SELECT id, loot FROM march WHERE json_array_length(loot)<${YIELDS.length}`
    )) {
      this.sql.exec(
        "UPDATE march SET loot=? WHERE id=?",
        JSON.stringify(add(nothing(), loot)),
        id
      );
    }
    this.lowerFog();
    this.dismiss(Date.now());
    this.peoples.begin(Date.now());
    this.church.begin(() => this.occupied());
    if (!this.hasColumn("town", "warm")) {
      this.foretell(Date.now());
    }
    this.populate(Date.now());
    if (unherded) {
      this.giveHerds(Date.now());
    }
    this.migrateMines(endless, Date.now());
  }

  /** Which of the days of the revision had come, once that was looked at. */
  private readonly dawned = new Map<number, boolean>();
  /** Whether one of those days has just come, which happens a single time. */
  private dawns(day: number, isOn: boolean) {
    if (this.dawned.get(day) === isOn) {
      return false;
    }
    this.dawned.set(day, isOn);
    const isDone =
      this.rows("SELECT 1 FROM world_migration WHERE version=?", day).length >
      0;
    if (isDone && !isOn) {
      // The day was put off, so it is still to come.
      this.sql.exec("DELETE FROM world_migration WHERE version=?", day);
    }
    if (isDone || !isOn) {
      return false;
    }
    this.sql.exec("INSERT INTO world_migration (version) VALUES (?)", day);
    return true;
  }
  /** Until the day of the revision no town cared for whom it worked, and droughts
   * came with the luck of somebody. What each town gave until then is put away as
   * it was, whenever it is looked at: see grow. Here everything that was foretold
   * for it is counted again, and the sky is looked at for the first time. The old
   * cities begin to care once they can be besieged. */
  private takeHeart(now: number) {
    if (this.legacyMines) {
      return;
    }
    const tend = (which: string) => {
      for (const { id } of this.rows<{ id: number }>(
        `SELECT id FROM town WHERE owner IS NOT NULL AND ${which}`
      )) {
        this.tend(id, now);
      }
    };
    if (this.dawns(HEART, this.reformed(now) !== undefined)) {
      tend("city=0");
      if (this.droughts.idle()) {
        this.clear(Math.max(now, this.began), 0);
      }
    }
    if (this.dawns(PRIDE, this.isOpen(now))) {
      tend("city>0");
    }
  }

  /** Loads that leave on their own keep the way that was chosen. */
  private pave() {
    for (const table of ["convoy", "casa"]) {
      if (!this.hasColumn(table, "way")) {
        this.sql.exec(`ALTER TABLE ${table} ADD COLUMN ${WAY}`);
      }
      if (!this.hasColumn(table, "warned")) {
        this.sql.exec(`ALTER TABLE ${table} ADD COLUMN ${WARNED}`);
      }
    }
  }

  /** Whether the day of the revision of 2027 has come. Until then rivers were
   * crossed anywhere, nobody was slower off the road and nobody held a pass: see
   * docs/caminos.md. */
  /** What the rules are told of the land: 1 until the revision, and then 0. */
  private isOld(now = Date.now()) {
    return Number(this.reformed(now) === undefined);
  }
  /** The rule that finds a place to hide. */
  private hiding(now: number) {
    return this.isOld(now) ? 617 : 42;
  }
  private get isReformed() {
    return this.reformed(Date.now()) !== undefined;
  }

  /** The way from one place to another, as it is done these days. */
  private lookFor(from: Spot, to: Spot, voyage: Voyage = {}) {
    const who = voyage.who === WARRIORS || this.isReformed;
    return travel(from, to, who ? voyage : { ...voyage, who: ANYWHERE });
  }

  /** The day of the revision, whoever had carts that leave on their own is told,
   * once, by where they go from now on and how long they take. */
  private showWays(now: number) {
    if (!this.dawns(SHOWN, this.reformed(now) !== undefined)) {
      return;
    }
    this.gates = undefined;
    for (const { id, leader } of this.rows<Player>("SELECT * FROM player")) {
      const towns = this.townsOf(id);
      const line = (
        from: Town | undefined,
        to: { name: string; x: number; y: number } | undefined,
        { every, pass, way }: Choice & { every: number },
        legs = 1
      ) => {
        if (!(from && to)) {
          return [];
        }
        const { cost, route } = this.lookFor(
          [from.x, from.y],
          [to.x, to.y],
          this.voyage(
            {
              kind: legs > 1 ? "abasto" : "comercio",
              owner: id,
              trip: { pass, way },
              x: to.x,
              y: to.y,
            },
            now
          )
        );
        const pace = (carting(leader.faction, from) * 1000) / this.haste;
        const lasts = Math.round(cost * pace);
        return [
          {
            every,
            from: from.name,
            lasts,
            late: legs * lasts > this.spaced(every),
            over: crossings(route).map(({ x, y }) => [x, y]),
            to: to.name,
          },
        ];
      };
      const mine = (town: number) => towns.find((t) => t.id === town);
      const lista = [
        ...this.convoysOf(id).flatMap((c) =>
          line(mine(c.town), mine(c.target), c)
        ),
        ...this.commerce.runs(id).flatMap(({ city, town, ...c }) =>
          line(
            mine(town),
            {
              name: CITY_NAMES[city - 1],
              x: rule(22, city, 0),
              y: rule(22, city, 1),
            },
            c,
            2
          )
        ),
      ];
      if (lista.length) {
        this.report(id, now, { kind: "envios", lista });
      }
    }
  }

  private legacyMines = false;

  /** 0019 belongs to the world's SQLite database. The marker, settlement
   * and notices commit together in modernize's transaction. */
  private migrateMines(endless: boolean, now: number) {
    this.sql.exec(WORLD_MIGRATION);
    if (this.rows("SELECT 1 FROM world_migration WHERE version=19").length) {
      return;
    }
    this.legacyMines = true;
    if (!endless) {
      for (const town of this.rows<Town>(
        "SELECT * FROM town WHERE dug<>'{}'"
      )) {
        this.sql.exec(
          "UPDATE town SET dug=? WHERE id=?",
          JSON.stringify(normalize(town)),
          town.id
        );
      }
      this.run(now);
    }
    for (const { id } of this.rows<{ id: number }>(
      "SELECT id FROM town WHERE owner IS NOT NULL OR dug<>'{}'"
    )) {
      const town = this.town(id);
      if (!town) {
        continue;
      }
      if (town.owner && !endless) {
        this.settle(town, now);
      }
      this.sql.exec(
        "UPDATE town SET dug=? WHERE id=?",
        JSON.stringify(migrated(town)),
        town.id
      );
    }
    this.legacyMines = false;
    for (const held of this.rows<Held>(
      "SELECT * FROM espera WHERE why LIKE 'La veta se agot%'"
    )) {
      const town = this.town(held.town);
      if (town?.owner && pits(town).includes(held.what)) {
        this.waiting.keep({ ...held, why: "", at: now });
      }
    }
    for (const { id } of this.rows<{ id: string }>("SELECT id FROM player")) {
      this.report(id, now, { kind: "mina", stage: 0, renewed: true });
    }
    this.sql.exec("INSERT INTO world_migration VALUES (19)");
  }

  /** Until the last days of 2026 there were outlaws on a posta. Whoever is
   * waiting there for a battle comes back. */
  private dismiss(now: number) {
    for (const battle of this.rows<Battle>(
      "SELECT * FROM battle WHERE since=0 AND until>?",
      now
    )) {
      if (this.isPointless(battle)) {
        this.sql.exec("UPDATE battle SET until=? WHERE id=?", now, battle.id);
      }
    }
  }

  /** Until the last days of 2026 nobody burned any wood. Whoever was here is
   * told some days before it begins. */
  private foretell(now: number) {
    const from = now + warned() * HOUR;
    this.sql.exec(`ALTER TABLE town ADD COLUMN ${WARM}`);
    this.sql.exec("UPDATE town SET warm=?", from);
    for (const { owner } of this.rows<{ owner: string }>(
      "SELECT DISTINCT owner FROM town WHERE owner IS NOT NULL"
    )) {
      this.report(owner, now, { from, kind: "lena" });
    }
  }

  /** Until the last days of 2026 nobody counted the horses. Those of the riders
   * are theirs, and every town is given some more, by the size of its army. */
  private giveHerds(now: number) {
    for (const town of this.rows<Town>(
      "SELECT * FROM town WHERE owner IS NOT NULL"
    )) {
      this.settle(town, Math.max(town.at, now));
      const army: number[] = [...town.troops];
      for (const { troops } of [...this.away(town), ...this.posted(town)]) {
        for (const [k, n] of troops.entries()) {
          army[k] += n;
        }
      }
      for (const { qty, what } of this.jobs(town.id, "tropa")) {
        army[what - 2] += qty;
      }
      const soldiers = army.slice(0, 3) as Troops;
      town.herd = dowry(soldiers[2], this.appetite(soldiers));
      this.store(town);
    }
  }

  /** Until the end of 2026 only the troops counted, and then there were some
   * villagers of no age. Now there is more room, so every settlement fills with
   * as many people as it can feed, and nobody loses anything: what it gave until
   * now is put away as it was, and there is time to get used to the rest. */
  private populate(now: number) {
    if (this.hasColumn("town", "folk")) {
      return;
    }
    const counted = this.hasColumn("town", "people");
    for (const column of [
      ...(counted ? [] : [PEOPLE, HANDS, CALM]),
      FOLK,
      BARRED,
    ]) {
      this.sql.exec(`ALTER TABLE town ADD COLUMN ${column}`);
    }
    for (const town of this.rows<Town>("SELECT * FROM town")) {
      if (town.owner) {
        this.putAway(town, counted, now);
      }
      if (!counted) {
        town.people = Math.max(2 * sum(crops(town)), rooted());
      }
      town.at = Math.max(town.at, now);
      const { folk, people } = this.crowd(town);
      this.sql.exec(
        "UPDATE town SET res=?, at=?, people=?, folk=?, calm=? WHERE id=?",
        JSON.stringify(town.res),
        town.at,
        people,
        JSON.stringify(folk),
        Math.max(town.calm, now + grace() * HOUR),
        town.id
      );
    }
    this.gains.clear();
    this.roster = undefined;
    this.watches = undefined;
  }

  /** What a town made until now, by the rules that there were. */
  private putAway(town: Town, counted: boolean, now: number) {
    const before = town.res;
    const { rations, wages } = this.dependents(town);
    const guard = (op: number) =>
      sum(town.troops.slice(0, 3).map((n, i) => n * rule(op, i + 2)));
    const rates = formerly(
      this.tilled(town, this.player(town.owner)),
      {
        hands: town.hands,
        levels: crops(town),
        people: counted ? town.people : undefined,
      },
      { food: rations + guard(7), gold: wages + guard(WAGE) }
    );
    const hours = (Math.max(0, now - town.at) * this.haste) / HOUR;
    const cap = rule(4, town.levels[STORE]);
    town.res = goods((r) =>
      Math.max(
        0,
        Math.min(Math.max(cap, before[r]), before[r] + rates[r] * hours)
      )
    );
    weigh(
      this.sql,
      dayOf(now),
      "entra",
      town.res.map((v, r) => v - before[r])
    );
  }

  /** The most people who fit in a town and have something to eat, and never
   * fewer than there are. The troops it has are counted among its men. */
  private crowd(town: Town) {
    const { mouths, wagons } = this.dependents(town);
    const free = Math.max(0, roomOf(town) - mouths - town.people);
    const player = this.player(town.owner);
    let best: { food: number; people: number } | undefined;
    for (let part = STEPS; part >= 0; part--) {
      const people = town.people + Math.floor((free * part) / STEPS);
      const folk = usual(people, mouths - wagons);
      const food = player
        ? this.grow({ ...town, folk, people }, town.at).rates[0]
        : 0;
      if (!best || food > best.food) {
        best = { food, people };
      }
      if (food >= 0) {
        break;
      }
    }
    const people = best?.people ?? town.people;
    return { folk: usual(people, mouths - wagons), people };
  }

  /** Before the fog everybody saw the whole country. Each caudillo goes on
   * remembering what was around, what the reports told and who held each city. */
  private lowerFog() {
    if (!this.hasColumn("battle", "post")) {
      this.sql.exec(`ALTER TABLE battle ADD COLUMN ${POST}`);
      this.sql.exec(`ALTER TABLE battle ADD COLUMN ${TRIP}`);
    }
    if (this.hasColumn("march", "trip")) {
      return;
    }
    this.sql.exec(`ALTER TABLE march ADD COLUMN ${TRIP}`);
    const now = Date.now();
    const { towns } = this.atlas(now);
    for (const { id } of this.rows<Player>("SELECT id FROM player")) {
      const own = this.townsOf(id);
      const told = new Set(
        [
          ...this.rows<March>("SELECT * FROM march WHERE owner=?", id),
          ...this.told(id),
        ].map((r) => cellOf((r as March).x, (r as March).y))
      );
      const mind = nothingKnown();
      for (const { owner, place } of towns) {
        const [, x, y, city] = place;
        const near = own.some((t) => Math.hypot(t.x - x, t.y - y) < OLD_SIGHT);
        if (owner !== id && (city || near || told.has(cellOf(x, y)))) {
          learn(mind.towns, cellOf(x, y), { at: now, what: place });
        }
      }
      this.keepInMind(id, mind);
    }
    this.news.clear();
    this.minds.clear();
    this.picture = undefined;
  }

  /** The season begins once, when the list of worlds says and not when somebody
   * comes. */
  private dawn() {
    if (!this.rows("SELECT 1 FROM era").length) {
      const start =
        this.realm?.starts ?? (Number(this.env.DOMINIOS_MAYO) || Date.now());
      this.sql.exec("INSERT INTO era VALUES (?)", start);
    }
  }

  /** The cities of the conquest, without a caudillo until someone claims them. */
  private seed() {
    this.score.begin(Date.now());
    if (this.rows("SELECT 1 FROM town WHERE city=?", CITIES).length) {
      return;
    }
    const known = new Set(
      this.rows<{ city: number }>("SELECT city FROM town WHERE city>0").map(
        (t) => t.city
      )
    );
    for (let city = 1; city <= CITIES; city++) {
      if (known.has(city)) {
        continue;
      }
      this.raiseCity(city);
    }
  }

  /** A city as it is before anybody takes it, with the id that it had. */
  private raiseCity(city: number, id: number | null = null) {
    const w = rule(28, city);
    const land = lots((n) => rule(46, city, n));
    const levels = [
      ...[w + 3, w, w, w, w, w + 2, w + 3, w + 1, 2 * w - 2, w],
      ...bare(),
    ];
    const troops = this.garrison(city);
    this.sql.exec(
      "INSERT INTO town (id,owner,name,x,y,city,land,levels,res,at,troops,rest,people) VALUES (?,NULL,?,?,?,?,?,?,?,?,?,0,?)",
      id,
      CITY_NAMES[city - 1],
      rule(22, city, 0),
      rule(22, city, 1),
      city,
      JSON.stringify(land),
      JSON.stringify(levels),
      JSON.stringify(this.coffers(city)),
      Date.now(),
      JSON.stringify(army(troops)),
      roomOf({ land, levels }) - count(troops)
    );
  }

  private coffers(city: number): Goods {
    return goods(() => 600 * rule(28, city));
  }

  private garrison(city: number): Troops {
    return [rule(25, city, 2), rule(25, city, 3), rule(25, city, 4)];
  }

  // Time ----------------------------------------------------------------------

  private async wake() {
    const [{ next: stored }] = this.rows<{ next: number | null }>(
      `SELECT min(t) AS next FROM (SELECT min(done) AS t FROM job
       UNION ALL SELECT min(arrive) FROM march
       UNION ALL SELECT min(until) FROM battle
       UNION ALL SELECT min(until) FROM happening
       UNION ALL SELECT min(at) FROM fate)`
    );
    // Once there is another season, nothing else happens in this one.
    const next = Math.min(
      stored ?? Number.POSITIVE_INFINITY,
      this.errand()?.t ?? Number.POSITIVE_INFINITY
    );
    if (next === Number.POSITIVE_INFINITY || Date.now() >= this.next) {
      await this.ctx.storage.deleteAlarm();
    } else if ((await this.ctx.storage.getAlarm()) !== next) {
      await this.ctx.storage.setAlarm(Math.max(next, Date.now() + 50));
    }
  }

  /** The first thing that has to be done about whatever is kept in memory. */
  private errand() {
    this.convoy ??=
      this.rows<Due>(
        "SELECT 'convoy' AS kind, id, at AS t FROM convoy ORDER BY at LIMIT 1"
      )[0] ?? null;
    let first = this.convoy ?? undefined;
    for (const { due, id } of this.posts().values()) {
      if (!first || due < first.t) {
        first = { id: String(id), kind: "post", t: due };
      }
    }
    for (const [id, { trip }] of this.marches()) {
      const { at } = this.crossing.guards.errand(trip) ?? NEVER;
      if (!first || at < first.t) {
        first = { id: String(id), kind: "word", t: at };
      }
    }
    for (const [id, { t }] of this.stops()) {
      if (!first || t < first.t) {
        first = { id: String(id), kind: "gate", t };
      }
    }
    const turns = {
      ally: this.allies.due(),
      choice: this.choices.due(),
      city: this.fortunes.due(),
      crossing: this.crossing.due(),
      favour: this.favour.due(),
      guest: this.lent.due(),
      house: this.commerce.due(),
      pact: this.embassy.pacts.due(),
      root: this.roots.due(),
      siege: this.sieges.due(),
      tribute: this.embassy.tributes.due(),
      vein: this.veins.due(),
      wait: this.waiting.due(),
      ward: this.wards.due(),
    };
    for (const [kind, turn] of Object.entries(turns)) {
      if (turn && turn.t < (first?.t ?? Number.POSITIVE_INFINITY)) {
        first = { id: String(turn.id), kind, t: turn.t };
      }
    }
    return first;
  }

  /** Everything that came due, in the order it happened. */
  private run(now: number) {
    this.emancipate(now);
    this.showWays(now);
    for (let n = 0; n < 2000; n++) {
      const [stored] = this.rows<Due>(
        `SELECT 'job' AS kind, id, done AS t FROM job WHERE done<=?1
         UNION ALL SELECT 'march', id, arrive FROM march WHERE arrive<=?1
         UNION ALL SELECT 'battle', id, until FROM battle WHERE until<=?1
         UNION ALL SELECT 'happening', id, until FROM happening WHERE until<=?1
         UNION ALL SELECT 'fate', owner, at FROM fate WHERE at<=?1
         ORDER BY t LIMIT 1`,
        now
      );
      const errand = this.errand();
      const next =
        errand && errand.t <= now && !(stored && stored.t <= errand.t)
          ? errand
          : stored;
      if (!next) {
        this.takeHeart(now);
        return;
      }
      this.happen(next);
    }
  }

  private happen({ id, kind, t }: Due) {
    if (kind === "crossing") {
      return this.crossing.act(Number(id), t);
    }
    if (kind === "favour") {
      return this.favour.weigh(Number(id), t);
    }
    this.event({ id, kind, t });
  }

  private event({ id, kind, t }: Due) {
    if (kind === "job") {
      this.finishJob(Number(id));
    } else if (kind === "march") {
      this.arrive(Number(id));
    } else if (kind === "ward") {
      this.recover(Number(id), t);
    } else if (kind === "ally") {
      this.reconsider(id, t);
    } else if (kind === "choice") {
      this.choose(id, t);
    } else if (kind === "guest") {
      this.lodging(Number(id), t);
    } else if (kind === "post") {
      this.hunger(Number(id), t);
    } else if (kind === "gate") {
      this.gate(Number(id), t);
    } else if (kind === "word") {
      this.turn(Number(id), t);
    } else if (kind === "happening") {
      this.pass(Number(id), t);
    } else if (kind === "convoy") {
      this.sendLoad(Number(id), t);
    } else if (kind === "city") {
      this.befall(Number(id), t);
    } else if (kind === "house") {
      this.commerce.act(Number(id), t);
    } else if (kind === "siege") {
      this.sieges.review(Number(id), t);
    } else if (PROMISES.has(kind)) {
      this.embassy.pass(kind, t);
    } else if (kind === "vein") {
      this.prospect(t);
    } else if (kind === "root") {
      this.season(Number(id), t);
    } else if (kind === "wait") {
      this.recountWork(Number(id), t);
    } else if (kind === "fate") {
      this.visit(id, t);
    } else {
      this.decide(id, t);
    }
  }

  /** Animals of a town that are on the road and will come back to it. Those that
   * somebody bought, or that go to live in another town, will not. */
  private afield(town: Town) {
    const all = this.away(town)
      .filter(
        ({ kind, x, y }) =>
          !(kind && TRADE.has(kind)) || (x === town.x && y === town.y)
      )
      .map(({ trip }) => trip);
    return {
      horsesAway: sum(all.map((t) => (t?.horses ?? 0) + (t?.mounts ?? 0))),
      mulesAway: sum(all.map((t) => t?.mules ?? 0)),
    };
  }

  /** Its soldiers on the march, in battle and with friends. */
  private away(
    town: Town
  ): (Pick<March, "troops"> &
    Partial<Pick<March, "kind" | "trip" | "x" | "y">>)[] {
    return [
      ...this.departed(town.id).filter((m) => m.owner === town.owner),
      ...this.rows<{ trip?: March["trip"]; troops: Army }>(
        "SELECT troops, trip FROM battle WHERE origin=? AND owner=?",
        town.id,
        town.owner
      ),
      ...this.rows<Battle>(
        "SELECT * FROM battle WHERE town=? AND since>0 AND foeowner IS ?",
        town.id,
        town.owner
      ).map(({ foe, trip }) => ({
        troops: army(own(foe, trip.aids), trip.guns),
      })),
      ...this.camps(town).map(({ troops }) => ({ troops: army(troops) })),
      ...this.sieges.away(town),
      // Whoever they defend feeds them, or they eat what they took.
      ...this.lent
        .from(town.id, town.owner)
        .map(({ troops }) => ({ trip: { food: 0 }, troops: army(troops) })),
    ];
  }

  /** And those in the garrisons of the map. */
  private posted(town: Town) {
    return [...this.posts().values()].filter(
      (p) => p.kind !== CAMP && p.town === town.id && p.owner === town.owner
    );
  }

  /** And those who look after the people that it sent to work somewhere. */
  private camps(town: Pick<Town, "id" | "owner">) {
    return [...this.posts().values()].filter(
      (p) => p.kind === CAMP && p.town === town.id && p.owner === town.owner
    );
  }

  /** People of a town who are at work far from it, or on their way. */
  private labour(town: Pick<Town, "id" | "owner">): Folk {
    const going = this.departed(town.id)
      .filter((m) => m.owner === town.owner)
      .flatMap(({ trip }) => (trip.crew ? [trip.crew] : []));
    return [this.veins.workers(this.camps(town)) ?? [], ...going].reduce(
      (all, folk) => joined(all, folk),
      onlyMen(0)
    );
  }

  /** Everybody who lives off a settlement, and what those who are not in it cost.
   * The garrisons of the map have a place here, but live off their provisions. */
  private dependents(town: Town): Dependents & { clad: number } {
    const away = this.away(town);
    // Neither carts nor guns ever leave on their own, so they go with the rest.
    const parked = [0, 0, 0, ...town.troops.slice(3, FIRST_UNIT)] as Army;
    const all = away.reduce((n, { troops }) => add(n, troops), parked);
    // Whoever took their own food was already given it.
    const fed = away
      .filter(({ trip }) => trip?.food === undefined)
      .reduce((n, { troops }) => add(n, troops), parked);
    const posted = this.posted(town);
    const training = this.jobs(town.id, "tropa");
    // The wounded are fed, but nobody pays them.
    const beds = this.wards.of(town.id);
    const abed = beds.reduce((n, w) => add(n, w.troops), [0, 0, 0]);
    const neighbours = sum(beds.map((w) => w.folk));
    // Riders of an ally eat where the rest do, but nobody pays them.
    const allied =
      (this.allies.camped(town.owner, town.id)?.n ?? 0) +
      sum(
        away.map(({ trip }) => ((trip?.food ?? 0) ? 0 : (trip?.allied ?? 0)))
      );
    // Their places at home wait for those who are away at work.
    const labour = this.labour(town);
    const hands = headcount(labour);
    return {
      // Carts, guns, recruits and the militia do not wear cloth. That of the
      // town is counted there with everybody else, so it is taken out here.
      clad:
        clothed(all) +
        sum(posted.map(({ troops }) => clothed(troops))) +
        clothed(town.troops) -
        count(fighters(town.troops)),
      mouths:
        heads(all) +
        count(fighters(town.troops)) +
        sum(posted.map(({ troops }) => count(troops))) +
        sum(training.map((j) => j.qty)) +
        sum(this.jobs(town.id, "pieza").map((j) => j.qty)) * rule(311) +
        count(abed) +
        hands +
        neighbours,
      rations:
        appetite(fed, { allied }) +
        appetite(abed) +
        (neighbours + hands) * rule(88) +
        // Those that nobody asked for eat what they brought.
        appetite(together(this.lent.in(town.id).filter((g) => !offered(g)))) +
        this.roots.needs(town.id),
      wages: wages(all),
      // Nor are the women who went to work.
      wagons:
        all[3] +
        hands -
        men(labour) +
        sum(training.map((j) => (j.what === CART ? j.qty : 0))),
    };
  }

  /** What the cities held by a faction lend to each of its caudillos. */
  private boost(faction: number, gift: number) {
    let gains = this.gains.get(faction);
    if (!gains) {
      const held = this.rows<{ city: number }>(
        "SELECT city FROM town JOIN player ON player.id=town.owner WHERE city>0 AND json_extract(leader,'$.faction')=?",
        faction
      );
      gains = [];
      for (const { city } of held) {
        const kind = rule(27, city);
        gains[kind] = (gains[kind] ?? 0) + rule(28, city);
      }
      this.gains.set(faction, gains);
    }
    return rule(29, gains[gift] ?? 0);
  }

  /** What the works of a settlement give with everybody in their place. */
  private tilled(town: Town, player: Player | undefined): Land {
    if (!player) {
      return { gives: nothing(), meat: 0, sky: 1 };
    }
    const { faction, skill } = player.leader;
    const land = province(town.x, town.y);
    const governs = this.rows(
      "SELECT 1 FROM town WHERE owner=? AND city=?",
      player.id,
      land
    ).length;
    const working = manned(town, this.legacyMines);
    const decline = [0, 0];
    const mines = pits(town);
    const built = (r: number) =>
      working.filter(
        (_, i) => town.levels[i] && workAt(i, town.land) === YIELDS[r]
      );
    const gives = goods((r) => {
      // The cities have nothing for the hides: their gift 4 is training.
      const more =
        (governs ? rule(30) : 0) +
        (r < HIDES ? this.boost(faction, r) : 0) +
        this.crafts.tools(town.id, r);
      if (!this.legacyMines && (r === GOLD || r === STONE) && built(r).length) {
        let amount = 0;
        for (const n of mines) {
          if (!working[n] || workAt(n, town.land) !== YIELDS[r]) {
            continue;
          }
          const base = rule(3, r, working[n], faction, skill, more);
          const { share, slope } = yieldAt(town, n);
          // The great works of a lot are for all those of its kind.
          const fine = 1 + giftAt(rule, town, n);
          amount += base * share * fine;
          decline[r - GOLD] += base * slope * fine;
        }
        return amount;
      }
      const levels = built(r);
      const great = sum(
        working.map((n, i) =>
          n && workAt(i, town.land) === YIELDS[r]
            ? Math.floor(
                rule(3, r, n, faction, skill, more) * giftAt(rule, town, i)
              )
            : 0
        )
      );
      return sum([
        great,
        // With no work at all people find a little by themselves, but nothing
        // comes out of a mine that is over.
        ...(levels.length ? levels.filter(Boolean) : [0]).map((n) =>
          rule(3, r, n, faction, skill, more)
        ),
      ]);
    });
    const works =
      this.fortunes.works(town.city) *
      this.roots.share(town.id) *
      this.sieges.share(town.id);
    const meat = built(HIDES).length ? gives[HIDES] * rule(48) : 0;
    // The worst of the two: a harvest is not lost twice.
    const worst = Math.min(
      this.dryness(town, land),
      this.fortunes.harvest(town.city)
    );
    return {
      decline: decline.map((v) => v * works),
      gives:
        works < 1
          ? goods((r) =>
              !this.legacyMines &&
              (r === GOLD || r === STONE) &&
              built(r).length
                ? gives[r] * works
                : Math.floor(gives[r] * works)
            )
          : gives,
      meat: Math.floor(meat * works),
      sky: worst === 1 && this.storms.over(land) ? LUSH() : worst,
    };
  }

  /** What a drought leaves of the harvest. */
  private dryness(town: Town, land: number) {
    if (!this.droughts.over(land)) {
      return 1;
    }
    const left = rule(37, this.happening("pozos", "town", town.id) ? 1 : 0);
    return 1 - (1 - left) * (1 - giftOf(town, WORK.farm, 1));
  }

  /** What is said of the caudillo of a place, for those who think of going. */
  private draw({ id, owner, x, y }: Town, now: number): Draw {
    return owner
      ? [
          rule(134, 0, this.church.faith(owner, now).value),
          rule(134, 1, Number(this.church.helps(id, now))),
          heard(2, this.peoples.opinions(owner, now)),
          heard(3, this.commerce.opinions(owner, now)),
          ...this.calling(x, y, now),
        ]
      : [0, 0, 0, 0];
  }

  /** What a Guaraní town close by adds to it, once they count. */
  private calling(x: number, y: number, now: number): [] | [number] {
    if (this.reformed(now) === undefined) {
      return [];
    }
    const isNear = ({ guarani, ...m }: Mission) =>
      guarani && Math.hypot(m.x - x, m.y - y) <= rule(654, 1);
    return [this.church.missions.some(isNear) ? rule(654) : 0];
  }

  /** Whether the towns of somebody are being brought up to date for that. */
  private renaming = false;
  /** Somebody is about to be thought of in another way. Whoever came until now
   * came for their old name. */
  private renamed(owner: string, now: number) {
    if (this.renaming) {
      return;
    }
    this.renaming = true;
    try {
      for (const town of this.townsOf(owner)) {
        this.settle(town, now);
      }
    } finally {
      this.renaming = false;
    }
  }

  /** Somebody is about to have one town more or one less. Which one each of the
   * others is among them counts for its loyalty, so until there is such a thing
   * nobody touches them. */
  private reranked(owner: string, now: number) {
    if (this.reformed(now) !== undefined) {
      this.renamed(owner, now);
    }
  }

  /** The day when the hour that is running began, and how many hours are left
   * from then before a town needs firewood. */
  private fire({ warm }: Town, at: number): [number, number] {
    const beat = HOUR / this.haste;
    const begun = at - (at % beat);
    return [this.dayAt(begun), (warm - begun) / beat];
  }

  /** Whether towns can be besieged and taken. */
  private isOpen(now: number) {
    return isRevised(this.env, now);
  }
  /** What is known of the map, of who marches and of the offers is not what it
   * was any more. */
  refresh() {
    this.holdings.clear();
    this.picture = undefined;
    this.roster = undefined;
    this.gates = undefined;
    this.stalls = undefined;
  }
  battlesOf(owner: string) {
    return this.rows<Battle>("SELECT * FROM battle WHERE owner=?", owner);
  }
  /** Armies at the gates of a town that did not begin to fight. */
  battlesAt(town: number) {
    return this.rows<Battle>(
      "SELECT * FROM battle WHERE town=? AND since=0",
      town
    );
  }

  private get tempo(): Pace {
    return { haste: this.haste, rush: this.rush };
  }

  /** What moves the loyalty of a town and does not change by itself. */
  private causes(town: Town, { home, id }: Player, draw: Draw, at: number) {
    return lasting({
      chapel: draw[1] > 0,
      church: churchOf(town, draw[1] > 0),
      drought: this.droughts.parches(town),
      friends: sum(this.lent.in(town.id).map((g) => count(g.troops))),
      leader: home === town.id ? this.renown.value(id, at) : undefined,
      nth: this.place(town),
    });
  }

  /** Until when a town goes on with the same causes, no later than a moment. A
   * chapel is finished and the respect of its caudillo fades with nobody there
   * to see it, and neither counts for the hours before. */
  private unchanged(town: Town, { home, id }: Player, at: number) {
    const isHome = home === town.id;
    if (!(isHome || this.church.chapel(town.id))) {
      return at;
    }
    return steady(Math.min(town.at + 1, at), at, (when) => {
      const chapel = this.church.helps(town.id, when);
      const esteem = isHome
        ? rule(500, CAUSE.leader, this.renown.value(id, when))
        : 0;
      return `${Number(chapel)} ${churchOf(town, chapel)} ${esteem}`;
    });
  }

  /** Which one a town is among those of its caudillo, from 1. The old cities are
   * not counted. */
  private place({ id, owner }: Town) {
    const rank = (town: number) => this.roots.of(town)?.rank ?? 0;
    let mine = this.holdings.get(String(owner));
    if (!mine?.includes(id)) {
      mine = this.rows<{ id: number }>(
        "SELECT id FROM town WHERE owner=? AND city=0",
        owner
      ).map((t) => t.id);
      this.holdings.set(String(owner), mine);
    }
    return 1 + [...mine].sort((a, b) => rank(a) - rank(b) || a - b).indexOf(id);
  }
  /** The towns of each caudillo, so as not to ask every time one is looked at.
   * Empty it when one of them is lost. */
  private readonly holdings = new Map<string, number[]>();

  /** Since when the loyalty of a town counts, or nothing until then: from the
   * day of the revision, in the old cities only once they can be besieged, and
   * never in the capitals of the regions. */
  private loyalSince({ city }: Town, now: number) {
    if (!city) {
      return this.reformed(now);
    }
    return this.isOpen(now) && !isMetropolis(rule, city)
      ? opensAt(this.env, now)
      : undefined;
  }

  /** What the rules need to know about the loyalty of a town, if it counts. */
  private heart(town: Town, causes: Cause[], at: number) {
    return slotsOf(town.mood, causes, at, this.tempo, seatOf(town.city));
  }

  /** Somebody gave an order, maybe in a town of theirs, and looked after it if
   * that counts. */
  private lookAfter(id: number, counts: boolean, now: number) {
    const town = id && counts ? this.town(id) : undefined;
    if (town && this.loyalSince(town, now) !== undefined) {
      // Until now it was forgotten for as long as it was.
      this.settle(town, now);
      town.mood = { ...town.mood, tended: now };
      this.store(town);
    }
  }

  /** Brings a settlement up to a moment: its stores, its people and whoever left
   * because there was nothing to pay them with. */
  private grow(town: Town, at: number): Growth {
    const player = this.player(town.owner);
    // Loyalty does not count for the hours before it begins.
    const began = this.loyalSince(town, at);
    const isLoyal = began !== undefined && town.at >= began;
    // Split where the slope changes, even when nobody visited.
    const end = player
      ? Math.min(
          nextFloor(town, this.haste, this.legacyMines),
          isLoyal ? this.unchanged(town, player, at) : (began ?? at)
        )
      : at;
    if (end < at) {
      const before = this.grow(town, end);
      const after = this.grow(town, at);
      return {
        ...after,
        gone: after.gone.map((n, i) => n + before.gone[i]),
        lost: after.lost.map((n, i) => n + before.lost[i]),
      };
    }
    const dependents = this.dependents(town);
    const land = this.tilled(town, player);
    const barred = Math.max(
      town.barred,
      this.fortunes.barred(town.city),
      // Nobody gets to a closed town to live there.
      this.sieges.isShut(town.id) ? at + HOUR : 0
    );
    const calm = Math.max(town.calm, this.fortunes.calm(town.city));
    const draw = this.draw(town, at);
    const life = {
      ...land,
      ...dependents,
      barred,
      calm,
      draw,
      fire: this.fire(town, at),
      gone: [0, 0, 0, 0],
      lost: [0, 0, 0],
    };
    if (!player) {
      town.at = Math.max(town.at, at);
      return { ...life, rates: nothing() };
    }
    const beat = HOUR / this.haste;
    const causes = isLoyal ? this.causes(town, player, draw, at) : undefined;
    if (causes) {
      town.mood = { ...town.mood, tended: town.mood.tended ?? town.at };
    } else {
      // Nothing from before is remembered.
      town.mood = {};
    }
    const { loyal, mouths, ...now } = dwell({
      ...land,
      ...dependents,
      barred: (barred - town.at) / beat,
      beyond: beyond(manned(town, this.legacyMines)),
      bred: bredAt(town.x, town.y),
      clock: 1 - (town.at % beat) / beat,
      fire: this.fire(town, town.at),
      folk: town.folk,
      freely: forNothing(town.troops),
      grand: town.grand,
      guard: town.troops.slice(0, 3) as Troops,
      hands: town.hands,
      herd: town.herd,
      hours: Math.max(0, at - town.at) / beat,
      land: town.land,
      levels: crops({
        land: town.land,
        levels: manned(town, this.legacyMines),
      }),
      limit: rule(4, town.levels[STORE]),
      mood: causes && this.heart(town, causes, town.at),
      name: sum(draw),
      patience: (Math.max(calm, player.shield) - town.at) / beat,
      owned: owned(town.troops),
      people: town.people,
      room: roomOf(town),
      rough: rough(town.troops),
      seasoned: player.leader.faction === VETERANS && this.musters(town.at),
      stock: town.res,
      street: street(town, this.bustle(town), finery(rule, town), {
        level: saltingAt(rule, {
          land: province(town.x, town.y),
          level: town.levels[CRAFT_PLACE],
          wares: town.wares,
        }),
        more: giftAt(rule, town, CRAFT_PLACE),
      }),
      wares: this.craftOf(town, dependents.clad, at),
      works: town.levels,
    });
    town.res = now.stock;
    town.wares = { ...town.wares, stock: now.wares.stock };
    town.people = now.people;
    town.folk = now.folk;
    town.herd = now.herd;
    town.troops = regroup<Army>(
      [...now.guard, town.troops[3], town.troops[GUNS]],
      town.troops
    );
    town.dug = dig(town, at, this.haste, this.legacyMines);
    town.at = Math.max(town.at, at);
    if (causes) {
      town.mood = { ...town.mood, value: loyal.value };
    }
    return {
      ...life,
      craft: now.wares,
      gives: now.gives,
      gone: now.gone,
      lost: now.lost,
      loyalty: causes && {
        aim: loyal.aim,
        causes: reasons(loyal.reasons, causes),
        slots: this.heart(town, causes, town.at),
        value: loyal.value,
      },
      mouths,
      rates: now.rates,
    };
  }

  /** Since when the wares of the regions, the great cities and their times count,
   * or nothing until then. */
  private reformed(now: number) {
    return begunAt(this.env, now);
  }

  /** Whether the units, the doctrines and the lancers on horseback are here. */
  private musters(now = Date.now()) {
    return this.reformed(now) !== undefined;
  }

  /** What a battle that begins now keeps, to end by the same rules. */
  private rulesOf(now: number) {
    return this.musters(now) ? 1 : undefined;
  }

  /** What the way from a town to a port costs, in cells of open ground, by the
   * roads that there are. This is the only place that measures it. */
  private haulage(from: [number, number], to: [number, number]) {
    return travel(from, to, { who: WHEELS }).cost;
  }

  /** What `live` wants to know of the wares of a town. */
  private craftOf(town: Town, soldiers: number, at: number) {
    const beat = HOUR / this.haste;
    const free = this.regions.freeUntil(town.owner, at);
    const slots = waresSlots({
      clad: soldiers,
      land: province(town.x, town.y),
      level: town.levels[CRAFT_PLACE],
      spare: Math.min(1e9, Math.max(0, (free - town.at) / beat)),
      wares: town.wares,
    });
    // What its people make in an hour, with the great works of their craft.
    // It comes from the fields, so nobody makes anything in a closed town.
    slots[MADE] *=
      (1 + giftAt(rule, town, CRAFT_PLACE)) * this.sieges.share(town.id);
    return slots;
  }

  /** Takes wares out of a town. The caller stores it. */
  private spend(town: Town, wares: Wares) {
    const missing = chargeWares(town, wares);
    if (missing) {
      refuse(missing);
    }
  }

  /** The same, and keeps it. Call before changing anything it depends on. */
  private settle(town: Town, at: number) {
    const before = town.res;
    this.keep(town, before, this.grow(town, at), at);
    return town;
  }

  private keep(
    town: Town,
    before: Goods,
    { gone, lost }: { gone: number[]; lost: number[] },
    at: number
  ) {
    if (town.owner) {
      const grown = town.res.map((v, r) => v - before[r]);
      weigh(this.sql, dayOf(at), "entra", grown);
    }
    this.foresee(town, at);
    this.store(town);
    if (town.owner && sum(gone) + sum(lost)) {
      if (sum(gone) && !this.fighting(town.id)) {
        // Those who follow a caudillo are the last to go.
        this.renown.cut(town.owner, [0, 0, 0], town.troops);
      }
      const home = gone[3] ? this.returning(town, gone[3], at) : undefined;
      this.mourn(town.owner, town, gone, lost, at, home);
    }
  }

  /** Reports every downward crossing, even across a long absence. */
  private foresee(town: Town, at: number) {
    if (this.legacyMines) {
      return;
    }
    for (const { stage, ...news } of town.owner ? omens(town) : []) {
      for (const n of news.places) {
        town.dug[n][1] = stage;
      }
      this.report(town.owner as string, at, {
        ...news,
        kind: "mina",
        place: town.name,
        stage,
        town: town.id,
      });
    }
  }

  /** Whoever has nothing to eat in a place without roots goes back to where they
   * came from, instead of dying there. */
  private returning(town: Town, count: number, at: number) {
    const root = this.roots.young(town.id);
    const origin = root && this.town(root.origin);
    if (!origin || origin.owner !== town.owner || origin.id === town.id) {
      return;
    }
    this.settle(origin, at);
    this.gather(origin, usual(count, 0));
    this.store(origin);
    return origin.name;
  }

  /** Half a day of a place that is taking root. */
  private season(id: number, at: number) {
    const town = this.town(id);
    const root = this.roots.young(id);
    if (!(root && town?.owner)) {
      this.roots.clear();
      return;
    }
    this.settle(town, at);
    const { hungry, step, ...now } = this.roots.advance(root, town.res[0] > 0);
    const about = { place: town.name, town: id };
    if (!now.at) {
      this.note("expedicion:arraigo", at);
      this.report(town.owner, at, { ...about, kind: "arraigo" });
    } else if (hungry === 1) {
      this.note("expedicion:hambre", at);
      const home = this.town(root.origin)?.name ?? "";
      this.report(town.owner, at, { ...about, home, kind: "sinpan" });
    }
  }

  /** Tells who left, and who died of hunger. Whoever keeps losing people reads it
   * in a single report, which goes on counting for a day. */
  private mourn(
    owner: string,
    town: Town,
    left: number[],
    animals: number[],
    at: number,
    home?: string
  ) {
    const gone = [...left.slice(0, 3), 0];
    const [dead, back] = home === undefined ? [left[3], 0] : [0, left[3]];
    const [last] = this.told(owner).filter(
      (r) => r.kind === "partida" && r.town === town.id
    ) as (Told & {
      animals?: number[];
      back?: number;
      dead?: number;
      gone: number[];
    })[];
    if (!last || at - last.at > (24 * HOUR) / this.haste) {
      this.report(owner, at, {
        animals,
        back,
        dead,
        gone,
        home,
        kind: "partida",
        place: town.name,
        town: town.id,
      });
      this.note("partida", at);
      return;
    }
    this.news.delete(owner);
    this.sql.exec(
      "UPDATE report SET data=json_set(data,'$.gone',json(?),'$.animals',json(?),'$.dead',?,'$.back',?,'$.home',?), seen=0 WHERE id=?",
      JSON.stringify(add(last.gone, gone)),
      JSON.stringify(add(last.animals ?? [0, 0, 0], animals)),
      (last.dead ?? 0) + dead,
      (last.back ?? 0) + back,
      home ?? (last as { home?: string }).home ?? null,
      last.id
    );
  }

  /** The people of a town change because of something that happens elsewhere. */
  private tend(id: number, at: number) {
    const town = this.town(id);
    if (town) {
      this.settle(town, at);
    }
  }

  /** Before something changes that moves the loyalty of a town. */
  private catchUp(id: number, now: number) {
    const isOn = id && this.reformed(now) !== undefined;
    const town = isOn ? this.town(id) : undefined;
    if (town && town.at < now) {
      this.settle(town, now);
    }
  }

  /** What the log says of a work. The name of a place is kept with it: it may be
   * another one, or somebody else's, by the time it is read. */
  private taskOf(town: Town, { id, kind, qty, start, what }: Job) {
    const isGreat = kind === "mayor";
    const isBuilding = kind === "obra" || isGreat;
    const level = () =>
      isGreat ? this.masters.next(town, what) : this.nextLevel(town, { what });
    return {
      id,
      level: isBuilding ? level() : undefined,
      name: isBuilding ? nameOf(town, { what }) : undefined,
      place: town.name,
      // Of many, only the last one is left by the time they end.
      qty: qty > 1 ? qty : undefined,
      start: isBuilding || kind === "mejora" ? start : undefined,
      town: town.id,
      type: kind,
      what,
    };
  }

  /** Whoever loses a town loses what was going on in it. */
  private leaveUndone(owner: string | null, town: Town, at: number) {
    if (owner && this.player(owner)) {
      for (const job of this.rows<Job>(
        "SELECT * FROM job WHERE town=?",
        town.id
      )) {
        this.log.finish(owner, "work", this.taskOf(town, job), {
          at,
          cut: true,
        });
      }
    }
  }

  private finishJob(id: number) {
    const [job] = this.rows<Job>("SELECT * FROM job WHERE id=?", id);
    const town = this.town(job.town);
    if (town && this.masters.isStuck(job)) {
      this.sql.exec("UPDATE job SET start=done, done=done+each WHERE id=?", id);
      return;
    }
    if (!town || job.qty <= 1) {
      this.sql.exec("DELETE FROM job WHERE id=?", id);
    } else {
      this.sql.exec(
        "UPDATE job SET qty=qty-1, start=done, done=done+each WHERE id=?",
        id
      );
    }
    if (!town) {
      return;
    }
    this.settle(town, job.done);
    if (job.qty <= 1) {
      this.logEnd(town, job);
    }
    if (job.kind === "obra") {
      town.levels[job.what] = Math.min(TOP, town.levels[job.what] + 1);
      if (job.what === SHOP) {
        this.stalls = undefined;
      }
      if (job.what === STABLE && town.levels[STABLE] === 1) {
        openStable(town);
      }
    } else if (MASTERLY.has(job.kind)) {
      this.finishGreat(town, job);
    } else if (job.kind === "chasqui") {
      town.riders += 1;
    } else if (job.kind === "lanza") {
      this.smithy.forged(town.id);
    } else if (job.kind === "pieza") {
      town.troops[GUNS] += 1;
    } else if (job.kind === "mejora") {
      this.crafts.raise(town.id, job.what);
      this.boast(town, job);
    } else {
      town.troops = add(town.troops, joining(job.what));
    }
    this.store(town);
    if (job.kind === "obra") {
      this.boast(town, job, this.beginHeld(town, job.done));
    }
  }

  private logEnd(town: Town, job: Job) {
    if (town.owner) {
      this.log.finish(town.owner, "work", this.taskOf(town, job), {
        at: job.done,
        cut: !this.masters.holds(job) || undefined,
      });
    }
  }

  private finishGreat(town: Town, job: Job) {
    if (job.kind === "brecha") {
      patched(town);
    } else if (this.masters.holds(job)) {
      raise(town, job.what);
      this.boast(town, job, "Ya podés empezar otra obra mayor.");
      this.stalls = undefined;
      this.picture = undefined;
    }
  }

  // The work that waits ---------------------------------------------------------

  /** The level that a work that waits would bring. */
  private nextLevel(town: Town, { what }: Pick<Held, "what">) {
    const before = this.jobs(town.id, "obra").filter((j) => j.what === what);
    return town.levels[what] + before.length + 1;
  }

  /** Begins the work that waits, if there is a crew and enough to pay for it.
   * Says what came of it, in words. The town has to be up to date. */
  private beginHeld(town: Town, at: number): string | undefined {
    const held = this.waiting.live(town.id);
    if (!held) {
      return;
    }
    const jobs = this.jobs(town.id, "obra");
    if (jobs.length >= crews() || jobs.some((j) => j.what === held.what)) {
      this.waiting.keep({ ...held, at: 0 });
      return;
    }
    const name = nameOf(town, held);
    let plan: Plan;
    try {
      plan = this.plan(town, held, jobs, at);
    } catch (cause) {
      if (!(cause instanceof Refusal)) {
        throw cause;
      }
      this.waiting.keep({ ...held, at: 0, why: cause.message });
      return `No pudo empezar lo que esperaba: ${name}. ${cause.message}`;
    }
    const { level, price } = plan;
    if (covers(town.res, price)) {
      this.waiting.forget(town.id);
      this.erect(town, plan, at, 1);
      this.note("obra:sola", at);
      return `Empezó y se pagó lo que esperaba: ${name}, nivel ${level}.`;
    }
    const { rates } = this.grow({ ...town }, at);
    const hours = Math.max(
      ...price.map((v, r) => rule(471, v - town.res[r], rates[r]))
    );
    const next = at + Math.max(1000, Math.ceil((hours * HOUR) / this.haste));
    this.waiting.keep({ ...held, at: next, told: 1 });
    if (!held.told) {
      const lack = price.flatMap((v, r) =>
        town.res[r] < v ? [GOOD_NAMES[r]] : []
      );
      return `En espera: ${name}. Falta ${listed(lack)}. Empieza sola cuando se junte.`;
    }
  }

  /** Counts again whether there is enough for the work that waits. */
  private recountWork(id: number, at: number) {
    const town = this.town(id);
    if (!town?.owner) {
      this.waiting.forget(id);
      return;
    }
    this.settle(town, at);
    const news = this.beginHeld(town, at);
    if (news) {
      this.tell(town.owner, at, {
        body: news,
        tag: `obra-${town.id}`,
        title: `Obras de ${town.name}`,
      });
    }
  }

  // What reaches a phone -------------------------------------------------------

  /** Whoever has the game open sees it there. */
  private isHere(id: string, now: number) {
    return now - (this.seen.get(id)?.at ?? 0) < GLANCE;
  }

  /** Somebody set out against a town or a post, or turned towards it. */
  private alert(id: number) {
    const march = this.marches().get(id);
    if (!(march && (strikes(march) || march.kind === "guardia"))) {
      return;
    }
    const { arrive, owner, x, y } = march;
    const place =
      march.kind === "guardia"
        ? this.holder(x, y)
        : (this.townAt(x, y) ?? this.postAt(x, y));
    const isHeld = place && ("rules" in place ? place.rules : true);
    if (!place?.owner || place.owner === owner || !isHeld) {
      return;
    }
    // Sending an army and calling it back must not keep a phone ringing.
    const key = `${owner} ${place.owner} ${cellOf(x, y)}`;
    const now = Date.now();
    if (now - (this.alerts.get(key) ?? 0) < BUNCH) {
      return;
    }
    if (this.alerts.size > GUESTS) {
      this.alerts.clear();
    }
    this.alerts.set(key, now);
    this.outbox.push({
      at: arrive,
      body: `${this.player(owner)?.user ?? alias(owner)}. Llegada: {hora}.`,
      kind: "ataque",
      owner: place.owner,
      tag: `ataque-${id}`,
      title: `Viene un ataque a ${place.name}`,
    });
    this.warnFriends(place.owner, {
      at: arrive,
      body: `Ataca ${this.player(owner)?.user ?? alias(owner)}. Llegada: {hora}.`,
      tag: `ataque-${id}`,
      title: `Atacan a ${this.player(place.owner)?.user} en ${place.name}`,
    });
  }

  /** Those who have a pact with somebody hear of what is coming at them. */
  private warnFriends(
    id: string,
    news: Pick<Notice, "at" | "body" | "tag" | "title">
  ) {
    for (const { who } of this.embassy.pacts.of(id)) {
      this.outbox.push({ ...news, kind: "ataque", owner: who });
    }
  }

  private boast(town: Town, job: Job, next = "Ya podés empezar otra obra.") {
    if (!town.owner) {
      return;
    }
    const craft = job.kind === "mejora";
    const level =
      job.kind === "mayor" ? TOP + town.grand[job.what] : town.levels[job.what];
    this.tell(town.owner, job.done, {
      body: craft
        ? `Mejoraste ${CRAFTS[job.what]}. El herrero ya puede empezar otra cosa.`
        : `Nivel ${level}. ${next}`,
      tag: `${job.kind}-${town.id}`,
      title: craft
        ? `Herrería de ${town.name}: mejora terminada`
        : `${nameOf(town, job)} de ${town.name}: obra terminada`,
    });
  }

  /** Something about the works of a town, for whoever is not looking. */
  private tell(
    owner: string,
    at: number,
    news: Pick<Notice, "body" | "tag" | "title">
  ) {
    const now = Date.now();
    // After a while without the world, what ended long ago is not news.
    if (!this.isHere(owner, now) && now - at < HOUR) {
      this.outbox.push({ ...news, kind: "obra", owner });
    }
  }

  /** Looks at the stores of those who asked, and tells what filled up since the
   * last time. */
  private storesOf(ids: string[], now: number) {
    for (const id of ids) {
      const news = this.townsOf(id).flatMap((town) => {
        const full = this.filled(town, this.isHere(id, now), now);
        return full.length
          ? `${town.name}: ${full.map((r) => GOOD_NAMES[r]).join(", ")}.`
          : [];
      });
      if (news.length) {
        this.outbox.push({
          body: news.join(" "),
          kind: "galpon",
          owner: id,
          tag: "galpon",
          title:
            news.length > 1 ? "Se llenaron galpones" : "Se llenó el galpón",
        });
      }
    }
  }

  /** The goods that do not fit any more in a store, if there is one its owner
   * was not told about. What they saw with their own eyes is not told. */
  private filled(town: Town, isSeen: boolean, now: number): number[] {
    this.grow(town, now);
    const cap = rule(4, town.levels[STORE]);
    const full = town.res.flatMap((v, r) => (v >= cap ? [r] : []));
    const [row] = this.rows<{ at: number; goods: string }>(
      "SELECT goods, at FROM lleno WHERE town=?",
      town.id
    );
    const { at, goods: before } = row ?? { at: 0, goods: "[]" };
    const known: number[] = JSON.parse(before);
    const isNews = !isSeen && full.some((r) => !known.includes(r));
    // Several goods fill up one after the other: they are told together. Nor
    // does it ring each time that a little is spent.
    if (isNews && now - at < SPARE) {
      return [];
    }
    if (JSON.stringify(full) !== before) {
      this.sql.exec(
        "INSERT INTO lleno (town,goods,at) VALUES (?1,?2,?3) ON CONFLICT(town) DO UPDATE SET goods=?2, at=?3",
        town.id,
        JSON.stringify(full),
        isNews ? now : at
      );
    }
    return isNews ? full : [];
  }

  // Orders --------------------------------------------------------------------

  /** Where the faction is chosen when arriving, each caudillo keeps that one and
   * not the one of the account. */
  private asHere(seat: Seat): Seat {
    const known = this.elective && this.player(seat.id);
    return known
      ? {
          ...seat,
          caudillo: { ...seat.caudillo, faction: known.leader.faction },
        }
      : seat;
  }
  private get elective() {
    return this.realm !== undefined && elective(this.realm);
  }

  /** Changes sides in this world, before having anything in it. */
  private side(seat: Seat, faction: unknown) {
    if (!(this.elective && natural(faction, 4))) {
      refuse("Esa facción no se puede elegir acá.");
    }
    if (this.townsOf(seat.id).length) {
      refuse("Ya gobernás un asentamiento y no podés cambiar de facción.");
    }
    seat.caudillo = { ...seat.caudillo, faction: faction as number };
    this.distrust(seat.id);
    this.greet(seat);
  }

  /** What the door of this world tells, to choose between it and others. */
  private sign(now: number) {
    if (!this.board || now - this.board.at > 60_000) {
      const [{ people }] = this.rows<{ people: number }>(
        "SELECT COUNT(DISTINCT owner) AS people FROM town WHERE owner IS NOT NULL"
      );
      // Of each faction, only those who did not leave.
      const sizes = [0, 0, 0, 0, 0];
      for (const { faction, n } of this.rows<{ faction: number; n: number }>(
        `SELECT json_extract(p.leader,'$.faction') AS faction, COUNT(*) AS n
         FROM player p LEFT JOIN fate f ON f.owner=p.id
         WHERE p.id IN (SELECT owner FROM town) AND COALESCE(f.seen,?1)>?1-?2 GROUP BY 1`,
        now,
        ASLEEP / this.rush
      )) {
        sizes[faction] = n;
      }
      this.board = { at: now, people, sizes };
    }
    const online = [...this.seen.values()].filter((s) => now - s.at < HERE);
    return {
      day: this.dayAt(now),
      online: online.length,
      people: this.board.people,
      next: this.next,
      sizes: this.board.sizes,
    };
  }

  private greet({ caudillo, id, user }: Seat) {
    const known = this.player(id);
    if (!known) {
      this.sql.exec(
        "INSERT INTO player (id,user,leader,shield,home,healed) VALUES (?,?,?,0,0,0)",
        id,
        user,
        JSON.stringify(caudillo)
      );
    } else if (
      known.user !== user ||
      JSON.stringify(known.leader) !== JSON.stringify(caudillo)
    ) {
      for (const town of this.townsOf(id)) {
        this.settle(town, Date.now());
      }
      this.score.settle(Date.now());
      this.stalls = undefined;
      // Traitors are remembered by name.
      this.embassy.drop();
      this.sql.exec(
        "UPDATE player SET leader=?, user=? WHERE id=?",
        JSON.stringify(caudillo),
        user,
        id
      );
      if (known.leader.faction !== caudillo.faction) {
        this.reconsiderFavour(id, Date.now());
      }
    }
  }

  /** The great cities that know somebody add up again what they think of each
   * faction: they changed sides, or count again, or no longer. */
  private reconsiderFavour(owner: string, now: number) {
    if (this.released) {
      for (const city of this.favour.where(owner)) {
        this.favour.weigh(city, now);
      }
    }
  }

  /** Everybody who is suspended. Only the accounts know it. */
  private setAside(all: { id: string; until: number }[], now: number) {
    // Nobody keeps their passes meanwhile.
    this.gates = undefined;
    for (const id of this.favour.setAside(all)) {
      this.reconsiderFavour(id, now);
      this.sieges.lookAgain(id, now);
    }
    return {};
  }

  private trust(seat: Seat, pass: Pass | undefined, now: number) {
    if (!pass) {
      return;
    }
    // The oldest goes to the end of the line, and leaves if it is too long.
    this.guests.delete(pass.key);
    this.guests.set(pass.key, {
      seat,
      until: Math.min(pass.until, now + TRUST),
    });
    for (const key of this.guests.keys()) {
      if (this.guests.size <= GUESTS) {
        break;
      }
      this.guests.delete(key);
    }
  }

  /** Whoever leaves, or changes, has to be checked again. */
  private distrust(id: string) {
    for (const [key, { seat }] of this.guests) {
      if (seat.id === id) {
        this.guests.delete(key);
      }
    }
  }

  /** Fate looks for those who play, and forgets those who left. */
  private notice(id: string, now: number) {
    const [fate] = this.rows<{ seen: number }>(
      "SELECT seen FROM fate WHERE owner=?",
      id
    );
    if (fate && now - fate.seen > HOUR / this.haste) {
      this.sql.exec("UPDATE fate SET seen=? WHERE owner=?", now, id);
    } else if (!(fate || this.calm) && this.townsOf(id).length) {
      this.sql.exec(
        "INSERT INTO fate (owner,at,seen) VALUES (?,?,?)",
        id,
        now + this.spell(FIRST, now),
        now
      );
    }
  }

  /** It tells whether anything changed, as the other orders that may not. */
  private pauseMine(town: Town, order: Record<string, unknown>) {
    const { what, paused } = order;
    if (
      !(natural(what, town.levels.length - 1) && pits(town).includes(what)) ||
      typeof paused !== "boolean"
    ) {
      return refuse("Elegí una mina o cantera construida.");
    }
    const [wear, told, was = false] = town.dug[what] ?? [0, 0];
    town.dug[what] = [wear, told, paused];
    this.store(town);
    return was !== paused;
  }

  /** What the orders of each one counted lately: see SEARCHES. */
  private readonly searches = new Map<string, { since: number; n: number }>();
  /** Finding a way is the most expensive thing that one may ask for, so it has
   * a limit of its own, which nobody gets to by playing. An order counts at least
   * what it is known to, also if it is refused in the end, and only the rest of
   * what it really looked for is added to that. */
  private explore<R>(id: string, op: unknown, now: number, order: () => R): R {
    const isLate = this.isReformed && LATE_SEARCHES.has(op);
    const each = SEARCHES.get(op) ?? Number(isLate);
    if (!each) {
      return order();
    }
    const last = this.searches.get(id);
    const one = last && now - last.since < 60_000 ? last : { n: 0, since: now };
    one.n += each;
    if (this.searches.size > GUESTS) {
      this.searches.clear();
    }
    this.searches.set(id, one);
    if (one.n > MOST_SEARCHES) {
      refuse("Mandaste muchas órdenes seguidas. Esperá un minuto.");
    }
    const before = searched();
    try {
      return order();
    } finally {
      if (each === 1 && this.isReformed) {
        one.n += Math.max(0, (searched() - before) * EACH_WAY - each);
      }
    }
  }

  /** An order without the way that it asks for, until the revision. */
  private pathless(order: Record<string, unknown>) {
    return this.isReformed ? order : { ...order, ruta: undefined };
  }

  /** Everything that somebody asks for comes through here. */
  private heed(
    seat: Seat,
    asked: Record<string, unknown>,
    now: number,
    host?: string
  ) {
    return this.explore(seat.id, asked.op, now, () =>
      this.obey(seat, asked, now, host)
    );
  }

  private obey(
    seat: Seat,
    asked: Record<string, unknown>,
    now: number,
    host?: string
  ) {
    const { id } = seat;
    const player = this.player(id) ?? refuse("No encontramos a tu caudillo.");
    const order = this.pathless(asked);
    // The town where something is done. What the page says in an order that is
    // not about any of them does not count.
    let where = 0;
    // An order can be fine and leave everything as it was.
    let isDone = true;
    const mine = () => {
      const town = natural(order.town, 1e9) ? this.town(order.town) : undefined;
      if (town?.owner !== id) {
        return refuse("Ese asentamiento no es tuyo.");
      }
      this.sieges.allow(town, order.op);
      where = town.id;
      return this.settle(town, now);
    };
    switch (order.op) {
      case "estado":
        break;
      case "bando":
        this.side(seat, order.faction);
        break;
      case "fundacion":
        this.firstTown(player, order, now, host);
        break;
      case "pausarmina":
        isDone = this.pauseMine(mine(), order);
        break;
      case "construir":
        this.build(mine(), order, now);
        break;
      case "quitarobra":
        this.unqueue(mine(), order.what);
        break;
      case "cancelarobra":
        this.stopWork(mine(), order.obra, now);
        break;
      case "mayor":
        this.master(mine(), order, now);
        break;
      case "negocio":
        isDone = this.keepShop(mine(), order);
        break;
      case "oficio":
        isDone = this.keepCraft(mine(), order, now);
        break;
      case "entrenar":
        this.train(player, mine(), order, now);
        break;
      case "especializar":
        this.specialise(player, mine(), order, now);
        break;
      case "licenciar":
        this.discharge(mine(), order);
        break;
      case "criar":
      case "faenar":
        isDone = this.breed(mine(), order);
        break;
      case "conchabar":
        isDone = this.employ(mine(), order);
        break;
      case "marchar":
        this.sendOff(player, mine(), order, now);
        break;
      case "enviar":
        this.trade(player, mine(), order, now);
        break;
      case "programar":
        this.schedule(player, mine(), order, now);
        break;
      case "suspender":
        this.suspend(id, order);
        break;
      case "cambiar":
        this.exchange(player, mine(), order, now);
        break;
      case "socorrer":
        this.succour(player, mine(), order, now);
        break;
      case "feriar":
        this.toFair(player, mine(), order, now);
        break;
      case "comerciar":
        if (order.ware === undefined) {
          this.commerce.trade(
            id,
            mine(),
            order,
            this.crossing.choice(order),
            now
          );
        } else if (this.regions.chapter(now) === undefined) {
          outdated();
        } else {
          this.lonja.trade(id, mine(), order, this.crossing.choice(order), now);
        }
        break;
      case "abrircasa":
        this.commerce.open(id, mine(), order, now);
        break;
      case "acopiar":
        isDone = this.commerce.fetch(
          id,
          mine(),
          order,
          this.crossing.choice(order),
          now
        );
        break;
      case "cerrarcasa":
        this.commerce.leave(id, order, now);
        break;
      case "gobernar":
        this.commerce.govern(id, order, now);
        break;
      case "ofrecer":
        this.propose(player, mine(), order, now);
        break;
      case "aceptar":
        this.accept(player, mine(), order, now);
        break;
      case "retirar":
        this.retract(id, order, now);
        break;
      case "pedir":
        this.support.ask(player, mine(), order, now);
        this.note("pedido", now);
        break;
      case "apoyar":
        this.support.give(player, mine(), order, now);
        this.note("apoyo", now);
        break;
      case "desistir":
        this.support.close(id, order, now);
        break;
      case "devolver":
        this.giveBackGuests(player, order, now);
        break;
      case "defender":
        this.volunteer(player, mine(), order, now);
        break;
      case "tranquera":
        this.shutOut(id, order.abierta !== false, now);
        break;
      case "nombrar": {
        const town = mine();
        if (town.city) {
          refuse("Las ciudades conservan su nombre.");
        }
        this.store({ ...town, name: readName(order.name) });
        this.stalls = undefined;
        break;
      }
      case "leer":
        this.news.delete(id);
        this.sql.exec(
          `UPDATE report SET seen=1 WHERE owner=? AND seen=0${
            order.minas === true ? "" : " AND data->>'kind'<>'mina'"
          }`,
          id
        );
        break;
      case "postura":
        this.stance(id, order, now);
        break;
      case "volver":
        this.recall(player, order, now);
        break;
      case "tratar":
        this.barter(id, mine(), order);
        break;
      case "parlamentar":
        this.parley(id, mine(), order, now);
        break;
      case "pozos":
        this.dig(mine(), now);
        break;
      case "pueblo":
        if (order.que === "despedir") {
          this.farewell(player, now);
        } else {
          this.treat(player, mine(), order, now);
        }
        break;
      case "iglesia":
        this.worship(player, mine(), order, now);
        break;
      case "cabildo":
        // The neighbours only bring their affairs to the first one.
        where = this.resolve(player, order, now);
        break;
      case "partida":
        this.lead(player, order, now);
        break;
      case "cruce":
      case "vigilar":
      case "chasquidetenido":
      case "alcruzarse":
        isDone = this.crossing.order(player, order, mine, now);
        break;
      case "perseguir":
        this.pursue(player, mine(), order, now);
        break;
      case "chasquis":
        this.hire(mine(), order, now);
        break;
      case "lanzas":
        this.forge(mine(), order, now);
        break;
      case "piezas":
        this.cast(player, mine(), order, now);
        break;
      case "mejorar":
        this.improve(mine(), order, now);
        break;
      case "milicia":
        this.smithy.tell(mine().id, order.sale === true);
        break;
      case "desviar":
        this.divert(player, order, now);
        break;
      case "chasqui":
        this.ride(player, mine(), order, now);
        break;
      case "pactar":
        if (!begunAt(this.env, now)) {
          outdated();
        }
        this.embassy.order(player, order, mine, now);
        this.note(`pacto:${order.que}`, now);
        break;
      case "cerco":
        where = this.sieges.parley.order(player, order, now);
        break;
      case "capital":
        this.sieges.conquest.moveCapital(player, mine(), now);
        break;
      case "visitas":
        this.welcome(id, order);
        break;
      case "levantar":
        this.plant(player, mine(), order, now);
        break;
      case "faena":
        this.dispatchCrew(player, mine(), order, now);
        break;
      case "viveres":
        this.crossing.sendFood(player, mine(), order, now, this.reformed(now));
        break;
      case "abastecer":
        isDone = this.provision(player, mine(), order, now);
        break;
      case "reglas":
        this.decree(player, order, now);
        break;
      case "recaudar":
        this.collect(player, mine(), order, now);
        break;
      case "coalicion":
        this.swear(player, now);
        break;
      case "desarmar":
        this.dismantle(id, order, now);
        break;
      case "elegir":
        this.pick(id, order, now);
        break;
      default:
        outdated();
    }
    if (order.op !== "estado" && order.op !== "leer") {
      const { kind, op } = order;
      deed(this.sql, id, String(op === "marchar" ? kind : op), now);
      this.lookAfter(where, cares(op, isDone), now);
    }
    this.see(seat, now, order.en);
    this.notice(id, now);
    const state = {
      ...this.view(id, now, order.mapa === true, order.protectores === true),
      // Pages opened before the mines ended have no words for it. They are told
      // once they load again.
      ...(order.minas !== true && {
        reports: this.told(id).filter((r) => r.kind !== "mina"),
      }),
      // Only for whoever has a card in front.
      ...(Array.isArray(order.pedidos) && {
        tarjetas: this.support
          .cards(player, order.pedidos, now)
          // Pages opened before soldiers were lent cannot draw them.
          .filter((c) => c.what !== SOLDIERS || order.tropa === true),
      }),
    };
    // Only for whoever opens the table, or the list of what goes on.
    return {
      ...state,
      ...(order.marcador === true && { marcador: this.standings(now) }),
      ...(order.registro === true && { registro: this.logbook(id, now) }),
    };
  }

  /** What each one who governs something takes from the season, once it is over. */
  private keepsakes(now: number) {
    if (!this.reign.over(now)) {
      return [];
    }
    const { facciones } = this.score.view(now);
    const [{ faction: first, points: most }] = facciones;
    const heroes = most ? this.score.best(first, now).map((h) => h.user) : [];
    const given = this.score.given(now);
    return this.rows<{
      cities: number;
      faction: number;
      id: string;
      towns: number;
      user: string;
    }>(
      "SELECT player.id, user, json_extract(leader,'$.faction') AS faction, SUM(city=0) AS towns, SUM(city>0) AS cities FROM player JOIN town ON town.owner=player.id GROUP BY player.id"
    ).map(({ user, ...mine }) => {
      const own = facciones.find((f) => f.faction === mine.faction);
      const points = own?.points ?? 0;
      return {
        ...mine,
        hero: Number(heroes.includes(user)),
        // Nobody wins a season without a single point.
        place: most && 1 + facciones.filter((f) => f.points > points).length,
        points: given.get(mine.id) ?? 0,
      };
    });
  }

  /** Joins those who want the Restorer out. */
  private swear(player: Player, now: number) {
    const first = this.reign.faction(now);
    if (first === undefined) {
      return refuse(
        this.reign.over(now)
          ? "La temporada terminó."
          : "Todavía no hay contra quién unirse."
      );
    }
    if (first === player.leader.faction) {
      refuse("La Coalición es contra tu facción.");
    }
    if (!this.townsOf(player.id).length) {
      refuse("Primero fundá un pueblo.");
    }
    if (!this.reign.joined(player, now)) {
      this.reign.join(player, first, now);
      this.note("coalicion", now);
    }
  }

  /** The table of the season, and once it is over what there is to tell. */
  private standings(now: number) {
    const first = this.reign.faction(now);
    const table = this.score.view(now);
    if (first !== undefined) {
      return {
        ...table,
        restaurador: {
          coalicion: this.reign.members(now).length,
          faction: first,
        },
      };
    }
    if (!this.reign.over(now)) {
      return table;
    }
    const total = (what: string) =>
      this.rows<{ n: number | null }>(
        "SELECT SUM(n) AS n FROM annal WHERE what GLOB ?",
        what
      )[0].n ?? 0;
    const [{ pueblos }] = this.rows<{ pueblos: number }>(
      "SELECT COUNT(*) AS pueblos FROM town WHERE owner IS NOT NULL AND city=0"
    );
    return {
      ...table,
      final: {
        batallas: total("batalla:*"),
        conquistas: total("conquista"),
        ganadores: this.score.best(table.facciones[0].faction, now),
        pueblos,
      },
    };
  }

  private crowded(x: number, y: number) {
    return (
      this.postAt(x, y) !== undefined ||
      this.church.near(x, y) !== undefined ||
      this.outposts().some(
        (p) => p.kind === OUTPOST && within(x, y, p.x, p.y)
      ) ||
      this.rows(
        "SELECT 1 FROM town WHERE x BETWEEN ?1 AND ?2 AND y BETWEEN ?3 AND ?4",
        x - 1,
        x + 1,
        y - 1,
        y + 1
      ).length > 0
    );
  }

  /** Cells where nobody new fits: towns and outposts with their surroundings. */
  private settled() {
    const cols = rule(23, 0);
    const taken = new Set<number>();
    for (const t of this.rows<Town>("SELECT x, y FROM town")) {
      for (let n = 0; n < 9; n++) {
        taken.add((t.y + Math.floor(n / 3) - 1) * cols + t.x + (n % 3) - 1);
      }
    }
    for (const p of this.posts().values()) {
      const far = p.kind === OUTPOST ? rule(57) : 0;
      for (let y = p.y - far; y <= p.y + far; y++) {
        for (let x = p.x - far; x <= p.x + far; x++) {
          taken.add(y * cols + x);
        }
      }
    }
    for (const { x, y } of this.veins.live()) {
      taken.add(y * cols + x);
    }
    for (const { x, y } of this.church.missions) {
      for (let n = 0; n < 9; n++) {
        taken.add((y + Math.floor(n / 3) - 1) * cols + x + (n % 3) - 1);
      }
    }
    return taken;
  }

  /** Where whoever is beginning again may not do it. */
  banned?: (x: number, y: number) => boolean;
  /** The same, with the places that somebody is on the way to settle. */
  private occupied() {
    const cols = rule(23, 0);
    const taken = this.settled();
    const heading = this.rows<{ x: number; y: number }>(
      `SELECT x, y FROM march WHERE kind='fundar' OR kind IN (${POST_KINDS.map((k) => `'${k}'`).join()})`
    );
    const { banned } = this;
    return (x: number, y: number) =>
      banned?.(x, y) ||
      taken.has(y * cols + x) ||
      heading.some((m) => Math.abs(m.x - x) <= 1 && Math.abs(m.y - y) <= 1);
  }

  private firstTown(
    player: Player,
    order: Record<string, unknown>,
    now: number,
    host?: string
  ) {
    if (this.townsOf(player.id).length) {
      refuse("Ya tenés un asentamiento.");
    }
    const name = readName(order.name);
    const [x, y] = this.sieges.conquest.farOff(player.id, () =>
      this.firstPlace(player, order, now, host)
    );
    const { id } = this.found(player.id, name, x, y, { first: true, now });
    this.sieges.book.admit(player.id);
    this.report(player.id, now, { kind: "llegada", place: name, troops: BAND });
    this.storeHero(
      {
        ...player,
        healed: 0,
        home: id,
        shield: now + Math.round(SHIELD / this.haste),
      },
      now
    );
    this.regions.welcome(player.id, now);
  }

  /** Next to their friend, close to their faction or in the province that they
   * chose, as they asked. Always in the land of their faction, but for a friend
   * of it. */
  private firstPlace(
    { leader: { faction } }: Player,
    order: Record<string, unknown>,
    now: number,
    host?: string
  ): [number, number] {
    if (order.junto === true) {
      const friend = this.player(host ?? null)?.leader.faction;
      if (friend !== undefined && !joins(friend, faction)) {
        refuse(
          "Quien te invitó es de otra facción. Elegí la suya para fundar cerca, o una provincia de tu tierra."
        );
      }
      return (
        this.beside(host) ??
        refuse(
          "Ya no queda lugar cerca de quien te invitó. Elegí una provincia."
        )
      );
    }
    return order.cerca === true && this.realm && gathers(this.realm)
      ? this.amongKin(faction, now)
      : this.placeIn(order.province, faction);
  }

  /** Every place where somebody new fits, and the provinces where each faction
   * may begin. */
  private vacancies() {
    const taken = this.occupied();
    const free = meadows(this.isOld()).filter(({ x, y }) => !taken(x, y));
    const roomy = new Set(free.map(({ land }) => land));
    return {
      free,
      lands: HOMELANDS.map((_, faction) =>
        openTo(faction, roomy, (land) => borders().get(land) ?? [])
      ),
    };
  }

  /** Close to those of a faction who still play. */
  private amongKin(faction: number, now: number): [number, number] {
    const { free, lands } = this.vacancies();
    const open = lands[faction] ?? [];
    const towns = this.rows<{
      faction: number;
      home: number;
      x: number;
      y: number;
    }>(
      `SELECT t.x, t.y, json_extract(p.leader,'$.faction') AS faction,
         p.home=t.id AND (p.shield>?1 OR COALESCE(f.seen,0)>?2) AS home
       FROM town t JOIN player p ON p.id=t.owner LEFT JOIN fate f ON f.owner=t.owner ORDER BY t.id`,
      now,
      now - AWAY / this.rush
      // Those who live somewhere else would only pull towards the border.
    ).map((t) => ({
      ...t,
      home: t.home === 1 && open.includes(province(t.x, t.y)),
    }));
    const land = cradleOf(faction);
    const spot = amongKin(
      free.filter((place) => open.includes(place.land)),
      towns,
      faction,
      { x: rule(22, land, 0), y: rule(22, land, 1) }
    );
    return spot ? [spot.x, spot.y] : refuse(NO_ROOM);
  }

  /** Where the caudillo of whoever invited them lives. */
  private homeOf(id: string | undefined) {
    const host = this.player(id ?? null);
    const towns = host ? this.townsOf(host.id) : [];
    return towns.find((t) => t.id === host?.home) ?? towns[0];
  }

  /** The free place closest to the town of somebody, if there is one near. */
  private beside(host: string | undefined): [number, number] | undefined {
    const home = this.homeOf(host);
    if (!home) {
      return;
    }
    const [cols, rows] = [rule(23, 0), rule(23, 1)];
    const old = this.isOld();
    const taken = this.occupied();
    let spot: [number, number, number] | undefined;
    for (let y = home.y - NEARBY; y <= home.y + NEARBY; y++) {
      for (let x = home.x - NEARBY; x <= home.x + NEARBY; x++) {
        const far = Math.hypot(x - home.x, y - home.y);
        const inside = x >= 0 && y >= 0 && x < cols && y < rows;
        if (!inside || far > NEARBY || (spot && far >= spot[0])) {
          continue;
        }
        const land = province(x, y);
        if (land > 0 && land < EMPIRE && rule(24, x, y, old) && !taken(x, y)) {
          spot = [far, x, y];
        }
      }
    }
    return spot && [spot[1], spot[2]];
  }

  /** What a guest may know before founding: the faction of whoever invited them,
   * the province and whether there is room. Never the exact place. */
  private inviter(id: string) {
    const home = this.homeOf(id);
    return {
      faction: this.player(id)?.leader.faction ?? null,
      province: home ? province(home.x, home.y) : null,
      room: Boolean(this.beside(id)),
    };
  }

  /** Close to the city of a province where they may begin, with some room around
   * it. Out of their land they stay as close to it as they can. */
  private placeIn(land: unknown, faction: number): [number, number] {
    if (!(natural(land, EMPIRE - 1) && land > 0)) {
      return refuse("Elegí una provincia.");
    }
    const { free, lands } = this.vacancies();
    const own = HOMELANDS[faction]?.includes(land);
    const open = lands[faction] ?? [];
    if (!open.length) {
      return refuse(NO_ROOM);
    }
    if (!open.includes(land)) {
      return refuse(
        own
          ? "No queda lugar en esa provincia. Elegí otra."
          : "Tu facción arranca en su tierra. Elegí una de sus provincias en el mapa."
      );
    }
    const [cx, cy] = [rule(22, land, 0), rule(22, land, 1)];
    const from = own ? land : cradleOf(faction);
    const [fx, fy] = [rule(22, from, 0), rule(22, from, 1)];
    let spot: [number, number, number] | undefined;
    for (const { x, y } of free.filter((place) => place.land === land)) {
      const close = Math.hypot(x - cx, y - cy) < 5;
      const rank =
        Math.hypot(x - fx, y - fy) + Math.random() * 12 + (close ? 99 : 0);
      if (!spot || rank < spot[0]) {
        spot = [rank, x, y];
      }
    }
    return spot ? [spot[1], spot[2]] : refuse(NO_ROOM);
  }

  private found(
    owner: string,
    name: string,
    x: number,
    y: number,
    {
      calm = 0,
      camp,
      first = false,
      load = nothing(),
      now,
    }: {
      calm?: number;
      camp?: Expedition;
      first?: boolean;
      load?: Goods;
      now: number;
    }
  ) {
    this.witness(x, y, now);
    // Everybody starts with the same land. What comes later is up to the place.
    const land = first ? lots((n) => rule(45, n)) : lotsOf(x, y);
    // An expedition, those of a cart, or the ones who came with the caudillo.
    const folk = camp?.folk ?? families(first ? 2 : 1);
    const levels = [1, 1, ...new Array(FIXED - 2).fill(0), ...bare()];
    if (camp) {
      levels[HOUSES] = huts(camp.rank);
    }
    const brought = first
      ? [750, 750, 600, 750, 200]
      : [500, 500, 400, 500, 150];
    const [{ id }] = this.rows<{ id: number }>(
      "INSERT INTO town (owner,name,x,y,city,land,levels,res,at,troops,rest,people,calm,folk,warm) VALUES (?,?,?,?,0,?,?,?,?,?,0,?,?,?,?) RETURNING id",
      owner,
      name,
      x,
      y,
      JSON.stringify(land),
      JSON.stringify(levels),
      JSON.stringify(camp ? load : brought),
      now,
      JSON.stringify(first ? BAND : army([])),
      headcount(folk),
      calm,
      JSON.stringify(folk),
      now + Math.round((novice() * HOUR) / this.haste)
    );
    this.holdings.delete(owner);
    this.picture = undefined;
    this.choices.clear(x, y);
    return { id, land };
  }

  private pay(town: Town, price: number[]) {
    if (price.some((v, r) => town.res[r] < v)) {
      refuse("No te alcanzan los recursos.");
    }
    town.res = town.res.map((v, r) => v - price[r]) as Goods;
    weigh(this.sql, dayOf(Date.now()), "gasta", price);
    this.store(town);
  }

  private jobs(town: number, kind: Job["kind"]) {
    return this.rows<Job>(
      "SELECT * FROM job WHERE town=? AND kind=? ORDER BY id",
      town,
      kind
    );
  }

  private queue(
    town: Town,
    kind: Job["kind"],
    what: number,
    qty: number,
    seconds: number,
    now: number,
    sola = 0
  ) {
    // Two crews build at once, though not two levels of the same thing.
    const ends = this.jobs(town.id, kind)
      .filter((j) => kind !== "obra" || j.what === what)
      .map((j) => j.done + (j.qty - 1) * j.each)
      .sort((a, b) => b - a);
    // A great cuartel trains some batches at the same time.
    const rows = kind === "tropa" ? 1 + giftOf(town, WORK.cuartel) : 1;
    const start = ends[rows - 1] ?? now;
    const each = Math.max(1, Math.round((seconds * 1000) / this.haste));
    const done = start + each;
    const level = {
      mayor: () => this.masters.next(town, what),
      obra: () => this.nextLevel(town, { what }),
    }[kind as "mayor" | "obra"]?.();
    const [{ id }] = this.rows<{ id: number }>(
      "INSERT INTO job (town,kind,what,qty,start,each,done,sola) VALUES (?,?,?,?,?,?,?,?) RETURNING id",
      town.id,
      kind,
      what,
      qty,
      start,
      each,
      done,
      sola
    );
    if (town.owner) {
      const job = { done, each, id, kind, qty, start, town: town.id, what };
      this.log.begin(town.owner, "work", {
        ...this.taskOf(town, job),
        level,
        qty,
        sola: sola || undefined,
        start,
      });
    }
  }

  private build(town: Town, order: Record<string, unknown>, now: number) {
    const what = order.what;
    if (!(natural(what, PLACES.length - 1) && PLACES[what])) {
      return refuse("Esa construcción no existe.");
    }
    const jobs = this.jobs(town.id, "obra");
    const isBusy = jobs.length >= crews();
    // Pages from before a work could wait never ask for it.
    const isLeft =
      order.espera === true && (isBusy || jobs.some((j) => j.what === what));
    if (isBusy && !isLeft) {
      refuse(
        `${this.justBegan(town, jobs, now)}Tus albañiles ya tienen dos obras.`
      );
    }
    const held = this.waiting.live(town.id);
    if (held?.what === what) {
      refuse("Esa obra ya está en espera.");
    }
    if (isLeft && held) {
      refuse("Ya tenés una obra en espera.");
    }
    const plan = this.plan(town, { trade: order.trade, what }, jobs, now);
    // Somebody with two pages open must not pay for a level they did not see.
    if (order.nivel !== undefined && order.nivel !== plan.level) {
      refuse("Esa obra ya cambió. Miralo de nuevo.");
    }
    if (!isLeft) {
      const began = this.justBegan(town, jobs, now);
      if (began && !covers(town.res, plan.price)) {
        refuse(`${began}Ahora no te alcanzan los recursos.`);
      }
      this.erect(town, plan, now);
      return;
    }
    if (!isWithin(town, plan.price, jobs)) {
      refuse(TOO_DEAR);
    }
    this.waiting.keep({
      at: 0,
      before: 0,
      told: 0,
      town: town.id,
      trade: plan.trade,
      what,
      why: "",
    });
  }

  /** Whoever gives an order may not have seen yet that the work that waited took
   * the crew or the goods they were counting on. */
  private justBegan(town: Town, jobs: Job[], now: number) {
    const job = jobs.find((j) => j.sola && now - j.start < UNSEEN);
    return job
      ? `Recién empezó sola la obra que esperaba: ${nameOf(town, job)}. `
      : "";
  }

  /** Takes away the work that waits. Nothing was paid for it. */
  private unqueue(town: Town, what: unknown) {
    if (!this.waiting.of(town.id)) {
      refuse(
        "No hay ninguna obra en espera. Si ya empezó, podés cancelarla desde su panel."
      );
    }
    if (this.waiting.of(town.id)?.what !== what) {
      refuse("Esa obra ya cambió. Miralo de nuevo.");
    }
    this.waiting.forget(town.id);
  }

  /** Stops a work that began. Part of its price comes back, and what does not
   * fit in the store is lost. It is asked for by its number, so the same order
   * twice never reaches the one that comes after. */
  private stopWork(town: Town, id: unknown, now: number) {
    const jobs = this.jobs(town.id, "obra");
    const job = jobs.find((j) => j.id === id);
    if (!job) {
      return refuse("Esa obra ya no está: terminó o la cancelaste.");
    }
    const { what } = job;
    const same = jobs.filter((j) => j.what === what);
    if (same.at(-1) !== job) {
      refuse("Primero cancelá el nivel que le sigue.");
    }
    this.sql.exec("DELETE FROM job WHERE id=?", job.id);
    if (town.owner) {
      this.log.finish(town.owner, "work", this.taskOf(town, job), {
        at: now,
        cut: true,
      });
    }
    // The next level of the same place has nothing to stand on any more.
    if (this.waiting.of(town.id)?.what === what) {
      this.waiting.forget(town.id);
    }
    const level = town.levels[what] + same.length;
    if (level === 1 && stallAt(what) >= 0) {
      town.shops[stallAt(what)] = 0;
    }
    const before = town.res;
    this.stow(
      town,
      costOf(town, what, level).map((v) => Math.floor(v * rule(472)))
    );
    weigh(
      this.sql,
      dayOf(now),
      "gasta",
      town.res.map((v, r) => before[r] - v)
    );
    this.note("obra:cancelada", now);
    this.beginHeld(town, now);
    // Whoever left it waiting was counting on a bigger store.
    const held = this.waiting.live(town.id);
    if (
      what === STORE &&
      held &&
      !isWithin(
        town,
        costOf(town, held.what, this.nextLevel(town, held)),
        this.jobs(town.id, "obra")
      )
    ) {
      this.waiting.keep({ ...held, at: 0, why: TOO_DEAR });
    }
  }

  /** What it takes to build something now, or a refusal if it cannot be done.
   * Whether there is enough to pay for it is not looked at. */
  private plan(
    town: Town,
    {
      before = 0,
      trade,
      what,
    }: { before?: number; trade: unknown; what: number },
    jobs: Job[],
    now: number
  ): Plan {
    const level =
      town.levels[what] + jobs.filter((j) => j.what === what).length + 1;
    if (level > TOP) {
      refuse("Ya está en el nivel máximo.");
    }
    // A place that waits for its work is already taken.
    const held = this.waiting.live(town.id);
    const isTaken = (n: number) =>
      town.levels[n] > 0 ||
      jobs.some((j) => j.what === n) ||
      (n !== what && held?.what === n);
    const slow = this.weather(WORKING, town.x, town.y, now);
    if (stallAt(what) >= 0) {
      return {
        level,
        price: costOf(town, what, level),
        seconds: rule(302, 0, level, town.levels[HOME], before) * slow,
        trade: level === 1 ? this.opening(town, trade, isTaken, held, now) : 0,
        what,
      };
    }
    const work = workAt(what, town.land);
    if (town.levels[HOME] < rule(19, work)) {
      refuse(`Necesitás la comandancia en nivel ${rule(19, work)}.`);
    }
    if (
      level === 1 &&
      OUTER.includes(what) &&
      OUTER.filter(isTaken).length >= rule(300, town.levels[HOME])
    ) {
      refuse("Para otro lugar de las afueras hay que subir la comandancia.");
    }
    if (what === CRAFT_PLACE) {
      const ware = knownFor(rule, province(town.x, town.y));
      // A Saladero that came here from a shop goes on, whatever the date.
      const isMoved = ware === JERKY && level > 1;
      if (this.reformed(now) === undefined && !isMoved) {
        return outdated();
      }
      if (ware < 0) {
        refuse("En esta tierra no hay un oficio para trabajar.");
      }
    }
    const seconds = rule(2, work, level, town.levels[HOME], before) * slow;
    return { level, price: costOf(town, what, level), seconds, trade: 0, what };
  }

  /** The trade of a new shop, which is chosen the first time. */
  private opening(
    town: Town,
    trade: unknown,
    isTaken: (place: number) => boolean,
    held: Held | undefined,
    now: number
  ): number {
    if (!(natural(trade, TRADES.length - 1) && trade)) {
      return refuse("Elegí qué negocio poner.");
    }
    if (
      trade === SALTING &&
      knownFor(rule, province(town.x, town.y)) === JERKY &&
      (this.reformed(now) !== undefined || isTaken(CRAFT_PLACE))
    ) {
      refuse("En esta tierra el saladero va en su propio lugar.");
    }
    const open = STALLS.filter(isTaken);
    if (
      open.length >=
      rule(303, town.levels[SHOP]) + giftOf(town, WORK.market)
    ) {
      refuse("Para otro negocio hay que subir el mercado.");
    }
    const tradeIn = (n: number) =>
      tradeAt(town.shops, n) || (held?.what === n ? held.trade : 0);
    if (open.some((n) => tradeIn(n) === trade)) {
      refuse("Ese negocio ya está en el pueblo.");
    }
    if (town.levels[HOME] < rule(304, trade)) {
      refuse(`Necesitás la comandancia en nivel ${rule(304, trade)}.`);
    }
    return trade;
  }

  /** Pays for a work and begins it. */
  private erect(
    town: Town,
    { price, seconds, trade, what }: Plan,
    now: number,
    sola = 0
  ) {
    if (trade) {
      // The first worlds only had room for four.
      while (town.shops.length < stallAt(what)) {
        town.shops.push(0);
      }
      town.shops[stallAt(what)] = trade;
    }
    this.pay(town, price);
    this.queue(town, "obra", what, 1, seconds, now, sola);
  }
  private fitting(town: Town, place: number) {
    return [...this.jobs(town.id, "obra"), ...this.jobs(town.id, "mayor")].some(
      (j) => j.what === place
    );
  }

  /** Opens or closes a shop for a while, or leaves it for good. */
  private keepShop(town: Town, order: Record<string, unknown>) {
    const { que, what } = order;
    const stall = natural(what, PLACES.length - 1) ? stallAt(what) : -1;
    if (!(stall >= 0 && town.levels[STALLS[stall]])) {
      return refuse("Ahí no hay ningún negocio.");
    }
    const place = STALLS[stall];
    const trade = tradeAt(town.shops, place);
    const before = town.shops[stall];
    if (que === "abrir" || que === "cerrar") {
      town.shops[stall] = que === "abrir" ? trade : -trade;
    } else if (que === "dejar") {
      if (this.fitting(town, place)) {
        refuse("Hay una obra en ese negocio.");
      }
      raze(town, place);
      town.shops[stall] = 0;
      town.levels[place] = 0;
      if (this.waiting.of(town.id)?.what === place) {
        this.waiting.forget(town.id);
      }
    } else {
      return outdated();
    }
    this.store(town);
    return que === "dejar" || town.shops[stall] !== (before ?? 0);
  }

  /** Opens or closes the craft of the land, or says what the Saladero does with
   * the meat: it is sold as always, or dried. */
  private keepCraft(town: Town, { que }: Record<string, unknown>, now: number) {
    if (this.reformed(now) === undefined) {
      return outdated();
    }
    const before = town.wares;
    const isPlains = knownFor(rule, province(town.x, town.y)) === JERKY;
    if (que === "abrir" || que === "cerrar") {
      if (!town.levels[CRAFT_PLACE]) {
        refuse("Ahí todavía no hay ningún oficio.");
      }
      town.wares = {
        ...town.wares,
        shut: que === "cerrar" ? 1 : undefined,
      };
    } else if (que === "tasajo" || que === "vender") {
      if (que === "tasajo" && !isPlains) {
        refuse("En esta tierra no se hace tasajo.");
      }
      town.wares = {
        ...town.wares,
        dry: que === "tasajo" ? 1 : undefined,
      };
    } else {
      return outdated();
    }
    this.store(town);
    return before.dry !== town.wares.dry || before.shut !== town.wares.shut;
  }

  /** Settlements a caudillo may hold, cities aside. */
  private reach(owner: string) {
    const towns = this.townsOf(owner).filter((t) => !t.city);
    const carts =
      sum(towns.map((t) => t.troops[3])) +
      sum(
        towns.map((t) =>
          sum(
            this.jobs(t.id, "tropa")
              .filter((j) => j.what === CART)
              .map((j) => j.qty)
          )
        )
      ) +
      this.marchesOf(owner).filter((m) => m.kind === "fundar").length;
    return {
      limit: 1 + sum(towns.map((t) => Math.floor(t.levels[HOME] / 5))),
      planned: towns.length + carts,
      towns: towns.length,
    };
  }

  private train(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const { count, what } = order;
    const isNew = this.musters(now);
    if (
      !(
        ((isNew && isUnit(what)) || (natural(what, CART) && what >= 2)) &&
        natural(count, 50) &&
        count
      )
    ) {
      return refuse("Elegí qué tropa y cuántos.");
    }
    if (what === CART) {
      refuse(
        "Las carretas ya no se preparan antes. Elegí un lugar libre en el mapa y armá la expedición desde ahí."
      );
    }
    if (town.levels[BARRACKS] < levelOf(what)) {
      refuse(`Necesitás el cuartel en nivel ${levelOf(what)}.`);
    }
    const abroad = foreign(what, province(town.x, town.y));
    if (abroad) {
      refuse(abroad);
    }
    if (this.jobs(town.id, "tropa").length >= 5) {
      refuse("La cola está llena.");
    }
    this.allow(player.id, count, now);
    const leaving = this.enlist(town, what, count, order.leva);
    // The page asks twice. Whoever sends the order without that has not been
    // told what it costs.
    if (order.leva !== undefined && order.segura !== true) {
      return outdated();
    }
    const { faction } = player.leader;
    // The militia and the gauchos come on a horse of their own.
    const stop = herded(joining(what))
      ? lendHerd(town, { horses: count })
      : undefined;
    if (stop) {
      refuse(stop);
    }
    this.gather(town, leaving);
    if (order.leva !== undefined) {
      // The word gets around, and nobody wants to live there.
      town.barred = now + Math.round((shunned() * HOUR) / this.haste);
      if (this.reformed(now) !== undefined) {
        town.mood = { ...town.mood, levy: town.barred };
      }
    }
    const rifles = what === 3 ? this.crossing.useRifles(player.id, count) : 0;
    this.recruit(
      town,
      what,
      goods((r) => recruitPrice(what, r, faction, town, isNew)),
      { count, rifles },
      now
    );
    if (order.leva !== undefined) {
      this.church.levied(player.id, now);
      this.renown.lose(player.id, "boys", now);
    }
    this.queue(
      town,
      "tropa",
      what,
      count,
      secondsOf(what, town.levels[BARRACKS]) *
        (order.leva === undefined ? 1 : green()) *
        (1 - giftOf(town, WORK.cuartel, 1)) *
        (1 - this.boost(faction, DRILL)) *
        this.weather(TRAINING, town.x, town.y, now),
      now
    );
  }

  /** Pays for some soldiers or guns, with the cloth and the arms that they take
   * or the gold that it costs to do without. */
  private recruit(
    town: Town,
    what: number,
    each: number[],
    many: { count: number; dressed?: boolean; rifles?: number },
    now: number
  ) {
    const { price, wares } = this.regions.recruits(town, what, each, many, now);
    this.spend(town, wares);
    this.pay(town, price);
  }

  /** Lancers learn to be riflemen or riders. While they do they are not among the
   * troops, like any others in training. */
  private specialise(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const { count, what } = order;
    if (
      !(natural(what, MOUNTED) && what > LANCER && natural(count, 50) && count)
    ) {
      return refuse("Elegí en qué se especializan y cuántos.");
    }
    const barracks = town.levels[BARRACKS];
    if (barracks < rule(10, what)) {
      refuse(`Necesitás el cuartel en nivel ${rule(10, what)}.`);
    }
    if (this.jobs(town.id, "tropa").length >= 5) {
      refuse("La cola está llena.");
    }
    if (this.fighting(town.id)) {
      refuse("Están peleando. Esperá a que termine la batalla.");
    }
    this.spare(
      town,
      this.picked(town, { troops: [count, 0, 0], unidades: NO_UNITS })
    );
    const stop =
      what === MOUNTED ? lendHerd(town, { horses: count }) : undefined;
    if (stop) {
      refuse(stop);
    }
    const { faction } = player.leader;
    const { price, seconds } = lesson(
      what,
      faction,
      barracks,
      town,
      this.musters(now)
    );
    town.troops = less(town.troops, joining(LANCER, count));
    // They were soldiers already, so they only need the new arms.
    this.recruit(town, what, price, { count, dressed: true }, now);
    this.queue(
      town,
      "tropa",
      what,
      count,
      seconds *
        (1 - giftOf(town, WORK.cuartel, 1)) *
        (1 - this.boost(faction, DRILL)) *
        this.weather(TRAINING, town.x, town.y, now),
      now
    );
  }

  /** Everybody in arms of a caudillo: at home, away, in training, on guard, in
   * bed or lent to a friend. Neither those who follow the caudillo nor the
   * soldiers of somebody else are. The towns have to be up to date. */
  private ranks(
    owner: string,
    towns: Pick<TownToday, "id" | "land" | "levels" | "mouths" | "wagons">[]
  ) {
    const homeless = (town: number) => !towns.some(({ id }) => id === town);
    const armed = (list: { troops: number[] }[]) =>
      sum(list.map(({ troops }) => heads(troops) - (troops[CART - 2] ?? 0)));
    // With a single town there is nothing to add up.
    const adrift =
      towns.length < 2
        ? 0
        : armed([
            ...this.marchesOf(owner).filter((m) => homeless(m.origin)),
            ...this.postsOf(owner).filter((p) => homeless(p.town)),
            ...this.lent.of(owner).filter((g) => homeless(g.origin)),
            ...this.rows<Battle>(
              "SELECT origin, troops FROM battle WHERE owner=?",
              owner
            ).filter((b) => homeless(b.origin)),
          ]);
    return muster(
      towns.map((t) => ({
        id: t.id,
        room: roomOf(t),
        soldiers:
          t.mouths -
          t.wagons -
          men(this.labour({ id: t.id, owner })) -
          sum(this.wards.of(t.id).map((w) => w.folk)),
      })),
      { adrift, party: this.renown.followers(owner) }
    );
  }

  /** The same, for whoever has not looked at the towns yet. */
  private levied(owner: string, now: number) {
    return this.ranks(
      owner,
      this.townsOf(owner).map((t) => ({ ...t, ...this.grow(t, now) }))
    );
  }

  /** Whether so many more may be armed. */
  private allow(owner: string, count: number, now: number) {
    const stop = crowded(this.levied(owner, now), count);
    if (stop) {
      refuse(stop);
    }
  }

  /** Who stops being a villager to become a soldier. When there are no men left a
   * caudillo may also take the boys, but nobody younger than the times allow. */
  private enlist(town: Town, what: number, count: number, age: unknown): Folk {
    if (age !== undefined) {
      return this.takeBoys(town, what, count, age);
    }
    const spare = men(town.folk);
    if (count > spare) {
      refuse(
        spare
          ? `No hay tantos hombres: podés reclutar ${spare}. Con más casas viene más gente.`
          : "No quedan hombres de 18 a 49 años para reclutar."
      );
    }
    return onlyMen(-count);
  }

  private takeBoys(
    town: Town,
    what: number,
    count: number,
    age: unknown
  ): Folk {
    const least = levyAge(this.realm);
    if (age !== least) {
      refuse(`A los menores de ${least} años no se los puede llamar.`);
    }
    if (what !== LANCER) {
      refuse("Los muchachos solo pueden ir de lanceros.");
    }
    if (men(town.folk)) {
      refuse("Todavía quedan hombres para reclutar.");
    }
    const spare = lads(town.folk);
    if (count > spare) {
      refuse(`No hay tantos muchachos de ${least} a 17 años: quedan ${spare}.`);
    }
    return onlyLads(-count);
  }

  /** Some more villagers, or fewer. The caller stores it. */
  private gather(town: Town, more: Folk) {
    town.folk = joined(town.folk, more);
    town.people = headcount(town.folk);
  }

  /** The town where the neighbours bring their matters: the first of all, if it
   * has grown enough. A second one brings no more. */
  private seat<T extends Town>(towns: T[]) {
    const [town] = this.founded(towns);
    return town && isHeard(town.levels) ? town : undefined;
  }

  /** Only from what is already known of the town: this is told every time that
   * somebody looks. */
  private affairs(
    town: Omit<TownToday, "wagons">,
    player: Player,
    now: number,
    left: number | null
  ): Affairs {
    const works = town.jobs.filter((j) => j.kind === "obra" && j.start <= now);
    return {
      fame: this.renown.left(player.id, now),
      hasBarracks: town.levels[BARRACKS] > 0,
      hasMarket: town.levels[SHOP] > 0,
      hurried:
        (Math.max(0, ...works.map((j) => j.done - now)) * this.haste) / HOUR,
      made: sum(town.gives),
      men: men(town.folk),
      places: left ?? Number.POSITIVE_INFINITY,
      // Nobody brings their family to a town under siege.
      room: this.sieges.isBesieged(town.id)
        ? 0
        : roomOf(town) - town.mouths - town.people,
      spaces: spacesOf(town.res, rule(4, town.levels[STORE])),
      spare: town.rates[0],
      swift: this.regions.helps(town, SOONER, now),
    };
  }

  private hearing(
    player: Player,
    towns: TownToday[],
    left: number | null,
    now: number
  ) {
    const town = this.seat(towns);
    return (
      town && {
        ...this.council.view(
          player.id,
          this.affairs(town, player, now, left),
          now
        ),
        town: town.id,
      }
    );
  }

  /** An answer to the neighbours. Nothing of it can be taken back. It tells the
   * town where it was. */
  private resolve(player: Player, order: Record<string, unknown>, now: number) {
    const town = this.seat(this.townsOf(player.id));
    if (!town) {
      return refuse("Todavía no hay asuntos para tratar.");
    }
    this.sieges.allow(town, order.op);
    this.settle(town, now);
    const today = { ...town };
    const life = this.grow(today, now);
    const jobs = this.jobs(town.id, "obra");
    const favour = this.council.answer(
      player.id,
      this.affairs(
        { ...today, ...life, jobs },
        player,
        now,
        this.levied(player.id, now).left
      ),
      { kind: order.asunto, which: order.fallo },
      now
    );
    if (!favour) {
      return refuse("Ese asunto ya se trató.");
    }
    if (favour.goods) {
      // It may go over the storehouse: how much was already looked at.
      town.res = add(town.res, favour.goods);
    }
    if (favour.families) {
      this.gather(town, families(favour.families));
    }
    if (favour.lancers) {
      this.gather(town, onlyMen(-favour.lancers));
      town.troops = add(town.troops, [favour.lancers, 0, 0, 0]);
    }
    this.store(town);
    if (favour.hours) {
      this.hasten(town, favour.hours, now);
    }
    if (favour.fame) {
      this.renown.earn(player.id, "alms", now, favour.fame);
    }
    this.note("cabildo", now);
    return town.id;
  }

  /** The work that takes the longest ends before, and those waiting for it. */
  private hasten(town: Town, hours: number, now: number) {
    const [work] = this.jobs(town.id, "obra")
      .filter((j) => j.start <= now)
      .sort((a, b) => b.done - a.done);
    if (work) {
      const less = Math.min(
        Math.round((hours * HOUR) / this.haste),
        Math.max(0, work.done - now)
      );
      this.sql.exec(
        "UPDATE job SET start=start-?1, done=done-?1 WHERE town=?2 AND kind='obra' AND what=?3",
        less,
        town.id,
        work.what
      );
      for (const { id, start } of this.jobs(town.id, "obra")) {
        if (town.owner && start > now) {
          this.log.move(town.owner, id, start);
        }
      }
    }
  }

  /** Soldiers who are in a town go back to the plough. */
  private discharge(town: Town, order: Record<string, unknown>) {
    if (!(naturals(order.troops, 3, 1e6) && sum(order.troops as Troops))) {
      return refuse("Elegí a quiénes licenciar.");
    }
    const troops = this.picked(town, order);
    this.spare(town, troops);
    town.troops = less(town.troops, troops);
    this.gather(town, onlyMen(count(troops)));
    bringHerd(town, { horses: herded(troops) });
    this.store(town);
  }

  /** What the foals of a town are for, and those it has too many of. */
  private breed(town: Town, order: Record<string, unknown>) {
    if (order.plan === undefined) {
      const { animal, count } = order;
      const meat =
        natural(count, 1000) && count
          ? slaughter(town, animal, count)
          : undefined;
      if (meat === undefined) {
        return refuse("No tenés tantos animales.");
      }
      this.stow(town, add(only(0, meat), only(HIDES, meat)));
      return true;
    }
    if (!town.levels[STABLE]) {
      refuse("Para criar hace falta un Establo.");
    }
    const plan =
      readPlan(order.plan) ?? refuse("Elegí para qué son las crías.");
    const before = town.herd.plan;
    town.herd.plan = plan;
    this.store(town);
    return plan.some((part, n) => part !== before[n]);
  }

  /** How many hands are wanted for one of the goods. */
  private employ(town: Town, order: Record<string, unknown>) {
    const { count, good } = order;
    if (!(natural(good, HIDES) && natural(count, 1000))) {
      return refuse("Elegí a cuántos conchabar.");
    }
    const most = crew(
      crops({ land: town.land, levels: manned(town, this.legacyMines) })[good]
    );
    if (count > most) {
      refuse(
        most
          ? `Ahí hay trabajo para ${most} conchabados.`
          : "Primero hace falta una obra que lo produzca."
      );
    }
    const before = town.hands[good];
    town.hands[good] = count;
    this.store(town);
    return count !== before;
  }

  /** Seconds per cell of an army, some of whom may ride horses of the herd. It
   * goes as fast as the slowest of them. Its town may have remounts for the
   * riders, or better carriages for the guns. */
  private pace(
    player: Player,
    troops: Army,
    hero: boolean,
    mounts = 0,
    home?: Town
  ) {
    const guide = hero ? player.leader.skill : 0;
    const isNew = this.musters();
    const ridden = everyoneRides(troops, mounts, isNew)
      ? [RIFLE, ...(isNew ? [] : [LANCER])]
      : [];
    const kinds = kindsIn(troops).map((k) =>
      ridden.includes(k) ? MOUNTED : k
    );
    const slowest = Math.max(
      ...[...kinds, ...(hero ? [4] : [])].map(
        (k) =>
          paceOf(k, player.leader.faction, guide, isNew) *
          (1 - (home ? sparedOn(home, k, isNew) : 0))
      )
    );
    return slowest * (1 - this.boost(player.leader.faction, ROADS));
  }

  /** What the mud does to those who set out. Whoever goes home, goes after
   * somebody or goes on from somewhere is not late. */
  private mire(
    {
      fx,
      fy,
      hero,
      kind,
      origin,
      trip: { crew: people, mounts, prey } = {},
      troops,
    }: Omit<March, "arrive" | "depart" | "foeplay" | "id" | "trip"> & {
      trip?: March["trip"];
    },
    way: Omit<Trip, "isLost" | "route">,
    side: number | undefined
  ) {
    const home = this.town(origin);
    const leaves =
      side !== undefined &&
      !prey &&
      kind !== "vuelta" &&
      home?.x === fx &&
      home.y === fy;
    return leaves
      ? this.storms.mud(
          treads(troops, {
            crew: people,
            hero: Boolean(hero),
            mounts,
            reformed: this.musters(),
          }),
          way
        )
      : 1;
  }

  private depart(
    march: Omit<March, "arrive" | "depart" | "foeplay" | "id" | "trip"> & {
      trip?: March["trip"];
    },
    plain: number,
    now: number,
    back?: {
      aim?: Aim;
      bid?: Bid;
      carta?: Letter;
      lasts: number;
      mail?: boolean;
      mud?: number;
      route: Route;
    }
  ) {
    const side = this.player(march.owner)?.leader.faction;
    const load: March["trip"] = march.trip ?? {};
    const { crew: people, dried, wares } = load;
    const { auto, camp, gift, horses, mules, paid, party, pass, plea, prey } =
      load;
    const { homeward, since } = load;
    const tread = this.isReformed ? treadOf(march) : undefined;
    const {
      allied,
      astray: off,
      food,
      guests,
      light,
      mounts,
      offered,
      riders,
      run,
    } = load;
    const cerco = taskOf(march);
    // On the way back the carts are not for anybody else.
    const { aid, fair, trade }: March["trip"] =
      march.kind === "abasto" ? load : {};
    // Soldiers fight with what their smithy had made when they set out.
    const kit = equipped(march.kind, march.troops)
      ? (march.trip?.kit ?? this.crafts.kit(march.origin))
      : undefined;
    // Whoever goes after somebody already counted the times they live in.
    const pace = prey
      ? plain
      : plain * this.weather(MARCHES, march.fx, march.fy, now);
    const way = back
      ? { cost: 0, route: back.route, steps: [], who: FEET }
      : this.lookFor(
          [Math.round(march.fx), Math.round(march.fy)],
          [march.x, march.y],
          this.voyage(march, now)
        );
    const { cost, route } = way;
    const mud = back ? (back.mud ?? 1) : this.mire(march, way, side);
    const lasts = Math.max(
      1000,
      back?.lasts ?? Math.round((cost * pace * mud * 1000) / this.haste)
    );
    const reserve = this.escortReserve(march, now);
    const [{ id }] = this.rows<{ id: number }>(
      "INSERT INTO march (owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,depart,arrive,trip) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id",
      march.owner,
      march.kind,
      march.origin,
      march.x,
      march.y,
      march.fx,
      march.fy,
      written(march.troops),
      march.hero,
      JSON.stringify(march.loot),
      march.name,
      march.play,
      now,
      now + lasts,
      JSON.stringify({
        aid,
        // They get there halfway, and the other half is to come back.
        aim: halfway(back?.aim, now + lasts / 2),
        ...this.crossing.carried(march.trip),
        ...supplyTrip(march.kind, load),
        intercepted: march.trip?.intercepted,
        allied: allied || undefined,
        astray: off,
        auto,
        bid: back?.bid,
        camp,
        carta: halfway(back?.carta, now + lasts / 2),
        cerco,
        crew: people,
        deals: this.agreed(march, route),
        dried,
        fair,
        food,
        kit,
        gift,
        guests: guests || undefined,
        homeward,
        horses: horses || undefined,
        light,
        mail: back?.mail,
        mounts: mounts || undefined,
        mud: mud > 1 ? mud : undefined,
        mules: mules || undefined,
        offered,
        pace: Math.round((pace * 1000) / this.haste),
        paid,
        party,
        pass,
        plea,
        prey,
        riders,
        route,
        run,
        side,
        since,
        trade,
        wares: unlessNone(wares),
        tread,
        way: march.trip?.way,
      })
    );
    this.track(id);
    this.alert(id);
    this.onRoad(id, now, reserve);
    if (this.isLogged(march)) {
      this.log.begin(
        march.owner,
        "march",
        this.tripOf(this.marches().get(id) ?? { ...march, depart: now, id })
      );
    }
    return id;
  }

  private escortReserve(
    m: Pick<March, "origin" | "troops"> & { trip?: March["trip"] },
    now: number
  ) {
    if (!m.trip?.run || m.trip.guard || !count(m.troops)) {
      return 0;
    }
    const town = this.town(m.origin);
    return town
      ? (Math.max(0, -this.grow(town, now).rates[0]) * HUNGER) / HOUR
      : 0;
  }
  private onRoad(id: number, now: number, reserve: number) {
    const sent = this.marches().get(id);
    if (
      sent?.kind === "chasqui" &&
      (sent.x !== sent.fx || sent.y !== sent.fy)
    ) {
      this.crossing.guards.plan(sent, now);
    }
    if (
      sent &&
      !sent.trip.guard &&
      TRADE.has(sent.kind) &&
      count(sent.troops)
    ) {
      const town = this.town(sent.origin);
      if (town?.owner === sent.owner) {
        this.crossing.provision(town, sent, reserve);
      }
    }
  }

  /** The chasquis of each run have their own list, and nobody reads what those
   * without a caudillo do. */
  private isLogged({ kind, owner }: Pick<March, "kind" | "owner">) {
    return kind !== "chasqui" && this.player(owner) !== undefined;
  }

  /** What the log says of a march. Where it goes is put into words when it is
   * read, with what its owner knows then. */
  private tripOf({
    depart,
    hero,
    id,
    name,
    origin,
    troops,
    x,
    y,
    ...march
  }: Pick<
    March,
    | "depart"
    | "hero"
    | "id"
    | "kind"
    | "name"
    | "origin"
    | "owner"
    | "troops"
    | "x"
    | "y"
  >) {
    const home = this.town(origin);
    return {
      hero: hero || undefined,
      id,
      name,
      place: home?.owner === march.owner ? home.name : "",
      start: depart,
      town: origin,
      troops: count(troops) ? troops : undefined,
      type: march.kind,
      x,
      y,
    };
  }

  private columnEyes(id: string, now: number, eyes = this.eyes(id)) {
    if (!isRevised(this.env, now)) {
      return eyes;
    }
    return [
      ...eyes,
      ...this.marchesOf(id)
        .filter(
          (m) => m.kind === "chasqui" && m.depart <= now && now < m.arrive
        )
        .map((m): Eye => {
          const { x, y } = position(m, now);
          return [x, y, rule(53, 3)];
        }),
    ];
  }

  private crossroads(host: Host) {
    return new Crossings({
      ...host,
      ...limitsOf(this.env, {
        barred: this.barred.bind(this),
        confront: this.confront.bind(this),
        pact: (a, b) => this.embassy.pacts.have(a, b),
        peace: (t) => this.reign.over(t),
      }),
      refuse,
      player: (id) => this.player(id),
      marches: () => this.marches(),
      eyes: (id, t) => this.columnEyes(id, t),
      place: (id, allowEmpty) => {
        if (id > 0) {
          return this.town(id);
        }
        const post = this.posts().get(-id);
        return post &&
          (post.kind === OUTPOST || post.kind === GUARD) &&
          (allowEmpty || count(post.troops))
          ? post
          : undefined;
      },
      cartPace: (a, t, now) => ({
        pace: carting(a.leader.faction, t),
        weather: this.weather(MARCHES, t.x, t.y, now),
      }),
      loadCart: (town, n, dried) => {
        this.haul(town, n);
        if (dried) {
          this.lendOut(town, { wares: bale(JERKY, n) });
        } else {
          this.pay(town, only(0, n));
        }
      },
      station: (id, owner, t) => {
        const p = this.posts().get(id);
        return p?.owner === owner &&
          (p.kind === OUTPOST || p.kind === GUARD) &&
          !this.besieged(p)
          ? this.feed({ ...p }, t)
          : undefined;
      },
      ration: (p) => this.ration(p),
      camped: (t) => this.renown.camped(t.owner, t.id),
      save: (m) => {
        this.sql.exec(
          "UPDATE march SET trip=?,arrive=?,loot=?,troops=?,hero=? WHERE id=?",
          JSON.stringify(m.trip),
          m.arrive,
          JSON.stringify(m.loot),
          written(m.troops),
          m.hero,
          m.id
        );
        this.track(m.id);
      },
      report: (id, t, text) => this.report(id, t, { kind: "cruce", text }),
      shield: (player, now) => {
        if (player.shield > now) {
          this.storeHero({ ...player, shield: now }, now);
        }
      },
      message: siegeMessage,
      blockOrder: (m) => {
        if (m.trip.bid) {
          this.revoke(m, m.trip.bid, true);
        }
      },
      townName: (x, y) => this.townAt(x, y)?.name,
      isBesieged: (town) => this.sieges.isBesieged(town.id),
      cart: (a, from, town, load, now) =>
        this.sell(a, { id: 0, x: from.x, y: from.y }, town, load, now),
      hometown: (a, origin, t) => {
        const home = this.homeFor(a, origin);
        if (home) {
          this.settle(home, t);
        }
        return home;
      },
      picked: this.picked.bind(this),
      spare: this.spare.bind(this),
      muster: this.muster.bind(this),
      saddle: this.saddled.bind(this),
      pace: (a, t, army, hero, mounts, now) =>
        this.pace(a, army, hero, mounts) * this.weather(MARCHES, t.x, t.y, now),
      mud: (army, hero, mounts, way) =>
        this.storms.mud(
          treads(army, { hero, mounts, reformed: this.musters() }),
          way
        ),
      voyage: this.voyage.bind(this),
      send: this.depart.bind(this),
      leave: (a, t, hero, party, now) => {
        this.store(t);
        if (hero || a.shield > now) {
          this.storeHero(
            {
              ...a,
              home: hero ? 0 : a.home,
              shield: Math.min(now, a.shield),
            },
            now
          );
        }
        if (party) {
          this.renown.leave(a.id);
        }
      },
      saveTown: (t) => this.store(t),
      home: (a, m, t) => this.goHome(a, m, m.troops, m.loot, t),
      back: (a, m, t) => {
        this.untrack(m.id, t);
        this.missed(m, t);
        const here = position(m, t);
        const next =
          count(m.troops) + m.hero || m.trip.camp || m.trip.crew
            ? this.giveUp(a, m, t)
            : this.goHome(
                a,
                { ...m, x: here.x, y: here.y },
                m.troops,
                m.loot,
                t
              );
        this.unload(a.id, m.id, t, next);
      },
      prepare: (m, t) => {
        this.tend(m.origin, t);
        this.recount(m, t);
        const ready = this.unpack({ ...m, loot: [...m.loot] }, t);
        recordHunger(m, ready);
        ready.trip.fedAt = t;
        return ready;
      },
      bandit: (id, x, y, t) => {
        this.renown.bandit(id, t);
        this.commerce.bandit(id, x, y, t);
      },
      ally: (id, n) => this.allies.ready(id, n),
      // Nobody goes out to meet a column before there are units.
      fallen: (a, m, f, won, t) =>
        this.carry(a, { ...m, trip: { era: 1 } }, f, won, t),
      farewell: (m, n, t) => {
        const rest = this.bidFarewell(
          m.owner,
          [m.trip.allied ?? 0, n],
          !(count(m.troops) || m.hero),
          t
        );
        m.trip.allied = rest && !rest.away ? rest.left : undefined;
      },
      wounded: (a, m, t) => {
        const home = this.homeFor(a, m.origin)?.id ?? 0;
        this.storeHero({ ...a, home, healed: t + this.wound(home, t) }, t);
      },
      cut: (m, left) => this.renown.cut(m.owner, m.troops, left),
    });
  }

  // Roads and fog -------------------------------------------------------------

  private marches() {
    this.roster ??= new Map(
      this.rows<March>("SELECT * FROM march").map((m) => [m.id, m])
    );
    return this.roster;
  }

  /** A march that has just left, or that changed. */
  private track(id: number) {
    const [march] = this.roster
      ? this.rows<March>("SELECT * FROM march WHERE id=?", id)
      : [];
    if (march) {
      this.roster?.set(id, march);
      this.plot(march);
    }
  }

  /** Takes a march off the roads. `at` is when, if it was before it got there. */
  private untrack(id: number, at?: number) {
    const march = this.marches().get(id);
    if (march && this.isLogged(march)) {
      this.log.finish(march.owner, "march", this.tripOf(march), {
        at: at ?? march.arrive,
        cut: at === undefined ? undefined : true,
      });
    }
    this.sql.exec("DELETE FROM march WHERE id=?", id);
    this.roster?.delete(id);
    this.gates?.delete(id);
  }

  private marchesOf(owner: string) {
    return [...this.marches().values()].filter((m) => m.owner === owner);
  }

  private departed(town: number) {
    return [...this.marches().values()].filter((m) => m.origin === town);
  }

  private heading(x: number, y: number) {
    return [...this.marches().values()].filter((m) => m.x === x && m.y === y);
  }

  private posts() {
    this.watches ??= new Map(
      this.rows<Post>("SELECT * FROM post").map((p) => [p.id, p])
    );
    return this.watches;
  }

  private postsOf(owner: string) {
    return [...this.posts().values()].filter((p) => p.owner === owner);
  }

  private postAt(x: number, y: number) {
    return [...this.posts().values()].find((p) => p.x === x && p.y === y);
  }

  private storePost(post: Post) {
    this.sql.exec(
      "UPDATE post SET name=?, town=?, troops=?, food=?, at=?, due=?, warned=?, refill=?, rules=?, chest=?, passed=?, botin=? WHERE id=?",
      post.name,
      post.town,
      written(post.troops),
      post.food,
      post.at,
      post.due,
      post.warned,
      post.refill,
      JSON.stringify(post.rules),
      JSON.stringify(post.chest),
      JSON.stringify(post.passed),
      post.botin ? JSON.stringify(post.botin) : null,
      post.id
    );
    this.watches?.set(post.id, post);
    // What was charged or eaten changes nothing for those on their way.
    const sign = signOf(post);
    if ((this.signs.get(post.id) ?? "") !== sign) {
      this.signs.set(post.id, sign);
      this.gates = undefined;
    }
  }
  /** What each outpost was like for whoever goes by, when it last changed. */
  private readonly signs = new Map<number, string>();

  private dropPost(post: Post, now: number) {
    this.crossing.cancel(`puesto:${post.id}`);
    if (post.kind === OUTPOST || post.kind === GUARD) {
      this.crossing.guards.remove(-post.id);
    }
    this.witness(post.x, post.y, now);
    if (post.kind === CAMP) {
      this.veins.leave(post.id, post.food, now);
    }
    this.sql.exec("DELETE FROM post WHERE id=?", post.id);
    this.watches?.delete(post.id);
    this.signs.delete(post.id);
    this.gates = undefined;
  }

  /** The whole country, which only the server sees. */
  private atlas(now: number) {
    if (this.picture && now - this.picture.at < PICTURE) {
      return this.picture;
    }
    const players = new Map(
      this.rows<Player>("SELECT * FROM player").map((p) => [p.id, p])
    );
    this.picture = {
      at: now,
      cleared: this.rows<{ x: number; y: number }>(
        "SELECT x, y FROM band WHERE until>?",
        now
      ).map(({ x, y }) => [x, y]),
      dry: this.droughts.now().map((d) => [d.province, d.until]),
      drying: this.droughts.ahead().map((d) => [d.province, d.from, d.until]),
      storm: this.storms.now(),
      towns: this.rows<Town>("SELECT * FROM town").map((t) => {
        const owner = players.get(t.owner ?? "");
        return {
          owner: t.owner,
          place: [
            t.id,
            t.x,
            t.y,
            t.city,
            owner?.leader.faction ?? -1,
            t.name,
            owner?.user ?? "",
            bulk(t),
            Number(owner !== undefined && owner.shield > now),
          ],
        };
      }),
    };
    return this.picture;
  }

  /** From where a caudillo is looking at this moment. `counting` leaves only
   * the places from which an army can be counted: mangrullos and allies. */
  private eyes(id: string, towns = this.townsOf(id), counting = false): Eye[] {
    return [
      ...towns
        .filter((t) => !counting || t.levels[TOWER])
        .map((t): Eye => [t.x, t.y, farFrom(t)]),
      ...this.postsOf(id)
        .filter((p) => count(p.troops) && (!counting || p.kind === LOOKOUT))
        .map((p): Eye => [p.x, p.y, rule(53, p.kind)]),
      ...this.peoples.eyes(id, Date.now()),
      ...this.sieges.eyes(id),
    ];
  }

  private mind(id: string, now: number): Memory {
    let mind = this.minds.get(id);
    if (!mind) {
      const [row] = this.rows<{ data: string }>(
        "SELECT data FROM known WHERE owner=?",
        id
      );
      mind = row ? (JSON.parse(row.data) as Memory) : nothingKnown();
      if (this.minds.size > 500) {
        this.minds.clear();
      }
      this.minds.set(id, mind);
    }
    if (hear(mind, now)) {
      this.keepInMind(id, mind);
    }
    return mind;
  }

  private keepInMind(id: string, mind: Memory) {
    this.minds.set(id, mind);
    this.sql.exec(
      "INSERT INTO known (owner,data) VALUES (?1,?2) ON CONFLICT(owner) DO UPDATE SET data=?2",
      id,
      JSON.stringify(mind)
    );
  }

  /** Every place of others that somebody could see, as it is now. */
  private look(
    id: string,
    seen: (x: number, y: number) => boolean,
    at: (x: number, y: number) => number,
    now: number
  ) {
    const found = { posts: {}, towns: {} } as Pick<Memory, "posts" | "towns">;
    for (const { owner, place } of this.atlas(now).towns) {
      const [, x, y] = place;
      if (owner !== id && seen(x, y)) {
        found.towns[cellOf(x, y)] = { at: at(x, y), what: place };
      }
    }
    for (const post of this.posts().values()) {
      const { x, y } = post;
      if (post.owner !== id && seen(x, y)) {
        found.posts[cellOf(x, y)] = {
          at: at(x, y),
          what: this.watch(post, id),
        };
      }
    }
    const mind = this.mind(id, now);
    const gone = Object.keys({ ...mind.posts, ...mind.towns }).filter(
      (cell) => {
        const [x, y] = cell.split(",").map(Number);
        return (
          seen(x, y) &&
          ((mind.posts[cell] && !found.posts[cell]) ||
            (mind.towns[cell] && !found.towns[cell]))
        );
      }
    );
    return { ...found, gone };
  }

  /** What is seen here and now is known at once. */
  private remember(
    id: string,
    seen: (x: number, y: number) => boolean,
    now: number
  ) {
    const news = this.look(id, seen, () => now, now);
    const mind = this.mind(id, now);
    mind.news.push({ ...news, heard: now, left: now });
    hear(mind, now);
    this.keepInMind(id, mind);
  }

  /** What a column has seen since the last time. It gets home with a chasqui,
   * if there is one and it is something new, and otherwise when the column
   * arrives somewhere. */
  private recount(march: March, now: number) {
    if (march.trip.intercepted || !this.player(march.owner)) {
      return;
    }
    const lasts = Math.max(1, march.arrive - march.depart);
    const so = Math.min(1, Math.max(0, (now - march.depart) / lasts)) * 10_000;
    const told = march.trip.told ?? -1;
    const near = beside(routeOf(march), rule(53, 3));
    const pass = (share: number) =>
      Math.round(march.depart + (share / 10_000) * lasts);
    const news = this.look(
      march.owner,
      (x, y) => {
        const share = near(x, y);
        return share > told && share <= so;
      },
      (x, y) => pass(near(x, y)),
      now
    );
    const cells = [
      ...Object.keys(news.posts),
      ...Object.keys(news.towns),
      ...news.gone,
    ];
    const camps = this.peoples.camps(now).filter(({ x, y }) => {
      const share = near(x, y);
      return share > told && share <= so;
    });
    const mind = this.mind(march.owner, now);
    const missions = this.church.missions.filter(({ id, x, y }) => {
      const share = near(x, y);
      return share > told && share <= so && !mind.missions?.includes(id);
    });
    if (!(cells.length || camps.length || missions.length)) {
      return;
    }
    // Whatever was seen within a few minutes travels in the same saddlebag.
    const when = (cell: string) => {
      const [x, y] = cell.split(",").map(Number);
      return near(x, y);
    };
    const order = [...new Set(cells)].sort((a, b) => when(a) - when(b));
    while (order.length) {
      const end = pass(when(order[0])) + BUNCH / this.haste;
      const bag = new Set(order.filter((cell) => pass(when(cell)) <= end));
      const last = Math.max(...[...bag].map(when));
      order.splice(0, bag.size);
      const only = <T>(all: Record<string, T>) =>
        Object.fromEntries(
          Object.entries(all).filter(([cell]) => bag.has(cell))
        );
      this.dispatch(march, mind, {
        gone: news.gone.filter((cell) => bag.has(cell)),
        left: pass(last),
        posts: only(news.posts),
        towns: only(news.towns),
      });
      march.trip = { ...march.trip, told: last };
    }
    if (camps.length || missions.length) {
      const last = Math.max(
        ...[...camps, ...missions].map(({ x, y }) => near(x, y))
      );
      this.dispatch(march, mind, {
        camps: Object.fromEntries(
          camps.map(({ id, x, y }) => [id, { at: pass(near(x, y)), x, y }])
        ),
        gone: [],
        left: pass(last),
        missions: missions.map((m) => m.id),
        posts: {},
        towns: {},
      });
      march.trip = {
        ...march.trip,
        told: Math.max(last, march.trip.told ?? -1),
      };
    }
    this.sql.exec(
      "UPDATE march SET trip=? WHERE id=?",
      JSON.stringify(march.trip),
      march.id
    );
    this.roster?.set(march.id, march);
    hear(mind, now);
    this.keepInMind(march.owner, mind);
  }

  /** A free chasqui rides to the closest town with the news. The carts trade
   * every day, so they tell theirs when they arrive. */
  private dispatch(march: March, mind: Memory, news: News) {
    const { left } = news;
    const towns = this.townsOf(march.owner);
    const player = this.player(march.owner);
    const { x, y } = whereabouts(march, left);
    const [town] = towns.sort(
      (a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)
    );
    const free = this.freeRiders(march.owner, mind, towns, left);
    if (
      player &&
      town &&
      march.kind !== "chasqui" &&
      !TRADE.has(march.kind) &&
      free > 0 &&
      worthTelling(mind, news, this.eyes(player.id, towns), rule(53, 3))
    ) {
      const { cost, route } = this.lookFor(
        [Math.round(x), Math.round(y)],
        [town.x, town.y]
      );
      const heard = left + this.gallop(player, cost, left);
      if (heard < march.arrive) {
        const from = {
          back: march.kind === "vuelta",
          x: march.x,
          y: march.y,
        };
        mind.news.push({ ...news, from, heard, route });
        return;
      }
    }
    mind.news.push({ ...news, with: march.id });
  }

  /** Milliseconds that a chasqui takes. */
  private gallop(
    { leader: { faction, skill } }: Player,
    cost: number,
    now: number
  ) {
    const pace =
      rule(12, RIDER, faction, skill) * rule(78, MAIL, this.dayAt(now));
    return Math.max(1000, Math.round((cost * pace * 1000) / this.haste));
  }

  private freeRiders(id: string, mind: Memory, towns: Town[], now: number) {
    return (
      sum(towns.map((t) => t.riders)) -
      sum(this.marchesOf(id).map(ridersIn)) -
      mind.news.filter((n) => n.route && n.left <= now && (n.heard ?? 0) > now)
        .length
    );
  }

  /** What a march was keeping gets home with it, or goes on with another. */
  private unload(owner: string, march: number, now: number, other?: number) {
    const mind = this.mind(owner, now);
    const kept = mind.news.filter((n) => n.with === march);
    if (!kept.length) {
      return;
    }
    for (const news of kept) {
      news.with = other;
      news.heard = other ? undefined : now;
    }
    hear(mind, now);
    this.keepInMind(owner, mind);
  }

  /** Something is about to change on a cell. Whoever went by saw it before. */
  private witness(x: number, y: number, now: number) {
    for (const march of [...this.marches().values()]) {
      if (beside(routeOf(march), rule(53, 3))(x, y) >= 0) {
        this.recount(march, now);
      }
    }
  }

  /** What was seen from a place that is about to stop looking. */
  private lookBack(id: string, [a, b, far]: Eye, now: number) {
    this.remember(id, (x, y) => Math.hypot(a - x, b - y) <= far, now);
  }

  private watch(post: Post, viewer: string): Watch {
    const owner = this.player(post.owner);
    const row: Watch = [
      post.id,
      post.kind,
      post.x,
      post.y,
      owner?.leader.faction ?? -1,
      post.name,
      owner?.user ?? "",
    ];
    const guest = post.rules && this.player(viewer);
    if (post.rules && guest) {
      row.push(this.dues(post, post.rules, guest));
      // Until the revision the map did not show who had closed one.
      if (this.isReformed) {
        row.push(Number(isShut(post.rules, post) && !this.isIdle(post)));
      }
    }
    return row;
  }

  /** What an outpost asks from somebody. Those who have a pact with whoever
   * rules it go by for free, unless they have a deal of their own. */
  private feeOf(
    rules: Rules,
    owner: string,
    guest: { id: string; leader: Pick<Leader, "faction"> }
  ) {
    const isFriend = this.embassy.pacts.have(owner, guest.id);
    return feeFor(rules, guest.id, guest.leader.faction, isFriend);
  }

  /** What a caudillo knows about a cell: that something is there now, that it
   * was there some time ago, or nothing. */
  private spot(player: Player, x: number, y: number, now: number) {
    if (sees(this.eyes(player.id), x, y)) {
      return "live";
    }
    const { posts, towns } = this.mind(player.id, now);
    const cell = cellOf(x, y);
    return posts[cell] || towns[cell] ? "old" : "";
  }

  /** Whether somebody is known to live next to a cell. */
  private neighbours(player: Player, x: number, y: number, now: number) {
    return Array.from({ length: 9 }, (_, n) => [
      x + (n % 3) - 1,
      y + Math.floor(n / 3) - 1,
    ]).some(([a, b]) => {
      const known = this.spot(player, a, b, now);
      return known === "live" ? !this.empty(a, b) : known === "old";
    });
  }

  /** The country as one caudillo knows it. */
  private chart(player: Player | undefined, towns: Town[], now: number) {
    const { cleared, dry, drying, storm, towns: all } = this.atlas(now);
    if (!player) {
      // Whoever is about to choose a province only needs to know the cities.
      return {
        armies: [],
        cleared: [],
        dry,
        drying,
        storm,
        lands: this.vacancies().lands,
        posts: [],
        sight: [],
        sizes: this.sign(now).sizes,
        towns: all.flatMap(({ place }) => (place[3] ? [veiled(place)] : [])),
      };
    }
    const { id } = player;
    const eyes = this.eyes(id, towns);
    const mind = this.mind(id, now);
    const old = <T>(
      known: Record<string, { at: number; what: T }>,
      fresh: Set<string>
    ) =>
      Object.entries(known).flatMap(([cell, { at, what }]) => {
        const [x, y] = cell.split(",").map(Number);
        return fresh.has(cell) || sees(eyes, x, y) ? [] : [{ at, what }];
      });
    const live = all.filter(
      ({ owner, place }) => owner === id || sees(eyes, place[1], place[2])
    );
    const cells = new Set(live.map(({ place }) => cellOf(place[1], place[2])));
    const remembered = old(mind.towns, cells);
    for (const { what } of remembered) {
      cells.add(cellOf(what[1], what[2]));
    }
    const lookouts = this.eyes(id, towns, true);
    const soldiersEyes = this.columnEyes(id, now, eyes);
    return {
      armies: [...this.marches().values()].flatMap((m) =>
        this.column(m, id, soldiersEyes, lookouts, now)
      ),
      camps: this.camping(eyes, mind, now),
      // Towns with a chapel, as far as somebody has seen.
      chapels: [
        ...live.map(({ place }) => ({ at: now, id: place[0] })),
        ...remembered.map(({ at, what }) => ({ at, id: what[0] })),
      ].flatMap(({ at, id: town }) =>
        this.church.stands(town, at) ? [town] : []
      ),
      // Everybody knows where the camps are, so also which ones are empty.
      cleared,
      dry,
      drying,
      storm,
      influence: this.parishes(all, towns, eyes, now),
      // Where each faction may begin: a page changes sides before asking.
      lands: towns.length ? undefined : this.vacancies().lands,
      posts: [
        ...[...this.posts().values()]
          .filter((p) => p.owner !== id && sees(eyes, p.x, p.y))
          .map((p) => dated(this.watch(p, id), 0)),
        ...old(mind.posts, new Set()).map(({ at, what }) => dated(what, at)),
      ],
      // Towns that somebody left behind, as far as they can be seen.
      ruinas: this.choices
        .ruins()
        .filter((r) => r.owner === id || sees(eyes, r.x, r.y))
        .map(({ at, name, x, y }) => [x, y, name, at]),
      sight: eyes,
      sizes: towns.length ? undefined : this.sign(now).sizes,
      // Of those whose name they know, who broke a pact by attacking.
      traidores: this.embassy.pacts.traitors([
        ...live.map(({ place }) => place[6]),
        ...remembered.map(({ what }) => what[6]),
      ]),
      vetas: this.riches(id, towns, eyes, now),
      // Cities without a caudillo that somebody left with fewer soldiers.
      milicias:
        this.reformed(now) === undefined
          ? undefined
          : live.flatMap(({ owner, place: [town, , , city] }) =>
              city && !owner ? this.worn(town, now) : []
            ),
      sitios: this.sieges.parley.marks(player, (x, y) => sees(eyes, x, y)),
      // As always, and when it was last seen: 0 now, -1 never.
      towns: [
        ...live.map(({ place }) => [...place, 0]),
        ...remembered.map(({ at, what }) => [...what, at]),
        ...all.flatMap(({ place }) =>
          place[3] && !cells.has(cellOf(place[1], place[2]))
            ? [veiled(place)]
            : []
        ),
      ],
    };
  }

  /** Chapels of each faction around the cities that somebody can see or that
   * are close to a town of theirs. */
  private parishes(
    all: { place: Place }[],
    towns: Town[],
    eyes: Eye[],
    now: number
  ) {
    const places = all.map(({ place: [id, x, y, , faction] }) => ({
      faction,
      id,
      x,
      y,
    }));
    return all.flatMap(({ place: [, x, y, city] }) =>
      city &&
      (sees(eyes, x, y) ||
        towns.some((t) => Math.hypot(t.x - x, t.y - y) <= rule(151)))
        ? [[city, ...this.church.influence({ x, y }, places, now)]]
        : []
    );
  }

  /** The camps in sight, and the others where they were the last time: camp,
   * nation, column, row, whether it stays there and when it was seen. */
  private camping(eyes: Eye[], mind: Memory, now: number) {
    return this.peoples.camps(now).flatMap(({ id, nation, settled, x, y }) => {
      const live = sees(eyes, x, y);
      const seen = live ? { at: 0, x, y } : mind.camps?.[id];
      return seen
        ? [
            [
              id,
              nation,
              Number(seen.x.toFixed(2)),
              Number(seen.y.toFixed(2)),
              Number(settled),
              seen.at,
            ],
          ]
        : [];
    });
  }

  /** Somebody else on the move, if they can be seen right now: only where they
   * are, their pace and until when that holds. */
  private column(
    march: March,
    id: string,
    eyes: Eye[],
    lookouts: Eye[],
    now: number
  ) {
    if (
      march.owner === id ||
      march.arrive <= now ||
      (march.depart > now && this.reformed(now) !== undefined) ||
      march.trip.intercepted
    ) {
      return [];
    }
    const { next, until, x, y } = whereabouts(march, now);
    if (!sees(eyes, x, y)) {
      return [];
    }
    const anonymous = march.kind === "chasqui" && isRevised(this.env, now);
    const owner = anonymous ? undefined : this.player(march.owner);
    const lasts = Math.max(1, until - now);
    const round = (n: number, digits: number) => Number(n.toFixed(digits));
    return [
      [
        march.id,
        round(x, 2),
        round(y, 2),
        // Cells per minute.
        round(((next[0] - x) / lasts) * 60_000, 4),
        round(((next[1] - y) / lasts) * 60_000, 4),
        owner?.leader.faction ?? -1,
        Number(onWheels(march)),
        anonymous
          ? "Chasqui"
          : (owner?.user ?? (march.name || alias(march.owner))),
        // Only from a mangrullo can they be counted, if there are soldiers.
        sees(lookouts, x, y) && march.kind !== "chasqui"
          ? marchers(march) +
            travellers(march.trip.camp) +
            headcount(march.trip.crew ?? [])
          : null,
        Math.round(until),
        ...(owner && march.kind !== "chasqui" && isRevised(this.env, now)
          ? [TRADE.has(march.kind) ? "carreta" : "columna"]
          : []),
      ],
    ];
  }

  // The smithy ----------------------------------------------------------------

  /** Lances for the neighbours. They go on working, and take them when somebody
   * attacks their town. */
  private forge(town: Town, order: Record<string, unknown>, now: number) {
    const { count } = order;
    const level = town.levels[FORGE];
    if (!(natural(count, 50) && count)) {
      return refuse("Elegí cuántas.");
    }
    if (!level) {
      refuse("Necesitás una herrería.");
    }
    const waiting = sum(this.jobs(town.id, "lanza").map((j) => j.qty));
    if (count > this.smithy.room(town.id, level, waiting)) {
      refuse(
        `Tu herrería guarda ${rule(250, level)} lanzas. Ampliala para tener más.`
      );
    }
    this.pay(
      town,
      goods((r) => rule(251, r) * count)
    );
    const sooner = 1 - this.regions.helps(town, SOONER, now);
    this.queue(town, "lanza", 0, count, rule(252, level) * sooner, now);
    this.note("lanzas", now);
  }

  /** Better arms, clothes or tools for the whole town, one at a time. */
  private improve(town: Town, order: Record<string, unknown>, now: number) {
    const { what } = order;
    if (!natural(what, CRAFTS.length - 1)) {
      return refuse("Elegí qué mejorar.");
    }
    if (!town.levels[FORGE]) {
      refuse("Necesitás una herrería.");
    }
    if (this.jobs(town.id, "mejora").length) {
      refuse("El herrero ya está con otra mejora.");
    }
    const reached = this.crafts.of(town.id);
    const next = nextCraft(what, reached[what] + 1);
    if (!next) {
      return refuse("Ya no se puede mejorar más.");
    }
    // Each great work of the smithy lets it teach one of them a last level.
    const taught = giftOf(town, WORK.smithy);
    if (
      next.isMasterly &&
      reached.filter((n) => n > rule(263)).length >= taught
    ) {
      refuse(
        taught
          ? `Para otra mejora al nivel 4, subí la herrería al ${TOP + taught + 1}.`
          : "El nivel 4 lo enseña una herrería de nivel 11 o más."
      );
    }
    if (town.levels[FORGE] < next.forge) {
      refuse(`Necesitás la herrería en nivel ${next.forge}.`);
    }
    const level = this.crafts.of(town.id)[what] + 1;
    const kit = this.regions.refit(town, next.price, level, now);
    this.spend(town, kit.wares);
    this.pay(town, kit.price);
    const sooner = 1 - this.regions.helps(town, SOONER, now);
    this.queue(town, "mejora", what, 1, next.seconds * sooner, now);
    this.note(`mejora:${what}`, now);
  }

  /** Neighbours who come out when somebody attacks. */
  private summon(battle: Battle, town: Town) {
    const called = town.owner ? this.smithy.called(town.id, men(town.folk)) : 0;
    // Not all of them would risk their lives for a caudillo they do not want.
    const { value } = town.mood;
    const militia = value === undefined ? called : rule(502, called, value);
    if (militia) {
      battle.trip = { ...battle.trip, militia };
    }
  }

  /** Neighbours who fell for their town. The dead are men who lived there. */
  private bury(
    { trip }: Battle,
    town: Town | undefined,
    { militia }: Outcome,
    now: number
  ): Toll | undefined {
    if (!(town && trip.militia)) {
      return;
    }
    const fell = this.smithy.bury(town.id, trip.militia, militia);
    const gone = Math.min(fell, men(town.folk));
    this.gather(town, onlyMen(-gone));
    const hurt = this.wards.neighbours(
      town.id,
      gone,
      nursed(town),
      now,
      this.regions.helps(town, HEALING, now)
    );
    const n = hurt?.n ?? 0;
    return {
      dead: fell - n,
      hurt: n,
      out: trip.militia,
      until: hurt?.until,
    };
  }

  // The wounded ---------------------------------------------------------------

  /** Of those who fell on each side, the ones who will be well again. */
  private nurse(
    battle: Battle,
    { conquered, post, town }: { conquered: boolean; post?: Post; town?: Town },
    outcome: Outcome,
    now: number
  ) {
    const missing = (before: number[], after: number[]) =>
      less(fighters(before), after).map((n) => Math.max(0, n));
    const attacker = this.player(battle.owner);
    const defender = this.player(battle.foeowner);
    const lost = missing(battle.troops, outcome.left);
    const mine: Saved = attacker
      ? this.carry(attacker, battle, lost, outcome.won, now)
      : { saved: [] };
    const fell = missing(battle.foe, outcome.foe);
    let theirs: Saved = { saved: [] };
    if (defender && post) {
      const base = this.base(post);
      const { x, y } = post;
      theirs = base
        ? this.carry(
            defender,
            { origin: base.id, trip: battle.trip, x, y },
            fell,
            !outcome.won,
            now
          )
        : theirs;
    } else if (defender && town && !conquered) {
      theirs = this.save(
        defender,
        town,
        fell,
        {
          chapel: this.church.helps(town.id, now),
          era: battle.trip.era,
          road: 0,
          sooner: this.regions.helps(town, HEALING, now),
          where: FELL.home,
        },
        now
      );
    }
    const riders = herded(mine.saved) + herded(theirs.saved);
    return { mine, riders, theirs };
  }

  /** Those who fell far away are taken to the town they came from. */
  private carry(
    player: Player,
    {
      origin,
      trip,
      x,
      y,
    }: Pick<Battle, "origin" | "x" | "y"> & { trip: { era?: number } },
    fell: number[],
    won: boolean,
    now: number
  ): Saved {
    const own = this.town(origin);
    const home = own?.owner === player.id ? own : this.townsOf(player.id)[0];
    if (!(home && count(fell))) {
      return { saved: [] };
    }
    this.tend(home.id, now);
    const { cost: way } = this.lookFor([x, y], [home.x, home.y]);
    return this.save(
      player,
      home,
      fell,
      {
        chapel: false,
        era: trip.era,
        road: Math.round(
          (way * this.pace(player, army(fell), false) * 1000) / this.haste
        ),
        sooner: this.regions.helps(home, HEALING, now),
        where: won ? FELL.away : FELL.beaten,
      },
      now
    );
  }

  /** Of those who fell, some had only scattered and gather again in their town.
   * The others may be wounded, and the riders among all of them keep their
   * horses. */
  private save(
    player: Player,
    home: Town,
    fell: number[],
    care: {
      chapel: boolean;
      era?: number;
      road: number;
      sooner?: number;
      where: number;
    },
    now: number
  ): Saved {
    const back = care.era ? scattered(fell, player.leader.faction) : undefined;
    const rest = back ? less(fell, back) : fell;
    const loose = back && this.wards.gather(home.id, back, care.road, now);
    const hurt = this.wards.soldiers(
      home.id,
      rest,
      { ...care, level: nursed(home) },
      now
    );
    if (loose) {
      this.note("milicia:junta", now);
    }
    return {
      hurt,
      loose,
      saved: add(rescued(rest, hurt?.n ?? 0), back ?? []),
    };
  }

  /** They get up, and go back to the troops or to their work. */
  private recover(id: number, at: number) {
    const ward = this.wards.find(id);
    const town = this.town(ward.town);
    if (town) {
      this.settle(town, at);
    }
    this.wards.leave(ward);
    if (town) {
      town.troops = add(town.troops, ward.troops);
      this.gather(town, onlyMen(ward.folk));
      this.store(town);
    }
  }

  // Soldiers of friends --------------------------------------------------------

  /** Some soldiers set out to defend the town of a friend. Neither the
   * caudillo, nor guns, nor loose horses go with them. */
  private lend(
    from: Town,
    to: Town,
    troops: Troops,
    trip: March["trip"],
    now: number,
    way?: { lasts: number; mud: number; route: Route }
  ) {
    const player = this.player(from.owner);
    if (!player) {
      return;
    }
    const chosen = this.picked(from, { troops, unidades: unitsOf(troops) });
    this.spare(from, chosen);
    from.troops = less(from.troops, chosen);
    this.store(from);
    this.depart(
      {
        fx: from.x,
        fy: from.y,
        hero: 0,
        kind: "refuerzo",
        loot: nothing(),
        name: to.name,
        origin: from.id,
        owner: player.id,
        play: 0,
        trip: { ...trip, gift: to.owner ?? "" },
        troops: chosen,
        x: to.x,
        y: to.y,
      },
      this.pace(player, chosen, false, 0, from),
      now,
      way
    );
  }

  /** Some set out to defend a town whose owner did not ask for them. They take
   * what they are going to eat, on the way and there. What stops them must not
   * tell anything about that town. */
  private volunteer(
    player: Player,
    from: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const troops = readTroops(order.troops);
    const { canones, food, hero, x, y } = order;
    if (canones || hero) {
      refuse("Van lanceros, fusileros y jinetes. Ni cañones ni tu caudillo.");
    }
    if (!(troops && count(troops))) {
      return refuse("Elegí cuántos mandar.");
    }
    if (player.shield > now) {
      refuse(
        "Mientras dura tu protección de principiante no podés mandar tropa a otros."
      );
    }
    const to = this.friendly(player, x, y, now);
    const isCalled = this.sieges.isCalled(to.id, player.id);
    if (!(isCalled || this.volunteers.isOpen(to.owner))) {
      refuse("Ese caudillo no recibe tropa que no pidió.");
    }
    const stop = this.volunteers.objection(player.id, to, now);
    if (stop) {
      refuse(stop);
    }
    const chosen = this.picked(from, { troops, unidades: order.unidades });
    this.spare(from, chosen);
    const choice = readWay(order);
    if (choice.pass === "fuerza") {
      choice.pass = "pagar";
    }
    const pace =
      this.pace(player, chosen, false, 0, from) *
      this.weather(MARCHES, from.x, from.y, now);
    const way = this.lookFor(
      [from.x, from.y],
      [to.x, to.y],
      this.voyage(
        {
          kind: "refuerzo",
          owner: player.id,
          trip: choice,
          troops: chosen,
          x: to.x,
          y: to.y,
        },
        now
      )
    );
    const mud = this.storms.mud(
      treads(chosen, { hero: false, reformed: this.musters(now) }),
      way
    );
    const least = rule(290, appetite(chosen), (mud * way.cost * pace) / 3600);
    if (!natural(food, 1e6) || food < least) {
      return refuse(`Para llegar necesitan ${least} de alimento.`);
    }
    if (food > from.res[0]) {
      refuse(`En tu galpón hay ${Math.floor(from.res[0])} de alimento.`);
    }
    this.pay(from, only(0, food));
    const lasts = Math.max(
      1000,
      Math.round((way.cost * pace * mud * 1000) / this.haste)
    );
    this.lend(
      from,
      to,
      fighters(chosen),
      { food, offered: true, ...choice },
      now,
      {
        lasts,
        mud,
        route: way.route,
      }
    );
    this.volunteers.jot(player.id, to, false, now);
    this.report(to.owner ?? "", now, {
      kind: "auxilio",
      place: to.name,
      que: "salida",
      side: 1,
      sinpedir: true,
      troops,
      until: now + lasts,
      user: player.user,
    });
    this.note("tropa:sinpedir", now);
  }

  /** Whether somebody may defend the towns of somebody else: those of their
   * faction, and whoever they have a pact with. To a besieged town may also go
   * whoever was asked for help from there. */
  private helps(a: Player, b: Player, town = 0) {
    return (
      this.sieges.isCalled(town, a.id) ||
      a.leader.faction === b.leader.faction ||
      this.embassy.pacts.have(a.id, b.id)
    );
  }

  /** The town of somebody else that one may defend, if whoever asks knows it.
   * The answer is always the same, or it would tell what is out of sight. */
  private friendly(player: Player, x: unknown, y: unknown, now: number) {
    const isCell =
      natural(x, rule(23, 0) - 1) &&
      natural(y, rule(23, 1) - 1) &&
      this.spot(player, x, y, now) !== "";
    const town = isCell ? this.townAt(x, y) : undefined;
    const host = this.player(town?.owner ?? null);
    const mayHelp = host && this.helps(player, host, town?.id);
    if (!(town && host) || host.id === player.id || !mayHelp) {
      return refuse(
        begunAt(this.env, now)
          ? "Ahí no conocés ningún pueblo de tu facción ni de alguien con quien tengas un pacto."
          : "Ahí no conocés ningún pueblo de tu facción."
      );
    }
    return town;
  }

  /** Whether somebody takes soldiers they did not ask for. Once they do not,
   * those who are there or on their way go home. */
  private shutOut(id: string, isOpen: boolean, now: number) {
    this.volunteers.open(id, isOpen);
    if (isOpen) {
      return;
    }
    for (const town of this.townsOf(id)) {
      for (const guest of this.lent.in(town.id).filter(offered)) {
        if (this.fighting(town.id)) {
          // They leave as soon as it is over.
          this.lent.keep({ ...guest, due: now });
        } else {
          this.dislodge(guest, "tranquera", now);
        }
      }
      for (const march of this.heading(town.x, town.y)) {
        if (isLent(march) && march.trip.offered) {
          this.turnRound(march, "tranquera", now);
        }
      }
    }
  }

  /** Whoever rules the town where some lent soldiers are heading does not want
   * them. They go back the way they came. */
  private turnRound(march: March, why: Why, now: number) {
    const lender = this.player(march.owner);
    const host = this.player(march.trip.gift ?? null);
    if (!lender) {
      return;
    }
    this.about(lender, march, now);
    const news = {
      kind: "auxilio" as const,
      place: march.name,
      que: "vuelta",
      sinpedir: march.trip.offered,
      troops: fighters(march.troops),
      why,
    };
    this.report(lender.id, now, { ...news, side: 0, user: host?.user });
    if (host) {
      this.report(host.id, now, { ...news, side: 1, user: lender.user });
    }
  }

  /** They get to the town they came to defend, if it is still of the same
   * person. */
  private lodge(
    player: Player,
    march: March,
    target: Town | undefined,
    now: number
  ) {
    const host = this.player(target?.owner ?? null);
    const { gift } = march.trip;
    const { food = 0, offered: isOffered } = march.trip;
    const mayHelp = host && this.helps(player, host, target?.id);
    if (!(target && host) || host.id !== gift || !mayHelp) {
      this.report(player.id, now, {
        kind: "auxilio",
        place: march.name,
        que: "vuelta",
        sinpedir: isOffered,
        troops: march.troops,
        why: "pueblo",
      });
      this.goHome(player, march, march.troops, march.loot, now);
      return;
    }
    this.settle(target, now);
    const troops = fighters(march.troops);
    // The town they left may be of somebody else by now.
    const origin = this.homeFor(player, march.origin);
    if (origin) {
      this.tend(origin.id, now);
    }
    const spare = this.reformed(now) !== undefined && spareFood(march.trip);
    if (origin && spare) {
      this.turnBack(
        player,
        { ...march, ...spare, hero: 0, troops: army([]), origin: origin.id },
        now
      );
    }
    const until = this.lent.lodge({
      food: isOffered ? food : null,
      origin: origin?.id ?? march.origin,
      owner: player.id,
      road:
        ((march.arrive - march.depart) * this.haste) /
        HOUR /
        (march.trip.mud ?? 1),
      since: now,
      town: target.id,
      troops,
    });
    const news = {
      kind: "auxilio" as const,
      place: target.name,
      que: "llegada",
      sinpedir: isOffered,
      troops,
      until,
    };
    this.report(player.id, now, { ...news, side: 0, user: host?.user });
    this.report(target.owner ?? "", now, {
      ...news,
      side: 1,
      user: player.user,
    });
  }

  /** Sees if they still have what to eat and who pays them. While they fight
   * nobody leaves. */
  private lodging(id: number, now: number) {
    const guest = this.lent.find(id);
    const town = guest && this.town(guest.town);
    if (!(guest && town)) {
      this.lent.leave(id);
      return;
    }
    const [fight] = this.rows<{ until: number }>(
      "SELECT until FROM battle WHERE town=? AND since>0",
      town.id
    );
    if (fight) {
      this.lent.keep({ ...guest, due: Math.max(now, fight.until) + 1000 });
      return;
    }
    const beat = HOUR / this.haste;
    const { rates } = this.live(town, now);
    const why = this.reasonToLeave(guest, town, rates, now);
    if (why) {
      this.dislodge(guest, why, now);
      return;
    }
    const lasts =
      rates[0] < 0 && !offered(guest) ? (town.res[0] / -rates[0]) * beat : beat;
    const next = Math.ceil(now + Math.max(1, Math.min(beat, lasts)));
    this.lent.keep({
      ...guest,
      due: offered(guest) ? Math.min(guest.until, next) : next,
    });
  }

  /** The same as settle, and tells what comes in and goes out by the hour. */
  private live(town: Town, now: number) {
    const before = town.res;
    const life = this.grow(town, now);
    this.keep(town, before, life, now);
    return life;
  }

  private reasonToLeave(
    guest: Guest,
    town: Town,
    rates: number[],
    now: number
  ): undefined | Why {
    const dismissed = this.embassy.pacts.dismissed(guest.id);
    if (dismissed) {
      return dismissed;
    }
    const lender = this.player(guest.owner);
    const host = this.player(town.owner);
    if (!(lender && host && this.helps(lender, host, town.id))) {
      return "bando";
    }
    if (offered(guest)) {
      const isCalled = this.sieges.isCalled(town.id, guest.owner);
      if (!(isCalled || this.volunteers.isOpen(town.owner))) {
        return "tranquera";
      }
      if (now >= guest.until) {
        return "viveres";
      }
    } else if (rates[0] < 0 && town.res[0] < 1) {
      return "comida";
    }
    if (this.sieges.isBesieged(town.id)) {
      // They came to hold out with them, and nobody leaves in the middle.
      return;
    }
    const home = this.town(guest.origin);
    if (lender && home?.owner === lender.id) {
      const { calm, rates: chest } = this.live(home, now);
      const patient = Math.max(calm, lender.shield) > now;
      if (!patient && chest[GOLD] < 0 && home.res[GOLD] < 1) {
        return "sueldo";
      }
    }
    return;
  }

  /** They go back to their own, and both sides know why. */
  private dislodge(guest: Guest, why: Why, now: number) {
    const lender = this.player(guest.owner);
    const town = this.town(guest.town);
    if (town) {
      this.settle(town, now);
    }
    this.tend(guest.origin, now);
    this.lent.leave(guest.id);
    this.embassy.pacts.dismiss(guest.id);
    if (!(lender && town)) {
      return;
    }
    const { origin, troops } = guest;
    const { name: place, x, y } = town;
    // They go home with what they have left, however little it is.
    const trip = offered(guest)
      ? { food: rest(guest, now, this.haste), offered: true }
      : undefined;
    this.goHome(
      lender,
      { hero: 0, origin, trip, x, y },
      army(troops),
      nothing(),
      now
    );
    const host = this.player(town.owner);
    const news = {
      kind: "auxilio" as const,
      place,
      que: "vuelta",
      sinpedir: offered(guest) || undefined,
      troops,
      why,
    };
    this.report(lender.id, now, { ...news, side: 0, user: host?.user });
    if (host && why !== "pueblo") {
      this.report(host.id, now, { ...news, side: 1, user: lender.user });
    }
  }

  /** Whoever lent them calls them back, or whoever has them sends them home. */
  private giveBackGuests(
    player: Player,
    order: Record<string, unknown>,
    now: number
  ) {
    // Pages from before lost which ones on the way here. They load again.
    if (order.prestada === undefined && order.march === undefined) {
      outdated();
    }
    if (order.march !== undefined) {
      this.turnAwayGuests(player, order.march, now);
      return;
    }
    const guest = this.lent.find(order.prestada);
    const town = guest && this.town(guest.town);
    if (
      !(guest && town) ||
      (guest.owner !== player.id && town.owner !== player.id)
    ) {
      return refuse("Esa tropa ya no está ahí.");
    }
    if (this.fighting(town.id)) {
      refuse("Están peleando. Esperá a que termine la batalla.");
    }
    const isHost = guest.owner !== player.id;
    if (isHost && offered(guest)) {
      this.volunteers.jot(guest.owner, town, true, now);
    }
    this.dislodge(guest, isHost ? "rechazo" : "volver", now);
  }

  /** The same, before they get there. Whoever sent them has their own order to
   * call them back. */
  private turnAwayGuests(player: Player, id: unknown, now: number) {
    const march = this.marches().get(id as number);
    const town = march && this.townAt(march.x, march.y);
    if (
      !(march && town && isLent(march)) ||
      march.trip.gift !== player.id ||
      town.owner !== player.id
    ) {
      return refuse("Esa tropa ya no viene.");
    }
    if (march.trip.offered) {
      this.volunteers.jot(march.owner, town, true, now);
    }
    this.turnRound(march, "rechazo", now);
  }

  /** What a battle cost to those who were there for a friend. Their wounded are
   * nursed in the town they came from, and the horses of their dead that were
   * not lost go there too. */
  private mournGuests(
    battle: Battle,
    town: Town | undefined,
    {
      hurt: ours,
      others,
      outcome,
      riders: nursed,
    }: { hurt: number; others: Troops[]; outcome: Outcome; riders: number },
    now: number
  ) {
    const { aids } = battle.trip;
    // How many of them there were and how many are left, for their host, and
    // the wounded and the riders among them together with the rest.
    const all = {
      horses: 0,
      hurt: ours,
      lent: aids && [count(together(aids)), sum(others.map(count))],
      riders: nursed,
      /** Those of theirs that were left on the field. */
      rifles: 0,
    };
    for (const [n, aid] of (aids ?? []).entries()) {
      const guest = this.lent.find(aid.id);
      const lender = this.player(aid.owner);
      if (!(guest && lender && town)) {
        continue;
      }
      const left = others[n];
      const fell = less(aid.troops, left);
      this.tend(guest.origin, now);
      const troops = less(guest.troops, fell);
      if (count(troops)) {
        this.lent.thin(guest, troops, now);
      } else {
        this.lent.leave(guest.id);
      }
      const { x, y } = town;
      const { origin } = guest;
      const { hurt, loose, saved } = this.carry(
        lender,
        { origin, trip: battle.trip, x, y },
        fell,
        !outcome.won,
        now
      );
      const horses = outcome.won ? 0 : caught(herded(fell) - herded(saved));
      const home = horses && this.homeFor(lender, origin);
      if (home) {
        bringHerd(home, { horses });
        this.store(home);
        all.horses += horses;
      }
      all.hurt += (hurt?.n ?? 0) + (loose?.n ?? 0);
      all.riders += herded(saved);
      const rifles = Math.max(0, firearms(fell) - firearms(saved));
      all.rifles += rifles;
      // Their own smithy mends them, unless nobody was left to pick them up.
      const fixed =
        this.reformed(now) === undefined || town.owner !== battle.foeowner
          ? 0
          : this.mend(this.town(origin), lender, rifles);
      this.report(lender.id, now, {
        arms: fixed ? { mended: fixed, seized: 0 } : undefined,
        horses: horses || undefined,
        hurt,
        juntan: loose,
        kind: "auxilio",
        left,
        place: town.name,
        que: "batalla",
        sinpedir: offered(guest) || undefined,
        troops: aid.troops,
        user: this.player(battle.foeowner)?.user,
        won: !outcome.won,
      });
    }
    return all;
  }

  /** A city was taken. Whoever was helping to defend it goes home, and those
   * who had left it to help others go back to another town of their owner. */
  private evict({ foeowner }: Battle, town: Town, now: number) {
    for (const guest of this.lent.in(town.id)) {
      this.dislodge(guest, "pueblo", now);
    }
    const chief = this.player(foeowner);
    if (this.allies.camped(foeowner, town.id)) {
      this.partWays(foeowner, "pueblo", now, town);
    }
    const refuge = chief && this.townsOf(chief.id)[0];
    if (refuge) {
      this.settle(refuge, now);
      for (const guest of this.lent.from(town.id, chief.id)) {
        this.lent.keep({ ...guest, origin: refuge.id });
      }
    }
  }

  /** Who has soldiers of whom. Neither sees more of the map for that. */
  private quarters(id: string, towns: Town[], now: number) {
    const lent = this.lent.of(id).flatMap((guest) => {
      const town = this.town(guest.town);
      return town ? [{ guest, town, user: town.owner }] : [];
    });
    const here = towns.flatMap((town) =>
      this.lent.in(town.id).map((guest) => ({ guest, town, user: guest.owner }))
    );
    const show = (list: typeof lent) =>
      list.map(({ guest, town, user }) => ({
        busy: this.fighting(town.id),
        id: guest.id,
        origin: guest.owner === id ? guest.origin : undefined,
        place: town.name,
        sinpedir: offered(guest) || undefined,
        town: town.id,
        troops: guest.troops,
        user: this.player(user)?.user ?? "",
        ...(offered(guest) && {
          // Until when all of them can still get home alive.
          salvo: safeUntil(guest, this.haste),
          until: guest.until,
          viveres: Math.floor(rest(guest, now, this.haste)),
        }),
        x: town.x,
        y: town.y,
      }));
    return {
      abierta: this.volunteers.isOpen(id),
      aca: show(here),
      afuera: show(lent),
    };
  }

  // Riders of an ally ---------------------------------------------------------

  /** Those who are in a town set out with an army. They never go alone against
   * anybody, nor stay in a post. */
  private escort(
    player: Player,
    town: Town,
    { kind, x, y }: Record<string, unknown>,
    troops: Army
  ) {
    const riders = this.allies.camped(player.id, town.id);
    if (!riders) {
      return refuse(`En ${town.name} no hay auxiliares.`);
    }
    if (this.fighting(town.id)) {
      refuse("Los auxiliares están peleando. Esperá a que termine la batalla.");
    }
    const { n } = riders;
    const least = rule(403, n);
    if (kind === "ataque" && count(fighters(troops)) < least) {
      refuse(
        `Los auxiliares no van solos: mandá al menos ${least} soldados tuyos.`
      );
    }
    if (kind === "refuerzo" && this.postAt(x as number, y as number)) {
      refuse("Los auxiliares no se quedan de guardia en un puesto.");
    }
    return n;
  }

  /** Those who defend the town where they are, unless it is against their own
   * or against friends of theirs. */
  private standBy({ owner }: Battle, town: Town) {
    const riders = this.allies.camped(town.owner, town.id);
    const people = nationOf(owner);
    if (riders && !(people && kin(riders.nation, people.nation))) {
      return this.allies.ready(town.owner, riders.n);
    }
  }

  /** What a battle did to the riders of both sides. */
  private muchObliged(battle: Battle, outcome: Outcome, now: number) {
    const { allied = 0, foeallied } = battle.trip;
    if (!(allied || foeallied)) {
      return;
    }
    const alone = !(count(outcome.left) + Number(outcome.hero));
    const [left, theirs] = outcome.allied;
    const mine = this.bidFarewell(battle.owner, [allied, left], alone, now);
    battle.trip.allied = mine && !mine.away ? mine.left : undefined;
    const men = [foeallied?.n ?? 0, theirs] as [number, number];
    return [mine, this.bidFarewell(battle.foeowner, men, false, now)];
  }

  /** Their nation minds its dead. When half of those who came have fallen the
   * rest go back to their land, and also if nobody is left to go home with. */
  private bidFarewell(
    owner: string | null,
    [n, alive]: [number, number],
    alone: boolean,
    now: number
  ) {
    const riders = this.allies.of(owner);
    const player = this.player(owner);
    if (!(riders && player && n)) {
      return;
    }
    const { came, nation } = riders;
    const left = Math.min(n, alive);
    if (left < n) {
      this.peoples.mourned(this.whoIs(player), nation, n - left, now);
    }
    const rest = riders.n - n + left;
    const away = alone || rest <= rule(401, came);
    if (away) {
      this.allies.forget(player.id);
      this.note("auxiliares:vuelta:bajas", now);
    } else {
      this.allies.keep({ ...riders, n: rest });
    }
    return { away, left, n, nation };
  }

  /** From time to time they think again whether to stay. */
  private reconsider(owner: string, now: number) {
    const riders = this.allies.of(owner);
    const town = riders && this.town(riders.town);
    if (!riders) {
      return;
    }
    if (!town || town.owner !== owner) {
      this.partWays(owner, "pueblo", now);
      return;
    }
    const [fight] = this.rows<{ until: number }>(
      "SELECT until FROM battle WHERE town=? AND since>0",
      town.id
    );
    if (fight) {
      const due = Math.max(now, fight.until) + 1000;
      this.allies.keep({ ...riders, due });
      return;
    }
    const { rates } = this.live(town, now);
    const until = this.peoples.treatyEnd(owner, riders.nation);
    if (until <= now) {
      this.partWays(owner, "tratado", now, town);
      return;
    }
    if (rates[0] < 0 && town.res[0] < 1) {
      this.partWays(owner, "comida", now, town);
      return;
    }
    const beat = HOUR / this.haste;
    const lasts = rates[0] < 0 ? (town.res[0] / -rates[0]) * beat : beat;
    const next = Math.ceil(now + Math.max(1, Math.min(beat, lasts)));
    this.allies.keep({ ...riders, due: Math.min(until, next) });
  }

  /** They go back to their land. Those who are fighting or on the road finish
   * first, and go as soon as they get to a town. */
  private partWays(
    owner: string | null,
    why: Farewell,
    now: number,
    from?: Town
  ) {
    const riders: Riders | undefined = this.allies.of(owner);
    const town = from ?? (riders?.town ? this.town(riders.town) : undefined);
    const engaged = !town || this.fighting(town.id);
    if (!riders || (why === "roto" && engaged)) {
      return;
    }
    if (town) {
      this.settle(town, now);
    }
    const { n, nation } = riders;
    this.allies.forget(riders.owner);
    this.report(riders.owner, now, {
      kind: "auxiliares",
      n,
      nation,
      place: town?.name,
      why,
    });
    this.note(`auxiliares:vuelta:${why}`, now);
  }

  /** Whoever called them sends them home with their thanks. */
  private farewell(player: Player, now: number) {
    const riders = this.allies.of(player.id);
    if (!riders?.town) {
      return refuse("Tus auxiliares no están en ningún pueblo.");
    }
    if (this.fighting(riders.town)) {
      refuse("Están peleando. Esperá a que termine la batalla.");
    }
    this.partWays(player.id, "volver", now);
  }

  // Artillery -----------------------------------------------------------------

  /** Guns that the parks of somebody can look after, and those there are. */
  private parks(owner: string) {
    const towns = this.townsOf(owner);
    const guns = (list: { troops: number[] }[]) =>
      sum(list.map(({ troops }) => troops[GUNS]));
    const fights = this.rows<Battle>(
      "SELECT * FROM battle WHERE owner=?1 OR foeowner=?1",
      owner
    );
    return {
      guns:
        guns(towns) +
        guns(this.marchesOf(owner)) +
        guns(this.sieges.book.campsOf(owner)) +
        guns(fights.filter((b) => b.owner === owner)) +
        sum(
          fights.map((b) => (b.foeowner === owner ? (b.trip.guns ?? 0) : 0))
        ) +
        sum(towns.flatMap((t) => this.jobs(t.id, "pieza").map((j) => j.qty))),
      room: sum(
        towns.map((t) => rule(310, t.levels[PARK]) + giftOf(t, WORK.guns))
      ),
    };
  }

  /** A gun with its carriage and the men who serve it. */
  private cast(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const { count } = order;
    const level = town.levels[PARK];
    if (!(natural(count, 50) && count)) {
      return refuse("Elegí cuántos.");
    }
    if (!level) {
      refuse("Necesitás un parque de artillería.");
    }
    const { guns, room } = this.parks(player.id);
    if (guns + count > room) {
      refuse(
        `Tus parques mantienen ${room === 1 ? "un cañón" : `${room} cañones`}. Ampliá uno para tener más.`
      );
    }
    this.allow(player.id, count * rule(311), now);
    const leaving = this.enlist(town, CANNON, count * rule(311), undefined);
    this.gather(town, leaving);
    this.recruit(
      town,
      CANNON,
      goods((r) =>
        recruitPrice(CANNON, r, player.leader.faction, town, this.musters(now))
      ),
      { count, dressed: true },
      now
    );
    this.queue(town, "pieza", 0, count, rule(9, CANNON, level), now);
    this.note("canon", now);
  }

  /** The guns that an army takes along. They never go on their own. */
  private hitched(
    town: Town,
    { canones, troops, hero }: Record<string, unknown>
  ) {
    const guns = canones ?? 0;
    if (!natural(guns, 1000)) {
      return refuse("Elegí los cañones.");
    }
    if (guns > town.troops[GUNS]) {
      refuse("No tenés tantos cañones ahí.");
    }
    if (guns && !(count(troops as Troops) || hero)) {
      refuse("Los cañones no van solos. Mandá soldados con ellos.");
    }
    return guns;
  }

  /** The mules for the guns of whoever goes to a place of their own. The caller
   * stores the town. */
  private hitch(town: Town, troops: Army): Load {
    const mules = teams(troops);
    const stop = lendMules(town, mules);
    if (stop) {
      refuse(stop);
    }
    return { mules: mules || undefined };
  }

  /** Whether guns may go against a town, which has to be more than a few huts. */
  private isWorthy(guns: number, target: Town | undefined) {
    return !(
      guns &&
      target?.owner &&
      !target.city &&
      rule(314, target.levels[HOME]) === 0
    );
  }

  private worthy(guns: number, target: Town | undefined) {
    if (!this.isWorthy(guns, target)) {
      refuse("Ese pueblo recién empieza. Contra él no se llevan cañones.");
    }
  }

  /** The guns of whoever defended stay where they were. */
  private haulOff(town: Town, guns: number) {
    if (guns && town.owner) {
      town.troops[GUNS] += guns;
      this.store(town);
    }
  }

  /** There is no place for them in a post, so they go to its town. */
  private sendGuns(post: Post, guns: number, now: number) {
    const chief = guns ? this.player(post.owner) : undefined;
    if (chief) {
      const { town: origin, x, y } = post;
      this.goHome(
        chief,
        { hero: 0, origin, x, y },
        army([], guns),
        nothing(),
        now
      );
    }
  }

  // Chasquis ------------------------------------------------------------------

  private hire(town: Town, order: Record<string, unknown>, now: number) {
    const { count } = order;
    if (!(natural(count, 20) && count)) {
      return refuse("Elegí cuántos.");
    }
    const room = rule(59, 0, town.levels[POSTA]);
    const waiting = this.jobs(town.id, "chasqui").map((j) => j.qty);
    if (!room) {
      refuse("Necesitás una posta.");
    }
    if (town.riders + sum(waiting) + count > room) {
      refuse(`Tu posta mantiene a ${room} chasquis. Ampliala para tener más.`);
    }
    this.pay(
      town,
      add(only(0, rule(59, 1) * count), only(HIDES, rule(59, 2) * count))
    );
    this.queue(town, "chasqui", 0, count, rule(59, 3), now);
    this.note("chasqui", now);
  }

  /** Somebody rides to have a look, once or every few hours, and comes back. */
  private ride(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const { x, y } = order;
    if (!(natural(x, rule(23, 0) - 1) && natural(y, rule(23, 1) - 1))) {
      return refuse("Elegí adónde mandarlo.");
    }
    if (!province(x, y) || (x === town.x && y === town.y)) {
      refuse("Ahí no hay nada que ver.");
    }
    if (Math.hypot(x - town.x, y - town.y) > rule(59, 5)) {
      refuse("Queda demasiado lejos para un chasqui.");
    }
    const mine = this.marchesOf(player.id).filter((m) => m.kind === "chasqui");
    if (mine.some((m) => m.x === x && m.y === y)) {
      refuse("Ya hay un chasqui en camino hacia ahí.");
    }
    const aim = this.aimAt(player, x, y, order, now);
    const count = aim ? this.partyOf(aim, order) : 1;
    const free = this.freeAt(player.id, town, now);
    if (free > 0 && free < count) {
      refuse(
        `En ${town.name} hay ${free === 1 ? "un solo chasqui libre" : `${free} chasquis libres`}.`
      );
    }
    if (free < count) {
      refuse(
        town.riders
          ? "Todos tus chasquis están en camino."
          : `En ${town.name} no hay chasquis. Se entrenan en la posta.`
      );
    }
    if (aim) {
      this.glances.sent(player.id, aim.who, now);
      this.note(`mirada:${aim.manner}`, now);
    }
    // Whoever rides again and again only looks from the road.
    const mail = !aim && order.correo === true;
    this.gallopTo(player, town, { x, y }, mail, now, { aim, count });
  }

  /** Chasquis of a town who can leave now. */
  private freeAt(id: string, town: Town, now: number) {
    const away = sum(
      this.marchesOf(id)
        .filter((m) => m.origin === town.id)
        .map(ridersIn)
    );
    const towns = this.townsOf(id);
    return Math.min(
      town.riders - away,
      this.freeRiders(id, this.mind(id, now), towns, now)
    );
  }

  /** What an order asks a chasqui to do in the town of somebody else, going by
   * what whoever gives it knows. The rest is found out there. */
  private aimAt(
    player: Player,
    x: number,
    y: number,
    { modo }: Record<string, unknown>,
    now: number
  ): Aim | undefined {
    if (modo === undefined) {
      return;
    }
    const manner = MANNERS.find((m) => m === modo);
    const live = this.spot(player, x, y, now) === "live";
    const what = live
      ? this.atlas(now).towns.find(
          ({ place }) => place[1] === x && place[2] === y
        )?.place
      : this.mind(player.id, now).towns[cellOf(x, y)]?.what;
    const [known] = what?.[6]
      ? this.rows<Player>("SELECT * FROM player WHERE user=?", what[6])
      : [];
    if (!(manner && known)) {
      return refuse("Ahí no conocés a nadie. Mandá a mirar primero.");
    }
    if (known.id === player.id) {
      refuse("Ese asentamiento es tuyo.");
    }
    const kin = this.isKin(player, known, now);
    if (manner === "visitar") {
      if (!this.glances.receives(known.id, player.id, kin)) {
        refuse(`${known.user} no recibe visitas.`);
      }
    } else if (kin) {
      refuse(
        this.embassy.pacts.forbids("espiar", player, known) ||
          `${known.user} está de tu lado. Mandale una visita.`
      );
    } else if (player.shield > now) {
      refuse("Mientras tengas protección no podés espiar a nadie.");
    } else if (live && known.shield > now) {
      refuse(`${known.user} recién empieza. Todavía no se lo puede espiar.`);
    }
    if (this.glances.since(player.id, known.id) > now) {
      refuse(`Hace poco mandaste a alguien con ${known.user}. Esperá un rato.`);
    }
    return { manner, who: known.id };
  }

  /** How many go. A guest needs no company. */
  private partyOf({ manner }: Aim, { cuantos = 1 }: Record<string, unknown>) {
    if (manner === "visitar") {
      return 1;
    }
    return natural(cuantos, rule(441, 0)) && cuantos
      ? cuantos
      : refuse(`Pueden ir de 1 a ${rule(441, 0)} chasquis.`);
  }

  /** Who may send a chasqui to see the towns of somebody. */
  private welcome(id: string, order: Record<string, unknown>) {
    const names = Array.isArray(order.salvo) ? order.salvo : [];
    if (names.length > DEALS) {
      refuse(`Podés anotar hasta ${DEALS} personas.`);
    }
    const guests = names.map((name) => {
      const [guest] = this.rows<{ id: string }>(
        "SELECT id FROM player WHERE user=? COLLATE NOCASE",
        typeof name === "string" ? name.trim() : ""
      );
      return guest?.id ?? refuse("No conocemos a nadie con ese nombre.");
    });
    this.glances.open(id, order.aliados !== false, guests);
  }

  /** Some chasquis got to where they were going to look. What they saw stays
   * with them until they are home. */
  private glance(march: March, aim: Aim, now: number) {
    const { aim: _, ...trip } = march.trip;
    const { id, x, y } = march;
    const [host, guest] = [this.player(aim.who), this.player(march.owner)];
    const place = this.townAt(x, y);
    const picture: Picture =
      host && guest && place?.owner === host.id
        ? this.peek(march, aim, this.settle(place, now), host, guest, now)
        : { why: "nadie" };
    const near = this.townsOf(march.owner);
    const label = this.gazetteer(guest, near, now).label(x, y);
    march.trip = {
      ...trip,
      picture: {
        ...picture,
        ...aim,
        at: now,
        place: label,
        user: host?.user ?? "",
      },
    };
    this.sql.exec(
      "UPDATE march SET trip=? WHERE id=?",
      JSON.stringify(march.trip),
      id
    );
    this.track(id);
  }

  /** Whether somebody is on the side of somebody else. Those who only agreed not
   * to fight for some days are not. */
  private isKin(a: Player, b: Player, now: number) {
    return !["", "tregua"].includes(this.bond(a, b, now));
  }

  /** What they get to see, and what the owner hears about it. */
  private peek(
    march: March,
    { manner }: Aim,
    town: Town,
    host: Player,
    guest: Player,
    now: number
  ): Picture {
    const tell = (kind: "intruso" | "visitante") =>
      this.report(host.id, now, { kind, place: town.name, user: guest.user });
    if (manner === "visitar") {
      const kin = this.isKin(guest, host, now);
      if (!this.glances.receives(host.id, guest.id, kin)) {
        return { why: "cerrado" };
      }
      tell("visitante");
      return visitTo(town);
    }
    if (host.shield > now) {
      return { why: "protegido" };
    }
    if (this.embassy.pacts.have(guest.id, host.id)) {
      // They signed it while the spy was on his way.
      return { why: "pacto" };
    }
    const picture = spyOn(
      town,
      this.guard(town),
      ridersIn(march),
      Math.random()
    );
    if (picture.why) {
      tell("intruso");
      return picture;
    }
    const pactos = this.embassy.pacts
      .overheard(host.id, Math.random)
      .flatMap((who) => this.player(who)?.user ?? []);
    return pactos.length ? { ...picture, pactos } : picture;
  }

  /** Everybody in arms who is in a town at this moment, whoever sent them. */
  private guard({ id, owner, troops }: Town) {
    const [lancers, rifles, horse] = troops;
    return (
      lancers +
      rifles +
      horse +
      sum(this.lent.in(id).map((g) => count(g.troops))) +
      (this.allies.camped(owner, id)?.n ?? 0)
    );
  }

  private gallopTo(
    player: Player,
    town: Town,
    { x, y }: { x: number; y: number },
    mail: boolean,
    now: number,
    {
      aim,
      bid,
      carta,
      count = 1,
    }: { aim?: Aim; bid?: Bid; carta?: Letter; count?: number } = {}
  ) {
    const { cost, route } = this.lookFor([town.x, town.y], [x, y]);
    this.depart(
      {
        fx: town.x,
        fy: town.y,
        hero: 0,
        kind: "chasqui",
        loot: nothing(),
        name: "",
        origin: town.id,
        owner: player.id,
        play: 0,
        // A neighbour who rides for them is none of their chasquis.
        trip: { riders: count === 1 ? undefined : count },
        troops: army([]),
        x,
        y,
      },
      0,
      now,
      {
        aim,
        bid,
        carta,
        lasts: 2 * this.gallop(player, cost, now),
        mail: mail || undefined,
        route: roundTrip(route),
      }
    );
  }

  /** What a chasqui saw that nobody at home knew. Those who went to a town of
   * somebody else have a report about it, and those who left on their own only
   * change the map. */
  private findings(march: March, now: number): Finding[] {
    const { aim, picture } = march.trip;
    if (march.kind !== "chasqui" || aim || picture) {
      return [];
    }
    const mind = this.mind(march.owner, now);
    return findings(
      mind,
      mind.news.filter((n) => n.with === march.id),
      this.eyes(march.owner),
      { far: rule(53, 3), missions: this.church.missions }
    );
  }

  /** Tells it in one short report, if there is anything. */
  private unfold(
    player: Player,
    { fx, fy, trip, x, y }: March,
    found: Finding[],
    now: number
  ) {
    if (!found.length) {
      return;
    }
    const { label } = this.gazetteer(player, this.townsOf(player.id), now);
    const early = x === fx && y === fy;
    this.report(player.id, now, {
      kind: "hallazgo",
      lista: found.slice(0, FOUND),
      mas: Math.max(0, found.length - FOUND) || undefined,
      orden: trip.bid ? true : undefined,
      place: early || trip.bid ? undefined : label(x, y),
      vuelta: early || undefined,
    });
    this.sql.exec(
      "DELETE FROM report WHERE owner=?1 AND json_extract(data,'$.kind')='hallazgo' AND id NOT IN (SELECT id FROM report WHERE owner=?1 AND json_extract(data,'$.kind')='hallazgo' ORDER BY id DESC LIMIT ?2)",
      player.id,
      FOUND
    );
  }

  /** He is back with what he saw. If it is a regular run, he rests first. */
  private dismount(
    player: Player,
    march: March,
    found: Finding[],
    now: number
  ) {
    const mission = this.pilgrim(player, march, now);
    this.unfold(
      player,
      march,
      // The visit has a report of its own.
      found.filter((f) => !(f.what === "mision" && f.id === mission)),
      now
    );
    if (march.trip.picture) {
      const { at: when, who: _, ...picture } = march.trip.picture;
      this.report(player.id, now, {
        ...picture,
        kind: "mirada",
        n: ridersIn(march),
        when,
        x: march.x,
        y: march.y,
      });
    }
    const town = this.town(march.origin);
    if (!(march.trip.mail && town?.owner === player.id && town.riders)) {
      return;
    }
    const every = (rule(59, 4) * HOUR) / this.haste;
    this.gallopTo(
      player,
      town,
      march,
      true,
      Math.max(now, Math.round(march.depart + every))
    );
  }

  /** Whether a new order on the way makes sense for somebody. Until the revision
   * only attacks got one. */
  private heeds({ kind }: March) {
    return this.isReformed ? !FREE.has(kind) : kind === "ataque";
  }

  /** How many go by a town, from 0 to 1. Since the revision, a pass counts. */
  private bustle({ x, y }: Town) {
    return rule(this.isReformed ? 616 : 305, x, y);
  }

  /** Who gets a new order on the way, where to and by which way. Without a word
   * about the way, they keep the one they had. */
  private reorder(player: Player, order: Record<string, unknown>, now: number) {
    const { x, y } = order;
    const march = natural(order.march, 1e12)
      ? this.marches().get(order.march)
      : undefined;
    if (march?.owner !== player.id || !this.heeds(march)) {
      return refuse("Ese ejército ya llegó.");
    }
    if (!(natural(x, rule(23, 0) - 1) && natural(y, rule(23, 1) - 1))) {
      return refuse("Elegí un destino.");
    }
    const choice = order.ruta === undefined ? undefined : readWay(order);
    const asked = (order.ruta as { por?: unknown } | undefined)?.por;
    if (Array.isArray(asked) && asked.length > rule(606)) {
      refuse(`Pueden pasar por ${rule(606)} lugares como mucho.`);
    }
    const isSame = march.x === x && march.y === y;
    if (!isSame && march.kind !== "ataque") {
      refuse("A ellos solo les podés cambiar el camino.");
    }
    if (!isSame && march.trip.cerco) {
      refuse("Esa tropa va a un sitio. Hacela volver y mandala de nuevo.");
    }
    if (isSame && !choice) {
      refuse("Ya van para ahí.");
    }
    if (march.trip.word) {
      refuse("Ya hay un chasqui en camino con otra orden.");
    }
    const via = choice?.way?.via ?? [];
    if (this.passed(march, via, now).length) {
      refuse("Ese lugar ya lo dejaron atrás.");
    }
    return { chosen: choice ? { way: choice.way ?? {} } : {}, march, x, y };
  }

  /** The places of a new order that somebody will have left behind by some
   * moment. Those that they had been told before do not matter any more. */
  private passed(march: March, via: Spot[], at: number) {
    const before = new Set(march.trip.way?.via?.map(String));
    return via.filter(
      (spot) => !(before.has(String(spot)) || ahead(march, [spot], at).length)
    );
  }

  /** Sends a chasqui after an army, to tell it to attack another place. Or after
   * anybody, to tell them to take another way. */
  private divert(player: Player, order: Record<string, unknown>, now: number) {
    const { chosen, march, x, y } = this.reorder(player, order, now);
    const { hero, troops } = march;
    if (march.kind === "ataque" && !march.trip.cerco) {
      if (order.traicion === true) {
        this.betray(player, x, y, now);
      }
      this.aim(player, "ataque", { hero: hero > 0, troops, x, y }, now);
    }
    const towns = this.townsOf(player.id).filter(
      (t) =>
        t.riders > sum(this.departed(t.id).map(ridersIn)) &&
        !this.sieges.isShut(t.id)
    );
    if (
      !towns.length ||
      this.freeRiders(
        player.id,
        this.mind(player.id, now),
        this.townsOf(player.id),
        now
      ) < 1
    ) {
      refuse("No tenés un chasqui libre para avisarles.");
    }
    const here = whereabouts(march, now);
    const [town] = towns.sort(
      (a, b) =>
        Math.hypot(a.x - here.x, a.y - here.y) -
        Math.hypot(b.x - here.x, b.y - here.y)
    );
    const spot = this.overtake(player, march, town, now);
    if (!spot) {
      return refuse("Ningún chasqui los alcanza antes de que lleguen.");
    }
    if (this.passed(march, chosen.way?.via ?? [], spot.at).length) {
      refuse("Cuando los alcance el chasqui, ese lugar ya va a quedar atrás.");
    }
    const goal = { ...march, trip: { ...march.trip, ...chosen }, x, y };
    const way = this.lookFor(
      [spot.x, spot.y],
      [x, y],
      this.voyage(goal, spot.at)
    );
    if (!this.reaches(march, goal, spot.at, way.cost)) {
      refuse(
        march.trip.light
          ? "Salieron con lo puesto. No les alcanza la comida para ir hasta ahí y volver."
          : "No les alcanza la comida para ir hasta ahí y volver."
      );
    }
    this.gallopTo(player, town, spot, false, now, {
      bid: { march: march.id, ...chosen, x, y },
    });
    const isElsewhere = x !== march.x || y !== march.y;
    const since = this.isReformed && isElsewhere ? now : undefined;
    const trip = {
      ...march.trip,
      word: { at: spot.at, ...chosen, since, x, y },
    };
    this.sql.exec(
      "UPDATE march SET trip=? WHERE id=?",
      JSON.stringify(trip),
      march.id
    );
    this.track(march.id);
  }

  /** The first place of their way where a chasqui gets before them. */
  private overtake(player: Player, march: March, town: Town, now: number) {
    const reach = (part: number) => {
      const at = Math.round(now + (march.arrive - now) * part);
      const { x, y } = whereabouts(march, at);
      const cell: [number, number] = [Math.round(x), Math.round(y)];
      const { cost } = this.lookFor([town.x, town.y], cell);
      return now + this.gallop(player, cost, now) <= at
        ? { at, x: cell[0], y: cell[1] }
        : undefined;
    };
    let [low, high] = [0, 0.97];
    let best = reach(high);
    for (let n = 0; best && n < 7; n++) {
      const middle = (low + high) / 2;
      const found = reach(middle);
      if (found) {
        best = found;
        high = middle;
      } else {
        low = middle;
      }
    }
    return best;
  }

  /** The chasqui found them, and they turn towards the new place. Or some
   * chasquis got to the town they went to look at. */
  private turn(id: number, now: number) {
    const march = this.marches().get(id);
    if (march?.trip.aim) {
      this.glance(march, march.trip.aim, now);
      return;
    }
    if (march?.trip.carta) {
      this.handOver(march, march.trip.carta, now);
      return;
    }
    if (!march?.trip.word) {
      return;
    }
    this.recount(march, now);
    const { word, wait: _, ...before } = march.trip;
    const trip = {
      ...before,
      since: word?.since ?? before.since,
      way: word?.way ?? before.way,
    };
    const { x, y } = whereabouts(march, now);
    const goal = {
      ...march,
      trip,
      x: word?.x ?? march.x,
      y: word?.y ?? march.y,
    };
    const { cost, route } = this.lookFor(
      [Math.round(x), Math.round(y)],
      [goal.x, goal.y],
      this.voyage(goal, now)
    );
    if (!(trip.light || this.reaches(march, goal, now, cost))) {
      this.retreat(march, now);
      return;
    }
    // Whoever left in the mud is still in it, wherever they are sent.
    const lasts = Math.max(1000, cost * (trip.pace ?? 0) * (trip.mud ?? 1));
    const next = onwards(march, now, route, lasts);
    const told = trip.told && Math.round(next.recast(trip.told));
    this.sql.exec(
      "UPDATE march SET x=?, y=?, arrive=?, trip=? WHERE id=?",
      goal.x,
      goal.y,
      next.arrive,
      JSON.stringify({
        ...trip,
        changedRoad: this.reformed(now) === undefined ? undefined : now,
        deals: this.agreed({ ...goal, trip }, route),
        route: next.route,
        told,
      }),
      id
    );
    this.track(id);
    this.alert(id);
  }

  /** The new way turned out to be longer than what they can eat. */
  private retreat(march: March, now: number) {
    const player = this.player(march.owner);
    this.untrack(march.id, now);
    if (player) {
      this.report(player.id, now, { kind: "sinviveres", place: march.name });
      const next = this.giveUp(player, march, now);
      this.unload(player.id, march.id, now, next);
    }
  }

  /** A chasqui is called back, or stops doing his run. */
  private whistle(march: March, now: number) {
    const { arrive, depart, fx, fy, owner, trip, x, y } = march;
    // Whoever has an order may find the army still at the gates.
    if (x === fx && y === fy && !trip.bid) {
      refuse("Ya está volviendo.");
    }
    if (now >= (arrive + depart) / 2) {
      if (!trip.mail) {
        refuse("Ya está volviendo.");
      }
      // He finishes this trip and it is the last one.
      march.trip = { ...trip, mail: undefined };
      this.sql.exec(
        "UPDATE march SET trip=? WHERE id=?",
        JSON.stringify(march.trip),
        march.id
      );
      this.track(march.id);
      return;
    }
    this.cancelErrand(march);
    this.recount(march, now);
    this.untrack(march.id, now);
    if (now <= depart) {
      this.unload(owner, march.id, now);
      return;
    }
    const next = this.depart({ ...march, x: march.fx, y: march.fy }, 0, now, {
      ...backwards(march, now),
    });
    this.unload(owner, march.id, now, next);
  }

  private cancelErrand(m: March) {
    const { aim, carta, bid } = m.trip;
    if (aim) {
      this.glances.undo(m.owner, aim.who);
    }
    if (carta) {
      this.embassy.lost(m.owner, carta);
    }
    if (bid) {
      this.revoke(m, bid);
    }
  }

  /** An order goes back with whoever was taking it. An army waits for one at
   * most, so it is that one. */
  private revoke(
    { arrive, depart, owner }: March,
    { march, x, y }: Bid,
    block = false
  ) {
    // The first ones did not say whose they were: he gets there just in time.
    const off = ({ trip: { word } }: March) =>
      Math.abs((word?.at ?? 0) - (arrive + depart) / 2);
    const all = this.marchesOf(owner);
    // And an order that somebody else says he has is not his.
    const told = new Set(all.map(({ trip: { bid } }) => bid?.march));
    const army = march
      ? this.marches().get(march)
      : all
          .filter(({ trip: { word } }) => word?.x === x && word.y === y)
          .filter(({ id }) => !told.has(id))
          .sort((a, b) => off(a) - off(b))[0];
    if (!army?.trip.word) {
      return;
    }
    this.sql.exec(
      "UPDATE march SET trip=? WHERE id=?",
      JSON.stringify({
        ...army.trip,
        word: block ? { ...army.trip.word, blocked: true } : undefined,
      }),
      army.id
    );
    this.track(army.id);
  }

  // Mangrullos ----------------------------------------------------------------

  /** Food that a garrison goes through in an hour. */
  private appetite(troops: Troops) {
    return sum(troops.slice(0, 3).map((n, i) => n * rule(7, i + 2)));
  }

  /** Brings the provisions up to a moment. */
  private feed(post: Post, now: number) {
    const hours = (Math.max(0, now - post.at) * this.haste) / HOUR;
    if (post.kind === CAMP) {
      const { left, more } = this.veins.dig(
        post.id,
        post.food,
        post.chest,
        hours
      );
      post.food = left;
      post.chest = add(post.chest, more);
      post.at = Math.max(post.at, now);
      return post;
    }
    post.food = Math.max(0, post.food - this.appetite(post.troops) * hours);
    post.at = Math.max(post.at, now);
    return post;
  }

  /** When they run out, or some time before if there is still time to act. */
  private ration(post: Post) {
    if (post.kind === CAMP) {
      const ends = post.food / Math.max(1, this.veins.rate(post.id));
      const over = post.at + (ends / this.haste) * HOUR;
      post.due = Math.ceil(Math.min(post.warned, over));
      this.storePost(post);
      return;
    }
    const before = this.posts().get(post.id);
    if (
      post.rules &&
      before &&
      count(post.troops) > 0 &&
      !(count(before.troops) || this.isOld(post.at))
    ) {
      // Nobody was there to see those who went by while they were fighting.
      post.rules = { ...post.rules, since: post.at };
    }
    const each = this.appetite(post.troops);
    const empty = each
      ? post.at + (post.food / each / this.haste) * HOUR
      : post.at + RUIN / this.haste;
    post.due = Math.ceil(
      post.warned || !each
        ? empty
        : Math.max(post.at, empty - HUNGER / this.haste)
    );
    this.storePost(post);
  }

  /** Whoever it depends on, or the first town left. */
  private base(post: Post) {
    const town = this.town(post.town);
    return town?.owner === post.owner ? town : this.townsOf(post.owner)[0];
  }

  private limit(kind: number, towns: Town[]) {
    return sum(towns.map((t) => rule(56, kind, t.levels[HOME])));
  }

  /** How many of a kind they have, on their way or with somebody inside. */
  private standing(owner: string, kind: number) {
    let towns: Town[] | undefined;
    const isHome = (place: Pick<Post, "x" | "y">) => {
      towns ??= this.townsOf(owner);
      return towns.some((t) => isBeside(t, place));
    };
    // Those who hold a pass count as an outpost, unless they live next to it.
    const counts = (what: number, place: Pick<Post, "x" | "y">) =>
      what === kind || (kind === OUTPOST && what === GUARD && !isHome(place));
    return (
      this.postsOf(owner).filter(
        (p) => counts(p.kind, p) && (count(p.troops) || this.besieged(p))
      ).length +
      this.marchesOf(owner).filter((m) => counts(POST_KINDS.indexOf(m.kind), m))
        .length
    );
  }

  private postOf(id: string, value: unknown) {
    const post = natural(value, 1e12) ? this.posts().get(value) : undefined;
    return post?.owner === id
      ? { ...post }
      : refuse("Ese puesto ya no es tuyo.");
  }

  private besieged(post: Post) {
    return this.rows("SELECT 1 FROM battle WHERE post=?", post.id).length > 0;
  }

  /** Whether a town can keep something on the map, far from it. */
  private affords(
    player: Player,
    town: Town,
    kind: number,
    { x, y }: Pick<Post, "x" | "y">
  ) {
    const like = kind === GUARD ? OUTPOST : kind;
    if (town.levels[HOME] < rule(55, kind, 2)) {
      refuse(`Necesitás la comandancia en nivel ${rule(55, kind, 2)}.`);
    }
    if (!town.levels[SHOP]) {
      refuse("Necesitás un mercado: sin carretas no hay cómo llevar víveres.");
    }
    if (
      this.standing(player.id, like) >=
      this.limit(like, this.townsOf(player.id))
    ) {
      refuse("No podés mantener otro. Subí una comandancia para tener más.");
    }
    if (Math.hypot(x - town.x, y - town.y) > rule(55, kind, 4)) {
      refuse(`Queda demasiado lejos de ${town.name} para llevarles víveres.`);
    }
  }

  /** Whether something can be raised on a cell, as far as they know. True when
   * it is their own, that somebody left empty. */
  private allows(
    player: Player,
    kind: number,
    { x, y }: Pick<Post, "x" | "y">,
    now: number
  ) {
    const ruin = this.postAt(x, y);
    const again =
      ruin?.owner === player.id && ruin.kind === kind && !count(ruin.troops);
    const known = this.spot(player, x, y, now);
    if (this.veins.at(x, y)) {
      refuse("Ahí hay un lugar rico: se manda gente a trabajarlo.");
    }
    const clear =
      again ||
      known === "" ||
      (known === "live" && this.empty(x, y)) ||
      // Whoever holds a pass can be thrown out of it.
      (kind === GUARD && !(known === "live" && this.townAt(x, y)));
    this.respect(player, this.church.at(x, y), now);
    if (!(this.firm(x, y) && clear)) {
      refuse("Ahí no hay lugar.");
    }
    if (kind === OUTPOST) {
      this.lawful(player, x, y, now);
    }
    if (kind === GUARD) {
      this.contested(player, x, y, now);
    }
    return again;
  }

  /** Soldiers, wood and provisions leave to raise something on the map. */
  private plant(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const { food, x, y } = order;
    const kind = POST_KINDS.indexOf(String(order.kind));
    if (kind < LOOKOUT) {
      return refuse("No sabemos construir eso.");
    }
    if (kind === GUARD && !this.isReformed) {
      refuse("Todavía no se puede dejar tropa en un paso.");
    }
    if (!(natural(x, rule(23, 0) - 1) && natural(y, rule(23, 1) - 1))) {
      return refuse("Elegí un lugar en el mapa.");
    }
    if (!naturals(order.troops, 3, 1e6)) {
      return refuse("Elegí la guarnición.");
    }
    if (kind === GUARD && order.traicion === true) {
      this.betray(player, ...this.keeper(player, x, y, now), now);
    }
    const troops = this.picked(town, order);
    const name = readName(order.name);
    // Whoever lives next to a pass holds it from home, and eats there.
    const close = kind === GUARD && isBeside(town, { x, y });
    if (!close) {
      this.affords(player, town, kind, { x, y });
    }
    const again = this.allows(player, kind, { x, y }, now);
    const [least, most] = [rule(55, kind, 0), rule(55, kind, 1)];
    this.spare(town, troops);
    if (count(troops) < least || count(troops) > most) {
      refuse(`Tienen que ir entre ${least} y ${most} soldados.`);
    }
    const day = Math.ceil(this.appetite(order.troops as Troops) * 24);
    const packed = close ? day : food;
    if (!natural(packed, rule(55, kind, 3)) || packed < day) {
      return refuse(
        `Mandales víveres para un día por lo menos: ${day} de alimento, y hasta ${rule(55, kind, 3)}.`
      );
    }
    const price = goods((r) => (again ? 0 : rule(54, kind, r)));
    price[0] += packed;
    if (!close) {
      this.haul(town, sum(price));
    }
    town.troops = less(town.troops, troops);
    this.pay(town, price);
    this.depart(
      {
        fx: town.x,
        fy: town.y,
        hero: 0,
        kind: POST_KINDS[kind] as Errand,
        loot: price,
        name,
        origin: town.id,
        owner: player.id,
        play: 0,
        trip: readWay(order),
        troops,
        x,
        y,
      },
      this.pace(player, troops, false, 0, town),
      now
    );
    this.note(`puesto:${POST_KINDS[kind]}`, now);
  }

  /** Whether an outpost stops those who cross by a pass. The welcome that new
   * people have is for their towns, and not for those who are there. */
  private holds(post: Post | undefined) {
    return Boolean(this.isReformed && post?.rules && passBy(post));
  }

  /** Places where the welcome of their owner does not count. */
  private isExposed(target: Town | undefined, post: Post | undefined) {
    return target ? target.city > 0 : this.holds(post);
  }

  /** Those who watch a pass already, from there or from close by. */
  private holder(x: number, y: number) {
    return this.outposts().find(
      (p) => within(x, y, p.x, p.y) && (count(p.troops) || this.besieged(p))
    );
  }

  /** Soldiers on their way to a pass that those of a post hold from close by. */
  private contenders(post: Post) {
    return (this.holds(post) ? passesBy(post) : [])
      .filter(({ x, y }) => !(x === post.x && y === post.y))
      .flatMap(({ x, y }) => this.heading(x, y))
      .filter(
        ({ kind, x, y }) =>
          kind === "guardia" && this.holder(x, y)?.id === post.id
      );
  }

  /** Whose post it is, if nobody may take it from them even while it is empty. */
  private sheltered(player: Player, post: Post | undefined, now: number) {
    const foe = post && this.player(post.owner);
    return foe && foe.id !== player.id && this.isSafe(foe, player, post, now)
      ? foe
      : undefined;
  }

  /** Where those who watch a pass are, as far as somebody knows. */
  private keeper(
    player: Player,
    x: number,
    y: number,
    now: number
  ): [number, number] {
    const held = this.holder(x, y);
    return held && this.spot(player, held.x, held.y, now) === "live"
      ? [held.x, held.y]
      : [x, y];
  }

  private isSafe(foe: Player, player: Player, post: Post, now: number) {
    return (
      (foe.shield > now && !this.holds(post)) ||
      this.bond(foe, player, now) !== ""
    );
  }

  /** Whether nobody stands on a pass without holding it, as far as somebody
   * knows: two cannot be in one place, and a guard does not fight for it. */
  private clears(player: Player, x: number, y: number, now: number) {
    const post = this.postAt(x, y);
    if (!post || post.rules || !(count(post.troops) || this.besieged(post))) {
      return;
    }
    const called = post.kind === LOOKOUT ? "mangrullo" : "campamento";
    if (post.owner === player.id) {
      refuse(
        `En ese paso está tu ${called}. Desarmalo antes de apostar una guardia.`
      );
    }
    if (this.spot(player, x, y, now) === "live") {
      refuse(
        `En ese paso hay un ${called} de ${this.player(post.owner)?.user ?? "otro caudillo"}. Atacalo antes de apostar una guardia.`
      );
    }
  }

  /** Whether soldiers can be sent to hold a pass, as far as anybody knows. */
  private contested(player: Player, x: number, y: number, now: number) {
    if (!isPass({ x, y })) {
      refuse("La tropa se aposta en un paso.");
    }
    const held = this.holder(x, y);
    if (held?.owner === player.id) {
      refuse("Ese paso ya lo tenés vos.");
    }
    this.clears(player, x, y, now);
    this.honour(player, ...this.keeper(player, x, y, now), now);
    if (held && this.spot(player, held.x, held.y, now) === "live") {
      const foe = this.player(held.owner);
      if (foe && this.isSafe(foe, player, held, now)) {
        refuse(`Ese paso ya lo tiene ${foe.user}, y no lo podés atacar.`);
      }
    }
    if (!held && this.spot(player, x, y, now) === "live") {
      const foe = this.sheltered(player, this.postAt(x, y), now);
      if (foe) {
        refuse(`Ese puesto es de ${foe.user}, y no se lo podés sacar.`);
      }
    }
    // Whoever goes to fight for it is not new any more, as in any attack.
    const foe = this.believed(player, ...this.keeper(player, x, y, now), now);
    if (foe && foe.id !== player.id && player.shield > now) {
      this.storeHero({ ...player, shield: now }, now);
    }
  }

  /** Outposts go on a road, away from each other and from where people live.
   * Those that nobody has seen are found on arrival. */
  private lawful(player: Player, x: number, y: number, now: number) {
    if (!(rule(58, x, y) || (this.isReformed && isPass({ x, y })))) {
      refuse(
        `Un puesto va sobre un camino${this.isReformed ? " o en un paso" : ""}.`
      );
    }
    if (this.cities().some(([a, b]) => reachOf(a - x, b - y) < rule(60, 4))) {
      refuse("Queda demasiado cerca de una ciudad histórica.");
    }
    if (
      this.townsOf(player.id).some(
        (t) => reachOf(t.x - x, t.y - y) < rule(60, 4)
      )
    ) {
      refuse("Queda demasiado cerca de un pueblo tuyo.");
    }
    const known = this.neighbour(player.id, x, y);
    if (known && this.spot(player, known.x, known.y, now)) {
      refuse(
        "rules" in known
          ? `Tiene que quedar a ${rule(60, 2)} leguas de otro puesto.`
          : `Tiene que quedar a ${rule(60, 3)} leguas de los pueblos ajenos.`
      );
    }
  }

  private cities() {
    return CITY_NAMES.map((_, n) => [rule(22, n + 1, 0), rule(22, n + 1, 1)]);
  }

  /** Another outpost, or a town of somebody else, too close to a place. */
  private neighbour(id: string, x: number, y: number) {
    return (
      this.outposts().find(
        (p) =>
          reachOf(p.x - x, p.y - y) < rule(60, 2) && !(p.x === x && p.y === y)
      ) ??
      this.rows<Town>(
        "SELECT * FROM town WHERE x BETWEEN ?1 AND ?2 AND y BETWEEN ?3 AND ?4",
        x - rule(60, 3) + 1,
        x + rule(60, 3) - 1,
        y - rule(60, 3) + 1,
        y + rule(60, 3) - 1
      ).find((t) => t.owner !== id)
    );
  }

  /** Land where something can stand, whoever rules it. */
  private firm(x: number, y: number) {
    return (
      province(x, y) > 0 && !rule(14, x, y) && !rule(15, x, y, this.isOld())
    );
  }

  private empty(x: number, y: number) {
    return !(this.townAt(x, y) || this.postAt(x, y));
  }

  private raise(player: Player, march: March, now: number) {
    const kind = POST_KINDS.indexOf(march.kind);
    if (kind === GUARD && this.throwOut(player, march, now)) {
      return;
    }
    const there = this.postAt(march.x, march.y);
    // While they are out there fighting for it, it is not one. Nor is that of
    // whoever they have a pact with.
    const ruin =
      there &&
      !(
        count(there.troops) ||
        this.besieged(there) ||
        this.embassy.pacts.have(player.id, there.owner) ||
        (kind === GUARD && this.sheltered(player, there, now))
      )
        ? there
        : undefined;
    if (
      this.townAt(march.x, march.y) ||
      this.church.at(march.x, march.y) ||
      (there && !ruin) ||
      (kind === OUTPOST && this.neighbour(player.id, march.x, march.y))
    ) {
      this.report(player.id, now, {
        kind: "ocupado",
        place: march.name,
        post: kind,
      });
      this.goHome(player, march, march.troops, march.loot, now);
      return;
    }
    this.witness(march.x, march.y, now);
    if (ruin) {
      this.dropPost(ruin, now);
    }
    this.trespass(player, march, "post", now);
    const [post] = this.rows<Post>(
      "INSERT INTO post (owner,kind,x,y,name,town,troops,food,at,due,warned,refill,rules) VALUES (?,?,?,?,?,?,?,?,?,?,0,0,?) RETURNING *",
      player.id,
      kind,
      march.x,
      march.y,
      march.name,
      march.origin,
      written(fighters(march.troops)),
      march.loot[0],
      now,
      now,
      JSON.stringify(
        kind === LOOKOUT ? null : plainRules(player.leader.faction, now)
      )
    );
    if (kind === GUARD) {
      // What they took from whoever was there before, besides the food.
      const cap = rule(55, kind, 3);
      post.food = Math.min(cap, march.loot[0]);
      post.chest = [march.loot[0] - post.food, ...march.loot.slice(1)] as Goods;
    }
    this.watches?.set(post.id, post);
    this.choices.clear(post.x, post.y);
    this.ration(post);
    this.report(player.id, now, {
      kind: "levantado",
      place: march.name,
      post: kind,
      troops: march.troops,
      x: march.x,
      y: march.y,
    });
  }

  /** The first to arrive holds a pass, and whoever comes later has to throw them
   * out. Nobody fights their own, nor those who cannot be attacked. */
  private throwOut(player: Player, march: March, now: number) {
    const held = this.holder(march.x, march.y);
    const foe = held && this.player(held.owner);
    if (!(held && foe) || foe.id === player.id) {
      return false;
    }
    if (this.reign.over(now) || this.isSafe(foe, player, held, now)) {
      this.report(player.id, now, {
        kind: "ocupado",
        place: march.name,
        post: GUARD,
      });
      this.goHome(player, march, march.troops, march.loot, now);
      return true;
    }
    // They did not know that somebody was there when they left.
    if (player.shield > now) {
      this.storeHero({ ...player, shield: now }, now);
    }
    // As in any attack, nobody has people with whoever they fight.
    this.recallFrom(player.id, foe.id, "ataque", now);
    this.recallFrom(foe.id, player.id, "ataque", now);
    const { kind, name, play, trip, x, y } = march;
    this.besiege({ ...march, x: held.x, y: held.y }, undefined, now, {
      kind,
      name,
      play,
      trip: { way: trip.way },
      x,
      y,
    });
    return true;
  }

  /** Those who hold a pass from home take another day of food from there. */
  private lunch(post: Post, now: number) {
    const town = post.kind === GUARD ? this.town(post.town) : undefined;
    if (!(town?.owner === post.owner && isBeside(town, post))) {
      return false;
    }
    this.settle(town, now);
    const day = Math.ceil(this.appetite(post.troops) * 24);
    if (town.res[0] < day) {
      return false;
    }
    this.pay(town, only(0, day));
    this.stock(post, day, now);
    return true;
  }

  /** The provisions are about to end, or they have. */
  private hunger(id: number, now: number) {
    if (this.posts().get(id)?.kind === CAMP) {
      this.shift(id, now);
      return;
    }
    const post = this.feed({ ...(this.posts().get(id) as Post) }, now);
    if (!count(post.troops)) {
      if (this.besieged(post)) {
        // They are all out there, fighting.
        post.due = now + HOUR / this.haste;
        this.storePost(post);
        return;
      }
      this.dropPost(post, now);
      return;
    }
    if (this.lunch(post, now)) {
      return;
    }
    if (post.warned) {
      if (this.besieged(post)) {
        post.due = now + HOUR / this.haste;
        this.storePost(post);
        return;
      }
      this.leave(post, now);
      return;
    }
    post.warned = 1;
    this.ration(post);
    if (!(post.refill && this.refill(post, now))) {
      this.report(post.owner, now, {
        kind: "escasez",
        place: post.name,
        until: post.due,
      });
    }
  }

  /** Its town sends what it always sends, if it can. */
  private refill(post: Post, now: number) {
    const player = this.player(post.owner);
    const town = this.base(post);
    if (!(player && town)) {
      return false;
    }
    this.settle(town, now);
    if (town.res[0] < post.refill || this.carts(town) < post.refill) {
      return false;
    }
    this.supply(
      player,
      town,
      post,
      post.refill,
      now,
      this.crossing.fixed(town, `puesto:${post.id}`, now),
      `puesto:${post.id}`
    );
    return true;
  }

  private supply(
    player: Player,
    town: Town,
    post: Post,
    food: number,
    now: number,
    escort?: unknown,
    run?: string
  ) {
    this.pay(town, only(0, food));
    this.depart(
      {
        fx: town.x,
        fy: town.y,
        hero: 0,
        kind: "abasto",
        loot: only(0, food),
        trip: escort && run ? { run } : undefined,
        name: post.name,
        origin: town.id,
        owner: player.id,
        play: 0,
        troops: this.crossing.escort(town, escort, now),
        x: post.x,
        y: post.y,
      },
      carting(player.leader.faction, town),
      now
    );
  }

  /** Food for a post, once or every time it runs short. */
  private provision(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const post = this.postOf(player.id, order.post);
    const { food } = order;
    if (post.kind === CAMP) {
      refuse("Comen del galpón de su pueblo.");
    }
    if (post.kind === GUARD) {
      refuse("Comen de lo que llevaron, y después se vuelven.");
    }
    if (!natural(food, rule(55, post.kind, 3))) {
      return refuse(`Entran hasta ${rule(55, post.kind, 3)} de alimento.`);
    }
    const before = [post.refill, post.town];
    let changed = false;
    if (typeof order.repetir === "boolean") {
      changed = this.crossing.schedule(
        town,
        `puesto:${post.id}`,
        order.repetir && food ? order.escolta : undefined,
        now
      );
      post.refill = order.repetir ? food : 0;
      post.town = town.id;
      this.storePost(post);
    }
    const sends = order.ya !== false;
    if (sends) {
      if (!food) {
        refuse("Elegí cuánto mandar.");
      }
      this.haul(town, food);
      this.supply(player, town, post, food, now, order.escolta);
    }
    return (
      sends || changed || post.refill !== before[0] || post.town !== before[1]
    );
  }

  private stock(post: Post, food: number, now: number) {
    const kept = this.feed({ ...post }, now);
    kept.food = Math.min(rule(55, post.kind, 3), kept.food + food);
    kept.warned = 0;
    this.ration(kept);
  }

  /** They pack what is left and go home. The mangrullo stays there, empty, but
   * of those who only stood on a pass nothing stays. */
  private leave(post: Post, now: number, order = false) {
    const player = this.player(post.owner);
    this.lookBack(post.owner, [post.x, post.y, rule(53, post.kind)], now);
    if (player) {
      this.goHome(
        player,
        {
          hero: 0,
          origin: this.base(post)?.id ?? 0,
          x: post.x,
          y: post.y,
          trip: post.botin,
        },
        army(post.troops),
        add(only(0, Math.floor(post.food)), post.chest),
        now
      );
      if (!order) {
        this.report(post.owner, now, { kind: "abandono", place: post.name });
      }
    }
    if (order || post.kind === GUARD) {
      this.dropPost(post, now);
      return;
    }
    post.troops = [0, 0, 0];
    post.food = 0;
    post.warned = 0;
    post.chest = nothing();
    post.botin = undefined;
    this.ration(post);
  }

  private dismantle(id: string, order: Record<string, unknown>, now: number) {
    const post = this.feed(this.postOf(id, order.post), now);
    if (this.besieged(post)) {
      refuse("Tienen al enemigo enfrente. Ahora no se pueden ir.");
    }
    if (post.kind === CAMP) {
      this.breakCamp(post, now);
      return;
    }
    if (count(post.troops)) {
      this.leave(post, now, true);
    } else {
      this.dropPost(post, now);
    }
  }

  // Rich places ---------------------------------------------------------------

  /** Looks for more of them, near those who have played lately. */
  private prospect(now: number) {
    const active = new Set(
      this.rows<{ owner: string }>(
        "SELECT owner FROM fate WHERE seen>?",
        now - AWAY / this.rush
      ).map(({ owner }) => owner)
    );
    const seekers = new Map<string, Prospector>();
    for (const { levels, owner, x, y } of this.rows<Town>(
      "SELECT owner, levels, x, y FROM town WHERE owner IS NOT NULL ORDER BY id"
    )) {
      if (owner && active.has(owner)) {
        const known = seekers.get(owner) ?? { home: 0, id: owner, towns: [] };
        known.home = Math.max(known.home, levels[HOME]);
        known.towns.push({ x, y });
        seekers.set(owner, known);
      }
    }
    const taken = this.occupied();
    const everybody = [...seekers.values()];
    const found = this.veins.search(
      now,
      everybody,
      (x, y) => !(taken(x, y) || rule(58, x, y))
    );
    // Whoever has people somewhere has no use for the news.
    for (const { home, id, towns } of everybody) {
      const [near] = this.isWorking(id)
        ? []
        : found
            .filter((v) => !fits(v.size, home))
            .map((v) => ({
              far: Math.min(
                ...towns.map((t) => Math.hypot(t.x - v.x, t.y - v.y))
              ),
              v,
            }))
            .filter(({ far, v }) => far <= wayTo(v.kind))
            .sort((a, b) => a.far - b.far);
      if (near) {
        const { kind: what, size, x, y } = near.v;
        this.report(id, now, { kind: "veta", size, what, x, y });
      }
    }
    if (found.length) {
      this.note("veta:aparece", now);
    }
  }

  /** Whether somebody has people at work, or on their way there. */
  private isWorking(owner: string) {
    return (
      this.postsOf(owner).some((p) => p.kind === CAMP) ||
      this.marchesOf(owner).some((m) => m.kind === "veta")
    );
  }

  /** Those that somebody hears about, because they could send people there:
   * number, column, row, kind and size. What is left, from 0 to 100, is only
   * known by looking, and is -1 for the rest. Then until when it is only for
   * them, because they won it, and when there will be enough again. */
  private riches(id: string, towns: Town[], eyes: Eye[], now: number) {
    const mine = new Set(
      this.postsOf(id).map((p) => this.veins.of(p.id)?.vein.id)
    );
    return this.veins.live().flatMap((v) => {
      const near = towns.some(
        (t) => Math.hypot(t.x - v.x, t.y - v.y) <= wayTo(v.kind)
      );
      if (!(near || mine.has(v.id))) {
        return [];
      }
      const seen = sees(eyes, v.x, v.y);
      const post = seen ? this.postAt(v.x, v.y) : undefined;
      const left =
        post?.kind === CAMP
          ? this.feed({ ...post }, now).food
          : this.veins.stock(v, now);
      return [
        [
          v.id,
          v.x,
          v.y,
          v.kind,
          v.size,
          seen ? Math.ceil((100 * left) / lode(v)) : -1,
          v.winner === id && v.claim > now ? v.claim : 0,
          seen && !post ? this.veins.ready(v, now) : 0,
        ],
      ];
    });
  }

  /** Nobody else is at one, as far as somebody can see from here. */
  private vacant(player: Player, vein: Vein, now: number) {
    if (this.spot(player, vein.x, vein.y, now) !== "live") {
      return;
    }
    if (this.postAt(vein.x, vein.y)) {
      refuse("Ya hay gente de otro. Si querés el lugar, hay que ganárselo.");
    }
    if (this.veins.taken(vein, player.id, now)) {
      refuse("Otro lo ganó peleando hace poco y tiene la prioridad.");
    }
    if (this.veins.ready(vein, now)) {
      refuse("Todavía se está recuperando.");
    }
  }

  /** Some people of a town leave to work one, with soldiers to look after them. */
  private dispatchCrew(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const { hands, x, y } = order;
    const vein =
      natural(x, 1e6) && natural(y, 1e6) ? this.veins.at(x, y) : undefined;
    if (!vein) {
      return refuse("Ahí ya no queda nada.");
    }
    if (this.isWorking(player.id)) {
      refuse("Ya tenés gente trabajando en otro lado. Es uno por caudillo.");
    }
    const home = Math.max(
      ...this.townsOf(player.id).map((t) => t.levels[HOME])
    );
    const fit = fits(vein.size, home);
    if (fit) {
      refuse(
        fit < 0
          ? `Necesitás la comandancia en nivel ${rule(396, vein.size, 1)}.`
          : "Es chico para vos: queda para los pueblos que recién empiezan."
      );
    }
    if (Math.hypot(vein.x - town.x, vein.y - town.y) > wayTo(vein.kind)) {
      refuse(`Queda demasiado lejos de ${town.name}.`);
    }
    if (!naturals(order.troops, 3, 1e6)) {
      return refuse("Elegí la guardia.");
    }
    this.vacant(player, vein, now);
    const most = crewOf(vein.size);
    if (!natural(hands, most) || hands < fewest()) {
      return refuse(`Tienen que ir entre ${fewest()} y ${most} personas.`);
    }
    if (hands > grown(town.folk)) {
      refuse(
        `En ${town.name} hay ${grown(town.folk)} personas de 18 a 49 años.`
      );
    }
    const troops = this.picked(town, order);
    const [least, room] = [rule(55, CAMP, 0), rule(55, CAMP, 1)];
    if (count(troops) < least || count(troops) > room) {
      refuse(`Tienen que ir entre ${least} y ${room} soldados.`);
    }
    this.spare(town, troops);
    const price = only(1, cabins(vein.size));
    const folk = hired(town.folk, hands);
    town.troops = less(town.troops, troops);
    this.gather(
      town,
      folk.map((n) => -n)
    );
    this.pay(town, price);
    const choice = readWay(order);
    this.depart(
      {
        fx: town.x,
        fy: town.y,
        hero: 0,
        kind: "veta",
        loot: price,
        name: VEIN_NAMES[vein.kind],
        origin: town.id,
        owner: player.id,
        play: 0,
        // Nobody takes families into a fight.
        trip: {
          crew: folk,
          ...choice,
          pass: choice.pass === "fuerza" ? "pagar" : choice.pass,
        },
        troops,
        x: vein.x,
        y: vein.y,
      },
      this.pace(player, add(troops, [1]), false),
      now
    );
    this.note(`veta:${vein.kind}`, now);
  }

  /** They get there, and stay if nobody was first. */
  private pitch(player: Player, march: March, now: number) {
    const { name, trip, x, y } = march;
    const vein = this.veins.at(x, y);
    const told = { kind: "sinlugar" as const, place: name, x, y };
    let why = "";
    if (!vein) {
      why = "agotada";
    } else if (!this.empty(x, y)) {
      why = "gente";
    } else if (this.veins.taken(vein, player.id, now)) {
      why = "ganada";
    } else if (this.veins.ready(vein, now)) {
      why = "crece";
    }
    if (!vein || why || !trip.crew) {
      this.report(player.id, now, { ...told, why });
      this.goHome(player, march, march.troops, march.loot, now);
      return;
    }
    this.witness(x, y, now);
    this.tend(march.origin, now);
    const [post] = this.rows<Post>(
      "INSERT INTO post (owner,kind,x,y,name,town,troops,food,at,due,warned,refill) VALUES (?,?,?,?,?,?,?,?,?,?,?,0) RETURNING *",
      player.id,
      CAMP,
      x,
      y,
      name,
      march.origin,
      written(fighters(march.troops)),
      this.veins.stock(vein, now),
      now,
      now,
      now + this.between()
    );
    this.veins.settle(post.id, vein, trip.crew);
    this.watches?.set(post.id, post);
    this.ration(post);
    this.report(player.id, now, {
      hands: headcount(trip.crew),
      kind: "faena",
      place: name,
      troops: march.troops,
      what: vein.kind,
      x,
      y,
    });
  }

  /** Milliseconds between two carts of a camp. */
  private between() {
    return Math.round((rule(395, CARTS) * HOUR) / this.haste);
  }

  /** A cart is ready to leave, or there is nothing else to do there. */
  private shift(id: number, now: number) {
    const post = this.feed({ ...(this.posts().get(id) as Post) }, now);
    if (this.besieged(post)) {
      post.due = now + HOUR / this.haste;
      this.storePost(post);
      return;
    }
    const player = this.player(post.owner);
    const town = this.base(post);
    if (!(player && town)) {
      this.dropPost(post, now);
      return;
    }
    post.town = town.id;
    if (post.food < 1) {
      this.breakCamp(post, now, "agotada");
      return;
    }
    // A place is not kept from the rest by somebody who does not come back.
    const [fate] = this.rows<{ seen: number }>(
      "SELECT seen FROM fate WHERE owner=?",
      post.owner
    );
    if (fate && fate.seen < now - AWAY / this.rush) {
      this.breakCamp(post, now, "dejada");
      return;
    }
    if (now >= post.warned) {
      this.settle(town, now);
      this.cart(player, town, post, now);
      post.warned = now + this.between();
    }
    this.ration(post);
  }

  /** What fits in the town goes there. The rest waits for the next cart. */
  private cart(player: Player, town: Town, post: Post, now: number) {
    const space = this.space(town);
    const loot = goods((r) => Math.floor(Math.min(post.chest[r], space[r])));
    if (!sum(loot)) {
      return;
    }
    post.chest = post.chest.map((v, r) => v - loot[r]) as Goods;
    this.depart(
      {
        fx: post.x,
        fy: post.y,
        hero: 0,
        kind: "comercio",
        loot,
        name: "",
        // They do not take the carts of any market.
        origin: 0,
        owner: player.id,
        play: 0,
        trip: { auto: true, pass: "pagar" },
        troops: army([]),
        x: town.x,
        y: town.y,
      },
      carting(player.leader.faction, town),
      now
    );
  }

  /** Everybody goes home, with what they had ready. */
  private breakCamp(post: Post, now: number, why?: "agotada" | "dejada") {
    const player = this.player(post.owner);
    const { folk, vein } = this.veins.of(post.id) ?? {};
    const origin = this.base(post)?.id ?? 0;
    this.lookBack(post.owner, [post.x, post.y, rule(53, CAMP)], now);
    if (origin) {
      this.tend(origin, now);
    }
    this.dropPost(post, now);
    if (!player) {
      return;
    }
    const { x, y } = post;
    this.goHome(
      player,
      { hero: 0, origin, trip: { crew: folk }, x, y },
      army(post.troops),
      goods((r) => Math.floor(post.chest[r])),
      now
    );
    if (why && vein) {
      this.report(player.id, now, {
        kind: why,
        mine: isMine(vein),
        place: post.name,
        what: vein.kind,
        x,
        y,
      });
    }
  }

  /** What becomes of a camp after a fight. Whoever wins takes what was ready to
   * leave and has the first say on the place. The people go home unhurt. */
  private stampede(
    winner: string,
    camp: Post,
    { loot, outcome }: { loot: Goods; outcome: Outcome },
    now: number
  ) {
    this.tend(camp.town, now);
    const post = {
      ...this.feed({ ...camp }, now),
      troops: outcome.foe,
    };
    if (!outcome.won && count(outcome.foe)) {
      this.ration(post);
      return;
    }
    const vein = this.veins.of(post.id)?.vein;
    post.chest = post.chest.map((v, r) => Math.max(0, v - loot[r])) as Goods;
    this.breakCamp(post, now);
    if (vein && outcome.won) {
      this.veins.award(vein, winner, now);
    }
    this.standDown(post, now);
  }

  // Outposts ------------------------------------------------------------------

  private outposts() {
    return [...this.posts().values()].filter((p) => p.rules);
  }

  /** The next outpost of every march. */
  private stops() {
    if (!this.gates) {
      this.gates = new Map();
      if (this.outposts().length) {
        for (const march of this.marches().values()) {
          this.plot(march);
        }
      }
    }
    return this.gates;
  }

  /** Whether there is a guard to see a march of somebody else go by. */
  private watched(march: March, { owner, rules, troops }: Post) {
    return (
      Boolean(rules && count(troops) && march.owner) && owner !== march.owner
    );
  }

  /** What an outpost asks from somebody of a faction. */
  private dues(
    post: Post,
    rules: Rules,
    guest: { id: string; leader: Pick<Leader, "faction"> },
    at = Date.now()
  ) {
    if (!this.isReformed) {
      return this.feeOf(rules, post.owner, guest);
    }
    // While somebody is suspended, nobody keeps their passes for them.
    if (this.isIdle(post, at)) {
      return NOTHING;
    }
    // Whoever changed their faction since then wrote those rules for the old one.
    const faction = this.player(post.owner)?.leader.faction ?? rules.faction;
    return due(this.feeOf({ ...rules, faction }, post.owner, guest), post);
  }

  /** Whether its owner is suspended: meanwhile it stops nobody. */
  private isIdle({ owner }: Post, at = Date.now()) {
    return this.favour.isAside(owner, at);
  }

  /** What an outpost asks from a march. What it asked when they set out is the
   * most that it may ask. */
  private price({ kind, owner, trip }: Walker, post: Post, at = Date.now()) {
    const { deals, side } = trip ?? {};
    if (!(post.rules && side !== undefined)) {
      return 0;
    }
    const guest = { id: owner, leader: { faction: side } };
    const fee = this.dues(post, post.rules, guest, at)[
      Number(!laden({ kind, trip }))
    ];
    const deal = deals?.find(([id]) => id === post.id);
    return deal ? softer(fee, deal[1]) : fee;
  }

  /** What they agree to pay on a way, as it is asked when they take it. */
  private agreed(march: Walker, route: Route) {
    const { deals = [] } = march.trip ?? {};
    const side = this.player(march.owner)?.leader.faction;
    if (!this.isReformed || side === undefined || this.isFree(march)) {
      return;
    }
    const known = new Set(deals.map(([id]) => id));
    const more = this.outposts()
      .filter(
        (post) =>
          !known.has(post.id) &&
          post.owner !== march.owner &&
          this.meets(route, post.x, post.y) >= 0
      )
      .map((post): [number, number] => [
        post.id,
        this.price({ ...march, trip: { ...march.trip, side } }, post),
      ])
      .filter(([, fee]) => fee !== CLOSED);
    return deals.length + more.length ? [...deals, ...more] : undefined;
  }

  /** Nobody stops a chasqui, nor whoever goes back home. Until the revision,
   * carts paid also on their way back. */
  private isFree({ kind, trip }: Pick<Walker, "kind" | "trip">) {
    return FREE.has(kind) || (this.isReformed && Boolean(trip?.homeward));
  }

  /** At which share of a way somebody gets to those who are on a cell, or -1. */
  private meets(route: Route, x: number, y: number) {
    return (this.isReformed ? reached : entrance)(route, x, y);
  }

  /** Carts that could not go back: the house, the post or the town that they left
   * is not theirs any more. Since the revision what they take is never lost, so
   * nobody stops them. */
  private isStray(march: March) {
    if (!this.isReformed) {
      return false;
    }
    const { fx, fy, hero, loot, origin, owner, trip, troops } = march;
    const isLoad = laden(march) && !(count(troops) + hero || trip.crew);
    if (!(isLoad && sum(loot) + priceOf(trip))) {
      return false;
    }
    const left = origin ? this.town(origin) : this.postAt(fx, fy);
    return left?.owner !== owner;
  }

  /** What an outpost asks from a march that gets there at a time, 0 if nothing. */
  private asked(march: March, post: Post, at: number) {
    const { id, owner, rules, troops } = post;
    const { paid, tolls } = march.trip;
    if (
      !(rules && count(troops)) ||
      owner === march.owner ||
      this.isFree(march) ||
      paid?.includes(id) ||
      this.isStray(march)
    ) {
      return 0;
    }
    const fee = this.price(march, post, at);
    // Two tolls are enough for one trip, and what was sold always gets there.
    const enough = (tolls?.length ?? 0) >= rule(60, 5);
    if (march.kind === "venta" && fee === CLOSED) {
      return enough ? 0 : rule(60, 0);
    }
    // Empty carts have nothing to leave. Until the revision they were stopped
    // where it was closed.
    const isEmpty = laden(march) && !(sum(march.loot) + priceOf(march.trip));
    const isOpen = fee > 0 || this.isReformed;
    return isOpen && ((fee > 0 && enough) || isEmpty) ? 0 : fee;
  }

  /** Why an outpost asks nothing from a march. */
  private excuse(march: March, post: Post, at: number): Excuse {
    if (this.isFree(march) || this.isStray(march)) {
      return "vuelve";
    }
    if (outsider(march.owner)) {
      return "fuera";
    }
    if (march.trip.paid?.includes(post.id)) {
      return "pagado";
    }
    if (!this.price(march, post, at)) {
      return "reglas";
    }
    return laden(march) && !(sum(march.loot) + priceOf(march.trip))
      ? "vacia"
      : "dos";
  }

  /** The guard writes down somebody who goes by. */
  private jot(march: March, post: Post, more: Omit<Passer, "by" | "cart">) {
    march.trip.noted = [...(march.trip.noted ?? []), post.id];
    const cart = onWheels(march) || undefined;
    const passed = noted(post.passed, { by: march.owner, cart, ...more });
    if (passed !== post.passed) {
      post.passed = passed;
      this.sql.exec(
        "UPDATE post SET passed=? WHERE id=?",
        JSON.stringify(passed),
        post.id
      );
    }
  }

  /** Whether they go to a post, or to fight for the pass that it holds. */
  private isGoal(march: March, post: Post) {
    const { kind, x, y } = march;
    return (
      (post.x === x && post.y === y && !this.isMeeting(march)) ||
      (kind === "guardia" && this.holder(x, y)?.id === post.id)
    );
  }

  /** Whether they go to find somebody on the way, be it a column of theirs or of
   * others. If that is right where there is a post they have no business with it,
   * so they pay like whoever goes by. */
  private isMeeting({ kind, trip }: March) {
    return this.isReformed && (Boolean(trip.follow) || MEETING.has(kind));
  }

  /** Finds out which outpost a march gets to next, either to pay or only to be
   * written down. Those who left before there were roads are never stopped. */
  private plot(march: March) {
    this.gates?.delete(march.id);
    const { noted: known, route, wait } = march.trip;
    if (!route) {
      return;
    }
    for (const post of this.outposts()) {
      const share = this.meets(route, post.x, post.y);
      // Whoever was already let through does not pay for it later.
      const isPast = this.isReformed && known?.includes(post.id);
      if (share < 0 || isPast || this.isGoal(march, post)) {
        continue;
      }
      const isWaiting = wait?.post === post.id;
      const t = isWaiting
        ? wait.next
        : Math.floor(
            march.depart + (share / 10_000) * (march.arrive - march.depart)
          );
      const before = this.gates?.get(march.id);
      if (
        t > (post.rules?.since ?? 0) &&
        t < march.arrive &&
        !(before && before.t <= t) &&
        (this.asked(march, post, t) ||
          (this.watched(march, post) && !known?.includes(post.id)))
      ) {
        this.gates?.set(march.id, { post: post.id, t });
      }
    }
  }

  /** How somebody goes where they go: who they are, what they go around, what
   * they keep off and where they go by. Everybody takes the shortest way home. */
  private voyage(
    march: Walker & Pick<March, "x" | "y"> & Partial<March>,
    now: number
  ): Voyage {
    const who = treadOf(march);
    if (who === WARRIORS) {
      return { who };
    }
    const { shun = [], way: { mode, via = [] } = {} } = march.trip ?? {};
    if (!this.isReformed) {
      return { around: [...shun, ...this.avoided(march, now)], who: ANYWHERE };
    }
    // Nobody keeps off the places that they were told to go by.
    const wary = this.avoided(march, now, mode === "barata").filter(
      ([x, y]) => !via.some(([a, b]) => a === x && b === y)
    );
    return {
      around: this.isFree(march) ? wary : [...shun, ...wary],
      shy: mode === "aliada" ? this.strangers(march.owner, march, now) : [],
      // Whoever is already on the way does not go back for what they left behind.
      via: march.id ? ahead(march as March, via, now) : via,
      who,
    };
  }

  /** Those whose land is as good as one's own: whoever has a pact with somebody. */
  private alliesOf(owner: string): ReadonlySet<string> {
    return new Set(this.embassy.pacts.of(owner).map(({ who }) => who));
  }

  /** Places that somebody knows of people who are neither theirs nor allies. */
  private strangers(
    owner: string,
    goal: { x: number; y: number },
    now: number
  ): Spot[] {
    const friends = this.alliesOf(owner);
    const towns = this.townsOf(owner);
    const { knows } = this.gazetteer(this.player(owner), towns, now);
    const spots = this.atlas(now).towns.flatMap(({ owner: whose, place }) => {
      const [, x, y] = place;
      return whose && whose !== owner && !friends.has(whose) && knows(x, y)
        ? [[x, y] as Spot]
        : [];
    });
    return nearest(spots, goal);
  }

  /** The outposts that somebody knows about and would rather not meet. */
  private avoided(
    march: Walker & Pick<March, "x" | "y"> & Partial<March>,
    now: number,
    thrifty = false
  ): Spot[] {
    const { pass = "pagar" } = march.trip ?? {};
    if (this.isFree(march) || outsider(march.owner) || pass === "fuerza") {
      return [];
    }
    const eyes = this.eyes(march.owner);
    const live = this.outposts()
      .filter((p) => p.owner !== march.owner && sees(eyes, p.x, p.y))
      .map((p) => this.watch(p, march.owner));
    const old = Object.values(this.mind(march.owner, now).posts)
      .map(({ what }) => what)
      .filter(([, , x, y]) => !sees(eyes, x, y));
    return [...live, ...old]
      .filter(([, , x, y, , , , fee]) => {
        const asks = fee?.[Number(!laden(march))] ?? 0;
        const wanted =
          thrifty || pass === "rodear" ? asks !== 0 : asks === CLOSED;
        return wanted && !(x === march.x && y === march.y);
      })
      .map(([, , x, y]) => [x, y]);
  }

  /** Somebody gets to an outpost of others. */
  private gate(id: number, now: number) {
    const stop = this.gates?.get(id);
    const march = this.marches().get(id);
    const post = stop && this.posts().get(stop.post);
    const player = march && this.player(march.owner);
    this.gates?.delete(id);
    if (!(march && post)) {
      return;
    }
    const fee = this.asked(march, post, now);
    if (!fee && this.watched(march, post)) {
      // They go by as if nobody were there: it only stays in the list.
      this.jot(march, post, { why: this.excuse(march, post, now) });
      this.sql.exec(
        "UPDATE march SET trip=? WHERE id=?",
        JSON.stringify(march.trip),
        march.id
      );
      this.track(march.id);
      return;
    }
    if (!player) {
      return;
    }
    if (!fee || player.shield > now) {
      // Nobody charges those who have just arrived in the country.
      this.jot(march, post, { why: "nuevo" });
      this.wave(march, post);
      return;
    }
    if (
      fee > 0 &&
      this.isReformed &&
      !this.tolls.left(march.owner, post.owner, now)
    ) {
      this.tolls.tell(march.owner, post.owner, now);
      this.jot(march, post, { why: "tope" });
      this.wave(march, post);
      return;
    }
    const { pass = "pagar" } = march.trip;
    const pays = pass === "pagar" || march.kind === "venta";
    if (fee > 0 && pays && this.charge(march, post, fee, now)) {
      return;
    }
    if (pass === "fuerza" && this.dares(player, march, post, now)) {
      this.force(march, post, now);
    } else if (fee > 0) {
      // It is open. They will not pay, or there is nothing to pay with.
      this.sidestep(player, march, post, now, pays ? "oro" : "peaje");
    } else {
      this.refused(player, march, post, now);
    }
  }

  /** Whether somebody can fight their way through an outpost. */
  private dares(player: Player, march: March, post: Post, now: number) {
    const foe = this.player(post.owner);
    const isFriend =
      this.reign.over(now) ||
      (foe !== undefined && this.bond(foe, player, now) !== "") ||
      ((foe?.shield ?? 0) > now && !this.holds(post));
    return (
      !(isFriend || march.trip.guard) &&
      count(fighters(march.troops)) + march.hero > 0
    );
  }

  /** The way is closed to them, and they do what they were told to. */
  private refused(player: Player, march: March, post: Post, now: number) {
    const { shut } = march.trip.way ?? {};
    if (shut === "volver") {
      this.recount(march, now);
      this.bar(player, march, post, { kind: "cerrado" }, now);
    } else if (!(shut === "esperar" && this.linger(march, post, now))) {
      this.sidestep(player, march, post, now);
    }
  }

  /** They camp in front of an outpost and look again in a while, unless they
   * have waited too long or would not have enough food to go on. */
  private linger(march: March, post: Post, now: number) {
    const { mud = 1, pace = 1, wait } = march.trip;
    const since = wait?.post === post.id ? wait.since : now;
    const stays = (rule(605, 0) * HOUR) / this.haste;
    const left = march.arrive - now;
    if (
      now + stays - since > (rule(605, 1) * HOUR) / this.haste ||
      !this.reaches(march, march, now + stays, left / (pace * mud))
    ) {
      return false;
    }
    this.recount(march, now);
    const { arrive, recast, route } = onwards(
      march,
      now,
      resting(march, now, stays / (stays + left)),
      stays + left
    );
    const told = march.trip.told && Math.round(recast(march.trip.told));
    const next = Math.round(now + stays);
    this.sql.exec(
      "UPDATE march SET arrive=?, trip=? WHERE id=?",
      arrive,
      JSON.stringify({
        ...march.trip,
        route,
        told,
        wait: { next, post: post.id, since },
      }),
      march.id
    );
    this.track(march.id);
    return true;
  }

  /** Nobody lets them through, or they have no food for a longer way. */
  private bar(
    player: Player,
    march: March,
    post: Post,
    news: { kind: "cerrado" | "sinviveres"; why?: "oro" | "peaje" },
    now: number
  ) {
    this.report(player.id, now, {
      ...news,
      place: post.name,
      // What a siege is left without.
      sitio: taskOf(march) && {
        food: march.kind === "abasto",
        place: march.name || (this.townAt(march.x, march.y)?.name ?? ""),
      },
      user: this.player(post.owner)?.user ?? "",
    });
    this.untrack(march.id, now);
    const next = this.giveUp(player, march, now);
    this.unload(player.id, march.id, now, next);
  }

  /** They go through. */
  private wave(march: March, post: Post, more: Partial<March["trip"]> = {}) {
    const paid = [...(march.trip.paid ?? []), post.id];
    this.sql.exec(
      "UPDATE march SET loot=?, trip=? WHERE id=?",
      JSON.stringify(march.loot),
      JSON.stringify({ ...march.trip, ...more, paid, wait: undefined }),
      march.id
    );
    this.track(march.id);
  }

  /** No outpost remembers somebody who left the game. */
  private strike(id: string) {
    for (const post of this.outposts()) {
      const passed = post.passed.filter(({ by }) => by !== id);
      if (post.rules?.named[id] || passed.length < post.passed.length) {
        const { [id]: _, ...named } = post.rules?.named ?? {};
        const rules = post.rules && { ...post.rules, named };
        this.storePost({ ...post, passed, rules });
      }
    }
  }

  /** Tells what was paid, once they get somewhere. */
  private account(
    { owner, trip: { tolls } }: March,
    now: number,
    matters = true
  ) {
    if (tolls && owner && matters) {
      this.report(owner, now, { kind: "peaje", tolls });
    }
  }

  /** Animals pay the same as any load, in gold of the town they left: as much of
   * what they are worth. Nobody turns back for want of it. */
  private driven(march: March, fee: number, most: number, now: number) {
    const owed = Math.min(most, Math.floor((priceOf(march.trip) * fee) / 100));
    const town = owed ? this.town(march.origin) : undefined;
    if (town?.owner !== march.owner) {
      return 0;
    }
    this.settle(town, now);
    const gold = Math.min(owed, Math.floor(town.res[GOLD]));
    this.pay(town, only(GOLD, gold));
    return gold;
  }

  /** Merchants leave a part of the load. The town of an army pays for it. */
  private charge(march: March, post: Post, fee: number, now: number) {
    const left = this.isReformed
      ? this.tolls.left(march.owner, post.owner, now)
      : Number.POSITIVE_INFINITY;
    let loot = trimmed(
      march.loot.map((v) => Math.floor((v * fee) / 100)) as Goods,
      left
    );
    if (laden(march)) {
      march.loot = march.loot.map((v, r) => v - loot[r]) as Goods;
      loot[GOLD] += this.driven(march, fee, left - sum(loot), now);
    } else {
      const town = this.town(march.origin);
      loot = only(GOLD, Math.min(left, fee * marchers(march)));
      if (town?.owner !== march.owner) {
        return false;
      }
      this.settle(town, now);
      if (town.res[GOLD] < loot[GOLD]) {
        return false;
      }
      town.res[GOLD] -= loot[GOLD];
      this.store(town);
    }
    const user = this.player(post.owner)?.user ?? "";
    this.jot(march, post, laden(march) ? { loot } : {});
    this.storePost({ ...post, chest: add(post.chest, loot) });
    if (this.isReformed) {
      this.tolls.take(march.owner, post.owner, sum(loot), now);
    }
    this.wave(march, post, {
      tolls: [...(march.trip.tolls ?? []), { loot, place: post.name, user }],
    });
    this.note("peaje", now);
    return true;
  }

  /** They fight their way through, and then go on. */
  private force(march: March, post: Post, now: number) {
    const { kind, name, play, trip, x, y } = march;
    this.recount(march, now);
    this.unload(march.owner, march.id, now);
    this.untrack(march.id, now);
    const player = this.player(march.owner);
    if (player && player.shield > now) {
      this.storeHero({ ...player, shield: now }, now);
    }
    const { pass, way } = trip;
    const via = way?.via && ahead(march, way.via, now);
    const there = { ...this.unpack(march, now), x: post.x, y: post.y };
    this.besiege(there, undefined, now, {
      kind,
      name,
      play,
      trip: {
        ...this.crossing.carried(trip),
        astray: Math.round(astray(march, now)) || undefined,
        cerco: trip.cerco,
        deals: trip.deals,
        fell: trip.fell,
        gift: trip.gift,
        pass,
        plea: trip.plea,
        since: trip.since ?? march.depart,
        way: way && { ...way, via },
      },
      x,
      y,
    });
  }

  /** They look for another way. If there is none, they go home. `why` says what
   * kept them from an outpost that lets people through. */
  private sidestep(
    player: Player,
    march: March,
    post: Post,
    now: number,
    why?: "oro" | "peaje"
  ) {
    this.recount(march, now);
    // There is no other way to somebody who is right there.
    const isThere = post.x === march.x && post.y === march.y;
    if (march.trip.follow || (isThere && this.isMeeting(march))) {
      this.bar(player, march, post, { kind: "cerrado", why }, now);
      return;
    }
    const shun = [...(march.trip.shun ?? []), [post.x, post.y]] as [
      number,
      number,
    ][];
    const lasted = Math.max(1, march.arrive - march.depart);
    const share = ((now - march.depart) / lasted) * 10_000;
    const old = routeOf(march);
    // Whoever does not cross a pass waits on their bank, as close as they got.
    const bank = this.isReformed && bankOf(old, post.x, post.y);
    const door = bank || doorstep(old, share, post.x, post.y);
    const { way } = march.trip;
    const wanted = ahead(march, way?.via ?? [], now);
    // What they were told to go by may be what is closed. Then they go by what
    // is left of it, and if not by wherever they can.
    const ways = [
      wanted,
      wanted.filter((spot) => !shun.some((p) => within(...spot, ...p))),
      [],
    ]
      .filter((via, n, all) => !n || via.length < all[n - 1].length)
      .map((via) => {
        const trip = { ...march.trip, shun, way: { ...way, via } };
        const { cost, route } = this.lookFor(
          door,
          [march.x, march.y],
          this.isReformed
            ? this.voyage({ ...march, trip }, now)
            : { around: shun }
        );
        return {
          cost,
          isShut: shun.some(
            ([a, b]) =>
              this.meets(route, a, b) >= 0 ||
              via.some(([u, v]) => u === a && v === b)
          ),
          route,
          via,
        };
      });
    // Those who took only what they had on them do not have far to go.
    const open = ways.filter((w) => !w.isShut);
    const chosen = open.find(
      (w) => march.trip.light || this.reaches(march, march, now, w.cost)
    );
    if (!chosen) {
      const kind = open.length ? "sinviveres" : "cerrado";
      this.bar(player, march, post, { kind, why }, now);
      return;
    }
    const { cost, route, via } = chosen;
    if (via.length < wanted.length) {
      this.report(player.id, now, {
        kind: "desvio",
        place: post.name,
        por: wanted.filter((spot) => !via.includes(spot)),
        user: this.player(post.owner)?.user ?? "",
        why,
      });
    }
    const { mud = 1, pace = 0 } = march.trip;
    const lasts = Math.max(1000, cost * pace * mud);
    const { arrive, recast, route: whole } = onwards(march, now, route, lasts);
    const told = march.trip.told && Math.round(recast(march.trip.told));
    this.sql.exec(
      "UPDATE march SET arrive=?, trip=? WHERE id=?",
      arrive,
      JSON.stringify({
        ...march.trip,
        deals: this.agreed(march, route),
        route: whole,
        changedRoad: this.reformed(now) === undefined ? undefined : now,
        shun,
        told,
        wait: undefined,
        way: way && { ...way, via },
      }),
      march.id
    );
    this.track(march.id);
  }

  /** Everybody that somebody had on the roads is gone, but for what they had
   * sold or sent to a friend, which still gets there. */
  private disband(id: string, now: number) {
    for (const march of this.marchesOf(id)) {
      if (march.kind !== "venta") {
        this.missed(march, now);
      }
    }
    this.sql.exec("DELETE FROM march WHERE owner=?", id);
  }

  /** Some carts for a friend do not get there, or not with all they had. */
  private missed(march: March, now: number, got = 0) {
    if (this.reformed(now) !== undefined) {
      this.support.missed(march, got);
    }
  }

  /** Back the way they came. */
  private giveUp(player: Player, march: March, now: number) {
    this.missed(march, now);
    const { x, y } = whereabouts(march, now);
    const back = backwards(march, now);
    if (march.trip.follow) {
      return this.turnBack(player, { ...this.unpack(march, now), x, y }, now);
    }
    if (count(march.troops) + march.hero || march.trip.crew) {
      return this.goHome(
        player,
        { ...this.unpack(march, now), x, y },
        march.troops,
        march.loot,
        now,
        back
      );
    }
    const home = this.town(march.origin);
    if (home?.owner === player.id) {
      return this.depart(
        {
          ...march,
          fx: x,
          fy: y,
          kind: march.trip.camp ? "vuelta" : "comercio",
          trip: undone(march.trip),
          x: home.x,
          y: home.y,
        },
        carting(player.leader.faction, home),
        now,
        // The town they left may have moved to another one.
        leads(back.route, home) ? back : undefined
      );
    }
    // What was in a chest goes back into it.
    const post = this.postAt(march.fx, march.fy);
    if (!march.origin && post?.owner === player.id) {
      this.crossing.stow(post, march);
      this.storePost(post);
    }
  }

  /** Who goes through an outpost, and for how much. */
  private decree(player: Player, order: Record<string, unknown>, now: number) {
    const post = this.postOf(player.id, order.post);
    if (!post.rules) {
      return refuse("Un mangrullo no cobra peaje.");
    }
    const wrong = () => refuse("Elegí cuánto cobrar.");
    const friends = readFee(order.faccion) ?? wrong();
    const rest = readFee(order.resto) ?? wrong();
    // Old pages say nothing about those who have a pact.
    const allies =
      order.aliados === undefined
        ? post.rules.allies
        : (readFee(order.aliados) ?? wrong());
    const named: Rules["named"] = {};
    const deals = Array.isArray(order.salvo) ? order.salvo : [];
    if (deals.length > DEALS) {
      refuse(`Podés tener hasta ${DEALS} tratos aparte.`);
    }
    for (const deal of deals) {
      const [guest] = this.rows<{ id: string }>(
        "SELECT id FROM player WHERE user=? COLLATE NOCASE",
        typeof deal?.user === "string" ? deal.user.trim() : ""
      );
      if (!guest) {
        return refuse("No conocemos a nadie con ese nombre.");
      }
      named[guest.id] = readFee(deal.pago) ?? wrong();
    }
    const all = [friends, rest, allies ?? friends, ...Object.values(named)];
    const isBarred = all.some((fee) => fee.includes(CLOSED));
    if (isBarred && this.isReformed && isPublic(post)) {
      refuse("Los pasos de las metrópolis no se cierran. Cobrar, sí.");
    }
    const { faction } = player.leader;
    this.storePost({
      ...post,
      rules: { allies, faction, friends, named, rest, since: now },
    });
  }

  /** What was charged goes to a town in carts of the outpost. */
  private collect(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const post = this.postOf(player.id, order.post);
    if (post.kind === CAMP) {
      this.feed(post, now);
    }
    // The fractions of a sack wait for the next one.
    const loot = goods((r) => Math.floor(post.chest[r]));
    if (!(sum(loot) || post.botin)) {
      refuse("Todavía no hay nada que llevar.");
    }
    if (this.besieged(post)) {
      refuse("Tienen al enemigo enfrente. Ahora no se pueden ir.");
    }
    this.depart(
      {
        fx: post.x,
        fy: post.y,
        hero: 0,
        kind: "comercio",
        loot,
        name: "",
        // They do not take the carts of any market.
        origin: 0,
        owner: player.id,
        play: 0,
        trip: { ...readWay(order), ...post.botin },
        troops: army([]),
        x: town.x,
        y: town.y,
      },
      carting(player.leader.faction, town),
      now
    );
    post.chest = post.chest.map((v, r) => v - loot[r]) as Goods;
    post.botin = undefined;
    this.storePost(post);
  }

  /** Who can be fought on an open cell. Smugglers only wait for their client. The
   * outlaws who were on a pass are gone since the revision, but not for whoever
   * had left before: `since` is when they did. */
  private bandAt(x: number, y: number, now: number, client = "", since = now) {
    const [cart] = this.rows<Happening>(
      "SELECT * FROM happening WHERE kind='trato' AND owner=? AND x=? AND y=?",
      client,
      x,
      y
    );
    if (cart) {
      return cart.level;
    }
    const level = rule(15, x, y, this.isOld(since));
    const gone = this.rows(
      "SELECT 1 FROM band WHERE x=? AND y=? AND until>?",
      x,
      y,
      now
    ).length;
    return level && !gone ? level : 0;
  }

  private sendOff(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const { x, y } = order;
    const hero = order.hero === true;
    if (!(natural(x, rule(23, 0) - 1) && natural(y, rule(23, 1) - 1))) {
      return refuse("Elegí un destino.");
    }
    if (order.kind === "fundar") {
      return this.settlers(player, town, x, y, readName(order.name), now);
    }
    const { party, troops } = this.muster(player, town, order, now);
    if (x === town.x && y === town.y) {
      refuse("Ya están ahí.");
    }
    const allied =
      order.auxiliares === true
        ? this.escort(player, town, order, troops)
        : undefined;
    const dried = order.tasajo === true;
    if (dried && this.reformed(now) === undefined) {
      return outdated();
    }
    const mounts = this.saddled(town, troops, order.caballos);
    const errand = this.sieges.read(order);
    this.face(
      player,
      order,
      errand,
      { allied, hero, mounts, troops, x, y },
      now
    );
    const choice = readWay(order);
    const { load: needed, way } =
      order.kind === "ataque"
        ? this.equip(
            player,
            town,
            {
              allied,
              hero,
              more: order.demas === true,
              mounts,
              dried,
              choice,
              troops,
              x,
              y,
            },
            now
          )
        : { load: this.hitch(town, troops) };
    const load = this.sieges.provide(
      town,
      { allied, mounts, troops },
      needed,
      errand?.hace === "sitiar" ? order.viveres : 0
    );
    town.troops = less(town.troops, troops);
    this.store(town);
    if (hero) {
      const { shield } = this.player(player.id) ?? player;
      this.storeHero({ ...player, home: 0, shield }, now);
    }
    if (party) {
      this.renown.leave(player.id);
    }
    if (allied) {
      this.allies.ride(player.id);
    }
    this.depart(
      {
        fx: town.x,
        fy: town.y,
        hero: Number(hero),
        kind: order.kind as Errand,
        loot: nothing(),
        name: "",
        origin: town.id,
        owner: player.id,
        play: Number(order.play === true),
        trip: {
          ...load,
          flee: order.volver === true || undefined,
          ...choice,
          allied,
          cerco: errand,
          mounts,
          party: party || undefined,
        },
        troops,
        x,
        y,
      },
      this.pace(player, troops, hero, mounts, town),
      now,
      way
    );
  }

  /** Whether an army may go against whoever is there. */
  private face(
    player: Player,
    order: Record<string, unknown>,
    errand: Task | undefined,
    army: {
      allied?: number;
      hero: boolean;
      mounts: number;
      troops: Army;
      x: number;
      y: number;
    },
    now: number
  ) {
    const { allied, hero, mounts, troops, x, y } = army;
    const betrays = order.kind === "ataque" && order.traicion === true;
    // Whoever goes for a circle fights those who camp, and not the town.
    if (betrays && errand?.hace !== "romper") {
      this.betray(player, x, y, now);
    }
    if (errand) {
      const extras = Boolean(hero || mounts || troops[GUNS] || allied);
      this.sieges.check(player, errand, { betrays, extras, troops, x, y }, now);
    }
    if (errand?.hace !== "romper") {
      this.aim(player, order.kind, { hero, mounts, troops, x, y }, now);
    }
  }

  /** The horses that soldiers of the line ask for, once they are out of the
   * herd. The caller stores the town. */
  private saddled(town: Town, troops: Army, horses: unknown = 0) {
    if (!natural(horses, 1000)) {
      return refuse("Elegí cuántos caballos llevan.");
    }
    const stop = horses
      ? saddle(town, troops, horses, this.musters())
      : undefined;
    if (stop) {
      refuse(stop);
    }
    return horses;
  }

  /** The way of an army and what it loads for it. Nobody goes farther than they
   * can come back from. The caller stores the town. */
  private equip(
    player: Player,
    town: Town,
    army: {
      allied?: number;
      dried: boolean;
      hero: boolean;
      more: boolean;
      mounts: number;
      choice: Choice;
      troops: Army;
      x: number;
      y: number;
    },
    now: number
  ) {
    const { allied, choice, dried, hero, more, mounts, troops, x, y } = army;
    const pace =
      this.pace(player, troops, hero, mounts, town) *
      this.weather(MARCHES, town.x, town.y, now);
    const road = this.lookFor(
      [town.x, town.y],
      [x, y],
      this.voyage(
        { kind: "ataque", owner: player.id, trip: choice, troops, x, y },
        now
      )
    );
    const { cost, route } = road;
    // A storm holds them back when they set out, and not on the way home.
    const mud = this.storms.mud(
      treads(troops, {
        hero: hero || Boolean(allied),
        mounts,
        reformed: this.musters(now),
      }),
      road
    );
    // They come back by the shortest way, whichever they took to go.
    const back = choice.way
      ? this.lookFor([x, y], [town.x, town.y], {
          who: treadOf({ kind: "vuelta", owner: player.id, troops }),
        }).cost
      : cost;
    const hours = ((back + mud * cost) * pace) / 3600;
    const load = outfit(troops, hours, more, {
      allied,
      mounts,
    });
    const { food = 0 } = load;
    const lasts = Math.round((cost * pace * mud * 1000) / this.haste);
    const way = { lasts, mud, route };
    const jerky = dried ? asJerky(food) : 0;
    const guns = teams(troops);
    // Dried meat weighs less, so it takes fewer mules.
    const mules = jerky
      ? Math.ceil(((load.mules ?? 0) - guns) / driedFrom()) + guns
      : (load.mules ?? 0);
    const stop = lendMules(town, mules);
    if (stop) {
      refuse(stop);
    }
    if (jerky) {
      this.spend(town, bale(JERKY, jerky));
      this.store(town);
      this.note("tasajo", now);
      return { load: { ...load, dried: food, mules: mules || undefined }, way };
    }
    if (food > town.res[0]) {
      refuse(
        `Necesitan ${food} de alimento para ir y volver, y en tu galpón hay ${Math.floor(town.res[0])}.`
      );
    }
    if (food) {
      this.pay(town, only(0, food));
    }
    return { load, way };
  }

  /** The same army with the food that it still has. */
  private unpack(march: March, now: number): March {
    const food = leftover(march, now, this.haste);
    const troops = this.alive(march, now);
    const dried = salted({ ...march.trip, food }) || undefined;
    return { ...march, trip: { ...march.trip, dried, food }, troops };
  }

  /** Who is still alive in a march. Only those that went to defend a town that
   * did not ask for them can run out of food. */
  private alive({ depart, trip, troops }: March, now: number): Army {
    const each = trip.offered ? appetite(troops, trip) : 0;
    if (!each) {
      return troops;
    }
    const walked =
      (Math.max(0, now - (trip.fedAt ?? depart)) * this.haste) / HOUR;
    return starved(troops, walked - (trip.food ?? 0) / each) as Army;
  }

  /** Whether an army that will be somewhere at a moment can go on to a goal, so
   * many cells away, and then home. Those who live off their town always can. */
  private reaches(
    march: March,
    goal: { x: number; y: number },
    at: number,
    cost: number
  ) {
    const { food, light, mud = 1, pace = 0 } = march.trip;
    const home = this.town(march.origin);
    if (!(home && (light || food !== undefined))) {
      return true;
    }
    // Whoever goes to stay with what they took only has to get there.
    const back = march.trip.offered
      ? 0
      : this.lookFor([goal.x, goal.y], [home.x, home.y], {
          who: treadOf({ ...march, kind: "vuelta" }),
        }).cost;
    const hours = ((cost * mud + back) * pace * this.haste) / HOUR;
    if (light) {
      return ((at - march.depart) * this.haste) / HOUR + hours <= rule(292);
    }
    return (
      (leftover(march, at, this.haste) ?? 0) >=
      appetite(march.troops, march.trip) * hours
    );
  }

  /** What an army brought is put away where it stays. Those who came along
   * live there if there is room, and if not they go on their way. */
  private unloadArmy(town: Town, load: Load, keepAll = false) {
    const { food = 0, guests = 0 } = load;
    const dried = salted(load);
    if (guests) {
      const { mouths } = this.dependents(town);
      const room = Math.max(0, roomOf(town) - town.people - mouths);
      this.gather(town, onlyMen(Math.min(guests, room)));
    }
    if (dried) {
      credit(town, bale(JERKY, jerkyBack(dried)));
    }
    const fresh = only(0, Math.floor(food - dried));
    if (!keepAll) {
      return this.stow(town, fresh);
    }
    // Everything goes in, and the store is over its limit until they eat it.
    town.res = add(town.res, fresh);
    this.store(town);
  }

  /** Whether an army has something to do where it is being sent. */
  private aim(
    player: Player,
    kind: unknown,
    army: {
      hero: boolean;
      mounts?: number;
      troops: Army;
      x: number;
      y: number;
    },
    now: number
  ) {
    const { hero, mounts, troops, x, y } = army;
    const target = this.townAt(x, y);
    const post = this.postAt(x, y);
    const own = (target ?? post)?.owner === player.id;
    if (kind === "ataque") {
      const band = this.bandAt(x, y, now, player.id);
      if (this.spot(player, x, y, now) === "live") {
        this.worthy(troops[GUNS], target);
      }
      this.declare(player, { band, post, target, x, y }, now);
      this.commerce.attacked(player.id, x, y, now);
    } else if (kind !== "refuerzo") {
      outdated();
    } else if (!own) {
      refuse("Solo podés reforzar asentamientos tuyos.");
    } else if (post) {
      if (mounts) {
        refuse("En el puesto no hay dónde tener caballos sueltos.");
      }
      this.room(post, troops, hero);
    }
  }

  private fighting(town: number) {
    return (
      this.rows("SELECT 1 FROM battle WHERE town=? AND since>0", town).length >
      0
    );
  }

  /** Whether those soldiers can be sent somewhere. Those who follow the
   * caudillo only go with him. */
  private picked(
    town: Town,
    { troops, unidades }: Record<string, unknown>,
    guns = 0
  ): Army {
    const party = this.renown.camped(town.owner, town.id);
    const going = drawn(town.troops, troops as Troops, unidades, party);
    return going ? army(going, guns) : refuse("No tenés tantas tropas ahí.");
  }

  private spare(town: Town, troops: Army) {
    const party = this.renown.camped(town.owner, town.id);
    if (troops.some((n, i) => n > (town.troops[i] ?? 0))) {
      refuse("No tenés tantas tropas ahí.");
    }
    // They are common soldiers, and the units do not stand in for them.
    const [here, going] = [split(town.troops), split(troops)];
    if (party.some((n, i) => going[i] && going[i] > here[i] - n)) {
      refuse("Los de la partida solo van con tu caudillo.");
    }
    return party;
  }

  /** The soldiers chosen for an errand, if they are there. With the caudillo
   * goes also whoever follows them, unless they are told to stay. */
  private muster(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ): { party: boolean; troops: Army } {
    if (!naturals(order.troops, 3, 1e6)) {
      return refuse("Elegí las tropas.");
    }
    const hero = order.hero === true;
    const chosen = this.picked(town, order, this.hitched(town, order));
    const followers = this.spare(town, chosen);
    const party = hero && order.partida !== false && count(followers) > 0;
    const troops = party ? add(chosen, followers) : chosen;
    if (hero && (player.home !== town.id || player.healed > now)) {
      refuse("Tu caudillo no está disponible en ese asentamiento.");
    }
    if (!(count(troops) || hero)) {
      refuse("Elegí al menos un soldado.");
    }
    if (party && this.fighting(town.id)) {
      refuse("Tu partida está peleando. Esperá a que termine la batalla.");
    }
    return { party, troops };
  }

  /** Whether an attack is allowed, and what it costs the attacker's shield.
   * About what is out of sight they find out when they get there. */
  private declare(
    player: Player,
    place: {
      band: number;
      post: Post | undefined;
      target: Town | undefined;
      x: number;
      y: number;
    },
    now: number
  ) {
    const { band, post, target, x, y } = place;
    if (this.reign.over(now)) {
      refuse("La guerra terminó en Caseros. Ya no se ataca a nadie.");
    }
    this.revere(target, now);
    const known = this.spot(player, x, y, now);
    if (!(band || rule(14, x, y) || known)) {
      refuse(
        this.sacked(x, y) ||
          "Ahí no ves a nadie. Mandá a mirar antes de atacar."
      );
    }
    if ((target ?? post)?.owner === player.id) {
      refuse(target ? "Ese asentamiento es tuyo." : "Ese puesto es tuyo.");
    }
    if (known === "live") {
      if (!(target || post || band)) {
        refuse(this.sacked(x, y) || "Ahí no hay a quién atacar.");
      }
      const foe = this.player((target ?? post)?.owner ?? null);
      if (!foe) {
        return;
      }
      this.confront(player, foe, this.isExposed(target, post), now);
    } else if (band) {
      return;
    } else {
      this.honour(player, x, y, now);
    }
    if (player.shield > now) {
      this.storeHero({ ...player, shield: now }, now);
    }
  }

  /** Whether a caudillo can go against another one. */
  private revere(target: Town | undefined, now: number) {
    if (target && this.regions.isGreat(target.city, now)) {
      refuse(
        `${target.name} es una metrópoli: no se ataca ni se gobierna. Su favor se gana comerciando.`
      );
    }
  }

  /** A pact is kept also with those who are out of sight, if one remembers that
   * the place is theirs. So is the peace of a faction until the revision opens,
   * or an army could leave before and get there afterwards. */
  private honour(player: Player, x: number, y: number, now: number) {
    const foe = this.believed(player, x, y, now);
    const pact = foe && this.embassy.pacts.forbids("ataque", player, foe);
    if (pact) {
      refuse(pact);
    }
    if (foe && this.bond(player, foe, now) === "faccion") {
      refuse(`${foe.user} es de tu misma facción.`);
    }
  }

  /** Who rules a place, as far as somebody knows. */
  private believed(player: Player, x: number, y: number, now: number) {
    if (this.spot(player, x, y, now) === "live") {
      const place = this.townAt(x, y) ?? this.postAt(x, y);
      return this.player(place?.owner ?? null);
    }
    const { posts, towns } = this.mind(player.id, now);
    const cell = cellOf(x, y);
    return this.named(towns[cell]?.what[6] ?? posts[cell]?.what[6]);
  }

  private named(user: unknown) {
    const [found] =
      typeof user === "string" && user
        ? this.rows<Player>("SELECT * FROM player WHERE user=?", user)
        : [];
    return found as Player | undefined;
  }

  /** An attack on whoever they have a pact with, and they know it. */
  private betray(player: Player, x: number, y: number, now: number) {
    const foe = this.believed(player, x, y, now);
    if (foe && this.embassy.pacts.have(player.id, foe.id)) {
      this.embassy.betray(player, foe, now);
      this.note("pacto:traicion", now);
    }
  }

  /** What keeps two caudillos from fighting each other, if anything does. A
   * faction only does until the revision opens. */
  private bond(a: Player, b: Player, now: number) {
    if (this.embassy.pacts.have(a.id, b.id)) {
      return "pacto";
    }
    if (this.reign.allied(a, b, now)) {
      return "coalicion";
    }
    if (this.sieges.book.truceOf(a.id, b.id, now)) {
      return "tregua";
    }
    return a.leader.faction === b.leader.faction && !isRevised(this.env, now)
      ? "faccion"
      : "";
  }

  /** Whether a caudillo can go against another one. `act` is what they want to
   * do, as pactos.ts calls it. */
  private confront(
    player: Player,
    foe: Player,
    city: boolean,
    now: number,
    act = "ataque"
  ) {
    const bond = this.bond(player, foe, now);
    const pact = this.embassy.pacts.forbids(act, player, foe);
    if (pact) {
      refuse(pact);
    }
    if (bond === "tregua") {
      refuse(`Tenés un acuerdo con ${foe.user}. Mientras dure no se atacan.`);
    }
    if (bond === "faccion") {
      refuse(`${foe.user} es de tu misma facción.`);
    }
    if (bond === "coalicion") {
      refuse(`${foe.user} está con vos en la Coalición.`);
    }
    if (foe.shield > now && !city) {
      refuse(`${foe.user} todavía está bajo protección de principiante.`);
    }
  }

  /** Why nobody can be fought where a camp of outlaws used to be. */
  private sacked(x: number, y: number) {
    return rule(15, x, y, this.isOld())
      ? "Ese campamento ya lo saquearon. Los bandoleros van a volver."
      : "";
  }

  /** Whether some more soldiers fit in a post. */
  private room(post: Post, troops: Army, hero: boolean) {
    if (hero) {
      refuse("Tu caudillo no se queda en un puesto.");
    }
    if (troops[GUNS]) {
      refuse("En un puesto no hay lugar para cañones.");
    }
    if (!count(post.troops)) {
      refuse("Está abandonado. Levantalo de nuevo, con víveres.");
    }
    if (count(post.troops) + count(troops) > rule(55, post.kind, 1)) {
      refuse(`Ahí entran hasta ${rule(55, post.kind, 1)} soldados.`);
    }
  }

  private settlers(
    player: Player,
    town: Town,
    x: number,
    y: number,
    name: string,
    now: number
  ) {
    // Carts from before 2027 found as they used to.
    const cart = town.troops[3] > 0;
    const rank = this.reach(player.id).planned;
    if (!cart) {
      this.mayFound(player, town);
    }
    this.respect(player, this.church.near(x, y), now);
    if (this.veins.at(x, y)) {
      refuse("Ahí hay un lugar rico: se manda gente a trabajarlo.");
    }
    if (this.isReformed && isPass({ x, y })) {
      refuse("Encima de un paso no se puede fundar. Al lado, sí.");
    }
    // Neighbours that nobody has seen are a surprise for later.
    const isFree = rule(24, x, y, this.isOld(now));
    if (!isFree || this.neighbours(player, x, y, now)) {
      refuse("Ahí no se puede fundar. Buscá un lugar libre, sin vecinos.");
    }
    let load = nothing();
    let camp: Expedition | undefined;
    if (cart) {
      town.troops[3] -= 1;
      this.store(town);
    } else {
      const { barred, folk, load: goods } = expedition(rank);
      const leaving = folk.map((n) => -n);
      if (joined(town.folk, leaving).slice(0, folk.length).some(below)) {
        refuse(
          `Se van familias enteras, ${headcount(folk)} personas, y en ${town.name} no alcanza la gente.`
        );
      }
      load = goods as Goods;
      camp = { folk, rank };
      this.gather(town, leaving);
      // Whoever was about to come goes with them.
      town.barred = Math.max(
        town.barred,
        now + Math.round((barred * HOUR) / this.haste)
      );
      this.pay(town, load);
      this.note("expedicion", now);
    }
    const crew: Army = [0, 0, 0, 1, 0];
    this.depart(
      {
        fx: town.x,
        fy: town.y,
        hero: 0,
        kind: "fundar",
        loot: load,
        name,
        origin: town.id,
        owner: player.id,
        play: 0,
        trip: { camp },
        troops: cart ? crew : army([]),
        x,
        y,
      },
      this.pace(player, crew, false),
      now
    );
  }

  /** Whether somebody may send an expedition from a town. */
  private mayFound(player: Player, town: Town) {
    const { limit, planned } = this.reach(player.id);
    if (town.levels[HOME] < rule(10, CART)) {
      refuse(`Necesitás la comandancia en nivel ${rule(10, CART)}.`);
    }
    if (planned >= limit) {
      refuse("Subí otra comandancia a nivel 5 o 10 para poder fundar uno más.");
    }
  }

  /** Another town of the same person, and what to take there. */
  private cargo(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const target = natural(order.to, 1e9) ? this.town(order.to) : undefined;
    if (!target || target.owner !== player.id || target.id === town.id) {
      return refuse("Elegí otro asentamiento tuyo.");
    }
    // A page that was open before the hides still sends four.
    const load = Array.isArray(order.goods)
      ? [...order.goods, 0].slice(
          0,
          Math.max(YIELDS.length, order.goods.length)
        )
      : [];
    const { generos = noWares(), horses = 0, mules = 0 } = order;
    if (
      !(
        naturals(load, YIELDS.length, 1e6) &&
        naturals(generos, noWares().length, 1e6) &&
        natural(horses, 1000) &&
        natural(mules, 1000) &&
        sum(load) + sum(generos as Wares) + horses + mules
      )
    ) {
      return refuse("Elegí cuánto mandar.");
    }
    const wares = unlessNone(generos as Wares);
    if (wares && this.reformed(now) === undefined) {
      return outdated();
    }
    return { animals: { horses, mules, wares }, load: load as Goods, target };
  }

  private trade(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const { animals, load, target } = this.cargo(player, town, order, now);
    if (!town.levels[SHOP]) {
      refuse("Necesitás un mercado.");
    }
    this.haul(town, sum(load) + sum(animals.wares ?? []));
    this.lendOut(town, animals);
    const trip = { ...animals, ...readWay(order) };
    this.ship(player, town, target, load, trip, now, order.escolta);
    if (animals.horses + animals.mules) {
      this.note("animales:enviados", now);
    }
    if (animals.wares) {
      this.note("generos:enviados", now);
    }
  }

  /** Some animals leave a town, which is kept without them. Those that went with
   * an expedition are not in it any more, so nobody can take them twice. */
  private lendOut(town: Town, animals: Drove) {
    const missing = lendHerd(town, animals);
    if (missing) {
      refuse(missing);
    }
    this.store(town);
  }

  private ship(
    player: Player,
    town: Town,
    target: Town,
    loot: Goods,
    trip: March["trip"],
    now: number,
    escort?: unknown
  ) {
    this.pay(town, loot);
    this.depart(
      {
        fx: town.x,
        fy: town.y,
        hero: 0,
        kind: "comercio",
        loot,
        name: "",
        origin: town.id,
        owner: player.id,
        play: 0,
        trip,
        troops: this.crossing.escort(town, escort, now),
        x: target.x,
        y: target.y,
      },
      carting(player.leader.faction, town),
      now
    );
  }

  /** Great works begin with the general revision, like what they ask for. */
  private master(town: Town, order: Record<string, unknown>, now: number) {
    if (!this.reformed(now)) {
      outdated();
    }
    this.masters.obey(town, order, now);
  }

  /** What the great works need from the rest of the world. */
  private builders() {
    return new Masters<Town>({
      back: (town, load, isLeaving, now) => {
        const before = town.res;
        if (isLeaving) {
          town.res = add(town.res, load);
        } else {
          this.stow(town, load);
        }
        weigh(
          this.sql,
          dayOf(now),
          "gasta",
          town.res.map((v, r) => before[r] - v)
        );
      },
      drop: (town, { id }, now) => {
        const [job] = this.rows<Job>("SELECT * FROM job WHERE id=?", id);
        this.sql.exec("DELETE FROM job WHERE id=?", id);
        this.log.finish(town.owner as string, "work", this.taskOf(town, job), {
          at: now,
          cut: true,
        });
      },
      hasChapel: (town, now) =>
        (this.church.chapel(town)?.done ?? Number.POSITIVE_INFINITY) <= now,
      isBesieged: (town) => this.sieges.isBesieged(town),
      jobs: (owner) =>
        this.rows<Job>(
          "SELECT * FROM job WHERE kind='mayor' AND town IN (SELECT id FROM town WHERE owner=?) ORDER BY id",
          owner
        ),
      mending: (town) => sum(this.jobs(town, "brecha").map((j) => j.qty)),
      note: (what, now) => this.note(what, now),
      pay: (town, price) => this.pay(town, price),
      queue: (town, kind, { place, qty, seconds }, now) =>
        this.queue(town, kind, place, qty, seconds, now),
      refuse,
      store: (town) => this.store(town),
      town: (id) => this.town(id),
      weather: (town, now) => this.weather(WORKING, town.x, town.y, now),
    });
  }

  /** What the trade with the cities needs from the rest of the world. */
  /** Carts that go to trade in a city. */
  private sendToCity(
    home: Town,
    trade: Trading,
    loot: number[],
    trip: Drove & Choice & { escolta?: unknown; run?: string },
    now: number
  ) {
    const { id: origin, owner, x: fx, y: fy } = home;
    this.depart(
      {
        fx,
        fy,
        hero: 0,
        kind: "abasto",
        loot: loot as Goods,
        name: CITY_NAMES[trade.city - 1],
        origin,
        owner: owner ?? "",
        play: 0,
        trip: { ...trip, trade },
        troops: this.crossing.escort(
          home,
          trip.run ? this.crossing.fixed(home, trip.run, now) : trip.escolta,
          now
        ),
        x: rule(22, trade.city, 0),
        y: rule(22, trade.city, 1),
      },
      carting(this.player(owner)?.leader.faction, home),
      now
    );
  }

  /** The great cities as they see what comes from each region. */
  private bourse(host: Host) {
    return new Lonja<Town>({
      ...host,
      chapter: (now) => this.regions.chapter(now) ?? 0,
      extra: (town, now) => this.regions.helps(town, SALES, now),
      fame: (owner, city, now) => this.commerce.value(owner, city, now),
      going: (owner) =>
        this.marchesOf(owner).flatMap(({ kind, loot, trip }) =>
          kind === "abasto" && trip.trade?.ware !== undefined
            ? [{ ...trip, loot, trade: trip.trade }]
            : []
        ),
      haul: (town, load) => this.haul(town, load),
      name: (city) => CITY_NAMES[city - 1],
      note: (what, now) => this.note(what, now),
      over: (now) => this.reign.over(now),
      pay: (town, price) => this.pay(town, price),
      praise: (owner, city, units, now) =>
        this.commerce.sold(owner, city, units, now),
      refuse,
      report: (owner, now, data) => this.report(owner, now, data),
      send: (town, trade, loot, trip, now) =>
        this.sendToCity(town, trade, loot, trip, now),
    });
  }

  private merchants(host: Host) {
    type Load = Pick<March, "fx" | "fy" | "kind" | "name" | "origin" | "trip">;
    const send = (
      town: Town,
      { x, y }: { x: number; y: number },
      loot: number[],
      more: Load,
      now: number
    ) => {
      const load = { ...more, hero: 0, loot: loot as Goods, play: 0 };
      this.depart(
        { ...load, owner: town.owner ?? "", troops: army([]), x, y },
        carting(this.player(town.owner)?.leader.faction, town),
        now
      );
    };
    return new Commerce<Town>({
      escort: (owner, run) => this.crossing.plan(owner, run),
      cancelEscort: (run) => this.crossing.cancel(run),
      schedule: (t, run, escort, now) =>
        this.crossing.schedule(t, run, escort, now),
      ...host,
      carts: (town) => this.carts(town),
      chapter: (now) => this.regions.chapter(now),
      crises: (city) => this.fortunes.lately(city),
      end: () => this.began + (rule(73) * 24 * HOUR) / this.haste,
      hasDroves: (city, now) => this.regions.hasDroves(city, now),
      helped: (event, owner) => this.fortunes.helped(event, owner),
      helps: (town, perk, now) => this.regions.helps(town, perk, now),
      isOpen: (city, now) => this.regions.isOpen(city, now),
      liked: (city, now) => {
        if (this.regions.isGreat(city, now)) {
          this.favour.weigh(city, now);
        }
      },
      marching: (owner, { x, y }) =>
        this.heading(x, y).some(
          (m) => m.owner === owner && m.kind === "ataque"
        ) ||
        this.rows(
          "SELECT 1 FROM battle WHERE owner=? AND x=? AND y=?",
          owner,
          x,
          y
        ).length > 0,
      names: CITY_NAMES,
      note: (what, now) => this.note(what, now),
      isOut: (owner, run, city) =>
        this.isReformed &&
        this.marchesOf(owner).some(
          ({ trip }) =>
            trip.run === run ||
            (trip.auto && !trip.run && trip.trade?.city === city)
        ),
      offered: (owner, city) =>
        this.marchesOf(owner).flatMap(({ kind, loot, trip }) => {
          const { city: to, price } = trip.trade ?? {};
          return kind === "abasto" && to === city && price
            ? [{ gold: loot[GOLD], price }]
            : [];
        }),
      pay: (town, price) => this.pay(town, price),
      player: (id) => this.player(id),
      refuse,
      report: (owner, now, data) => this.report(owner, now, data),
      send: (town, trade, loot, trip, now) =>
        this.sendToCity(town, trade, loot, trip, now),
      settle: (town, now) => this.settle(town, now),
      // They do not take the carts of any market.
      ship: ({ x: fx, y: fy }, town, loot, now) => {
        const from = { fx, fy, name: "", origin: 0, trip: {} };
        send(town, town, loot, { ...from, kind: "comercio" }, now);
      },
      space: (town) => this.space(town),
      spaced: (hours) => this.spaced(hours),
      stow: (town, load) => this.stow(town, load),
      town: (id) => this.town(id),
      townAt: (x, y) => this.townAt(x, y),
      townsOf: (owner) => this.townsOf(owner),
    });
  }

  // Loads that leave on their own ---------------------------------------------

  /** Hours of the clock on the wall, which are the same in every world. */
  private spaced(hours: number) {
    return Math.round((hours * HOUR) / this.rush);
  }

  /** From now on some goods leave every few hours, the first ones at once, or
   * every day at the time they ask for. */
  private schedule(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const { animals, load, target } = this.cargo(player, town, order, now);
    if (animals.horses + animals.mules) {
      refuse("Los animales se mandan de a una vez.");
    }
    const all = wholeLoad(load, { wares: animals.wares });
    const { every, first = now } = order;
    if (!EVERY.some((n) => n === every)) {
      return refuse("Elegí cada cuánto mandar.");
    }
    if (
      !natural(first, Number.MAX_SAFE_INTEGER) ||
      first < now - this.spaced(24) ||
      first > now + this.spaced(24)
    ) {
      return refuse("Elegí a qué hora mandar.");
    }
    const most = this.wagons(town, now);
    if (!town.levels[SHOP] || sum(all) > most) {
      refuse(
        town.levels[SHOP]
          ? `En tus carretas entran ${most} por viaje.`
          : "Necesitás un mercado."
      );
    }
    const others = this.convoysOf(player.id).filter((c) => c.town === town.id);
    if (others.length >= CONVOYS) {
      refuse(`Ese mercado ya tiene ${CONVOYS} envíos programados.`);
    }
    // A clock that is behind asks for a time that has just gone by.
    const start = first < now - 60_000 ? first + this.spaced(24) : first;
    const { pass, way } = readWay(order);
    const [{ id }] = this.rows<{ id: number }>(
      "INSERT INTO convoy (owner,town,target,loot,every,at,pass,way,sent,why) VALUES (?,?,?,?,?,?,?,?,-1,'') RETURNING id",
      player.id,
      town.id,
      target.id,
      JSON.stringify(all),
      every as number,
      Math.max(start, now),
      pass,
      JSON.stringify(way ?? {})
    );
    this.crossing.schedule(town, `envio:${id}`, order.escolta, now);
    this.convoy = undefined;
    if (start <= now) {
      this.loadUp(id, now);
    }
  }

  private dropConvoy(id: number) {
    this.crossing.cancel(`envio:${id}`);
    this.sql.exec("DELETE FROM convoy WHERE id=?", id);
    this.convoy = undefined;
  }

  private convoysOf(owner: string) {
    return this.rows<Convoy>(
      "SELECT * FROM convoy WHERE owner=? ORDER BY id",
      owner
    );
  }

  private suspend(owner: string, order: Record<string, unknown>) {
    const found = this.convoysOf(owner).find((c) => c.id === order.convoy);
    if (!found) {
      return refuse("Ese envío ya no está.");
    }
    this.dropConvoy(found.id);
  }

  /** What still fits in the store of a town, with what is on its way there.
   * Whatever is over that would be lost. */
  private space(town: Town) {
    const cap = rule(4, town.levels[STORE]);
    const coming = this.heading(town.x, town.y).filter(
      (m) => m.kind === "comercio" || m.kind === "venta"
    );
    const room = (has: number[], loads: (number[] | undefined)[]) =>
      has.map((v, r) =>
        Math.max(0, Math.floor(cap - v - sum(loads.map((l) => l?.[r] ?? 0))))
      );
    const goods = room(
      town.res,
      coming.map((m) => m.loot)
    );
    const wares = room(
      town.wares.stock,
      coming.map((m) => m.trip.wares)
    );
    // No animals go in them, but they have their place in a load.
    return [...goods, 0, 0, ...wares];
  }

  /** Whether the last carts of a schedule are still on the road. Those that left
   * before they said of which one they were go between the same towns. */
  private isOut(run: string, { owner, target, town }: Convoy) {
    const to = this.town(target);
    return this.marchesOf(owner).some(
      ({ kind, origin, trip, x, y }) =>
        trip.run === run ||
        (trip.auto &&
          !trip.run &&
          kind === "comercio" &&
          origin === town &&
          x === to?.x &&
          y === to.y)
    );
  }

  /** The time has come for one of them, and nobody asked for it right now. If it
   * cannot go it waits for its next turn and its owner is told: an order of one
   * caudillo never stops the world for the others. */
  private sendLoad(id: number, now: number) {
    const told = this.outbox;
    try {
      this.ctx.storage.transactionSync(() => this.loadUp(id, now));
      return;
    } catch (cause) {
      // What was undone must not be remembered, but for what was told before.
      this.forgetAll();
      this.outbox = told;
      if (!(cause instanceof Refusal)) {
        console.error("convoy", id, cause);
      }
      this.putOff(id, now, cause instanceof Refusal ? cause.message : "");
    }
  }

  private putOff(id: number, now: number, cause: string) {
    const [{ every, owner, target, town, warned }] = this.rows<Convoy>(
      "SELECT every, owner, target, town, warned FROM convoy WHERE id=?",
      id
    );
    this.sql.exec(
      "UPDATE convoy SET at=?, sent=0, why='galpon', warned=1 WHERE id=?",
      now + this.spaced(every),
      id
    );
    this.convoy = undefined;
    if (!warned) {
      this.report(owner, now, {
        cause,
        every,
        from: this.town(town)?.name,
        kind: "demora",
        place: this.town(target)?.name,
      });
    }
  }

  /** It takes what there is, up to what fits there and in the carts that are
   * free, and nobody goes hungry or unpaid because of it. */
  private loadUp(id: number, now: number) {
    const [convoy] = this.rows<Convoy>("SELECT * FROM convoy WHERE id=?", id);
    const { every, loot, owner, pass, warned, way } = convoy;
    const player = this.player(owner);
    const town = this.town(convoy.town);
    const target = this.town(convoy.target);
    if (!player || town?.owner !== owner || target?.owner !== owner) {
      this.dropConvoy(id);
      return;
    }
    if (this.sieges.isBesieged(town.id) || this.sieges.isBesieged(target.id)) {
      // They wait until nobody is around any of the two.
      this.sql.exec(
        "UPDATE convoy SET at=?, sent=0, why='cerco' WHERE id=?",
        now + this.spaced(every),
        id
      );
      this.convoy = undefined;
      return;
    }
    const run = `envio:${id}`;
    if (this.isReformed && convoy.sent >= 0 && this.isOut(run, convoy)) {
      this.sql.exec(
        "UPDATE convoy SET at=?, why='demora', warned=1 WHERE id=?",
        now + this.spaced(every),
        id
      );
      this.convoy = undefined;
      if (!warned) {
        this.report(owner, now, {
          every,
          from: town.name,
          kind: "demora",
          place: target.name,
        });
      }
      return;
    }
    this.settle(town, now);
    this.settle(target, now);
    // Bread and wages for a while stay in the town, and what its army wears: a
    // cloth for each soldier, which is what it lasts.
    const { rates } = this.grow(town, now);
    const kept = loot.map((n, kind) => {
      if (n && kind === FIRST_WARE + CLOTH) {
        return this.dependents(town).clad + count(fighters(town.troops));
      }
      return kind === 0 || kind === 2
        ? (Math.max(0, -rates[kind]) * HUNGER) / HOUR
        : 0;
    });
    const space = this.space(target);
    // Goods, and after the animals the wares of the regions if it takes any.
    const there = loot.map((n, kind) => {
      const ware = wareIn(kind);
      const has = ware < 0 ? town.res[kind] : town.wares.stock[ware];
      const free = (has ?? 0) - Math.max(0, kept[kind]);
      return Math.max(0, Math.min(n, Math.floor(free)));
    });
    const fit = there.map((n, kind) => Math.min(n, space[kind] ?? 0));
    const part = Math.min(1, this.carts(town) / Math.max(1, sum(fit)));
    const load = fit.map((n) => Math.floor(n * part));
    let why: Convoy["why"] = sum(there) < sum(loot) ? "galpon" : "";
    if (part < 1) {
      why = "carretas";
    } else if (sum(fit) < sum(there)) {
      why = "lleno";
    }
    this.sql.exec(
      "UPDATE convoy SET at=?, sent=?, why=? WHERE id=?",
      now + this.spaced(every),
      sum(load),
      why,
      id
    );
    this.convoy = undefined;
    if (sum(load)) {
      const wares = unlessNone(load.slice(FIRST_WARE));
      this.lendOut(town, { wares });
      const trip = { auto: true, pass, run, wares, way };
      const plain = goods((r) => load[r]);
      this.ship(
        player,
        town,
        target,
        plain,
        trip,
        now,
        this.crossing.fixed(town, run, now)
      );
    }
  }

  /** What the carts of a market can still take. Those on the road, and those
   * loaded with what is on offer, are busy. */
  private carts(town: Town) {
    if (!town.levels[SHOP] || this.sieges.isShut(town.id)) {
      return 0;
    }
    const away = this.departed(town.id).filter((m) => HAULS.has(m.kind));
    return Math.max(
      0,
      this.wagons(town, town.at) -
        sum(
          away.map(({ loot, trip }) =>
            Math.max(sum(loot) + sum(trip.wares ?? []), trip.trade?.hold ?? 0)
          )
        ) -
        sum(
          this.offersOf(town.id).map(({ terms: [kind, n] }) => freight(kind, n))
        )
    );
  }

  /** What all the carts of a market take, with those of a great city close by. */
  private wagons(town: Town, now: number) {
    const more = 1 + this.regions.helps(town, CARTWRIGHTS, now);
    return Math.floor(
      (rule(21, town.levels[SHOP]) + giftOf(town, WORK.market, 2)) *
        (more + giftOf(town, WORK.sawmill, 1))
    );
  }

  private haul(town: Town, load: number) {
    const free = this.carts(town);
    if (load > free) {
      refuse(
        town.levels[SHOP]
          ? `Tus carretas pueden llevar ${free} más.`
          : "Necesitás un mercado."
      );
    }
  }

  /** The same with a great city close by. Nobody ever gets as much as they give,
   * so there is nothing to gain from going round and round. */
  private finest(town: Town, rate: number, now: number) {
    const more = 1 + this.regions.helps(town, CHANGE, now);
    return Math.max(rate, Math.min(rule(652, 2), rate * more));
  }

  private exchange(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const { amount, give, take } = order;
    if (
      !(
        natural(give, HIDES) &&
        natural(take, HIDES) &&
        give !== take &&
        natural(amount, 1e6) &&
        amount
      )
    ) {
      return refuse("Elegí qué cambiar.");
    }
    if (!town.levels[SHOP]) {
      refuse("Necesitás un mercado.");
    }
    const usual = rule(
      81,
      town.levels[SHOP],
      this.dayAt(now),
      this.reign.customs(player, now)
    );
    const better = rule(308, usual, working(town, EMPORIUM));
    const rate =
      this.fortunes.on(town.city)?.kind === FAIR
        ? Math.max(better, rule(167))
        : this.finest(town, better, now);
    this.pay(town, only(give, amount));
    town.res[take] = Math.max(
      town.res[take],
      Math.min(
        rule(4, town.levels[STORE]),
        town.res[take] + Math.floor(amount * rate)
      )
    );
    this.store(town);
  }

  // Markets -------------------------------------------------------------------

  private offersOf(town: number) {
    return this.rows<Happening>(
      "SELECT * FROM happening WHERE town=? AND kind='oferta'",
      town
    );
  }

  private offer(id: unknown) {
    const [found] = natural(id, 1e12)
      ? this.rows<Happening>(
          "SELECT * FROM happening WHERE id=? AND kind='oferta'",
          id
        )
      : [];
    return found ?? refuse("Ese trato ya no está.");
  }

  private take(offer: Happening) {
    this.sql.exec("DELETE FROM escolta WHERE offer=?", offer.id);
    this.sql.exec("DELETE FROM happening WHERE id=?", offer.id);
    this.stalls = undefined;
  }

  /** Whether a market goes as far as another town. With animals, on whichever
   * side of the deal, it goes much farther. */
  private near(
    from: Pick<Town, "land" | "levels" | "owner" | "shops" | "x" | "y"> & {
      faction: number;
      grand?: Grand;
    },
    town: Town,
    faction: number,
    [give, , ask]: number[]
  ) {
    const far = Math.hypot(from.x - town.x, from.y - town.y);
    const reach = rule(49, from.levels[SHOP], Number(from.faction === faction));
    // Animals and what comes from another region are dealt with from afar.
    const isRare = [give, ask].some((kind) => isBeast(kind) || isWare(kind));
    const cells = reach * (isRare ? rule(332) : 1);
    const late = far - working(from, EMPORIUM) - giftOf(from, WORK.market, 1);
    // What a great city adds is only looked up if it could be enough.
    return (
      late <= cells ||
      (late <= cells * (1 + rule(644, REACH)) &&
        late <= cells * (1 + this.regions.helps(from, REACH, town.at)))
    );
  }

  /** One side of a deal leaves a town: goods in its carts, or animals. */
  private hand(town: Town, kind: number, amount: number) {
    this.haul(town, freight(kind, amount));
    if (isBeast(kind) || isWare(kind)) {
      this.lendOut(town, drove(kind, amount));
      return;
    }
    this.pay(town, only(kind, amount));
  }

  private dealer(town: Town) {
    if (town.levels[SHOP] < DEALER) {
      refuse(`Necesitás el mercado en nivel ${DEALER}.`);
    }
  }

  private propose(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const { ask, asked, give, given } = order;
    const last = this.reformed(now) === undefined ? MULE : LAST_KIND;
    if (
      !(
        natural(give, last) &&
        natural(ask, last) &&
        give !== ask &&
        natural(given, 1e6) &&
        natural(asked, 1e6) &&
        given &&
        asked
      )
    ) {
      return refuse("Elegí qué das y qué pedís.");
    }
    this.dealer(town);
    const [mine, theirs] = [given * worthOf(give), asked * worthOf(ask)];
    const most = rule(50);
    if (Math.max(mine / theirs, theirs / mine) > most) {
      const beast = [give, ask].some(isBeast);
      const worth = [give, ask]
        .filter(isWare)
        .map(
          (k) => `cada unidad de ${WARES[wareIn(k)].name} como ${worthOf(k)}`
        );
      if (beast) {
        worth.push(
          `cada caballo como ${worthOf(HORSE)}`,
          `cada mula como ${worthOf(MULE)}`
        );
      }
      refuse(
        `Un trato es, como mucho, de ${most} a uno${worth.length ? `, contando ${listed(worth)}` : ""}.`
      );
    }
    if (this.offersOf(town.id).length >= OFFERS) {
      refuse(`Ese mercado ya tiene ${OFFERS} tratos ofrecidos.`);
    }
    const { to = 0 } = order;
    const target =
      to === 0 || to === KIN
        ? undefined
        : this.client(player, town, order, now);
    this.hand(town, give, given);
    const terms: Terms = [give, given, ask, asked];
    this.put({
      kind: "oferta",
      level: target?.id ?? (to === KIN ? KIN : 0),
      owner: player.id,
      since: now,
      terms,
      town: town.id,
      until: now + Math.round(OPEN / this.haste),
      x: town.x,
      y: town.y,
    });
    const escort = this.crossing.escort(town, order.escolta, now);
    if (count(escort)) {
      this.sql.exec(
        "INSERT INTO escolta VALUES(last_insert_rowid(),?)",
        JSON.stringify(escort.slice(0, 3))
      );
    }
    this.stalls = undefined;
    this.note("oferta", now);
    if (target?.owner) {
      this.report(target.owner, now, {
        from: town.name,
        kind: "oferta",
        place: target.name,
        terms,
        user: player.user,
      });
    }
  }

  /** The town of somebody else that an offer is meant for. */
  private client(
    player: Player,
    town: Town,
    { ask, give, to }: Record<string, unknown>,
    now: number
  ) {
    const terms = [Number(give), 0, Number(ask)];
    const target = natural(to, 1e9) ? this.town(to) : undefined;
    const other = this.player(target?.owner ?? null);
    if (
      !(target && other) ||
      other.id === player.id ||
      !this.spot(player, target.x, target.y, now)
    ) {
      return refuse("Elegí el pueblo de otro caudillo.");
    }
    const { faction } = player.leader;
    if (!this.near({ ...town, faction }, target, other.leader.faction, terms)) {
      refuse(`${target.name} queda demasiado lejos para tu mercado.`);
    }
    if (target.levels[SHOP] < DEALER) {
      refuse(`${target.name} no tiene un mercado de nivel ${DEALER}.`);
    }
    return target;
  }

  private accept(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const offer = this.offer(order.offer);
    if (offer.owner === player.id) {
      refuse("Ese trato es tuyo.");
    }
    if (offer.level > 0 && offer.level !== town.id) {
      refuse("Ese trato es para otro pueblo.");
    }
    this.dealer(town);
    const seller = this.player(offer.owner);
    const from = this.town(offer.town);
    if (!(seller && from) || from.owner !== seller.id) {
      return refuse("Ese trato ya no está.");
    }
    const { faction } = seller.leader;
    // Before anything that tells who offers it.
    if (offer.level === KIN && faction !== player.leader.faction) {
      refuse("Ese trato es solo para otra facción.");
    }
    if (
      !this.near({ ...from, faction }, town, player.leader.faction, offer.terms)
    ) {
      refuse(`${from.name} queda demasiado lejos.`);
    }
    const [give, given, ask, asked] = offer.terms;
    this.hand(town, ask, asked);
    const escort = this.rows<{ troops: Troops }>(
      "SELECT troops FROM escolta WHERE offer=?",
      offer.id
    )[0];
    if (escort) {
      this.settle(from, now);
    }
    this.take(offer);
    try {
      this.sell(
        seller,
        from,
        town,
        loadOf(give, given),
        now,
        this.crossing.escort(from, escort?.troops, now)
      );
    } catch (error) {
      if (escort && error instanceof Refusal) {
        throw new ExpiredEscort(offer);
      }
      throw error;
    }
    this.sell(
      player,
      town,
      from,
      loadOf(ask, asked),
      now,
      this.crossing.escort(town, order.escolta, now)
    );
    if (isBeast(give) || isBeast(ask)) {
      const far = Math.hypot(from.x - town.x, from.y - town.y) > REMOTE;
      this.note(far ? "trato:animales:lejos" : "trato:animales", now);
    }
    if (isWare(give) || isWare(ask)) {
      this.note("trato:generos", now);
    }
    // Whoever deals with somebody learns where they live.
    this.meet(seller.id, town, now);
    this.meet(player.id, from, now);
    this.note("trato:cerrado", now);
  }

  /** What the limit of tolls between two people needs from the world. */
  private duties() {
    return new Dues({
      haste: () => this.haste,
      most: (owner) => mostGiven(this.made(owner)),
      nameOf: (id) => this.player(id)?.user ?? "",
      rows: (query, ...values) => this.rows(query, ...values),
      since: (now) => this.reformed(now) ?? Number.MAX_SAFE_INTEGER,
      write: (query, ...values) => {
        this.sql.exec(query, ...values);
      },
    });
  }

  /** What the requests between friends need from the rest of the world. */
  private friends() {
    return new Support<Town>({
      lend: (from, to, troops, plea, now) => {
        this.lend(
          from,
          to,
          troops,
          { plea: { id: plea, n: count(troops) } },
          now
        );
        this.note("tropa:prestada", now);
      },
      lent: (town) => {
        const many = new Map<string, number>();
        const coming = this.heading(town.x, town.y).filter(
          (m) => isLent(m) && !m.trip.offered && m.trip.gift === town.owner
        );
        const there = this.lent.in(town.id).filter((g) => !offered(g));
        for (const { owner, troops } of [...there, ...coming]) {
          many.set(owner, (many.get(owner) ?? 0) + count(troops));
        }
        return [...many];
      },
      haste: () => this.haste,
      helps: (a, b) => {
        const [one, other] = [this.player(a), this.player(b)];
        return Boolean(one && other && this.helps(one, other));
      },
      makes: (owner) => this.made(owner),
      names: GOOD_NAMES,
      player: (id) => this.player(id),
      refuse,
      rows: (query, ...values) => this.rows(query, ...values),
      // They go as what was sold does, so no outpost turns them back.
      send: (from, to, what, plea, now) => {
        const { n } = plea;
        this.haul(from, n);
        this.pay(from, only(what, n));
        this.depart(
          {
            fx: from.x,
            fy: from.y,
            hero: 0,
            kind: "venta",
            loot: only(what, n),
            name: to.name,
            origin: from.id,
            owner: from.owner ?? "",
            play: 0,
            trip: { gift: to.owner ?? "", plea },
            troops: army([]),
            x: to.x,
            y: to.y,
          },
          carting(this.player(from.owner)?.leader.faction, from),
          now
        );
      },
      space: (town) => this.space(town),
      gave: (giver, owner, now) => {
        if (this.isReformed) {
          this.tolls.reckon(giver, owner, now);
        }
      },
      spare: (giver, owner, now) =>
        this.isReformed
          ? this.tolls.left(giver, owner, now)
          : Number.POSITIVE_INFINITY,
      town: (id) => this.town(id),
      write: (query, ...values) => {
        this.sql.exec(query, ...values);
      },
    });
  }

  // Pacts -----------------------------------------------------------------------

  /** What the towns of somebody make in an hour, of everything. */
  private made(owner: string) {
    const player = this.player(owner);
    return sum(
      this.townsOf(owner).map((t) => sum(this.tilled(t, player).gives))
    );
  }

  /** What pacts need from the rest of the world. */
  private envoys(host: Host) {
    return new Embassy<Town>(
      {
        ...host,
        changed: () => {
          this.gates = undefined;
        },
        dangers: (owner) => this.dangers(owner),
        found: (user) => this.named(user),
        known: ({ id }, now) => {
          const eyes = this.eyes(id);
          const isLive = (p: Place) => sees(eyes, p[1], p[2]);
          const live = this.atlas(now).towns.map(({ place }) => place);
          const old = Object.values(this.mind(id, now).towns);
          return [
            ...live.filter(isLive),
            ...old.map(({ what }) => what).filter((p) => !isLive(p)),
          ];
        },
        live: (town, now) => this.live(town, now),
        makes: (owner) => this.made(owner),
        open: (town) => !this.sieges.isShut(town.id),
        part: (a, b, now) => {
          this.recallFrom(a, b, "pacto", now);
          this.recallFrom(b, a, "pacto", now);
          this.sieges.parted(a, b, now);
        },
        player: (id) => this.player(id),
        refuse,
        report: (owner, at, data) => this.report(owner, at, data),
        requests: ({ id }, owners, now) => {
          const player = this.player(id);
          return player ? this.support.openFor(player, owners, now) : [];
        },
        ride: ({ id }, town, goal, carta, now, insists) => {
          const player = this.player(id);
          if (!player) {
            return;
          }
          const isFree = this.freeAt(id, town, now) > 0;
          if (!insists) {
            if (Math.hypot(goal.x - town.x, goal.y - town.y) > rule(59, 5)) {
              refuse("Queda demasiado lejos para un chasqui.");
            }
            if (!isFree) {
              refuse(
                town.riders
                  ? "Todos tus chasquis están en camino."
                  : `En ${town.name} no hay chasquis. Se entrenan en la posta.`
              );
            }
          }
          const from = this.sieges.parley.sends(player, town, goal, carta, now);
          if (!from) {
            this.embassy.lost(id, carta);
            return;
          }
          const count = Number(
            isFree && (from.id === town.id || this.freeAt(id, from, now) > 0)
          );
          this.gallopTo(player, from, goal, false, now, { carta, count });
        },
        space: (town) => this.space(town),
        stand: (a, b, now) => {
          this.standDownFrom(a, b, now);
          this.standDownFrom(b, a, now);
          this.sieges.standDown(a, b, now);
          this.sieges.standDown(b, a, now);
        },
        store: (town) => this.store(town),
        townsOf: (owner) => this.townsOf(owner),
      },
      this.rush
    );
  }

  /** A letter about a pact gets to where it was going, and the chasqui goes back
   * without it. */
  private handOver(march: March, letter: Letter, now: number) {
    const { carta: _, ...trip } = march.trip;
    march.trip = trip;
    this.sql.exec(
      "UPDATE march SET trip=? WHERE id=?",
      JSON.stringify(trip),
      march.id
    );
    this.track(march.id);
    if (letter.what === "auxilio") {
      this.sieges.parley.plead(march.owner, letter, now);
      return;
    }
    const place = this.townAt(march.x, march.y);
    this.embassy.arrived(march.owner, letter, place?.owner, now);
  }

  /** Armies on their way to any place of somebody. */
  private dangers(owner: string) {
    return [...this.townsOf(owner), ...this.postsOf(owner)].flatMap((place) =>
      this.heading(place.x, place.y)
        .filter((m) => strikes(m) && m.owner !== owner)
        .map(({ arrive, id, owner: foe }) => ({
          arrive,
          foe: this.player(foe)?.user ?? alias(foe),
          id,
          place: place.name,
        }))
    );
  }

  /** The soldiers that somebody lent to somebody else go home, and those who
   * were on their way turn round. Those who are fighting leave afterwards. */
  private recallFrom(
    lender: string,
    host: string,
    why: "ataque" | "pacto",
    now: number
  ) {
    for (const guest of this.lent.of(lender)) {
      if (this.town(guest.town)?.owner !== host) {
        continue;
      }
      if (this.fighting(guest.town)) {
        this.embassy.pacts.dismiss(guest.id, why);
        this.lent.keep({ ...guest, due: now });
      } else {
        this.dislodge(guest, why, now);
      }
    }
    for (const march of this.marchesOf(lender)) {
      if (isLent(march) && march.trip.gift === host) {
        this.turnRound(march, why, now);
      }
    }
  }

  /** Whoever somebody had sent against somebody else comes back, also those who
   * were waiting at the gates. A battle that began goes on to its end. */
  private standDownFrom(owner: string, foe: string, now: number) {
    const player = this.player(owner);
    if (!player) {
      return;
    }
    const isTheirs = (x: number, y: number) =>
      (this.townAt(x, y) ?? this.postAt(x, y))?.owner === foe;
    const tell = (x: number, y: number, troops: Army) =>
      this.report(owner, now, {
        kind: "protegido",
        place: (this.townAt(x, y) ?? this.postAt(x, y))?.name,
        reason: "pacto",
        taken: "pacto",
        troops,
      });
    for (const march of this.marchesOf(owner)) {
      if (
        march.trip.cut &&
        this.marches().get(march.trip.cut.id)?.owner === foe
      ) {
        this.about(player, march, now);
        continue;
      }
      if (!strikes(march)) {
        continue;
      }
      const { word } = march.trip;
      if (isTheirs(march.x, march.y) || (word && isTheirs(word.x, word.y))) {
        const goal = word ?? march;
        tell(goal.x, goal.y, march.troops);
        this.about(player, march, now);
      }
    }
    for (const battle of this.rows<Battle>(
      "SELECT * FROM battle WHERE owner=? AND foeowner=? AND since=0",
      owner,
      foe
    )) {
      const { troops } = this.sieges.fights.cast(battle);
      tell(battle.x, battle.y, troops);
      if (battle.trip.campo) {
        this.sieges.fights.callOff(battle, now);
        continue;
      }
      this.sql.exec("DELETE FROM battle WHERE id=?", battle.id);
      const loot = battle.trip.loot ?? nothing();
      this.goHome(player, battle, battle.troops, loot, now);
    }
  }

  private meet(id: string, { x, y }: Town, now: number) {
    this.remember(id, (a, b) => a === x && b === y, now);
  }

  private sell(
    seller: Player,
    from: { id: number; x: number; y: number },
    to: { x: number; y: number },
    { loot, trip }: { loot: Goods; trip: Drove },
    now: number,
    troops = army([])
  ) {
    this.depart(
      {
        fx: from.x,
        fy: from.y,
        hero: 0,
        kind: "venta",
        loot,
        name: "",
        origin: from.id,
        owner: seller.id,
        play: 0,
        trip,
        troops,
        x: to.x,
        y: to.y,
      },
      carting(seller.leader.faction, this.town(from.id)),
      now
    );
  }

  private retract(id: string, order: Record<string, unknown>, now: number) {
    const offer = this.offer(order.offer);
    if (offer.owner !== id) {
      refuse("Ese trato no es tuyo.");
    }
    this.giveBack(offer, now);
  }

  /** Nobody took it. The goods go back, even if the store is full. */
  private giveBack(offer: Happening, now: number) {
    this.take(offer);
    const town = this.town(offer.town);
    if (!town || town.owner !== offer.owner) {
      return;
    }
    const [give, given] = offer.terms;
    const { loot, trip } = loadOf(give, given);
    this.settle(town, now);
    town.res = add(town.res, loot);
    bringHerd(town, trip);
    this.store(town);
    return { loot: wholeLoad(loot, trip), place: town.name };
  }

  private expire(offer: Happening, now: number) {
    const back = this.giveBack(offer, now);
    if (back) {
      this.report(offer.owner, now, { kind: "vencida", ...back });
    }
  }

  /** What a town was offering stays in it when it changes hands. The caller
   * stores it. */
  private withdraw(town: Town) {
    for (const offer of this.offersOf(town.id)) {
      const [give, given] = offer.terms;
      const { loot, trip } = loadOf(give, given);
      town.res = add(town.res, loot);
      bringHerd(town, trip);
      this.take(offer);
    }
  }

  /** Paid goods are for the town they were sent to, whoever rules it. Help is
   * only for who asked for it. */
  private deliver(march: March, target: Town | undefined, now: number) {
    if (this.sieges.stops(march, target, now)) {
      return;
    }
    const seller = this.player(march.owner);
    const { gift, horses, mules, wares } = march.trip;
    const isThere = target && isFor(march, target);
    this.missed(march, now, isThere ? sum(march.loot) : 0);
    // The goods tell by themselves what was left on the way.
    this.account(march, now, priceOf(march.trip) > 0);
    if (isThere) {
      this.settle(target, now);
      target.res = add(target.res, march.loot);
      bringHerd(target, { horses, mules, wares });
      this.store(target);
      if (target.owner) {
        const own = target.owner === march.owner;
        this.report(target.owner, now, {
          ayuda: gift ? true : undefined,
          kind: own ? "comercio" : "venta",
          loot: wholeLoad(march.loot, march.trip),
          place: target.name,
          ...(own
            ? { troops: march.troops }
            : { user: seller?.user ?? march.name }),
        });
      }
      return;
    }
    // Whoever it was for does not live there any more, so they turn round.
    const towns = seller ? this.townsOf(seller.id) : [];
    const home = towns.find((t) => t.id === march.origin) ?? towns[0];
    if (seller && home) {
      const from = { id: home.id, x: march.x, y: march.y };
      const { loot } = march;
      const trip = { horses, mules, wares };
      this.sell(seller, from, home, { loot, trip }, now);
    }
  }

  /** The open offers with whoever makes them. */
  private market() {
    this.stalls ??= this.rows<Stall>(
      "SELECT happening.*, town.name, town.levels, town.shops, town.land, town.grand, player.user, player.leader FROM happening JOIN town ON town.id=happening.town JOIN player ON player.id=happening.owner WHERE happening.kind='oferta' ORDER BY happening.until"
    );
    return this.stalls;
  }

  /** What a caudillo offers, and what the towns of theirs could take. */
  private offers(
    player: Player | undefined,
    towns: Town[],
    knows: (x: number, y: number) => boolean
  ) {
    const markets = towns.filter((t) => t.levels[SHOP] >= DEALER);
    if (!(player && markets.length)) {
      return [];
    }
    return this.market().flatMap((stall) => {
      if (this.sieges.isShut(stall.town) && stall.owner !== player.id) {
        return [];
      }
      const { id, leader, level: to, levels, name, town, until, user } = stall;
      const { owner, shops, x, y } = stall;
      const { faction } = leader;
      const own = stall.owner === player.id;
      const kin = faction === player.leader.faction;
      const { grand, land } = stall;
      const from = { faction, grand, land, levels, owner, shops, x, y };
      const takers = markets
        .filter(
          (t) =>
            !own &&
            (!to || to === t.id || (to === KIN && kin)) &&
            this.near(from, t, player.leader.faction, stall.terms)
        )
        .map((t) => t.id);
      if (!(own || takers.length)) {
        return [];
      }
      const [give, given, ask, asked] = stall.terms;
      const terms = { ask, asked, give, given };
      const who = { faction, mine: own, name, user };
      // A fair is announced further than it is seen: how far, but not where.
      const home = markets.find((t) => takers.includes(t.id));
      const where =
        own || knows(x, y)
          ? { far: 0, town, x, y }
          : {
              far: Math.max(
                5,
                5 *
                  Math.round(
                    Math.hypot(x - (home?.x ?? x), y - (home?.y ?? y)) / 5
                  )
              ),
              town: 0,
              x: null,
              y: null,
            };
      return [{ ...terms, ...who, ...where, id, takers, to, until }];
    });
  }

  // Marches -------------------------------------------------------------------

  private lostMessenger(march: March, now: number) {
    const { id } = march;
    if (march.trip.intercepted) {
      this.cancelErrand(march);
      this.untrack(id);
      const town = this.town(march.origin);
      if (town?.owner === march.owner) {
        town.riders = Math.max(0, town.riders - ridersIn(march));
        this.store(town);
      }
      const mind = this.mind(march.owner, now);
      mind.news = mind.news.filter((n) => n.with !== id);
      this.keepInMind(march.owner, mind);
      this.report(march.owner, now, {
        kind: "cruce",
        text: "Tu chasqui no volvió. El mensaje no llegó.",
      });
      return true;
    }
    return false;
  }

  private arrive(id: number) {
    const [found] = this.rows<March>("SELECT * FROM march WHERE id=?", id);
    const now = found.arrive;
    const march = this.unpack(found, now);
    this.tend(march.origin, now);
    this.recount(march, now);
    if (this.lostMessenger(march, now)) {
      return;
    }
    const tale = this.findings(march, now);
    this.unload(march.owner, id, now);
    this.untrack(id);
    const player = this.player(march.owner);
    const target = this.townAt(march.x, march.y);
    if (
      player &&
      target?.owner !== player.id &&
      march.kind !== "vuelta" &&
      march.kind !== "cruce"
    ) {
      this.crossing.unload(player, march, now);
    }
    if (!(march.trip.guard || march.trip.fromPost)) {
      this.crossing.storeRifles(march.owner, march.trip.rifles);
      march.trip.rifles = undefined;
    }
    if (march.kind === "venta") {
      if (player && march.trip.guard) {
        this.lag(player, march, now);
      }
      this.crossing.unhitch(march, now);
      this.deliver(march, target, now);
      return;
    }
    if (!player) {
      this.storm(march, target, now);
      return;
    }
    this.account(march, now);
    if (!this.survived(player, found, march, now)) {
      return;
    }
    march.trip.starved = undefined;
    this.lag(player, march, now);
    if (march.trip.follow) {
      this.crossing.deliverFood(march, now);
      this.turnBack(player, march, now);
      return;
    }
    if (!forCity(march) || (target && this.sieges.isShut(target.id))) {
      this.crossing.unhitch(march, now);
    }
    if (this.sieges.meet(player, march, target, now)) {
      return;
    }
    this.finishMarch(player, march, target, tale, now);
  }

  private finishMarch(
    player: Player,
    march: March,
    target: Town | undefined,
    tale: Finding[],
    now: number
  ) {
    const post = target ? undefined : this.postAt(march.x, march.y);
    if (march.kind === "vuelta" && march.trip.fromPost) {
      this.crossing.restore(player, march, now);
    } else if (isLent(march)) {
      this.lodge(player, march, target, now);
    } else if (forCity(march)) {
      this.unloadAt(player, march, now);
    } else if (march.kind === "chasqui") {
      this.dismount(player, march, tale, now);
    } else if (march.kind === "cruce") {
      this.crossing.meet(player, march, now);
    } else if (march.kind === "persecucion") {
      this.intercept(player, march, now);
    } else if (POST_KINDS.includes(march.kind)) {
      this.raise(player, march, now);
    } else if (march.kind === "veta") {
      this.pitch(player, march, now);
    } else if (
      post?.owner === player.id &&
      (march.kind === "abasto" || march.kind === "refuerzo")
    ) {
      this.relieve(player, march, post, now);
    } else if (march.kind === "ataque" && target?.owner !== march.owner) {
      this.siege(player, march, target, now);
    } else if (march.kind === "fundar") {
      this.arriveSettlers(player, march, now);
    } else if (target?.owner === march.owner) {
      this.receive(player, march, target, now);
    } else if (march.kind === "vuelta") {
      this.shelter(player, march, now);
    } else {
      this.turnAway(player, march, target, now);
    }
  }

  /** Whoever went off the road left people behind. Nobody is lost on the way
   * home, nor in a march that left before this was so. */
  private lag(player: Player, march: March, now: number) {
    const gone =
      march.trip.tread === undefined || FREE.has(march.kind)
        ? undefined
        : strays(
            march,
            this.haste,
            this.lot,
            march.trip.party ? this.renown.camped(player.id, 0) : []
          );
    if (!gone) {
      return;
    }
    const { ill, lost } = gone;
    const { x: a, y: b } = whereabouts(march, (march.depart + now) / 2);
    const [x, y] = [Math.round(a), Math.round(b)];
    march.troops = less(less(march.troops, ill), lost);
    const home = this.homeFor(player, march.origin);
    if (home && count(ill)) {
      this.tend(home.id, now);
      const { cost } = this.lookFor([x, y], [home.x, home.y]);
      const road = (cost * this.pace(player, ill, false) * 1000) / this.haste;
      const level = home.levels[HOSPITAL];
      this.wards.ill(home.id, ill, level, Math.round(road), now);
    }
    this.goHome(
      player,
      { hero: 0, origin: march.origin, x, y },
      lost,
      nothing(),
      now
    );
    this.report(player.id, now, {
      ill: count(ill),
      kind: "rezagados",
      lost: count(lost),
      place: march.name || this.townAt(march.x, march.y)?.name,
    });
    this.note("tropa:rezagados", now);
  }

  /** Tells how many died of hunger on the way, and whether anybody is left. */
  private survived(
    player: Player,
    { troops: sent, trip }: March,
    { troops, x, y }: March,
    now: number
  ) {
    const before = trip.starved ? add(sent, trip.starved) : sent;
    const all = count(before);
    const left = count(troops);
    if (left < all) {
      this.report(player.id, now, {
        kind: "auxilio",
        left: fighters(troops),
        place: this.townAt(x, y)?.name,
        que: "hambre",
        side: 0,
        troops: fighters(before),
      });
      this.note("tropa:hambre", now);
    }
    return left > 0 || !all;
  }

  /** The place is not theirs any more, or is not there. */
  private turnAway(
    player: Player,
    march: March,
    target: Town | undefined,
    now: number
  ) {
    const { kind, loot, troops } = march;
    if (CARGO.has(kind)) {
      this.turnBack(player, march, now);
      return;
    }
    if (kind === "refuerzo") {
      this.report(player.id, now, {
        kind: "tarde",
        place: target?.name,
        troops,
      });
    }
    this.goHome(player, march, troops, loot, now);
  }

  /** Home changed hands while they were away. They join the first town left. */
  private shelter(player: Player, march: March, now: number) {
    const [refuge] = this.townsOf(player.id);
    if (refuge) {
      this.receive(player, march, refuge, now);
    } else {
      this.renown.scatter(player.id);
      this.partWays(player.id, "pueblo", now);
    }
  }

  /** A raid gets to a town. Those who go home with the cattle just leave. */
  private storm(march: March, target: Town | undefined, now: number) {
    if (outsider(march.owner) && march.kind === "ataque" && target?.owner) {
      this.besiege(march, target, now);
    }
  }

  /** Nobody is there to unload the carts, so they come back as they went. If they
   * go on to another town instead, they pay at the passes like anybody. */
  private turnBack(player: Player, march: March, now: number, isBack = true) {
    const towns = this.townsOf(player.id);
    const home = towns.find((t) => t.id === march.origin) ?? towns[0];
    if (home) {
      const { id: origin, x, y } = home;
      const back = {
        fx: march.x,
        fy: march.y,
        kind: "comercio" as const,
        origin,
        x,
        y,
      };
      return this.depart(
        {
          ...march,
          ...back,
          trip: { ...undone(march.trip), homeward: isBack || undefined },
        },
        carting(player.leader.faction, home),
        now
      );
    }
  }

  /** Food or soldiers reach a post. */
  private relieve(player: Player, march: March, post: Post, now: number) {
    if (march.kind === "abasto") {
      this.stock(post, march.loot[0], now);
      return;
    }
    const kept = this.feed({ ...post }, now);
    if (
      !count(kept.troops) ||
      count(kept.troops) + count(march.troops) > rule(55, post.kind, 1)
    ) {
      this.goHome(player, march, march.troops, march.loot, now);
      return;
    }
    this.tend(post.town, now);
    kept.troops = add(kept.troops, march.troops);
    if (this.reformed(now) !== undefined) {
      storeFood(kept, march.trip.food);
    }
    this.ration(kept);
    this.report(player.id, now, {
      kind: "refuerzo",
      loot: march.loot,
      place: post.name,
      troops: march.troops,
    });
  }

  private receive(player: Player, march: March, town: Town, now: number) {
    this.settle(town, now);
    credit(town, march.trip.spoils);
    town.troops = add(town.troops, march.troops);
    if (march.trip.party) {
      this.encamp(player.id, town);
    }
    if (march.trip.allied) {
      this.allies.arrive(player.id, town.id, now);
    }
    bringHerd(town, march.trip);
    const back = march.trip.camp?.folk ?? march.trip.crew;
    if (back || march.trip.surplus) {
      // They come back with everything, even if it does not fit.
      if (back) {
        this.gather(town, back);
      }
      town.res = add(town.res, march.loot);
      this.store(town);
    } else {
      this.stow(town, march.loot);
      this.unloadArmy(town, march.trip, this.reformed(now) !== undefined);
    }
    if (march.hero) {
      this.storeHero({ ...player, home: town.id }, now);
    }
    if (
      (march.kind === "comercio" && !march.trip.auto) ||
      march.kind === "refuerzo"
    ) {
      const isLoad = march.kind === "comercio";
      this.report(player.id, now, {
        kind: march.kind,
        loot: isLoad ? wholeLoad(march.loot, march.trip) : march.loot,
        place: town.name,
        troops: march.troops,
      });
    }
  }

  /** The party stays in a town, except for those whose nation called them back.
   * The caller stores it. */
  private encamp(owner: string, town: Town) {
    const back = this.renown.arrive(owner, town.id);
    town.troops[2] = Math.max(0, town.troops[2] - back);
  }

  private arriveSettlers(player: Player, march: March, now: number) {
    const { limit, towns } = this.reach(player.id);
    if (
      towns < limit &&
      // Also on a pass, if they left before the revision.
      rule(24, march.x, march.y, 1) &&
      !this.crowded(march.x, march.y)
    ) {
      const { camp } = march.trip;
      // Those that set out later are one place further down from now on.
      this.reranked(player.id, now);
      const { id, land } = this.found(player.id, march.name, march.x, march.y, {
        // Those who are still getting used to wages, everywhere.
        calm: camp
          ? 0
          : Math.max(0, ...this.townsOf(player.id).map((t) => t.calm)),
        camp,
        load: march.loot,
        now,
      });
      if (camp) {
        this.roots.plant(id, march.origin, camp.rank, now);
      }
      this.report(player.id, now, { kind: "fundar", land, place: march.name });
      this.trespass(player, march, "town", now);
      return;
    }
    this.report(player.id, now, { kind: "ocupado", place: march.name });
    if (march.trip.camp) {
      const home = this.town(march.origin);
      const own = home?.owner === player.id ? home : this.townsOf(player.id)[0];
      if (own) {
        this.depart(
          {
            ...march,
            fx: march.x,
            fy: march.y,
            kind: "vuelta",
            origin: own.id,
            trip: undone(march.trip),
            x: own.x,
            y: own.y,
          },
          this.pace(player, [0, 0, 0, 1, 0], false),
          now
        );
      }
      return;
    }
    this.goHome(player, march, march.troops, march.loot, now);
  }

  /** Where an army goes back to: the town it left, or the first of the others. */
  private homeFor(player: Player, origin: number) {
    const home = this.town(origin);
    return home?.owner === player.id ? home : this.townsOf(player.id)[0];
  }

  private goHome(
    player: Player,
    from: {
      hero: number;
      origin: number;
      trip?: Drove &
        Load &
        Orders & { crew?: Folk; offered?: boolean; party?: boolean };
      x: number;
      y: number;
    },
    troops: Army,
    loot: Goods,
    now: number,
    back?: { lasts: number; route: Route }
  ) {
    const home = this.town(from.origin);
    const own = this.homeFor(player, from.origin);
    const { allied, crew: people, dried, food, guests } = from.trip ?? {};
    const { mounts, offered: isOffered } = from.trip ?? {};
    const { party, wares } = from.trip ?? {};
    if (!(own && count(troops) + from.hero + headcount(people ?? []))) {
      if (party) {
        this.renown.scatter(player.id);
      }
      if (allied) {
        this.partWays(player.id, "pueblo", now);
      }
      return;
    }
    if (own.id !== home?.id) {
      this.settle(own, now);
    }
    const station = from.trip?.fromPost
      ? this.posts().get(from.trip.fromPost)
      : undefined;
    const dest = station?.owner === player.id ? station : own;
    return this.depart(
      {
        fx: from.x,
        fy: from.y,
        hero: from.hero,
        kind: "vuelta",
        loot,
        name: "",
        origin: own.id,
        owner: player.id,
        play: 0,
        trip: {
          allied,
          crew: people,
          dried,
          food,
          guests,
          ...this.crossing.herd(from.trip),
          mounts,
          offered: isOffered,
          starved: from.trip?.starved,
          party,
          wares,
          fromPost: dest === station ? station.id : undefined,
          rifles: from.trip?.rifles,
          spoils: from.trip?.spoils,
        },
        troops,
        x: dest.x,
        y: dest.y,
      },
      this.pace(
        player,
        people ? add(troops, [1]) : troops,
        from.hero > 0,
        mounts,
        own
      ),
      now,
      // Whoever fought their way through an outpost set out from there, so the
      // way they had walked does not reach their town.
      own.id === home?.id && leads(back?.route, dest) ? back : undefined
    );
  }

  /** Whoever is on an errand of one's own turns round halfway. The road back
   * takes what they had walked. What was agreed with somebody else goes on. */
  private recall(player: Player, order: Record<string, unknown>, now: number) {
    if (!natural(order.march, 1e12)) {
      return refuse("Elegí a quiénes hacer volver.");
    }
    const [march] = this.rows<March>(
      "SELECT * FROM march WHERE id=?",
      order.march
    );
    if (!march) {
      return refuse("Esa marcha ya llegó.");
    }
    if (march.owner !== player.id) {
      refuse("Esa tropa no es tuya.");
    }
    if (march.kind === "chasqui") {
      this.whistle(march, now);
      return;
    }
    const { gift, plea } = march.trip;
    if (march.kind === "venta" && !(gift && plea)) {
      refuse("Eso ya está acordado con otro: tiene que llegar.");
    }
    const origin = this.town(march.origin);
    // An expedition brings back its people and all they had.
    const isCart =
      CARGO.has(march.kind) || march.kind === "venta" || !!march.trip.camp;
    // Carts that go back are heading to the town they left.
    if (
      march.kind === "vuelta" ||
      (isCart && march.x === origin?.x && march.y === origin.y)
    ) {
      refuse("Ya están volviendo.");
    }
    if (isCart) {
      if (!march.origin) {
        refuse("Esa carga no salió de un pueblo: tiene que llegar.");
      }
      if (origin?.owner !== player.id) {
        refuse("El pueblo de donde salieron ya no es tuyo.");
      }
      this.support.missed(march);
      this.recount(march, now);
      this.untrack(march.id, now);
      const next = this.giveUp(player, march, now);
      this.unload(player.id, march.id, now, next);
      this.account(march, now);
      return;
    }
    this.about(player, march, now);
  }

  /** An army turns round where it is. */
  private about(player: Player, march: March, now: number) {
    this.tend(march.origin, now);
    this.recount(march, now);
    this.untrack(march.id, now);
    const { hero } = march;
    // Between two cells, so the map shows them where they turned.
    const { x, y } = whereabouts(march, now);
    const here = this.unpack(march, now);
    const next = this.goHome(
      player,
      {
        hero,
        origin: march.origin,
        trip: here.trip,
        x,
        y,
      },
      here.troops,
      march.loot,
      now,
      backwards(march, now)
    );
    this.unload(player.id, march.id, now, next);
  }

  // Battles -------------------------------------------------------------------

  /** Why a caudillo cannot go against another one, or nothing if they can. This
   * is the one place that knows: pacts, the Coalition, the faction while the
   * revision has not opened, and whoever has just begun. A city has no such
   * protection. Whoever sent the army may not have known. */
  private barred(foe: Player, player: Player, now: number, isCity = false) {
    if (foe.id === player.id) {
      return "propia";
    }
    const isNew = foe.shield > now && !isCity;
    return this.bond(foe, player, now) || (isNew ? "nuevo" : "");
  }

  /** Who is there when an attack arrives on open land. Nobody could raise
   * anything next to the outlaws of a pass, so whoever was sent there before the
   * revision went against them, and not against the guard that came later. */
  private waitingFor(march: March, target: Town | undefined, now: number) {
    const { depart, owner, trip, x, y } = march;
    if (target) {
      return { band: 0 };
    }
    const sent = trip.since ?? depart;
    const band = this.bandAt(x, y, now, owner, sent);
    const post = this.postAt(x, y);
    const isLair = this.isOld(sent) && !this.isOld(now) && rule(15, x, y, 1);
    return post && isLair ? { band: 0 } : { band, post };
  }

  private siege(
    player: Player,
    march: March,
    target: Town | undefined,
    now: number
  ) {
    if (this.reign.over(now)) {
      this.report(player.id, now, { kind: "paz", x: march.x, y: march.y });
      this.goHome(player, march, march.troops, march.loot, now);
      return;
    }
    if (target && this.regions.isGreat(target.city, now)) {
      this.report(player.id, now, {
        kind: "protegido",
        place: target.name,
        reason: "metropoli",
      });
      this.goHome(player, march, march.troops, march.loot, now);
      return;
    }
    const { band, post } = this.waitingFor(march, target, now);
    if (!(target || band || post)) {
      this.report(player.id, now, { kind: "vacio", x: march.x, y: march.y });
      this.goHome(player, march, march.troops, march.loot, now);
      return;
    }
    const foe = this.player((target ?? post)?.owner ?? null);
    const isOpen = this.isExposed(target, post);
    const reason = foe && this.barred(foe, player, now, isOpen);
    if (reason) {
      this.report(player.id, now, {
        kind: "protegido",
        place: (target ?? post)?.name,
        reason,
        ...(target && march.trip.fell === target.id
          ? { taken: "viaje", troops: march.troops }
          : {}),
      });
      this.goHome(player, march, march.troops, march.loot, now);
      return;
    }
    if (foe) {
      // Nobody attacks a town from inside, nor whoever is defending them.
      this.recallFrom(player.id, foe.id, "ataque", now);
      this.recallFrom(foe.id, player.id, "ataque", now);
    }
    if (post && !count(post.troops) && !this.besieged(post)) {
      // Nobody is left to defend it, so they set it on fire.
      this.dropPost(post, now);
      this.report(player.id, now, { kind: "quemado", place: post.name });
      this.goHome(player, march, march.troops, march.loot, now);
      return;
    }
    if (!this.isWorthy(march.troops[GUNS], target)) {
      this.report(player.id, now, { kind: "sincanones", place: target?.name });
      this.goHome(player, march, march.troops, march.loot, now);
      return;
    }
    this.besiege(march, target, now);
  }

  /** Two hosts face each other, for as long as somebody wants to lead one. */
  private besiege(
    march: March,
    target: Town | undefined,
    now: number,
    onward?: Battle["trip"]["onward"],
    chased?: March
  ) {
    const post = target || chased ? undefined : this.postAt(march.x, march.y);
    const foe = this.player((target ?? post)?.owner ?? null);
    const [cart] =
      target || chased
        ? []
        : this.rows<Happening>(
            "SELECT * FROM happening WHERE kind='trato' AND owner=? AND x=? AND y=?",
            march.owner,
            march.x,
            march.y
          );
    if (cart) {
      // Nobody trades with whoever sent soldiers.
      this.sql.exec("DELETE FROM happening WHERE id=?", cart.id);
    }
    this.sql.exec(
      "INSERT INTO battle (id,owner,origin,town,x,y,troops,hero,foeowner,foe,foehero,play,foeplay,until,since,post,trip) VALUES (?,?,?,?,?,?,?,?,?,'[0,0,0]',0,?,?,?,0,?,?)",
      crypto.randomUUID(),
      march.owner,
      march.origin,
      target?.id ?? 0,
      march.x,
      march.y,
      written(march.troops),
      march.hero,
      chased?.owner ??
        (cart ? smugglers(cart.level) : ((target ?? post)?.owner ?? null)),
      march.play,
      Number(foe !== undefined && march.foeplay > 0),
      // Without anyone who wants to lead it, luck decides on the spot.
      now + (march.play || (foe && march.foeplay) ? this.patience() : 0),
      post?.id ?? 0,
      JSON.stringify({
        allied: march.trip.allied,
        dried: march.trip.dried,
        food: march.trip.food,
        horses: march.trip.horses,
        hold: this.allies.ready(march.owner, march.trip.allied)?.hold,
        light: march.trip.light,
        kit: march.trip.kit,
        loot: sum(march.loot) ? march.loot : undefined,
        mounts: march.trip.mounts,
        mules: march.trip.mules,
        onward,
        party: march.trip.party,
        prey: chased && {
          camp: nationOf(chased.owner)?.camp ?? 0,
          loot: chased.loot,
          troops: chased.troops,
          victim: chased.trip.victim,
        },
        wares: march.trip.wares,
      })
    );
  }

  /** The hasty worlds of the tests also leave time to walk in. */
  private patience() {
    return Math.max(3000, Math.round(WAIT / this.rush));
  }

  /** Each side says whether it means to be there in person. */
  private stance(id: string, order: Record<string, unknown>, now: number) {
    const play = Number(order.play === true);
    if (natural(order.march, 1e12)) {
      const [march] = this.rows<March>(
        "SELECT * FROM march WHERE id=? AND kind IN ('ataque','guardia')",
        order.march
      );
      const mine = march?.owner === id;
      const place =
        march &&
        (march.kind === "guardia"
          ? this.holder(march.x, march.y)
          : (this.townAt(march.x, march.y) ?? this.postAt(march.x, march.y)));
      if (!(march && (mine || place?.owner === id))) {
        return refuse("Esa marcha ya llegó.");
      }
      this.sql.exec(
        `UPDATE march SET ${mine ? "play" : "foeplay"}=? WHERE id=?`,
        play,
        march.id
      );
      this.track(march.id);
      return;
    }
    const battle = this.battleOf(id, order.battle);
    if (battle.since) {
      refuse("Esa batalla ya empezó. Entrá para dirigirla.");
    }
    const mine = battle.owner === id;
    this.sql.exec(
      `UPDATE battle SET ${mine ? "play" : "foeplay"}=? WHERE id=?`,
      play,
      battle.id
    );
    const waits = this.sieges.fights.isPatient(battle, now);
    if (!(play || waits || (mine ? battle.foeplay : battle.play))) {
      this.decide(battle.id, now);
    }
  }

  private battleOf(player: string, id: unknown): Battle {
    const [battle] =
      typeof id === "string"
        ? this.rows<Battle>("SELECT * FROM battle WHERE id=?", id)
        : [];
    if (!battle || (battle.owner !== player && battle.foeowner !== player)) {
      return refuse("Esa batalla ya terminó.");
    }
    return battle;
  }

  /** Whether the militia of a city that nobody rules is whole again. Nobody else
   * gets into a closed one, nor fights for one that rose. */
  private isRested({ city, id, owner, rest }: Town, now: number) {
    return (
      city > 0 &&
      !(owner || this.sieges.isShut(id)) &&
      now - rest > MILITIA_BACK / this.haste
    );
  }

  /** What is left of a militia that is not whole: the city, its soldiers and
   * when the rest come back, or 0 while nobody gets in. */
  private worn(id: number, now: number) {
    const town = this.town(id);
    if (!town || this.isRested(town, now)) {
      return [];
    }
    const { city, rest, troops } = town;
    const back = this.sieges.isShut(id) ? 0 : rest + MILITIA_BACK / this.haste;
    const left = troops.slice(0, 3);
    return this.garrison(city).some((n, k) => left[k] < n)
      ? [[city, ...left, Math.ceil(back)]]
      : [];
  }

  private rally(town: Town, now: number) {
    if (this.isRested(town, now)) {
      town.troops = army(this.garrison(town.city));
      if (!this.isOpen(now)) {
        town.res = this.coffers(town.city);
      }
    }
  }

  /** Fixes who fights and takes the defenders out of their settlement. */
  private open(battle: Battle, now: number) {
    const town = battle.town ? this.town(battle.town) : undefined;
    if (
      town &&
      this.rows("SELECT 1 FROM battle WHERE town=? AND since>0", town.id).length
    ) {
      refuse("Ya hay otra batalla en ese lugar. Esperá a que termine.");
    }
    const post = this.garrisonOf(battle);
    if (
      post &&
      this.rows("SELECT 1 FROM battle WHERE post=? AND since>0", post.id).length
    ) {
      refuse("Ya hay otra batalla en ese lugar. Esperá a que termine.");
    }
    this.faceOutlaws(battle, now);
    this.sieges.fights.begin(battle, now);
    if (town) {
      this.settle(town, now);
      this.rally(town, now);
      this.callUp(battle, town, now);
      this.summon(battle, town);
    } else if (post) {
      battle.foe = post.troops;
      battle.foeowner = post.owner;
      this.ration({ ...this.feed({ ...post }, now), troops: [0, 0, 0] });
    } else if (battle.trip.campo) {
      this.sieges.fights.lineUp(battle, now);
    } else if (battle.trip.prey) {
      battle.foe = fighters(battle.trip.prey.troops);
    } else {
      const level = this.outlaws(battle);
      battle.foe = [2, 3, 4].map((k) => rule(16, level, k)) as Troops;
    }
    const shop = post ? this.base(post) : town;
    const forged = shop?.owner ? this.crafts.kit(shop.id) : undefined;
    const foekit = battle.trip.foekit ?? forged;
    if (foekit) {
      battle.trip = { ...battle.trip, foekit };
    }
    // It ends by the rules that it began with.
    battle.trip = {
      ...battle.trip,
      era: this.rulesOf(now),
    };
    battle.since = now;
    battle.until = now + FIGHT_LIMIT;
    this.sql.exec(
      "UPDATE battle SET foe=?, trip=?, foeowner=?, foehero=?, since=?, until=? WHERE id=?",
      JSON.stringify(battle.foe),
      JSON.stringify(battle.trip),
      battle.foeowner,
      battle.foehero,
      battle.since,
      battle.until,
      battle.id
    );
    return battle;
  }

  /** Whether they fight the outlaws that the rules put on a cell. */
  private isWild({ foeowner, post, town, trip }: Battle) {
    return !(town || post || foeowner || trip.prey || trip.campo);
  }

  /** Whether somebody else has already beaten the outlaws that they went
   * against. Whoever fights them later gets nothing that was theirs: neither
   * what they had, nor their horses, nor those who give themselves up or go along,
   * nor respect. Until the revision each of them got it all again. */
  private isLate(battle: Battle, now: number) {
    return (
      !this.isOld(now) &&
      this.isWild(battle) &&
      !this.bandAt(battle.x, battle.y, now, "", 0)
    );
  }

  /** Since the revision outlaws also fight one battle at a time. */
  private faceOutlaws(battle: Battle, now: number) {
    if (this.isLate(battle, now)) {
      refuse("Ese campamento ya lo saquearon. Tu tropa vuelve.");
    }
    if (
      !this.isOld(now) &&
      this.isWild(battle) &&
      this.rows<Battle>(
        "SELECT * FROM battle WHERE x=? AND y=? AND since>0",
        battle.x,
        battle.y
      ).some((other) => this.isWild(other))
    ) {
      refuse("Ya hay otra batalla en ese lugar. Esperá a que termine.");
    }
  }

  /** Soldiers, caudillo and guns of a town take their places. */
  private callUp(battle: Battle, town: Town, now: number) {
    // Nobody fights against their own, who are about to leave.
    const lent = this.lent
      .in(town.id)
      .filter(({ owner }) => owner !== battle.owner);
    const [all, ...others] = this.defenders(town, lent);
    const mine = this.fortunes.steady(town.city, all);
    const aids = lent
      .map(({ id, origin, owner }, n) => ({
        id,
        origin,
        owner,
        troops: this.fortunes.steady(town.city, others[n]),
      }))
      .filter(({ troops }) => count(troops));
    battle.foe = add(mine, together(aids));
    battle.foeowner = town.owner;
    if (aids.length) {
      battle.trip = { ...battle.trip, aids };
    }
    const apart = less(all, mine);
    if (count(apart)) {
      battle.trip = { ...battle.trip, apart };
    }
    const chief = this.player(town.owner);
    if (chief && chief.home === town.id && chief.healed <= now) {
      battle.foehero = 1;
    }
    const guns = town.troops[GUNS];
    if (guns) {
      battle.trip = { ...battle.trip, guns };
    }
    const foeallied = this.standBy(battle, town);
    if (foeallied) {
      battle.trip = { ...battle.trip, foeallied };
    }
    town.troops = less(town.troops, army(mine, guns));
    battle.trip = {
      ...battle.trip,
      before: {
        allied: this.allies.camped(town.owner, town.id) !== undefined,
        crowd: less(town.troops, army(apart)),
        horses: town.herd.horses,
        mules: town.herd.mules,
        party: count(this.renown.camped(town.owner, town.id)) > 0,
      },
    };
    this.store(town);
  }

  private garrisonOf({ post }: Battle) {
    return post ? this.posts().get(post) : undefined;
  }

  /** Whoever found them fights them, even if by now they would not be there. */
  private outlaws({ foeowner, x, y }: Battle) {
    return outsider(foeowner) ? Number(foeowner?.slice(2)) : rule(15, x, y, 1);
  }

  /** Everybody defends: first the soldiers of the town, and then each of those who
   * were lent to it. */
  private defenders(town: Town, lent: Guest[]): Troops[] {
    return [fighters(town.troops), ...lent.map(({ troops }) => troops)];
  }

  /** How much it rains over a province on the day of some moment, or today. */
  private rain(land: number, at: number) {
    return this.droughts.over(land)
      ? 0
      : rule(
          480,
          land,
          this.dayAt(at || Date.now()),
          this.storms.over(land) ? 1 : 0
        );
  }

  /** The doctrine of each side, when it began with them. */
  private creeds({ foeowner, owner, trip }: Battle) {
    return trip.era
      ? [owner, foeowner].map((id) =>
          creedOf(this.player(id)?.leader.faction, nationOf(id))
        )
      : [];
  }

  private fight(battle: Battle): Fight {
    const town = battle.town ? this.town(battle.town) : undefined;
    const post = this.garrisonOf(battle);
    const attacker = this.player(battle.owner);
    const defender = this.player(battle.foeowner);
    const land = province(battle.x, battle.y);
    const empire = land >= EMPIRE;
    const side = (player: Player | undefined, name: string): Side => ({
      leader: player ? { ...player.leader } : null,
      name: player?.user ?? name,
    });
    const patrol = empire ? "Patrulla imperial" : "Bandoleros";
    const { allied = 0, foeallied, hold = 0 } = battle.trip;
    const cart = outsider(battle.foeowner);
    const band = cart ? alias(cart) : patrol;
    return {
      id: battle.id,
      // Of when it began, so that both sides see the same.
      lluvia: this.rain(land, battle.since),
      place: (town ?? post)?.name ?? this.fieldOf(battle) ?? band,
      setup: withMore(
        [
          // The map, and what the land of that cell has. See niebla.blood.
          fieldOf(battle, this.holds(post)),
          // Without a caudillo they fight like the outlaws of the country.
          attacker?.leader.faction ?? 4,
          attacker?.leader.skill ?? 0,
          battle.hero,
          ...add(battle.troops.slice(0, 3), [0, 0, allied]),
          defender?.leader.faction ?? (empire && !cart ? 1 : 4),
          defender?.leader.skill ?? 0,
          battle.foehero,
          ...add(battle.foe.slice(0, 3), [0, 0, foeallied?.n ?? 0]),
          town ? 1 : 0,
          ...(town?.levels.slice(0, FIXED) ?? new Array(FIXED).fill(0)),
        ],
        {
          allied: [{ hold, n: allied }, foeallied],
          creeds: this.creeds(battle),
          guns: [battle.troops[GUNS], battle.trip.guns ?? 0],
          kits: [battle.trip.kit, battle.trip.foekit],
          militia: battle.trip.militia ?? 0,
          moat: town?.levels[MOAT] ?? 0,
          riding: astride(battle),
          units: [unitsOf(battle.troops), unitsOf(battle.foe)],
        }
      ),
      sides: [
        side(attacker, alias(battle.owner)),
        {
          ...side(defender, town ? locals(town, empire) : band),
          ...(empire && !cart && { empire }),
        },
      ],
      season: this.realm?.season,
      world: this.realm?.id,
    };
  }

  /** A battle outside a besieged town is named after its camp. */
  private fieldOf({ trip }: Battle) {
    const town = trip.campo && this.town(trip.campo.town);
    return town && `Campamento de ${town.name}`;
  }

  private enter(seat: Seat, id: string, now: number) {
    let battle = this.battleOf(seat.id, id);
    if (!battle.since) {
      battle = this.open(battle, now);
    }
    this.see(seat, now, "batalla");
    return {
      fight: this.fight(battle),
      player: seat.id,
      team: battle.owner === seat.id ? 0 : 1,
    };
  }

  /** Nobody came to lead: strength and luck settle it. */
  private decide(id: string, now: number) {
    let [battle] = this.rows<Battle>("SELECT * FROM battle WHERE id=?", id);
    if (this.sieges.fights.isIdle(battle, now)) {
      this.sieges.fights.passBy(battle, now);
      return;
    }
    if (
      this.isPointless(battle) ||
      !(battle.since || !this.isLate(battle, now))
    ) {
      this.standEasy(battle, now);
      return;
    }
    if (!battle.since) {
      try {
        battle = this.open(battle, now);
      } catch (cause) {
        if (!(cause instanceof Refusal)) {
          throw cause;
        }
        // Another battle holds the place. Try again in a minute.
        this.sql.exec("UPDATE battle SET until=? WHERE id=?", now + 60_000, id);
        return;
      }
    }
    this.settleBattle(id, reckon(this.fight(battle).setup), now);
  }

  private settleBattle(
    id: string,
    outcome: Outcome,
    now: number,
    isLed = false
  ) {
    const [battle] = this.rows<Battle>("SELECT * FROM battle WHERE id=?", id);
    if (!battle?.since) {
      return;
    }
    if (battle.trip.campo?.hace === "campo") {
      this.sieges.fights.finish(battle, outcome, now, isLed);
      return;
    }
    const origin = this.town(battle.origin);
    if (origin) {
      this.settle(origin, now);
    }
    const town = battle.town ? this.town(battle.town) : undefined;
    if (town) {
      this.settle(town, now);
    }
    this.sql.exec("DELETE FROM battle WHERE id=?", id);
    const attacker = this.player(battle.owner);
    const fight = this.fight(battle);
    const conquered = this.isConquest(battle, town, outcome, now);
    this.note(isLed ? "batalla:dirigida" : "batalla:sola", now);
    if (conquered) {
      this.note("conquista", now);
    }
    this.tellBattle(battle, town, outcome.won, now);
    const respect = this.praise(battle, town, outcome, now);
    // Soldiers lent to the camp of whoever attacks are not theirs.
    const led = this.sieges.fights.partWith(battle, outcome, now);
    const { battle: sent, outcome: end } = led.alone;
    const followers = this.follow(sent, town, end, now);
    const post = this.garrisonOf(battle);
    const { loot, wares } =
      outcome.won && !conquered
        ? this.plunder(battle, town, outcome, now)
        : { loot: nothing(), wares: undefined };
    const { alone, others } = apart(sent, end);
    const { guns, militia, ours } = this.stand(
      alone.battle,
      { conquered, loot, post, town },
      alone.outcome,
      now
    );
    const sacked = this.desecrate(battle, town, outcome, now);
    const { mine, riders, theirs } = this.nurse(
      alone.battle,
      { conquered, post, town },
      alone.outcome,
      now
    );
    const friends = this.mournGuests(
      battle,
      town,
      {
        hurt: (theirs.hurt?.n ?? 0) + (theirs.loose?.n ?? 0),
        others,
        outcome,
        riders,
      },
      now
    );
    const rode = astride(sent);
    const horses = this.roundUp(sent, town, end, friends, now);
    const arms = this.salvage(
      alone.battle,
      { conquered, post, town, wares },
      alone.outcome,
      { guests: friends.rifles, mine, theirs },
      now
    );
    this.takeHome(battle, town, outcome, loot, now);
    const common = {
      ...this.tale(battle, outcome, fight, town),
      allied: this.muchObliged(battle, outcome, now),
      astride: rode ? [rode, outcome.riding] : undefined,
      conquered,
      // What was taken from the store of each ware.
      generos: wares,
      guns,
      loot,
      // Whoever attacks is not told when they will be well.
      militia: militia && { ...militia, until: undefined },
      name: attacker?.user ?? alias(battle.owner),
      nation: (nationOf(battle.owner) ?? nationOf(battle.foeowner))?.nation,
      place: fight.place,
      post: post?.kind,
    };
    if (battle.foeowner && !outsider(battle.foeowner)) {
      this.report(battle.foeowner, now, {
        ...common,
        apart: battle.trip.apart,
        arms: arms[1],
        horses: horses[1],
        hurt: theirs.hurt,
        juntan: theirs.loose,
        respect: respect[1],
        dropped: this.pickUp(battle, outcome),
        lent: friends.lent,
        militia,
        spoils: outcome.won ? undefined : this.spoils(battle),
        side: 1,
        won: !outcome.won,
      });
    }
    if (attacker) {
      const back = this.spareLives(
        attacker,
        sent,
        end,
        { followers, guns: ours, hurt: friends.hurt },
        now
      );
      this.report(attacker.id, now, {
        ...common,
        ...back,
        arms: arms[0],
        chapel: sacked,
        followers,
        horses: horses[0],
        hurt: mine.hurt,
        juntan: mine.loose,
        respect: respect[0],
        side: 0,
        won: outcome.won,
      });
      this.sieges.fights.tellLent(led.lent, common, outcome.won, now);
      this.afterAttack(
        attacker,
        sent,
        end,
        { conquered, followers, guns: ours, loot },
        now
      );
    }
  }

  /** What is left of whoever defended, and who has the guns of both. */
  private stand(
    battle: Battle,
    place: { conquered: boolean; loot: Goods; post?: Post; town?: Town },
    outcome: Outcome,
    now: number
  ) {
    const { conquered, loot, post, town } = place;
    if (post?.kind === CAMP) {
      this.stampede(battle.owner, post, { loot, outcome }, now);
    } else if (post) {
      this.afterStand(post, outcome, now);
    }
    const militia = this.bury(battle, town, outcome, now);
    if (militia && conquered) {
      // Nobody goes back to work for whoever lost the place.
      militia.until = undefined;
    }
    const guns = barrage(
      { foe: battle.trip.guns ?? 0, sent: battle.troops[GUNS] },
      outcome,
      outsider(battle.owner) !== undefined
    );
    const [ours, theirs] = kept(guns, outcome.won);
    if (town) {
      this.afterDefence(battle, town, outcome, { conquered, guns: ours }, now);
      this.haulOff(town, theirs);
    } else if (post) {
      this.sendGuns(post, theirs, now);
    }
    return { guns, militia, ours };
  }

  /** Some of the beaten give themselves up. Those who can be fed on the way come
   * along, and the others are let go, as are the warriors of the nations. */
  private spareLives(
    attacker: Player,
    battle: Battle,
    outcome: Outcome,
    {
      followers = 0,
      guns,
      hurt = 0,
    }: { followers?: number; guns: number; hurt?: number },
    now: number
  ) {
    const { foe, foeowner, trip, troops } = battle;
    const left = add(army(outcome.left, guns), [followers]);
    const conquered =
      outcome.won && this.town(battle.town)?.city && !this.isOpen(now);
    if (
      conquered ||
      trip.campo ||
      trip.onward ||
      !(count(left) + Number(outcome.hero))
    ) {
      return;
    }
    const taken =
      outcome.won &&
      !(trip.prey || nationOf(foeowner) || this.isLate(battle, now));
    // The wounded are already in their town, and are not asked.
    const fallen = count(foe) - count(outcome.foe) - followers - hurt;
    const yielded = taken ? rule(293, Math.max(0, fallen)) : 0;
    const home = this.homeFor(attacker, battle.origin);
    const hours =
      home && trip.food !== undefined
        ? (this.lookFor([battle.x, battle.y], [home.x, home.y], {
            who: treadOf({ kind: "vuelta", owner: attacker.id, troops: left }),
          }).cost *
            this.pace(attacker, left, outcome.hero, trip.mounts, home) *
            this.weather(MARCHES, battle.x, battle.y, now)) /
          3600
        : 0;
    const fell = Math.max(
      0,
      count(fighters(troops)) + followers - count(fighters(left))
    );
    const { guests, surplus } = quarter(trip, { fell, hours, left, yielded });
    trip.guests = guests;
    if (guests) {
      this.note("rendidos", now);
    }
    // Those who left before there was any of this do not take anybody.
    const told = trip.light || trip.food !== undefined ? yielded : 0;
    return { guests, surplus, yielded: told || undefined };
  }

  /** What an army leaves behind when nobody goes home. It is for whoever stood
   * up to it in their own town. */
  private pickUp({ hero, origin, owner, town, trip }: Battle, o: Outcome) {
    const food = Math.floor(trip.food ?? 0);
    const mules = trip.mules ?? 0;
    const there = town && !outsider(owner) ? this.town(town) : undefined;
    if (
      o.won ||
      !there ||
      !(food + mules && origin) ||
      count(o.left) + Number(hero && o.hero)
    ) {
      return;
    }
    // Their animals were already rounded up.
    this.unloadArmy(there, { dried: trip.dried, food });
    return { food, mules };
  }

  /** What each side is respected for after a battle. Going against another
   * caudillo is not talked about, neither well nor badly. */
  private praise(
    battle: Battle,
    town: Town | undefined,
    { won }: Outcome,
    now: number
  ): [number?, number?] {
    const { foe, foehero, foeowner, hero, owner } = battle;
    const seen = ([l, f, j]: number[], chief: number) =>
      rule(237, l, f, j, chief);
    const mine = seen(
      worth(
        add(fighters(battle.troops), [0, 0, battle.trip.allied ?? 0]),
        battle.troops[GUNS]
      ),
      hero
    );
    // The neighbours who came out count too, for what they are worth.
    const [lancers, riflemen, riders] = foe;
    const levies = (battle.trip.militia ?? 0) * rule(255, 2);
    const theirs = seen(
      worth(
        [lancers + levies, riflemen, riders + (battle.trip.foeallied?.n ?? 0)],
        battle.trip.guns ?? 0
      ),
      foehero
    );
    const earn = (id: string, feat: "battle" | "raid") =>
      this.renown.earn(id, feat, now) || undefined;
    const rival = foeowner && !outsider(foeowner);
    if (!rival) {
      const fair =
        hero &&
        this.player(owner) &&
        !this.isLate(battle, now) &&
        rule(238, mine, theirs, +won);
      return [fair ? earn(owner, "battle") : undefined];
    }
    if (town && !won && nationOf(owner)) {
      return [undefined, earn(foeowner, "raid")];
    }
    // To hold a pass while one is still new gives nothing else.
    const isNew = !town && (this.player(foeowner)?.shield ?? 0) > now;
    const fair = !isNew && foehero && rule(238, theirs, mine, Number(!won));
    return [undefined, fair ? earn(foeowner, "battle") : undefined];
  }

  /** What is left of the party of the attacker, and the outlaws who go with the
   * caudillo who beat them. */
  private follow(
    battle: Battle,
    town: Town | undefined,
    outcome: Outcome,
    now: number
  ) {
    if (battle.trip.party) {
      this.renown.cut(battle.owner, battle.troops, outcome.left);
    }
    const wild =
      !(town || battle.post || battle.foeowner || battle.trip.prey) &&
      province(battle.x, battle.y) < EMPIRE;
    if (
      !(wild && battle.hero && outcome.hero && outcome.won) ||
      this.isLate(battle, now)
    ) {
      return;
    }
    const many = this.renown.recruit(
      battle.owner,
      this.outlaws(battle),
      battle.trip.party === true,
      now
    );
    if (many) {
      battle.trip.party = true;
      this.note("partida:bandoleros", now);
      return many;
    }
  }

  /** Whoever wins keeps half of the horses of the riders who fell, of both
   * sides, but for those who came on their own. The attackers take them home, and a town that held or was taken has
   * them at once, together with what nobody is left to take back. Those that
   * were lent went home with their soldiers. It returns how many the attackers
   * have, and the defenders. */
  private roundUp(
    battle: Battle,
    town: Town | undefined,
    outcome: Outcome,
    { horses: lent, riders: nursed }: { horses: number; riders: number },
    now: number
  ): [number?, number?] {
    const { foe, hero, left, won } = outcome;
    const { trip } = battle;
    const { kept, loose } = dismount(battle, outcome, astride(battle));
    trip.mounts = kept;
    // Somebody else has already led away those of the outlaws.
    const others = this.isLate(battle, now)
      ? 0
      : herded(battle.foe) - herded(foe);
    const horses = caught(
      herded(battle.troops) - herded(left) + others - nursed + loose
    );
    const taken = this.isConquest(battle, town, outcome, Date.now());
    if (won && !taken) {
      trip.horses = (trip.horses ?? 0) + horses;
      return [horses];
    }
    if (!town?.owner) {
      return [];
    }
    const mine = Math.max(0, horses - lent);
    bringHerd(town, { horses: mine });
    if (taken || !(hero || count(left))) {
      bringHerd(town, trip);
    }
    this.store(town);
    return taken ? [horses] : [undefined, mine];
  }

  /** What both sides read about a battle, whoever they are. */
  private tale(battle: Battle, outcome: Outcome, fight: Fight, town?: Town) {
    const freeCity = Boolean(town?.city && !battle.foeowner);
    return {
      crisis:
        battle.trip.apart && this.fortunes.last(rule(14, battle.x, battle.y)),
      foe: battle.foe,
      foeHero: battle.foehero > 0,
      foeHeroFell: battle.foehero > 0 && !outcome.foeHero,
      foeLeft: outcome.foe,
      foeName: freeCity
        ? fight.sides[1].name
        : (this.player(battle.foeowner)?.user ?? fight.place),
      freeCity: freeCity || undefined,
      hero: battle.hero > 0,
      heroFell: battle.hero > 0 && !outcome.hero,
      kind: "batalla" as const,
      // The attackers first, like everything else here.
      kits:
        battle.trip.kit || battle.trip.foekit
          ? [battle.trip.kit ?? BARE, battle.trip.foekit ?? BARE]
          : undefined,
      left: outcome.left,
      raid: outsider(battle.owner) !== undefined,
      sent: fighters(battle.troops),
      x: battle.x,
      y: battle.y,
    };
  }

  /** Who fought whom and who won, for the numbers of the staff. */
  private tellBattle(
    { foeowner, owner }: Battle,
    town: Town | undefined,
    won: boolean,
    now: number
  ) {
    let rival = town?.city ? "ciudad" : "pueblo";
    if (outsider(owner)) {
      rival = "malon";
    } else if (!town) {
      rival = "campo";
    }
    this.note(`pelea:${rival}:${won ? "ataque" : "defensa"}`, now);
    for (const [id, triumph] of [
      [owner, won],
      [foeowner, !won],
    ] as const) {
      if (id && !outsider(id)) {
        deed(this.sql, id, "batalla", now);
        this.renown.tell(id);
        if (triumph) {
          deed(this.sql, id, "victoria", now);
        }
      }
    }
  }

  /** The cattle a beaten raid leaves behind goes to whoever stood up to it. */
  private spoils(battle: Battle) {
    const town = battle.town ? this.town(battle.town) : undefined;
    if (!(town && outsider(battle.owner))) {
      return;
    }
    const cattle = goods((r) => rule(36, count(battle.troops), r));
    this.stow(town, cattle);
    return cattle;
  }

  /** Puts away what fits. What was already over the limit stays. */
  private stow(town: Town, load: number[]) {
    const cap = rule(4, town.levels[STORE]);
    town.res = town.res.map((v, r) =>
      Math.max(v, Math.min(cap, v + load[r]))
    ) as Goods;
    this.store(town);
  }

  private plunder(
    battle: Battle,
    town: Town | undefined,
    outcome: Outcome,
    now: number
  ): { loot: Goods; wares?: Wares } {
    const post = this.garrisonOf(battle);
    if (battle.trip.campo) {
      // Those who camp there are after the town, and not after its barns.
      return { loot: nothing() };
    }
    if (battle.trip.prey) {
      return { loot: battle.trip.prey.loot };
    }
    if (!(town || post)) {
      const v = this.isLate(battle, now) ? 0 : rule(17, this.outlaws(battle));
      return { loot: goods(() => v) };
    }
    const safe = town ? rule(5, town.levels[STORE]) : 0;
    // The great store only keeps goods, and not what comes from elsewhere.
    const vault = town ? vaultOf(town) : 0;
    // Nobody takes away what is still in the ground.
    const food = post && post.kind !== CAMP ? post.food : 0;
    const kept = post && add(only(0, food), post.chest);
    // The gold of the shops is on every counter, for anybody to see.
    const sight = town ? rule(306, counters(town.levels)) : 1;
    const loose = (town?.res ?? kept ?? nothing()).map((v, r) =>
      Math.max(0, Math.floor(v - vault - safe * (r === GOLD ? sight : 1)))
    );
    const carry =
      sum(outcome.left.slice(0, 3).map((n, i) => n * rule(11, i + 2))) +
      (outcome.hero ? rule(11, 4) : 0);
    // Warriors come for the cattle, and leave all of this.
    const bales =
      town?.owner && !outsider(battle.owner) ? exposed(town, safe) : noWares();
    const share =
      Math.min(1, carry / Math.max(1, sum(loose) + sum(bales))) *
      this.weather(PLUNDER, battle.x, battle.y, now);
    const part = (v: number) => Math.floor(v * share);
    return {
      loot: loose.map(part) as Goods,
      wares: unlessNone(bales.map(part)),
    };
  }

  /** Arms of those who fell. Each smithy mends some of those of its own, and
   * whoever wins takes some of the others, with those of whoever was helping.
   * The wounded keep theirs. What was taken from the store goes along. */
  private salvage(
    battle: Battle,
    place: {
      conquered: boolean;
      post: Post | undefined;
      town: Town | undefined;
      wares: Wares | undefined;
    },
    { foe, left, won }: Outcome,
    { guests, mine, theirs }: { guests: number; mine: Saved; theirs: Saved },
    now: number
  ): [Arms?, Arms?] {
    if (this.reformed(now) === undefined) {
      return [undefined, undefined];
    }
    const { conquered, post, town, wares } = place;
    // The firearms of the dead. Those of the militia are old, and nobody wants
    // them.
    const dead = (before: number[], after: number[], { saved }: Saved) =>
      Math.max(0, firearms(before) - firearms(after) - firearms(saved));
    const [ours, others] = [
      dead(battle.troops, left, mine),
      dead(battle.foe, foe, theirs),
    ];
    const attacker = this.player(battle.owner);
    const defender = this.player(battle.foeowner);
    const isWar = attacker !== undefined && defender !== undefined;
    const base = town ?? (post && this.base(post));
    const fixed = [
      this.mend(this.town(battle.origin), attacker, ours),
      // Nobody mends anything for whoever lost the place.
      conquered ? 0 : this.mend(base, defender, others),
    ];
    const spoils = isWar ? seized(won ? others + guests : ours) : 0;
    // It belongs to whoever has the place now, or to the town behind a post.
    const keeper = base?.owner && !(won && !conquered) ? base : undefined;
    const taken = (won && !conquered) || keeper ? spoils : 0;
    if (won && !conquered) {
      const more = bale(IMPORTS, taken).map((n, k) => n + (wares?.[k] ?? 0));
      battle.trip.wares = unlessNone(
        more.map((n, k) => n + (battle.trip.wares?.[k] ?? 0))
      );
    } else if (keeper && taken) {
      credit(keeper, bale(IMPORTS, taken));
      this.store(keeper);
    }
    const told = (isWinner: boolean, n: number) => {
      const both = { mended: n, seized: isWinner ? taken : 0 };
      return both.mended + both.seized ? both : undefined;
    };
    return [told(won, fixed[0]), told(!won, fixed[1])];
  }

  /** What the smithy of a town mends of the rifles of its own who fell. */
  private mend(
    home: Town | undefined,
    owner: Player | undefined,
    rifles: number
  ) {
    const fixed =
      home && home.owner === owner?.id ? mended(rifles, home.levels[FORGE]) : 0;
    if (home && fixed) {
      credit(home, bale(IMPORTS, fixed));
      this.store(home);
    }
    return fixed;
  }

  /** Whoever won without staying leaves with what they can. */
  private sack(battle: Battle, town: Town, outcome: Outcome, now: number) {
    const { loot, wares } = this.plunder(battle, town, outcome, now);
    town.res = town.res.map((v, r) => v - loot[r]) as Goods;
    chargeWares(town, wares ?? noWares());
    this.commerce.sacked(battle.owner, town, now);
  }

  /** Whether a battle gives a city to whoever won it. Once towns can be besieged
   * nobody takes one in an afternoon. */
  private isConquest(
    { owner }: Battle,
    town: Town | undefined,
    { won }: Outcome,
    now: number
  ) {
    return (
      Boolean(won && town?.city && this.player(owner)) && !this.isOpen(now)
    );
  }

  /** What a defence leaves in the hearts of a town. `beaten` is who lost it to
   * another caudillo: they stop paying whoever had to protect them. */
  private feel(
    { owner, trip: { allied = 0 }, troops }: Battle,
    town: Town,
    won: boolean,
    beaten: Player | false | undefined,
    now: number
  ) {
    // Nobody is proud of sending a friend with a lance back home.
    const came = sum(troops.slice(0, 3)) + allied;
    const counts =
      this.loyalSince(town, now) !== undefined &&
      (won || outsider(owner) || serious(came, town.people));
    if (town.owner && counts) {
      town.mood = attacked(town.mood, won, now, this.tempo);
    }
    if (beaten) {
      this.embassy.fell(beaten.id, now);
    }
  }

  private afterDefence(
    battle: Battle,
    town: Town,
    outcome: Outcome,
    { conquered, guns }: { conquered: boolean; guns: number },
    now: number
  ) {
    town.rest = now;
    const saved = conquered ? this.spared(battle, town) : undefined;
    // What is fought around a circle does not reach the town.
    const reached = !battle.trip.campo;
    if (reached && outcome.won && !conquered) {
      this.sack(battle, town, outcome, now);
    }
    const chief = this.player(battle.foeowner);
    const attacker = this.player(battle.owner);
    if (reached) {
      const beaten = outcome.won && attacker && chief;
      this.feel(battle, town, outcome.won, beaten, now);
    }
    this.thinOut(battle, town, outcome, conquered);
    const attackerFaction = attacker?.leader.faction;
    if (conquered) {
      this.witness(town.x, town.y, now);
      town.riders = 0;
      this.smithy.empty(town.id);
      this.wards.empty(town.id);
      this.leaveUndone(battle.foeowner, town, now);
      this.sql.exec("DELETE FROM job WHERE town=?", town.id);
      this.waiting.forget(town.id);
      this.withdraw(town);
      // The smugglers were dealing with whoever lost it.
      this.sql.exec(
        "DELETE FROM happening WHERE kind='trato' AND town=?",
        town.id
      );
      this.settleAll(
        [attackerFaction, chief?.leader.faction].filter((f) => f !== undefined),
        now
      );
      this.gains.clear();
      this.score.settle(now);
      this.picture = undefined;
      if (chief) {
        const far = farFrom(town);
        this.lookBack(chief.id, [town.x, town.y, far], now);
        this.picture = undefined;
      }
      const joins = this.joining(town, attacker, chief, now);
      this.crossing.guards.remove(town.id);
      town.owner = battle.owner;
      town.people = Math.floor(roomOf(town) / 2);
      town.hands = nothing();
      town.barred = 0;
      town.troops = add(army(outcome.left, guns), joins);
      // Those who take it live there from now on, among its men.
      town.folk = usual(town.people, heads(town.troops));
      if (chief && chief.home === town.id) {
        this.escape(chief, battle, outcome, now);
      }
    } else {
      town.troops = add(town.troops, outcome.foe);
      if (chief && battle.foehero && !outcome.foeHero) {
        this.storeHero(
          { ...chief, healed: now + this.wound(town.id, now) },
          now
        );
      }
    }
    this.store(town);
    if (saved) {
      this.pullOut(chief, saved, town, now);
      this.redirect(town, now);
      this.overtaken(town);
    }
  }

  /** People who join whoever takes a city that nobody had claimed, and also the
   * Coalition when it takes one from the Restorer. */
  private joining(
    town: Town,
    heir: Player | undefined,
    chief: Player | undefined,
    now: number
  ) {
    const cheered =
      !chief ||
      (heir !== undefined &&
        chief.leader.faction === this.reign.faction(now) &&
        this.reign.joined(heir, now));
    const crowd = cheered ? rule(78, VOLUNTEERS, this.dayAt(now)) : 0;
    return [2, 3, 4].map((k) => crowd * rule(31, town.city, k));
  }

  /** What is left of a party that was in a town when it was attacked. */
  private thinOut(
    { foe, foeowner, trip }: Battle,
    town: Town,
    outcome: Outcome,
    lost: boolean
  ) {
    const owner = this.player(foeowner)?.id;
    if (!(owner && count(this.renown.camped(owner, town.id)))) {
      return;
    }
    // A party that came later did not fight.
    if (trip.before && !trip.before.party) {
      return;
    }
    if (lost) {
      this.renown.scatter(owner);
      return;
    }
    const after = add(town.troops, outcome.foe);
    const fell = less(foe, outcome.foe);
    this.renown.cut(owner, add(after, fell), after);
  }

  /** Those who were not at their post or who came when it had begun, with what
   * these brought. They did not fight, and leave before it changes hands. */
  private spared({ foeowner, trip }: Battle, town: Town) {
    const { apart = [0, 0, 0], before } = trip;
    if (!before) {
      // It had begun before anybody took note of who was there.
      const few = apart.map((n, k) => Math.min(n, town.troops[k] ?? 0));
      const none = { allied: undefined, horses: 0, mules: 0, party: false };
      return { crowd: army([0, 0, 0]), late: 0, trip: none, troops: army(few) };
    }
    const rest = spared(town.troops, before.crowd);
    // Only soldiers go. Whatever else was there stays with the city.
    const crowd = army(less(fighters(town.troops), rest));
    const drove = {
      horses: Math.max(0, town.herd.horses - before.horses),
      mules: Math.max(0, town.herd.mules - before.mules),
    };
    const riders = before.allied
      ? undefined
      : this.allies.camped(foeowner, town.id);
    const party =
      !before.party && count(this.renown.camped(foeowner, town.id)) > 0;
    const late = Math.max(0, count(rest) - count(apart));
    return {
      crowd,
      late,
      trip: { ...drove, allied: riders?.n, party },
      troops: add(rest, crowd),
    };
  }

  /** They lose their city, but not one of them. */
  private pullOut(
    chief: Player | undefined,
    { crowd, late, trip, troops }: ReturnType<Mundo["spared"]>,
    town: Town,
    now: number
  ) {
    if (!(chief && count(troops))) {
      return;
    }
    const { id: origin, x, y } = town;
    const { allied, horses, mules, party } = trip;
    bringHerd(town, { horses: -horses, mules: -mules });
    this.store(town);
    if (party) {
      this.renown.leave(chief.id);
    }
    if (allied) {
      this.allies.ride(chief.id);
    }
    const stays = this.townsOf(chief.id).length > 0;
    for (const [kind, all] of [
      ["tarde", late ? less(troops, crowd) : []],
      ["sobra", crowd],
    ] as const) {
      if (stays && count(all)) {
        this.report(chief.id, now, { kind, place: town.name, troops: all });
      }
    }
    this.goHome(chief, { hero: 0, origin, trip, x, y }, troops, nothing(), now);
  }

  /** A post that was taken burns down. If not, it buries its dead. */
  private afterStand(post: Post, outcome: Outcome, now: number) {
    this.tend(post.town, now);
    if (!outcome.won) {
      this.ration({ ...this.feed({ ...post }, now), troops: outcome.foe });
      return;
    }
    this.lookBack(post.owner, [post.x, post.y, rule(53, post.kind)], now);
    this.dropPost(post, now);
    this.standDown(post, now);
  }

  /** Whoever was waiting for their turn finds only ashes. */
  private standDown(post: Post, now: number) {
    for (const battle of this.rows<Battle>(
      "SELECT * FROM battle WHERE post=? AND since=0",
      post.id
    )) {
      this.standEasy(battle, now);
    }
  }

  /** Nobody waits for outlaws who have just been beaten. */
  private dropPlan({ x, y }: Battle, now: number) {
    for (const battle of this.rows<Battle>(
      "SELECT * FROM battle WHERE x=? AND y=? AND since=0",
      x,
      y
    )) {
      if (this.isLate(battle, now)) {
        this.standEasy(battle, now);
      }
    }
  }

  /** There is nobody left to fight, so they come back. */
  private standEasy(battle: Battle, now: number) {
    this.sql.exec("DELETE FROM battle WHERE id=?", battle.id);
    const chief = this.player(battle.owner);
    if (chief) {
      this.report(chief.id, now, { kind: "vacio", x: battle.x, y: battle.y });
      this.goHome(
        chief,
        battle,
        battle.troops,
        battle.trip.loot ?? nothing(),
        now
      );
    }
  }

  /** Whoever attacked leaves, and nobody wins. Those who had come out to defend
   * go back to their places as they were: only they had left them, since the
   * neighbours, the caudillo and the soldiers of friends stay counted in the
   * town until it is over. Nothing is taken, learned or told as a victory. */
  private standBack(battle: Battle, now: number) {
    const { foe, foeowner, since, trip } = battle;
    const town = since ? this.town(battle.town) : undefined;
    const post = since ? this.garrisonOf(battle) : undefined;
    // What they ate out there is counted before they are back.
    this.tend(town?.id ?? post?.town ?? 0, now);
    this.sql.exec("DELETE FROM battle WHERE id=?", battle.id);
    const troops = army(own(foe, trip.aids), trip.guns);
    const place = town && this.town(town.id);
    if (place) {
      place.troops = add(place.troops, troops);
      this.store(place);
    } else if (post) {
      const back = this.feed({ ...post }, now);
      this.ration({ ...back, troops: add(back.troops, troops) });
    }
    if ((place || post) && this.player(foeowner)) {
      this.report(foeowner as string, now, {
        kind: "retirada",
        place: (place ?? post)?.name,
        troops,
        x: battle.x,
        y: battle.y,
      });
    }
  }

  /** Whether they wait for outlaws of a cell where the rules have none now. */
  private isPointless({ foeowner, post, since, town, trip, x, y }: Battle) {
    return !(
      since ||
      town ||
      post ||
      foeowner ||
      trip.prey ||
      rule(15, x, y, 1)
    );
  }

  /** Armies still waiting outside a city meet its new owner. */
  private redirect(town: Town, now: number) {
    const master = this.player(town.owner);
    for (const battle of this.rows<Battle>(
      "SELECT * FROM battle WHERE town=? AND since=0",
      town.id
    )) {
      const chief = this.player(battle.owner);
      const reason = chief && master && this.barred(master, chief, now, true);
      if (chief && !reason) {
        this.sql.exec(
          "UPDATE battle SET foeowner=?, until=? WHERE id=?",
          town.owner,
          now + this.patience(),
          battle.id
        );
        continue;
      }
      this.sql.exec("DELETE FROM battle WHERE id=?", battle.id);
      if (chief) {
        this.report(chief.id, now, {
          kind: "protegido",
          place: town.name,
          reason,
          taken: "espera",
          troops: battle.troops,
        });
        this.goHome(
          chief,
          battle,
          battle.troops,
          battle.trip.loot ?? nothing(),
          now
        );
      }
    }
  }

  /** Those who are still on their way to a city find it with another owner, and
   * are told so if they cannot attack it any more. */
  private overtaken({ id, x, y }: Town) {
    const there = (goal?: { x: number; y: number }) =>
      goal?.x === x && goal.y === y;
    for (const march of [...this.marches().values()]) {
      if (march.kind === "ataque" && (there(march) || there(march.trip.word))) {
        this.sql.exec(
          "UPDATE march SET trip=? WHERE id=?",
          JSON.stringify({ ...march.trip, fell: id }),
          march.id
        );
        this.track(march.id);
      }
    }
  }

  /** A city that changes hands changes the output of whole factions. */
  private settleAll(factions: number[], now: number) {
    for (const town of this.rows<Town>(
      `SELECT town.* FROM town JOIN player ON player.id=town.owner WHERE json_extract(leader,'$.faction') IN (${factions.map(Number).join(",")})`
    )) {
      this.settle(town, now);
    }
  }

  /** How long a caudillo takes to heal, which is less next to a chapel. */
  private wound(town = 0, now = 0) {
    return Math.round((WOUND * this.church.healing(town, now)) / this.haste);
  }

  /** The leader of a lost city reappears in another settlement. */
  private escape(
    chief: Player,
    { foehero, town: lost }: Battle,
    { foeHero }: Outcome,
    now: number
  ) {
    const refuge = this.townsOf(chief.id).find((t) => t.id !== lost);
    // Whoever got there late did not fight, so nothing happened to him.
    const unhurt = foeHero || !(foehero || chief.healed > now);
    const healed = unhurt ? 0 : now + this.wound();
    this.storeHero({ ...chief, healed, home: refuge?.id ?? 0 }, now);
  }

  private afterAttack(
    attacker: Player,
    battle: Battle,
    outcome: Outcome,
    {
      conquered,
      followers = 0,
      guns,
      loot,
    }: {
      conquered: boolean;
      followers?: number;
      guns: number;
      loot: Goods;
    },
    now: number
  ) {
    if (
      outcome.won &&
      !(battle.town || battle.post || outsider(battle.foeowner))
    ) {
      const back = Math.round((BAND_BACK * (1 + Math.random())) / this.haste);
      this.sql.exec(
        "INSERT INTO band (x,y,until) VALUES (?1,?2,?3) ON CONFLICT(x,y) DO UPDATE SET until=?3",
        battle.x,
        battle.y,
        now + back
      );
      this.picture = undefined;
      this.dropPlan(battle, now);
    }
    if (battle.hero && !outcome.hero) {
      const home = this.town(battle.origin);
      const refuge = home?.owner === attacker.id ? home : undefined;
      const bed = refuge?.id ?? this.townsOf(attacker.id)[0]?.id ?? 0;
      this.storeHero(
        {
          ...attacker,
          healed: now + this.wound(bed, now),
          home: bed,
        },
        now
      );
    }
    if (conquered) {
      if (outcome.hero) {
        this.storeHero({ ...attacker, home: battle.town }, now);
      }
      this.moveIn(attacker.id, battle, now);
      return;
    }
    if (battle.trip.campo) {
      this.sieges.fights.backToCamp(
        attacker,
        battle,
        outcome,
        { followers, guns },
        now
      );
      return;
    }
    const left = add(army(outcome.left, guns), [followers]);
    const all = add(battle.trip.loot ?? nothing(), loot);
    const { allied, food, horses, light, mounts, mules, onward, party } =
      battle.trip;
    const { dried, wares } = battle.trip;
    if (outcome.won && onward && count(left) + Number(outcome.hero)) {
      // The way is open: they go on with what they were doing.
      this.depart(
        {
          ...onward,
          fx: battle.x,
          fy: battle.y,
          hero: Number(outcome.hero),
          loot: all,
          origin: battle.origin,
          owner: attacker.id,
          trip: {
            ...onward.trip,
            allied,
            dried,
            food,
            horses,
            kit: battle.trip.kit ?? BARE,
            light,
            mounts,
            mules,
            party,
            wares,
          },
          troops: left,
        },
        this.pace(
          attacker,
          left,
          outcome.hero,
          mounts,
          this.town(battle.origin)
        ),
        now
      );
      return;
    }
    this.goHome(
      attacker,
      { ...battle, hero: Number(outcome.hero) },
      left,
      all,
      now
    );
  }

  /** Those who came with an army that took a city stay in it. */
  private moveIn(owner: string, battle: Battle, now: number) {
    const city = this.town(battle.town);
    if (!city) {
      return;
    }
    if (battle.trip.party) {
      this.encamp(owner, city);
    }
    if (battle.trip.allied) {
      this.allies.arrive(owner, city.id, now);
    }
    this.unloadArmy(city, battle.trip, this.reformed(now) !== undefined);
    this.evict(battle, city, now);
  }

  // Events --------------------------------------------------------------------

  /** Counts what happens in the world, day by day and without names. */
  private note(what: string, now: number) {
    this.sql.exec(
      "INSERT INTO annal (day,what,n) VALUES (?,?,1) ON CONFLICT(day,what) DO UPDATE SET n=n+1",
      dayOf(now),
      what
    );
  }

  /** Every row of the world, to keep somewhere else. */
  private copy(now: number) {
    return { at: now, tables: tablesOf(this.sql) };
  }

  /** The faction of each one, and the screen they were at, if it is known. */
  private sights(ids: string[]) {
    return ids.map((id) => {
      const known = this.seen.get(id);
      const faction = known?.faction ?? this.player(id)?.leader.faction;
      if (!known && faction !== undefined) {
        this.seen.set(id, { at: 0, faction, where: "" });
      }
      return { at: 0, where: "", ...known, faction, id };
    });
  }

  private see({ caudillo: { faction }, id }: Seat, at: number, where: unknown) {
    if (this.seen.size > GUESTS) {
      this.seen.clear();
    }
    const known = typeof where === "string" && SCREENS.has(where) ? where : "";
    this.seen.set(id, { at, faction, where: known });
  }

  /** Milliseconds of one of the spans the rules give in hours. */
  private spell(which: number, now: number) {
    const hours = rule(40, which, Number(this.reformed(now) !== undefined));
    return Math.round((hours * HOUR) / this.haste);
  }

  private happening(
    kind: Happening["kind"],
    field: "owner" | "province" | "town",
    value: number | string
  ): Happening | undefined {
    return this.rows<Happening>(
      `SELECT * FROM happening WHERE kind=? AND ${field}=?`,
      kind,
      value
    )[0];
  }

  private begin(
    data: Partial<Happening> & Pick<Happening, "kind" | "since" | "until">
  ) {
    this.note(`evento:${data.kind}`, data.since);
    this.put(data);
  }

  private put(
    data: Partial<Happening> & Pick<Happening, "kind" | "since" | "until">
  ) {
    this.sql.exec(
      "INSERT INTO happening (kind,owner,town,province,x,y,level,terms,since,until) VALUES (?,?,?,?,?,?,?,?,?,?)",
      data.kind,
      data.owner ?? "",
      data.town ?? 0,
      data.province ?? 0,
      data.x ?? 0,
      data.y ?? 0,
      data.level ?? 0,
      JSON.stringify(data.terms ?? [0, 0, 0, 0]),
      data.since,
      data.until
    );
  }

  /** About once a day something happens to everyone who plays. */
  private visit(owner: string, now: number) {
    const [{ seen }] = this.rows<{ seen: number }>(
      "SELECT seen FROM fate WHERE owner=?",
      owner
    );
    const player = this.player(owner);
    const towns = this.townsOf(owner);
    if (!(player && towns.length) || now - seen > ASLEEP / this.rush) {
      this.sql.exec("DELETE FROM fate WHERE owner=?", owner);
      return;
    }
    this.sql.exec(
      "UPDATE fate SET at=? WHERE owner=?",
      now +
        this.spell(REST, now) +
        Math.round(this.spell(WHIM, now) * Math.random()),
      owner
    );
    const town = towns[Math.floor(Math.random() * towns.length)];
    const omen =
      this.omens.shift() ??
      rule(
        39,
        Math.random(),
        Number(player.shield > now || this.reign.over(now)),
        Number(this.reformed(now) !== undefined)
      );
    // Whatever cannot happen now leaves its turn to the smugglers.
    if (
      !(
        (omen === RAID && this.raid(player, town, now)) ||
        (omen === DROUGHT && this.wither(province(town.x, town.y), now)) ||
        (omen === STORM && this.drench(province(town.x, town.y), now))
      )
    ) {
      this.smuggle(owner, town, now);
    } else if (rule(78, SHOPPING, this.dayAt(now)) < 1) {
      // With the ports closed they come besides everything else.
      this.smuggle(owner, town, now);
    }
  }

  /** How long before it arrives a raid is known about. */
  private warning(town: Town, now: number) {
    return this.spell(WARNING, now) + this.church.warning(town.id, now);
  }

  private raid(player: Player, town: Town, now: number) {
    // Nobody gets through a closed circle.
    if (this.sieges.isShut(town.id)) {
      return false;
    }
    if (this.heading(town.x, town.y).some((m) => outsider(m.owner))) {
      return false;
    }
    if (rule(41, town.x, town.y) >= 0) {
      if (this.peoples.truce(now)) {
        return this.receiveGuests(player, town, now);
      }
      const camp = this.peoples.muster(this.whoIs(player), town, now);
      if (camp === "peace") {
        return this.receiveGuests(player, town, now);
      }
      if (camp) {
        this.sally(town, camp, now);
        return true;
      }
    }
    const cols = rule(23, 0);
    const cell = rule(this.hiding(now), town.x, town.y, 8, 14, Math.random());
    if (cell < 0) {
      return false;
    }
    const [fx, fy] = [cell % cols, Math.floor(cell / cols)];
    this.threaten(town, now, {
      arrive: now + this.warning(town, now),
      depart: now,
      frontier: 0,
      fx,
      fy,
      owner: raiders(0),
      trip: {},
    });
    return true;
  }

  /** Warriors of a nation leave their camp and follow the old trails. */
  private sally(town: Town, camp: Camp, now: number) {
    const { route, ...when } = this.peoples.sally(
      camp,
      town,
      this.warning(town, now),
      now
    );
    this.threaten(town, now, {
      ...when,
      frontier: 1,
      owner: warriors(camp.nation, camp.id),
      trip: { route },
    });
  }

  private threaten(
    town: Town,
    now: number,
    raid: Pick<March, "arrive" | "depart" | "fx" | "fy" | "owner" | "trip"> & {
      frontier: number;
    }
  ) {
    const luck = Math.random();
    const troops = [2, 3, 4].map((k) =>
      rule(32, bulk(town), k, raid.frontier, luck)
    );
    this.roam(raid.owner, army(troops), {
      ...raid,
      kind: "ataque",
      loot: nothing(),
      x: town.x,
      y: town.y,
    });
    this.note("evento:malon", now);
    this.report(town.owner ?? "", now, {
      kind: "malon",
      name: alias(raid.owner),
      nation: nationOf(raid.owner)?.nation,
      place: town.name,
    });
  }

  /** Puts somebody without an account on the road. */
  private roam(
    owner: string,
    troops: Army,
    march: Pick<
      March,
      "arrive" | "depart" | "fx" | "fy" | "kind" | "loot" | "trip" | "x" | "y"
    >
  ) {
    const [{ id }] = this.rows<{ id: number }>(
      "INSERT INTO march (owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,depart,arrive,trip) VALUES (?,?,0,?,?,?,?,?,0,?,'',0,?,?,?) RETURNING id",
      owner,
      march.kind,
      march.x,
      march.y,
      march.fx,
      march.fy,
      written(troops),
      JSON.stringify(march.loot),
      march.depart,
      march.arrive,
      JSON.stringify(march.trip)
    );
    this.track(id);
    this.alert(id);
  }

  // The nations -----------------------------------------------------------------

  private whoIs({ id, leader }: Player) {
    return { faction: leader.faction, id };
  }

  /** Some people of a nation with no quarrel come to the plaza to trade. */
  private receiveGuests(player: Player, town: Town, now: number) {
    const camp = this.peoples.visitor(this.whoIs(player), town, now);
    if (!camp) {
      return false;
    }
    const { nation } = camp;
    const gift = only(rule(94, nation, 1), rule(104, bulk(town)));
    this.settle(town, now);
    this.stow(town, gift);
    this.peoples.visited(this.whoIs(player), nation, now);
    // They also tell where they are camping.
    this.meetCamps(player.id, [camp], now);
    this.note("evento:visita", now);
    this.report(player.id, now, {
      kind: "visita",
      loot: gift,
      nation,
      place: town.name,
    });
    return true;
  }

  private meetCamps(id: string, camps: Camp[], now: number) {
    const mind = this.mind(id, now);
    const fresh = camps.filter(
      (c) => now - (mind.camps?.[c.id]?.at ?? 0) > HOUR / this.haste
    );
    if (fresh.length) {
      mind.camps = {
        ...mind.camps,
        ...Object.fromEntries(
          fresh.map(({ id: camp, x, y }) => [camp, { at: now, x, y }])
        ),
      };
      this.keepInMind(id, mind);
    }
  }

  private trespass(
    player: Player,
    { depart, name, x, y }: March,
    kind: "post" | "town",
    now: number
  ) {
    // Whoever left before could not know that somebody lived there.
    if (depart < this.peoples.since) {
      return;
    }
    const harm = this.peoples.trespass(this.whoIs(player), { x, y }, kind, now);
    if (harm) {
      this.note(harm.broken ? "pueblo:roto" : "pueblo:tierra", now);
      if (harm.broken) {
        this.renown.lose(player.id, "broken", now);
        this.callBack(player.id, harm.nation, now);
      }
      this.report(player.id, now, { ...harm, kind: "agravio", place: name });
    }
  }

  /** Their people do not follow whoever broke the treaty. */
  private callBack(owner: string, nation: number, now: number) {
    if (this.allies.of(owner)?.nation === nation) {
      this.partWays(owner, "roto", now);
    }
    const gone = this.renown.part(owner, nation);
    const town = gone && this.town(gone.town);
    if (town) {
      this.settle(town, now);
      town.troops[2] = Math.max(0, town.troops[2] - gone.many);
      this.store(town);
    }
  }

  // The Church ----------------------------------------------------------------

  private knowsOf(owner: string, mission: number, now: number) {
    return this.mind(owner, now).missions?.includes(mission) === true;
  }

  /** Nothing is raised where somebody knows that there is a mission. */
  private respect(player: Player, holy: Mission | undefined, now: number) {
    if (holy && this.knowsOf(player.id, holy.id, now)) {
      refuse("Queda pegado a una misión. Buscá un lugar un poco más allá.");
    }
  }

  /** A chapel goes, and its church with it. */
  private unroof(player: Player, town: Town, now: number) {
    if (this.fitting(town, CHAPEL)) {
      refuse("Ahí hay una obra mayor. Cancelala primero.");
    }
    raze(town, CHAPEL);
    this.store(town);
    this.church.remove(player.id, town.id, now);
  }

  /** Visits, alms and plots for a chapel. */
  private worship(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const { que } = order;
    const { alms, value } = this.church.faith(player.id, now);
    const chapel = this.church.chapel(town.id);
    const known = this.church.closest(
      [town],
      this.church.missions.filter((m) => this.knowsOf(player.id, m.id, now))
    );
    const friend = () =>
      known ?? refuse("Primero mandá un chasqui a alguna misión.");
    if (que === "visitar") {
      const goal = this.church.missions.find((m) => m.id === order.mision);
      const near = this.church.closest(this.townsOf(player.id));
      if (!(goal && (goal === near || this.knowsOf(player.id, goal.id, now)))) {
        return refuse("Todavía no sabés de esa misión.");
      }
      this.ride(player, town, { x: goal.x, y: goal.y }, now);
    } else if (que === "limosna") {
      friend();
      if (alms > now) {
        refuse("Ya mandaste una limosna hace poco.");
      }
      this.pay(
        town,
        goods((r) => rule(147, bulk(town), r))
      );
      this.petition(player, this.church.gave(player.id, now), friend().id, now);
      this.renown.earn(player.id, "alms", now);
    } else if (que === "capilla") {
      if (town.city) {
        refuse("Las ciudades ya tienen sus iglesias.");
      }
      if (chapel) {
        refuse(`En ${town.name} ya hay una capilla.`);
      }
      const { id } = friend();
      if (value < rule(146)) {
        refuse("Todavía no te conocen tanto como para pedirte una parcela.");
      }
      this.pay(
        town,
        goods((r) => rule(148, r))
      );
      this.church.raise(player.id, town.id, id, now);
    } else if (que === "quitar") {
      if (!chapel) {
        refuse(`En ${town.name} no hay ninguna capilla.`);
      }
      this.unroof(player, town, now);
    } else {
      return outdated();
    }
    this.note(`iglesia:${que}`, now);
  }

  /** A chasqui is back from a mission. */
  private pilgrim(player: Player, { x, y }: March, now: number) {
    const mission = this.church.at(x, y);
    const visit = mission?.open && this.church.visited(player.id, now);
    if (mission && visit) {
      this.report(player.id, now, { kind: "mision", mission: mission.id });
      this.petition(player, visit, mission.id, now);
      return mission.id;
    }
  }

  /** They think well enough of somebody to ask for a plot. */
  private petition(
    player: Player,
    { asks }: { asks: boolean },
    mission: number,
    now: number
  ) {
    const room = this.townsOf(player.id).some(
      (t) => !(t.city || this.church.chapel(t.id))
    );
    if (asks && room) {
      this.report(player.id, now, { kind: "parcela", mission });
    }
  }

  /** The Church does not forget who sacks a town with a chapel. */
  private desecrate(
    battle: Battle,
    town: Town | undefined,
    outcome: Outcome,
    now: number
  ) {
    const sacked =
      town !== undefined &&
      outcome.won &&
      !battle.trip.campo &&
      this.player(battle.owner) !== undefined &&
      this.church.chapel(town.id) !== undefined &&
      this.church.stands(town.id, now);
    if (sacked) {
      this.church.sacked(battle.owner, now);
      this.renown.lose(battle.owner, "chapel", now);
    }
    return sacked || undefined;
  }

  /** Gifts, treaties, barters and calls for help. */
  private treat(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const { nation, que } = order;
    if (!(natural(nation, NATIONS) && nation)) {
      return refuse("Elegí con qué pueblo hablar.");
    }
    const who = this.whoIs(player);
    const mind = this.mind(player.id, now);
    if (!this.peoples.contact(nation, this.townsOf(player.id), mind, now)) {
      refuse("Ningún mensajero tuyo sabe dónde acampan.");
    }
    const bond = this.peoples.bond(player.id, who.faction, nation, now);
    const size = bulk(town);
    const trusts = (which: keyof typeof FAITH, text: string) =>
      bond.value >= rule(108, FAITH[which]) || refuse(text);
    if (que === "obsequio") {
      if (bond.gift > now) {
        refuse("Ya recibieron un obsequio tuyo hace poco.");
      }
      this.pay(
        town,
        goods((r) => rule(101, size, r))
      );
      this.peoples.given(who, nation, now);
      this.renown.earn(player.id, "gift", now);
    } else if (que === "tratado") {
      trusts(
        "treaty",
        "No quieren parlamentar con vos. Empezá por un obsequio."
      );
      if (bond.until - now > this.peoples.term("renew")) {
        refuse("El tratado sigue en pie. Renovalo cuando esté por vencer.");
      }
      this.pay(
        town,
        goods((r) => rule(102, size, bond.value, r))
      );
      this.peoples.agreed(who, nation, now);
      this.renown.earn(player.id, "treaty", now);
      this.callOff(player, nation, now);
    } else if (que === "trueque") {
      trusts("swap", "No quieren comerciar con vos.");
      if (bond.swap > now) {
        refuse("Ya hicieron trueque hace poco. Esperá a que vuelvan.");
      }
      this.pay(town, only(rule(94, nation, 2), rule(103, size, bond.value, 0)));
      this.stow(
        town,
        only(rule(94, nation, 1), rule(103, size, bond.value, 1))
      );
      this.peoples.bartered(who, nation, now);
      this.renown.earn(player.id, "barter", now);
    } else if (que === "auxiliares") {
      this.callRiders(player, town, bond, now);
    } else if (que === "partida") {
      this.invite(player, town, bond, now);
    } else {
      return outdated();
    }
    this.note(`pueblo:${que}`, now);
  }

  /** A nation sends some of its riders for as long as the treaty lasts. */
  private callRiders(player: Player, town: Town, bond: Bond, now: number) {
    const { nation, spears, until, value } = bond;
    if (!rule(400, nation)) {
      refuse("No mandan jinetes a pelear en guerras ajenas.");
    }
    if (until <= now) {
      refuse("Primero hace falta un tratado.");
    }
    if (value < rule(108, FAITH.spears)) {
      refuse("Todavía no confían tanto en vos.");
    }
    if (this.allies.of(player.id)) {
      refuse("Ya tenés auxiliares. Podés pedir otros cuando se vuelvan.");
    }
    if (spears > now) {
      refuse("Ya te mandaron jinetes hace poco.");
    }
    const size = bulk(town);
    this.pay(town, only(0, rule(105, size, 1)));
    this.peoples.called(this.whoIs(player), nation, now);
    this.allies.come(player.id, nation, rule(105, size, 0), town.id, now);
  }

  /** Some riders of a nation want to follow the caudillo. */
  private invite(player: Player, town: Town, bond: Bond, now: number) {
    if (bond.until <= now) {
      refuse("Primero hace falta un tratado.");
    }
    if (bond.value < rule(108, FAITH.news)) {
      refuse("Todavía no confían tanto en vos.");
    }
    if (player.home !== town.id || player.healed > now) {
      refuse(`Tu caudillo tiene que estar sano y en ${town.name}.`);
    }
    if (this.fighting(town.id)) {
      refuse("Hay una batalla en el pueblo. Esperá a que termine.");
    }
    const guests = this.renown.asks(player.id, town.id, now);
    if (typeof guests === "string") {
      return refuse(guests);
    }
    this.pay(town, only(0, guests.food));
    town.troops = add(town.troops, [0, 0, guests.many]);
    this.store(town);
    this.renown.invite(player.id, bond.nation, guests.many, town.id, now);
  }

  /** Whether outlaws may join the party, or a farewell to all of it. */
  private lead(player: Player, order: Record<string, unknown>, now: number) {
    if (order.que === "abrir") {
      this.renown.welcome(player.id, order.abierta === true);
      return;
    }
    if (order.que !== "despedir") {
      return outdated();
    }
    const town = this.townsOf(player.id).find((t) =>
      this.renown.camped(player.id, t.id).some(Boolean)
    );
    if (!town) {
      return refuse("Tu partida no está en ningún pueblo.");
    }
    if (this.fighting(town.id)) {
      refuse("Tu partida está peleando. Esperá a que termine la batalla.");
    }
    this.settle(town, now);
    const party = this.renown.camped(player.id, town.id);
    town.troops = spared(town.troops, party);
    this.store(town);
    this.renown.scatter(player.id);
    this.note("partida:despedida", now);
  }

  /** A treaty also turns back the warriors who were already on their way. */
  private callOff(player: Player, nation: number, now: number) {
    for (const { x, y } of this.townsOf(player.id)) {
      for (const march of this.heading(x, y)) {
        if (
          march.kind === "ataque" &&
          nationOf(march.owner)?.nation === nation
        ) {
          this.untrack(march.id, now);
          this.report(player.id, now, {
            kind: "pacto",
            name: alias(march.owner),
            nation,
            place: this.townAt(x, y)?.name,
          });
        }
      }
    }
  }

  /** Warriors who won go home with the cattle, or go on if they were caught
   * and got away. */
  private takeHome(
    battle: Battle,
    town: Town | undefined,
    outcome: Outcome,
    loot: Goods,
    now: number
  ) {
    const { prey } = battle.trip;
    const owner = prey ? battle.foeowner : battle.owner;
    const won = prey ? !outcome.won : outcome.won;
    const people = nationOf(owner);
    const troops = army(prey ? outcome.foe : outcome.left);
    if (!(people && owner && won && count(troops))) {
      return;
    }
    const { arrive, route, x, y } = this.peoples.homeward(
      people.camp,
      battle,
      now
    );
    this.roam(owner, troops, {
      arrive,
      depart: now,
      fx: battle.x,
      fy: battle.y,
      kind: "vuelta",
      loot: prey?.loot ?? loot,
      trip: { route, victim: prey?.victim ?? town?.id },
      x,
      y,
    });
  }

  /** The ones who are taking away what somebody had. */
  private robbers(towns: Town[], now: number) {
    const own = new Set(towns.map((t) => t.id));
    return [...this.marches().values()].filter(
      ({ arrive, kind, owner, trip: { victim } }) =>
        kind === "vuelta" &&
        victim !== undefined &&
        own.has(victim) &&
        arrive > now &&
        nationOf(owner)
    );
  }

  /** Riders go after them, to where they can still cut them off. */
  private pursue(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const prey = this.robbers(this.townsOf(player.id), now).find(
      (m) => m.id === order.march
    );
    if (!prey) {
      return refuse("Ya no hay rastro de ellos.");
    }
    const { party, troops } = this.muster(player, town, order, now);
    if (troops[GUNS]) {
      refuse("Con cañones no se alcanza a nadie.");
    }
    const hero = order.hero === true;
    const mounts = this.saddled(town, troops, order.caballos);
    const pace =
      (this.pace(player, troops, hero, mounts, town) *
        this.weather(MARCHES, town.x, town.y, now) *
        1000) /
      this.haste;
    const spot = cutOff(
      prey,
      town,
      pace,
      now,
      this.isReformed ? FEET : ANYWHERE
    );
    if (!spot) {
      return refuse("No los alcanzan antes de que lleguen a sus toldos.");
    }
    town.troops = less(town.troops, troops);
    this.store(town);
    if (hero) {
      this.storeHero({ ...player, home: 0 }, now);
    }
    if (party) {
      this.renown.leave(player.id);
    }
    this.depart(
      {
        fx: town.x,
        fy: town.y,
        hero: Number(hero),
        kind: "persecucion",
        loot: nothing(),
        name: alias(prey.owner),
        origin: town.id,
        owner: player.id,
        play: Number(order.play === true),
        trip: { mounts, party: party || undefined, prey: prey.id },
        troops,
        x: spot.x,
        y: spot.y,
      },
      // They wait for them there if they get there first.
      ((spot.t - now) * this.haste) / (spot.cost * 1000),
      now
    );
  }

  private intercept(player: Player, march: March, now: number) {
    const prey = this.marches().get(march.trip.prey ?? 0);
    if (!prey || prey.kind !== "vuelta" || prey.arrive <= now) {
      this.report(player.id, now, { kind: "vacio", x: march.x, y: march.y });
      this.goHome(player, march, march.troops, march.loot, now);
      return;
    }
    this.untrack(prey.id, now);
    const nation = nationOf(prey.owner)?.nation;
    if (nation) {
      this.peoples.chased(this.whoIs(player), nation, now);
    }
    this.note("pueblo:persecucion", now);
    this.besiege(march, undefined, now, undefined, prey);
  }

  /** Everybody who may have seen warriors on their way to a town. */
  private watchers(id: string, towns: Town[], now: number) {
    const near = rule(53, 3);
    return [
      ...towns.map(
        (town): Watcher => ({
          counts: town.levels[TOWER] > 0,
          far: farFrom(town),
          kind: "pueblo",
          name: town.name,
          x: town.x,
          y: town.y,
        })
      ),
      ...this.postsOf(id)
        .filter((p) => count(p.troops))
        .map(
          ({ kind, name, x, y }): Watcher => ({
            counts: kind === LOOKOUT,
            far: rule(53, kind),
            kind: kind === LOOKOUT ? "mangrullo" : "puesto",
            name,
            x,
            y,
          })
        ),
      ...this.peoples.watchers(id, now),
      ...this.marchesOf(id).map((march) => ({
        counts: false,
        far: near,
        kind: "marcha" as const,
        march,
        name: march.kind,
        x: march.x,
        y: march.y,
      })),
    ];
  }

  /** A cell close to a town where smugglers would wait. */
  private cove({ x: tx, y: ty }: Pick<Town, "x" | "y">, now: number) {
    const cols = rule(23, 0);
    for (let n = 0; n < 12; n++) {
      const cell = rule(this.hiding(now), tx, ty, 3, 6, Math.random());
      const [x, y] = [cell % cols, Math.floor(cell / cols)];
      if (cell >= 0 && !this.crowded(x, y)) {
        return { x, y };
      }
    }
  }

  /** They know what is missing in a town, and what there is too much of. */
  private smuggle(owner: string, town: Town, now: number) {
    if (this.happening("trato", "owner", owner)) {
      return;
    }
    this.settle(town, now);
    const spot = this.cove(town, now);
    if (!spot) {
      return;
    }
    const [least, most] = [Math.min(...town.res), Math.max(...town.res)];
    const give = town.res.indexOf(least);
    const ask = town.res.lastIndexOf(most);
    const store = town.levels[STORE];
    this.begin({
      kind: "trato",
      level: rule(33, bulk(town)),
      owner,
      since: now,
      terms: [
        give,
        rule(34, store, 1),
        ask === give ? (give + 1) % YIELDS.length : ask,
        rule(34, store, 0),
      ],
      town: town.id,
      until: now + this.spell(STAY, now),
      ...spot,
    });
    this.report(owner, now, { kind: "trato", place: town.name });
  }

  /** The sky is clear until it is looked at again. */
  private clear(now: number, owed: number) {
    const until = now + this.droughts.gap();
    this.put({ kind: "raso", since: now, terms: [owed, 0, 0, 0], until });
  }

  /** Maybe it stops raining somewhere. */
  private scan({ since, terms: [before] }: Happening, now: number) {
    const day = (at: number) => this.dayAt(at);
    const { land, owed } = this.droughts.look(now, day, before, now - since);
    if (land && !this.reign.over(now + this.droughts.notice())) {
      this.forewarn(land, now);
    }
    this.clear(now, owed);
  }

  /** The luck of somebody brings a drought to their province. Until the day of
   * the revision that was how all of them came: at once, for a day. */
  private wither(land: number, now: number) {
    if (this.reformed(now) !== undefined) {
      return this.forewarn(land, now);
    }
    if (this.droughts.over(land) || this.storms.over(land)) {
      return false;
    }
    this.parch(land, now);
    return true;
  }

  /** A drought is coming to a province, and everybody there has time to dig. */
  private forewarn(land: number, now: number) {
    if (this.droughts.spoken(land)) {
      return false;
    }
    const from = now + this.droughts.notice();
    const until = from + this.droughts.lasts();
    this.settleLand(land, now, { from, kind: "amago", until });
    this.put({ kind: "amago", province: land, since: now, until: from });
    this.droughts.count(land);
    this.droughts.drop();
    this.picture = undefined;
    return true;
  }

  /** It begins. */
  private parch(land: number, now: number) {
    const until =
      now +
      (this.reformed(now) === undefined
        ? this.spell(DRY, now)
        : this.droughts.lasts());
    this.settleLand(land, now, { kind: "sequia", until });
    this.begin({ kind: "sequia", province: land, since: now, until });
    this.droughts.drop();
    this.picture = undefined;
  }

  /** Another storm is coming. Nobody knows when, or where. */
  private cloud(now: number) {
    const until = now + this.storms.gap();
    this.put({ kind: "nublado", since: now, until });
  }

  /** It rains for days over a province, unless there is a drought. */
  private drench(land: number, now: number) {
    if (this.storms.now() || this.droughts.spoken(land)) {
      return false;
    }
    const until = now + this.storms.lasts();
    this.settleLand(land, now, { kind: "temporal", until });
    this.begin({ kind: "temporal", province: land, since: now, until });
    this.storms.drop();
    this.picture = undefined;
    return true;
  }

  /** Brings a whole province up to date and tells its caudillos why. */
  private settleLand(land: number, now: number, news?: Report) {
    const told = new Set<string>();
    for (const town of this.rows<Town>(
      "SELECT * FROM town WHERE owner IS NOT NULL"
    )) {
      if (province(town.x, town.y) !== land) {
        continue;
      }
      this.settle(town, now);
      if (news && town.owner && !told.has(town.owner)) {
        told.add(town.owner);
        this.report(town.owner, now, { ...news, province: land });
      }
    }
  }

  // The cities ------------------------------------------------------------------

  /** Something begins or ends in a city, or fate looks for the next one. */
  private befall(id: number, now: number) {
    const fortune = this.fortunes.find(id);
    if (!fortune) {
      const next = this.fortunes.draw(
        now,
        (at) => this.dayAt(at),
        (city) =>
          this.droughts.parches({ x: rule(22, city, 0), y: rule(22, city, 1) }),
        (city) => this.regions.hasDroves(city, now)
      );
      if (next) {
        this.proclaim(next, now);
      }
      return;
    }
    const [town] = this.rows<Town>(
      "SELECT * FROM town WHERE city>0 AND city=?",
      fortune.city
    );
    if (town) {
      this.settle(town, now);
    }
    this.fortunes.turn(fortune);
    this.proclaim(fortune, now);
  }

  /** Tells whoever rules a city, and later also those who helped and those who
   * live nearby. They only read what everybody can see on the map. */
  private proclaim(fortune: Fortune, now: number) {
    const { city, got, kind, need, since, stage, until } = fortune;
    const heard = new Map<string, "ayudo" | "cerca" | "manda">();
    if (stage !== TOLD) {
      const [x, y] = [rule(22, city, 0), rule(22, city, 1)];
      for (const town of this.rows<Pick<Town, "x" | "y"> & { owner: string }>(
        "SELECT owner, x, y FROM town WHERE owner IS NOT NULL"
      )) {
        if (Math.hypot(town.x - x, town.y - y) <= rule(166, 1)) {
          heard.set(town.owner, "cerca");
        }
      }
      for (const { owner } of this.fortunes.helpers(fortune)) {
        heard.set(owner, "ayudo");
      }
    }
    const [town] = this.rows<Town>(
      "SELECT * FROM town WHERE city>0 AND city=?",
      city
    );
    if (town?.owner) {
      heard.set(town.owner, "manda");
    }
    const news = {
      city,
      cut: need > 0 && got >= need,
      kind: "ciudad" as const,
      place: CITY_NAMES[city - 1],
      since,
      stage: ["anuncio", "empieza", "termina"][stage],
      until,
      what: kind,
    };
    for (const [owner, role] of heard) {
      this.report(owner, now, { ...news, role });
    }
    if (stage === ON) {
      this.note(`evento:${FORTUNES[kind]}`, now);
    } else if (stage === OVER && news.cut) {
      this.note("evento:socorrida", now);
    }
  }

  /** What an order says about one of them, if it is not over. */
  private fortuneOf(order: Record<string, unknown>, isFair: boolean) {
    const fortune =
      this.fortunes.find(order.event) ?? refuse("Eso ya terminó.");
    if (isFair !== (fortune.kind === FAIR)) {
      refuse("Ahí no hace falta eso.");
    }
    return fortune;
  }

  /** A cart for a city, which has to get there before it is over. */
  private cartTo(
    player: Player,
    town: Town,
    { city, since, until }: Fortune,
    loot: Goods,
    trip: March["trip"] & { escolta?: unknown },
    now: number
  ) {
    this.haul(town, sum(loot));
    this.pay(town, loot);
    const id = this.depart(
      {
        fx: town.x,
        fy: town.y,
        hero: 0,
        kind: "abasto",
        loot,
        name: CITY_NAMES[city - 1],
        origin: town.id,
        owner: player.id,
        play: 0,
        trip,
        troops: this.crossing.escort(town, trip.escolta, now),
        x: rule(22, city, 0),
        y: rule(22, city, 1),
      },
      carting(player.leader.faction, town),
      now
    );
    const arrive = this.marches().get(id)?.arrive ?? now;
    if (arrive >= until) {
      refuse("Las carretas llegarían cuando ya terminó.");
    }
    if (trip.fair && arrive < since) {
      refuse("Las carretas llegarían antes de que abra la feria.");
    }
  }

  /** Food or gold for a city in trouble. Its own ruler takes it from its store. */
  private succour(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const fortune = this.fortuneOf(order, false);
    const missing = fortune.need - fortune.got;
    if (missing <= 0) {
      refuse("Ya juntaron lo que hacía falta.");
    }
    const { amount } = order;
    if (!natural(amount, 1e6) || amount < Math.min(rule(171), missing)) {
      return refuse(`Mandá por lo menos ${Math.min(rule(171), missing)}.`);
    }
    // Nobody sends more than what is missing.
    const load = only(this.fortunes.good(fortune), Math.min(amount, missing));
    if (town.city === fortune.city) {
      this.pay(town, load);
      this.thank(player, fortune, load, now);
      if (fortune.stage === ON && fortune.until <= now) {
        this.befall(fortune.id, now);
      }
      return;
    }
    this.cartTo(
      player,
      town,
      fortune,
      load,
      { aid: fortune.id, ...this.crossing.choice(order) },
      now
    );
  }

  /** Merchandise for a fair. What it is changed for comes back in the carts. */
  private toFair(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const fortune = this.fortuneOf(order, true);
    const { amount, give, take } = order;
    if (town.city === fortune.city) {
      refuse("La feria es acá: cambiá en el mercado.");
    }
    if (!this.regions.isOpen(fortune.city, now)) {
      refuse(
        `${CITY_NAMES[fortune.city - 1]} está cerrada en estos años: no comercia.`
      );
    }
    if (
      !(
        natural(give, HIDES) &&
        natural(take, HIDES) &&
        give !== take &&
        natural(amount, 1e6) &&
        amount >= rule(171)
      )
    ) {
      return refuse(`Elegí qué cambiar, desde ${rule(171)}.`);
    }
    this.cartTo(
      player,
      town,
      fortune,
      only(give, amount),
      { fair: { event: fortune.id, take }, ...this.crossing.choice(order) },
      now
    );
  }

  /** What a city takes, and the thanks. It gives back what is left. */
  private thank(player: Player, fortune: Fortune, load: Goods, now: number) {
    const good = this.fortunes.good(fortune);
    const taken = this.fortunes.give(fortune, player.id, load[good], now);
    this.commerce.thank(player.id);
    this.renown.helped(player.id, taken, now);
    this.report(player.id, now, {
      city: fortune.city,
      kind: "ciudad",
      loot: only(good, taken),
      place: CITY_NAMES[fortune.city - 1],
      rest: load[good] - taken,
      stage: taken ? "gracias" : "tarde",
      what: fortune.kind,
    });
    return only(good, load[good] - taken);
  }

  /** They go back with what they were given for some wares, or with some. */
  private sellWares(player: Player, march: March, trade: Trading, now: number) {
    const { loot, trip } = march;
    const { horses, mules, wares } = trip;
    const cargo = { horses, loot, mules, trade, wares };
    const { loot: left, ...load } = this.lonja.arrive(player.id, cargo, now);
    this.turnBack(
      player,
      { ...march, loot: left as Goods, trip: { ...trip, ...load } },
      now
    );
  }

  private unloadHerd(
    player: Player,
    march: March,
    trade: Trading,
    now: number
  ) {
    const cargo = { ...trade, loot: march.loot, owner: player.id };
    const back = this.commerce.herd(cargo, march.trip, now);
    const trip = { ...march.trip, horses: undefined, mules: undefined };
    if (sum(back.loot) + priceOf(back.drove) || march.trip.guard) {
      const load = { ...trip, ...back.drove };
      this.turnBack(
        player,
        { ...march, loot: back.loot as Goods, trip: load },
        now
      );
    }
  }

  /** The carts get to a city. Whatever is not used goes back with them. */
  private unloadAt(player: Player, march: March, now: number) {
    const { aid, auto, fair, trade } = march.trip;
    const fortune = this.fortunes.find(aid ?? fair?.event);
    let left = march.loot;
    if (trade?.ware !== undefined) {
      this.sellWares(player, march, trade, now);
      return;
    }
    if (trade?.animal) {
      this.unloadHerd(player, march, trade, now);
      return;
    }
    if (trade) {
      const cargo = { ...trade, loot: march.loot, owner: player.id };
      left = this.commerce.arrive(cargo, auto === true, now) as Goods;
    } else if (aid && fortune) {
      left = this.thank(player, fortune, march.loot, now);
    } else {
      const city = rule(14, march.x, march.y);
      const news = {
        city,
        kind: "ciudad" as const,
        place: CITY_NAMES[city - 1],
      };
      const isOpen = fair && fortune?.stage === ON;
      if (isOpen) {
        const value = Math.floor(sum(march.loot) * rule(167));
        left = only(fair.take, value);
        this.commerce.sold(player.id, city, sum(march.loot), now);
      }
      this.report(player.id, now, {
        ...news,
        gave: isOpen ? march.loot : undefined,
        loot: left,
        rest: isOpen ? 0 : sum(left),
        stage: isOpen ? "cambio" : "tarde",
        what: fair ? FAIR : 0,
      });
    }
    if (sum(left) || march.trip.guard) {
      this.turnBack(player, { ...march, loot: left }, now);
    }
  }

  /** Smugglers leave, rain returns and offers get old. */
  private pass(id: number, now: number) {
    const [gone] = this.rows<Happening>(
      "SELECT * FROM happening WHERE id=?",
      id
    );
    if (gone?.kind === "oferta") {
      this.expire(gone, now);
      return;
    }
    if (gone?.kind === "sequia") {
      this.settleLand(gone.province, now, { kind: "lluvia" });
      this.sql.exec(
        "DELETE FROM happening WHERE kind='pozos' AND province=?",
        gone.province
      );
      // One from before the revision ends when it was going to. Only if that is
      // later does the province remember it.
      if (this.reformed(now) !== undefined) {
        this.droughts.rest(gone.province, now);
      }
      this.picture = undefined;
    }
    if (gone?.kind === "temporal") {
      this.settleLand(gone.province, now);
      this.picture = undefined;
    }
    this.sql.exec("DELETE FROM happening WHERE id=?", id);
    this.storms.drop();
    this.droughts.drop();
    if (gone?.kind === "amago") {
      this.parch(gone.province, now);
    }
    if (gone?.kind === "raso" && this.reformed(now) !== undefined) {
      this.scan(gone, now);
    }
    if (gone?.kind === "nublado" && !this.reign.over(now)) {
      const land = this.storms.land(
        this.dayAt(now),
        this.reformed(now) === undefined
          ? undefined
          : (p) => this.droughts.spoken(p)
      );
      if (land) {
        this.drench(land, now);
      }
    }
    if (this.storms.idle()) {
      this.cloud(now);
    }
  }

  private barter(id: string, town: Town, order: Record<string, unknown>) {
    const deal = this.happening("trato", "owner", id);
    if (!deal || deal.town !== town.id) {
      return refuse("Los contrabandistas ya se fueron.");
    }
    if (order.play === true) {
      const [give, given, ask, asked] = deal.terms;
      this.pay(town, only(ask, asked));
      this.stow(town, only(give, given));
    }
    this.sql.exec("DELETE FROM happening WHERE id=?", deal.id);
  }

  /** Rations and silver, as so many treaties of the frontier. */
  private parley(
    id: string,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const [march] = natural(order.march, 1e12)
      ? this.rows<March>(
          "SELECT * FROM march WHERE id=? AND owner LIKE '~%' AND x=? AND y=?",
          order.march,
          town.x,
          town.y
        )
      : [];
    if (!march) {
      return refuse("Ya es tarde para parlamentar.");
    }
    this.pay(town, this.tribute(town));
    this.untrack(march.id, now);
    const people = nationOf(march.owner)?.nation;
    const player = this.player(id);
    if (people && player) {
      this.peoples.paidOff(this.whoIs(player), people, now);
    }
    this.report(id, now, {
      kind: "pacto",
      name: alias(march.owner),
      nation: people,
      place: town.name,
    });
  }

  private tribute(town: Town) {
    return goods((r) => rule(35, bulk(town), r));
  }

  private dig(town: Town, now: number) {
    const land = province(town.x, town.y);
    // They can be dug as soon as it is announced, and serve for all of it.
    const drought = this.droughts.over(land) ?? this.droughts.coming(land);
    if (!drought) {
      return refuse("Ya volvió la lluvia.");
    }
    if (this.happening("pozos", "town", town.id)) {
      refuse("Los pozos ya están hechos.");
    }
    this.pay(
      town,
      goods((r) => rule(38, town.levels[FARM], r))
    );
    this.begin({
      kind: "pozos",
      owner: town.owner ?? "",
      province: land,
      since: now,
      town: town.id,
      // They outlast the drought, whose end counts what they saved.
      until: drought.until + 1000,
    });
  }

  private report(owner: string, at: number, data: Report) {
    this.news.delete(owner);
    this.sql.exec(
      "INSERT INTO report (owner,at,data,seen) VALUES (?,?,?,0)",
      owner,
      at,
      JSON.stringify(data)
    );
    this.sql.exec(
      `DELETE FROM report WHERE owner=?1 AND ${NO_LOG} AND id NOT IN (SELECT id FROM report WHERE owner=?1 AND ${NO_LOG} ORDER BY id DESC LIMIT 40)`,
      owner
    );
  }

  private forget(id: string, now: number) {
    this.distrust(id);
    // Before anything else goes, while everybody is still in their place.
    this.sieges.forget(id, now);
    for (const battle of this.rows<Battle>(
      "SELECT * FROM battle WHERE owner=?",
      id
    )) {
      this.standBack(battle, now);
    }
    const lost = this.townsOf(id);
    const cities = lost.filter((t) => t.city);
    // Those whom friends had lent them go home, and theirs leave with them.
    for (const guest of lost.flatMap((t) => this.lent.in(t.id))) {
      this.dislodge(guest, "pueblo", now);
    }
    for (const guest of this.lent.of(id)) {
      this.tend(guest.town, now);
      this.lent.leave(guest.id);
    }
    const { leader, user } = this.player(id) ?? {};
    const faction = leader?.faction;
    if (cities.length && faction !== undefined) {
      this.settleAll([faction], now);
    }
    this.score.settle(now);
    this.score.forget(id);
    this.gains.clear();
    this.roster = undefined;
    for (const { x, y } of lost) {
      this.witness(x, y, now);
    }
    this.picture = undefined;
    for (const town of cities) {
      this.withdraw(town);
      this.store({
        ...town,
        at: now,
        barred: 0,
        hands: nothing(),
        owner: null,
        rest: now,
        riders: 0,
      });
      this.smithy.empty(town.id);
      this.wards.empty(town.id);
      this.sql.exec("DELETE FROM job WHERE town=?", town.id);
      this.waiting.forget(town.id);
    }
    for (const table of ["espera", "herido", "job", "lanza", "mejora"]) {
      this.sql.exec(
        `DELETE FROM ${table} WHERE town IN (SELECT id FROM town WHERE owner=?)`,
        id
      );
    }
    this.crafts.drop();
    this.wards.drop();
    this.waiting.drop();
    this.sql.exec("DELETE FROM town WHERE owner=?", id);
    this.holdings.clear();
    this.roots.clear();
    // What they had sold was already paid for, and goes on without them.
    this.sql.exec(
      "UPDATE march SET owner='', name=? WHERE owner=? AND kind='venta'",
      user ?? "",
      id
    );
    this.disband(id, now);
    this.roster = undefined;
    for (const post of this.postsOf(id)) {
      this.dropPost(post, now);
    }
    this.strike(id);
    this.sql.exec("DELETE FROM known WHERE owner=?", id);
    this.minds.delete(id);
    this.oblivion(user);
    this.sql.exec("DELETE FROM report WHERE owner=?", id);
    this.news.delete(id);
    this.sql.exec("DELETE FROM fate WHERE owner=?", id);
    this.reign.forget(id);
    this.peoples.forget(id);
    this.church.forget(id);
    this.renown.forget(id);
    this.council.forget(id);
    this.glances.forget(id);
    this.fortunes.forget(id);
    this.veins.forget(id);
    const liked = this.released ? this.favour.where(id) : [];
    this.commerce.forget(id);
    this.lonja.forget(id);
    this.regions.forget(id);
    this.support.forget(id);
    this.tolls.forget(id);
    this.volunteers.forget(id);
    this.allies.forget(id);
    this.choices.forget(id);
    this.embassy.forget(id);
    this.crossing.guards.forget(id);
    this.sql.exec("DELETE FROM happening WHERE owner=?", id);
    this.sql.exec("DELETE FROM convoy WHERE owner=?", id);
    this.convoy = undefined;
    this.sql.exec("DELETE FROM hazana WHERE owner=?", id);
    this.seen.delete(id);
    this.sql.exec("DELETE FROM player WHERE id=?", id);
    this.favour.forget(id);
    for (const city of liked) {
      this.favour.weigh(city, now);
    }
    this.stalls = undefined;
    // Nobody will answer what others had proposed to them.
    const gone = new Set(lost.map((t) => t.id));
    for (const offer of this.rows<Happening>(
      "SELECT * FROM happening WHERE kind='oferta' AND level>0"
    )) {
      if (gone.has(offer.level)) {
        this.expire(offer, now);
      }
    }
    // Whoever was fighting them goes home with everyone who had set out.
    for (const battle of this.rows<Battle>(
      "SELECT * FROM battle WHERE foeowner=?",
      id
    )) {
      this.sql.exec("DELETE FROM battle WHERE id=?", battle.id);
      const attacker = this.player(battle.owner);
      if (attacker) {
        this.goHome(
          attacker,
          battle,
          battle.troops,
          battle.trip.loot ?? nothing(),
          now
        );
      }
    }
  }

  /** Nobody keeps the name of somebody who left for good. */
  private oblivion(user: string | undefined) {
    for (const { data, owner } of this.rows<{ data: string; owner: string }>(
      "SELECT * FROM known"
    )) {
      const mind = JSON.parse(data) as Memory;
      let changed = false;
      const news = mind.news.flatMap((n) => [n.towns, n.posts]);
      for (const known of [mind.towns, mind.posts, ...news]) {
        for (const [cell, { what }] of Object.entries(known)) {
          if (what[6] === user) {
            delete known[cell];
            changed = true;
          }
        }
      }
      if (changed) {
        this.keepInMind(owner, mind);
      }
    }
  }

  private get began() {
    this.start ??= this.rows<{ start: number }>(
      "SELECT start FROM era"
    )[0].start;
    return this.start;
  }

  /** The day of the season, which in a fast world is shorter. */
  private dayAt(now: number) {
    return seasonDay(this.began, now, this.haste);
  }

  /** When the next season takes the place of this one. If what is written here
   * and the list of worlds disagree, the later: nobody is left behind. */
  private get next() {
    const { haste = 1, starts } = this.realm ?? {};
    return Math.max(this.began, starts ?? 0) + turnOf(haste);
  }

  /** When the season began, how many chapters of its history have, and when the
   * next one begins. */
  private eraOf(now: number) {
    return {
      chapter: rule(71, this.dayAt(now)),
      next: this.next,
      start: this.began,
    };
  }

  /** What the chapter of now does to a kind of thing in a place. */
  private weather(kind: number, x: number, y: number, now: number) {
    return rule(
      78,
      kind,
      this.dayAt(now),
      province(Math.round(x), Math.round(y))
    );
  }

  // One town for each ---------------------------------------------------------
  // See eleccion.ts for what this is about.

  /** The towns that did not take an expedition: the first one, and those of the
   * carts there were before. */
  private founded<T extends Pick<Town, "city" | "id">>(towns: T[]) {
    return towns.filter((t) => !(t.city || this.roots.of(t.id)));
  }

  /** The day when everybody is told. It happens a single time. */
  private callToChoose(now: number) {
    this.retireCarts(now);
    const owners = this.rows<{ owner: string }>(
      "SELECT owner FROM town JOIN player ON player.id=town.owner WHERE city=0 AND town.id NOT IN (SELECT town FROM raiz) GROUP BY owner HAVING COUNT(*)>1"
    ).map((t) => t.owner);
    const until = this.choices.begin(owners, now);
    for (const owner of owners) {
      this.report(owner, now, { kind: "eleccion", que: "aviso", until });
      this.tell(owner, now, {
        body: "Te quedás con uno de los que fundaste con carretas. Tenés cinco días.",
        tag: "eleccion",
        title: "Elegí tu pueblo",
      });
    }
  }

  /** A cart from before would found a town as they used to, so whoever still has
   * one gets back what it cost. */
  private retireCarts(now: number) {
    const back = (id: number, count: number) => {
      const town = this.town(id);
      const player = this.player(town?.owner ?? null);
      if (!(town && player && count)) {
        return;
      }
      const loot = goods(
        (r) => rule(8, CART, r, player.leader.faction) * count
      );
      town.res = add(town.res, loot);
      this.store(town);
      this.report(player.id, now, {
        kind: "eleccion",
        loot,
        n: count,
        place: town.name,
        que: "carretas",
      });
    };
    for (const { id, troops } of this.rows<Town>(
      "SELECT * FROM town WHERE owner IS NOT NULL AND json_extract(troops,'$[3]')>0"
    )) {
      this.sql.exec(
        "UPDATE town SET troops=json_set(troops,'$[3]',0) WHERE id=?",
        id
      );
      back(id, troops[3]);
    }
    for (const job of this.rows<Job>(
      "SELECT * FROM job WHERE kind='tropa' AND what=?",
      CART
    )) {
      this.sql.exec("DELETE FROM job WHERE id=?", job.id);
      back(job.town, job.qty);
    }
    for (const march of [...this.marches().values()]) {
      const player = this.player(march.owner);
      if (!(march.troops[3] && player)) {
        continue;
      }
      if (march.kind === "fundar") {
        this.untrack(march.id, now);
      } else {
        this.sql.exec(
          "UPDATE march SET troops=json_set(troops,'$[3]',0) WHERE id=?",
          march.id
        );
        this.track(march.id);
      }
      back(this.homeFor(player, march.origin)?.id ?? 0, march.troops[3]);
    }
  }

  /** Somebody says which one they keep. They may change their mind until the
   * date. */
  private pick(id: string, order: Record<string, unknown>, now: number) {
    const choice = this.choices.of(id);
    if (!choice || now >= this.choices.until) {
      return refuse("Ya no hay nada que elegir.");
    }
    const town = this.founded(this.townsOf(id)).find(
      (t) => t.id === order.town
    );
    if (!town) {
      return refuse("Elegí uno de los pueblos que fundaste con carretas.");
    }
    this.choices.keep({ ...choice, town: town.id });
    if (!choice.town) {
      this.note("eleccion:elegida", now);
    }
  }

  private share(town: Town, mouths: number): Share {
    const { folk, herd, levels, res, troops } = town;
    const store = rule(4, levels[STORE]);
    return { folk, herd, mouths, res, room: roomOf(town), store, troops };
  }

  /** What whoever has to choose needs to know: what would move to each one. */
  private ballot(id: string, all: (Town & { mouths: number })[]) {
    const choice = this.choices.of(id);
    const towns = choice ? this.founded(all) : [];
    if (!choice || towns.length < 2) {
      return;
    }
    return {
      // The one that stays if they say nothing.
      gana: grandest(towns).id,
      opciones: towns.map((town) => {
        let here = this.share(town, town.mouths);
        let sum: Move | undefined;
        for (const other of towns.filter((t) => t !== town)) {
          const there = this.share(other, other.mouths);
          const move = merge(here, there);
          here = merged(here, there, move);
          sum = sum ? both(sum, move) : move;
        }
        return { town: town.id, ...(sum && this.summary(sum)) };
      }),
      town: towns.some((t) => t.id === choice.town) ? choice.town : 0,
      until: this.choices.until,
    };
  }

  private summary({ folk, herd, left, res, troops }: Move) {
    return {
      animales: [herd.mares, herd.horses, herd.mules],
      gente: headcount(folk),
      pierde: { gente: left.people, loot: left.res.map(Math.floor) },
      loot: res.map(Math.floor),
      troops,
    };
  }

  /** The time came to tell somebody again, or to leave what they did not
   * choose. */
  private choose(owner: string, now: number) {
    const choice = this.choices.of(owner);
    const player = this.player(owner);
    const towns = this.founded(this.townsOf(owner));
    if (!(choice && player) || towns.length < 2) {
      this.choices.done(owner);
      return;
    }
    const said = towns.find((t) => t.id === choice.town);
    const stays = said ?? grandest(towns);
    if (now < this.choices.until) {
      const { until } = this.choices;
      const news = { place: stays.name, until, yours: said !== undefined };
      this.choices.remind(choice);
      this.report(owner, now, { ...news, kind: "eleccion", que: "ultimo" });
      this.tell(owner, now, {
        body: said
          ? `Mañana te quedás con ${stays.name}. Todavía lo podés cambiar.`
          : `Si no elegís otro, mañana te quedás con ${stays.name}.`,
        tag: "eleccion",
        title: "Último día para elegir tu pueblo",
      });
      return;
    }
    if (towns.some((t) => this.isEngaged(t))) {
      this.choices.wait(choice, now);
      return;
    }
    let all: Move | undefined;
    const gone = towns.filter((t) => t.id !== stays.id);
    for (const { id } of gone) {
      const move = this.abandon(id, stays.id, now);
      all = all ? both(all, move) : move;
    }
    this.promote(owner, now);
    this.choices.done(owner);
    this.note("eleccion:mudanza", now);
    this.report(owner, now, {
      ...(all && this.summary(all)),
      kind: "eleccion",
      left: gone.map((t) => t.name),
      place: stays.name,
      que: "hecho",
    });
  }

  /** Whether some of its people are fighting, in it or anywhere else. */
  private isEngaged({ id, owner }: Town) {
    return (
      this.rows(
        "SELECT 1 FROM battle WHERE since>0 AND (town=?1 OR origin=?1)",
        id
      ).length > 0 ||
      this.sieges.isBesieged(id) ||
      this.lent.from(id, owner).some((g) => this.fighting(g.town))
    );
  }

  /** Everybody leaves a town for another one of the same person. What was on its
   * way to it goes there, and gets there when it was going to. Its works are
   * lost, and the place is free. */
  private abandon(id: number, other: number, now: number): Move {
    const { name, owner, x, y, ...old } = this.town(id) as Town;
    const player = this.player(owner) as Player;
    this.lookBack(player.id, [x, y, farFrom(old)], now);
    this.witness(x, y, now);
    for (const battle of this.rows<Battle>(
      "SELECT * FROM battle WHERE town=? AND since=0",
      id
    )) {
      this.standEasy(battle, now);
    }
    const move = this.carryOver(id, other, now);
    this.sql.exec("DELETE FROM town WHERE id=?", id);
    this.holdings.clear();
    this.picture = undefined;
    this.choices.ruin({ at: now, name, owner: player.id, x, y });
    return move;
  }

  /** Everything that one town of somebody has goes to another one of theirs. The
   * first is left for whoever calls this to do something with it. */
  private carryOver(id: number, other: number, now: number): Move {
    const { owner, x, y } = this.town(id) as Town;
    const player = this.player(owner) as Player;
    // First whatever belongs to somebody else.
    for (const guest of this.lent.in(id)) {
      this.dislodge(guest, "pueblo", now);
    }
    for (const march of this.heading(x, y).filter(isLent)) {
      this.turnRound(march, "pueblo", now);
    }
    for (const offer of this.rows<Happening>(
      "SELECT * FROM happening WHERE kind='oferta' AND level=?",
      id
    )) {
      this.expire(offer, now);
    }
    for (const offer of this.offersOf(id)) {
      this.giveBack(offer, now);
    }
    this.sql.exec("DELETE FROM happening WHERE town=?", id);
    // Then what there is, while everybody still has their place. The others
    // will not be one more town among so many.
    this.reranked(player.id, now);
    const goes = this.settle(this.town(id) as Town, now);
    const stays = this.settle(this.town(other) as Town, now);
    this.halt(goes, now);
    const move = merge(
      this.share(stays, this.dependents(stays).mouths),
      this.share(goes, this.dependents(goes).mouths)
    );
    this.rehome(player, goes, stays, now);
    stays.res = add(stays.res, move.res);
    stays.troops = add(stays.troops, move.troops);
    stays.riders += goes.riders;
    stays.herd.mares += move.herd.mares;
    bringHerd(stays, { ...move.herd, wares: goes.wares.stock });
    this.gather(stays, move.folk);
    this.crossing.guards.remove(id);
    this.sql.exec("DELETE FROM town WHERE id=?", id);
    this.sieges.book.lose(id);
    this.holdings.clear();
    this.sql.exec("DELETE FROM lleno WHERE town=?", id);
    this.roots.clear();
    this.store(stays);
    this.roster = undefined;
    this.gates = undefined;
    this.stalls = undefined;
    return move;
  }

  /** Whether nobody rules any of the great cities any more. Until then the
   * score counts them as all the others. */
  private released = false;
  /** Whether it was already looked at that the day did not come yet. */
  private early = false;
  /** From the day of the revision nobody does: see docs/generos.md. Whoever did
   * takes all that they had to another town. It happens once, and again if the
   * day is put off and comes back. */
  private emancipate(now: number) {
    if (this.released || this.legacyMines) {
      return;
    }
    const isEarly = this.reformed(now) === undefined;
    if (isEarly && this.early) {
      return;
    }
    const isDone =
      this.rows("SELECT 1 FROM world_migration WHERE version=?", RELEASE)
        .length > 0;
    if (isEarly) {
      this.early = true;
      if (isDone) {
        this.sql.exec("DELETE FROM world_migration WHERE version=?", RELEASE);
        this.favour.undo();
        this.score.drop();
      }
      return;
    }
    this.released = isDone;
    if (!isDone) {
      this.moveSaltings();
    }
    const all = this.rows<Town>(
      `SELECT * FROM town WHERE city IN (${GREAT.join()}) ORDER BY id`
    );
    let changed = !isDone;
    for (const town of all) {
      this.liftSiege(town, now);
      const ruler = this.player(town.owner);
      if (ruler) {
        changed = this.release(town, ruler, now) || changed;
      }
    }
    if (changed) {
      // Somebody may still remember who ruled them.
      this.forgetPlaces(all.map(({ id }) => id));
    }
    if (!isDone) {
      for (const city of GREAT) {
        this.favour.weigh(city, now);
      }
      this.sql.exec(
        "INSERT INTO world_migration (version) VALUES (?)",
        RELEASE
      );
      this.score.settle(now);
      this.released = true;
    }
    this.score.drop();
  }

  /** On the plains the Saladero goes to the place of the craft of the land, just
   * as it is, and leaves its own free for another shop. */
  private moveSaltings() {
    for (const town of this.rows<Town>(
      `SELECT * FROM town WHERE shops LIKE '%${SALTING}%' ORDER BY id`
    )) {
      const stall = town.shops.findIndex((n) => Math.abs(n) === SALTING);
      const place = STALLS[stall];
      if (
        stall < 0 ||
        town.levels[CRAFT_PLACE] ||
        knownFor(rule, province(town.x, town.y)) !== JERKY
      ) {
        continue;
      }
      const shut = town.shops[stall] < 0 ? 1 : undefined;
      town.wares = { ...town.wares, shut };
      town.shops[stall] = 0;
      town.levels[CRAFT_PLACE] = town.levels[place];
      town.levels[place] = 0;
      if (town.grand[place]) {
        town.grand[CRAFT_PLACE] = town.grand[place];
        delete town.grand[place];
      }
      this.sql.exec(
        "UPDATE job SET what=? WHERE town=? AND what=? AND kind IN ('obra','mayor')",
        CRAFT_PLACE,
        town.id,
        place
      );
      const held = this.waiting.of(town.id);
      if (held?.what === place) {
        this.waiting.keep({ ...held, trade: 0, what: CRAFT_PLACE });
      }
      this.store(town);
    }
  }

  /** Whoever was fighting over a great city goes home. */
  private liftSiege(town: Town, now: number) {
    for (const battle of this.rows<Battle>(
      "SELECT * FROM battle WHERE town=?",
      town.id
    )) {
      // Those who defended go back to their post.
      this.standBack(battle, now);
      const chief = this.player(battle.owner);
      if (chief) {
        this.report(chief.id, now, {
          kind: "protegido",
          place: town.name,
          reason: "metropoli",
          taken: "espera",
          troops: battle.troops,
        });
        this.goHome(
          chief,
          battle,
          battle.troops,
          battle.trip.loot ?? nothing(),
          now
        );
      }
    }
  }

  private release(
    { city, id, levels, name, x, y }: Town,
    ruler: Player,
    now: number
  ): boolean {
    const others = this.townsOf(ruler.id).filter(
      (t) => t.id !== id && !GREAT.includes(t.city)
    );
    const stays =
      others.find((t) => !t.city) ??
      others[0] ??
      this.refuge(ruler.id, { x, y }, now);
    if (!stays) {
      // There is not a single place left in the world. They stay until there is
      // one, and meanwhile the city counts for nobody.
      return false;
    }
    const { faction } = ruler.leader;
    // Until now it counted for them.
    this.settleAll([faction], now);
    this.score.settle(now);
    this.lookBack(ruler.id, [x, y, rule(53, 0, levels[TOWER])], now);
    const move = this.carryOver(id, stays.id, now);
    this.smithy.empty(id);
    this.sql.exec("DELETE FROM town WHERE id=?", id);
    this.holdings.clear();
    this.raiseCity(city, id);
    this.gains.clear();
    this.picture = undefined;
    this.commerce.honour(ruler.id, city, stays.id, now);
    this.note("metropoli:liberada", now);
    this.report(ruler.id, now, {
      ...this.summary(move),
      kind: "metropoli",
      left: name,
      place: stays.name,
    });
    this.tell(ruler.id, now, {
      body: `Nadie la gobierna desde hoy. Todo lo que tenías ahí está en ${stays.name}.`,
      tag: "metropoli",
      title: `${name} es una metrópoli`,
    });
    return true;
  }

  /** Whoever had nothing else gets a place as close as there is, if any. */
  private refuge(
    owner: string,
    { x, y }: { x: number; y: number },
    now: number
  ): Town | undefined {
    const far = (m: Meadow) => Math.hypot(m.x - x, m.y - y);
    const { free } = this.vacancies();
    const [spot] = free
      .filter((m) => !(homeland(m.x, m.y) || this.veins.at(m.x, m.y)))
      .sort((a, b) => far(a) - far(b));
    if (!spot) {
      return;
    }
    const { id } = this.found(owner, "Villa Nueva", spot.x, spot.y, { now });
    return this.town(id);
  }

  /** The works of a town stop, and part of what they cost comes back, even if it
   * does not fit in its store. */
  private halt(town: Town, now: number) {
    this.waiting.forget(town.id);
    this.masters.halt(town, now);
    const crafts = [...this.crafts.of(town.id)];
    const levels = [...town.levels];
    for (const job of [
      ...this.jobs(town.id, "obra"),
      ...this.jobs(town.id, "mejora"),
    ]) {
      const { id, kind, what } = job;
      const reached = kind === "obra" ? levels : crafts;
      reached[what] += 1;
      const price =
        kind === "obra"
          ? costOf(town, what, reached[what])
          : (nextCraft(what, reached[what])?.price ?? nothing());
      const back = price.map((v) => Math.floor(v * rule(472)));
      town.res = add(town.res, back);
      weigh(
        this.sql,
        dayOf(now),
        "gasta",
        back.map((v) => -v)
      );
      this.sql.exec("DELETE FROM job WHERE id=?", id);
      this.log.finish(town.owner as string, "work", this.taskOf(town, job), {
        at: now,
        cut: true,
      });
    }
  }

  /** Whatever had its place in a town has it in another one from now on. */
  private rehome(player: Player, goes: Town, stays: Town, now: number) {
    const [from, to] = [goes.id, stays.id];
    // Hours more that it takes to get home from somewhere.
    const farther = (x: number, y: number, pace: number) => {
      const way = (t: Town) => this.lookFor([x, y], [t.x, t.y]).cost;
      return Math.max(0, ((way(stays) - way(goes)) * pace) / 3600);
    };
    for (const march of this.departed(from)) {
      const { food = 0, offered: isOffered, pace = 0 } = march.trip;
      // They took what they needed to come back, and now it is farther.
      if (isOffered && isLent(march)) {
        const hours = farther(march.x, march.y, (pace * this.haste) / 1000);
        const more = Math.ceil(appetite(march.troops, march.trip) * hours);
        this.sql.exec(
          "UPDATE march SET trip=json_set(trip,'$.food',?) WHERE id=?",
          food + more,
          march.id
        );
        this.track(march.id);
      }
    }
    for (const guest of this.lent.from(from, player.id)) {
      const town = this.town(guest.town);
      const pace =
        this.pace(player, army(guest.troops), false) *
        this.weather(MARCHES, goes.x, goes.y, now);
      const hours = town ? farther(town.x, town.y, pace) : 0;
      this.lent.rehome(guest, to, hours, now);
    }
    this.reroute(goes, stays.x, stays.y, now);
    for (const query of [
      "UPDATE march SET origin=?1 WHERE origin=?2",
      // Those who robbed it can still be chased.
      "UPDATE march SET trip=json_set(trip,'$.victim',?1) WHERE json_extract(trip,'$.victim')=?2",
      "UPDATE battle SET origin=?1 WHERE origin=?2",
      "UPDATE job SET town=?1 WHERE town=?2",
      "UPDATE casa SET town=?1 WHERE town=?2",
      "UPDATE pedido SET town=?1 WHERE town=?2",
      "UPDATE convoy SET town=?1 WHERE town=?2",
      "UPDATE convoy SET target=?1 WHERE target=?2",
    ]) {
      this.sql.exec(query, to, from);
    }
    this.sql.exec("DELETE FROM convoy WHERE town=target");
    this.convoy = undefined;
    this.roster = undefined;
    this.commerce.drop();
    for (const post of this.postsOf(player.id)) {
      if (post.town === from) {
        this.storePost({ ...post, town: to });
      }
    }
    this.sieges.book.rehome(from, player.id, to);
    this.roots.adopt(from, to);
    this.wards.move(from, to);
    this.smithy.move(from, to);
    this.crafts.lose(from);
    this.church.lose(from);
    this.renown.move(player.id, from, to);
    if (this.allies.camped(player.id, from)) {
      this.allies.arrive(player.id, to, now);
    }
    if (player.home === from) {
      this.storeHero({ ...player, home: to }, now);
    }
  }

  /** With fewer towns before them, the ones of an expedition give what the
   * second one gives, or the third. */
  private promote(owner: string, now: number) {
    const later = this.townsOf(owner)
      .flatMap((town) => {
        const root = this.roots.of(town.id);
        return root ? [{ root, town }] : [];
      })
      .sort((a, b) => a.root.rank - b.root.rank);
    for (const [n, { root, town }] of later.entries()) {
      if (root.rank > n + 1) {
        this.settle(town, now);
        this.roots.promote(root, n + 1);
      }
    }
    const going = this.marchesOf(owner).filter(
      (m) => m.kind === "fundar" && m.trip.camp
    );
    for (const [n, march] of going.entries()) {
      const rank = later.length + n + 1;
      if ((march.trip.camp?.rank ?? 0) > rank) {
        this.sql.exec(
          "UPDATE march SET trip=json_set(trip,'$.camp.rank',?) WHERE id=?",
          rank,
          march.id
        );
        this.track(march.id);
      }
    }
  }

  // A favour of the team --------------------------------------------------------

  /** Takes a town to another cell with everything in it, see traslado.ts. It
   * keeps its land and whatever was left in its mines, and what was on its way
   * there arrives when it was going to. */
  private uproot({ from, look, name, to, user }: Removal, now: number) {
    const [owner, other] = this.rows<Player>(
      "SELECT * FROM player WHERE user=?",
      user
    );
    const towns = owner && !other ? this.townsOf(owner.id) : [];
    const [town, twin] = towns.filter((t) => t.name === name && !t.city);
    const isAt = ([x, y]: number[]) => town?.x === x && town.y === y;
    if (!town || twin || !(isAt(from) || isAt(to))) {
      return { state: "no", why: ["pueblo"] };
    }
    if (isAt(to)) {
      return { state: "ya", town: this.portrait(town, owner, now) };
    }
    const [x, y] = to;
    const isFree =
      natural(x, rule(23, 0) - 1) &&
      natural(y, rule(23, 1) - 1) &&
      rule(24, x, y, this.isOld(now)) === 1 &&
      !homeland(x, y) &&
      !this.occupied()(x, y) &&
      !this.heading(x, y).some((m) => m.kind === "ataque");
    const why = this.ties(owner, town, now);
    const before = this.portrait(town, owner, now);
    if (!isFree || why.length || look) {
      const free = why.length ? "espera" : "listo";
      const there = { ...town, x, y };
      return {
        state: isFree ? free : "no",
        // What it would give, and until when it does not rain there.
        there: {
          dry: this.droughts.over(province(x, y))?.until,
          rates: this.portrait(there, owner, now).rates,
        },
        town: before,
        why: isFree ? why : ["lugar", ...why],
      };
    }
    this.settle(town, now);
    this.lookBack(owner.id, [...from, farFrom(town)], now);
    this.witness(x, y, now);
    this.reroute(town, x, y, now);
    this.store(town);
    this.sql.exec("UPDATE town SET x=?, y=? WHERE id=?", x, y, town.id);
    this.crossing.guards.move(town.id, x, y, now);
    this.sql.exec(
      "UPDATE happening SET x=?, y=? WHERE town=? AND kind='oferta'",
      x,
      y,
      town.id
    );
    this.forgetPlaces([town.id]);
    this.choices.clear(x, y);
    for (const { id } of this.rows<Happening>(
      "SELECT * FROM happening WHERE town=? AND kind='trato'",
      town.id
    )) {
      const spot = this.cove({ x, y }, now);
      if (spot) {
        this.sql.exec(
          "UPDATE happening SET x=?, y=? WHERE id=?",
          spot.x,
          spot.y,
          id
        );
      }
    }
    this.picture = undefined;
    this.roster = undefined;
    this.gates = undefined;
    this.stalls = undefined;
    const moved = this.town(town.id) as Town;
    return {
      before,
      from,
      state: "hecho",
      to,
      town: this.portrait(moved, owner, now),
    };
  }

  /** What has to end, or be decided by somebody, before a town may go. */
  private ties(owner: Player, town: Town, now: number) {
    const { id, x, y } = town;
    const isBack = (m: March) => m.x === x && m.y === y;
    const heading = this.heading(x, y);
    const out = this.departed(id).filter((m) => !isBack(m));
    const ties = {
      ataque: heading.some((m) => m.kind === "ataque"),
      auxiliares: this.allies.of(owner.id) !== undefined,
      batalla:
        this.rows(
          "SELECT 1 FROM battle WHERE town=?1 OR origin=?1 OR owner=?2 OR foeowner=?2",
          id,
          owner.id
        ).length > 0,
      envios: this.convoysOf(owner.id).length > 0,
      ladrones: this.robbers([town], now).length > 0,
      prestada:
        this.lent.in(id).length + this.lent.from(id, owner.id).length > 0,
      puestos: this.postsOf(owner.id).length > 0,
      refuerzo: heading.some((m) => m.kind === "refuerzo"),
      sitio:
        this.sieges.isBesieged(id) ||
        this.sieges.book.campsOf(owner.id).length > 0,
      // Chasquis come back at their time, and what was sold does not.
      viaje: out.some((m) => m.kind !== "chasqui" && m.kind !== "venta"),
    };
    return Object.entries(ties).flatMap(([tie, yes]) => (yes ? [tie] : []));
  }

  /** Whoever was going to a town goes to its new cell, and gets there when they
   * were going to. No outpost asks them for anything on a way that is not the
   * one they had chosen. */
  private reroute(town: Town, x: number, y: number, now: number) {
    const paid = this.outposts().map((p) => p.id);
    for (const march of this.heading(town.x, town.y)) {
      // Nobody attacks a place by following it, and whoever goes to trade with a
      // city, or to help it, does not look for whoever ruled it.
      if (
        forCity(march) ||
        march.kind === "chasqui" ||
        march.kind === "ataque" ||
        march.kind === "cruce"
      ) {
        continue;
      }
      this.recount(march, now);
      const here = whereabouts(march, now);
      const { route } = this.lookFor(
        [Math.round(here.x), Math.round(here.y)],
        [x, y],
        { who: treadOf(march) }
      );
      const way = onwards(march, now, route, march.arrive - now);
      this.sql.exec(
        "UPDATE march SET x=?, y=?, trip=? WHERE id=?",
        x,
        y,
        JSON.stringify({ ...march.trip, paid, route: way.route }),
        march.id
      );
    }
    // Whoever rides again and again does not cross the country every time.
    for (const march of this.departed(town.id)) {
      if (march.kind !== "chasqui" || !march.trip.mail) {
        continue;
      }
      if (now <= march.depart) {
        this.untrack(march.id, now);
        continue;
      }
      this.sql.exec(
        "UPDATE march SET trip=json_remove(trip,'$.mail') WHERE id=?",
        march.id
      );
    }
  }

  /** Nobody remembers some towns where they are not any more, or as they were. */
  private forgetPlaces(towns: number[]) {
    const gone = new Set(towns);
    for (const { data, owner } of this.rows<{ data: string; owner: string }>(
      "SELECT * FROM known"
    )) {
      const mind = JSON.parse(data) as Memory;
      let changed = false;
      for (const known of [mind.towns, ...mind.news.map((n) => n.towns)]) {
        for (const [cell, { what }] of Object.entries(known)) {
          if (gone.has(what[0])) {
            delete known[cell];
            changed = true;
          }
        }
      }
      if (changed) {
        this.keepInMind(owner, mind);
      }
    }
  }

  /** What a town has, to compare it before and after. */
  private portrait(place: Town, owner: Player, now: number) {
    const town = { ...place };
    const { rates } = this.grow(town, now);
    const { herd, id, land, levels, people, res, riders, troops, x, y } = town;
    const { wares } = town;
    const roads = [...this.marches().values()].filter(
      (m) => m.owner === owner.id || m.origin === id || (m.x === x && m.y === y)
    );
    return {
      at: now,
      cell: [x, y],
      deals: this.rows<Happening>(
        "SELECT * FROM happening WHERE town=?",
        id
      ).map(({ kind, until }) => ({ kind, until })),
      faction: owner.leader.faction,
      herd,
      jobs: this.rows<Job>(
        "SELECT kind, what, qty, done FROM job WHERE town=? ORDER BY id",
        id
      ),
      land,
      levels,
      marches: roads.map((m) => ({
        arrive: m.arrive,
        id: m.id,
        kind: m.kind,
        loot: m.loot,
        troops: tidy(m.troops),
        x: m.x,
        y: m.y,
      })),
      minas: Object.fromEntries(
        pits(town).map((n) => [n, town.dug[n] ?? [0, 0]])
      ),
      people,
      rates,
      res,
      riders,
      shield: owner.shield,
      troops: tidy(troops),
      wares,
    };
  }

  // What a player sees ----------------------------------------------------------

  /** What a town has for being where it is, or nothing while it is like all the
   * others. */
  private regionOf(town: Town, craft: Growth["craft"], now: number) {
    const supply = this.regions.supply(town, now);
    if (!(supply && craft)) {
      return;
    }
    const { stock: _, ...today } = craft;
    const beat = HOUR / this.haste;
    return {
      ...today,
      ...supply,
      help: this.regions.help(town, now),
      // Hours of the world in which nobody asks for cloth, for the sums.
      spare: Math.max(0, (supply.free - now) / beat),
    };
  }

  /** Until the revision begins nobody hears about great works. */
  private discreet(towns: Town[], now: number) {
    return this.reformed(now)
      ? towns
      : towns.map((town) => ({ ...town, grand: undefined }));
  }

  private view(
    id: string,
    now: number,
    withMap: boolean,
    withProtectors = false
  ) {
    const player = this.player(id);
    const towns = this.townsOf(id).map((town) => {
      const before = town.res;
      const { clad: away, craft, gone, lost, ...life } = this.grow(town, now);
      if (sum(gone) + sum(lost) || omens(town).length) {
        // It is kept at once, so that it is told only one time.
        this.keep(town, before, { gone, lost }, now);
      }
      return {
        ...town,
        ...life,
        carts: this.carts(town),
        // Who wears out cloth far from home, for the sums, once any is asked for.
        clad: this.reformed(now) === undefined ? undefined : away,
        // Animals on the road, which come back.
        ...this.afield(town),
        jobs: this.rows<Job>(
          "SELECT * FROM job WHERE town=? ORDER BY id",
          town.id
        ),
        // Until when it does not rain, and whether there are wells.
        dry: this.droughts.over(province(town.x, town.y))?.until,
        // The one that was announced, from when to when.
        drying: this.droughts.coming(province(town.x, town.y)),
        storm: this.storms.over(province(town.x, town.y)),
        beds: this.wards.view(town.id),
        crafts: this.crafts.of(town.id),
        raiz: this.roots.view(town.id),
        region: this.regionOf(town, craft, now),
        // The work that waits for its turn.
        espera: this.waiting.view(town.id),
        forge: town.levels[FORGE] ? this.smithy.view(town.id) : undefined,
        // Fraction worn, notifications and pause for each pit.
        minas: Object.fromEntries(
          pits(town).map((n) => [n, town.dug[n] ?? [0, 0]])
        ),
        room: roomOf(town),
        traffic: this.bustle(town),
        wells: this.happening("pozos", "town", town.id) !== undefined,
      };
    });
    for (const march of this.marchesOf(id)) {
      this.recount(march, now);
    }
    const posts = this.postsOf(id);
    const force = this.ranks(id, towns);
    if (player) {
      const eyes = this.eyes(id, towns);
      this.meetCamps(
        id,
        this.peoples.camps(now).filter(({ x, y }) => sees(eyes, x, y)),
        now
      );
      const mind = this.mind(id, now);
      const found = this.church.missions.filter((m) => sees(eyes, m.x, m.y));
      if (
        learnMissions(
          mind,
          found.map((m) => m.id)
        )
      ) {
        this.keepInMind(id, mind);
      }
    }
    const { label, knows } = this.gazetteer(player, towns, now);
    const soon = (a: March, b: March) => a.arrive - b.arrive;
    const marches = this.marchesOf(id)
      .sort(soon)
      .map(({ foeplay: _, owner: __, trip, ...m }) => ({
        ...m,
        comieron: trip.fedAt,
        paraColumna: trip.follow?.id,
        volver: trip.flee,
        escolta: trip.guard,
        alcruce: this.crossing.label(trip),
        ayuda: trip.plea && !isLent({ ...m, trip }) ? true : undefined,
        prestada: isLent({ ...m, trip }) || undefined,
        sinpedir: trip.offered,
        // Those who will get there, if the food is not enough for all of them.
        llegan: trip.offered
          ? count(this.alive({ ...m, trip } as March, m.arrive))
          : undefined,
        from: label(m.fx, m.fy),
        gente: travellers(trip.camp) + headcount(trip.crew ?? []),
        auxiliares: trip.allied,
        // Horses that some of the soldiers on foot ride.
        montados: trip.mounts,
        // What they were told to do about a siege.
        cerco: trip.cerco?.hace,
        ...this.crossing.guards.sender(trip, label),
        ruta: guidance({ ...m, trip } as March, now),
        // Animals that somebody sends or sells.
        animales: laden({ ...m, trip }) ? beasts(trip) : undefined,
        // What they left with, and what they took on the road.
        generos: loaded(trip.wares, trip.spoils),
        // What they carry to eat, how much of it an hour, and who with.
        viveres:
          trip.food === undefined && !trip.guests
            ? undefined
            : {
                dried: trip.dried,
                each: appetite(m.troops, trip),
                food: trip.food,
                guests: trip.guests,
                mules: trip.mules,
              },
        // Carts with something for a city.
        para: forCity({ ...m, trip } as March)
          ? { aid: trip.aid, fair: trip.fair, trade: trip.trade }
          : undefined,
        route: trip.route,
        to: label(m.x, m.y) || m.name,
        word: trip.word && {
          x: trip.word.x,
          y: trip.word.y,
          at: trip.word.at,
          way: trip.word.way,
          to: label(trip.word.x, trip.word.y),
        },
      }));
    // Where they come from is only told to whoever knows the place.
    let watching: Watcher[] | undefined;
    // About warriors, only what somebody saw. That they are coming, and who
    // they are, is heard by everyone.
    const spotted = (m: March) => {
      if (!nationOf(m.owner)) {
        return;
      }
      watching ??= this.watchers(id, towns, now);
      return sighted(m, watching, now) ?? null;
    };
    // On the road they are counted just as on the map, from any mangrullo.
    let lookouts: Eye[] | undefined;
    const counted = (m: March) => {
      const { x, y } = whereabouts(m, now);
      lookouts ??= this.eyes(id, towns, true);
      return sees(lookouts, x, y);
    };
    const approach = (m: March, seen = spotted(m)) => {
      const open =
        seen === undefined
          ? outsider(m.owner) || knows(m.fx, m.fy)
          : seen !== null;
      return {
        arrive: m.arrive,
        // How long it takes would tell how far it comes from.
        depart: open ? m.depart : 0,
        from: label(m.fx, m.fy),
        nation: nationOf(m.owner)?.nation,
        seen,
        fx: open ? m.fx : m.x,
        fy: open ? m.fy : m.y,
        id: m.id,
        route: open ? m.trip.route : undefined,
        unseen: !open,
        x: m.x,
        y: m.y,
      };
    };
    const visitors = towns.flatMap((town) =>
      this.heading(town.x, town.y)
        .filter(
          (m) =>
            m.owner !== id && (strikes(m) || m.kind === "venta" || isLent(m))
        )
        .sort(soon)
        .map((m) => ({
          march: m,
          seen: { ...approach(m), town: town.id },
          town,
        }))
    );
    // The same, for those who go after a post.
    const alarms = posts.flatMap((post) =>
      [...this.heading(post.x, post.y), ...this.contenders(post)]
        .filter(
          (m) => m.owner !== id && (m.kind === "ataque" || m.kind === "guardia")
        )
        .sort(soon)
        .map((m) => {
          const seen = approach(m);
          // An outpost gives warning, but only a mangrullo counts them.
          const counts =
            (post.kind === LOOKOUT && count(post.troops)) ||
            seen.seen?.counts ||
            counted(m);
          return {
            ...seen,
            place: post.name,
            play: m.foeplay > 0,
            post: post.id,
            size: counts ? marchers(m) : null,
            user: this.player(m.owner)?.user ?? alias(m.owner),
          };
        })
    );
    const threats = visitors
      .filter(({ march }) => march.kind === "ataque")
      .map(({ march: m, seen, town }) => ({
        ...seen,
        play: m.foeplay > 0,
        // Only those without a caudillo can be bought off.
        price: outsider(m.owner) ? this.tribute(town) : null,
        // A watchtower lets you count them on the road.
        size:
          town.levels[TOWER] || seen.seen?.counts || counted(m)
            ? marchers(m)
            : null,
        user: this.player(m.owner)?.user ?? alias(m.owner),
      }));
    const incoming = visitors
      .filter(({ march }) => march.kind !== "ataque")
      .map(({ march: m, seen }) => ({
        ...seen,
        ayuda: m.trip.gift ? true : undefined,
        animales: beasts(m.trip),
        generos: m.trip.wares,
        loot: m.loot,
        sinpedir: isLent(m) ? m.trip.offered : undefined,
        troops: isLent(m) ? fighters(m.troops) : undefined,
        user: this.player(m.owner)?.user ?? m.name,
      }));
    const battles = this.rows<Battle>(
      "SELECT * FROM battle WHERE owner=?1 OR foeowner=?1 ORDER BY until",
      id
    ).map((b) => ({
      ...this.sieges.fights.cast(b),
      id: b.id,
      live: b.since > 0,
      place: this.fight(b).place,
      play: (b.owner === id ? b.play : b.foeplay) > 0,
      raid: outsider(b.owner) !== undefined,
      side: b.owner === id ? 0 : 1,
      troops: b.owner === id ? tidy(b.trip.campo?.sent ?? b.troops) : null,
      until: b.until,
      user: this.player(b.owner)?.user ?? alias(b.owner),
      x: b.x,
      y: b.y,
    }));
    return {
      alarms,
      cruce: this.crossing.view(player, now),
      auxiliares: player && this.allies.view(id, (town) => this.fighting(town)),
      auxilio: player && this.quarters(id, towns, now),
      apoyo:
        player &&
        this.support.view(player, sum(towns.map((t) => sum(t.gives))), now),
      battles,
      // Everybody hears what goes on in the cities.
      ciudades: this.fortunes.view(id),
      comercio: player && this.commerce.view(id, towns, now),
      convoys: this.convoysOf(id).map(
        ({ owner: _, pass: __, warned: ___, way, ...c }) => ({
          ...c,
          escolta: this.crossing.plan(id, `envio:${c.id}`),
          way: isChosen(way) ? way : undefined,
        })
      ),
      eleccion: this.ballot(id, towns),
      deals: this.rows<Happening>(
        "SELECT * FROM happening WHERE kind='trato' AND owner=?",
        id
      )
        // Some were left behind by cities that changed hands.
        .filter((deal) => towns.some((t) => t.id === deal.town))
        .map(({ id: key, level, terms, town, until, x, y }) => ({
          id: key,
          level,
          terms,
          town,
          until,
          x,
          y,
        })),
      boosts: player
        ? [0, 1, 2, 3, DRILL, ROADS].map((g) =>
            this.boost(player.leader.faction, g)
          )
        : [],
      incoming,
      era: this.eraOf(now),
      faction: player?.leader.faction,
      hero: player && { healed: player.healed, home: player.home },
      iglesia:
        player &&
        this.church.view(id, towns, this.mind(id, now).missions ?? [], now),
      // From what age they can be called when there are no men left.
      leva: levyAge(this.realm),
      limits: {
        mangrullo: [this.standing(id, LOOKOUT), this.limit(LOOKOUT, towns)],
        puesto: [this.standing(id, OUTPOST), this.limit(OUTPOST, towns)],
      },
      map: withMap ? this.chart(player, towns, now) : undefined,
      metropolis: this.metropolis(id, now),
      marches,
      now,
      offers: this.offers(player, towns, knows),
      posts: posts.map((p) => this.outlook(p, now)),
      prisa: this.haste,
      ...this.relations(player, now, withProtectors),
      pueblos: player
        ? this.peoples.view(this.whoIs(player), towns, this.mind(id, now), now)
        : [],
      robos: this.robbers(towns, now).map((m) => ({
        arrive: m.arrive,
        depart: m.depart,
        fx: m.fx,
        fy: m.fy,
        id: m.id,
        loot: m.loot,
        nation: nationOf(m.owner)?.nation,
        route: m.trip.route,
        size: count(m.troops),
        town: m.trip.victim,
        user: alias(m.owner),
        x: m.x,
        y: m.y,
      })),
      reach: this.reach(id),
      reports: this.told(id),
      cabildo: player && this.hearing(player, towns, force.left, now),
      respeto: player && this.renown.view(id, now),
      restaurador: player && this.power(player, now),

      // Chasquis on their way home with news, and how many are left.
      riders: player ? this.freeRiders(id, this.mind(id, now), towns, now) : 0,
      rides: (player ? this.mind(id, now).news : []).flatMap((n) =>
        n.route && n.left <= now
          ? [{ arrive: n.heard, depart: n.left, from: n.from, route: n.route }]
          : []
      ),
      shield: player?.shield ?? 0,
      visitas: this.glances.view(id, now),
      threats,
      towns: this.discreet(towns, now),
      tropa: force,
    };
  }

  /** The times that the great cities go through, whom each of them favours and
   * what was already bought and sold there today. */
  private metropolis(id: string, now: number) {
    const chapter = this.regions.chapter(now);
    return chapter === undefined
      ? undefined
      : { chapter, favor: this.favour.view(), lonja: this.lonja.view(id, now) };
  }

  /** Their pacts, when the revision began and since when a faction is no longer
   * a shield. Nothing at all before that. */
  private relations(player: Player | undefined, now: number, all: boolean) {
    const began = begunAt(this.env, now);
    return began && player
      ? {
          capital: {
            desde: this.sieges.conquest.movesAt(player.id, now) || undefined,
            town: this.sieges.conquest.capitalOf(player.id)?.id,
          },
          fuera: this.sieges.conquest.out(player.id),
          acuerdos: this.sieges.parley.deals(player, now),
          cercos: this.sieges.parley.view(player, now),
          pactos: this.embassy.view(player, now, all),
          revision: {
            abre: opensAt(this.env, now),
            desde: began,
            // Only the worlds to try things have the clock of a siege in a rush.
            prisa: this.rush === 1 ? undefined : this.rush,
          },
        }
      : {};
  }

  /** Who is in command, and who is on this caudillo's side against them. */
  private power(player: Player, now: number) {
    const faction = this.reign.faction(now);
    return faction === undefined
      ? undefined
      : {
          // Only those inside know who else is.
          aliados: this.reign.joined(player, now)
            ? this.reign.members(now)
            : undefined,
          faction,
        };
  }

  /** What they set going, with the places as they know them. */
  private logbook(id: string, now: number) {
    const { label } = this.gazetteer(this.player(id), this.townsOf(id), now);
    return this.log.of(id).map(({ name, x, y, ...entry }) => ({
      ...entry,
      ...(entry.group === "march"
        ? { to: label(Number(x), Number(y)) || name }
        : { name }),
    }));
  }

  private told(owner: string): Told[] {
    let news = this.news.get(owner);
    if (!news) {
      news = this.rows<{ at: number; data: string; id: number }>(
        `SELECT id, at, data, seen FROM report WHERE owner=? AND ${NO_LOG} ORDER BY id DESC`,
        owner
      ).map(({ data, ...r }) => ({ ...r, ...JSON.parse(data) }));
      if (this.news.size > 500) {
        this.news.clear();
      }
      this.news.set(owner, news);
    }
    return news;
  }

  /** How a caudillo calls each place, and which ones they know. */
  private gazetteer(player: Player | undefined, towns: Town[], now: number) {
    const mind = player ? this.mind(player.id, now) : nothingKnown();
    const eyes = player ? this.eyes(player.id, towns) : [];
    const own = [...towns, ...(player ? this.postsOf(player.id) : [])];
    const mine = (x: number, y: number) =>
      own.find((t) => t.x === x && t.y === y)?.name;
    const knows = (x: number, y: number) =>
      mine(x, y) !== undefined ||
      rule(14, x, y) > 0 ||
      sees(eyes, x, y) ||
      mind.towns[cellOf(x, y)] !== undefined ||
      mind.posts[cellOf(x, y)] !== undefined;
    const label = (x: number, y: number) => {
      const city = rule(14, x, y);
      const old = mind.towns[cellOf(x, y)] ?? mind.posts[cellOf(x, y)];
      return (
        mine(x, y) ??
        (city ? CITY_NAMES[city - 1] : undefined) ??
        (sees(eyes, x, y)
          ? (this.townAt(x, y) ?? this.postAt(x, y))?.name
          : old?.what[5]) ??
        ""
      );
    };
    return { knows, label };
  }

  /** A post of whoever is looking. */
  private outlook(post: Post, now: number) {
    const { chest, food, troops } = this.feed({ ...post }, now);
    const { id, kind, name, refill, town, x, y } = post;
    const eats = this.appetite(troops);
    const until = eats ? now + ((food / eats) * HOUR) / this.haste : post.due;
    const busy = this.rows<{ since: number }>(
      "SELECT since FROM battle WHERE post=?",
      id
    );
    const base = { id, kind, name, refill, town, x, y };
    const gang = kind === CAMP ? this.veins.of(id) : undefined;
    if (gang) {
      const each = this.veins.rate(id);
      return {
        ...base,
        busy: busy.length > 0,
        chest,
        // Goods an hour, when the next cart leaves and when it is all gone.
        each,
        hands: headcount(gang.folk),
        left: food,
        next: post.warned,
        troops: tidy(troops),
        until: now + ((food / Math.max(1, each)) * HOUR) / this.haste,
        vein: gang.vein.id,
      };
    }
    const toll = post.rules && {
      chest: wholeLoad(post.chest, post.botin ?? {}),
      fusiles: post.botin?.rifles,
      // Whoever is no longer in the game has no name to show.
      pasaron: post.passed.flatMap(({ by, cart, loot, why }) => {
        if (!by) {
          return [{ why }];
        }
        const user = outsider(by) ? alias(by) : this.player(by)?.user;
        return user ? [{ cart, loot, user, why }] : [];
      }),
      rules: {
        aliados: post.rules.allies ?? [0, 0],
        faccion: post.rules.friends,
        resto: post.rules.rest,
        salvo: Object.entries(post.rules.named).flatMap(([guest, pago]) => {
          const user = this.player(guest)?.user;
          return user ? [{ pago, user }] : [];
        }),
      },
    };
    return {
      ...toll,
      ...base,
      escolta: refill
        ? this.crossing.plan(post.owner, `puesto:${id}`)
        : undefined,
      busy: busy.length > 0,
      eats,
      food,
      troops: tidy(troops),
      until,
    };
  }
}
