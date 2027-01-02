// biome-ignore-all lint/complexity/useLiteralKeys: this is a part of the world that lives in its own file, and TypeScript only lets another file name what is private like this.
import type { Mood } from "./lealtad";
import { rule } from "./motor";
import type { Mundo, Town } from "./mundo";
import { keepers } from "./sitio";

// Towns that a caudillo has besides the first one, and nobody keeps. With little
// loyalty and without their garrison they put up with it for some hours, which
// `live` counts one by one, whoever looks: see seethe, in reglas/lealtad.blood.
// Here their caudillo is told when it begins, and the town goes free when it is
// over. The first town of each caudillo and the old cities never do that.

const HOUR = 3_600_000;
/** Loyalty under which it counts. */
const LOW = () => rule(509, 1);
/** Nobody has to look more often than this, however fast a world is. */
const OFTEN = 1000;

export class Unrest {
  private readonly m: Mundo;
  private next = 0;

  constructor(m: Mundo) {
    this.m = m;
  }

  drop() {
    this.next = 0;
  }

  /** Every time that the clock strikes, once towns can change hands. */
  due() {
    const now = Date.now();
    const opens = this.m["opens"](now);
    if (opens === undefined) {
      return;
    }
    this.next ||= Math.floor(now / this.beat) * this.beat + 1;
    return { id: 0, t: Math.max(opens, this.next) };
  }
  private get beat() {
    return HOUR / this.m["tempo"].haste;
  }

  /** Until when a town puts up with it, if it is counting. */
  until = ({ unrest }: Mood) =>
    unrest === undefined
      ? undefined
      : unrest + Math.round((rule(509, 9) * HOUR) / this.m["tempo"].rush);

  /** Whether those hours do not count for a while: it is besieged, which already
   * says what comes of it, or its caudillo cannot do anything about it. */
  isHeld = ({ mood, owner }: Town, at: number) =>
    mood.siege !== undefined ||
    this.m["reign"].over(at) ||
    this.m["sieges"].book.awayUntil(owner) > at;

  /** Looks at those that may be under it by now. */
  review(t: number) {
    const { m } = this;
    this.next = Math.max(
      (Math.floor(t / this.beat) + 1) * this.beat + 1,
      t + OFTEN
    );
    const falls = rule(508) / this.beat;
    for (const { at, id, mood } of m["rows"]<Pick<Town, "at" | "id" | "mood">>(
      "SELECT id, at, mood FROM town WHERE city=0 AND owner IN (SELECT owner FROM town WHERE city=0 AND owner IS NOT NULL GROUP BY owner HAVING count(*)>1)"
    )) {
      // It never goes down faster than that by itself.
      if ((mood.value ?? 0) - Math.max(0, t - at) * falls < LOW()) {
        const town = m["town"](id);
        if (town && m["place"](town) > 1) {
          this.attend(m["settle"](town, t), t);
        }
      }
    }
  }

  private attend(town: Town, now: number) {
    const { m } = this;
    const { mood, owner } = town;
    const until = this.until(mood);
    // Its soldiers are not at home while they fight for it.
    if (until === undefined || m["fighting"](town.id)) {
      return;
    }
    if (now >= until) {
      m["sieges"].letGo(town, now);
      m["note"]("lealtad:suelto", now);
      return;
    }
    if (mood.warned === mood.unrest) {
      return;
    }
    town.mood = { ...mood, warned: mood.unrest };
    m["store"](town);
    const needs = keepers(town.people);
    const hours = rule(509, 9);
    m["sieges"].tell(owner, now, "descontento", town, {
      hours,
      least: LOW(),
      needs,
      until,
    });
    m["sieges"].ring(
      owner,
      town,
      `${town.name} se puede sublevar`,
      `Tiene poca lealtad y le falta guarnición. Si sigue así ${hours} horas, lo perdés. Se frena con ${needs} soldados tuyos adentro.`
    );
  }
}
