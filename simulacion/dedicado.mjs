// When does somebody who plays a lot finish building everything? In the world of
// the copy, with its people around, and with the code of any commit.
//
//   node simulacion/dedicado.mjs --codigo <commit> --nombre hoy
//   node simulacion/dedicado.mjs --nombre revision
//   node simulacion/dedicado.mjs --ver hoy,revision
//
// --cuantos N  how many of each kind (8)
// --revision   with the general revision begun when the copy was made
// --solos      they do not buy any wares from other regions
// --dos        they found a second town as soon as they may
// --gasta      they spend whatever is left over on soldiers, guns and wares
// --dos-mayores K  two great works at once, and the second costs K times more
// --por-hora K     they end up costing K times more, paid hour by hour
// --apuro S        with --por-hora: that is only to go S times faster
// --cortas K       K times shorter and K times dearer
// --primero a,b  the buildings whose great works they all want the most, by number
// --salidas a,b  only what changes from one to another, see obras.mjs
// --tipos a,b  only some of them: mucho, bastante, poco
// --sin-lealtad, --sin-sequias  as if that did not exist, to see what it weighs
// --dias N     the rest of the season unless told otherwise
//
// The people of the copy who still play only come in every other day and do
// nothing: they are there because what falls on a province may depend on how
// many live in it. So nobody attacks anybody: it measures the economy alone.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { RESULTS, WORLDS } from "./carpetas.mjs";
import { isPart, LOST, MADE } from "./partes.mjs";
import { change } from "./variante.mjs";
import { codeOf, lastCopy, readCopy, settle } from "./copia.mjs";

const args = process.argv.slice(2);
const value = (name, other) =>
  args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : other;
const GOODS = ["alimento", "madera", "oro", "piedra", "cueros"];
/** From what days on the time in which nothing is raised is counted apart. */
const SPANS = [[0], [40], [60]];
/** How many times a day each kind comes in. The last one is a casual player. */
const KINDS = { mucho: 12, bastante: 5, poco: 1 },
  name = value("nombre", "sin-nombre").replace(/[^\w-]/g, "-"),
  fileOf = (n) => join(RESULTS, `dedicado_${n}.json`);

if (value("ver")) {
  show(value("ver").split(","));
  process.exit();
}
if (value("salidas")) {
  compare(value("salidas").split(","));
  process.exit();
}
if (value("codigo")) {
  // The same again, with the code of that commit.
  const rest = args.filter(
    (a, n) => a !== "--codigo" && args[n - 1] !== "--codigo",
  );
  execFileSync(
    process.execPath,
    ["--no-warnings", fileURLToPath(import.meta.url), ...rest],
    {
      env: { ...process.env, REPO: codeOf(value("codigo")) },
      stdio: "inherit",
    },
  );
  process.exit();
}

// Other ways of paying for the great works, see obras.mjs.
const ways = {
  haste: Number(value("apuro", 1)),
  hourly: Number(value("por-hora", 1)),
  second: Number(value("dos-mayores", 0)),
  short: Number(value("cortas", 1)),
};
const isTrial = ways.hourly > 1 || ways.second || ways.short > 1;
if (isTrial) change(ways);

const { clock, DAY, HOUR, PLACES, province, rule, seed, STALLS, stopwatch } =
  await import("./mundo.mjs");
const { masterOf, world, workAt } = await import("./mundo.mjs");
const { CLASSES, Player, sum, sums } = await import("./jugadores.mjs");
const { account, income } = await import("./cuentas.mjs");
const { default: wares } = await import("./conductas/generos.mjs");
const { default: great, PROFILES } = await import("./conductas/mayores.mjs");
const { default: found } = await import("./conductas/funda.mjs");
const { default: spend } = await import("./conductas/gasta.mjs");
const copy = readCopy(lastCopy(value("copia"))),
  many = Number(value("cuantos", 8)),
  number = Number(value("semilla", 1)),
  rnd = seed(number * 313),
  took = stopwatch();
mkdirSync(WORLDS, { recursive: true, mode: 0o700 });
mkdirSync(RESULTS, { recursive: true, mode: 0o700 });
const file = join(WORLDS, `dedicado-${name}.sqlite`);
clock.now = copy.at;
// Whoever does nothing has nothing on the road either: only time is spent there.
for (const table of ["convoy", "faena", "march", "post", "veta"])
  copy.tables[table] = [];
