import { rule } from "./motor";
import type { Host } from "./pueblos";

// The smithy of each town. For now it makes lances, and the neighbours take them
// when somebody attacks. Whatever it does later has its own rows, so that nobody
// has to touch these. Its numbers live in reglas/milicia.blood.

export const SMITHY =
  "CREATE TABLE IF NOT EXISTS lanza (town INTEGER PRIMARY KEY, many INTEGER NOT NULL, home INTEGER NOT NULL);";

interface Rack {
  /** Whether its owner prefers that nobody comes out. */
  home: number;
  many: number;
}
/** What it was like for the neighbours to defend their town. */
export interface Toll {
  dead: number;
  /** They fell, but got up again. */
  hurt: number;
  /** How many came out. */
  out: number;
  /** When the hurt go back to work. Only for the owner of the town. */
  until?: number;
}

export class Smithy {
  private readonly host: Host;

  constructor(host: Host) {
    this.host = host;
  }

  private rack(town: number): Rack {
    return (
      this.host.rows<Rack>(
        "SELECT many, home FROM lanza WHERE town=?",
        town
      )[0] ?? { home: 0, many: 0 }
    );
  }

  private keep(town: number, { home, many }: Rack) {
    this.host.write(
      "INSERT INTO lanza (town,many,home) VALUES (?1,?2,?3) ON CONFLICT(town) DO UPDATE SET many=?2, home=?3",
      town,
      many,
      home
    );
  }

  /** What a town keeps, for its owner. */
  view(town: number) {
    const { home, many } = this.rack(town);
    return { lances: many, out: !home };
  }

  /** How many more can be ordered, with some on their way. */
  room(town: number, level: number, waiting: number) {
    return Math.max(0, rule(250, level) - this.rack(town).many - waiting);
  }

  forged(town: number) {
    const rack = this.rack(town);
    this.keep(town, { ...rack, many: rack.many + 1 });
  }

  /** Whether the neighbours come out when their town is attacked. */
  tell(town: number, out: boolean) {
    this.keep(town, { ...this.rack(town), home: out ? 0 : 1 });
  }

  /** Who comes out, with so many men at home. */
  called(town: number, men: number) {
    const { home, many } = this.rack(town);
    return home ? 0 : rule(253, many, men);
  }

  /** After a battle: how many fell, each with their lance, which is lost. */
  bury(town: number, out: number, left: number) {
    const fell = Math.max(0, out - left);
    if (fell) {
      const rack = this.rack(town);
      this.keep(town, { ...rack, many: Math.max(0, rack.many - fell) });
    }
    return fell;
  }

  /** What was kept in a town goes to another one. */
  move(town: number, other: number) {
    const { many } = this.rack(town);
    if (many) {
      const rack = this.rack(other);
      this.keep(other, { ...rack, many: rack.many + many });
    }
    this.empty(town);
  }

  /** Whoever takes a town finds its rack empty. */
  empty(town: number) {
    this.host.write("DELETE FROM lanza WHERE town=?", town);
  }
}
