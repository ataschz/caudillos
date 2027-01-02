import { rule } from "./motor";

// When the general revision begins. It is a single date for every world, and it
// is the only thing that turns it on: until it comes, everything goes on as it
// was. Whoever needs to know asks here, and keeps nothing.

export interface Dates {
  /** How many times faster everything goes, in the tests. */
  DOMINIOS_PRISA?: string;
  /** When it begins, as "2027-01-20T21:00:00-03:00". Empty if nobody knows. */
  DOMINIOS_REVISION?: string;
}

const HOUR = 3_600_000;

const dateOf = (env: Dates) =>
  Date.parse(env.DOMINIOS_REVISION ?? "") || undefined;

/** Whether there is a date, even if it has not come. What only the revision will
 * read is written down from then on, for those who are on their way that day. */
export const isSet = (env: Dates) => dateOf(env) !== undefined;

/** When it began, or nothing if it has not yet. */
export function begunAt(env: Dates, now: number) {
  const at = dateOf(env);
  return at !== undefined && at <= now ? at : undefined;
}

/** When the time that everybody has to get ready is over, or nothing if it has
 * not begun. This is real time, also in the fast worlds. */
export function opensAt(env: Dates, now: number) {
  const at = begunAt(env, now);
  const rush = Number(env.DOMINIOS_PRISA) || 1;
  return at === undefined
    ? undefined
    : at + Math.round((rule(530) * HOUR) / rush);
}

/** Whether those hours went by. From then on a faction is not a shield. */
export const isOpen = (env: Dates, now: number) =>
  (opensAt(env, now) ?? Number.POSITIVE_INFINITY) <= now;

/** How far it got, for whoever explains the game: "no" before it begins,
 * "rige" from then on, and "abierta" once those hours went by, when caudillos
 * of the same faction may fight. */
export function stageOf(env: Dates, now: number) {
  if (begunAt(env, now) === undefined) {
    return "no";
  }
  return isOpen(env, now) ? "abierta" : "rige";
}