settle(copy, file, value("antes", "b5b761fb"));
const w = world({
  brisk: true,
  env: args.includes("--revision")
    ? { DOMINIOS_REVISION: new Date(copy.at).toISOString() }
    : {},
  file,
  random: number,
});
if (args.includes("--sin-lealtad")) w.mundo.loyalSince = () => undefined;
if (args.includes("--sin-sequias") && w.mundo.droughts)
  w.mundo.droughts.look = () => ({ owed: 0 });
await w.ask("caudillos");

const visits = new Map(copy.visits.map((v) => [v.id, v]));
const people = w.all("SELECT * FROM player"),
  played = (p) => (visits.get(p.id)?.last ?? 0) > copy.at - 2 * DAY,
  part = Number(value("parte", 1)),
  stay = new Set(people.filter(played).filter((_, n) => n % part === 0)),
  plays = (p) => stay.has(p);
await w.without(people.filter((p) => !plays(p)));
/** Whoever is going to do something, and when. */
const turns = people.filter(plays).map((row) => {
  const ask = w.seat(row.id, JSON.parse(row.leader), row.user);
  const turn = { at: copy.at + rnd() * 2 * DAY };
  turn.go = async () => {
    await ask("estado", {});
    turn.at += 2 * DAY;
  };
  return turn;
});

/** What it cost to make a town as it is. */
const costOf = (t) =>
  sum(
    t.levels.flatMap((level, n) =>
      Array.from({ length: PLACES[n] ? level : 0 }, (_, k) =>
        sum(
          [0, 1, 2, 3, 4].map((r) =>
            STALLS.includes(n)
              ? rule(301, 0, k + 1, r)
              : rule(1, workAt(n, t.land), k + 1, r),
          ),
        ),
      ),
    ),
  );
/** What somebody gave to their faction, where that is counted. */
function points(id) {
  const { score } = w.mundo;
  return score?.given ? (score.given(clock.now).get(id) ?? 0) : undefined;
}
/** How much more a town would make with a building up to level 15, next to none
 * of them: one after the other, with the real town as it ended. */
async function gains(p) {
  const id = p.towns[0]?.id;
  const town = id && w.mundo.town(id);
  if (!town?.grand) return;
  const real = town.grand;
  const makes = async (grand) => {
    const now = w.mundo.town(id);
    w.mundo.store(Object.assign(now, { grand }));
    await p.ask("estado", {});
    const { data } = await p.ask("estado", {});
    return income(sums(data.towns.find((t) => t.id === id)));
  };
  const none = await makes({}),
    out = { ahora: (await makes(real)) / none - 1 };
  for (const work of [1, 2, 3, 4, 10, 22]) {
    const place = PLACES.findIndex(
      (l, n) => l && !STALLS.includes(n) && workAt(n, town.land) === work,
    );
    if (place < 0 || town.levels[place] < 10) continue;
    out[work] = (await makes({ [place]: 5 })) / none - 1;
  }
  const shops = STALLS.filter((n) => town.levels[n] >= 10);
  if (shops.length) out[30] = (await makes({ [shops[0]]: 5 })) / none - 1;
  await makes(real);
  return out;
}
/** And its great works. */
const greatCost = (t) =>
  sum(
    PLACES.flatMap((place, n) =>
      Array.from({ length: (place && t.grand?.[n]) || 0 }, (_, k) =>
        sum(
          [0, 1, 2, 3, 4].map((r) =>
            rule(720, STALLS.includes(n) ? 30 : workAt(n, t.land), 11 + k, r),
          ),
        ),
      ),
    ),
  );
/** What is left to do in a town, from level 1 to 15: how far each place got, and
 * what the rest would take. A work of the country is raised in one lot only. */
