// How much of a season each province spends under a drought, before and after
// droughts were drawn for the whole country. It uses the rules and the class of
// the server, with a table in memory instead of a world. Run it with
//   node tools/sequias.js [seasons]
// Why the numbers are these is told in docs/sequias.md.
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import "../tests/workers.mjs";

const { Droughts } = await import("../src/sequias.ts");
const { Storms } = await import("../src/temporales.ts");
const { rule } = await import("../src/motor.ts");

const HOUR = 3_600_000;
const SEASON = 90 * 24;
const COLS = rule(23, 0);

/** Caudillos who play in each province, more or less as on 2027-01-01: the name,
 * its number and how many of them. */
export const PLACES = [
  ["Buenos Aires", 1, 180],
  ["Santa Fe", 2, 50],
  ["Entre Ríos", 3, 45],
  ["Corrientes", 4, 25],
  ["Córdoba", 5, 60],
  ["Santiago del Estero", 6, 15],
  ["Tucumán", 7, 10],
  ["Salta", 8, 10],
  ["Catamarca", 9, 5],
  ["La Rioja", 10, 15],
  ["San Juan", 11, 10],
  ["Mendoza", 12, 30],
  ["San Luis", 13, 15],
  ["Banda Oriental", 14, 25],
  ["Paraguay", 15, 5],
  ["La Paz", 16, 5],
  ["Cochabamba", 17, 2],
  ["Chuquisaca", 18, 2],
  ["Potosí", 19, 5],
  ["Santa Cruz", 20, 5],
  ["Santiago de Chile", 22, 5],
  ["Concepción", 23, 5],
];

/** Luck that can be repeated, by the generator of Lehmer. */
function luck(seed) {
  let s = seed;
  return () => {
    s = (s * 48_271) % 2_147_483_647;
    return s / 2_147_483_647;
  };
}

/** A cell of each province. */
const cells = new Map();
for (let n = 0; n < COLS * rule(23, 1); n++) {
  const [x, y] = [n % COLS, Math.floor(n / COLS)];
  const p = rule(13, x, y) % 32;
  if (!cells.has(p)) {
    cells.set(p, [x, y]);
  }
}

/** A season as it goes now. Each drought is [province, from, until], in hours,
 * and each storm [province, from]. */
export function after(lands, { haste = 1 } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(
    "CREATE TABLE town (x, y, owner, city); CREATE TABLE seca (province INTEGER PRIMARY KEY, ended, had); CREATE TABLE happening (id INTEGER PRIMARY KEY, kind, province, since, until, owed)"
  );
  for (const p of lands) {
    db.prepare("INSERT INTO town VALUES (?,?,'x',0)").run(...cells.get(p));
  }
  const asked = new Map();
  const ask = (query) => {
    asked.set(query, asked.get(query) ?? db.prepare(query));
    return asked.get(query);
  };
  const host = {
    haste,
    rows: (query, ...values) => ask(query).all(...values),
    write: (query, ...values) => ask(query).run(...values),
  };
  const sky = new Droughts(host, true);
  const storms = new Storms(host, true);
  const day = (at) => (at * haste) / HOUR / 24;
  const put = (kind, province, since, until, owed = 0) => {
    host.write(
      "INSERT INTO happening (kind,province,since,until,owed) VALUES (?,?,?,?,?)",
      kind,
      province,
      since,
      until,
      owed
    );
    sky.drop();
    storms.drop();
  };
  const dry = [];
  const wet = [];
  put("raso", 0, 0, sky.gap());
  put("nublado", 0, 0, storms.gap());
  while (true) {
    const [next] = host.rows("SELECT * FROM happening ORDER BY until LIMIT 1");
    const { id, kind, owed, province, since, until: now } = next;
    if (day(now) >= SEASON / 24) {
      db.close();
      return { dry, wet };
    }
    host.write("DELETE FROM happening WHERE id=?", id);
    sky.drop();
    storms.drop();
    if (kind === "raso") {
      const found = sky.look(now, day, owed, now - since);
      if (found.land) {
        put("amago", found.land, now, now + sky.notice());
        sky.count(found.land);
      }
      put("raso", 0, now, now + sky.gap(), found.owed);
    } else if (kind === "amago") {
      const until = now + sky.lasts();
      put("sequia", province, now, until);
      dry.push([province, now, until].map((t, n) => (n ? day(t) * 24 : t)));
    } else if (kind === "sequia") {
      sky.rest(province, now);
    } else {
      const land =
        kind === "nublado" && storms.land(day(now), (p) => sky.spoken(p));
      if (land) {
        wet.push([land, day(now) * 24]);
        put("temporal", land, now, now + storms.lasts());
      } else {
        put("nublado", 0, now, now + storms.gap());
      }
    }
  }
}

