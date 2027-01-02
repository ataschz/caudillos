import { paces, type Route } from "./camino";
import { rule } from "./motor";

type Goods = [number, number, number, number, number];

// Outposts on the roads: what each one asks from whom, and when somebody on
// the way gets to one. Whoever is told to wait never waits for long: they pay,
// go around, fight or go home.

/** What is asked from merchants, in hundredths of the load, and from armies, in
 * gold for each soldier. 0 lets them through and -1 closes the way. */
export type Fee = [carts: number, army: number];
export interface Rules {
  /** People with a pact. Until somebody says otherwise, the same as friends. */
  allies?: Fee;
  /** Faction of whoever put it there. */
  faction: number;
  friends: Fee;
  /** Some people have a deal of their own, by id. */
  named: Record<string, Fee>;
  rest: Fee;
  /** They are for whoever arrives from this moment on. */
  since: number;
}
/** What to do when somebody asks for a toll. */
export const WAYS = ["pagar", "rodear", "fuerza"] as const;
export type Manner = (typeof WAYS)[number];
export const CLOSED = -1;
export const NOTHING: Fee = [0, 0];
/** The best of two fees for whoever pays. */
export const softer = (one: number, other: number) =>
  one === CLOSED || other === CLOSED
    ? Math.max(one, other)
    : Math.min(one, other);
/** People with a deal of their own that an outpost can remember. */
export const DEALS = 20;

/** How many of those who went by an outpost remembers. */
export const PASSERS = 10;
/** Why somebody left nothing: they were on their way back or carried news, they
 * are not from here, they had already paid here, the rules let them through,
 * the carts were empty, two others charged them, they are new, or they had
 * already left here all that one person may give another in a day. */
export type Excuse =
  | "vuelve"
  | "fuera"
  | "pagado"
  | "reglas"
  | "vacia"
  | "dos"
  | "nuevo"
  | "tope";
/** Somebody who went by. How many they were and where they were going is never
 * written down, nor when it was. */
export interface Passer {
  /** Their id. Those who go back and the chasquis are one same thing here, and
   * have no name: otherwise the list would give away whoever sends spies. */
  by?: string;
  cart?: boolean;
  /** What a load left. Of soldiers, it would tell how many they were. */
  loot?: Goods;
  why?: Excuse;
}
/** Newest first. Several without a name in a row are only one line, so that
 * they do not push the others out nor can be counted. */
export const noted = (list: Passer[], one: Passer) =>
  one.why === "vuelve" && list[0]?.why === "vuelve"
    ? list
    : [one.why === "vuelve" ? { why: one.why } : one, ...list].slice(
        0,
        PASSERS
      );

export const plainRules = (faction: number, since: number): Rules => ({
  faction,
  friends: [0, 0],
  named: {},
  rest: [10, 2],
  since,
});

/** Merchants pay in steps of five hundredths. Both have a limit. */
export function readFee(value: unknown): Fee | undefined {
  if (!(Array.isArray(value) && value.length === 2)) {
    return;
  }
  const [carts, army] = value;
  const right = (n: unknown, most: number, step: number) =>
    n === CLOSED ||
    (Number.isInteger(n) &&
      (n as number) >= 0 &&
      (n as number) <= most &&
      (n as number) % step === 0);
  return right(carts, rule(60, 0), 5) && right(army, rule(60, 1), 1)
    ? [carts, army]
    : undefined;
}

/** What somebody is asked for. A deal of their own goes first, and whoever has
 * a pact with the owner pays nothing unless the owner chose something else. */
export const feeFor = (
  rules: Rules,
  id: string,
  faction: number,
  hasPact = false
): Fee => {
  const plain = rules.faction === faction ? rules.friends : rules.rest;
  return rules.named[id] ?? (hasPact ? (rules.allies ?? [0, 0]) : plain);
};

/** Share of a way, from 0 to 10.000, at which it gets near a place, or -1.
 * Whoever leaves from there is already inside. */
export function entrance(route: Route, x: number, y: number) {
  const far = rule(57) + 0.01;
  const [left, right, top, bottom] = [x - far, x + far, y - far, y + far];
  for (let n = 3; n < route.length; n += 3) {
    const [ax, ay, a, bx, by, b] = route.slice(n - 3, n + 3);
    let [from, to] = [0, 1];
    for (const [start, step, low, high] of [
      [ax, bx - ax, left, right],
      [ay, by - ay, top, bottom],
    ]) {
      if (step === 0) {
        if (start < low || start > high) {
          to = -1;
        }
        continue;
      }
      const [p, q] = [(low - start) / step, (high - start) / step];
      from = Math.max(from, Math.min(p, q));
      to = Math.min(to, Math.max(p, q));
    }
    if (from <= to) {
      return n === 3 && from === 0 ? -1 : a + (b - a) * from;
    }
  }
  return -1;
}

/** Whether a cell is watched by an outpost. */
export const within = (x: number, y: number, a: number, b: number) =>
  Math.max(Math.abs(x - a), Math.abs(y - b)) <= rule(57);

/** The last cell of a route where they were still outside. It is on the way they
 * came by, so it is also on the same bank of a river. */
export function doorstep(route: Route, share: number, a: number, b: number) {
  let door: [number, number] = [Math.round(route[0]), Math.round(route[1])];
  for (const step of paces(route)) {
    if (step.share > share) {
      break;
    }
    if (!within(...step.from, a, b)) {
      door = step.from;
    }
  }
  return door;
}
