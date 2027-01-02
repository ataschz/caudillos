import { GREAT } from "../../reglas/metropolis.js";
import { rule } from "./motor";
import type { Host } from "./pueblos";

// Whom each great city favours. Nobody rules them: their points go to the
// faction whose ten best known caudillos there add up the most, whatever the
// times are like. Only those who are well known there count, and neither whoever
// has just begun nor whoever is suspended. It is counted when the name of
// somebody changes or when one of those begins to count, and Score reads it from
// here.

const HOUR = 3_600_000;
export const FAVOUR = `CREATE TABLE IF NOT EXISTS favor (city INTEGER PRIMARY KEY, faction INTEGER NOT NULL, names TEXT NOT NULL, sums TEXT NOT NULL, next INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS apartado (owner TEXT PRIMARY KEY, until INTEGER NOT NULL) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS fama_city ON fama (city);`;
const FACTIONS = 5;
const NOBODY = -1;

interface Known {
  at: number;
  faction: number;
  owner: string;
  peak: number;
  /** Until when it does not count, if it does not. */
  shield: number;
  until: number;
  value: number;
}
export interface Liked {
  city: number;
  faction: number;
  /** Those of the faction who make it so, as JSON. */
  names: string;
  /** When the next one begins to count, or 0. */
  next: number;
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
    const known = this.host
      .rows<Known>(
        "SELECT fama.owner, value, peak, fama.at, shield, COALESCE(apartado.until,0) AS until, json_extract(player.leader,'$.faction') AS faction FROM fama JOIN player ON player.id=fama.owner LEFT JOIN apartado ON apartado.owner=fama.owner WHERE fama.city=?",
        city
      )
      .map(({ at, faction, owner, peak, shield, until, value }) => {
        const hours = (Math.max(0, now - at) * this.host.haste) / HOUR;
        return {
          faction,
          from: Math.max(shield, until),
          owner,
          value: rule(206, value, peak, hours),
        };
      })
      .filter(({ value }) => value >= rule(657));
    const waiting = known.filter(({ from }) => from > now);
    const next = waiting.length
      ? Math.min(...waiting.map(({ from }) => from))
      : 0;
    const people = known
      .filter(({ from }) => from <= now)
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
      old.next === next &&
      old.sums === JSON.stringify(sums)
    ) {
      return;
    }
    this.host.write(
      "INSERT INTO favor (city,faction,names,sums,next) VALUES (?1,?2,?3,?4,?5) ON CONFLICT(city) DO UPDATE SET faction=?2, names=?3, sums=?4, next=?5",
      city,
      faction,
      names,
      JSON.stringify(sums),
      next
    );
    this.drop();
  }

  /** The first of them where somebody begins to count. */
  due() {
    let first: { id: number; t: number } | undefined;
    for (const { city, next } of this.all().values()) {
      if (next && next < (first?.t ?? Number.POSITIVE_INFINITY)) {
        first = { id: city, t: next };
      }
    }
    return first;
  }

  /** Those of them that know somebody. */
  where(owner: string) {
    return this.host
      .rows<{ city: number }>(
        `SELECT city FROM fama WHERE owner=? AND city IN (${GREAT.join()})`,
        owner
      )
      .map(({ city }) => city);
  }

  /** All that are suspended, every time, with until when. Gives the ones about
   * whom something changed. */
  setAside(all: { id: string; until: number }[]) {
    this.aside = undefined;
    const before = new Map(
      this.host
        .rows<{ owner: string; until: number }>("SELECT * FROM apartado")
        .map(({ owner, until }) => [owner, until])
    );
    const after = new Map(all.map(({ id, until }) => [id, until]));
    const changed = [...new Set([...before.keys(), ...after.keys()])].filter(
      (id) => before.get(id) !== after.get(id)
    );
    for (const id of changed) {
      const until = after.get(id);
      if (until === undefined) {
        this.host.write("DELETE FROM apartado WHERE owner=?", id);
      } else {
        this.host.write(
          "INSERT INTO apartado (owner,until) VALUES (?1,?2) ON CONFLICT(owner) DO UPDATE SET until=?2",
          id,
          until
        );
      }
    }
    return changed;
  }

  /** Whether somebody is suspended now. */
  isAside(owner: string, now: number) {
    this.aside ??= new Map(
      this.host
        .rows<{ owner: string; until: number }>("SELECT * FROM apartado")
        .map((row) => [row.owner, row.until])
    );
    return (this.aside.get(owner) ?? 0) > now;
  }
  private aside?: Map<string, number>;

  forget(owner: string) {
    this.aside = undefined;
    this.host.write("DELETE FROM apartado WHERE owner=?", owner);
  }

  /** The day when they stop being like the others was put off. */
  undo() {
    this.host.write("DELETE FROM favor");
    this.drop();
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
