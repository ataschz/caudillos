// The world of the server as it is written, in this process, with a clock that
// only moves when it is told to. Nothing here goes out to the network.
//
// The world sleeps until its next alarm, so a day with nobody in it takes as
// long as what happens in it. `until` wakes it up each time, like Cloudflare.
import { registerHooks, createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { ROOT } from "./carpetas.mjs";

/** The code that is tried. Another folder to compare two versions. */
export const REPO = process.env.REPO
  ? `${process.env.REPO.replace(/\/$/, "")}/`
  : ROOT;
const server = createRequire(`${REPO}servidor/package.json`);
const { transformSync } = createRequire(server.resolve("wrangler"))("esbuild");

const text = (source) => ({
  shortCircuit: true,
  url: `data:text/javascript,${encodeURIComponent(source)}`,
});
const read = (path, then) =>
  text(
    `import {readFileSync} from "node:fs"; export default ${then(`readFileSync(${JSON.stringify(path)})`)}`,
  );
registerHooks({
  resolve(name, context, next) {
    const path = () =>
      decodeURIComponent(
        new URL(name.split("?")[0], context.parentURL).pathname,
      );
    if (name.endsWith(".wasm?url&inline"))
      return read(
        path(),
        (file) => `"data:application/wasm;base64,"+${file}.toString("base64")`,
      );
    if (name.endsWith(".wasm"))
      return read(path(), (file) => `new WebAssembly.Module(${file})`);
    return name.startsWith(".") &&
      context.parentURL?.endsWith(".ts") &&
      !/\.(js|ts)$/.test(name)
      ? next(`${name}.ts`, context)
      : next(name, context);
  },
  // Node does not take every name that TypeScript does.
  load(url, context, next) {
    if (!(url.startsWith("file:") && url.endsWith(".ts")))
      return next(url, context);
    let source = readFileSync(new URL(url), "utf8");
    // Somebody tries other numbers, without touching the rules: see obras.mjs.
    if (globalThis.__regla && url.endsWith("/servidor/src/motor.ts"))
      source = `${source.replace("export function rule(", "function written(")}
export const rule = (op: number, a = 0, b = 0, c = 0, d = 0, e = 0): number =>
  globalThis.__regla(op, written(op, a, b, c, d, e), a, b, c, d, e);`;
    const { code } = transformSync(source, { loader: "ts", target: "es2022" });
    return { format: "module", shortCircuit: true, source: code };
  },
});

export const HOUR = 3_600_000,
  DAY = 24 * HOUR;
const Real = Date;
export const clock = { now: Real.now() };
globalThis.Date = class extends Real {
  constructor(...when) {
    super(...(when.length ? when : [clock.now]));
  }
  static now() {
    return clock.now;
  }
};
/** How long something takes here, in real milliseconds. */
export const stopwatch = () => {
  const from = performance.now();
  return () => performance.now() - from;
};
/** The same numbers every time, so that two runs can be compared. */
export function seed(n) {
  let s = (n * 7919 + 11) % 2147483647;
  const next = () => (s = (s * 48271) % 2147483647) / 2147483647;
  for (let k = 0; k < 9; k++) next();
  return next;
}

/** Dice that say the same to two versions of the code. With the others, a single
 * one thrown more in one of them changes all that come after. Here each one
 * depends on the hour, on the function that throws it and on how many it threw
 * before at that moment. */
/** Functions that throw the same one and changed their name on the way, so that
 * moving code is not taken for changing the game: the old name of each. */
const RENAMED = { "Storms.land": "Mundo.pass" };
/** Which functions threw them. */
export const throwers = new Set();
function still(n) {
  let at = 0,
    thrown = new Map();
  return () => {
    if (at !== clock.now) [at, thrown] = [clock.now, new Map()];
    const from = /at (?:async )?([^\s(]+) \(file:\S*\/servidor\/src\//.exec(
      new Error("de dónde").stack,
    );
    const who = RENAMED[from?.[1]] ?? from?.[1] ?? "";
    throwers.add(who);
    const times = (thrown.get(who) ?? 0) + 1;
    thrown.set(who, times);
    let h = 2166136261 ^ n;
    for (const c of `${at}|${who}|${times}`)
      h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
}

/** What the world answers, without turning it into text and back: half a million
 * orders notice. Nobody here writes on what they are told. */
globalThis.Response = class {
  static json(data, { status = 200 } = {}) {
    return { status, json: async () => data };
  }
};
globalThis.crypto.randomUUID = () =>
  "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () =>
    Math.floor(Math.random() * 16).toString(16),
  );

// The chance of the cities is drawn once, when a world begins.
globalThis.crypto.getRandomValues = (list) =>
  list.map(() => Math.floor(Math.random() * 2 ** (8 * list.BYTES_PER_ELEMENT)));

const from = (file) => import(new URL(file, `file://${REPO}`));
globalThis.__PAGE__ = "";
const { Mundo } = await from("servidor/src/mundo.ts");
export const { rule } = await from("servidor/src/motor.ts");
export const { PLACES, workAt, OUTER, LOTS } = await from("reglas/lugares.js");
export const { STALLS, TRADES } = await from("reglas/negocios.js");
/** The other lot that has the great works of all of its kind, or -1. The code of
 * before raised each on its own, or none. */
export const masterOf = await from("reglas/mayores.js").then(
  (m) => m.masterOf ?? (() => -1),
  () => () => -1,
);
const { MAIN, seasons } = await from("servidor/src/mundos.ts");
/** In which province a place is. */
export const province = (x, y) => rule(13, x, y) % 32;

/** The accounts live in another database, which is not here. It answers that
 * there is nothing, and remembers what the server complains about. */
function nowhere(faults) {
  const statement = (sql, values = []) => ({
    bind: (...v) => statement(sql, v),
    async run() {
      if (/INTO fault/i.test(sql)) faults.add(String(values[1] ?? values[0]));
      return { results: [], meta: {} };
    },
    all: async () => ({ results: [], meta: {} }),
    first: async () => null,
    raw: async () => [],
  });
  return {
    prepare: (sql) => statement(sql),
    batch: async (all) => await Promise.all(all.map((s) => s.run())),
    exec: async () => ({}),
  };
}

/** SQLite in Node compiles some queries again each time that they get values,
 * and that takes longer than answering them. It does not when the value comes
 * from a query of its own, which says the same. */
function lasting(query) {
  const from = /^\s*SELECT/i.test(query)
    ? 0
    : /^\s*(UPDATE|DELETE)/i.test(query)
      ? query.search(/\bWHERE\b/i)
      : -1;
  if (from < 0) return query;
  const put = (found) => (found.startsWith("?") ? `(SELECT ${found})` : found);
  return (
    query.slice(0, from) + query.slice(from).replace(/'[^']*'|\?\d*/g, put)
  );
}

/** Where something broke, without what it was about: no names and no numbers
 * of anybody. */
const where = (cause) =>
  `${cause?.name}: ${String(cause?.message)
    .replace(/["'`][^"'`]*["'`]/g, "…")
    .replace(
      /\d+/g,
      "N",
    )} (${(cause?.stack ?? "").match(/([\w-]+\.(?:ts|mjs|js|wasm)[^\s)]*)/)?.[1]?.replace(/^.*\//, "") ?? "?"})`;

class Faults {
  seen = new Map();
  total = 0;
  add(what) {
    this.total++;
    this.seen.set(what, (this.seen.get(what) ?? 0) + 1);
  }
}

/** A world. `file` keeps it on disk; `start` is when its season began. `brisk`
 * is for long simulations: the picture of the whole country that the server
 * makes once a minute lasts ten, what an army saw is worked out every half hour
 * and there are more indexes. */
export function world({
  brisk,
  file = ":memory:",
  env = {},
  random = 1,
  start,
} = {}) {
  Math.random = process.env.DADOS === "quietos" ? still(random) : seed(random);
  const db = new DatabaseSync(file),
    ready = new Map(),
    faults = new Faults(),
    waiting = new Set();
  // Nobody reads it at the same time, and what is lost is made again.
  db.exec(
    "PRAGMA synchronous=OFF; PRAGMA journal_mode=MEMORY; PRAGMA locking_mode=EXCLUSIVE; PRAGMA cache_size=-200000; PRAGMA temp_store=MEMORY",
  );
  db.function("ahora", () => clock.now);
  const fix = (v) =>
    typeof v === "boolean" ? Number(v) : v === undefined ? null : v;
  const cursor = (list) => ({
    toArray: () => list,
    one: () => list[0],
    rowsRead: list.length,
    rowsWritten: 0,
    [Symbol.iterator]: () => list[Symbol.iterator](),
  });
  // The server asks for the same rows again and again. They are kept until
  // something is written in that table. Each one gets a copy, which it changes.
  const fresh = new Map(),
    kinds = new Map();
  const tablesOf = (query) => {
    let found = kinds.get(query);
    if (!found) {
      const names = (word) =>
        [...query.matchAll(new RegExp(`\\b(?:${word})\\s+(\\w+)`, "gi"))].map(
          (m) => m[1].toLowerCase(),
        );
      const reads = /^\s*(SELECT|WITH)/i.test(query);
      found = {
        // Only what is plainly a list of tables: the rest is always asked.
        // The columns of a table change with an ALTER of it, not of these.
        keep:
          reads &&
          !/json_each|pragma_|random\(|\bFROM\s*\(|ahora\(/i.test(query),
        names: names(
          reads ? "FROM|JOIN" : "INTO|UPDATE|FROM|TABLE|EXISTS|INDEX",
        ),
        reads,
        returns: reads || /^\s*PRAGMA/i.test(query) || /RETURNING/i.test(query),
      };
      kinds.set(query, found);
    }
    return found;
  };
  const copyOf = (rows) => rows.map((row) => ({ ...row }));
  const sql = {
    exec(query, ...values) {
      if (
        !values.length &&
        query.split(";").filter((s) => s.trim()).length > 1
      ) {
        db.exec(query);
        fresh.clear();
        return cursor([]);
      }
      const { keep, names, reads, returns } = tablesOf(query);
      const key = keep ? `${query}|${values.join("|")}` : "";
      if (keep) {
        const known = fresh.get(names[0])?.get(key);
        if (known) return cursor(copyOf(known));
      } else if (!reads) for (const name of names) fresh.delete(name);
      let statement = ready.get(query);
      if (!statement) {
        statement = db.prepare(lasting(query));
        if (!/^\s*(ALTER|CREATE|DROP)/i.test(query))
          ready.set(query, statement);
      }
      const given = values.map(fix);
      if (returns) {
        const rows = statement.all(...given);
        // With two tables, either of them could change. And a long list takes
        // as long to copy as to read.
        if (!keep || names.length !== 1 || rows.length > 9) return cursor(rows);
        if (!fresh.has(names[0])) fresh.set(names[0], new Map());
        fresh.get(names[0]).set(key, rows);
        return cursor(copyOf(rows));
      }
      statement.run(...given);
      return cursor([]);
    },
  };
  let alarm = null,
    depth = 0;
  const storage = {
    sql,
    // Writing to the disk each time takes as long as the order itself. So there
    // is a long transaction, and each order only marks where to go back to.
    transactionSync(work) {
      if (depth) return work();
      if (!db.isTransaction) db.exec("BEGIN");
      depth++;
      db.exec("SAVEPOINT orden");
      try {
        const result = work();
        db.exec("RELEASE orden");
        return result;
      } catch (cause) {
        db.exec("ROLLBACK TO orden; RELEASE orden");
        fresh.clear();
        throw cause;
      } finally {
        depth--;
      }
    },
    getAlarm: async () => alarm,
    setAlarm: async (t) => void (alarm = Number(t)),
    deleteAlarm: async () => void (alarm = null),
  };
  const idOf = (name) => ({ name, equals: (other) => other.name === name });
  const bindings = {
    // Nothing leaves this machine: neither notices for the phones nor mail.
    DOMINIOS_DB: nowhere(faults),
    DOMINIOS_MUNDO: { idFromName: idOf },
    DOMINIOS_DOBLE: "",
    ...(start && { DOMINIOS_MAYO: String(start) }),
    ...env,
  };
  const realm = seasons(bindings, clock.now)
    .flat()
    .findLast((r) => r.id === MAIN);
  const mundo = new Mundo(
    {
      id: idOf(realm.store),
      storage,
      waitUntil(work) {
        const done = Promise.resolve(work)
          .catch((cause) => faults.add(where(cause)))
          .finally(() => waiting.delete(done));
        waiting.add(done);
      },
    },
    bindings,
  );
  if (brisk && typeof mundo.atlas === "function") {
    const { atlas } = mundo;
    let kept,
      made = Number.NEGATIVE_INFINITY;
    // These say the same rows, sooner.
    db.exec(`CREATE INDEX IF NOT EXISTS brisk_report ON report (owner, data->>'kind', data->>'group', data->>'id');
      CREATE INDEX IF NOT EXISTS brisk_job ON job (town, kind)`);
    mundo.atlas = (now) => {
      if (now - made < 10 * 60_000) return kept;
      mundo.picture = undefined;
      made = now;
      kept = atlas.call(mundo, now);
      return kept;
    };
    // What a column saw is worked out each time that its owner looks. Here only
    // now and then, and always when it arrives.
    const { recount, view } = mundo;
    const counted = new Map();
    let looking = false;
    mundo.view = (...given) => {
      looking = true;
      try {
        return view.apply(mundo, given);
      } finally {
        looking = false;
      }
    };
    mundo.recount = (march, now) => {
      if (looking && now - (counted.get(march.id) ?? 0) < 30 * 60_000) return;
      if (counted.size > 2000) counted.clear();
      counted.set(march.id, now);
      recount.call(mundo, march, now);
    };
  }
  const busy = new Map();
  let wakes = 0,
    asked = 0,
    heard;
  const count = (what, ms) => {
    const b = busy.get(what) ?? { n: 0, ms: 0, most: 0 };
    b.n++;
    b.ms += ms;
    b.most = Math.max(b.most, ms);
    busy.set(what, b);
  };
  async function ask(action, body = {}) {
    asked++;
    heard?.(action, body);
    const took = stopwatch();
    try {
      const answer = await mundo.fetch({
        url: `https://mundo/${action}`,
        json: async () => body,
      });
      return { status: answer.status, data: await answer.json() };
    } catch (cause) {
      faults.add(`${body.order?.op ?? action} | ${where(cause)}`);
      return { status: 500, data: { error: "El servidor falló." } };
    } finally {
      count(body.order?.op ?? action, took());
    }
  }
  /** Lets the time go by, waking the world up whenever it asked for it. What
   * fails is tried again, as Cloudflare does, and not forever. */
  async function until(t) {
    let failed = 0;
    while (alarm !== null && alarm <= t) {
      clock.now = Math.max(clock.now, alarm);
      wakes++;
      const was = alarm;
      alarm = null;
      const took = stopwatch();
      try {
        await mundo.alarm();
        failed = 0;
      } catch (cause) {
        faults.add(`reloj | ${where(cause)}`);
        if (++failed > 6)
          throw new Error(`El mundo quedó trabado: ${where(cause)}`, { cause });
        alarm = Math.max(was, clock.now) + 2000 * 2 ** failed;
      }
      count("(reloj)", took());
      if (alarm !== null && alarm <= clock.now) alarm = clock.now + 50;
    }
    clock.now = Math.max(clock.now, t);
    await Promise.all(waiting);
  }
  /** Leaves everything written in the file. */
  function save() {
    if (db.isTransaction) db.exec("COMMIT");
  }
  function close() {
    save();
    db.close();
  }
  const all = (query, ...values) =>
    db
      .prepare(query)
      .all(...values)
      .map((row) => ({ ...row }));
  return {
    all,
    ask,
    bindings,
    busy,
    close,
    db,
    faults,
    mundo,
    save,
    until,
    /** Takes some caudillos out of the country, as if they had never come. The
     * server does it one by one and looks each time for whoever remembers
     * them, which takes long for hundreds. */
    async without(people) {
      const { oblivion } = mundo;
      mundo.oblivion = () => undefined;
      for (const { id } of people) await ask("olvidar", { id });
      mundo.oblivion = oblivion;
      const names = new Set(people.map((p) => p.user));
      const keep = db.prepare("UPDATE known SET data=? WHERE owner=?");
      for (const { data, owner } of all("SELECT * FROM known")) {
        const mind = JSON.parse(data);
        for (const [cell, { what }] of Object.entries(mind.towns))
          if (names.has(what[6])) delete mind.towns[cell];
        keep.run(JSON.stringify(mind), owner);
      }
      mundo.forgetAll();
    },
    /** What an order of somebody does, as if it came from the page. */
    seat(id, caudillo, user = id) {
      const seat = { id, user, caudillo };
      return (op, rest = {}) =>
        ask("orden", { order: { op, minas: true, ...rest }, seat });
    },
    /** Somebody writes down all that is asked: see igual.mjs. */
    listen(then) {
      heard = then;
    },
    get asked() {
      return asked;
    },
    get wakes() {
      return wakes;
    },
    get next() {
      return alarm;
    },
  };
}
