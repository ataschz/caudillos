// Without a date, the revision has to be the game of today. The same world, the
// same orders and the same clock, once with the code of today and once with that
// of the revision, and what came out different.
//
//   node simulacion/igual.mjs                         a small invented world
//   node simulacion/igual.mjs --copia --parte 8       with the last copy
//   node simulacion/igual.mjs --despues HEAD          another commit
//   node simulacion/igual.mjs --con-fecha             what the date turns on
//
// Some caudillos play with the code of before, and all that they ask is written
// down with its hour. Then each code answers the same from the same world, as if
// it had been published that very moment. The dice do not depend on how many are
// thrown: see `still` in mundo.mjs.
//
// A small difference soon changes everything else, so it is done twice. In one
// go, which says whether it is the same game, and in stretches of a few hours
// that always begin from the world of today, which say where it comes from.
// Only totals come out.
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { RESULTS, ROOT, WORLDS } from "./carpetas.mjs";

const args = process.argv.slice(2);
const has = (name) => args.includes(`--${name}`);
const value = (name, other) => {
  const next = args[args.indexOf(`--${name}`) + 1];
  return has(name) && next && !next.startsWith("--") ? next : other;
};
const HOUR = 3_600_000;
// One of the two ------------------------------------------------------------

/** Every value of something, by its place in it. What goes in a list or by the
 * name of somebody has no place of its own. */
function spread(what, words, tell, at = "") {
  if (what && typeof what === "object") {
    const isList = Array.isArray(what),
      keys = Object.keys(what);
    if (!keys.length) return tell(at, isList ? "[]" : "{}");
    for (const k of keys)
      spread(
        what[k],
        words,
        tell,
        isList ? `${at}[]` : `${at}.${words.has(k) ? k : "*"}`,
      );
  } else tell(at, what);
}
const isNothing = (v) =>
  v === undefined ||
  v === null ||
  ["", "[]", "{}", "0", "false", 0, false].includes(v);

