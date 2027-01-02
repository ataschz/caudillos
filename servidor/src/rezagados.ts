import { type Army, army } from "./artilleria";
import { type Moving, routeOf, wild } from "./camino";
import { rule } from "./motor";
import { rescued } from "./salud";
import { drawn } from "./suerte";
import { count, fighters, less } from "./unidades";

// Those an army leaves behind when it goes off the road: some fall ill and are
// taken to the hospital of their town, and the others get lost and go home on
// their own. It is only counted once, when they get somewhere.

const HOUR = 3_600_000;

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

/** Who is missing when a march gets there, a fair share of each unit. The party
 * never leaves the side of its caudillo, and guns are not left alone. */
export function strays(
  march: Moving & { trip: { astray?: number }; troops: Army },
  haste: number,
  luck = Math.random,
  party: number[] = []
): Strays | undefined {
  const men = less(fighters<number[]>(march.troops), party);
  // Nobody loses sight of himself.
  if (count(men) < 2) {
    return;
  }
  const hours = (astray(march, march.arrive) * haste) / HOUR;
  const n = drawn(rule(604, count(men), hours), luck);
  if (!n) {
    return;
  }
  const gone = rescued(men, n);
  const ill = rescued(gone, drawn(n * rule(603, 2), luck));
  return { ill: army(ill), lost: army(less(gone, ill)) };
}
