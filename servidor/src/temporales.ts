import { kindOf } from "./artilleria";
import type { Trip } from "./camino";
import { everyoneRides } from "./montados";
import { rule } from "./motor";
import type { Host } from "./pueblos";
import { peopled, pick } from "./sequias";
import { kindsIn } from "./unidades";

// Storms: now and then it rains for days over one province. Its roads turn to
// mud, its fords grow, and whoever leaves a town gets there later; the grass and
// the crops thank it. The numbers are those of reglas/lluvia.blood. There is one
// at most in the whole country, kept among the other happenings: first the one
// that is coming, which nobody is told about, and then the storm itself.
const HOUR = 3_600_000;
const [LASTS, LEAST, WHIM] = [0, 1, 2];
const RIVER = 1;
const RIDDEN = 4;
const FOOT = 3;
const LANCER = 2;
const MOUNTED_INFANTRY = 26;
const CARTS = 0;
export const LUSH = () => rule(486);

export interface Storm {
  province: number;
  until: number;
}

export class Storms {
  private readonly host: Host;
  /** Test worlds only have those that are asked for. */
  private readonly drawn: boolean;
  /** The storm of now, null if there is none. */
  private known: Storm | null | undefined;

  constructor(host: Host, drawn: boolean) {
    this.host = host;
    this.drawn = drawn;
  }

  drop() {
    this.known = undefined;
  }

  private span(hours: number) {
    return Math.round((hours * HOUR) / this.host.haste);
  }

  lasts() {
    return this.span(rule(483, LASTS));
  }

  /** When the next one comes. */
  gap() {
    return this.span(rule(483, LEAST) + rule(483, WHIM) * Math.random());
  }

  /** Whether a world has to begin to wait for one. */
  idle() {
    return (
      this.drawn &&
      !this.host.rows(
        "SELECT 1 FROM happening WHERE kind IN ('nublado','temporal') LIMIT 1"
      ).length
    );
  }

  /** Where the next one falls: where it rains and somebody lives, and never
   * where there is a drought or there is about to be one. */
  land(day: number, spared: (province: number) => boolean) {
    return pick(
      [...peopled(this.host)].map((p) => [
        p,
        spared(p) ? 0 : rule(484, p, day),
      ]),
      Math.random()
    );
  }

  now() {
    if (this.known === undefined) {
      this.known =
        this.host.rows<Storm>(
          "SELECT province, until FROM happening WHERE kind='temporal'"
        )[0] ?? null;
    }
    return this.known;
  }

  /** Until when there is one over a province. */
  over(province: number) {
    const storm = this.now();
    return storm?.province === province ? storm.until : undefined;
  }

  /** By how much a way takes longer for those who set out now. */
  mud(kinds: number[], { cost, steps }: Pick<Trip, "cost" | "steps">) {
    const land = this.now()?.province;
    if (!land) {
      return 1;
    }
    let under = 0;
    let fords = 0;
    for (const [n, [x, y, spent]] of steps.entries()) {
      if (rule(13, x, y) % 32 === land) {
        under += n ? spent - steps[n - 1][2] : 0;
        const [u, v] = steps[Math.max(0, n - 1)];
        fords += Number(rule(601, u, v, x, y) === RIVER);
      }
    }
    return Math.max(...kinds.map((k) => rule(485, k, cost, under, fords)));
  }
}

/** Who goes in a march, as the rules of the mud call them. */
export function treads(
  troops: number[],
  { crew, hero, mounts }: { crew?: unknown; hero: boolean; mounts?: number }
) {
  const ridden = everyoneRides(troops, mounts);
  // Mounted infantry treads like the riders.
  const kinds = kindsIn(troops).map((k) =>
    k === LANCER || k === MOUNTED_INFANTRY || (ridden && k === FOOT)
      ? RIDDEN
      : rule(670, k)
  );
  return [
    ...kinds,
    ...(hero ? [RIDDEN] : []),
    ...(crew ? [kindOf(0)] : []),
    ...(kinds.length || hero || crew ? [] : [CARTS]),
  ];
}
