import { rule } from "./motor";

// How loyal each town is to its caudillo. Where it goes, how fast and what comes
// of it is up to reglas/lealtad.blood, which `live` follows hour by hour, so
// nothing has to wake up for it. Here is only what the world remembers of each
// town and how it is told to the rules.
//
// To add something that moves it, give it a number in `cause` of the rules and
// say how much there is of it in `lasting`, if it stays the same until somebody
// gives an order or something happens in the town. Bring the town up to date
// before it changes. If it also changes by itself, `steady` says until when it
// stays as it is.

const HOUR = 3_600_000;
export const MOOD = "mood TEXT NOT NULL DEFAULT '{}'";

/** The causes, as the rules number them. */
export const CAUSE = {
  boys: 9,
  chapel: 3,
  church: 15,
  cold: 2,
  drought: 10,
  food: 0,
  friends: 6,
  guard: 5,
  leader: 4,
  neglect: 13,
  sacked: 8,
  seized: 14,
  spread: 12,
  vices: 11,
  wages: 1,
  won: 7,
} as const;
/** Points of a cause, by its number. */
export type Cause = [cause: number, points: number];

/** What a siege does, which is decided by whoever runs it. */
export interface Siege {
  began: number;
  /** How low it can take the loyalty. */
  bottom: number;
  /** How loyal the town was then. */
  from: number;
  /** Points that it takes in each real hour. */
  grip: number;
}
/** What is kept of a town. What is missing is not known, or did not happen. */
export interface Mood {
  /** Until then it misses its boys. */
  levy?: number;
  /** Until then a plunder is talked about. */
  sacked?: number;
  /** Whether it was taken from somebody, and needs more soldiers to stay quiet. */
  seized?: boolean;
  siege?: Siege;
  /** When somebody last gave an order in it. */
  tended?: number;
  /** Since when nobody keeps it, being one more town of somebody. */
  unrest?: number;
  value?: number;
  /** Which of those times its caudillo was told about. */
  warned?: number;
  /** Until then a defence that was won is talked about. */
  won?: number;
}
/** What a caudillo sees of it, and what the browser needs for the same sums. */
export interface Loyalty {
  aim: number;
  causes: Cause[];
  slots: number[];
  /** What the rules read of it as one more town, if it is. */
  spare?: number[];
  /** Until when it puts up with nobody keeping it. */
  until?: number;
  value: number;
}

/** How time goes by in this world: how many hours of it in each of the clock,
 * and how much faster the clock itself goes in the tests. */
export interface Pace {
  haste: number;
  rush: number;
}

/** What happens in a town and does not change by itself. */
export interface Lasting {
  chapel: boolean;
  /** What its church adds to that, in points. */
  church: number;
  drought: boolean;
  /** Soldiers of other caudillos who are in it. */
  friends: number;
  /** The respect of its caudillo, if they are at home. */
  leader?: number;
  /** Which one it is among those of its caudillo, from 1. */
  nth: number;
}
/** What each of those things is worth. This is where another one goes. */
export const lasting = (town: Lasting): Cause[] =>
  (
    [
      [CAUSE.chapel, Number(town.chapel)],
      [CAUSE.church, town.church],
      [CAUSE.leader, town.leader ?? -1],
      [CAUSE.friends, town.friends],
      [CAUSE.drought, Number(town.drought)],
      [CAUSE.spread, town.nth],
    ] as const
  ).map(([cause, much]) => [cause, rule(500, cause, much)]);

/** Where a town is drawn to when there is nothing to say of it. The old cities
 * have a number of their own, for when they count. */
export const seatOf = (city: number) => rule(504, Number(city > 0));

const spell = (until: number | undefined, at: number, { haste }: Pace) =>
  (Math.max(0, (until ?? 0) - at) * haste) / HOUR;
const realHours = (since: number, at: number, { rush }: Pace) =>
  (Math.max(0, at - since) * rush) / HOUR;
/** How low a siege may have taken a town by now. */
const least = ({ began, from }: Siege, at: number, pace: Pace) =>
  rule(506, from, realHours(began, at, pace));

