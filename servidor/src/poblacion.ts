import { KEPT, waresFrom } from "../../reglas/generos.js";
import { type Herd, herdFrom, herdOf } from "./establo";
import { live, rule } from "./motor";

// Who lives in a settlement, by age and sex: some look after the works, some
// are hired to get more out of one, and the troops came from among the men. The
// sums are made by reglas/poblacion.blood. This only gives names to its numbers.
export type Five = [number, number, number, number, number];
type Three = [number, number, number];

/** The groups that the rules count, the women first: up to 9 years old, 10 to
 * 13, 14 to 17, 18 to 49, and 50 or more. */
const GROUPS = 10;
/** Slots of a settlement where its people, its herd, its firewood and its shops
 * begin. */
const [FOLK, HEAD, FIRE, STREET] = [64, 96, 120, 128];
/** Of the soldiers at home, who are militia and who owns his horse. */
const [ROUGH, TOLD] = [89, 93];
/** And how loyal it is, where that goes and why. See lealtad.blood. */
const [LOYAL, AIM, REASONS, CAUSES] = [144, 156, 157, 15];
const LADS = 5;
const MEN = 7;
/** Villagers of each group, and after them the part of a person that each one is
 * owed, which only the rules use. */
export type Folk = number[];

/** What the works give, whatever people do. The browser needs the same to tell
 * what would happen after an order. */
export interface Land {
  decline?: number[];
  gives: Five;
  /** Meat of the cattle, besides the hides. */
  meat: number;
  /** What a drought leaves. */
  sky: number;
}
/** Everybody who lives off a place, and what those who are not at home cost. */
export interface Dependents {
  mouths: number;
  rations: number;
  wages: number;
  /** How many of the mouths are carts of settlers, who are not soldiers. */
  wagons: number;
}
export interface Household extends Dependents, Land {
  /** Hours in which nobody comes to live there. */
  barred: number;
  /** How many of the levels of its works are in the outskirts, which ask for
   * fewer peons. */
  beyond: number;
  /** Mules that are born there besides, for each of the others. */
  bred: number;
  /** Hours left of the one that is going by. */
  clock: number;
  /** The day of the season when this hour began, and for how many hours from
   * then it needs no firewood. See lena.blood. */
  fire: [dawn: number, spared: number];
  folk: Folk;
  /** Gold that the militia at home does not ask for. */
  freely?: number;
  /** Its great works: see mayores.ts. */
  grand?: Record<string, number>;
  /** Lancers, riflemen and riders at home. */
  guard: Three;
  /** Hired hands wanted for each of the goods. */
  hands: Five;
  herd: Herd;
  hours: number;
  /** What the land and the establo are, for the herd. */
  land: number[];
  /** Levels of the works that give each of the goods. */
  levels: Five;
  limit: number;
  /** How loyal it is and why, as lealtad.ts tells it, or nothing where that does
   * not count. */
  mood?: number[];
  /** How much sooner people come for what is said of its caudillo. */
  name: number;
  /** How many of the riders at home came on a horse of their own. */
  owned?: number;
  /** Hours in which nobody leaves or dies, even if there is nothing for them. */
  patience: number;
  people: number;
  room: number;
  /** Of each of the three kinds at home, how many are militia. */
  rough?: number[];
  /** Whether those of the line are veterans, who leave less. */
  seasoned?: boolean;
  stock: Five;
  /** The shops, as reglas/negocios.js tells them. */
  street: number[];
  /** What the region makes and what is spent of it: see waresSlots, in
   * reglas/generos.js. */
  wares: number[];
  /** Levels of all the places, which only the herd asks for. */
  works: number[];
}

const total = (list: number[]) => list.reduce((a, b) => a + b, 0);
const each = <T>(of: (g: number) => T) =>
  Array.from({ length: GROUPS }, (_, g) => of(g));

/** How many people fit with some houses, a comandancia and the levels of the
 * works that give each of the goods. */
export const roomFor = (houses: number, home: number, levels: number[]) =>
  rule(82, houses, home, total(levels));
/** The rule that says what each kind of troop is paid. */
export const WAGE = 87;
/** How many are left even by hunger in the smallest of places. */
export const rooted = () => rule(120, 0);
/** Real hours for those who were here before to get used to it. */
export const grace = () => rule(123);
/** Hours without firewood for a place that has just begun, and real ones for
 * those that were there before anybody burned any. */
export const novice = () => rule(385);
export const warned = () => rule(386);
/** Hands that some levels of works may hire, besides their peons. */
export const crew = (levels: number) => rule(84, levels);
/** Hours in which nobody comes to a place that sent its boys to the war. */
export const shunned = () => rule(128);
/** How many times longer it takes to train them. */
export const green = () => rule(129);

/** What the name of a caudillo does for the pace at which people come: how the
 * Church, a chapel, the nations and the cities add to it, or take from it, and
 * then a Guaraní town once they count. */
