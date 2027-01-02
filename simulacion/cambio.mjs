// Rehearses the day of the change: a world as it is today, opened by the code
// of the revision. It says what stays as it was and what breaks.
//
//   node simulacion/cambio.mjs                     with the last copy
//   node simulacion/cambio.mjs --copia <file>      with another one
//   node simulacion/cambio.mjs --antes origin/main  the code that made it
//
// The revision begins with the copy. With --horas 76 the three days that everybody
// has to get ready are over too, and a faction is not a shield any more.
//
// With --sin-fecha the revision has no date yet: nothing new should work, and it
// says what does.
//
// The same copy also goes on with the code of before, to tell what the change
// does from what would have happened anyway. Only totals come out.
import { execFile } from "node:child_process";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { WORLDS } from "./carpetas.mjs";
import { codeOf, lastCopy, readCopy, settle } from "./copia.mjs";

const args = process.argv.slice(2);
const value = (name, other) =>
  args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : other;
const before = value("antes", "origin/main"),
  hours = Number(value("horas", 48)),
  alone = args.includes("--solo"),
  dateless = args.includes("--sin-fecha"),
  path = lastCopy(value("copia")),
  file = join(
    WORLDS,
    `cambio-${alone ? "antes" : "despues"}-${process.pid}.sqlite`,
  );

// The code of before, in another process, with its own copy and at the same time.
const other = alone
  ? undefined
  : new Promise((done, fail) => {
      execFile(
        process.execPath,
        [
          "--no-warnings",
          fileURLToPath(import.meta.url),
          "--solo",
          "--copia",
          path,
          "--antes",
          before,
          "--horas",
          String(hours),
        ],
        { env: { ...process.env, REPO: codeOf(before) }, maxBuffer: 1e8 },
        (cause, text) =>
          cause && !text ? fail(cause) : done(JSON.parse(text)),
      );
    });

const { clock, HOUR, rule, stopwatch, world } = await import("./mundo.mjs");
const { plain } = await import("./jugadores.mjs");
const { unnamed } = await import("./sin-nombres.mjs");
const copy = readCopy(path),
  took = stopwatch(),
  checks = [];
const check = (what, good, more = "") =>
  checks.push({ good: Boolean(good), more: String(more), what });
const strange = settle(copy, file, before);
check(
  "La copia entra entera en las tablas de antes",
  !strange.length,
  strange.join("; "),
);

const { DatabaseSync } = await import("node:sqlite");
const PLACES = [
  ["march", "origin"],
  ["job", "town"],
  ["casa", "town"],
  ["convoy", "town"],
  ["convoy", "target"],
  ["post", "town"],
  ["herido", "town"],
  ["raiz", "town"],
  ["lanza", "town"],
  ["mejora", "town"],
  ["espera", "town"],
  ["chapel", "town"],
  ["battle", "town"],
  ["battle", "origin"],
  ["auxilio", "town"],
  ["auxilio", "origin"],
  ["pedido", "town"],
  ["happening", "town"],
  ["lleno", "town"],
];
const sum = (list) => list.reduce((a, b) => a + b, 0);
/** What there is, in totals. */
function account(all) {
  const count = (from) => all(`SELECT count(*) AS n FROM ${from}`)[0].n;
  const men = (from) =>
    sum(
      all(`SELECT troops FROM ${from}`).map((r) =>
        sum(JSON.parse(r.troops).filter((_, k) => k !== 3)),
      ),
    );
  const towns = all(
    "SELECT levels, res, people FROM town WHERE owner IS NOT NULL",
  );
  return {
    caudillos: count("player"),
    "pueblos con dueño": towns.length,
    "ciudades con dueño": count("town WHERE city>0 AND owner IS NOT NULL"),
    "niveles de las obras": sum(towns.map((t) => sum(JSON.parse(t.levels)))),
    vecinos: sum(towns.map((t) => t.people)),
    "recursos guardados": Math.round(
      sum(towns.map((t) => sum(JSON.parse(t.res)))),
    ),
    "soldados en los pueblos": men("town WHERE owner IS NOT NULL"),
    "soldados en camino": men("march"),
    "soldados en puestos": men("post"),
    "soldados prestados": men("auxilio"),
    "obras y reclutas": count("job"),
    viajes: count("march"),
    batallas: count("battle"),
    "tratos ofrecidos": count("happening WHERE kind='oferta'"),
    "envíos programados": count("convoy"),
    puestos: count("post"),
  };
}
const loose = (all) => {
  const found = {};
  for (const [table, column] of PLACES) {
    if (
      !all(`SELECT 1 FROM pragma_table_info('${table}') WHERE name='${column}'`)
        .length
    )
      continue;
    const [{ n }] = all(
      `SELECT count(*) AS n FROM ${table} WHERE ${column}>0 AND ${column} NOT IN (SELECT id FROM town)`,
    );
    if (n) found[`${table}.${column}`] = n;
  }
  return found;
};
/** The same of every town that is not a great city. */
function plainly(all) {
  const towns = all(
    "SELECT id, city, levels FROM town WHERE owner IS NOT NULL",
  ).filter((t) => !(t.city && rule(640, t.city) === 1));
  const mine = new Set(towns.map((t) => t.id));
  return {
    obras: all("SELECT id, town FROM job")
      .filter((j) => mine.has(j.town))
      .map((j) => j.id),
    niveles: sum(towns.map((t) => sum(JSON.parse(t.levels)))),
    pueblos: towns.length,
  };
}
const raw = new DatabaseSync(file);
const was = (query) => raw.prepare(query).all();
const start = account(was),
  hung = loose(was),
  quiet = plainly(was),
  going = {
    battle: was("SELECT id FROM battle").map((r) => r.id),
    job: was("SELECT id FROM job").map((r) => r.id),
    march: was("SELECT id FROM march").map((r) => r.id),
  },
  offers = was("SELECT id FROM happening WHERE kind='oferta'").map((r) => r.id);
