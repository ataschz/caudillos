import type { SqlStorageValue } from "@cloudflare/workers-types";
import { GREAT } from "../../reglas/metropolis.js";
import { rule } from "./motor";

// The score of the season: what each faction gathers for every day that its
// caudillos rule the old cities. Nobody wakes up to count. It is added when
// something about it changes, and whoever looks adds what is still running.
export const SCORE = `
CREATE TABLE IF NOT EXISTS marcador (at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS puntos (owner TEXT NOT NULL, faction INTEGER NOT NULL, n REAL NOT NULL, PRIMARY KEY (owner, faction)) WITHOUT ROWID;`;
/** Who signs what belongs to a whole faction. It stays when people leave. */
const ALL = "";
const FACTIONS = 5;
const BEST = 10;
/** Those whose names close the book. */
const HEROES = 3;
const DAY = 86_400_000;

/** The day of the season, at the pace of the world. */
export const seasonDay = (start: number, now: number, haste: number) =>
  Math.max(0, ((now - start) * haste) / DAY);

interface Holder {
  /** Among how many its points are shared, if nobody rules it. */
  among?: number;
  city: number;
  faction: number;
  owner: string;
  user: string;
}
interface Mark {
  /** The one that who earned it has now. Nobody's is the total itself. */
  current: number | null;
  faction: number;
  n: number;
  owner: string;
  user: string | null;
}
interface Known {
  at: number;
  held: Holder[];
  marks: Mark[];
  start: number;
}
interface Host {
  /** Whether nobody rules the great cities any more, so only their favour counts. */
  freed: () => boolean;
  haste: () => number;
  rows: <T>(query: string, ...values: SqlStorageValue[]) => T[];
  write: (query: string, ...values: SqlStorageValue[]) => void;
}

/** Whole points, without losing one to the last decimal. */
const whole = (n: number) => Math.floor(n + 1e-6);

export class Score {
  private readonly host: Host;
  /** Everything that is needed to count, until something of it changes. */
  private known: Known | undefined;

  constructor(host: Host) {
    this.host = host;
  }

  /** Only once: a world that was already going on counts from here. */
  begin(now: number) {
    if (!this.host.rows("SELECT 1 FROM marcador").length) {
      this.host.write("INSERT INTO marcador VALUES (?)", now);
    }
  }

  drop() {
    this.known = undefined;
  }

  /** The great cities that favour a faction, once for each of the caudillos who
   * make it so: see favor.ts. */
  private favoured(): Holder[] {
    return this.host.rows<Holder>(
      "SELECT city, player.id AS owner, user, faction, json_array_length(names) AS among FROM favor, json_each(names) AS one JOIN player ON player.id=one.value WHERE faction>=0"
    );
  }

  private read(): Known {
    const isFreed = this.host.freed();
    this.known ??= {
      ...this.host.rows<{ at: number; start: number }>(
        "SELECT at, start FROM marcador, era"
      )[0],
      held: [
        ...this.host
          .rows<Holder>(
            "SELECT city, owner, user, json_extract(leader,'$.faction') AS faction FROM town JOIN player ON player.id=town.owner WHERE city>0"
          )
          .filter(({ city }) => !(isFreed && GREAT.includes(city))),
        ...(isFreed ? this.favoured() : []),
      ],
      marks: this.host.rows<Mark>(
        "SELECT puntos.*, user, json_extract(leader,'$.faction') AS current FROM puntos LEFT JOIN player ON player.id=puntos.owner"
      ),
    };
    return this.known;
  }

  private day(now: number) {
    return seasonDay(this.read().start, now, this.host.haste());
  }

  /** What is written plus what ran since then, by faction and by caudillo. */
  private count(now: number) {
    const { at, held, marks } = this.read();
    const [from, to] = [this.day(at), this.day(now)];
    const all = new Map(
      marks.map((mark) => [`${mark.faction}:${mark.owner}`, { ...mark }])
    );
    for (const { among = 1, city, faction, owner, user } of held) {
      const n = rule(75, city, from, to) / among;
      for (const who of [ALL, owner]) {
        const key = `${faction}:${who}`;
        const mark = all.get(key) ?? {
          current: faction,
          faction,
          n: 0,
          owner: who,
          user,
        };
        mark.n += n;
        all.set(key, mark);
      }
    }
    return [...all.values()];
  }

  /** Writes down what ran up to a moment. Call before a city changes hands and
   * before a caudillo leaves or changes sides. */
  settle(now: number) {
    if (now > this.read().at) {
      for (const { faction, n, owner } of this.count(now)) {
        if (n) {
          this.host.write(
            "INSERT INTO puntos (owner,faction,n) VALUES (?1,?2,?3) ON CONFLICT(owner,faction) DO UPDATE SET n=?3",
            owner,
            faction,
            n
          );
        }
      }
      this.host.write("UPDATE marcador SET at=?", now);
    }
    this.drop();
  }

  /** What they gave stays with their faction, without their name. */
  forget(owner: string) {
    this.host.write("DELETE FROM puntos WHERE owner=?", owner);
    this.drop();
  }

  /** The faction with most points, if any has some. */
  first(now: number) {
    const [top] = this.count(now)
      .filter((m) => m.owner === ALL && whole(m.n) > 0)
      .sort((a, b) => b.n - a.n);
    return top?.faction;
  }

  /** The caudillos who gave a faction the most points. */
  best(faction: number, now: number) {
    return this.count(now)
      .filter(
        (m) =>
          m.owner !== ALL &&
          m.faction === faction &&
          m.current === faction &&
          whole(m.n) > 0
      )
      .sort((a, b) => b.n - a.n)
      .slice(0, HEROES)
      .map(({ n, user }) => ({ points: whole(n), user }));
  }

  /** Whole points that each caudillo gave to the faction they have. */
  given(now: number) {
    return new Map(
      this.count(now)
        .filter((m) => m.owner !== ALL && m.current === m.faction)
        .map((m) => [m.owner, whole(m.n)])
    );
  }

  /** What everybody may see. It never says which city belongs to whom. */
  view(now: number) {
    const all = this.count(now);
    const { held } = this.read();
    const times = rule(76, this.day(now));
    const factions = Array.from({ length: FACTIONS }, (_, faction) => {
      const own = held.filter((h) => h.faction === faction);
      const mark = all.find((m) => m.owner === ALL && m.faction === faction);
      return {
        cities: new Set(own.map((h) => h.city)).size,
        daily: own.reduce(
          (n, h) => n + (rule(28, h.city) * times) / (h.among ?? 1),
          0
        ),
        faction,
        points: mark?.n ?? 0,
      };
    });
    return {
      caudillos: all
        .filter(
          (m) => m.owner !== ALL && m.current === m.faction && whole(m.n) > 0
        )
        .sort((a, b) => b.n - a.n)
        .slice(0, BEST)
        .map(({ faction, n, user }) => ({ faction, points: whole(n), user })),
      facciones: factions
        .sort((a, b) => b.points - a.points || b.daily - a.daily)
        .map((f) => ({ ...f, points: whole(f.points) })),
    };
  }
}