/** A season as it went before: whoever played drew something every 16 to 32
 * hours, and one of each four times it was a day of drought for everybody. */
export function before(places) {
  const dry = [];
  for (const [, p, players] of places) {
    const turns = Array.from({ length: players }, () => Math.random() * 32);
    let until = 0;
    while (turns.length) {
      const n = turns.indexOf(Math.min(...turns));
      const now = turns[n];
      if (now >= SEASON) {
        break;
      }
      turns[n] += 16 + 16 * Math.random();
      if (now >= until && Math.random() >= 0.75) {
        until = now + 24;
        dry.push([p, now, until]);
      }
    }
  }
  return dry;
}

/** What part of the season each province was dry. */
export const shares = (dry) => {
  const all = new Map();
  for (const [p, from, until] of dry) {
    const hours = Math.min(SEASON, until) - from;
    all.set(p, (all.get(p) ?? 0) + hours / SEASON);
  }
  return all;
};
/** Does something with a luck that is the same every time. */
export function seeded(seed, what) {
  const real = Math.random;
  Math.random = luck(seed);
  try {
    return what();
  } finally {
    Math.random = real;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const seasons = Number(process.argv[2]) || 300;
  const lands = PLACES.map(([, p]) => p);
  const all = seeded(1810, () =>
    Array.from({ length: seasons }, () => after(lands))
  );
  const old = seeded(1810, () =>
    Array.from({ length: Math.min(20, seasons) }, () => shares(before(PLACES)))
  );
  const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
  const percent = (v) => `${(v * 100).toFixed(1).replace(".", ",")} %`;
  const now = all.map(({ dry }) => shares(dry));
  const counts = (p) =>
    all.map(({ dry }) => dry.filter(([land]) => land === p).length);
  console.log(
    "| Provincia | Jugadores | Antes | Ahora | La peor temporada | Sequías por temporada | Con 4 o 5 | Temporales |\n| --- | --- | --- | --- | --- | --- | --- | --- |"
  );
  for (const [name, p, players] of PLACES) {
    const part = now.map((s) => s.get(p) ?? 0);
    const many = counts(p);
    console.log(
      `| ${[
        name,
        players,
        percent(mean(old.map((s) => s.get(p) ?? 0))),
        percent(mean(part)),
        percent(Math.max(...part)),
        `${mean(many).toFixed(1).replace(".", ",")} (${Math.min(...many)} a ${Math.max(...many)})`,
        percent(mean(many.map((n) => Number(n >= 4 && n <= 5)))),
        mean(all.map(({ wet }) => wet.filter(([w]) => w === p).length))
          .toFixed(1)
          .replace(".", ","),
      ].join(" | ")} |`
    );
  }
  const worst = Math.max(...now.flatMap((s) => [...s.values()]));
  console.log(`\nLa peor de ${seasons} temporadas: ${percent(worst)}`);
  const quarters = [0, 0, 0, 0];
  const hours = [0, 0, 0, 0];
  for (const { dry } of all) {
    for (const [, from] of dry) {
      quarters[rule(380, from / 24)] += 1;
    }
  }
  for (let h = 0; h < SEASON; h++) {
    hours[rule(380, h / 24)] += 1;
  }
  console.log(
    "Por día en verano, otoño, invierno y primavera:",
    quarters
      .map((n, q) => ((n / seasons / hours[q]) * 24).toFixed(2))
      .join(" / ")
  );
}
