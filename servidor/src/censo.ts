import type { SqlStorage } from "@cloudflare/workers-types";
import { workAt } from "../../reglas/lugares.js";
import { stallAt, tradeAt } from "../../reglas/negocios.js";
import { FIRST_UNIT } from "../../reglas/unidades.js";

// What the world tells about itself to whoever runs the game. Everything here
// reads; the few counters are written while the world does something else.

/** What each caudillo has done: orders by kind, battles and victories. A first
 * time of 0 was deduced from what the world still held when this began. */
export const DEEDS =
  "CREATE TABLE IF NOT EXISTS hazana (owner TEXT NOT NULL, what TEXT NOT NULL, n INTEGER NOT NULL, first INTEGER NOT NULL, PRIMARY KEY (owner, what)) WITHOUT ROWID;";
/** Marks in the annals the day when all of this began to be counted. */
const START = "desde";

export type Rows = <T>(query: string, ...values: (number | string)[]) => T[];

interface Ground {
  city: number;
  /** Villagers by age and sex, as reglas/poblacion.blood counts them. */
  folk?: number[];
  id: number;
  land?: number[] | string;
  levels: number[];
  name: string;
  owner: string | null;
  /** Villagers, since there are any. */
  people?: number;
  res: number[];
  /** The trade in each place for one, since there are any. */
  shops?: number[];
  troops: number[];
  x: number;
  y: number;
}
export type Deeds = Record<string, [n: number, first: number]>;
export interface Folk {
  cities: number;
  deeds: Deeds;
  faction: number;
  id: string;
  size: number;
  towns: number;
  troops: number;
}

// Its test loads this file with Node alone, so it cannot bring what needs the engine.
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
/** Units are already in their arms, and are not counted again. */
const count = (troops: number[]) => sum(troops.slice(0, FIRST_UNIT));

/** Settlements from before there was any land have none. */
const landOf = ({ land }: Ground): number[] =>
  typeof land === "string" ? JSON.parse(land) : (land ?? []);

/** Where the trades begin among the works that the admin sees. */
const TRADE = 40;
/** The works of a settlement with their levels, whatever its shape. */
const works = (town: Ground) =>
  town.levels.flatMap((level, place): [number, number][] => {
    const work =
      stallAt(place) < 0
        ? workAt(place, landOf(town))
        : TRADE + tradeAt(town.shops ?? [], place);
    return level && work >= 0 ? [[work, level]] : [];
  });

/** Once: what those who were here before have surely done. */
export function recall(sql: SqlStorage, day: string) {
  if (sql.exec("SELECT 1 FROM annal WHERE what=?", START).toArray().length) {
    return;
  }
  sql.exec("INSERT INTO annal (day,what,n) VALUES (?,?,1)", day, START);
  const mine = "owner IN (SELECT id FROM player)";
  for (const query of [
    `SELECT owner,'fundacion',1,0 FROM town WHERE city=0 AND ${mine} GROUP BY owner`,
    // Everybody starts with two works, six lancers and two riflemen.
    `SELECT owner,'construir',1,0 FROM town WHERE ${mine} AND city=0 AND ((SELECT SUM(value) FROM json_each(levels))>2 OR id IN (SELECT town FROM job WHERE kind='obra')) GROUP BY owner`,
    `SELECT owner,'entrenar',1,0 FROM town WHERE ${mine} AND city=0 AND ((SELECT SUM(value) FROM json_each(troops) WHERE key<5)>8 OR id IN (SELECT town FROM job WHERE kind='tropa')) GROUP BY owner`,
    `SELECT owner,'ataque',COUNT(*),0 FROM report WHERE ${mine} AND json_extract(data,'$.kind')='batalla' AND json_extract(data,'$.side')=0 GROUP BY owner`,
    `SELECT owner,'batalla',COUNT(*),0 FROM report WHERE ${mine} AND json_extract(data,'$.kind')='batalla' GROUP BY owner`,
    `SELECT owner,'victoria',COUNT(*),0 FROM report WHERE ${mine} AND json_extract(data,'$.kind')='batalla' AND json_extract(data,'$.won')=1 GROUP BY owner`,
  ]) {
    sql.exec(`INSERT OR IGNORE INTO hazana (owner,what,n,first) ${query}`);
  }
}

/** One more thing somebody did. */
export function deed(sql: SqlStorage, owner: string, what: string, at: number) {
  sql.exec(
    "INSERT INTO hazana (owner,what,n,first) VALUES (?,?,1,?) ON CONFLICT(owner,what) DO UPDATE SET n=n+1",
    owner,
    what,
    at
  );
}

