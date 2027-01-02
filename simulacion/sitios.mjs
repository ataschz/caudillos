// What a siege asks for and how long it takes, with the real server.
//
//   node simulacion/sitios.mjs            towns of four sizes, under siege
//   node simulacion/sitios.mjs --ciudades the 22 old cities, as they are in the copy
//
// --copia F   another copy
// --antes R   the code that made the copy (origin/main)
//
// In the first one an army that is big enough camps around a town and nobody
// comes: it tells when the circle closes, when the town rises and when it
// changes hands. Nothing else happens in that world.
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { WORLDS } from "./carpetas.mjs";
import { clock, DAY, HOUR, PLACES, rule, world } from "./mundo.mjs";
import { sum } from "./jugadores.mjs";

const args = process.argv.slice(2);
const value = (name, other) =>
  args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : other;
const show = (n, more = 0) =>
  n.toLocaleString("es-AR", { maximumFractionDigits: more });
const row = (...cells) => console.log(`| ${cells.join(" | ")} |`);
const middle = (list) =>
  [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const DITCH = 33;
const GREAT = (city) => rule(640, city) === 1;

if (args.includes("--ciudades")) await cities();
else await towns();

/** The militia of each old city that nobody rules, next to what the rules of a
 * siege say about it. */
async function cities() {
  const { lastCopy, readCopy, settle } = await import("./copia.mjs");
  const copy = readCopy(lastCopy(value("copia"))),
    file = join(WORLDS, `sitios-${process.pid}.sqlite`);
  mkdirSync(WORLDS, { recursive: true, mode: 0o700 });
  clock.now = copy.at;
  settle(copy, file, value("antes", "origin/main"));
  const w = world({
    env: {
      DOMINIOS_REVISION: new Date(copy.at - 4 * DAY).toISOString(),
      DOMINIOS_SUERTE: "calma",
    },
    file,
  });
  const last = new Map(copy.visits.map((v) => [v.id, v.last]));
  const all = w
    .all("SELECT city, owner, people, troops FROM town WHERE city>0")
    .filter((t) => !GREAT(t.city))
    .map((t) => {
      const [a, b, c] = JSON.parse(t.troops);
      const men = a + b + c;
      return {
        away: t.owner && !((last.get(t.owner) ?? 0) > copy.at - 2 * DAY),
        circle: rule(551, t.people, men, 1, 0),
        first: rule(25, t.city, 2) + rule(25, t.city, 3) + rule(25, t.city, 4),
        free: !t.owner,
        guard: rule(560, t.people),
        men,
        people: t.people,
      };
    });
  const free = all.filter((t) => t.free),
    ruled = all.filter((t) => !t.free);
  console.log("## Las ciudades históricas\n");
  row("", "Sin dueño", "Con dueño");
  row("---", "---:", "---:");
  const count = (what, of) =>
    row(what, ...[free, ruled].map((l) => l.filter(of).length));
  count("Ciudades que se pueden sitiar", () => true);
  count("De quien no entra hace 48 horas", (t) => t.away);
  count("Con menos tropa que la milicia completa", (t) => t.men < t.first);
  count("Con menos de un soldado cada 6 vecinos", (t) => t.men < t.guard);
  const line = (what, of) =>
    row(
      what,
      ...[free, ruled].map((list) => {
        const l = list.map(of);
        return l.length
          ? `${show(middle(l))} (${show(Math.min(...l))} a ${show(Math.max(...l))})`
          : "–";
      }),
    );
  line("Vecinos: la del medio, de menor a mayor", (t) => t.people);
  line("Tropa adentro", (t) => t.men);
  line("Milicia completa", (t) => t.first);
  line("Un soldado cada 6 vecinos", (t) => t.guard);
  line("Soldados para cerrarles el cerco", (t) => t.circle);
  w.close();
  rmSync(file, { force: true });
}

/** Towns of each size, with the neighbours and the soldiers that the ones of the
 * copy have, and what may change how long they hold out. */
async function towns() {
  const only = value("pueblo");
  const SIZES = [
    { level: 2, men: 5, name: "Chico", people: 80 },
    { level: 5, men: 20, name: "Mediano", people: 230 },
    { level: 8, men: 90, name: "Grande", people: 540 },
    {
      level: 10,
      men: 90,
      name: "Al máximo, con muralla",
      people: 900,
      wall: 5,
    },
  ];
  const CASES = {
    "Nadie lo ayuda": {},
    "Con la lealtad en 100": { loyal: 100 },
    "Con la lealtad en 30": { loyal: 30 },
    "Con tres vicios guardados": { vices: 3 },
    "Sin comida en el galpón": { food: 0 },
    "Lo asaltan y ganan": { storm: true },
    "Con la mitad de la tropa que pide": { part: 0.5 },
  };
  console.log("## Cuánto aguanta un pueblo\n");
  console.log(
    "Horas de reloj desde que acampan. Nadie sale a pelear ni negocia.\n",
  );
  row(
    "Pueblo",
    "Caso",
    "Tropa que pide",
    "Se cierra",
    "Se subleva",
    "Lo toman",
    "Queda sin pueblo",
  );
  row("---", "---", "---:", "---:", "---:", "---:", "---");
  for (const size of SIZES.filter((s) => !only || s.name.startsWith(only)))
    for (const [name, more] of Object.entries(CASES)) {
      // A small one is closed by the fewest who may camp.
      if (more.part && size.people < 200) continue;
      const r = await besiege({ ...size, ...more });
      const at = (n) => (n === undefined ? "no" : `${show(n, 1)} h`);
      row(
        size.name,
        name,
        show(r.need),
        at(r.shut),
        at(r.rose),
        at(r.taken),
        r.out ? "sí" : "no",
      );
    }
}

async function besiege(how) {
  const {
    food,
    level,
    loyal = 60,
    men,
    part = 1,
    people,
    storm,
    vices = 0,
  } = how;
  clock.now = Date.UTC(2027, 1, 1, 12);
  const w = world({
    env: {
      DOMINIOS_REVISION: new Date(clock.now - 4 * DAY).toISOString(),
      DOMINIOS_SUERTE: "calma",
    },
    random: 7,
    start: clock.now - 20 * DAY,
  });
  const leader = (faction) => ({
    emblem: 0,
    faction,
    first: "Sim",
    last: "Uno",
    portrait: 0,
    skill: 1,
  });
  const [one, two] = [1, 2].map((n) => w.seat(`sim-${n}`, leader(n)));
  for (const go of [one, two]) {
    const { data } = await go("estado", { mapa: true });
    const [province] = data.map.lands[go === one ? 1 : 2];
    const { data: said, status } = await go("fundacion", {
      name: "Pueblo",
      province,
    });
    if (status !== 200) throw new Error(said.error);
  }
  const [mine, prey] = w.all(
    "SELECT id, x, y FROM town WHERE owner IS NOT NULL ORDER BY id",
  );
  // Next to each other, or they would not know where to go.
  const beside = Array.from({ length: 49 }, (_, n) => [
    mine.x + 3 + (n % 7),
    mine.y - 3 + Math.floor(n / 7),
  ]).find(([x, y]) => rule(24, x, y));
  [prey.x, prey.y] = beside;
  w.mundo.sql.exec("UPDATE town SET x=?, y=? WHERE id=?", ...beside, prey.id);
  const set = (id, more) => {
    const town = w.mundo.town(id);
    const now = sum(town.folk);
    Object.assign(town, { at: clock.now }, more(town, now));
    w.mundo.store(town);
  };
  const grown = (n) => (town, now) => {
    const folk = town.folk.map((f) => Math.round((f * n) / now));
    return { folk, people: sum(folk) };
  };
  const lifted = (levels, to) =>
    levels.map((_, n) => (PLACES[n] && !(n === DITCH && to < 3) ? to : 0));
  w.mundo.sql.exec("UPDATE player SET shield=0");
  w.mundo.forgetAll();
  set(mine.id, (town, now) => ({
    ...grown(900)(town, now),
    herd: { ...town.herd, mules: 5000 },
    levels: lifted(town.levels, 10),
    res: [150_000, 60_000, 60_000, 60_000, 60_000],
    troops: town.troops.map((_, k) => (k < 1 ? 4000 : 0)),
  }));
  set(prey.id, (town, now) => ({
    ...grown(people)(town, now),
    grand: how.wall
      ? town.levels.map((_, n) => (n === 33 ? how.wall : 0))
      : town.grand,
    levels: lifted(town.levels, level),
    mood: { ...town.mood, value: loyal },
    res: town.res.map((_, r) => (r || food === undefined ? 4000 : food)),
    troops: town.troops.map((_, k) => (k ? 0 : men)),
    wares: vices
      ? {
          ...town.wares,
          stock: town.wares.stock.map((n, k) => (k < vices ? 5000 : n)),
        }
      : town.wares,
  }));
  w.mundo.forgetAll();
  const target = w.mundo.town(prey.id);
  const need = rule(
    551,
    target.people,
    men,
    0,
    w.mundo.sieges.conquest.moreFor(target),
  );
  const troops = [
    Math.ceil(Math.max(rule(550, 0), need * part * (storm ? 4 : 1.1))),
    0,
    0,
  ];
  const { data, status } = await one("marchar", {
    hero: false,
    kind: "ataque",
    play: false,
    sitio: { hace: "sitiar" },
    town: mine.id,
    troops,
    viveres: 0,
    x: prey.x,
    y: prey.y,
  });
  if (status !== 200) throw new Error(data.error);
  const out = { need };
  let since;
  const rich = (town) => ({ res: town.res.map(() => 50_000) });
  for (let h = 0; h < 24 * 8 * 2; h++) {
    await w.until(clock.now + HOUR / 2);
    // Whoever besieges has for the present that they give when they go in.
    set(mine.id, rich);
    const [siege] = w.all("SELECT * FROM sitio WHERE town=?", prey.id);
    if (siege && since === undefined) {
      since = siege.since;
      // They are fed: what is measured is the town.
      w.mundo.sql.exec("UPDATE campamento SET food=1e7");
      w.mundo.sieges.drop();
      if (storm) {
        const [{ id }] = w.all("SELECT id FROM campamento");
        const said = await one("cerco", {
          camp: id,
          hero: false,
          play: false,
          que: "asaltar",
        });
        if (said.status !== 200) throw new Error(said.data.error);
      }
    }
    if (since === undefined) continue;
    const now = (clock.now - since) / HOUR;
    if (siege && JSON.parse(siege.state).closed) out.shut ??= now;
    if (siege?.stage === "alzado") out.rose ??= now;
    if (!siege) {
      if (w.mundo.town(prey.id)?.owner === "sim-1") out.taken = now;
      break;
    }
  }
  if (!out.taken && process.env.VER) {
    const { data } = await one("estado");
    console.error(JSON.stringify(data.reports.slice(0, 6)));
  }
  out.out = w.all("SELECT 1 FROM afuera").length > 0;
  if (w.faults.total) console.error([...w.faults.seen]);
  w.close();
  return out;
}