if (value("repetir")) {
  const { clock, REPO, stopwatch, throwers, world } =
    await import("./mundo.mjs");
  const { wordsOf } = await import("./sin-nombres.mjs");
  const base = value("repetir"),
    side = value("lado"),
    step = Number(value("tramo", 0)),
    words = wordsOf(),
    took = stopwatch();
  const [[from, end], ...asked] = readFileSync(`${base}.jsonl`, "utf8")
    .split("\n")
    .map((line) => JSON.parse(line));
  const faults = [],
    told = [];
  /** Asks the same from one hour to another, and leaves the world as it was at
   * each of `stops`. */
  async function play(start, file, stops, name) {
    const mine = `${base}-${side}.sqlite`;
    copyFileSync(file, mine);
    clock.now = start;
    const w = world({
      brisk: has("copia"),
      env: has("con-fecha")
        ? { DOMINIOS_REVISION: new Date(from).toISOString() }
        : {},
      file: mine,
    });
    await w.ask("caudillos");
    const look = async () => {
      const [t] = stops;
      await w.until(t);
      w.save();
      w.db.exec(`VACUUM INTO '${name((t - from) / HOUR)}'`);
      stops.shift();
    };
    const last = stops.at(-1);
    for (const [at, action, body] of asked) {
      if (at <= start || at > last) continue;
      while (stops[0] < at) await look();
      await w.until(at);
      const { data, status } = await w.ask(action, body);
      const seen = {};
      spread(data, words, (path, v) => {
        const s = (seen[path] ??= { hash: createHash("sha1"), n: 0, sum: 0 });
        s.n++;
        if (!isNothing(v)) s.full = true;
        if (typeof v === "number") s.sum += v;
        // Something empty more at the end of a list says nothing new.
        else if (!isNothing(v)) s.hash.update(`${v}|`);
      });
      told.push({
        error: status === 200 ? undefined : String(data.error),
        op: body.order?.op ?? action,
        seen: Object.fromEntries(
          Object.entries(seen).map(([k, { full, hash, n, sum }]) => [
            k,
            [n, sum, hash.digest("base64").slice(0, 8), Number(Boolean(full))],
          ]),
        ),
        status,
        t: at - from,
      });
    }
    while (stops.length) await look();
    faults.push(...w.faults.seen);
    return w;
  }
  /** Orders that the code of before did not know and this one already answers. */
  async function unheard(w) {
    const ops = (at) =>
      new Set(
        [
          ...readFileSync(`${at}/servidor/src/mundo.ts`, "utf8").matchAll(
            /^ {6}case "(\w+)":/gm,
          ),
        ].map((m) => m[1]),
      );
    const old = ops(value("viejo")),
      found = [];
    const [, , { seat }] = asked.find(([, , b]) => b.order);
    const [town] = w.all("SELECT id FROM town WHERE owner=?", seat.id);
    for (const op of ops(REPO)) {
      if (old.has(op)) continue;
      const order = { op, town: town?.id };
      const { data, status } = await w.ask("orden", { order, seat });
      if (!/página quedó vieja/.test(data.error ?? ""))
        found.push([op, status === 200 ? undefined : data.error]);
    }
    return found;
  }

  let news = [];
  if (step) {
    for (let h = 0; from + h * HOUR < end; h += step) {
      const file = h ? `${base}-antes-${h}.sqlite` : `${base}.sqlite`;
      const to = Math.min(from + (h + step) * HOUR, end);
      const w = await play(
        from + h * HOUR,
        file,
        [to],
        () => `${base}-${side}-tramo-${h}.sqlite`,
      );
      w.close();
    }
  } else {
    const all = (end - from) / HOUR,
      every = Number(value("cada"));
    const stops = Array.from({ length: Math.ceil(all / every) }, (_, n) =>
      Math.min(from + (n + 1) * every * HOUR, end),
    );
    const name = (h) => `${base}-${side}-${h}.sqlite`;
    const w = await play(from, `${base}.sqlite`, stops, name);
    if (value("viejo")) news = await unheard(w);
    w.close();
  }
  writeFileSync(
    `${base}-${side}-${step ? "tramos" : "todo"}.json`,
    JSON.stringify({
      dice: [...throwers],
      faults,
      news,
      seconds: Math.round(took() / 1000),
      told,
    }),
    { mode: 0o600 },
  );
  process.exit();
}

// Both, and what is different ------------------------------------------------

const { codeOf } = await import("./copia.mjs");
const { unnamed } = await import("./sin-nombres.mjs");
const run = promisify(execFile);
mkdirSync(WORLDS, { recursive: true, mode: 0o700 });
mkdirSync(RESULTS, { recursive: true, mode: 0o700 });
const before = value("antes", "origin/main"),
  after = value("despues", "origin/revision-general"),
  real = has("copia"),
  dated = has("con-fecha"),
  earlier = real ? 0 : Number(value("previos", 5)),
  days = Number(value("dias", real ? 2 : 3)),
  folder = mkdtempSync(join(WORLDS, "igual-")),
  base = join(folder, "mundo"),
  tool = (name) => fileURLToPath(new URL(`${name}.mjs`, import.meta.url));
const within = (code, name, ...more) =>
  run(process.execPath, ["--no-warnings", tool(name), ...more], {
    // Everything of its own: two of these at the same time do not meet.
    env: {
      ...process.env,
      DADOS: "quietos",
      MUNDOS: folder,
      REPO: code,
      RESULTADOS: folder,
    },
    maxBuffer: 1e9,
  });
process.on("exit", () => rmSync(folder, { force: true, recursive: true }));