raw.close();

// The change -----------------------------------------------------------------

clock.now = copy.at;
const opening = stopwatch();
const w = world({
  env: dateless ? {} : { DOMINIOS_REVISION: new Date(copy.at).toISOString() },
  file,
  random: 1,
});
await w.ask("caudillos");
check("El mundo abre", w.faults.total === 0, `${Math.round(opening())} ms`);
const open = account(w.all);
const moved = Object.keys(start).filter((k) => start[k] !== open[k]);
// The great cities are set free that day, with all that was going on in them.
// A recruit under way there goes to another town of whoever ruled it, so what
// counts is that nobody else lost a job, not how many each has.
const apart = plainly(w.all);
const kept = new Set(apart.obras);
apart.obras = quiet.obras.filter((id) => kept.has(id)).length;
quiet.obras = quiet.obras.length;
check(
  "Al abrir no cambia nada de los demás pueblos",
  Object.keys(apart).every((k) => apart[k] === quiet[k]),
  Object.keys(apart)
    .filter((k) => apart[k] !== quiet[k])
    .map((k) => `${k}: ${quiet[k]} → ${apart[k]}`)
    .join("; ") ||
    (moved.length
      ? `con las metrópolis, sí: ${moved.map((k) => `${k} ${start[k]} → ${open[k]}`).join("; ")}`
      : ""),
);

const seats = w.all("SELECT * FROM player").map((p) => ({
  go: w.seat(p.id, JSON.parse(p.leader), p.user),
  id: p.id,
}));
async function visitAll(when) {
  const wrong = new Map();
  let slow = 0;
  for (const { go } of seats) {
    const t = stopwatch();
    const { data, status } = await go("estado", { mapa: true });
    slow = Math.max(slow, t());
    if (status !== 200) wrong.set(data.error, (wrong.get(data.error) ?? 0) + 1);
  }
  check(
    `Todos pueden entrar ${when}`,
    !wrong.size,
    `${seats.length} caudillos, el más lento ${Math.round(slow)} ms${wrong.size ? `; fallan ${sum([...wrong.values()])}` : ""}`,
  );
}
await visitAll("apenas abre");

// A bit of everything, from those who have the most in the copy, each against
// the closest one of another faction. Both codes have to be asked the same: who
// has the most after it opens is not the same in both.
const parsed = (v) => (typeof v === "string" ? JSON.parse(v) : v);
const sides = new Map(
  copy.tables.player.map((p) => [p.id, parsed(p.leader).faction]),
);
const settled = copy.tables.town.filter((t) => t.owner && !t.city);
const rich = settled
  .map((t) => ({ ...t, has: sum(parsed(t.res)) }))
  .sort((a, b) => b.has - a.has || a.id - b.id)
  .slice(0, 40);
const mask = unnamed([
  ...copy.tables.player.map((p) => p.user),
  ...copy.tables.town.map((t) => t.name),
]);
/** With `late` sieges are open too, and whoever has the men tries one. The code
 * of before would take it for a raid, so only the new one is asked. */
