import type { SqlStorage, SqlStorageValue } from "@cloudflare/workers-types";
import { ARMY, FIRST_UNIT, NAMED } from "../../reglas/unidades.js";
import { rule } from "./motor";
import { HAS_LOOSE } from "./salud";

// The way back from the units. The code from before them reads an army as a
// list to add up, and would count everybody of a unit twice. This leaves a world
// as that code expects it: nobody is lost, and each one becomes a common soldier
// of their arm. Nobody can ask for it in the game. It is turned on by hand, and
// only while the revision has no date, see «Volver atrás» in docs/unidades.md.

/** What DOMINIOS_VOLVER says to ask for it. */
const WORD = "unidades";
/** What those of an army are called, wherever one is written. */
const LISTS = new Set(
  "apart away back crowd foe foeLeft gone left party sent starved troops".split(
    " "
  )
);
/** Soldiers, and no carts nor guns. That code puts some of these lists one after
 * another, as they are, so they must not be any longer. */
const MEN = 3;
const SHORT = new Set(["aids", "apart", "foe", "foeLeft"]);
/** Where armies are kept, and how long that code writes each one: whole lists, and
 * others inside of something else. */
const ARMIES = [
  ["town", "troops", FIRST_UNIT],
  ["march", "troops", FIRST_UNIT],
  ["post", "troops", MEN],
  ["auxilio", "troops", MEN],
  ["battle", "troops", FIRST_UNIT],
  ["battle", "foe", MEN],
  ["herido", "troops", MEN],
  ["escolta", "troops", MEN],
  ["campamento", "troops", FIRST_UNIT],
] as const;
const INSIDE = [
  ["march", "trip"],
  ["battle", "trip"],
  ["report", "data"],
  ["campamento", "trip"],
];

export interface Way {
  DOMINIOS_REVISION?: string;
  DOMINIOS_VOLVER?: string;
}
/** With a date there would be more of them the minute after. */
export const isAsked = (env: Way) =>
  env.DOMINIOS_VOLVER === WORD && !env.DOMINIOS_REVISION;

/** The same without the units of any army that is inside. */
function bare(value: unknown, key = "", size = FIRST_UNIT): unknown {
  if (Array.isArray(value)) {
    return value.length === ARMY && LISTS.has(key)
      ? value.slice(0, size)
      : value.map((v) => bare(v, "", size));
  }
  if (!value || typeof value !== "object") {
    return value;
  }
  return Object.fromEntries(
    Object.entries(value).flatMap(([k, v]) =>
      // A battle goes on with the only rules that the other code has.
      k === "era" ? [] : [[k, bare(v, k, SHORT.has(k) ? MEN : size)]]
    )
  );
}

/** Takes the units out of everything a world keeps, and says what it changed.
 * Once there are none it finds nothing to do. */
export function plain(sql: SqlStorage) {
  const changed: Record<string, number> = {};
  const edit = (what: string, query: string, ...values: SqlStorageValue[]) => {
    sql.exec(query, ...values);
    const [{ n }] = sql.exec<{ n: number }>("SELECT changes() AS n").toArray();
    if (n) {
      changed[what] = (changed[what] ?? 0) + n;
    }
  };
  for (const [table, column, size] of ARMIES) {
    edit(
      table,
      `UPDATE ${table} SET ${column}=(SELECT json_group_array(value) FROM
       (SELECT value FROM json_each(${table}.${column}) WHERE key<${size} ORDER BY key))
       WHERE json_array_length(${column})=${ARMY}`
    );
  }
  for (const [table, column] of INSIDE) {
    for (const row of sql
      .exec<{ id: string | number; text: string }>(
        `SELECT id, ${column} AS text FROM ${table}`
      )
      .toArray()) {
      const text = JSON.stringify(bare(JSON.parse(row.text)));
      if (text !== row.text) {
        edit(table, `UPDATE ${table} SET ${column}=? WHERE id=?`, text, row.id);
      }
    }
  }
  for (let unit = NAMED; unit < NAMED + ARMY - FIRST_UNIT; unit++) {
    edit(
      "job",
      "UPDATE job SET what=? WHERE kind='tropa' AND what=?",
      rule(670, unit),
      unit
    );
  }
  // Whoever had scattered gets a bed: the other code knows of no one else.
  if (sql.exec(HAS_LOOSE).toArray().length) {
    edit("herido", "UPDATE herido SET loose=0 WHERE loose=1");
  }
  return changed;
}