/** Adds amounts of each of the goods to what moved in a day. */
export function weigh(
  sql: SqlStorage,
  day: string,
  what: "entra" | "gasta",
  goods: number[]
) {
  for (const [r, n] of goods.entries()) {
    if (n) {
      sql.exec(
        "INSERT INTO annal (day,what,n) VALUES (?1,?2,?3) ON CONFLICT(day,what) DO UPDATE SET n=n+?3",
        day,
        `${what}:${r}`,
        n
      );
    }
  }
}

/** The whole world in numbers, leaving some accounts out of them. Settlements are
 * counted as they were the last time something happened in them. */
export function census(rows: Rows, since: string, out: string[], now: number) {
  const apart = new Set(out);
  const deeds = new Map<string, Deeds>();
  for (const { first, n, owner, what } of rows<{
    first: number;
    n: number;
    owner: string;
    what: string;
  }>("SELECT * FROM hazana")) {
    const known = deeds.get(owner) ?? {};
    known[what] = [n, first];
    deeds.set(owner, known);
  }
  const people = new Map<string, Folk>(
    rows<{ faction: number; id: string }>(
      "SELECT id, json_extract(leader,'$.faction') AS faction FROM player"
    )
      .filter((p) => !apart.has(p.id))
      .map(({ faction, id }) => [
        id,
        {
          cities: 0,
          deeds: deeds.get(id) ?? {},
          faction,
          id,
          size: 0,
          towns: 0,
          troops: 0,
        },
      ])
  );
  const built = new Map<
    number,
    { sum: number; towns: number; works: number }
  >();
  const cells: [x: number, y: number, faction: number][] = [];
  const cities: [name: string, faction: number, x: number, y: number][] = [];
  for (const town of rows<Ground>("SELECT * FROM town")) {
    const chief = people.get(town.owner ?? "");
    if (town.city) {
      // One held by somebody left out counts as nobody's.
      cities.push([town.name, chief?.faction ?? -1, town.x, town.y]);
    }
    if (!chief) {
      continue;
    }
    chief.troops += count(town.troops);
    if (town.city) {
      chief.cities++;
      continue;
    }
    chief.towns++;
    chief.size += sum(town.levels);
    cells.push([town.x, town.y, chief.faction]);
    const seen = new Set<number>();
    for (const [work, level] of works(town)) {
      const known = built.get(work) ?? { sum: 0, towns: 0, works: 0 };
      known.sum += level;
      known.works++;
      known.towns += seen.has(work) ? 0 : 1;
      seen.add(work);
      built.set(work, known);
    }
  }
  const [{ day }] = rows<{ day: string | null }>(
    "SELECT MIN(day) AS day FROM annal WHERE what=?",
    START
  );
  return {
    annals: rows<{ day: string; n: number; what: string }>(
      "SELECT day, what, n FROM annal WHERE day>=? AND what<>? ORDER BY day",
      since,
      START
    ),
    at: now,
    built: [...built].map(([work, b]) => ({ work, ...b })),
    cells,
    cities,
    live: {
      battles: rows("SELECT 1 FROM battle WHERE since>0").length,
      droughts: rows(
        "SELECT 1 FROM happening WHERE kind='sequia' AND until>?",
        now
      ).length,
      marches: rows("SELECT 1 FROM march").length,
      offers: rows("SELECT 1 FROM happening WHERE kind='oferta'").length,
    },
    people: [...people.values()],
    since: day,
  };
}
export type Census = ReturnType<typeof census>;

/** What one caudillo has built, for the page of a player. `now` brings each
 * settlement up to this moment. */
export function sheet(
  rows: Rows,
  id: string,
  now: (town: Ground) => void = () => undefined
) {
  const [chief] = rows<{ faction: number; name: string; shield: number }>(
    "SELECT shield, json_extract(leader,'$.faction') AS faction, json_extract(leader,'$.first')||' '||json_extract(leader,'$.last') AS name FROM player WHERE id=?",
    id
  );
  return {
    chief: chief ?? null,
    towns: rows<Ground>("SELECT * FROM town WHERE owner=? ORDER BY id", id).map(
      (t) => {
        now(t);
        return {
          city: t.city > 0,
          folk: t.folk?.slice(0, 10) ?? [],
          name: t.name,
          people: t.people ?? 0,
          res: t.res.map(Math.floor),
          troops: t.troops,
          works: works(t),
          x: t.x,
          y: t.y,
        };
      }
    ),
  };
}