async function everyday(late = false) {
  const tried = {},
    whys = {};
  const men = new Map(
    w
      .all("SELECT id, troops FROM town")
      .map((t) => [t.id, JSON.parse(t.troops).slice(0, 3)]),
  );
  for (const t of rich) {
    const go = seats.find((s) => s.id === t.owner)?.go;
    const away = (o) => Math.hypot(o.x - t.x, o.y - t.y);
    const [foe] = settled
      .filter((o) => sides.get(o.owner) !== sides.get(t.owner))
      .sort((a, b) => away(a) - away(b) || a.id - b.id);
    for (const [op, rest] of [
      ["construir", { what: 5 }],
      ["entrenar", { what: 2, count: 1 }],
      ["ofrecer", { give: 1, given: 20, ask: 0, asked: 20, to: 0 }],
      ["cambiar", { give: 1, take: 0, amount: 20 }],
      ["chasqui", { x: foe.x, y: foe.y }],
      [
        "marchar",
        { kind: "ataque", troops: [1, 0, 0], x: foe.x, y: foe.y, hero: false },
      ],
      ...(late && !alone
        ? [
            [
              "sitiar",
              {
                hero: false,
                kind: "ataque",
                play: false,
                sitio: { hace: "sitiar" },
                // One of them may have just left in the raid.
                troops: (men.get(t.id) ?? [0, 0, 0]).map((n, k) =>
                  Math.max(0, k ? n : n - 1),
                ),
                viveres: 2,
                x: foe.x,
                y: foe.y,
              },
            ],
          ]
        : []),
    ]) {
      const { data, status } = await go(op === "sitiar" ? "marchar" : op, {
        town: t.id,
        ...rest,
      });
      (tried[op] ??= [0, 0])[status === 200 ? 0 : 1]++;
      if (status === 200) continue;
      const why = mask(`${op}: ${plain(data.error)}`);
      whys[why] = (whys[why] ?? 0) + 1;
    }
  }
  return { tried, whys };
}
const rounds = [await everyday()];

/** Without a date everything new is tried by somebody who could do it. */
async function leaks() {
  const { mundo } = w;
  const has = w.all(
    "SELECT id, owner, x, y, levels, shops, wares, grand, mood FROM town WHERE owner IS NOT NULL AND city=0",
  );
  const shut = (what, n, more) => check(`Sin fecha: ${what}`, !n, more);
  const stocks = has
    .map((t) => JSON.parse(t.wares).stock)
    .filter((stock) => sum(stock) > 0);
  const kinds = (stocks[0] ?? []).map((_, k) => sum(stocks.map((l) => l[k])));
  shut(
    "nadie junta géneros",
    stocks.length,
    `${stocks.length} pueblos tienen: ${kinds.map(Math.round).join(", ")}`,
  );
  const TOP = 10;
  const able = has.filter((t) => {
    const l = JSON.parse(t.levels);
    return l[0] >= TOP;
  });
  // Nobody may be that far in the copy, so one is taken there.
  const t = able[0] ?? has[0];
  const go = seats.find((s) => s.id === t.owner).go;
  const town = mundo.town(t.id);
  town.levels = town.levels.map((v, n) => (n === 0 || n === 9 ? TOP : v));
  town.res = town.res.map(() => 30_000);
  town.wares = { ...town.wares, stock: town.wares.stock.map(() => 5000) };
  mundo.store(town);
  const seen = (await go("estado", { mapa: true })).data;
  const known = seats.find((s) => s.id !== t.owner);
  const user = w.all("SELECT user FROM player WHERE id=?", known.id)[0].user;
  const tells = ["metropolis", "pactos"].filter((k) => seen[k]);
  if (seen.towns?.some((t) => t.grand)) tells.push("obras mayores");
  shut("la página no recibe nada nuevo", tells.length, tells.join(", "));
  const city = Array.from({ length: 40 }, (_, n) => n + 1).find(
    (c) => rule(640, c) === 1 && rule(645, c, 0, 0, 0) > 0,
  );
  for (const [what, op, rest] of [
    ["no se empieza una obra mayor", "mayor", { what: 9, nivel: 11 }],
    ["no se seca tasajo ni se cierra un oficio", "oficio", { que: "tasajo" }],
    ["no se vende en una metrópoli", "comerciar", { city, ware: 0, count: 50 }],
    [
      "no se ofrecen géneros",
      "ofrecer",
      { give: 7, given: 100, ask: 2, asked: 10, to: 0 },
    ],
    ["no se pacta", "pactar", { que: "proponer", user, parte: 0 }],
  ]) {
    const { data, status } = await go(op, { town: t.id, ...rest });
    shut(what, status === 200, status === 200 ? "se pudo" : plain(data.error));
  }
}

// What was under way ----------------------------------------------------------

