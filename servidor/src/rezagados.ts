import { type Army, army } from "./artilleria";
import { type Moving, routeOf, wild } from "./camino";
import { rule, type Troops } from "./motor";
import { rescued } from "./salud";

// Those an army leaves behind when it goes off the road: some fall ill and are
// taken to the hospital of their town, and the others get lost and go home on
// their own. It is only counted once, when they get somewhere.

const HOUR = 3_600_000;
const total = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);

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
  const men = troops.slice(0, trip.party ? 2 : 3);
  if (!total(men)) {
    return;
  }
  const hours = (wild(routeOf(march)) * (arrive - depart) * haste) / HOUR;
  const n = rule(604, total(men), hours);
  if (!n) {
    return;
  }
  const gone = rescued([...men, 0].slice(0, 3), n);
  const ill = rescued(gone, Math.floor(n * rule(603, 2)));
  const lost = gone.map((k, i) => k - ill[i]) as Troops;
  return { ill: army(ill), lost: army(lost) };
}
