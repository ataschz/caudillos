import { type Army, army } from "./artilleria";
import { type Moving, routeOf, wild } from "./camino";
import { rule } from "./motor";
import { rescued } from "./salud";
import { fighters, less, sum, without } from "./unidades";

// Those an army leaves behind when it goes off the road: some fall ill and are
// taken to the hospital of their town, and the others get lost and go home on
// their own. It is only counted once, when they get somewhere.

const HOUR = 3_600_000;
const RIDERS = 2;

export interface Strays {
  ill: Army;
  lost: Army;
}

/** Who is missing when a march gets there. Those who ride with their caudillo
 * never leave their side, and guns are not left alone. */
export function strays(
  march: Moving & { trip: { party?: boolean }; troops: Army },
  haste: number
): Strays | undefined {
  const { arrive, depart, trip, troops } = march;
  const men = trip.party ? without(troops, RIDERS) : fighters(troops);
  if (!sum(men)) {
    return;
  }
  const hours = (wild(routeOf(march)) * (arrive - depart) * haste) / HOUR;
  const n = rule(604, sum(men), hours);
  if (!n) {
    return;
  }
  const gone = rescued(men, n);
  const ill = rescued(gone, Math.floor(n * rule(603, 2)));
  return { ill: army(ill), lost: army(less(gone, ill)) };
}
