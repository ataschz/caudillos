import { bale, VICES, type Wares, wareIn } from "../../reglas/generos.js";
import { charge, credit, type Depot, unlessNone } from "./generos";
import { giftOf, WORK } from "./mayores";
import { rule } from "./motor";

// The herd of a settlement: mares that breed, horses for the riders and mules
// for the road. The sums are made by reglas/establo.blood, together with those
// of the people, so nobody else counts what they eat. Whoever takes animals out
// of a town, or brings them, does it here. As with the people, the town has to
// be up to date before, and the caller stores it after.

/** Parts of the foals for mares, for horses and for mules. */
export type Plan = [number, number, number];
export interface Herd {
  horses: number;
  mares: number;
  mules: number;
  /** The part of one that each kind is owed, and of one about to be lost. Only
   * the rules use it. */
  owed: [number, number, number, number];
  plan: Plan;
}
/** Where a town keeps it. */
export const STABLE = 32;
/** The kind of building that it is. */
export const BARN = 20;
/** The parts always add up to this. */
const PARTS = 4;
const KINDS = ["mares", "horses", "mules"] as const;
/** What a new town begins with. */
const FIRST: Herd = {
  horses: 2,
  mares: 0,
  mules: 2,
  owed: [0, 0, 0, 0],
  plan: [2, 1, 1],
};
export const HERD = `herd TEXT NOT NULL DEFAULT '${JSON.stringify(FIRST)}'`;

/** The numbers that the rules read, as they come one after another. `more` is
 * the share of mules that are born besides where it stands. */
export const herdOf = (
  {
    grand,
    herd,
    land,
    levels,
    more,
  }: {
    grand?: Record<string, number>;
    herd: Herd;
    land: number[];
    levels: number[];
    more: number;
  },
  // Six lots are all the grass there is. The outskirts have none to spare.
  lots = land.slice(0, 6)
) => [
  herd.mares,
  herd.horses,
  herd.mules,
  ...herd.owed.slice(0, 3),
  ...herd.plan,
  rule(271, levels[STABLE] ?? 0) + giftOf({ grand, land, levels }, WORK.stable),
  lots.reduce((all, kind) => all + rule(270, kind), 0),
  herd.owed[3],
  // Those in the middle are for the rules to write.
  ...[0, 0, 0, 0, 0],
  more,
];
/** Mules that are born besides in a place, for each of the others. */
export const bredAt = (x: number, y: number) => rule(339, x, y);
/** And the herd that they give back, from slot 96 of a settlement. */
export function herdFrom(numbers: number[], { plan }: Herd): Herd {
  const [mares, horses, mules, a, b, c] = numbers;
  return { horses, mares, mules, owed: [a, b, c, numbers[11]], plan };
}

/** What those who were already playing are given, by the size of their army. */
export const dowry = (riders: number, food: number): Herd => ({
  ...FIRST,
  horses: rule(277, 1, riders, food),
  mares: rule(277, 0, riders, food),
  mules: rule(277, 2, riders, food),
});
/** The mares that come with the first level of an establo. */
export function openStable(town: { herd: Herd }) {
  town.herd.mares += rule(276);
}
/** Horses that whoever won caught, out of those of the riders who fell. */
export const caught = (fallen: number) => rule(278, Math.max(0, fallen));

const lacking = (n: number, one: string, many: string) =>
  n > 0 &&
  `${n === 1 ? `Te falta ${one}` : `Te faltan ${n} ${many}`}. Se crían en el Establo.`;

/** Animals that go somewhere, with a rider or with a load, and the wares of a
 * region that go in the carts. */
export interface Drove {
  horses?: number;
  /** Horses that soldiers of the line ride: see montados.ts. */
  mounts?: number;
  mules?: number;
  wares?: Wares;
}
/** How a deal calls them, after the five goods. */
export const [HORSE, MULE] = [5, 6];
export const isBeast = (kind: number) => kind === HORSE || kind === MULE;
export const isWare = (kind: number) => wareIn(kind) >= 0;
/** So many of a kind. Of a good there are none. */
export const drove = (kind: number, count: number): Drove => ({
  horses: kind === HORSE ? count : undefined,
  mules: kind === MULE ? count : undefined,
  wares: isWare(kind) ? bale(wareIn(kind), count) : undefined,
});
/** What one of anything counts as in a deal, in units of any good. */
export const worthOf = (kind: number) =>
  isWare(kind) ? rule(633, wareIn(kind)) : rule(331, kind);
/** How many times dearer a deal may be for one side. What comes from another
 * region is worth what somebody gives for it. */
export const fairness = (...kinds: number[]) =>
  kinds.some((kind) => wareIn(kind) >= 0 && wareIn(kind) < VICES)
    ? rule(639, 7)
    : rule(50);
/** And all that a load has besides the goods. */
export const priceOf = ({ horses = 0, mules = 0, wares = [] }: Drove) =>
  horses * worthOf(HORSE) +
  mules * worthOf(MULE) +
  wares.reduce((all, n, k) => all + n * rule(633, k), 0);
/** What a load is made of, with its animals and its wares after the goods if it
 * has any. */
export const wholeLoad = (
  loot: number[],
  { horses = 0, mules = 0, wares }: Drove
) => {
  const more = unlessNone(wares);
  if (more) {
    return [...loot, horses, mules, ...more];
  }
  return horses + mules ? [...loot, horses, mules] : loot;
};

/** Takes some animals out of a town, or tells why not and takes none. While
 * they are away they are counted in the `trip` of the march or the battle. */
export function lendHerd(
  town: { herd: Herd; wares: Depot },
  { horses = 0, mules = 0, wares = [] }: Drove
) {
  const { herd } = town;
  const missing =
    lacking(horses - herd.horses, "un caballo", "caballos") ||
    lacking(mules - herd.mules, "una mula", "mulas") ||
    charge(town, wares);
  if (missing) {
    return missing;
  }
  herd.horses -= horses;
  herd.mules -= mules;
}
export const lendMules = (town: { herd: Herd; wares: Depot }, mules: number) =>
  lendHerd(town, { mules });
/** Animals and wares that arrive or come back. There is always a place for them. */
export function bringHerd(
  town: { herd: Herd; wares: Depot },
  { horses = 0, mounts = 0, mules = 0, wares }: Drove
) {
  credit(town, wares);
  town.herd.horses += horses + mounts;
  town.herd.mules += mules;
}

/** What the foals are going to be for, or nothing if it makes no sense. */
export const readPlan = (value: unknown): Plan | undefined =>
  Array.isArray(value) &&
  value.length === KINDS.length &&
  value.every((n) => Number.isInteger(n) && n >= 0) &&
  value.reduce((a, b) => a + b, 0) === PARTS
    ? (value as Plan)
    : undefined;
/** Slaughters some of a kind. It returns the hides and the food that they give,
 * or nothing if there are not so many. */
export function slaughter(town: { herd: Herd }, kind: unknown, count: number) {
  const name = KINDS[kind as number];
  if (!name || town.herd[name] < count) {
    return;
  }
  town.herd[name] -= count;
  return rule(279, count);
}
