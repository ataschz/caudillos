import { workAt } from "../../reglas/lugares.js";
import { giftAt } from "../../reglas/mayores.js";
import { rule } from "./motor";

const DAY = 86_400_000;
const MINE = 3;
const QUARRY = 4;

/** Fraction of the way to the floor, last threshold reported and pause. */
export type Dug = Record<
  string,
  [wear: number, told: number, paused?: boolean]
>;
export const DUG = "dug TEXT NOT NULL DEFAULT '{}'";

interface Place {
  at: number;
  dug: Dug;
  grand?: Record<string, number>;
  land: number[];
  levels: number[];
  x: number;
  y: number;
}

export const pits = ({ land, levels }: Pick<Place, "land" | "levels">) =>
  levels.flatMap((level, n) => {
    const work = level ? workAt(n, land) : 0;
    return work === MINE || work === QUARRY ? [n] : [];
  });

export const manned = (town: Place, legacy = false) =>
  town.levels.map((level, n) =>
    town.dug[n]?.[2] || (legacy && town.dug[n]?.[0] >= 1) ? 0 : level
  );

function duration(town: Place, n: number, legacy: boolean) {
  const scale = rule(398, town.levels[n]);
  return rule(397, town.x, town.y, n) * (legacy ? 1 / scale : scale);
}

export function nextFloor(town: Place, haste: number, legacy: boolean) {
  return Math.min(
    ...pits(town).map((n) => {
      const [wear, , paused] = town.dug[n] ?? [0];
      return paused || wear >= 1
        ? Number.POSITIVE_INFINITY
        : town.at +
            Math.max(
              1,
              Math.ceil(((1 - wear) * duration(town, n, legacy) * DAY) / haste)
            );
    })
  );
}

/** What a vein that is over still gives, as a part of a new one. */
const floorOf = (town: Place, n: number) =>
  rule(398, town.levels[n], 1) + giftAt(rule, town, n, 1);

/** Current share and loss per world hour, up to the next floor. */
export function yieldAt(town: Place, n: number) {
  const wear = Math.max(0, town.dug[n]?.[0] ?? 0);
  const drop = 1 - floorOf(town, n);
  return {
    share: 1 - drop * wear,
    slope: wear >= 1 ? 0 : drop / (24 * duration(town, n, false)),
  };
}

function stageAt(floor: number, wear: number) {
  if (wear >= 1) {
    return 2;
  }
  return wear * (1 - floor) >= 0.5 - 1e-12 ? 1 : 0;
}

export function dig(
  town: Place,
  until: number,
  haste: number,
  legacy: boolean
): Dug {
  const days = (Math.max(0, until - town.at) * haste) / DAY;
  const dug = { ...town.dug };
  for (const n of pits(town)) {
    const [wear, told, paused = false] = dug[n] ?? [0, 0];
    const next = paused
      ? Math.max(0, wear - days / rule(398, 0, 2))
      : Math.min(1, wear + days / duration(town, n, legacy));
    const value = next > 1 - 1e-12 ? 1 : next;
    dug[n] = [
      value,
      paused ? Math.min(told, stageAt(floorOf(town, n), value)) : told,
      paused,
    ];
  }
  return dug;
}

/** Convert the old days of work to fractions before settling the last interval.
 * A relocation could leave negative days of work as credit. */
export function normalize(town: Place): Dug {
  return Object.fromEntries(
    Object.entries(town.dug).map(([key, [gone]]) => [
      key,
      [Math.min(1, gone / rule(397, town.x, town.y, Number(key))), 0],
    ])
  );
}

export function migrated(town: Place): Dug {
  return Object.fromEntries(
    Object.entries(town.dug).map(([key, [gone]]) => {
      const wear = Math.max(0, gone);
      return [
        key,
        [wear, stageAt(rule(398, town.levels[Number(key)] || 1, 1), wear)],
      ];
    })
  );
}

export function omens(town: Place) {
  return [1, 2].flatMap((stage) => {
    const places = pits(town).filter((n) => {
      const [wear, told] = town.dug[n] ?? [0, 0];
      return told < stage && stageAt(floorOf(town, n), wear) >= stage;
    });
    return places.length
      ? [
          {
            places,
            stage,
            works: places.map((n) => workAt(n, town.land)),
            yields: places.map((n) =>
              stage === 1 ? 50 : Math.round(100 * floorOf(town, n))
            ),
          },
        ]
      : [];
  });
}
