import { rule } from "./motor";
import type { Host } from "./pueblos";
import { sifted } from "./unidades";

// What happens to the historic cities, whoever rules them: when fate picks one,
// how long it lasts and who helped. Its numbers live in reglas/ciudades.blood.

const HOUR = 3_600_000;
/** `socorro` also remembers who helped which city, and with how much, after it is
 * over. It goes away with the account. */
export const FORTUNE = `CREATE TABLE IF NOT EXISTS azar (seed INTEGER NOT NULL, n INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS crisis (id INTEGER PRIMARY KEY AUTOINCREMENT, city INTEGER NOT NULL, kind INTEGER NOT NULL, since INTEGER NOT NULL, until INTEGER NOT NULL, need INTEGER NOT NULL, got INTEGER NOT NULL, stage INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS socorro (event INTEGER NOT NULL, owner TEXT NOT NULL, city INTEGER NOT NULL, kind INTEGER NOT NULL, food INTEGER NOT NULL, gold INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (event, owner));
CREATE INDEX IF NOT EXISTS socorro_owner ON socorro (owner);`;

export const FAMINE = 1;
export const EPIDEMIC = 2;
export const MUTINY = 3;
export const FAIR = 4;
/** How each one is called in the numbers of the staff. */
export const FORTUNES = ["", "hambruna", "epidemia", "motin", "feria"];
/** What is announced, what is going on and what is over. */
export const [TOLD, ON, OVER] = [0, 1, 2];
const TERM = {
  calm: 5,
  cut: 3,
  first: 4,
  gap: 1,
  notice: 0,
  rest: 2,
} as const;
/** Columns of a kind in the rules. */
const [DROP, HARVEST, WORKS, BARRED, GOOD] = [2, 3, 4, 5, 6];
const FOOD = 0;
/** More than there can be while a city rests. */
const RECENT = 30;

export interface Fortune {
  city: number;
  got: number;
  id: number;
  kind: number;
  need: number;
  since: number;
  stage: number;
  until: number;
}
interface Aid {
  event: number;
  food: number;
  gold: number;
  owner: string;
}
interface Draw {
  at: number;
  n: number;
  seed: number;
}

const spot = (city: number) => [rule(22, city, 0), rule(22, city, 1)];
const between = (a: number, b: number) => {
  const [[ax, ay], [bx, by]] = [spot(a), spot(b)];
  return Math.hypot(ax - bx, ay - by);
};

export class Fortunes {
  private readonly host: Host;
  private readonly cities: number;
  /** Test worlds may have none on their own. */
  private readonly drawn: boolean;
  private known: Fortune[] | undefined;
  private next: Draw | undefined;
  private readonly aids = new Map<number, Map<string, Aid>>();

  constructor(host: Host, cities: number, drawn: boolean) {
    this.host = host;
    this.cities = cities;
    this.drawn = drawn;
  }

  /** Milliseconds of one of the terms, which the rules give in hours. */
  term(which: keyof typeof TERM) {
    return Math.round((rule(160, TERM[which]) * HOUR) / this.host.haste);
  }

  /** The first draw never comes at once, neither in a new world nor in one that
   * was already going on or that spent some time without this. */
  begin(now: number, start: number) {
    if (!this.drawn) {
      return;
    }
    const at = Math.max(now, start) + this.term("first");
    const [draw] = this.host.rows<Draw>("SELECT * FROM azar");
    if (!draw) {
      const [seed] = crypto.getRandomValues(new Uint32Array(1));
      // Smaller, so the sums of the rules are exact.
      this.host.write(
        "INSERT INTO azar (seed,n,at) VALUES (?,0,?)",
        seed % 1_000_000_000,
        at
      );
    } else if (draw.at < now - this.term("first")) {
      this.host.write("UPDATE azar SET at=?", at);
    }
    this.drop();
  }

  /** What was undone must not be remembered. */
  drop() {
    this.known = undefined;
    this.next = undefined;
    this.aids.clear();
  }

  /** Those that matter now, and the cities that are still resting. */
  private all() {
    this.known ??= this.host.rows<Fortune>(
      `SELECT * FROM (SELECT * FROM crisis ORDER BY id DESC LIMIT ${RECENT}) ORDER BY id`
    );
    return this.known;
  }

  private live() {
    return this.all().filter((f) => f.stage !== OVER);
  }

  find(id: unknown) {
    return this.live().find((f) => f.id === id);
  }

  /** What is going on in a city, once it began. */
  on(city: number) {
    return city
      ? this.all().find((f) => f.city === city && f.stage === ON)
      : undefined;
  }

  /** All that happened there lately, and what was announced. */
  lately(city: number) {
    return this.all().filter((f) => f.city === city);
  }

  /** The last that happened in a city, even if it is over by now. */
  last(city: number) {
    return this.all()
      .filter((f) => f.city === city && f.stage !== TOLD)
      .at(-1)?.kind;
  }

  /** The first thing that has to be done: something begins or ends, or it is
   * time for another draw, which has no number. */
  due() {
    this.next ??= this.drawn
      ? this.host.rows<Draw>("SELECT * FROM azar")[0]
      : undefined;
    let first = this.next && { id: 0, t: this.next.at };
    for (const { id, since, stage, until } of this.live()) {
      const t = stage === TOLD ? since : until;
      if (!first || t < first.t) {
        first = { id, t };
      }
    }
    return first;
  }

