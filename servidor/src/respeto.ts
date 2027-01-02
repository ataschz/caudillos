import { rule, type Troops } from "./motor";
import type { Host } from "./pueblos";
import { split } from "./unidades";

// The respect of each caudillo and the people who follow them for it: their
// party. While it is in a town its people are among the soldiers there, so they
// eat, are paid and fight like anybody else, and here is only how many of them
// they are and who. Its numbers live in reglas/respeto.blood.

const HOUR = 3_600_000;
export const RENOWN =
  "CREATE TABLE IF NOT EXISTS respeto (owner TEXT PRIMARY KEY, value REAL NOT NULL, best REAL NOT NULL, at INTEGER NOT NULL, room REAL NOT NULL, fights REAL NOT NULL, men TEXT NOT NULL, town INTEGER NOT NULL, open INTEGER NOT NULL, asked INTEGER NOT NULL, gone TEXT NOT NULL);";

/** What people hear about, in the order of the rules. */
const FEAT = {
  alms: 3,
  barter: 2,
  battle: 4,
  boys: 7,
  broken: 6,
  chapel: 8,
  gift: 0,
  raid: 5,
  treaty: 1,
} as const;
type Feat = keyof typeof FEAT;
const FIGHTS: ReadonlySet<string> = new Set(["battle", "raid"]);
/** Riders of a nation need at least this rung. */
const KNOWN = 2;
const GUEST = { food: 1, many: 0, wait: 2 } as const;
/** Those who follow somebody and are not of any nation. */
const OUTLAWS = 0;

/** How many of each nation, with the outlaws as nation 0. */
type Men = Record<string, number>;
interface Fame {
  asked: number;
  at: number;
  best: number;
  /** What can still be earned today by fighting. */
  fights: number;
  /** Nations that leave as soon as the party gets somewhere. */
  gone: number[];
  men: Men;
  /** Whether outlaws may join. */
  open: number;
  owner: string;
  /** What can still be earned today. */
  room: number;
  /** Where the party is, or 0 while it is on the road with the caudillo. */
  town: number;
  value: number;
}

const total = (men: Men) => Object.values(men).reduce((a, b) => a + b, 0);
const troops = ({ [OUTLAWS]: outlaws = 0, ...riders }: Men): Troops => [
  outlaws,
  0,
  total(riders),
];
/** Riders fall first from the nation that sent the most. */
function thin(men: Men, [lancers, , riders]: Troops): Men {
  const { [OUTLAWS]: outlaws = 0, ...others } = men;
  while (total(others) > riders) {
    const [most] = Object.keys(others).sort((a, b) => others[b] - others[a]);
    others[most] -= 1;
  }
  return Object.fromEntries(
    Object.entries({
      ...others,
      [OUTLAWS]: Math.min(outlaws, lancers),
    }).filter(([, n]) => n > 0)
  );
}

export class Renown {
  private readonly host: Host;
  private readonly known = new Map<string, Fame>();
  private readonly fought = new Map<string, [number, number]>();
  private readonly quarters: (owner: string) => number;

  /** `quarters` tells how many more fit in the party of somebody. */
  constructor(host: Host, quarters: (owner: string) => number = () => 0) {
    this.host = host;
    this.quarters = quarters;
  }

  /** What was undone must not be remembered. */
  drop() {
    this.known.clear();
    this.fought.clear();
  }

  forget(owner: string) {
    this.host.write("DELETE FROM respeto WHERE owner=?", owner);
    this.known.delete(owner);
    this.fought.delete(owner);
  }

  private read(owner: string): Fame {
    let fame = this.known.get(owner);
    if (!fame) {
      const [row] = this.host.rows<
        Omit<Fame, "gone" | "men"> & { gone: string; men: string }
      >("SELECT * FROM respeto WHERE owner=?", owner);
      fame = row
        ? { ...row, gone: JSON.parse(row.gone), men: JSON.parse(row.men) }
        : {
            asked: 0,
            at: 0,
            best: 0,
            fights: rule(235, 0, 24, 1),
            gone: [],
            men: {},
            open: 1,
            owner,
            room: rule(235, 0, 24, 0),
            town: 0,
            value: 0,
          };
      if (this.known.size > 500) {
        this.known.clear();
      }
      this.known.set(owner, fame);
    }
    return fame;
  }