const left = (table, ids) => {
  const now = new Set(w.all(`SELECT id FROM ${table}`).map((r) => r.id));
  return ids.filter((id) => now.has(id));
};
/** When the last of what there was should be over. */
const dues = { battle: "until", job: "done", march: "arrive" };
await w.until(copy.at + hours * HOUR);
const NAMES = {
  battle: "Las batallas",
  job: "Las obras y los reclutas",
  march: "Los viajes",
};
for (const [table, ids] of Object.entries(going)) {
  const stuck = new Set(left(table, ids));
  const late = w
    .all(`SELECT id, ${dues[table]} AS t FROM ${table}`)
    .filter((r) => stuck.has(r.id) && r.t <= clock.now);
  check(
    `${NAMES[table]} que estaban en marcha siguen su curso`,
    !late.length,
    `había ${ids.length}, terminaron ${ids.length - stuck.size} y ${stuck.size} siguen${late.length ? `; trabados ${late.length}` : ""}`,
  );
}
const waiting = w.all("SELECT id, until FROM happening WHERE kind='oferta'");
check(
  "Los tratos ofrecidos se pueden tomar o vencen",
  !waiting.some((o) => offers.includes(o.id) && o.until <= clock.now),
  `había ${offers.length}, quedan ${waiting.filter((o) => offers.includes(o.id)).length}`,
);
await visitAll(`${hours} horas después`);
const now = loose(w.all);
const worse = Object.keys(now).filter((k) => now[k] > (hung[k] ?? 0));
check(
  "Nada apunta a un pueblo que ya no está",
  !worse.length,
  worse.map((k) => `${k}: ${hung[k] ?? 0} → ${now[k]}`).join("; "),
);
const end = account(w.all);
rounds.push(await everyday(true));
check(
  "El servidor no tuvo errores",
  w.faults.total === 0,
  [...w.faults.seen].map(([k, n]) => `${k} ×${n}`).join("; "),
);
if (dateless && !alone) await leaks();
w.close();
for (const more of ["", "-journal"]) rmSync(file + more, { force: true });

if (alone) process.stdout.write(JSON.stringify({ checks, end, rounds }));
else {
  const old = await other;
  const whens = ["apenas abre", `${hours} horas después`];
  for (const [n, { tried }] of rounds.entries()) {
    const was = old.rounds[n].tried;
    check(
      `Las órdenes de siempre andan ${whens[n]}`,
      !Object.keys(tried).some((op) => was[op]?.[0] && !tried[op][0]),
      Object.entries(tried)
        .map(
          ([op, [good]]) =>
            `${op} ${good} de ${rich.length} (antes ${was[op]?.[0] ?? "no había"})`,
        )
        .join("; "),
    );
  }
  const refusals = rounds.map(({ whys }, n) => {
    const was = old.rounds[n].whys;
    const all = [...new Set([...Object.keys(whys), ...Object.keys(was)])];
    const rows = all
      .sort()
      .map((why) => `| ${why} | ${was[why] ?? 0} | ${whys[why] ?? 0} |`);
    return `### ${whens[n][0].toUpperCase()}${whens[n].slice(1)}\n
| Qué contesta el servidor | Con lo de antes | Con la revisión |\n| --- | ---: | ---: |
${rows.join("\n")}\n`;
  });
  const mark = (c) => `| ${c.good ? "✅" : "❌"} | ${c.what} | ${c.more} |`;
  const show = (n) => n.toLocaleString("es-AR");
  console.log(`# Ensayo del día del cambio\n
Copia de ${new Date(copy.at).toISOString().slice(0, 16)} UTC. Antes: \`${before}\`. Tardó ${Math.round(took() / 1000)} segundos.\n
| | Qué se miró | |\n| --- | --- | --- |\n${checks.map(mark).join("\n")}\n
## Cuentas\n\nLas dos últimas columnas son la misma copia ${hours} horas después, con el código de antes y con el nuevo.\n
| | En la copia | Con lo de antes | Con la revisión |\n| --- | ---: | ---: | ---: |
${Object.keys(start)
  .map(
    (k) =>
      `| ${k} | ${show(start[k])} | ${show(old.end[k])} | ${show(end[k])} |`,
  )
  .join("\n")}\n
## Lo que no se pudo hacer

Las mismas órdenes, de los mismos pueblos, con los dos códigos.\n
${refusals.join("\n")}
${
  old.checks.every((c) => c.good)
    ? "Con el código de antes, las mismas pruebas pasan."
    : `Con el código de antes también fallan: ${old.checks
        .filter((c) => !c.good)
        .map((c) => c.what)
        .join("; ")}.`
}`);
  process.exit(checks.every((c) => c.good) ? 0 : 1);
}
