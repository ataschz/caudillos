import { type Kit, rule } from "./motor";
import type { Host } from "./pueblos";

// What the smithy of each town has improved: what its soldiers carry and the
// tools of whoever works there. Its numbers live in reglas/herreria.blood.

export const CRAFTED =
  "CREATE TABLE IF NOT EXISTS mejora (town INTEGER NOT NULL, what INTEGER NOT NULL, level INTEGER NOT NULL, PRIMARY KEY (town, what));";

const ARMS = 0;
const CLOTHES = 1;
/** Each improvement, in the middle of a sentence. */
export const CRAFTS = [
  "las armas",
  "la ropa",
  "los arados",
  "las hachas y sierras",
  "los picos",
];
const MANY = 2000;

/** Levels of the arms and of the clothing that an army set out with. */
export const BARE: Kit = [0, 0];

/** What the next level of something costs, takes and asks for, if there is one. */
export function nextCraft(what: number, level: number) {
  return level > rule(263, 1)
    ? undefined
    : {
        forge: rule(262, what, level),
        /** Only a great smithy teaches it. */
        isMasterly: level > rule(263),
        price: [0, 1, 2, 3, 4].map((r) => rule(260, what, level, r)),
        seconds: rule(261, what, level),
      };
}

export class Crafts {
  private readonly host: Host;
  /** Towns are asked about all the time and change a few times in a season. */
  private readonly known = new Map<number, number[]>();

  constructor(host: Host) {
    this.host = host;
  }

  /** What was undone must not be remembered. */
  drop() {
    this.known.clear();
  }

  /** The level of each improvement of a town. */
  of(town: number): number[] {
    let levels = this.known.get(town);
    if (!levels) {
      levels = CRAFTS.map(() => 0);
      for (const { level, what } of this.host.rows<{
        level: number;
        what: number;
      }>("SELECT what, level FROM mejora WHERE town=?", town)) {
        levels[what] = level;
      }
      if (this.known.size > MANY) {
        this.known.clear();
      }
      this.known.set(town, levels);
    }
    return levels;
  }

  raise(town: number, what: number) {
    const level = Math.min(rule(263, 1), this.of(town)[what] + 1);
    this.known.delete(town);
    this.host.write(
      "INSERT INTO mejora (town,what,level) VALUES (?1,?2,?3) ON CONFLICT(town,what) DO UPDATE SET level=?3",
      town,
      what,
      level
    );
    return level;
  }

  /** There is no smithy there any more. */
  lose(town: number) {
    this.known.delete(town);
    this.host.write("DELETE FROM mejora WHERE town=?", town);
  }

  /** What whoever sets out from a town carries, or nothing worth telling. */
  kit(town: number): Kit | undefined {
    const levels = this.of(town);
    const kit: Kit = [levels[ARMS], levels[CLOTHES]];
    return kit.some(Boolean) ? kit : undefined;
  }

  /** What the tools of a town add to the harvest of a good, as a part of it. */
  tools(town: number, good: number) {
    return this.of(town).reduce(
      (n, level, i) => n + rule(264, good, i, level),
      0
    );
  }
}