function pending(t, gross) {
  const places = {},
    left = { dias: 0, generos: Array(7).fill(0), obras: 0, recursos: 0 };
  PLACES.forEach((place, n) => {
    if (!place || !t.grand || masterOf(t, n) >= 0) return;
    const shop = STALLS.includes(n),
      work = shop ? 30 : workAt(n, t.land),
      has = t.levels[n] + (t.levels[n] >= 10 ? (t.grand[n] ?? 0) : 0);
    if ((shop && !t.levels[n]) || rule(720, work, 11, 0) < 0) return;
    // Of several that are alike only the one that goes ahead counts.
    const key = shop ? `${work}-${n}` : work;
    if ((places[key] ?? -1) >= has) return;
    places[key] = has;
  });
  for (const [key, has] of Object.entries(places)) {
    const work = Number(key.split("-")[0]);
    for (let level = Math.max(11, has + 1); level <= 15; level++) {
      left.obras++;
      left.dias += rule(723, work, level) / 86_400;
      for (let r = 0; r < 5; r++) left.recursos += rule(720, work, level, r);
      for (let i = 0; i < 2; i++)
        left.generos[rule(721, work, level, i)] += rule(722, work, level, i);
    }
  }
  return { ...left, da: gross, lugares: places };
}
// Where the people are, so that they live under the same sky as the rest.
const lands = w
  .all("SELECT x, y FROM town WHERE owner IS NOT NULL AND city=0")
  .map((t) => province(t.x, t.y));
const asked = value("tipos", Object.keys(KINDS).join()).split(",");
const some = Object.entries(KINDS).filter(([kind]) => asked.includes(kind));
const dedicated = some.flatMap(([kind, times]) =>
  Array.from({ length: many }, (_, n) => {
    const p = new Player(w, `sim-${kind}-${n}`, {
      conducts: [
        ...(args.includes("--solos") || args.includes("--sin-mayores")
          ? []
          : [great]),
        ...(args.includes("--solos") ? [] : [wares]),
        ...(args.includes("--dos") ? [found] : []),
        ...(args.includes("--gasta") ? [spend] : []),
      ],
      kind: "fuerte",
      leader: {
        emblem: 0,
        faction: n % 5,
        first: "Sim",
        last: "Uno",
        portrait: 0,
        skill: 1,
      },
      rnd: seed(number * 1000 + n * 17 + times),
      taste: "parejo",
    });
    p.class = { ...CLASSES.fuerte, skip: 0, visits: times };
    p.hours = Array.from({ length: times }, (_, k) =>
      Math.floor(8 + ((k + 0.5) * 16) / times),
    );
    p.home = lands[Math.floor(rnd() * lands.length)];
    Object.assign(p, { label: kind, log: [], made: 0, seen: clock.now });
    account(p);
    p.books = {};
    // A price that takes the whole store has to be saved for.
    if (ways.short > 1) {
      const { build } = p;
      p.build = async (id) => {
        // With a smaller store it does not fit, however long they wait.
        const fits = p.town(id).levels[5] >= 10;
        if (!(fits && p.memo.why?.kind === "recurso")) await build.call(p, id);
      };
    }
    Object.assign(p, { busy: 0, gold: 0, idle: {}, waits: {} });
    p.pending = {};
    if (args.includes("--perfiles")) {
      // Who plays for that raises it as soon as they can.
      p.profile = Object.keys(PROFILES)[n % 3];
      p.supplied = args.includes("--abasto");
      p.raises = value("primero")?.split(",").map(Number);
      const [first] = p.raises ?? PROFILES[p.profile];
      PLACES.forEach((place, k) => {
        const work = place && !STALLS.includes(k) ? workAt(k, [1]) : -1;
        if (work === 0 || work === first) p.wants[k] *= 2.5;
      });
    }
    const turn = { at: p.next(copy.at) };
    turn.go = async () => {
      const [from] = SPANS.findLast(
        ([from]) => clock.now >= copy.at + from * DAY,
      );
      p.book = p.books[from] ??= {};
      await p.visit();
      const t = p.towns[0];
      if (t) {
        const all = sums(t);
        // Any other town that they have counts too.
        p.gross = sum(p.towns.map((t) => sum(sums(t).gross)));
        p.made += (p.gross * (clock.now - p.seen)) / HOUR;
        p.goldNow = all.gross[2];
        p.gold += (all.gross[2] * (clock.now - p.seen)) / HOUR;
        // The time since they last came goes to what they had left then.
        const gone = (clock.now - p.seen) / DAY,
          into = (p.idle[from] ??= {});
        if (p.stood) into[p.stood] = (into[p.stood] ?? 0) + gone;
        const why = p.memo.why;
        if (why?.kind === "genero")
          p.waits[why.what] = (p.waits[why.what] ?? 0) + gone;
        const works = t.jobs.some((j) => j.kind === "obra");
        p.stood = t.jobs.some((j) => j.kind === "mayor")
          ? "mayor"
          : `${works ? "obra" : "nada"}|${why ? `${why.kind}:${why.what ?? ""}` : "no lo pide"}`;
        p.left = pending(t, sum(all.gross));
        p.land ??= province(t.x, t.y);
        p.cost = costOf(t);
        p.levels = sum(t.levels);
        p.men = p.now.tropa.used;
        p.mood = t.loyalty?.value;
        p.hasGreat = Boolean(t.grand) && !args.includes("--solos");
        const raised = PLACES.map((_, n) => t.grand?.[n] ?? 0);
        p.great = sum(raised);
        p.paid = p.cost + greatCost(t);
        p.whole = raised.filter((n) => n >= 5).length;
        if (t.jobs.some((j) => j.kind === "mayor")) p.first ??= clock.now;
        // The last that somebody could do: none of the great works is left.
        if (PLACES.every((l, n) => !l || raised[n] >= 5 || masterOf(t, n) >= 0))
          p.all ??= clock.now;
        if (t.jobs.some((j) => j.kind === "obra" || j.kind === "mayor"))
          p.busy += (clock.now - p.seen) / DAY;
        const busy = t.espera || t.jobs.some((j) => j.kind === "obra");
        if (!(busy || p.options(t).length)) p.end ??= clock.now;
      }
      p.seen = clock.now;
      turn.at = p.next();
    };
    turns.push(turn);
    return p;
  }),
);

