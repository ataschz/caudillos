import { rule } from "./motor";
import { type Folk, families, headcount } from "./poblacion";

// Settlements founded by an expedition. Families leave with all that the new
// place begins with, and until it takes root it gives little and has to be fed
// from elsewhere. The numbers are those of reglas/raices.blood. Whatever was
// founded before this, or first by each caudillo, has no row here.
export const ROOTS =
  "CREATE TABLE IF NOT EXISTS raiz (town INTEGER PRIMARY KEY, origin INTEGER NOT NULL, rank INTEGER NOT NULL, step INTEGER NOT NULL, hungry INTEGER NOT NULL, at INTEGER NOT NULL);";
const HOUR = 3_600_000;

export interface Root {
  /** When somebody looks at how it is doing, or 0 once it has roots. */
  at: number;
  /** How many times in a row there was nothing to eat. */
  hungry: number;
  /** Where the families came from. */
  origin: number;
  /** How many settlements its caudillo already had. */
  rank: number;
  step: number;
  town: number;
}
/** People on their way to found a place, or back if they could not. */
export interface Camp {
  folk: Folk;
  rank: number;
}
interface Host {
  haste: number;
  rows: <T>(query: string, ...values: (number | string)[]) => T[];
  write: (query: string, ...values: (number | string)[]) => void;
}

/** What an expedition takes, who goes and for how long nobody comes after. */
export const expedition = (rank: number) => ({
  barred: rule(286, rank),
  folk: families(rule(281, rank)),
  load: Array.from({ length: 5 }, (_, r) => rule(280, rank, r)),
});
/** Levels of the houses that they put up when they arrive. */
export const huts = (rank: number) => rule(287, rank);
export const travellers = (camp: Camp | undefined) =>
  camp ? headcount(camp.folk) : 0;

export class Roots {
  private readonly host: Host;
  private known: Map<number, Root> | undefined;

  constructor(host: Host) {
    this.host = host;
  }

  drop() {
    this.known = undefined;
  }

  private all() {
    this.known ??= new Map(
      this.host.rows<Root>("SELECT * FROM raiz").map((r) => [r.town, r])
    );
    return this.known;
  }

  of(town: number) {
    return this.all().get(town);
  }

  /** The same, only while it has to be fed. */
  young(town: number) {
    const root = this.of(town);
    return root?.at ? root : undefined;
  }

  /** Part of the harvest that a place gives. */
  share(town: number) {
    const root = this.of(town);
    return root ? rule(285, root.rank, root.step) : 1;
  }

  /** Food an hour that it needs besides what its people eat. */
  needs(town: number) {
    const root = this.young(town);
    return root ? rule(284, root.rank) : 0;
  }

  due() {
    let first: { id: number; t: number } | undefined;
    for (const { at, town } of this.all().values()) {
      if (at && !(first && first.t <= at)) {
        first = { id: town, t: at };
      }
    }
    return first;
  }

  plant(town: number, origin: number, rank: number, now: number) {
    this.keep({
      at: this.after(now),
      hungry: 0,
      origin,
      rank,
      step: 0,
      town,
    });
  }

  /** Another half a day went by, with something to eat or without it. */
  advance(root: Root, isFed: boolean) {
    const step = Math.max(0, root.step + (isFed ? 1 : -1));
    const done = step >= rule(282, root.rank);
    const next = {
      ...root,
      at: done ? 0 : this.after(root.at),
      hungry: isFed ? 0 : root.hungry + 1,
      step,
    };
    this.keep(next);
    return next;
  }

  /** Its people would go back to another town now. */
  adopt(origin: number, other: number) {
    this.host.write("UPDATE raiz SET origin=? WHERE origin=?", other, origin);
    this.drop();
  }

  /** It counts as one of the first now, and gives more. */
  promote(root: Root, rank: number) {
    this.keep({ ...root, rank });
  }

  /** A town that somebody took. It needs no care, but gives what one more does. */
  settle(town: number, origin: number, rank: number) {
    const step = rule(282, rank);
    this.keep({ at: 0, hungry: 0, origin, rank, step, town });
  }

  /** It gives everything from now on, as a first one does. */
  pull(town: number) {
    this.host.write("DELETE FROM raiz WHERE town=?", town);
    this.drop();
  }

  /** What whoever lives there may know. */
  view(town: number) {
    const root = this.of(town);
    return (
      root && {
        ...root,
        needs: this.needs(town),
        share: this.share(town),
        steps: rule(282, root.rank),
      }
    );
  }

  /** Takes out those of the towns that are gone. */
  clear() {
    this.host.write("DELETE FROM raiz WHERE town NOT IN (SELECT id FROM town)");
    this.drop();
  }

  private after(now: number) {
    return now + Math.round((rule(283) * HOUR) / this.host.haste);
  }

  private keep({ at, hungry, origin, rank, step, town }: Root) {
    this.host.write(
      "INSERT OR REPLACE INTO raiz (town,origin,rank,step,hungry,at) VALUES (?,?,?,?,?,?)",
      town,
      origin,
      rank,
      step,
      hungry,
      at
    );
    this.drop();
  }
}
