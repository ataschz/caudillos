import { ARMY, FIRST_UNIT, NAMED } from "../../reglas/unidades.js";
import { kindOf as placeOf } from "./artilleria";
import { rule } from "./motor";

// The units: the militia, and those that belong to a land. An army counts them
// in their arm, like everybody else, and from place 5 on says how many of those
// are of each unit. Whoever does not look there takes them for common soldiers of
// the line, and nobody is lost or counted twice: see docs/unidades.md. What each
// one is worth, costs and does is in reglas/unidades.blood.

const ARMS = 3;
const GUNS = 4;
export const MOUNTED_INFANTRY = 26;
const SORTS = ARMY - FIRST_UNIT;
const places = (count: number) => Array.from({ length: count }, (_, n) => n);
const ALL = places(SORTS);
/** In which of the three places of an army a unit is counted. */
let arms: number[] | undefined;
const armOf = (unit: number) => {
  arms ??= ALL.map((n) => rule(670, NAMED + n) - 2);
  return arms[unit];
};
const loose = (unit: number) => rule(671, NAMED + unit) > 0;

/** Adds up a list, whatever it is of. An army is not one: see `count`. */
export const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
/** Everybody in an army. Those of its units are already in their arms. */
export const count = (troops: number[]) => sum(troops.slice(0, FIRST_UNIT));
/** How many of each unit there are, if there is any. */
export const unitsOf = (troops: number[]): number[] | undefined =>
  troops.length === ARMY && troops.slice(FIRST_UNIT).some((n) => n > 0)
    ? troops.slice(FIRST_UNIT)
    : undefined;
/** An army without units that it does not have, and with never more of them than
 * soldiers of their arm. This is how it is kept and sent. */
export function tidy<T extends number[]>(troops: T): T {
  const units = unitsOf(troops);
  if (!units) {
    return (troops.length === ARMY ? troops.slice(0, FIRST_UNIT) : troops) as T;
  }
  const room = troops.slice(0, ARMS);
  const fit = units.map((n, unit) => {
    const some = Math.max(0, Math.min(n, room[armOf(unit)]));
    room[armOf(unit)] -= some;
    return some;
  });
  return (
    fit.some(Boolean)
      ? [...troops.slice(0, FIRST_UNIT), ...fit]
      : troops.slice(0, FIRST_UNIT)
  ) as T;
}
/** The same as text, to be kept. */
export const written = (troops: number[]) => JSON.stringify(tidy(troops));
/** Place by place, with the units of both. */
function paired<T extends number[]>(
  a: T,
  b: number[],
  join: (one: number, other: number) => number
): T {
  const size = b.length === ARMY ? ARMY : a.length;
  return places(size).map((n) => join(a[n] ?? 0, b[n] ?? 0)) as T;
}
export const add = <T extends number[]>(a: T, b: number[]) =>
  paired(a, b, (one, other) => one + other);
export const less = <T extends number[]>(a: T, b: number[]) =>
  paired(a, b, (one, other) => one - other);
/** The same, when there may not be enough of some. */
export const spared = <T extends number[]>(a: T, b: number[]) =>
  paired(a, b, (one, other) => Math.max(0, one - other));

/** The soldiers of an army, without its carts and its guns. */
export function fighters<T extends number[] = [number, number, number]>(
  troops: number[]
): T {
  const units = unitsOf(troops);
  const men = troops.slice(0, ARMS);
  return (units ? [...men, 0, 0, ...units] : men) as T;
}
/** The soldiers of an army, without those of one of its arms. */
export function without(troops: number[], arm: number): number[] {
  const men = fighters<number[]>(troops);
  men[arm] = 0;
  return tidy(men);
}
/** Soldiers as groups that do not share anybody: the common ones of each arm and
 * then each unit. There is always a place for every one of them, so that two
 * armies can be looked at together when only one has units. */
