import { FIRST_UNIT } from "../../reglas/unidades.js";
import { type Outcome, rule, type Troops } from "./motor";

// Field guns. They stay in a town, march and fight like one more of the troops,
// but each one takes several men to serve it. Its numbers live in
// reglas/artilleria.blood.

/** Lancers, riflemen, riders, carts of settlers and guns. */
export type Army = [
  lancers: number,
  rifles: number,
  riders: number,
  carts: number,
  guns: number,
];
/** Where the guns go in an army, and what they are for the rules. */
export const GUNS = 4;
export const CANNON = 3.5;

/** What the rules call whoever is in some place of an army. */
export const kindOf = (place: number) => (place === GUNS ? CANNON : place + 2);
export const army = (troops: number[], guns = 0): Army => [
  troops[0] ?? 0,
  troops[1] ?? 0,
  troops[2] ?? 0,
  0,
  guns,
  // Of which units they are, as unidades.ts says it.
  ...(troops.slice(FIRST_UNIT) as []),
];
/** An army from before there were guns, or from now. */
export const whole = (troops: number[]) =>
  troops.length === GUNS ? [...troops, 0] : troops;
/** How many people go in an army, with those who serve its guns. */
export const heads = (troops: number[]) =>
  troops.slice(0, FIRST_UNIT).reduce((a, b) => a + b, 0) +
  (troops[GUNS] ?? 0) * (rule(311) - 1);

/** Mules that pull the guns of an army. They are lent by the town it leaves. */
export const teams = (troops: number[]) => (troops[GUNS] ?? 0) * rule(313);

export interface Barrage {
  foe: number;
  foeLeft: number;
  left: number;
  sent: number;
  /** How many changed hands. */
  taken: number;
}

/** What becomes of the guns of both sides. Whoever loses leaves theirs behind:
 * some are broken and the others are for whoever wins. Raiders have no use for
 * them, so those are still there when they go. */
export function barrage(
  { foe, sent }: { foe: number; sent: number },
  { guns: [left, foeLeft], won }: Outcome,
  raid: boolean
): Barrage | undefined {
  if (!(foe + sent)) {
    return;
  }
  const taken = rule(312, won ? foe : sent);
  if (raid && won) {
    return { foe, foeLeft: taken, left: 0, sent, taken: 0 };
  }
  return won
    ? { foe, foeLeft: 0, left, sent, taken }
    : { foe, foeLeft, left: 0, sent, taken };
}
/** What each side has when it is over. */
export const kept = (b: Barrage | undefined, won: boolean): [number, number] =>
  b ? [b.left + (won ? b.taken : 0), b.foeLeft + (won ? 0 : b.taken)] : [0, 0];
/** For what is said of a battle: lancers that its guns are worth. */
export const worth = ([lancers, ...others]: Troops, guns: number) => [
  lancers + guns * rule(317),
  ...others,
];
