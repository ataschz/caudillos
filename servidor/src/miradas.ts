import { workAt } from "../../reglas/lugares.js";
import { raisedAt } from "../../reglas/mayores.js";
import { tradeAt } from "../../reglas/negocios.js";
import type { Mood } from "./lealtad";
import { giftOf, WORK } from "./mayores";
import { rule } from "./motor";
import type { Host } from "./pueblos";

// Chasquis who look at a town of somebody else, on the sly or as a guest. What
// they bring is a picture of that moment, for whoever sent them and nobody else.
// Only what is in it ever leaves this file: no level and no number of soldiers
// of whoever is spied on. The numbers live in reglas/miradas.blood.

/** Doors that are not as usual: with no guest, those of the faction are closed;
 * with one, somebody else may come. And who sent chasquis to whom, and when. */
export const GLANCES = `
CREATE TABLE IF NOT EXISTS puerta (owner TEXT NOT NULL, guest TEXT NOT NULL, PRIMARY KEY (owner, guest)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS puerta_guest ON puerta (guest);
CREATE TABLE IF NOT EXISTS mirada (owner TEXT NOT NULL, who TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (owner, who)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS mirada_who ON mirada (who);`;

const HOUR = 3_600_000;
const TOWER = 8;
/** What the row of the faction says instead of somebody. */
const KIN = "";

export const MANNERS = ["espiar", "visitar"] as const;
export type Manner = (typeof MANNERS)[number];
/** What some chasquis go to do, and to whom. */
export interface Aim {
  manner: Manner;
  who: string;
}
/** What they bring back. Of whoever is spied on, only which works there are;
 * of a friend, each one with its level. */
export interface Picture {
  /** Between how many and how many soldiers. A zero is no end. */
  guardia?: [number, number];
  /** How loyal it is: to a guest the number, and to a spy whether it is low, 0,
   * middling, 1, or high, 2. */
  lealtad?: number;
  negocios?: number[] | [number, number][];
  obras?: number[] | [number, number][];
  /** With whom they heard that the owner has a pact. */
  pactos?: string[];
  /** Why they bring nothing. */
  why?: "cerrado" | "descubierto" | "nadie" | "pacto" | "protegido";
}
interface Place {
  grand?: Record<string, number>;
  land: number[];
  levels: number[];
  mood: Mood;
  shops: number[];
}

/** Works and shops that are standing, with their levels. */
const standing = (town: Pick<Place, "grand" | "land" | "levels" | "shops">) => {
  const { land, levels, shops } = town;
  const built = levels.flatMap((level, n) =>
    level
      ? [
          {
            level: level + raisedAt(town, n),
            trade: tradeAt(shops, n),
            work: workAt(n, land),
          },
        ]
      : []
  );
  return {
    negocios: built
      .filter(({ trade, work }) => work < 0 && trade)
      .map(({ level, trade }): [number, number] => [trade, level]),
    obras: built
      .filter(({ work }) => work >= 0)
      .map(({ level, work }): [number, number] => [work, level]),
  };
};
/** Each kind once, always in the same order. */
const kinds = (all: [number, number][]) =>
  [...new Set(all.map(([kind]) => kind))].sort((a, b) => a - b);

/** `luck` goes from 0 to 1. */
export function spyOn(
  town: Place,
  guard: number,
  riders: number,
  luck: number
): Picture {
  const tower = town.levels[TOWER] + giftOf(town, WORK.tower, 1);
  if (luck * 100 < rule(440, riders, tower, guard)) {
    return { why: "descubierto" };
  }
  const { negocios, obras } = standing(town);
  return {
    guardia: [rule(442, riders, guard, 0), rule(442, riders, guard, 1)],
    lealtad:
      town.mood.value === undefined ? undefined : rule(505, town.mood.value),
    negocios: kinds(negocios),
    obras: kinds(obras),
  };
}
export const visitTo = (town: Place): Picture => ({
  ...standing(town),
  lealtad: town.mood.value,
});

export class Glances {
  private readonly host: Host;

  constructor(host: Host) {
    this.host = host;
  }

  /** Whether a caudillo receives another one. `kin` are on the same side. */
  receives(owner: string, guest: string, kin: boolean): boolean {
    const [{ n }] = this.host.rows<{ n: number }>(
      "SELECT COUNT(*) AS n FROM puerta WHERE owner=? AND guest=?",
      owner,
      kin ? KIN : guest
    );
    return kin ? !n || this.receives(owner, guest, false) : n > 0;
  }

  /** Who may come from now on. */
  open(owner: string, kin: boolean, guests: string[]) {
    this.host.write("DELETE FROM puerta WHERE owner=?", owner);
    for (const guest of new Set([...(kin ? [] : [KIN]), ...guests])) {
      if (guest !== owner) {
        this.host.write(
          "INSERT INTO puerta (owner,guest) VALUES (?,?)",
          owner,
          guest
        );
      }
    }
  }

  /** From when on somebody may send to the same one again. */
  since(owner: string, who: string) {
    const [last] = this.host.rows<{ at: number }>(
      "SELECT at FROM mirada WHERE owner=? AND who=?",
      owner,
      who
    );
    return last ? last.at + this.wait : 0;
  }
  private get wait() {
    return Math.round((rule(441, 1) * HOUR) / this.host.haste);
  }

  sent(owner: string, who: string, now: number) {
    this.host.write(
      "DELETE FROM mirada WHERE owner=? AND at<=?",
      owner,
      now - this.wait
    );
    this.host.write(
      "INSERT INTO mirada (owner,who,at) VALUES (?1,?2,?3) ON CONFLICT(owner,who) DO UPDATE SET at=?3",
      owner,
      who,
      now
    );
  }

  /** They were called back before they got there. */
  undo(owner: string, who: string) {
    this.host.write("DELETE FROM mirada WHERE owner=? AND who=?", owner, who);
  }

  view(owner: string, now: number) {
    const names = (query: string) =>
      this.host.rows<{ user: string }>(query, owner).map((p) => p.user);
    const own = this.host.rows<{ guest: string }>(
      "SELECT guest FROM puerta WHERE owner=? AND guest=''",
      owner
    );
    return {
      aliados: !own.length,
      /** Until when they have to wait to send to each one. */
      espera: this.host
        .rows<{ at: number; user: string }>(
          "SELECT user, at FROM mirada JOIN player ON player.id=mirada.who WHERE mirada.owner=?",
          owner
        )
        .map(({ at, user }): [string, number] => [user, at + this.wait])
        .filter(([, until]) => until > now),
      /** Those who said that this one may come. */
      invitan: names(
        "SELECT user FROM puerta JOIN player ON player.id=puerta.owner WHERE guest=?"
      ),
      salvo: names(
        "SELECT user FROM puerta JOIN player ON player.id=puerta.guest WHERE puerta.owner=?"
      ),
    };
  }

  forget(id: string) {
    this.host.write("DELETE FROM puerta WHERE owner=?1 OR guest=?1", id);
    this.host.write("DELETE FROM mirada WHERE owner=?1 OR who=?1", id);
  }
}