export function split(troops: number[]): number[] {
  const units = unitsOf(troops) ?? ALL.map(() => 0);
  const common = troops.slice(0, ARMS);
  for (const [unit, n] of units.entries()) {
    common[armOf(unit)] -= n;
  }
  return [...common, ...units];
}
/** And back. */
export function joined(groups: number[]): [number, number, number] {
  const men = groups.slice(0, ARMS);
  const units = groups.slice(ARMS);
  if (!units.some(Boolean)) {
    return men as [number, number, number];
  }
  for (const [unit, n] of units.entries()) {
    men[armOf(unit)] += n;
  }
  return [...men, 0, 0, ...units] as unknown as [number, number, number];
}
/** The same army with other groups of soldiers. Its carts and its guns stay. */
const remade = <T extends number[]>(troops: T, groups: number[]): T => {
  const men: number[] = joined(groups);
  return [
    ...men.slice(0, ARMS),
    ...troops.slice(ARMS, FIRST_UNIT),
    ...men.slice(FIRST_UNIT),
  ] as T;
};
/** What is left of an army when something happens to each group apart. */
export const sifted = <T extends number[]>(
  troops: T,
  left: (n: number) => number
): T => remade(troops, split(troops).map(left));
/** Those of an army who are also in another one. */
export const within = <T extends number[]>(troops: T, most: number[]): T => {
  const [here, there] = [split(troops), split(most)];
  const both = remade(
    troops,
    here.map((n, group) => Math.min(n, there[group] ?? 0))
  );
  return both.map((n, place) =>
    place === ARMS || place === GUNS ? Math.min(n, most[place] ?? 0) : n
  ) as T;
};
/** In which arm a group is, and what the rules call those in it. */
const armIn = (group: number) => (group < ARMS ? group : armOf(group - ARMS));
const kindIn = (group: number) =>
  group < ARMS ? group + 2 : NAMED + group - ARMS;
/** A part of the soldiers of an army, rounded down in each arm, with a fair share
 * of each unit. Its guns are there as they were. */
export function portion<T extends number[]>(troops: T, part: number): T {
  const here = split(troops);
  const going = here.map((n) => Math.floor(n * part));
  for (const arm of places(ARMS)) {
    const groups = [...here.keys()].filter((g) => armIn(g) === arm);
    const over =
      Math.floor(troops[arm] * part) - groups.reduce((n, g) => n + going[g], 0);
    const owed = (g: number) => here[g] * part - going[g];
    for (const g of groups.sort((a, b) => owed(b) - owed(a)).slice(0, over)) {
      going[g] += 1;
    }
  }
  return remade(troops, going);
}
/** So many soldiers of an army. The first to be taken are those who walk, and
 * among them the common ones. */
export function onFootFirst(
  troops: number[],
  many: number,
  reformed: boolean
): [number, number, number] {
  const here = split(troops);
  const going = here.map(() => 0);
  const order = [...here.keys()].sort(
    (a, b) =>
      Number(rides(kindIn(a), reformed)) - Number(rides(kindIn(b), reformed))
  );
  let missing = many;
  for (const g of order) {
    going[g] = Math.min(missing, here[g]);
    missing -= going[g];
  }
  return joined(going);
}
/** Who is left at home when so many of each arm are, after the others went home
 * hungry or without their pay. First the common ones, then those of a unit, and
 * the militia last: it lives there, and nobody owed it anything. Whoever brought
 * his own horse goes after those who leave one behind, as in poblacion.blood. */