export type Draw = [number, number, number, number, ...([] | [number])];
/** Of those who think well of somebody and those who do not, the best and the
 * worst are what people hear about. */
export function heard(kind: 2 | 3, all: { base: number; value: number }[]) {
  const parts = all.map(({ base, value }) => rule(134, kind, value, base));
  return Math.max(0, ...parts) + Math.min(0, ...parts);
}

/** So many families, as a cart of settlers takes. */
export const families = (count: number): Folk =>
  each((g) => rule(127, g) * count);
/** People of the usual ages, where some soldiers already are. */
export const usual = (people: number, soldiers: number): Folk =>
  each((g) => rule(126, g, people, soldiers));
export const headcount = (folk: Folk) => total(folk.slice(0, GROUPS));
export const men = (folk: Folk) => folk[MEN];
export const lads = (folk: Folk) => folk[LADS];
/** With some more people, or fewer if they are under zero. */
export const joined = (folk: Folk, more: Folk): Folk =>
  folk.map((n, g) => n + (more[g] ?? 0));
export const onlyMen = (count: number): Folk =>
  each((g) => (g === MEN ? count : 0));
export const onlyLads = (count: number): Folk =>
  each((g) => (g === LADS ? count : 0));

/** What a settlement gave in an hour before anybody counted ages: two peons a
 * level who were not paid, and half a ration each. Before that nobody counted
 * anybody but the troops, and `people` is not known. */
export function formerly(
  { gives, meat, sky }: Land,
  home: Pick<Household, "hands" | "levels"> & { people?: number },
  { food, gold }: { food: number; gold: number }
): Five {
  if (home.people === undefined) {
    const rates = [...gives] as Five;
    rates[0] = Math.floor((rates[0] + meat) * sky) - food;
    return rates;
  }
  const needed = 2 * total(home.levels);
  const share = rule(85, home.people, needed);
  const wanted = home.hands.map((n, r) => Math.min(n, 2 * home.levels[r]));
  const idle = Math.max(0, home.people - needed);
  const fit = Math.min(1, idle / Math.max(1, total(wanted)));
  const more = wanted.map(
    (n, r) => share * (1 + rule(86, n * fit, 2 * home.levels[r]))
  );
  const rates = gives.map((n, r) => n * more[r]) as Five;
  rates[0] += meat * more[4];
  rates[0] = sky === 1 ? rates[0] : Math.floor(rates[0] * sky);
  rates[0] -= home.people / 2 + food;
  rates[2] -= total(wanted) * fit * rule(WAGE, 1) + gold;
  return rates;
}

/** Lets the time go by in a settlement. */
export function dwell(h: Household) {
  const herd = herdOf({
    grand: h.grand,
    herd: h.herd,
    land: h.land,
    levels: h.works,
    more: h.bred,
  });
  const a = live([
    ...h.gives,
    ...h.levels,
    ...h.hands,
    ...h.stock,
    h.meat,
    h.sky,
    h.room,
    h.limit,
    h.people,
    h.mouths,
    ...h.guard,
    h.rations,
    h.wages,
    h.hours,
    h.clock,
    h.patience,
    h.barred,
    h.wagons,
    h.name,
    h.beyond,
    Number(h.seasoned ?? false),
    h.freely ?? 0,
    ...new Array(24).fill(0),
    // Whoever is not known by age yet, or was counted by somebody who did not
    // know about ages, is given the usual one.
    ...Array.from({ length: ROUGH - FOLK }, (_, n) => h.folk[n] ?? 0),
    ...[0, 1, 2].map((n) => h.rough?.[n] ?? 0),
    h.owned ?? 0,
    ...new Array(HEAD - TOLD).fill(0),
    ...Array.from({ length: FIRE - HEAD }, (_, n) => herd[n] ?? 0),
    ...Array.from({ length: STREET - FIRE }, (_, n) => h.fire[n] ?? 0),
    ...h.street,
    // Shop accounts occupy slots 137 through 141. Decline starts at 142.
    ...new Array(142 - STREET - h.street.length).fill(0),
    ...(h.decline ?? [0, 0]),
    ...(h.mood ?? []),
    ...new Array(KEPT - 144 - (h.mood?.length ?? 0)).fill(0),
    ...h.wares,
  ]);
  return {
    gives: a.slice(0, 5) as Five,
    folk: a.slice(FOLK, FOLK + 2 * GROUPS),
    /** Soldiers who left, and the dead. */
    gone: a.slice(60, 64),
    guard: a.slice(26, 29) as Three,
    herd: herdFrom(a.slice(HEAD, HEAD + 12), h.herd),
    /** Mares, horses and mules lost for want of food. */
    lost: a.slice(110, 113) as Three,
    loyal: {
      aim: a[AIM],
      reasons: a.slice(REASONS, REASONS + CAUSES),
      value: a[LOYAL],
    },
    mouths: a[25],
    people: a[24],
    rates: a.slice(45, 50) as Five,
    stock: a.slice(15, 20) as Five,
    wares: waresFrom(a),
  };
}
