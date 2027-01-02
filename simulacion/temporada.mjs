// Plays a season, or some days of it, and leaves the results in a file.
//
//   node simulacion/temporada.mjs --copia --dias 90 --semillas 4 --nombre base
//
// --copia [file]  begins with a copy of the real world (the last one)
// --vacio         begins with an empty world
// --antes R       the code that made the copy: a branch or a commit (origin/main)
// --dias N        how many days to play (the rest of the season)
// --semillas N    how many times, with other luck each, at the same time
// --semilla N     only that one
// --parte N       only one of every N caudillos is in the country, to go faster
// --llegan N      how many arrive on day 5 (60); each day there are fewer
// --sin a,b       without those conducts; --con a,b only with those
// --conducta F    one more conduct, from a file that is not in conductas
// --revision T    from when the general revision counts (DOMINIOS_REVISION), or
//                 "copia" for the moment in which the copy was made
// --nombre X      how to call it in the report
// --ritmo         those of the copy come in as often as they really did, they do
//                 not stop playing and nobody else arrives
// --freno X       tries a way of making many towns cost more: see frenos.mjs
// --guardar       keeps the world, to open it with servir.mjs
import { spawn } from "node:child_process";
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { RESULTS, WORLDS } from "./carpetas.mjs";

const args = process.argv.slice(2);
const has = (name) => args.includes(`--${name}`);
const value = (name, other) => {
  const next = args[args.indexOf(`--${name}`) + 1];
  return has(name) && next && !next.startsWith("--") ? next : other;
};
const seeds = Number(value("semillas", 1)),
  name = value("nombre", "sin-nombre").replace(/[^\w-]/g, "-");

if (seeds > 1) {
  const self = fileURLToPath(import.meta.url);
  const rest = args.filter(
    (a, n) => a !== "--semillas" && args[n - 1] !== "--semillas",
  );
  const ends = await Promise.all(
    Array.from(
      { length: seeds },
      (_, n) =>
        new Promise((done) =>
          spawn(
            process.execPath,
            ["--no-warnings", self, ...rest, "--semilla", String(n + 1)],
            {
              stdio: "inherit",
            },
          ).on("exit", done),
        ),
    ),
  );
  process.exit(ends.some(Boolean) ? 1 : 0);
}

const { clock, DAY, HOUR, province, seed, stopwatch, world } =
  await import("./mundo.mjs");
const { CLASSES, Player, sum } = await import("./jugadores.mjs");
const { lastCopy, readCopy, settle } = await import("./copia.mjs");
const { brake } = await import("./frenos.mjs");
const { unnamed } = await import("./sin-nombres.mjs");

const folder = async (at) =>
  await Promise.all(
    readdirSync(new URL(at, import.meta.url))
      .filter((n) => n.endsWith(".mjs"))
      .sort()
      .map(async (n) => (await import(`${at}${n}`)).default),
  );
const number = Number(value("semilla", 1)),
  real = has("ritmo"),
  coming = Number(value("llegan", real ? 0 : 60)),
  part = Number(value("parte", 1)),
  without = value("sin", "").split(","),
  only = value("con", "").split(",").filter(Boolean),
  copy = has("vacio") ? undefined : readCopy(lastCopy(value("copia"))),
  rnd = seed(number * 101),
  file = join(WORLDS, `${name}-${number}.sqlite`),
  took = stopwatch();
mkdirSync(WORLDS, { recursive: true, mode: 0o700 });

/** How many minutes somebody of each class has played when the copy is made. */
const kindOf = (minutes) =>
  minutes < 120
    ? "casual"
    : minutes < 400
      ? "liviano"
      : minutes < 900
        ? "medio"
        : "fuerte";
const kinds = Object.keys(CLASSES);
const all = sum(kinds.map((k) => CLASSES[k].n));
const anyKind = () => {
  let n = rnd() * all;
  return kinds.find((k) => (n -= CLASSES[k].n) < 0) ?? "casual";
};

const begins = value("revision");
const env = begins && {
  DOMINIOS_REVISION:
    begins === "copia"
      ? new Date(copy?.at ?? Date.UTC(2027, 0, 2, 12)).toISOString()
      : begins,
};
for (const end of ["", "-journal"]) rmSync(file + end, { force: true });
const from = copy?.at ?? Date.UTC(2027, 0, 2, 12);
clock.now = from;
if (copy) {
  const strange = settle(copy, file, value("antes", "origin/main"));
  if (strange.length)
    console.error(`La copia no entró entera: ${strange.join("; ")}`);
}
const w = world({
  brisk: !has("exacto"),
  env,
  file,
  random: number,
  start: copy ? undefined : from,
});
if (has("freno")) brake(w, value("freno", "nada"));
await w.ask("caudillos");