  private keep(fame: Fame) {
    this.known.set(fame.owner, fame);
    this.host.write(
      "INSERT INTO respeto (owner,value,best,at,room,fights,men,town,open,asked,gone) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11) ON CONFLICT(owner) DO UPDATE SET value=?2, best=?3, at=?4, room=?5, fights=?6, men=?7, town=?8, open=?9, asked=?10, gone=?11",
      fame.owner,
      fame.value,
      fame.best,
      fame.at,
      fame.room,
      fame.fights,
      JSON.stringify(fame.men),
      fame.town,
      fame.open,
      fame.asked,
      JSON.stringify(fame.gone)
    );
  }

  // Respect -------------------------------------------------------------------

  /** What is said about somebody at this moment. */
  private fame(owner: string, now: number): Fame {
    const fame = this.read(owner);
    const hours = (Math.max(0, now - fame.at) * this.host.haste) / HOUR;
    return {
      ...fame,
      at: now,
      fights: rule(235, fame.fights, hours, 1),
      room: rule(235, fame.room, hours, 0),
      value: rule(236, fame.value, fame.best, hours),
    };
  }

  /** Something that is talked about well. Tells how many points it was worth,
   * which is nothing once a day has given what it can. */
  earn(owner: string, feat: Feat, now: number, points = rule(233, FEAT[feat])) {
    this.host.famed?.(owner, now);
    const fame = this.fame(owner, now);
    const fight = FIGHTS.has(feat);
    const gained = Math.min(
      points,
      fame.room,
      100 - fame.value,
      fight ? fame.fights : points
    );
    if (gained <= 0) {
      return 0;
    }
    const value = fame.value + gained;
    this.keep({
      ...fame,
      best: Math.max(fame.best, value),
      fights: fame.fights - (fight ? gained : 0),
      room: fame.room - gained,
      value,
    });
    return gained;
  }

  /** How respected somebody is at some moment. */
  value(owner: string, at: number) {
    return this.fame(owner, at).value;
  }

  /** What somebody can still earn today. */
  left(owner: string, now: number) {
    const { room, value } = this.fame(owner, now);
    return Math.min(room, 100 - value);
  }

  /** Carts that reached a city in trouble. */
  helped(owner: string, units: number, now: number) {
    this.earn(owner, "gift", now, rule(234, units));
  }

  /** Something that nobody forgets because of what was done before. */
  lose(owner: string, feat: Feat, now: number) {
    this.host.famed?.(owner, now);
    const fame = this.fame(owner, now);
    const value = Math.max(0, fame.value + rule(233, FEAT[feat]));
    this.keep({ ...fame, best: value, value });
  }

  bandit(owner: string, now: number) {
    this.host.famed?.(owner, now);
    const fame = this.fame(owner, now);
    const value = Math.max(0, fame.value - rule(588));
    this.keep({ ...fame, value, best: value });
  }

  // The party -----------------------------------------------------------------

  /** Those who are in a town, by kind of soldier. */
  camped(owner: string | null, town: number): Troops {
    const fame = owner ? this.read(owner) : undefined;
    return fame?.town === town ? troops(fame.men) : [0, 0, 0];
  }

  /** How many they are, wherever they go. */
  followers(owner: string) {
    return total(this.read(owner).men);
  }

  /** How many more could follow somebody. */
  private room(owner: string, fame: Fame) {
    return Math.max(
      0,
      rule(232, rule(230, fame.value)) + this.quarters(owner) - total(fame.men)
    );
  }

  /** They set out behind their caudillo. */
  leave(owner: string) {
    this.keep({ ...this.read(owner), town: 0 });
  }

  /** The town where they were is left behind, and they go to another one. */
  move(owner: string, town: number, other: number) {
    const fame = this.read(owner);
    if (fame.town === town) {
      this.keep({ ...fame, town: other });
    }
  }

  /** They get to a town. Tells how many riders leave from there, because the
   * treaty with their nation was broken while they were away. */
  arrive(owner: string, town: number) {
    const { gone, ...fame } = this.read(owner);
    const men = Object.fromEntries(
      Object.entries(fame.men).filter(([n]) => !gone.includes(Number(n)))
    );
    this.keep({ ...fame, gone: [], men, town });
    return total(fame.men) - total(men);
  }

