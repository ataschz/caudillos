import { rule, type Troops } from "./motor";
import type { Host } from "./pueblos";
import {
  count,
  fighters,
  joined,
  regathering,
  split,
  written,
} from "./unidades";

// Those who fell and did not die. They are in their town from that moment, since
// nobody can attack them on the way: how long they take to get there is part of
// how long they take to be well. Meanwhile they eat, and neither fight, work nor
// get paid. Nothing else says who is saved. The numbers are in salud.blood.

export const WARDS = `CREATE TABLE IF NOT EXISTS herido (id INTEGER PRIMARY KEY AUTOINCREMENT, town INTEGER NOT NULL, troops TEXT NOT NULL, folk INTEGER NOT NULL, done INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS herido_town ON herido (town);
CREATE INDEX IF NOT EXISTS herido_done ON herido (done);`;

/** Whoever scattered waits here too, with nobody to look after them. Nobody does
 * until the revision, so the first one of them brings the column. */
const LOOSE = "ALTER TABLE herido ADD COLUMN loose INTEGER NOT NULL DEFAULT 0";
export const HAS_LOOSE =
  "SELECT 1 FROM pragma_table_info('herido') WHERE name='loose'";

/** Where they fell: see saved in salud.blood. */
export const FELL = { away: 1, beaten: 2, door: 3, home: 0 } as const;
export interface Ward {
  done: number;
  /** Neighbours who go back to work, and not to the troops. */
  folk: number;
  id: number;
  /** 1 if they scattered and are gathering again. */
  loose?: number;
  town: number;
  troops: Troops;
}
/** What a report says of the ones who were saved. */
export interface Hurt {
  n: number;
  until: number;
}
/** A bed, for the owner of the town: how many in it are neighbours, if any. */
export interface Bed extends Hurt {
  folk?: number;
  /** They only scattered, and come back on their own. */
  loose?: true;
}
/** Towns whose beds are remembered. */
const MANY = 2000;
const total = (list: number[]) => list.reduce((a, b) => a + b, 0);

/** Who is saved of each kind. Together they are never more than the whole army
 * could save, so that a few of each kind do not lose for being few. */
export function rescued(fallen: number[], saved: number): Troops {
  const fell = split(fallen);
  const all = Math.max(1, total(fell));
  const parts = fell.map((n) => (saved * n) / all);
  const back = parts.map(Math.floor);
  const order = parts
    .map((part, k) => [part - back[k], k])
    .sort(([a], [b]) => b - a);
  let left = Math.round(saved - total(back));
  for (const [, k] of order) {
    if (left > 0 && back[k] < fell[k]) {
      back[k] += 1;
      left -= 1;
    }
  }
  return joined(back);
}

export class Wards {
  private readonly host: Host;
  /** Who gets up first. */
  private first?: { id: number; t: number } | null;
  /** Towns are asked about all the time, and few of them have anybody in bed. */
  private readonly known = new Map<number, Ward[]>();

  constructor(host: Host) {
    this.host = host;
  }

  /** Forgets what is known, to read it again. */
  drop() {
    this.first = undefined;
    this.known.clear();
  }

  private write(town: number, query: string, ...values: (number | string)[]) {
    this.first = undefined;
    this.known.delete(town);
    this.host.write(query, ...values);
  }

  due() {
    this.first ??=
      this.host.rows<{ id: number; t: number }>(
        "SELECT id, done AS t FROM herido ORDER BY done LIMIT 1"
      )[0] ?? null;
    return this.first;
  }

  /** `sooner` is the part that a great city close by takes off. */
  private stay(level: number, now: number, road: number, sooner = 0) {
    return (
      now +
      road +
      Math.round((rule(267, level) * (1 - sooner) * 1000) / this.host.haste)
    );
  }

  private admit(
    town: number,
    troops: Troops,
    folk: number,
    done: number,
    loose = false
  ) {
    this.write(
      town,
      "INSERT INTO herido (town,troops,folk,done) VALUES (?,?,?,?)",
      town,
      written(troops),
      folk,
      done
    );
    if (loose) {
      if (!this.host.rows(HAS_LOOSE).length) {
        this.host.write(LOOSE);
      }
      this.host.write(
        "UPDATE herido SET loose=1 WHERE id=(SELECT MAX(id) FROM herido)"
      );
    }
  }

  /** Militia who scattered and gather again at home. */
  gather(town: number, troops: Troops, road: number, now: number): Hurt {
    const until =
      now + road + Math.round((regathering() * 3_600_000) / this.host.haste);
    this.admit(town, troops, 0, until, true);
    return { n: count(troops), until };
  }

  /** Soldiers who fell. `road` is what it takes to bring them home. */
  soldiers(
    town: number,
    fell: number[],
    care: {
      chapel: boolean;
      level: number;
      road: number;
      sooner?: number;
      where: number;
    },
    now: number
  ): Hurt | undefined {
    const { chapel, level, road, sooner, where } = care;
    const n = rule(269, count(fell), level, Number(chapel), where);
    if (!n) {
      return;
    }
    const until = this.stay(level, now, road, sooner);
    this.admit(town, rescued(fell, n), 0, until);
    return { n, until };
  }

  /** Soldiers who fell ill on the way. All of them get there. */
  ill(town: number, sick: number[], level: number, road: number, now: number) {
    this.admit(town, fighters(sick), 0, this.stay(level, now, road));
  }

  /** Neighbours who fell at their own door. */
  neighbours(
    town: number,
    fell: number,
    level: number,
    now: number,
    sooner = 0
  ): Hurt | undefined {
    const n = rule(269, fell, level, 0, FELL.door);
    if (!n) {
      return;
    }
    const until = this.stay(level, now, 0, sooner);
    this.admit(town, [0, 0, 0], n, until);
    return { n, until };
  }

  /** Everybody in bed in a town. */
  of(town: number): readonly Ward[] {
    let list = this.known.get(town);
    if (!list) {
      list = this.host.rows<Ward>(
        "SELECT * FROM herido WHERE town=? ORDER BY done",
        town
      );
      if (this.known.size > MANY) {
        this.known.clear();
      }
      this.known.set(town, list);
    }
    return list;
  }

  /** The same, for its owner. */
  view(town: number): Bed[] {
    return this.of(town).map(({ done, folk, loose, troops }) => ({
      ...(folk && { folk }),
      ...(loose ? { loose: true as const } : {}),
      n: folk + count(troops),
      until: done,
    }));
  }

  /** Those who are up again. */
  find(id: number) {
    return this.host.rows<Ward>("SELECT * FROM herido WHERE id=?", id)[0];
  }

  leave({ id, town }: Ward) {
    this.write(town, "DELETE FROM herido WHERE id=?", id);
  }

  /** They go on in another town, until the same day. */
  move(town: number, other: number) {
    this.write(town, "UPDATE herido SET town=? WHERE town=?", other, town);
    this.known.delete(other);
  }

  empty(town: number) {
    this.write(town, "DELETE FROM herido WHERE town=?", town);
  }
}