// Conducts that need orders this server does not have yet stay out, and the
// report says so.
const missing = new Map();
const conducts = [];
{
  const hall = world({ env });
  const at = clock.now;
  const one = new Player(hall, "sim-0", {
    kind: "fuerte",
    leader: leaderOf(0),
    rnd: seed(1),
  });
  await one.found();
  const more = value("conducta")
    ? [(await import(pathToFileURL(resolve(value("conducta"))))).default]
    : [];
  for (const conduct of [...(await folder("./conductas/")), ...more]) {
    if (
      without.includes(conduct.id) ||
      (only.length && !only.includes(conduct.id))
    )
      continue;
    const lacks = [];
    for (const op of conduct.ops) {
      const answer = await one.ask(op, { town: one.towns[0]?.id });
      if (/página quedó vieja/.test(answer.data.error ?? "")) lacks.push(op);
    }
    // An army needs to know what for before the server says what is wrong.
    if (lacks.length && !lacks.every((op) => op === "marchar"))
      missing.set(conduct.id, lacks);
    else conducts.push(conduct);
  }
  clock.now = at;
  hall.close();
}
function leaderOf(faction) {
  return {
    emblem: 0,
    faction,
    first: "Sim",
    last: "Uno",
    portrait: 0,
    skill: 1,
  };
}

/** In which day something happens, for who lives there. */
const dayOf = (t) => Math.floor((t - 3 * HOUR) / DAY);
/** Somebody comes in on as many of the days as they did since they arrived, and
 * more times the more minutes they stayed each day, twelve for each. */
function keepPace(p, { began, days, minutes }) {
  const share = Math.min(1, days / (dayOf(copy.at) - dayOf(began) + 1)),
    times = Math.max(1, Math.min(12, Math.round(minutes / days / 12)));
  p.often = share * times;
  const hours = Array.from({ length: times }, (_, n) =>
    Math.floor(8 + ((n + rnd()) * 16) / times),
  );
  const turns = [];
  let day = dayOf(from);
  p.next = (after = clock.now) => {
    while (!turns.length || turns[0] <= after) {
      turns.shift();
      if (turns.length) continue;
      if (rnd() < share)
        turns.push(
          ...hours.map((h) => day * DAY + (h + 3) * HOUR + p.minute * 60_000),
        );
      day++;
    }
    return turns[0];
  };
}

const players = new Map();
function join_(id, { kind, leader, user }) {
  const p = new Player(w, id, {
    conducts: conducts.filter((c) => rnd() < (c.chance[kind] ?? 0)),
    kind,
    leader,
    rnd,
    user,
  });
  players.set(id, p);
  return p;
}
/** The queue of who comes in next, always in order. */
const queue = [];
function push(t, p) {
  let [a, b] = [0, queue.length];
  while (a < b) {
    const m = (a + b) >> 1;
    if (queue[m][0] <= t) a = m + 1;
    else b = m;
  }
  queue.splice(a, 0, [t, p]);
}

if (copy) {
  const visits = new Map(copy.visits.map((v) => [v.id, v]));
  const everybody = w.all("SELECT * FROM player");
  // With only a part of them, the rest were never in the country. So there are
  // as many to attack for each one who attacks, only farther away.
  const out = new Set(everybody.filter(() => rnd() * part > 1));
  await w.without([...out]);
  for (const row of everybody) {
    if (out.has(row)) continue;
    const v = visits.get(row.id),
      gone = !v || v.last < copy.at - 2 * DAY;
    const p = join_(row.id, {
      kind: kindOf(v?.minutes ?? 0),
      leader: JSON.parse(row.leader),
      user: row.user,
    });
    p.gone = gone;
    if (real && !gone) keepPace(p, v);
    if (!gone) push(p.next(from + rnd() * HOUR), p);
  }
}

const measures = await folder("./medidas/"),
  memos = new Map(measures.map((m) => [m.id, {}]));
const [era] = w.all("SELECT start FROM era");
w.start = era?.start ?? from;
for (const m of measures) m.begin?.({ memo: memos.get(m.id), world: w });

/** Everybody's towns and soldiers, wherever they are. */
function census() {
  const people = new Map();
  const of = (id) => {
    if (!people.has(id)) people.set(id, { towns: [], troops: 0 });
    return people.get(id);
  };
  const men = (text) => {
    const t = JSON.parse(text);
    return t[0] + t[1] + t[2] + (t[4] ?? 0);
  };
  for (const t of w.all(
    "SELECT id, owner, x, y, city, levels, people, troops FROM town WHERE owner IS NOT NULL",
  )) {
    const p = of(t.owner);
    p.towns.push({ ...t, levels: JSON.parse(t.levels) });
    p.troops += men(t.troops);
  }
  for (const table of ["march", "post", "battle", "auxilio"])
    for (const r of w.all(`SELECT owner, troops FROM ${table}`))
      if (people.has(r.owner)) of(r.owner).troops += men(r.troops);
  return people;
}