  /** Fate picks a city and what happens to it. Only the clock and the secret
   * number of the world decide, not who is looking. */
  draw(
    now: number,
    day: (at: number) => number,
    dry: (city: number) => boolean,
    /** Whether there may be a fair, which the war stops in some. */
    fair: (city: number) => boolean
  ) {
    const { at, n, seed } = this.next ?? { at: now, n: 0, seed: 0 };
    this.host.write("UPDATE azar SET n=?, at=?", n + 1, at + this.term("gap"));
    this.next = undefined;
    const since = now + this.term("notice");
    if (day(since) >= rule(168)) {
      return;
    }
    const busy = this.live();
    const rest = now - this.term("rest");
    const options = Array.from({ length: this.cities }, (_, c) => c + 1)
      .filter(
        (city) =>
          !this.all().some((f) => f.city === city && f.until > rest) &&
          busy.every((f) => between(f.city, city) >= rule(166, 0))
      )
      .flatMap((city) =>
        Array.from({ length: rule(170) }, (_, k) => ({
          city,
          kind: k + 1,
          odds: rule(165, k + 1, dry(city) ? 1 : 0),
        })).filter(({ kind }) => kind !== FAIR || fair(city))
      );
    let left =
      rule(169, seed, n, 0) * options.reduce((all, { odds }) => all + odds, 0);
    const pick = options.find(({ odds }) => {
      left -= odds;
      return left < 0;
    });
    if (!pick) {
      return;
    }
    const { city, kind } = pick;
    const hours = rule(161, kind, rule(169, seed, n, 1));
    const until = since + Math.round((hours * HOUR) / this.host.haste);
    const [{ id }] = this.host.rows<{ id: number }>(
      "INSERT INTO crisis (city,kind,since,until,need,got,stage) VALUES (?,?,?,?,?,0,0) RETURNING id",
      city,
      kind,
      since,
      until,
      rule(164, kind, city)
    );
    const fortune = {
      city,
      got: 0,
      id,
      kind,
      need: rule(164, kind, city),
      since,
      stage: TOLD,
      until,
    };
    this.all().push(fortune);
    return fortune;
  }

  /** What was announced begins, and what was going on is over. */
  turn(fortune: Fortune) {
    fortune.stage += 1;
    this.host.write(
      "UPDATE crisis SET stage=? WHERE id=?",
      fortune.stage,
      fortune.id
    );
  }

  // What it does ---------------------------------------------------------------

  /** Which part of the harvest is left. */
  harvest(city: number) {
    const fortune = this.on(city);
    return fortune ? rule(162, fortune.kind, HARVEST) : 1;
  }

  /** What the works of a city give meanwhile. */
  works(city: number) {
    const fortune = this.on(city);
    return fortune ? rule(162, fortune.kind, WORKS) : 1;
  }

  /** Until when nobody new comes to live there. */
  barred(city: number) {
    const fortune = this.on(city);
    return fortune && rule(162, fortune.kind, BARRED) ? fortune.until : 0;
  }

  /** Until when nobody leaves or dies there. Nobody loses people to this. */
  calm(city: number) {
    return city
      ? Math.max(
          0,
          ...this.all()
            .filter(
              (f) =>
                f.city === city && f.stage !== TOLD && rule(162, f.kind, DROP)
            )
            .map((f) => f.until + this.term("calm"))
        )
      : 0;
  }

  /** Of those who would defend a city, the ones who are at their post. */
  steady<T extends number[]>(city: number, troops: T): T {
    const { kind = 0 } = this.on(city) ?? {};
    return kind ? sifted(troops, (n) => rule(163, kind, n)) : troops;
  }

  // Help -----------------------------------------------------------------------

  /** Which of the goods helps, or -1. */
  good({ kind }: Fortune) {
    return rule(162, kind, GOOD);
  }

  /** Who helped with one of them, read once. */
  private aid(event: number) {
    let given = this.aids.get(event);
    if (!given) {
      const rows = this.host.rows<Aid>(
        "SELECT * FROM socorro WHERE event=?",
        event
      );
      given = new Map(rows.map((a) => [a.owner, a]));
      this.aids.set(event, given);
    }
    return given;
  }

  helped(event: number, owner: string) {
    return this.aid(event).has(owner);
  }

  helpers({ id }: Fortune) {
    return [...this.aid(id).values()];
  }

  /** Takes what it still needs and says how much it took. Once it has enough it
   * is over soon, though not before it was felt. */
  give(fortune: Fortune, owner: string, amount: number, now: number) {
    const taken = Math.min(amount, Math.max(0, fortune.need - fortune.got));
    if (!taken) {
      return 0;
    }
    const good = this.good(fortune);
    const [food, gold] = good === FOOD ? [taken, 0] : [0, taken];
    const { city, id, kind } = fortune;
    const mine = this.aid(id);
    const before = mine.get(owner) ?? { event: id, food: 0, gold: 0, owner };
    mine.set(owner, {
      ...before,
      food: before.food + food,
      gold: before.gold + gold,
    });
    this.host.write(
      "INSERT INTO socorro (event,owner,city,kind,food,gold,at) VALUES (?1,?2,?3,?4,?5,?6,?7) ON CONFLICT(event,owner) DO UPDATE SET food=food+?5, gold=gold+?6, at=?7",
      id,
      owner,
      city,
      kind,
      food,
      gold,
      now
    );
    fortune.got += taken;
    if (fortune.got >= fortune.need) {
      const soon = Math.max(now, fortune.since + this.term("cut"));
      fortune.until = Math.min(fortune.until, soon);
    }
    this.host.write(
      "UPDATE crisis SET got=?, until=? WHERE id=?",
      fortune.got,
      fortune.until,
      id
    );
    return taken;
  }

  forget(owner: string) {
    this.host.write("DELETE FROM socorro WHERE owner=?", owner);
    this.aids.clear();
  }

  /** What everybody knows. Neither who rules the city nor who defends it. */
  view(owner: string) {
    return this.live().map((fortune) => {
      const mine = this.aid(fortune.id).get(owner);
      return { ...fortune, mine: mine ? mine.food + mine.gold : 0 };
    });
  }
}
