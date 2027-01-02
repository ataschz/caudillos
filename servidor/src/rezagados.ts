import { type Army, army } from "./artilleria";
import { type Moving, routeOf, wild } from "./camino";
import { rule, type Troops } from "./motor";
import { rescued } from "./salud";

// Those an army leaves behind when it goes off the road: some fall ill and are
// taken to the hospital of their town, and the others get lost and go home on
// their own. It is only counted once, when they get somewhere.

const HOUR = 3_600_000;
const total = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);

/** What there is of something that is not a whole number: the part that is over
 * is drawn by lot. */
export const drawn = (n: number, luck = Math.random) =>
  Math.floor(n + 1e-9) + Number(luck() < (n + 1e-9) % 1);

/** Time that somebody spent off the roads until a moment, in milliseconds. */
export const astray = (
  march: Moving & { trip: { astray?: number } },
  now: number
) => {
  const { arrive, depart, trip } = march;
  const lasts = Math.max(1, arrive - depart);
  const share = Math.min(1, Math.max(0, (now - depart) / lasts)) * 10_000;
  return wild(routeOf(march), share) * lasts + (trip.astray ?? 0);
};

export interface Strays {
  ill: Army;
  lost: Army;
}

/** Who is missing when a march gets there. Those who ride with their caudillo
 * never leave their side, and guns are not left alone. */
export function strays(
  march: Moving & {
    trip: { astray?: number; party?: boolean };
    troops: Army;
  },
  haste: number,
  luck = Math.random
): Strays | undefined {
  const { trip, troops } = march;
  const men = troops.slice(0, trip.party ? 2 : 3);
  // Nobody loses sight of himself.
  if (total(men) < 2) {
    return;
  }
  const hours = (astray(march, march.arrive) * haste) / HOUR;
  const n = drawn(rule(604, total(men), hours), luck);
  if (!n) {
    return;
  }
  const gone = rescued([...men, 0].slice(0, 3), n);
  const ill = rescued(gone, drawn(n * rule(603, 2), luck));
  const lost = gone.map((k, i) => k - ill[i]) as Troops;
  return { ill: army(ill), lost: army(lost) };
}