const [{ start }] = w.all("SELECT start FROM era");
const days = Math.min(
  Number(value("dias", 90)),
  Math.floor((start + 90 * DAY - copy.at) / DAY),
);
let dry = 0,
  hours = 0;
const trial = isTrial && (await import("./obras.mjs")).rework(w, dedicated);
for (let d = 1; d <= days; d++) {
  const end = copy.at + d * DAY;
  for (let h = 1; h <= 24; h++) {
    const to = copy.at + (d - 1) * DAY + h * HOUR;
    for (;;) {
      const next = turns.reduce((a, b) => (b.at < a.at ? b : a));
      if (next.at > to) break;
      await w.until(next.at);
      await next.go();
    }
    await w.until(to);
    trial?.tick?.();
    const now = new Set(
      w
        .all("SELECT province FROM happening WHERE kind='sequia'")
        .map((o) => o.province),
    );
    for (const p of dedicated) {
      if (p.land === undefined) continue;
      hours++;
      dry += Number(now.has(p.land));
    }
  }
  clock.now = end;
  w.save();
  if ([40, 60, 85].includes(d))
    for (const p of dedicated) {
      p.pending[d] = p.left;
      (p.points ??= {})[d] = points(p.id);
    }
  if (d === days) for (const p of dedicated) p.gains = await gains(p);
  for (const p of dedicated)
    p.log.push([
      p.levels ?? 0,
      p.cost ?? 0,
      p.gross ?? 0,
      p.made,
      p.men ?? 0,
      p.mood ?? 0,
      p.great ?? 0,
      p.whole ?? 0,
      p.gold,
      p.busy,
      p.paid ?? p.cost ?? 0,
    ]);
  // With great works there is something to do until the last day.
  const done = dedicated.every((p) => p.end && (p.all || !p.hasGreat));
  if (d % 5 === 0 || d === days || done) {
    const out = {
      desde: (copy.at - start) / DAY,
      dias: d,
      fallas: w.faults.total,
      gente: turns.length - dedicated.length,
      jugadores: dedicated.map((p) => ({
        clase: p.label,
        dias: p.log,
        fin: p.end && (p.end - copy.at) / DAY,
        espera: p.waits,
        parado: p.idle,
        pendiente: p.pending,
        puntos: p.points,
        cuentas: p.books,
        rinden: p.gains,
        gasto: p.memo.spent,
        oro: p.goldNow,
        perfil: p.profile,
        mayor: p.first && (p.first - copy.at) / DAY,
        todo: p.all && (p.all - copy.at) / DAY,
      })),
      seco: dry / hours,
      segundos: Math.round(took() / 1000),
    };
    writeFileSync(fileOf(name), JSON.stringify(out), { mode: 0o600 });
    console.log(
      `${name}: día ${d} de ${days}, ${out.segundos} s, ${out.fallas} fallas, terminaron ${dedicated.filter((p) => p.end).length} de ${dedicated.length}`,
    );
    // There is nothing left to see.
    if (done) break;
  }
}
w.close();
rmSync(file, { force: true });