const add = (into, map) => {
  for (const [k, n] of map) into.set(k, (into.get(k) ?? 0) + n);
};
const sorted = (map) =>
  Object.fromEntries([...map].sort((a, b) => b[1] - a[1]));
const out = join(RESULTS, `${name}-${number}.json`);
mkdirSync(RESULTS, { recursive: true, mode: 0o700 });
/** Writes what there is so far: a long one can be looked at before it ends. */
function tell() {
  const mask = unnamed([
    ...(copy?.tables.player ?? []).map((p) => p.user),
    ...(copy?.tables.town ?? []).map((t) => t.name),
    ...w.all("SELECT name FROM town").map((t) => t.name),
  ]);
  const refused = new Map(),
    done = new Map();
  for (const p of players.values()) {
    add(
      refused,
      [...p.refused].map(([why, n]) => [mask(why), n]),
    );
    add(done, p.done);
  }
  const among = (id) =>
    [...players.values()].filter((p) => p.conducts.some((c) => c.id === id));
  const result = {
    conductas: conducts.map(({ id, what }) => ({
      id,
      what,
      n: among(id).length,
    })),
    desde: copy ? "copia" : "vacío",
    dias: log,
    fallas: sorted(w.faults.seen),
    faltan: Object.fromEntries(missing),
    freno: has("freno") ? value("freno", "nada") : undefined,
    nombre: name,
    ordenes: sorted(done),
    parte: part,
    rechazos: Object.fromEntries(Object.entries(sorted(refused)).slice(0, 60)),
    segundos: Math.round(took() / 1000),
    semilla: number,
    tiempos: Object.fromEntries(
      [...w.busy].map(([k, { ms, most, n }]) => [
        k,
        [n, Math.round(ms), Math.round(most)],
      ]),
    ),
  };
  writeFileSync(out, JSON.stringify(result), { mode: 0o600 });
}

const most = copy ? Math.ceil((w.start + 90 * DAY - from) / DAY) : 90,
  days = Math.min(Number(value("dias", most)), most),
  log = [];
let arrivals = 0;
/** From some day on, all that is asked is written down with its hour, next to
 * the world as it was, so that another code can be asked the same: igual.mjs. */
const tape = value("grabar") && { asked: [], since: Number(value("desde", 0)) };
function record() {
  w.save();
  w.db.exec(`VACUUM INTO '${value("grabar")}.sqlite'`);
  tape.from = clock.now;
  w.listen((action, body) =>
    tape.asked.push(JSON.stringify([clock.now, action, body])),
  );
}
for (let d = 1; d < days + 1; d++) {
  const since = clock.now,
    t = stopwatch(),
    end = Math.min(from + d * DAY, from + days * DAY);
  if (tape?.since === d - 1) record();
  const age = (end - w.start) / DAY;
  // Fewer arrive each day, and four of every ten leave at once.
  const come = Math.floor((coming * 0.93 ** (age - 5)) / part + rnd());
  for (let n = 0; n < come; n++) {
    const leaves = rnd() < 0.4;
    const p = join_(`sim-${++arrivals}`, {
      kind: leaves ? "casual" : anyKind(),
      leader: leaderOf(Math.floor(rnd() * 5)),
    });
    p.once = leaves;
    push(since + rnd() * DAY, p);
  }
  while (queue.length && queue[0][0] <= end) {
    const [at, p] = queue.shift();
    await w.until(at);
    p.came = at;
    await p.visit();
    if (real) {
      push(p.next(), p);
      continue;
    }
    const { leave, skip, visits } = p.class;
    const stays = (1 - leave) ** (1 / (7 * visits * (1 - skip)));
    if (p.once || rnd() > stays) p.gone = true;
    else push(p.next(), p);
  }
  await w.until(end);
  const people = census();
  const row = { dia: d };
  for (const m of measures)
    row[m.id] = m.day({
      land: province,
      memo: memos.get(m.id),
      now: end,
      people,
      players,
      world: w,
    });
  w.save();
  row.ms = Math.round(t());
  log.push(row);
  if (d % 5 === 0 || d >= days || has("detalle")) {
    tell();
    console.log(
      `${name} ${number}: día ${d} de ${days}, ${Math.round(took() / 1000)} s, ${w.faults.total} fallas`,
    );
  }
}

if (tape)
  writeFileSync(
    `${value("grabar")}.jsonl`,
    [JSON.stringify([tape.from, clock.now]), ...tape.asked].join("\n"),
    { mode: 0o600 },
  );
// Where its clock is, for whoever opens it later: see servir.mjs.
if (has("guardar")) {
  w.save();
  w.db.exec(
    `CREATE TABLE prueba (at INTEGER); INSERT INTO prueba VALUES (${Math.round(clock.now)})`,
  );
}
w.close();
if (!has("guardar")) rmSync(file, { force: true });
console.log(`Listo en ${Math.round(took() / 1000)} s: ${out}`);