await within(
  codeOf(before),
  "temporada",
  ...(real
    ? ["--copia", ...(value("copia") ? [value("copia")] : [])]
    : ["--vacio"]),
  ...["--antes", before, "--parte", value("parte", "1")],
  ...["--llegan", value("llegan", real ? "0" : "5")],
  ...["--dias", String(earlier + days), "--desde", String(earlier)],
  ...["--grabar", base, "--nombre", "igual"],
  ...["--semilla", value("semilla", "1")],
);
const every = Number(value("tramo", real ? 12 : 6));
const codeAt = (ref) => (ref === "." ? ROOT : codeOf(ref));
const both = async (...more) =>
  await Promise.all(
    [
      ["antes", before],
      ["despues", after],
    ].map(([side, ref]) =>
      within(
        codeAt(ref),
        "igual",
        ...["--repetir", base, "--lado", side, ...more],
        ...(side === "despues" ? ["--viejo", codeAt(before)] : []),
        ...(side === "despues" && dated ? ["--con-fecha"] : []),
        ...(real ? ["--copia"] : []),
      ),
    ),
  );
await both("--cada", String(every));
await both("--tramo", String(every));
const answers = (name) =>
  ["antes", "despues"].map((side) =>
    JSON.parse(readFileSync(`${base}-${side}-${name}.json`, "utf8")),
  );

/** What each thing of the world is for who plays. The first that fits. */
const MEANS = [
  [/^town\.(res|at)\b/, "Los recursos de los pueblos"],
  [/^town\.(troops|riders|rest|barred)\b/, "La tropa de los pueblos"],
  [/^town\.(levels|land|shops|dug)\b/, "Los niveles y negocios"],
  [/^town\.(people|hands|folk)\b/, "La gente"],
  [/^town\.herd\b/, "Los animales"],
  [/^march\.(arrive|start|back|until)\b/, "Cuánto tardan los viajes"],
  [/^march\b/, "Los viajes"],
  [/^job\.(done|each|start)\b/, "Cuánto tardan las obras y los reclutas"],
  [/^(job|mejora|lanza|espera|pieza)\b/, "Las obras y los reclutas"],
  [/^report\b/, "Los partes"],
  [/^(battle|herido|cuerpo)\b/, "Las batallas y los heridos"],
  [/^(happening|era)\b/, "Lo que pasa en el país"],
  [/^(post|peaje)\b/, "Los puestos"],
  [/^(convoy|casa|comercio)\b/, "El comercio"],
  [/^(known|mirada)\b/, "Lo que cada uno conoce"],
  [/^(player|score|punto)/, "Los caudillos y sus puntos"],
];
const TRIPS = "Los viajes tardan distinto";
/** What tells by itself where something comes from. */
const SIGNS = [
  ["town.x", "Los pueblos nuevos caen en otro lugar"],
  ["fate.at", "El próximo suceso de cada caudillo llega a otra hora"],
  ["town.levels[]", "Las obras terminan en otro momento"],
];
const meaning = (place) =>
  MEANS.find(([r]) => r.test(place))?.[1] ??
  `La tabla «${place.split(".")[0]}»`;
/** Two numbers that only differ because one was rounded at another moment. */
const near = (a, b) =>
  a === b ||
  (typeof a === "number" &&
    typeof b === "number" &&
    Math.abs(a - b) <= Math.max(1e-6, 1e-7 * Math.abs(a), a > 1e12 ? 2 : 0));

/** What changes the game, in one go and in stretches, and what does not. */
const whole = new Map(),
  parts = new Map(),
  form = new Map();
function put(into, title, place, hour, one) {
  if (!into.has(title)) into.set(title, new Map());
  const all = into.get(title);
  const d = all.get(place) ?? { hour, n: 0, now: 0, pairs: 0, was: 0 };
  d.n++;
  // The mean of some hours of the calendar says nothing.
  const isAmount = (v) => typeof v === "number" && Math.abs(v) < 1e10;
  if (isAmount(one?.[0]) && isAmount(one?.[1])) {
    d.was += one[0];
    d.now += one[1];
    d.pairs++;
  }
  all.set(place, d);
}

