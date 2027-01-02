import { GREAT } from "../../reglas/metropolis.js";
import { rule } from "./motor";
import type { Host } from "./pueblos";

// Whom each great city favours. Nobody rules them: their points go to the
// faction whose ten best known caudillos there add up the most, whatever the
// times are like. It is counted when the name of somebody changes, so nobody
// has to wake up for it, and Score reads it from here.

const HOUR = 3_600_000;
export const FAVOUR = `CREATE TABLE IF NOT EXISTS favor (city INTEGER PRIMARY KEY, faction INTEGER NOT NULL, names TEXT NOT NULL, sums TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS fama_city ON fama (city);`;
const FACTIONS = 5;
const NOBODY = -1;

interface Known {
  at: number;
  faction: number;
  owner: string;
  peak: number;
  value: number;
}
export interface Liked {
  city: number;
  faction: number;
  /** Those of the faction who make it so, as JSON. */
  names: string;
  /** What each faction adds up, as JSON. */
  sums: string;
}

export class Favour {
  private readonly host: Host;
  /** What has to be counted before another faction takes the points. */
  private readonly before: (now: number) => void;
  private known: Map<number, Liked> | undefined;

  constructor(host: Host, before: (now: number) => void) {
    this.host = host;
    this.before = before;
  }

  drop() {
    this.known = undefined;
  }

  private all() {
    this.known ??= new Map(
      this.host
        .rows<Liked>("SELECT * FROM favor")
        .map((liked) => [liked.city, liked])
    );
    return this.known;
  }

  /** Adds up what a city thinks of everybody. Whoever had it keeps it if there
   * is a tie. */
  weigh(city: number, now: number) {
    const old = this.all().get(city);
    const people = this.host
      .rows<Known>(
        "SELECT fama.owner, value, peak, fama.at, json_extract(player.leader,'$.faction') AS faction FROM fama JOIN player ON player.id=fama.owner WHERE fama.city=?",
        city
      )
      .map(({ at, faction, owner, peak, value }) => {
        const hours = (Math.max(0, now - at) * this.host.haste) / HOUR;
        return { faction, owner, value: rule(206, value, peak, hours) };
      })
      .sort((a, b) => b.value - a.value || (a.owner < b.owner ? -1 : 1));
    const best = Array.from({ length: FACTIONS }, (_, faction) =>
      people.filter((p) => p.faction === faction).slice(0, rule(651))
    );
    const sums = best.map((list) =>
      Math.round(list.reduce((all, { value }) => all + value, 0))
    );
    let faction = old && sums[old.faction] > 0 ? old.faction : NOBODY;
    for (const [n, sum] of sums.entries()) {
      if (sum > (sums[faction] ?? 0)) {
        faction = n;
      }
    }
    const names = JSON.stringify(
      (best[faction] ?? []).map(({ owner }) => owner)
    );
    if (old?.faction !== faction || old.names !== names) {
      this.before(now);
    }
    if (
      old?.faction === faction &&
      old.names === names &&
      old.sums === JSON.stringify(sums)
    ) {
      return;
    }
    this.host.write(
      "INSERT INTO favor (city,faction,names,sums) VALUES (?1,?2,?3,?4) ON CONFLICT(city) DO UPDATE SET faction=?2, names=?3, sums=?4",
      city,
      faction,
      names,
      JSON.stringify(sums)
    );
    this.drop();
  }

  /** Somebody leaves the game, once nobody remembers their name. */
  forget(owner: string, now: number) {
    for (const { city, names } of [...this.all().values()]) {
      if (names.includes(JSON.stringify(owner))) {
        this.weigh(city, now);
      }
    }
  }

  /** What each faction adds up in every one of them. Nobody is named. */
  view() {
    return Object.fromEntries(
      GREAT.map((city) => {
        const liked = this.all().get(city);
        return [
          city,
          {
            faction: liked?.faction ?? NOBODY,
            sums: liked ? (JSON.parse(liked.sums) as number[]) : [],
          },
        ];
      })
    );
  }
}