/** Only what tells one way of paying for the great works from another, from day
 * 41 to 85. */
function compare(names) {
  const runs = names.map((n) => JSON.parse(readFileSync(fileOf(n), "utf8")));
  const mean = (l) => l.reduce((a, b) => a + b, 0) / (l.length || 1);
  const text = (n, more = 0) =>
    n.toLocaleString("es-AR", { maximumFractionDigits: more });
  const row = (what, of) =>
    console.log(`| ${what} | ${runs.map(of).join(" | ")} |`);
  for (const [kind, times] of Object.entries(KINDS)) {
    const of = (r) =>
      r.jugadores
        .filter((p) => p.clase === kind)
        .map((p) => {
          const book = {};
          for (const from of [40, 60])
            for (const [k, n] of Object.entries(p.cuentas[from] ?? {}))
              book[k] = (book[k] ?? 0) + n;
          return { ...p, book };
        });
    if (!runs.some((r) => of(r).length)) continue;
    row(`${times > 1 ? `${times} visitas` : "1 visita"}`, (_, n) => names[n]);
    row("---", () => "---:");
    const part = (what) => (r) =>
      text(
        mean(of(r).map((p) => (100 * (p.book[what] ?? 0)) / p.book.produce)),
        1,
      );
    row("De cada 100 que produce, se pierde", part("se pierde"));
    row("De cada 100, obras mayores", part("obras mayores"));
    row("De cada 100, géneros y tratos", part("géneros y tratos"));
    row("De cada 100, reclutar y herrería", part("reclutar y herrería"));
    row("De cada 100, comida y sueldos de la tropa", (r) =>
      text(
        mean(
          of(r).map(
            ({ book }) =>
              (100 *
                ((book["comida de la tropa"] ?? 0) +
                  (book["sueldos de la tropa"] ?? 0))) /
              book.produce,
          ),
        ),
        1,
      ),
    );
    for (const [r, good] of GOODS.entries())
      row(`De cada 100 de ${good}, se pierden`, (run) =>
        text(
          mean(
            of(run).map(
              ({ book }) =>
                (100 * (book[`${LOST}${r}`] ?? 0)) / (book[`${MADE}${r}`] || 1),
            ),
          ),
        ),
      );
    for (const d of [40, 85])
      row(`Obras mayores terminadas, día ${d}`, (r) =>
        text(mean(of(r).map((p) => (p.dias[d - 1] ?? p.dias.at(-1))[6])), 1),
      );
    row("Edificios completos, día 85", (r) =>
      text(mean(of(r).map((p) => p.dias.at(-1)[7])), 1),
    );
    row(
      "Tiempo con la obra parada, o sin apuro, por falta de recursos",
      (r) =>
        text(
          mean(
            of(r).map((p) => (p.book["obra parada, horas"] ?? 0) / 45 / 0.24),
          ),
          1,
        ) + " %",
    );
    for (const d of [40, 85])
      row(`Produce por hora, día ${d}`, (r) =>
        text(mean(of(r).map((p) => (p.dias[d - 1] ?? p.dias.at(-1))[2]))),
      );
    row("Soldados, día 85", (r) =>
      text(mean(of(r).map((p) => p.dias.at(-1)[4]))),
    );
    for (const d of [40, 85])
      row(`Puntos de temporada, día ${d}`, (r) =>
        text(mean(of(r).map((p) => p.puntos?.[d] ?? 0))),
      );
    console.log("");
  }
}