  /** A nation does not follow somebody any more. If the party is away they go
   * once it gets somewhere. */
  part(owner: string, nation: number) {
    const fame = this.read(owner);
    const { [nation]: many = 0, ...men } = fame.men;
    if (many && fame.town) {
      this.keep({ ...fame, men });
      return { many, town: fame.town };
    }
    if (many) {
      this.keep({ ...fame, gone: [...fame.gone, nation] });
    }
  }

  /** After a battle, or when soldiers left: a fair share of those who were
   * there, and never more than there are now. Nobody of a unit is of a party. */
  cut(owner: string, were: number[], are: number[]) {
    const fame = this.read(owner);
    const [before, after] = [split(were), split(are)];
    const now = troops(fame.men);
    const left = now.map((n, k) =>
      Math.min(after[k], Math.round((n * after[k]) / Math.max(1, before[k])))
    ) as Troops;
    if (left.some((n, k) => n < now[k])) {
      this.keep({ ...fame, men: thin(fame.men, left) });
    }
  }

  scatter(owner: string) {
    if (total(this.read(owner).men)) {
      this.keep({ ...this.read(owner), gone: [], men: {}, town: 0 });
    }
  }

  /** Outlaws who would rather go with whoever has just beaten them. The party
   * may be somewhere else, and then nobody joins. */
  recruit(owner: string, level: number, together: boolean, now: number) {
    const fame = this.fame(owner, now);
    const apart = total(fame.men) > 0 && !together;
    const many = Math.min(rule(239, level), this.room(owner, fame));
    if (apart || !(fame.open && many)) {
      return 0;
    }
    const men = { ...fame.men, [OUTLAWS]: (fame.men[OUTLAWS] ?? 0) + many };
    this.keep({ ...fame, men, town: 0 });
    return many;
  }

  /** Why no nation would follow somebody now, or how many come and for how much
   * food. */
  asks(owner: string, town: number, now: number) {
    const fame = this.fame(owner, now);
    if (rule(230, fame.value) < KNOWN) {
      return `Te falta respeto: hace falta llegar a ${rule(231, KNOWN)}.`;
    }
    if (total(fame.men) && fame.town !== town) {
      return "Tu partida está en otro lado.";
    }
    if (fame.asked > now) {
      return "Ya invitaste gente hace poco.";
    }
    const many = Math.min(rule(240, GUEST.many), this.room(owner, fame));
    return many
      ? { food: many * rule(240, GUEST.food), many }
      : "En tu partida no entra más gente.";
  }

  invite(
    owner: string,
    nation: number,
    many: number,
    town: number,
    now: number
  ) {
    const fame = this.fame(owner, now);
    this.keep({
      ...fame,
      asked: now + Math.round((rule(240, GUEST.wait) * HOUR) / this.host.haste),
      men: { ...fame.men, [nation]: (fame.men[nation] ?? 0) + many },
      town,
    });
  }

  /** Whether outlaws may join from now on. */
  welcome(owner: string, open: boolean) {
    this.keep({ ...this.read(owner), open: Number(open) });
  }

  // What a caudillo sees ------------------------------------------------------

  /** Another battle, or one more won. */
  tell(owner: string) {
    this.fought.delete(owner);
  }

  /** Battles that somebody's people fought, and how many they won. */
  private battles(owner: string) {
    let count = this.fought.get(owner);
    if (!count) {
      const rows = this.host.rows<{ n: number; what: string }>(
        "SELECT what, n FROM hazana WHERE owner=? AND what IN ('batalla','victoria')",
        owner
      );
      const n = (what: string) => rows.find((r) => r.what === what)?.n ?? 0;
      count = [n("batalla"), n("victoria")];
      if (this.fought.size > 500) {
        this.fought.clear();
      }
      this.fought.set(owner, count);
    }
    return count;
  }

  view(owner: string, now: number) {
    const { asked, fights, men, open, room, town, value } = this.fame(
      owner,
      now
    );
    const [batallas, victorias] = this.battles(owner);
    return {
      abierta: open > 0,
      asked,
      batallas,
      fights,
      men,
      room,
      town,
      value,
      victorias,
    };
  }
}