/** What `live` reads from slot 144 on. */
export function slotsOf(
  mood: Mood,
  causes: Cause[],
  at: number,
  pace: Pace,
  seat = seatOf(0)
) {
  const { levy, sacked, seized, siege, tended = at, value = -1, won } = mood;
  const real = pace.rush / pace.haste;
  return [
    value,
    seat,
    causes.reduce((all, [, points]) => all + points, 0),
    spell(won, at, pace),
    spell(sacked, at, pace),
    spell(levy, at, pace),
    realHours(tended, at, pace),
    real,
    Number(seized === true),
    siege ? siege.grip * real : 0,
    siege?.bottom ?? 0,
    siege ? least(siege, at, pace) : 0,
  ];
}
/** And from slot 198 on, in a town that is not the first of its caudillo: that
 * it is so, and the real hours that it has been without anybody to keep it.
 * While something holds it those hours do not count. */
export const spareSlots = (
  { unrest }: Mood,
  isHeld: boolean,
  at: number,
  pace: Pace
) => {
  const hours = unrest === undefined ? -1 : realHours(unrest, at, pace);
  return [1, isHeld ? -2 : hours];
};
/** Since when nobody keeps it, out of those hours at some moment. What is known
 * already stays the same to the millisecond, and nothing counts before `from`. */
export function unrestOf(
  { unrest }: Mood,
  hours: number,
  { at, from, pace }: { at: number; from: number; pace: Pace }
) {
  if (hours < 0) {
    return;
  }
  const since = Math.max(from, Math.round(at - (hours * HOUR) / pace.rush));
  const isSame =
    unrest !== undefined && Math.abs(unrest - since) < HOUR / pace.haste / 2;
  return isSame ? unrest : since;
}
/** All the causes that weigh something now, the heaviest first. */
export const reasons = (ofLive: number[], causes: Cause[]): Cause[] =>
  [...ofLive.map((points, cause): Cause => [cause, points]), ...causes]
    .filter(([, points]) => points)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]) || a[0] - b[0]);

// What happens to a town. Each one returns what there is to keep. ------------

/** The last moment, up to `at`, when something that changes by itself is still
 * as it was at first. It never goes back to how it was. */
export function steady(
  from: number,
  at: number,
  look: (when: number) => string
) {
  const first = look(from);
  if (look(at) === first) {
    return at;
  }
  let [same, other] = [from, at];
  while (other - same > 1) {
    const half = Math.floor((same + other) / 2);
    if (look(half) === first) {
      same = half;
    } else {
      other = half;
    }
  }
  return same;
}

/** Orders that only change what is said of a town. */
const IDLE = new Set(["milicia", "nombrar", "quitarobra"]);
/** Whether an order is a way of looking after the town where it was given, which
 * it is not if it left everything as it was. */
export const cares = (op: unknown, isDone = true) =>
  isDone && typeof op === "string" && !IDLE.has(op);

const talked = (now: number, { haste }: Pace) =>
  now + Math.round((rule(507) * HOUR) / haste);
/** Whether whoever lost against a town had brought enough to be talked about. */
export const serious = (soldiers: number, people: number) =>
  rule(510, soldiers, people) > 0;
/** After somebody attacked it. */
export const attacked = (
  mood: Mood,
  isLost: boolean,
  now: number,
  pace: Pace
): Mood => ({ ...mood, [isLost ? "sacked" : "won"]: talked(now, pace) });

/** A siege begins, or changes how hard it is. Who was already besieged goes on
 * counting from the same moment. With `from`, the town holds out as if it had
 * been that loyal, which is for one that was just taken. */
export const besiege = (
  mood: Mood,
  { bottom = 0, from, grip }: { bottom?: number; from?: number; grip: number },
  now: number
): Mood => ({
  ...mood,
  siege: {
    began: mood.siege?.began ?? now,
    bottom,
    from: mood.siege?.from ?? from ?? mood.value ?? seatOf(0),
    grip,
  },
});
/** It is over. The next one starts to count again. */
export const freed = ({ siege: _, ...mood }: Mood): Mood => mood;
/** A blow that takes many points at once, and never more than a siege may have
 * taken by now. */
export function shaken(mood: Mood, points: number, now: number, pace: Pace) {
  const { siege, value = seatOf(0) } = mood;
  const floor = siege ? least(siege, now, pace) : 0;
  return {
    ...mood,
    value: Math.min(value, Math.max(floor, value - points)),
  };
}
/** Good news that are worth many points at once. */
export const cheered = (mood: Mood, points: number): Mood => ({
  ...mood,
  value: Math.min(100, (mood.value ?? seatOf(0)) + points),
});
