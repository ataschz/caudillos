import { type Drove, lendHerd } from "./establo";
import { type Outcome, rule } from "./motor";
import { fighters, reckoned, recruitPrice } from "./unidades";

// Soldiers of the line who take horses of the herd for an errand. Whoever fights
// on horseback and how well is said in reglas/montados.blood, which the browser
// reads too. The horses are counted in `trip.mounts` until they are back.

const RIFLES = 1;
/** In the battles from before the units, lancers mounted horses of the herd, and
 * did it first because they fought on horseback. */
export const riding = (troops: number[], mounts = 0) =>
  rule(323, troops[0], mounts);
/** Since every lancer has a horse, only riflemen walk, and not all of them. */
const onFoot = (troops: number[]) =>
  troops[RIFLES] -
  reckoned(troops, (kind) => Number(rule(670, kind) === 3 && kind !== 3));
/** Infantry that goes on horses of its own. */
export const MOUNTED_INFANTRY = 26;
/** How many would be left behind by horsemen: the militia and the chasseurs never
 * take horses of the herd. */
export const walkers = (troops: number[], mounts = 0) =>
  reckoned(fighters(troops), (kind) =>
    Number(rule(670, kind) === 3 && kind !== MOUNTED_INFANTRY)
  ) - Math.min(mounts, onFoot(troops));
/** Whether nobody has to walk, so they go as fast as riders. */
export const everyoneRides = (troops: number[], mounts = 0) =>
  mounts > 0 && mounts >= onFoot(troops);

/** Takes the horses out of a town, or tells why not. */
export function saddle(
  town: Parameters<typeof lendHerd>[0],
  troops: number[],
  horses: number
) {
  const most = onFoot(troops);
  if (horses <= most) {
    return lendHerd(town, { horses });
  }
  return most
    ? `Son ${most} a pie: no hacen falta más caballos que eso.`
    : "Los jinetes y los lanceros ya van montados.";
}

/** What becomes of those horses in a battle: how many go on with the army and
 * how many ended up without anybody to ride them. Those of the riflemen wait
 * behind, and are only lost with whoever flees. */
export function dismount(
  { trip }: { trip: Drove },
  {
    left,
    riding: still = 0,
    won,
  }: Pick<Outcome, "left" | "won"> & Partial<Pick<Outcome, "riding">>,
  rode = 0
) {
  const { mounts = 0 } = trip;
  const alive = mounts - (rode - still);
  const kept = won ? alive : Math.min(alive, onFoot(left));
  return { kept, loose: mounts - kept };
}

/** What it takes to make lancers into riflemen or riders. */
export const lesson = (
  what: number,
  faction: number,
  barracks: number,
  place: { x: number; y: number }
) => ({
  price: [0, 1, 2, 3, 4].map((r) =>
    Math.max(
      0,
      recruitPrice(what, r, faction, place) - recruitPrice(2, r, faction, place)
    )
  ),
  seconds: rule(322, what, barracks),
});