export function regroup<T extends number[]>(now: T, before: number[]): T {
  if (!unitsOf(before)) {
    return now;
  }
  const here = split(before);
  const rank = (g: number) => {
    if (g < ARMS) {
      return 0;
    }
    return loose(g - ARMS) ? 3 : 2 - rule(676, kindIn(g));
  };
  const order = [...here.keys()].sort((a, b) => rank(a) - rank(b));
  for (const arm of places(ARMS)) {
    let gone = before[arm] - now[arm];
    for (const g of order.filter((n) => armIn(n) === arm)) {
      const some = Math.min(gone, here[g]);
      here[g] -= some;
      gone -= some;
    }
  }
  return remade(now, here);
}
/** Of each arm, how many are militia. */
export const rough = (troops: number[]) =>
  (unitsOf(troops) ?? []).reduce(
    (all, n, unit) => {
      all[armOf(unit)] += loose(unit) ? n : 0;
      return all;
    },
    [0, 0, 0]
  );
/** Of the riders, how many came on a horse that is not of the herd. */
export const owned = (troops: number[]) =>
  (unitsOf(troops) ?? []).reduce(
    (all, n, unit) =>
      armOf(unit) === 2 ? all + n * (1 - rule(676, NAMED + unit)) : all,
    0
  );
/** Whether there is somebody to hold a street: cavalry alone does not. The
 * infantry that goes on horseback gets off for it. */
export const hasInfantry = (troops: number[], reformed: boolean) =>
  troops[1] + (reformed ? 0 : troops[0]) > 0;
/** What a whole army adds up to, when each one counts for what he is. */
export const reckoned = (troops: number[], each: (kind: number) => number) => {
  const all = troops
    .slice(0, FIRST_UNIT)
    .reduce(
      (n, many, place) => n + (many ? many * each(placeOf(place)) : 0),
      0
    );
  return (unitsOf(troops) ?? []).reduce(
    (n, many, unit) =>
      many ? n + many * (each(NAMED + unit) - each(armOf(unit) + 2)) : n,
    all
  );
};
/** What the rules call each of those who are in an army. */
export function kindsIn(troops: number[]): number[] {
  const units = unitsOf(troops) ?? [];
  const common = [
    ...split(troops).slice(0, ARMS),
    ...troops.slice(ARMS, FIRST_UNIT),
  ];
  return [
    ...common.flatMap((n, place) => (n > 0 ? [placeOf(place)] : [])),
    ...units.flatMap((n, unit) => (n > 0 ? [NAMED + unit] : [])),
  ];
}

/** What a day of a soldier costs: the militia serves for nothing. */
export const wages = (troops: number[]) =>
  reckoned(troops, (kind) => rule(685, kind));
/** Gold that the militia of a town does not ask for. */
export const forNothing = (troops: number[]) =>
  reckoned(troops.slice(0, FIRST_UNIT), (kind) => rule(685, kind)) -
  wages(troops);
/** Whether a kind goes on horseback: every lancer does, those of the units too,
 * and the infantry that only gets off to fight. */
export const rides = (kind: number, reformed: boolean) =>
  reformed
    ? kind === MOUNTED_INFANTRY || [2, 4].includes(rule(670, kind))
    : kind === 4;
/** Horses that come from the herd of the town and go back to it. */
export const herded = (troops: number[]) =>
  reckoned(fighters(troops), (kind) => rule(676, kind));

/** Those who wear the cloth of their town: the militia has its own clothes. */
export const clothed = (troops: number[]) =>
  reckoned(fighters(troops), (kind) => Number(rule(682, kind) > 0));
/** Firearms from overseas that some soldiers carry. */
export const firearms = (troops: number[]) =>
  reckoned(fighters(troops), (kind) => rule(636, kind));

/** Whether the rules know this kind of soldier, and whether he is of a land. */
export const isUnit = (kind: unknown): kind is number =>
  Number.isInteger(kind) &&
  (kind as number) >= NAMED &&
  (kind as number) < NAMED + SORTS;