// The world itself.
const parsed = (v) => {
  if (typeof v !== "string" || !/^[[{]/.test(v)) return v;
  try {
    return JSON.parse(v);
  } catch {
    return v;
  }
};
const words = (await import("./sin-nombres.mjs")).wordsOf();
const kindOf = (r) =>
  typeof r.kind === "string" && words.has(r.kind) ? ` (${r.kind})` : "";
const totals = [];
function worlds(game, hour, name) {
  const [a, b] = ["antes", "despues"].map(
    (side) =>
      new DatabaseSync(`${base}-${side}-${name}.sqlite`, { readOnly: true }),
  );
  const shape = (db) =>
    new Map(
      db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
        )
        .all()
        .map(({ name }) => [
          name,
          db.prepare("SELECT * FROM pragma_table_info(?)").all(name),
        ]),
    );
  const [was, is] = [shape(a), shape(b)];
  for (const [table, columns] of is) {
    const rows = b.prepare(`SELECT * FROM "${table}"`).all();
    const past = was.get(table);
    if (!past) {
      if (rows.length)
        put(game, "Aparece algo que antes no existía", table, hour, [
          0,
          rows.length,
        ]);
      else put(form, "Tablas nuevas, vacías", table, hour);
      continue;
    }
    const keys = columns.filter((c) => c.pk).map((c) => c.name);
    const names = new Set(past.map((c) => c.name));
    /** Without a key a row is all that it said before, and which of those that
     * say the same. What a new column has is told on its own, below. */
    const byKey = (all) => {
      const met = new Map();
      return new Map(
        all.map((r) => {
          if (keys.length) return [r, keys.map((k) => r[k]).join("|")];
          const said = JSON.stringify([...names].map((name) => r[name]));
          const n = met.get(said) ?? 0;
          met.set(said, n + 1);
          return [r, `${said}#${n}`];
        }),
      );
    };
    const now = byKey(rows);
    const keyOf = (r) => now.get(r);
    const before = new Map(
      [...byKey(a.prepare(`SELECT * FROM "${table}"`).all())].map(([r, k]) => [
        k,
        r,
      ]),
    );
    // One row more moves the numbers of those after it. What says the same with
    // another number is the same.
    const twin = (r) =>
      JSON.stringify(
        past.map(({ name }) => (keys.includes(name) ? 0 : r[name])),
      );
    const same = new Map();
    if (keys.length === 1 && keys[0] === "id")
      for (const [k, r] of before) {
        const sign = twin(r);
        same.set(sign, [...(same.get(sign) ?? []), k]);
      }
    const rest = rows.filter((r) => {
      const found = same.get(twin(r));
      if (!found?.length) return true;
      const at = found.indexOf(keyOf(r));
      before.delete(found.splice(Math.max(at, 0), 1)[0]);
      return false;
    });
    for (const c of columns) {
      if (names.has(c.name)) continue;
      const usual = String(c.dflt_value ?? "").replace(/^'|'$/g, "");
      const full = rows.filter(
        (r) => !isNothing(r[c.name]) && String(r[c.name]) !== usual,
      );
      if (full.length)
        put(game, "Un dato nuevo ya tiene algo", `${table}.${c.name}`, hour, [
          0,
          full.length,
        ]);
      else put(form, "Columnas nuevas, vacías", `${table}.${c.name}`, hour);
    }
    for (const r of rest) {
      const old = before.get(keyOf(r));
      before.delete(keyOf(r));
      if (!old) {
        put(game, meaning(table), `${table}${kindOf(r)}: de más`, hour);
        continue;
      }
      for (const { name } of past) {
        if (near(old[name], r[name])) continue;
        const [x, y] = [new Map(), new Map()];
        for (const [v, into] of [
          [old[name], x],
          [r[name], y],
        ]) {
          const met = new Map();
          spread(parsed(v), words, (path, one) => {
            const k = met.get(path) ?? 0;
            met.set(path, k + 1);
            into.set(`${path}#${k}`, one);
          });
        }
        for (const k of new Set([...x.keys(), ...y.keys()])) {
          const [p, q] = [x.get(k), y.get(k)];
          if (near(p, q)) continue;
          const place = `${table}.${name}${k.replace(/#\d+$/, "")}`;
          if (!x.has(k) && isNothing(q))
            put(form, "Datos nuevos, vacíos", place, hour);
          else put(game, meaning(place), place, hour, [p, q]);
        }
      }
    }
    for (const r of before.values())
      put(game, meaning(table), `${table}${kindOf(r)}: de menos`, hour);
  }
  if (game === whole)
    for (const db of [a, b]) {
      const add = (query) =>
        db
          .prepare(query)
          .all()
          .reduce(
            (all, { v }) => all + JSON.parse(v).reduce((m, n) => m + n, 0),
            0,
          );
      const count = (table) =>
        db.prepare(`SELECT count(*) AS n FROM ${table}`).get().n;
      totals.push({
        "Recursos en los galpones": add("SELECT res AS v FROM town"),
        "Niveles de las obras": add("SELECT levels AS v FROM town"),
        "Tropa en los pueblos": add("SELECT troops AS v FROM town"),
        Viajes: count("march"),
        Partes: count("report"),
      });
    }
  a.close();
  b.close();
}
worlds(whole, days * 24, days * 24);
for (let h = 0; h < days * 24; h += every) worlds(parts, h, `tramo-${h}`);

// What each one was told.
const mask = unnamed(
  (() => {
    const db = new DatabaseSync(`${base}.sqlite`, { readOnly: true });
    const all = ["SELECT user AS n FROM player", "SELECT name AS n FROM town"];
    const names = all.flatMap((q) =>
      db
        .prepare(q)
        .all()
        .map((r) => r.n),
    );
    db.close();
    return names;
  })(),
);
const plain = (text) =>
  mask(`x: ${text}`).slice(3).replace(/\d+/g, "N").slice(0, 110);
function answered(game, [old, young]) {
  old.told.forEach((x, n) => listen(game, x, young.told[n]));
}
function listen(game, x, y) {
  const hour = Math.floor(x.t / HOUR);
  if (x.status !== y.status || x.error !== y.error) {
    const told = (o) => (o.status === 200 ? "se podía" : plain(o.error));
    put(
      game,
      "Una orden se contesta distinto",
      `${x.op}: ${told(x)} → ${told(y).replace("se podía", "se puede")}`,
      hour,
    );
    return;
  }
  // The same journeys, and when they get there.
  const ways = [x, y].map(({ seen }) =>
    [".marches[].depart", ".marches[].arrive"].map((k) => seen[k] ?? [0, 0]),
  );
  const [[left, came], [went, comes]] = ways;
  if (left[0] && left[0] === went[0] && near(left[1], went[1])) {
    const [a, b] = [came, comes].map((c) => (c[1] - left[1]) / left[0] / HOUR);
    if (Math.abs(a - b) > 1e-3)
      put(game, TRIPS, "horas de cada viaje", hour, [a, b]);
  }
  for (const k of new Set([...Object.keys(x.seen), ...Object.keys(y.seen)])) {
    const [p, q] = [x.seen[k], y.seen[k]];
    // The number of a row is only its name.
    if (/\.id$/.test(k)) continue;
    if (!p) {
      // New is what the code of before never said, and not a list that was empty.
      if (known.has(k)) put(game, "La página recibe otra cosa", k, hour);
      else if (q[3])
        put(game, "La página recibe un dato nuevo que ya tiene algo", k, hour);
      else put(form, "Campos nuevos en la respuesta, vacíos", k, hour);
    } else if (!q) put(game, "La página recibe otra cosa", k, hour);
    else if (
      p[2] !== q[2] ||
      Math.abs(p[1] - q[1]) > 1e-6 * Math.max(1, Math.abs(p[1]))
    )
      put(game, "La página recibe otra cosa", k, hour, [
        p[1] / p[0],
        q[1] / p[0],
      ]);
    else if (p[0] !== q[0])
      put(form, "Listas más largas en la respuesta, con ceros", k, hour);
  }
}
const [one, two] = [answers("todo"), answers("tramos")];
const known = new Set(
  [...one[0].told, ...two[0].told].flatMap(({ seen }) => Object.keys(seen)),
);
answered(whole, one);
answered(parts, two);
const sent = one[0].told.length;
for (const [op, why] of one[1].news)
  // That it says why not yet is fine: nobody can do it.
  put(
    /^Todavía no/.test(why ?? "") ? form : parts,
    /^Todavía no/.test(why ?? "")
      ? "Órdenes nuevas que dicen que todavía no"
      : "Una orden nueva ya contesta",
    `${op}: ${why ? plain(why) : "se puede"}`,
    days * 24,
  );

// The report -----------------------------------------------------------------

const show = (n) =>
  n.toLocaleString("es-AR", {
    maximumFractionDigits: Math.abs(n) < 10 ? 3 : 0,
  });
const faults = [one, two].flatMap(([old, young]) =>
  young.faults.filter(([k]) => !old.faults.some(([other]) => other === k)),
);
const top = Number(value("lista", 8));
const list = (all) =>
  [...all]
    .map(([title, places]) => ({
      n: Math.max(...[...places.values()].map((d) => d.n)),
      places: [...places].sort(([, a], [, b]) => b.n - a.n),
      title,
    }))
    .sort((a, b) => b.n - a.n);
const isSame = !(whole.size || parts.size || faults.length);
const lines = [
  dated
    ? "# Con fecha, ¿qué cambia del juego de hoy?"
    : "# Sin fecha, ¿es el juego de hoy?",
  "",
  `\`${before}\` contra \`${after}\` ${dated ? "con" : "sin"} fecha: ${real ? "la copia" : "un mundo inventado"}, ${days} días, ${sent} pedidos iguales a la misma hora.`,
  "",
  isSame
    ? "**Es igual.** No hay ninguna diferencia que cambie el juego."
    : `**No es igual.** Hay ${parts.size} clases de diferencias que cambian el juego.`,
  "",
  `| Al final | Antes | ${dated ? "Con" : "Sin"} fecha |`,
  "| --- | ---: | ---: |",
  ...Object.keys(totals[0]).map(
    (k) => `| ${k} | ${show(totals[0][k])} | ${show(totals[1][k])} |`,
  ),
  "",
];
/** What is usually behind the rest, in words, and where it shows. */
function causes() {
  const at = (title, place) => parts.get(title)?.get(place);
  const means = (d) => [d.was / d.pairs, d.now / d.pairs];
  const found = [];
  const say = (what, how, where) =>
    found.push(`| ${what} | ${how} | ${where} |`);
  const made = at("La página recibe otra cosa", ".towns[].rates[]");
  if (made) {
    const [a, b] = means(made);
    const part = show(Math.abs(100 * (b / a - 1)));
    say(
      "La producción de los pueblos cambió",
      `${show(a)} → ${show(b)} por hora y recurso (${part} % ${b > a ? "más" : "menos"})`,
      `${made.n} respuestas`,
    );
  }
  const way = at(TRIPS, "horas de cada viaje");
  if (way) {
    const [a, b] = means(way);
    say(
      `Los viajes tardan ${b > a ? "más" : "menos"}`,
      `${show(a)} → ${show(b)} horas, entre los que cambian`,
      `${way.n} respuestas`,
    );
  }
  for (const [title, places] of parts)
    for (const [place, d] of places) {
      const sign = SIGNS.find(([where]) => where === place)?.[1];
      if (sign) say(sign, `\`${place}\``, `${d.n} veces`);
      if (title === "Un dato nuevo ya tiene algo") {
        const name = {
          "town.grand": "Hay obras mayores hechas",
          "town.mood": "La lealtad ya corre",
          "town.wares": "Hay géneros en los pueblos",
        }[place];
        say(
          name ?? "Un dato nuevo ya tiene algo",
          `\`${place}\``,
          `${d.n} tramos`,
        );
      } else if (title === "Aparece algo que antes no existía")
        say("Una tabla nueva ya tiene filas", `\`${place}\``, `${d.n} tramos`);
      else if (title === "Una orden nueva ya contesta")
        say("Una orden nueva ya contesta", place, "probada al final");
    }
  const events = [...(parts.get("Lo que pasa en el país") ?? [])].flatMap(
    ([place, d]) => {
      const [, kind, more] = /^happening \((\w+)\): (.*)/.exec(place) ?? [];
      return kind ? [[kind, `${kind} ${d.n} ${more}`]] : [];
    },
  );
  if (events.length)
    say(
      "Pasan otras cosas en el país",
      events.map(([, text]) => text).join(", "),
      "en todos los tramos",
    );
  return found;
}
const why = causes();
if (why.length)
  lines.push(
    "## De dónde sale",
    "",
    "| Causa | Cuánto | Dónde se vio |",
    "| --- | --- | --- |",
    ...why,
    "",
    "Con la producción o la hora de llegada cambiadas, cambian también la gente, las batallas y los partes. Lo que no tenga causa acá arriba hay que mirarlo abajo.",
    "",
  );
if (parts.size) {
  lines.push(
    "## Lo que cambia el juego",
    "",
    `Cada ${every} horas la rama vuelve a empezar desde el mundo de antes, así que esto es lo que pasa enseguida y no lo que arrastra.`,
    "",
  );
  for (const { places, title } of list(parts)) {
    lines.push(`### ${title}`, "");
    for (const [place, d] of places.slice(0, top))
      lines.push(
        `- ${title.startsWith("Una orden") ? place : `\`${place}\``}: ${d.n} ${d.n === 1 ? "vez" : "veces"}${d.pairs ? `, en promedio ${show(d.was / d.pairs)} → ${show(d.now / d.pairs)}` : ""}`,
      );
    if (places.length > top) lines.push(`- y ${places.length - top} más`);
    lines.push("");
  }
}
const late = [...whole.keys()].filter((k) => !parts.has(k));
if (late.length)
  lines.push(
    "## Lo que solo se nota con el tiempo",
    "",
    ...list(new Map(late.map((k) => [k, whole.get(k)]))).map(
      ({ places, title }) =>
        `- ${title}: ${places
          .slice(0, top)
          .map(([p]) => `\`${p}\``)
          .join(", ")}`,
    ),
    "",
  );
if (faults.length)
  lines.push(
    "## Errores nuevos del servidor",
    "",
    ...faults.map(([k, n]) => `- ${k} ×${n}`),
    "",
  );
if (form.size) {
  lines.push("## Solo la forma del dato", "");
  for (const { places, title } of list(form))
    lines.push(
      `- ${title}: ${places
        .slice(0, 40)
        .map(([p]) => `\`${p}\``)
        .join(
          ", ",
        )}${places.length > 40 ? ` y ${places.length - 40} más` : ""}`,
    );
  lines.push("");
}
const lonely = [
  [one[0], one[1], before],
  [one[1], one[0], after],
].flatMap(([mine, other, ref]) =>
  mine.dice
    .filter((who) => who && !other.dice.includes(who))
    .map((who) => `- \`${who}\`, solo en \`${ref}\``),
);
if (lonely.length)
  lines.push(
    "## Sorteos sin par",
    "",
    "Los tira una función que en el otro código no está, no se llamó o tiene otro nombre. No se pueden emparejar: lo que dependa de ellos puede salir distinto aunque la regla sea la misma.",
    "",
    ...lonely,
    "",
  );
const used = new Map();
for (const { op, status } of one[0].told) {
  const d = used.get(op) ?? [0, 0];
  d[status === 200 ? 0 : 1]++;
  used.set(op, d);
}
lines.push(
  "## Órdenes que se compararon",
  "",
  [...used]
    .sort(([, a], [, b]) => b[0] - a[0])
    .map(([op, [good, bad]]) => `${op} ${good}${bad ? ` (y ${bad} no)` : ""}`)
    .join(", "),
  "",
  "## Lo que no se compara",
  "",
  "- **Las batallas y los duelos en vivo**: van turno a turno con el reloj de la máquina, no con el del mundo. Sí se compara cómo se resuelven solos.",
  "- **El número de cada fila** en las respuestas: una fila de más corre a todas las que siguen, sin cambiar lo que dicen.",
  "- **La página**: acá solo contesta el servidor.",
  "",
);
console.log(lines.join("\n"));
process.exit(isSame ? 0 : 1);