/** The table of some of these, side by side. */
function show(names) {
  const runs = names.map((n) => JSON.parse(readFileSync(fileOf(n), "utf8")));
  const mean = (l) => l.reduce((a, b) => a + b, 0) / (l.length || 1);
  const kinds = Object.entries(KINDS).filter(([kind]) =>
    runs.some((r) => r.jugadores.some((p) => p.clase === kind)),
  );
  const text = (n, more = 0) =>
    n.toLocaleString("es-AR", { maximumFractionDigits: more });
  // The oldest ones did not write everything down.
  const told = (l) => (l.includes(undefined) ? "–" : text(mean(l)));
  const row = (label, of) =>
    console.log(`| ${label} | ${runs.map(of).join(" | ")} |`);
  row("", (_, n) => names[n]);
  row("---", () => "---:");
  row("Días jugados", (r) => r.dias);
  row("Caudillos alrededor", (r) => r.gente);
  row("Tiempo con sequía", (r) => `${text(100 * r.seco, 1)} %`);
  for (const [kind, times] of kinds) {
    const of = (r) => r.jugadores.filter((p) => p.clase === kind);
    const tops = runs.flatMap((r) => of(r).map((p) => p.dias.at(-1)[1]));
    const most = Math.max(...tops);
    const label = times > 1 ? `${times} visitas por día` : "1 visita por día";
    for (const [what, when] of [
      ["terminan todo lo que llega a 10", "fin"],
      ["terminan también las obras mayores", "todo"],
    ])
      row(`${label}: ${what}, día de su partida`, (r) => {
        const done = of(r).flatMap((p) => p[when] ?? []);
        if (!done.length) return `ninguno de ${of(r).length}`;
        const first = text(Math.min(...done), 1);
        return `${text(mean(done), 1)}, el primero ${first} (${done.length} de ${of(r).length})`;
      });
    for (const [from, to] of [
      [0, 30],
      [30, 60],
      [60, 85],
    ])
      row(`${label}: tiempo con algo en obra, días ${from + 1} a ${to}`, (r) =>
        r.dias < to || of(r)[0].dias[0].length < 10
          ? "–"
          : `${text((100 * mean(of(r).map((p) => p.dias[to - 1][9] - (p.dias[from - 1]?.[9] ?? 0)))) / (to - from))} %`,
      );
    for (const [from, to] of [
      [0, 30],
      [30, 60],
      [60, 85],
    ])
      row(
        `${label}: de lo que produce, gasta en obras, días ${from + 1} a ${to}`,
        (r) => {
          if (r.dias < to) return "–";
          const paid = (d) => d?.[10] ?? d?.[1] ?? 0;
          const parts = of(r).map(({ dias }) => {
            const [a, b] = [dias[from - 1], dias[to - 1]];
            return (100 * (paid(b) - paid(a))) / (b[3] - (a?.[3] ?? 0));
          });
          return `${text(mean(parts), 1)} %`;
        },
      );
    for (const part of [0.25, 0.5, 0.75, 0.9])
      row(`${label}: ${100 * part} % de todo lo que cuesta`, (r) => {
        const at = of(r).map(
          (p) => p.dias.findIndex((d) => d[1] >= part * most) + 1,
        );
        return at.every(Boolean)
          ? text(mean(at), 1)
          : `${at.filter(Boolean).length} de ${at.length} llegan`;
      });
    for (const d of [10, 20, 40, 60, 85])
      row(`${label}: da por hora, día ${d}`, (r) =>
        r.dias < d ? "–" : text(mean(of(r).map((p) => p.dias[d - 1][2]))),
      );
    for (const d of [20, 40])
      row(`${label}: soldados, día ${d}`, (r) =>
        r.dias < d ? "–" : told(of(r).map((p) => p.dias[d - 1][4])),
      );
    if (runs.some((r) => r.jugadores[0].dias[0].length > 6)) {
      row(`${label}: empiezan la primera obra mayor, día`, (r) => {
        const l = of(r).flatMap((p) => p.mayor ?? []);
        return l.length ? `${text(mean(l), 1)} (${l.length})` : "–";
      });
      row(`${label}: edificios completos hasta el nivel 15, al final`, (r) => {
        const l = of(r).map((p) => p.dias.at(-1)[7] ?? 0);
        return `${text(mean(l), 1)}; el que más, ${Math.max(...l)}`;
      });
      for (const d of [20, 40, 60, 85])
        row(`${label}: obras mayores hechas, día ${d}`, (r) =>
          r.dias < d
            ? "–"
            : text(mean(of(r).map((p) => p.dias[d - 1][6] ?? 0)), 1),
        );
    }
    row(`${label}: lealtad, día 20`, (r) =>
      r.dias < 20 ? "–" : told(of(r).map((p) => p.dias[19][5])),
    );
    const until = Math.min(...runs.map((r) => r.dias));
    row(`${label}: juntó hasta el día ${until}`, (r) =>
      text(mean(of(r).map((p) => p.dias[until - 1][3]))),
    );
  }
  const NAMES = {
    0: "Comandancia",
    1: "Chacra",
    2: "Aserradero",
    3: "Mina",
    4: "Cantera",
    5: "Galpón",
    6: "Casas",
    7: "Cuartel",
    8: "Mangrullo",
    9: "Mercado",
    10: "Vaquería",
    11: "Posta",
    12: "Herrería",
    13: "Hospital",
    14: "Parque de artillería",
    20: "Establo",
    21: "Zanja y muralla",
    22: "Oficio de la tierra",
    30: "Negocios",
  };
  const WARES =
    "tabaco,aguardiente,yerba,coca,tejidos,tasajo,efectos de ultramar".split(
      ",",
    );
  const told2 = ([kind, what]) =>
    ({
      comandancia: "todavía no tiene la comandancia en 10",
      genero: `le falta ${WARES[what]}`,
      nada: "no le queda ninguna",
      recurso: `le falta ${GOODS[what]}`,
      rechazo: `el servidor no lo deja: ${what}`,
    })[kind] ?? "no lo pide";
  for (const [kind, times] of kinds) {
    const of = (r) => r.jugadores.filter((p) => p.clase === kind);
    if (!runs.some((r) => of(r)[0]?.parado)) continue;
    const label = times > 1 ? `${times} visitas` : "1 visita";
    for (const [n, [from]] of SPANS.entries()) {
      const to = SPANS[n + 1]?.[0] ?? 85;
      const spent = (r, test) =>
        mean(
          of(r).map((p) => {
            const all = Object.entries(p.parado?.[from] ?? {});
            const total = all.reduce((a, [, d]) => a + d, 0);
            const some = all.filter(([k]) => test(k));
            return (100 * some.reduce((a, [, d]) => a + d, 0)) / (total || 1);
          }),
        );
      const days = `${label}, días ${from + 1} a ${to}`;
      const line = (what, test) =>
        row(`${days}: ${what}`, (r) =>
          of(r)[0]?.parado ? `${text(spent(r, test), 1)} %` : "–",
        );
      line("con una obra mayor en marcha", (k) => k === "mayor");
      line("solo con obras de siempre", (k) => k.startsWith("obra|"));
      line("sin nada en obra", (k) => k.startsWith("nada|"));
      const whys = new Set(
        runs.flatMap((r) =>
          of(r).flatMap((p) =>
            Object.keys(p.parado?.[from] ?? {})
              .filter((k) => k !== "mayor")
              .map((k) => k.split("|")[1]),
          ),
        ),
      );
      for (const why of whys)
        if (runs.some((r) => spent(r, (k) => k.split("|")[1] === why) >= 0.5))
          line(
            `sin obra mayor porque ${told2(why.split(/:(.*)/))}`,
            (k) => k.split("|")[1] === why,
          );
    }
    for (const [n, [from]] of SPANS.entries()) {
      const to = SPANS[n + 1]?.[0] ?? 85;
      const whats = new Map();
      for (const r of runs)
        for (const { cuentas } of of(r))
          for (const [k, v] of Object.entries(cuentas?.[from] ?? {}))
            whats.set(k, (whats.get(k) ?? 0) + v);
      const line = (what, tell) =>
        row(`${label}, días ${from + 1} a ${to}: ${what}`, (r) =>
          of(r)[0]?.cuentas?.[from]?.produce
            ? tell(of(r).map((p) => p.cuentas[from] ?? {}))
            : "–",
        );
      line("produce", (l) => text(mean(l.map((c) => c.produce))));
      for (const [what] of [...whats].sort(([, a], [, b]) => b - a))
        if (isPart(what))
          line(
            what === "llega de afuera"
              ? "le llega de afuera, de cada 100 que produce"
              : `de cada 100 que produce, ${what}`,
            (l) =>
              text(mean(l.map((c) => (100 * (c[what] ?? 0)) / c.produce)), 1),
          );
      for (const [r, good] of GOODS.entries())
        line(`de cada 100 que hace de ${good}, se pierden`, (l) =>
          text(
            mean(
              l.map(
                (c) =>
                  (100 * (c[`${LOST}${r}`] ?? 0)) / (c[`${MADE}${r}`] || 1),
              ),
            ),
          ),
        );
      line(
        "qué tan lleno está su galpón",
        (l) => `${text(mean(l.map((c) => (100 * c.lleno) / c.horas)))} %`,
      );
    }
    for (const d of [40, 60, 85])
      row(`${label}: puntos de temporada, día ${d}`, (r) =>
        told(of(r).map((p) => p.puntos?.[d])),
      );
    for (const work of ["ahora", 1, 2, 3, 4, 10, 22, 30])
      if (runs.some((r) => of(r).some((p) => p.rinden?.[work] !== undefined)))
        row(
          work === "ahora"
            ? `${label}: cuánto más produce por las obras mayores que hizo`
            : `${label}: cuánto más produciría con ${NAMES[work]} en 15`,
          (r) => {
            const l = of(r).flatMap((p) => p.rinden?.[work] ?? []);
            return l.length ? `${text(100 * mean(l), 1)} %` : "–";
          },
        );
    for (const d of [60, 85]) {
      const left = (r, tell) => {
        const l = of(r).flatMap((p) => p.pendiente?.[d] ?? []);
        return l.length && l[0].obras ? tell(l) : "–";
      };
      const line = (what, tell) =>
        row(`${label}, día ${d}: ${what}`, (r) => left(r, tell));
      line("obras mayores que le quedan", (l) =>
        text(mean(l.map((x) => x.obras)), 1),
      );
      line("días de maestro de obra que piden", (l) =>
        text(mean(l.map((x) => x.dias))),
      );
      line("días de su producción que cuestan", (l) =>
        text(mean(l.map((x) => x.recursos / (24 * x.da))), 1),
      );
      line("géneros que piden", (l) =>
        WARES.map((w, k) => [w, mean(l.map((x) => x.generos[k]))])
          .filter(([, n]) => n >= 1)
          .map(([w, n]) => `${text(n)} de ${w}`)
          .join(", "),
      );
      line("hasta dónde llegó cada edificio", (l) => {
        const levels = {};
        for (const { lugares } of l)
          for (const [k, n] of Object.entries(lugares))
            (levels[k.split("-")[0]] ??= []).push(n);
        return Object.entries(levels)
          .map(([k, n]) => `${NAMES[k]} ${text(mean(n), 1)}`)
          .join(", ");
      });
    }
  }
  const profiles = [
    ...new Set(runs.flatMap((r) => r.jugadores.flatMap((p) => p.perfil ?? []))),
  ];
  for (const [kind, times] of kinds)
    for (const profile of profiles.sort()) {
      const of = (r) =>
        r.jugadores.filter((p) => p.clase === kind && p.perfil === profile);
      const line = (what, tell) =>
        row(`${profile}, ${times} visitas: ${what}`, (r) =>
          of(r).length ? tell(of(r), r) : "–",
        );
      line("empieza la primera, día de su partida", (l) => {
        const first = l.flatMap((p) => p.mayor ?? []);
        return first.length
          ? `${text(mean(first), 1)} (${first.length} de ${l.length})`
          : `ninguno de ${l.length}`;
      });
      line("obras mayores al final", (l) =>
        text(mean(l.map((p) => p.dias.at(-1)[6])), 1),
      );
      line("edificios completos al final", (l) =>
        l.map((p) => p.dias.at(-1)[7]).join(" y "),
      );
      line("oro que da por hora al final", (l) =>
        text(mean(l.map((p) => p.oro))),
      );
      line("oro juntado en total", (l) =>
        text(mean(l.map((p) => p.dias.at(-1)[8]))),
      );
      line("oro gastado en géneros", (l) =>
        text(mean(l.map((p) => p.gasto ?? 0))),
      );
      line("días esperando géneros", (l) => {
        const all = {};
        for (const p of l)
          for (const [w, d] of Object.entries(p.espera ?? {}))
            all[w] = (all[w] ?? 0) + d / l.length;
        return (
          Object.entries(all)
            .filter(([, d]) => d >= 1)
            .sort(([, a], [, b]) => b - a)
            .map(([w, d]) => `${text(d)} por ${WARES[w]}`)
            .join(", ") || "0"
        );
      });
    }
  row("Errores del servidor", (r) => r.fallas);
}
