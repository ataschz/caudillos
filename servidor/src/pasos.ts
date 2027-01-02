import { crossingAt, type Route } from "./camino";
import { rule } from "./motor";
import { CLOSED, entrance, type Fee, type Rules } from "./peaje";

// Who holds a pass of a river or of the mountains: an outpost, or soldiers sent
// to stand there, who raise nothing. See reglas/pasos.blood.

/** Soldiers on a pass. They eat what they took and leave when it is gone. */
export const GUARD = 4;

interface Spot {
  x: number;
  y: number;
}

export const isPass = ({ x, y }: Spot) => rule(600, x, y) > 0;
/** The passes where somebody on a cell can stop people, the closest first. */
export function passesBy({ x, y }: Spot) {
  const far = rule(57);
  const list: (Spot & { off: number })[] = [];
  for (let b = y - far; b <= y + far; b++) {
    for (let a = x - far; a <= x + far; a++) {
      if (rule(600, a, b)) {
        list.push({ off: Math.hypot(a - x, b - y), x: a, y: b });
      }
    }
  }
  return list.sort((a, b) => a.off - b.off);
}
export const passBy = (spot: Spot): Spot | undefined => passesBy(spot)[0];
/** At which share of a way somebody gets to those who are on a cell, or -1. On a
 * pass they only stop whoever crosses it. */
export const reached = (route: Route, x: number, y: number) =>
  isPass({ x, y }) ? crossingAt(route, x, y) : entrance(route, x, y);
/** Near a pass of one of the great cities, which are never closed. */
export const isPublic = ({ x, y }: Spot) => rule(611, x, y) > 0;
/** Whoever lives next to a pass holds it from home. */
export const isBeside = (town: Spot, { x, y }: Spot) =>
  Math.max(Math.abs(town.x - x), Math.abs(town.y - y)) === 1;

/** What those who go by notice of an outpost: where it is, whose, what it asks
 * and who is there to ask for it. */
export const signOf = ({
  owner,
  rules,
  troops,
  x,
  y,
}: Spot & {
  owner: string;
  rules?: null | Rules;
  troops: readonly number[];
}) => (rules ? JSON.stringify([x, y, owner, rules, troops.some(Boolean)]) : "");

/** What is asked there. Where nobody may close, they pay the most there is. */
export const due = (fee: Fee, post: Spot): Fee =>
  fee.includes(CLOSED) && isPublic(post)
    ? (fee.map((n, i) => (n === CLOSED ? rule(60, i) : n)) as Fee)
    : fee;

/** Whether whoever has no deal finds it closed, for carts or for soldiers. */
export const isShut = (rules: Rules, post: Spot) =>
  due(rules.rest, post).includes(CLOSED);

/** The ground of a battle: for a pass they fight on the river, and whoever
 * forces it is half across. */
export const groundOf = (place: Spot, forced: boolean) => {
  const pass = forced ? passBy(place) : undefined;
  return pass ? rule(614, pass.x, pass.y) : rule(361, place.x, place.y);
};
