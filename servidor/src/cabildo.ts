import { rule } from "./motor";
import { families, headcount } from "./poblacion";
import type { Host } from "./pueblos";

// The matters that the neighbours bring to whoever governs, one after another.
// They come to the first town of each caudillo only, drawn from what goes on
// there, and nothing is lost by leaving them for the next day. The numbers live
// in reglas/cabildo.blood.
export const COUNCIL =
  "CREATE TABLE IF NOT EXISTS asunto (owner TEXT PRIMARY KEY, at INTEGER NOT NULL, kind INTEGER NOT NULL, last INTEGER NOT NULL);";
const HOUR = 3_600_000;
const NONE = -1;
const [FOOD, WOOD, GOLD, STONE, HIDES] = [0, 1, 2, 3, 4];
type Goods = [number, number, number, number, number];

/** Level of the comandancia at which they begin to come. */
const HEARING = 2;
/** What a town is like today, as far as its matters go. */
export interface Affairs {
  /** Points of respect that can still be earned today. */
  fame: number;
  hasBarracks: boolean;
  hasMarket: boolean;
  /** Hours of the rules that the longest of its works still takes. */
  hurried: number;
  /** All that its works give in an hour. */
  made: number;
  /** Men who are free to serve, and food left over in an hour. */
  men: number;
  /** Soldiers that its caudillo may still add. */
  places: number;
  /** People who still fit. */
  room: number;
  /** How much of each good they may still bring. */
  spaces: number[];
  spare: number;
  /** The part that a great city close by takes off the time between two. */
  swift?: number;
}
/** What an answer brings. */
export interface Favour {
  /** Points of respect. */
  fame?: number;
  /** Groups of families who stay. */
  families?: number;
  goods?: Goods;
  /** Hours that the longest work gains. */
  hours?: number;
  /** Neighbours who take the lance. */
  lancers?: number;
  /** What the goods would have been, when not all of it fits. */
  offered?: Goods;
}
interface Matter {
  answers: (town: Affairs) => [Favour, Favour];
  fits: (town: Affairs) => boolean;
}
interface Row {
  /** Since when the ones that wait are counted. */
  at: number;
  kind: number;
  last: number;
  owner: string;
}

const numeral = (which: number) => rule(289, which);
const gives =
  (...which: number[]) =>
  ({ made, spaces }: Affairs): Favour => {
    const each = Math.floor((made * numeral(3)) / which.length / 10) * 10;
    const offered = [0, 1, 2, 3, 4].map((r) =>
      which.includes(r) ? each : 0
    ) as Goods;
    const goods = offered.map((n, r) => Math.min(n, spaces[r])) as Goods;
    return goods.some((n, r) => n < offered[r])
      ? { goods, offered }
      : { goods };
  };
/** What still fits of each good: they go over the storehouse, up to so many
 * times. Whoever already had more keeps it. */
export const spacesOf = (res: number[], cap: number) =>
  res.map((v) => Math.max(0, Math.floor(cap * numeral(8) - v)));
const always = () => true;
/** They are told by their place in this list: new ones go at the end. */
const MATTERS: Matter[] = [
  // Cattle without a brand: for the hides or for the meat.
  { answers: (t) => [gives(HIDES)(t), gives(FOOD)(t)], fits: always },
  // The master builder: sooner, or with less.
  {
    answers: (t) => [
      { hours: Math.min(t.hurried, numeral(4)) },
      gives(WOOD, STONE)(t),
    ],
    fits: (t) => t.hurried >= 1,
  },
  // Families on the road: they stay, or somebody pays for the plot.
  {
    answers: (t) => [{ families: numeral(5) }, gives(GOLD)(t)],
    fits: (t) => t.room >= headcount(families(numeral(5))),
  },
  // Stalls in the square: they pay in gold or in kind.
  {
    answers: (t) => [gives(GOLD)(t), gives(WOOD, STONE)(t)],
    fits: (t) => t.hasMarket,
  },
  // Neighbours who would serve, with the harvest still to bring in.
  {
    answers: (t) => [{ lancers: numeral(6) }, gives(FOOD)(t)],
    fits: (t) =>
      t.hasBarracks &&
      t.men >= 3 * numeral(6) &&
      t.places >= numeral(6) &&
      t.spare >= 2 * numeral(6) * rule(7, 2),
  },
  // Two who want the same oxen, one for the wood and one for the stone.
  { answers: (t) => [gives(WOOD)(t), gives(STONE)(t)], fits: always },
  // A lean year: the tax is forgiven or collected.
  {
    answers: (t) => [{ fame: numeral(7) }, gives(GOLD)(t)],
    fits: (t) => t.fame >= numeral(7),
  },
];

/** Whether they already come to a town with these levels. */
export const isHeard = (levels: number[]) => levels[0] >= numeral(HEARING);

export class Council {
  private readonly host: Host;

  constructor(host: Host) {
    this.host = host;
  }

  /** The matter that is being heard and how many wait, that one included. */
  view(owner: string, town: Affairs, now: number) {
    const row = this.row(owner, now);
    const gap = this.gap(town);
    const waiting = this.waiting(row, now, gap);
    const kind = waiting ? this.hear(row, town) : NONE;
    return {
      answers: kind === NONE ? [] : MATTERS[kind].answers(town),
      kind,
      most: numeral(1),
      next: row.at + (waiting + 1) * gap,
      waiting,
    };
  }

  /** What an answer brings, or nothing if that matter is not being heard. */
  answer(
    owner: string,
    town: Affairs,
    { kind, which }: { kind: unknown; which: unknown },
    now: number
  ): Favour | undefined {
    const row = this.row(owner, now);
    const gap = this.gap(town);
    const waiting = this.waiting(row, now, gap);
    if (
      !waiting ||
      this.hear(row, town) !== kind ||
      !(which === 0 || which === 1)
    ) {
      return;
    }
    this.keep({
      // What was over the most does not count for later.
      at: Math.max(row.at, now - numeral(1) * gap) + gap,
      kind: NONE,
      last: kind as number,
      owner,
    });
    return MATTERS[kind as number].answers(town)[which];
  }

  forget(owner: string) {
    this.host.write("DELETE FROM asunto WHERE owner=?", owner);
  }

  private gap({ swift = 0 }: Pick<Affairs, "swift"> = {}) {
    return Math.round((numeral(0) * (1 - swift) * HOUR) / this.host.haste);
  }

  private waiting(row: Row, now: number, gap: number) {
    return Math.min(numeral(1), Math.max(0, Math.floor((now - row.at) / gap)));
  }

  /** The first one is already waiting. */
  private row(owner: string, now: number): Row {
    const [known] = this.host.rows<Row>(
      "SELECT * FROM asunto WHERE owner=?",
      owner
    );
    if (known) {
      return known;
    }
    const row = { at: now - this.gap(), kind: NONE, last: NONE, owner };
    this.keep(row);
    return row;
  }

  /** The matter stays the same until it is answered, unless it makes no sense
   * any more. */
  private hear(row: Row, town: Affairs) {
    if (row.kind !== NONE && MATTERS[row.kind]?.fits(town)) {
      return row.kind;
    }
    const could = MATTERS.map((_, kind) => kind).filter(
      (kind) => kind !== row.last && MATTERS[kind].fits(town)
    );
    row.kind = could[Math.floor(Math.random() * could.length)];
    this.keep(row);
    return row.kind;
  }

  private keep({ at, kind, last, owner }: Row) {
    this.host.write(
      "INSERT OR REPLACE INTO asunto (owner,at,kind,last) VALUES (?,?,?,?)",
      owner,
      at,
      kind,
      last
    );
  }
}