/** One more soldier of a kind in an army. */
export const joining = (kind: number, count = 1): number[] => {
  const army = new Array(ARMY).fill(0);
  if (isUnit(kind)) {
    army[armOf(kind - NAMED)] = count;
    army[FIRST_UNIT + kind - NAMED] = count;
  } else {
    army[kind - 2] = count;
  }
  return army;
};
/** The unit of the land of a town, or nothing. */
export const native = (land: number) => rule(672, land) || undefined;
/** Why a town cannot recruit a unit, if it cannot. */
export const foreign = (kind: number, land: number) =>
  isUnit(kind) && kind >= NAMED + ARMS && kind !== native(land)
    ? "Esa unidad es de otra tierra. Se recluta en los pueblos de su región."
    : undefined;

/** Which soldiers go, out of those at home. Without saying it, the common ones
 * go first, but for the `kept`, who only go with their caudillo. Gives nothing
 * when there are not so many. */
export function drawn(
  home: number[],
  wanted: number[],
  units?: unknown,
  kept: number[] = []
): number[] | undefined {
  const here = unitsOf(home) ?? ALL.map(() => 0);
  const common = split(home).slice(0, ARMS);
  const rest = wanted.slice(0, ARMS);
  let going: number[];
  if (Array.isArray(units) && units.length === SORTS) {
    if (!units.every((n, u) => Number.isInteger(n) && n >= 0 && n <= here[u])) {
      return;
    }
    going = units;
    for (const [unit, many] of going.entries()) {
      rest[armOf(unit)] -= many;
    }
    if (rest.some((n, arm) => n < 0 || n > common[arm])) {
      return;
    }
  } else if (units === undefined) {
    going = here.map((many, unit) => {
      const arm = armOf(unit);
      const some = Math.min(
        many,
        Math.max(0, rest[arm] - common[arm] + (kept[arm] ?? 0))
      );
      rest[arm] -= some;
      return some;
    });
  } else {
    return;
  }
  return tidy([
    ...places(FIRST_UNIT).map((place) => wanted[place] ?? 0),
    ...going,
  ]);
}

/** So that a tenth of ten is one, and not a hair less. */
const HAIR = 1e-9;
/** Of those who fell, who had only scattered and will gather again. Nobody is
 * made up: of a single one, none comes back. */
export function scattered(
  fell: number[],
  faction: number
): [number, number, number] | undefined {
  const back = split(fell).map((n, group) =>
    Math.floor(
      n * rule(680, Number(group >= ARMS && loose(group - ARMS)), faction) +
        HAIR
    )
  );
  return back.some(Boolean) ? joined(back) : undefined;
}
/** Hours until they are home again. */
export const regathering = () => rule(681);

// All of this begins with the revision, on the day that revision.ts says. Until
// then, and that is what `reformed` tells, everything goes on by the older rules.

/** Price of a soldier in a place, next to a port and with cloth: see outfit in
 * reglas/unidades.blood. The rest is added by `recruits`, in regiones.ts. */
export const recruitPrice = (
  kind: number,
  good: number,
  faction: number,
  { x, y }: { x: number; y: number },
  reformed: boolean
) =>
  reformed
    ? rule(673, kind, good, faction, x, y)
    : rule(8, kind, good, faction);
export const secondsOf = (kind: number, barracks: number) =>
  rule(674, kind, barracks);
export const levelOf = (kind: number) => rule(675, kind);
export const paceOf = (
  kind: number,
  faction: number,
  guide: number,
  reformed: boolean
) => rule(reformed ? 684 : 12, kind, faction, guide);

/** What goes there for a raid of a nation: all of them are light riders. */
const RAIDERS = 9;
/** Doctrine of a faction, as the setup of a battle says it, or 0. */
export const creedOf = (faction: number | undefined, raids?: unknown) => {
  if (raids) {
    return RAIDERS;
  }
  return faction === undefined ? 0 : faction + 1;
};
export const VETERANS = 2;

/** Cavalry that could go for the food and the animals of a column without giving
 * battle, by how well it does. Nobody does it yet: it is for whoever makes the
 * harrying of reglas/unidades.blood. */
export const harriers = (troops: number[]) =>
  reckoned(fighters(troops), (kind) => rule(687, kind));
