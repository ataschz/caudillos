import { rule } from "./motor";
import { CLOSED, type Fee, type Rules } from "./peaje";

// Who holds a pass of a river or of the mountains: an outpost, or soldiers sent
// to stand there, who raise nothing. See reglas/pasos.blood.

/** Soldiers on a pass. They eat what they took and leave when it is gone. */
export const GUARD = 4;

interface Spot {
  x: number;
  y: number;
}

export const isPass = ({ x, y }: Spot) => rule(600, x, y) > 0;
/** Near a pass of one of the great cities, which are never closed. */
export const isPublic = ({ x, y }: Spot) => rule(611, x, y) > 0;
/** Whoever lives next to a pass holds it from home. */
export const isBeside = (town: Spot, { x, y }: Spot) =>
  Math.max(Math.abs(town.x - x), Math.abs(town.y - y)) === 1;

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
export const groundOf = ({ x, y }: Spot, forced: boolean) =>
  rule(forced ? 614 : 361, x, y);
