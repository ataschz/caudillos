import { greatAt, hurryOf, lacking } from "../../reglas/mayores.js";
import type { Grand } from "./mayores";
import { rule } from "./motor";
import type { Host as World } from "./pueblos";

// A great work in a hurry: each hour spends a lot more goods and counts as two.
// It is settled when each of its hours is over, all or nothing, so turning it on
// and off gives nothing away: an hour that was not finished is neither paid nor
// gained. Without goods the work goes on at its usual pace, and hurries again by
// itself when there are. The reasons are in docs/obras-mayores.md.

/** When the hour that is going by is over, or 0 if nobody is in a hurry. It goes
 * with the work, so it ends with it, however it ends. */
export const HURRIED = "apuro INTEGER NOT NULL DEFAULT 0";
const HOUR = 3_600_000;

interface Place {
  grand: Grand;
  id: number;
  land: number[];
  res: number[];
}
interface Work {
  apuro: number;
  done: number;
  each: number;
  id: number;
  town: number;
  what: number;
}
interface Host<T extends Place> {
  /** The level that a work brings. */
  level: (town: T, what: number) => number;
  /** Brings a town up to date. */
  settle: (town: T, at: number) => void;
  /** Takes goods out of a store and keeps it. */
  spend: (town: T, goods: number[], at: number) => void;
  town: (id: number) => T | undefined;
  world: World;
}

export class Hurry<T extends Place> {
  private readonly host: Host<T>;
  private turns: Map<number, number> | undefined;

  constructor(host: Host<T>) {
    this.host = host;
  }

  drop() {
    this.turns = undefined;
  }

  /** What an hour lasts in this world. */
  private get beat() {
    return Math.round(HOUR / this.host.world.haste);
  }

  private all() {
    this.turns ??= new Map(
      this.host.world
        .rows<Pick<Work, "apuro" | "id">>(
          "SELECT id, apuro FROM job WHERE apuro>0"
        )
        .map(({ apuro, id }) => [id, apuro])
    );
    return this.turns;
  }

  due() {
    let first: { id: number; t: number } | undefined;
    for (const [id, t] of this.all()) {
      if (!first || t < first.t) {
        first = { id, t };
      }
    }
    return first;
  }

  /** Begins to hurry, or stops. Whoever asks for what it already does changes
   * nothing: the hour that is going by goes on. Says whether it changed. */
  set(id: number, isOn: boolean, now: number) {
    if (this.all().has(id) === isOn) {
      return false;
    }
    this.keep(id, isOn ? now + this.beat : 0);
    return true;
  }

  private keep(id: number, turn: number) {
    this.host.world.write("UPDATE job SET apuro=? WHERE id=?", turn, id);
    if (turn) {
      this.all().set(id, turn);
    } else {
      this.all().delete(id);
    }
  }

  /** An hour is over. */
  act(id: number, t: number) {
    const { host } = this;
    const [job] = host.world.rows<Work>(
      "SELECT id, town, what, each, done, apuro FROM job WHERE id=?",
      id
    );
    const town = job && host.town(job.town);
    // It ended, or it was called off, or lost with its town.
    if (!town || job.apuro !== t) {
      this.drop();
      return;
    }
    const { ahead, goods } = hurryOf(
      rule,
      greatAt(job.what, town.land),
      host.level(town, job.what),
      job.each / this.beat
    );
    // At the very end there is less than that left to gain, or to pay for.
    const gain = Math.min(job.done - t, ahead * this.beat);
    const price = goods.map((v) => (v * gain) / (ahead * this.beat));
    host.settle(town, t);
    if (!lacking(town.res, price).length) {
      host.spend(town, price, t);
      host.world.write(
        "UPDATE job SET done=? WHERE id=?",
        Math.round(job.done - gain),
        id
      );
    }
    this.keep(id, t + this.beat);
  }
}
