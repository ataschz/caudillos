// What a siege asks for and how long it takes, with the real server.
//
//   node simulacion/sitios.mjs            towns of four sizes, under siege
//   node simulacion/sitios.mjs --mulas    what a camp eats, and the mules for it
//   node simulacion/sitios.mjs --trato    whether both sides come to a deal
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
const STABLE = 32;
/** With fewer than these a camp comes undone. */
const FEWEST = 40;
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
const GREAT = (city) => rule(640, city) === 1;

if (args.includes("--ciudades")) await cities();
else if (args.includes("--mulas")) await mules();
else if (args.includes("--trato")) await deals();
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
  for (const end of ["", "-journal"]) rmSync(file + end, { force: true });
  await ahead(copy, file, () =>
    settle(copy, file, value("antes", "origin/main")),
  );
}

/** How loyal they are in the days after the revision if their caudillos come in
 * twice a day and move no soldier. */
async function ahead(copy, file, settled) {
  clock.now = copy.at;
  settled();
  const w = world({
    brisk: true,
    env: { DOMINIOS_REVISION: new Date(copy.at).toISOString() },
    file,
  });
  await w.ask("caudillos");
  const has = w
    .all("SELECT id, city, owner FROM town WHERE city>0 AND owner IS NOT NULL")
    .filter((t) => !GREAT(t.city));
  const owners = new Set(has.map((t) => t.owner));
  const seats = w
    .all("SELECT id, leader, user FROM player")
    .filter((p) => owners.has(p.id))
    .map((p) => ({ go: w.seat(p.id, JSON.parse(p.leader), p.user), id: p.id }));
  const few = new Set();
  console.log(
    "\n## Su lealtad después de la fecha\n\nSi quien las tiene entra dos veces por día y no mueve tropa. Los sitios se abren el día 3.\n",
  );
  row(
    "Días",
    "Con dueño",
    "Promedio",
    "La más baja",
    "Bajo 60",
    "Bajo 30",
    "Con poca guarnición: promedio · bajo 60",
  );
  row("---:", "---:", "---:", "---:", "---:", "---:", "---:");
  const stops = [72, 76, 96, 120, 168, 240, 336];
  for (let h = 0; h <= stops.at(-1); h += 4) {
    await w.until(copy.at + h * HOUR);
    const seen = [];
    for (const { go, id } of seats) {
      if (h % 12 && !stops.includes(h)) continue;
      const { data } = await go("estado");
      for (const t of data.towns ?? [])
        if (t.city && !GREAT(t.city)) seen.push({ id, t });
    }
    // Before sieges are open a city has no loyalty yet.
    if (!h)
      for (const { t } of seen)
        if (sum(t.troops.slice(0, 3)) < rule(560, t.people)) few.add(t.id);
    if (!stops.includes(h) || !seen.every(({ t }) => t.loyalty)) continue;
    const of = (list) => list.map(({ t }) => t.loyalty.value);
    const mean = (l) => (l.length ? show(sum(l) / l.length, 1) : "–");
    const under = (l, n) => l.filter((v) => v < n).length;
    const all = of(seen),
      weak = of(seen.filter(({ t }) => few.has(t.id)));
    row(
      show(h / 24, 1),
      all.length,
      mean(all),
      all.length ? show(Math.min(...all)) : "–",
      under(all, 60),
      under(all, 30),
      `${mean(weak)} · ${under(weak, 60)} de ${weak.length}`,
    );
  }
  if (w.faults.total) console.error([...w.faults.seen]);
  w.close();
  for (const end of ["", "-journal"]) rmSync(file + end, { force: true });
}

/** What a camp eats until it goes in, how many mules carry it, and how long it
 * takes to breed them. */
async function mules() {
  const each = rule(7, 2);
  if (args.includes("--copia")) await fields(each);
  console.log(
    "## Cuánto tarda en criarlas quien se dedica\n\nDías hasta juntarlas, con todas las crías para yeguas primero y para mulas después, en el mejor día para cambiar. El pueblo empieza con 2 mulas y las 6 yeguas que trae el Establo. Donde dice «no entran», el Establo no tiene lugar.\n",
  );
  const goals = [14, 30, 62, 138];
  row(
    "Nivel del Establo",
    ...goals.map((n) => `${n} mulas`),
    "Comen por hora al final",
  );
  row("---:", ...goals.map(() => "---:"), "---:");
  for (const level of [1, 3, 5, 10]) {
    const best = goals.map(() => [Infinity, 0]);
    for (let turn = 0; turn <= 20; turn += 2) {
      const days = await breed(level, turn, goals);
      for (const [n, [d, eat]] of days.entries())
        if (d < best[n][0]) best[n] = [d, eat];
    }
    row(
      level,
      ...best.map(([d]) => (d < Infinity ? show(d, 1) : "no entran")),
      show(best.findLast(([d]) => d < Infinity)?.[1] ?? 0),
    );
  }
  console.log(
    `\nLas carretas no piden mulas. Llevan por viaje, según el nivel del Mercado: ${[1, 3, 5, 10].map((n) => `${show(rule(21, n))} con ${n}`).join(", ")}.\n`,
  );
  console.log(
    `En un trato entre caudillos una mula cuenta como ${rule(331, 6)} unidades de cualquier recurso.`,
  );
}

/** Whether the fields of the towns of the copy would feed those who besiege
 * them, by how many neighbours they have. */
async function fields(each) {
  const { lastCopy, readCopy, settle } = await import("./copia.mjs");
  const copy = readCopy(lastCopy(value("copia"))),
    file = join(WORLDS, `sitios-${process.pid}.sqlite`);
  mkdirSync(WORLDS, { recursive: true, mode: 0o700 });
  clock.now = copy.at;
  settle(copy, file, value("antes", "origin/main"));
  const w = world({
    env: { DOMINIOS_REVISION: new Date(copy.at - 4 * DAY).toISOString() },
    file,
  });
  await w.ask("caudillos");
  const last = new Map(copy.visits.map((v) => [v.id, v.last]));
  const all = w
    .all("SELECT id, owner FROM town WHERE city=0 AND owner IS NOT NULL")
    .map(({ id, owner }) => {
      const town = w.mundo.town(id);
      w.mundo.settle(town, clock.now);
      const inside = sum(town.troops.slice(0, 3));
      const men = Math.max(
        FEWEST,
        Math.ceil(rule(551, town.people, inside, 0, 0) * 1.2),
      );
      return {
        eat: men * each,
        gives: w.mundo.sieges.forage(town, 1),
        men,
        mules: town.herd.mules,
        people: town.people,
        plays: (last.get(owner) ?? 0) > copy.at - 2 * DAY,
      };
    });
  console.log(
    "## Qué come un sitio a los pueblos de la copia\n\nEl del medio de cada grupo, sitiado con lanceros a pie y un quinto más de los que pide. Lo que no da el campo hay que llevarlo: en mulas o en carretas. Las horas son las que tarda en caer con la lealtad en 60 y en 100, y no se cuenta el viaje.\n",
  );
  row(
    "Pueblos",
    "Cuántos",
    "Soldados para sitiarlo",
    "Comen por hora",
    "Del campo por hora",
    "El campo alcanza para todos",
    "Falta en 73 h: comida · mulas",
    "Falta en 105 h: comida · mulas",
    "Mulas que tiene cada pueblo",
  );
  row("---", ...Array.from({ length: 8 }, () => "---:"));
  for (const [what, of] of [
    ["Hasta 150 vecinos", (t) => t.people <= 150],
    ["De 151 a 400", (t) => t.people > 150 && t.people <= 400],
    ["Más de 400", (t) => t.people > 400],
    ["De quien juega", (t) => t.plays],
    ["De quien dejó de jugar", (t) => !t.plays],
  ]) {
    const l = all.filter(of);
    if (!l.length) continue;
    const mid = (k) => show(middle(l.map((t) => t[k])));
    const enough = l.filter((t) => t.gives >= t.eat).length;
    row(
      what,
      l.length,
      mid("men"),
      mid("eat"),
      mid("gives"),
      `${show((100 * enough) / l.length)} %`,
      ...[73, 105].map((h) => {
        const food = middle(l.map((t) => Math.max(0, t.eat - t.gives) * h));
        return `${show(food)} · ${show(Math.ceil(food / rule(295)))}`;
      }),
      mid("mules"),
    );
  }
  w.close();
  for (const end of ["", "-journal"]) rmSync(file + end, { force: true });
}

/** A town that breeds mares until some day and mules from then on: the day in
 * which it has so many mules, and the food that the herd eats then. */
async function breed(level, turn, goals) {
  clock.now = Date.UTC(2027, 1, 1, 12);
  const w = world({ env: { DOMINIOS_SUERTE: "calma" }, random: 7 });
  const go = w.seat("sim-1", {
    emblem: 0,
    faction: 1,
    first: "Sim",
    last: "Uno",
    portrait: 0,
    skill: 1,
  });
  const { data } = await go("estado", { mapa: true });
  await go("fundacion", { name: "Pueblo", province: data.map.lands[1][0] });
  const [{ id }] = w.all("SELECT id FROM town WHERE owner IS NOT NULL");
  const { mundo } = w;
  const found = goals.map(() => [Infinity, 0]);
  const herd = (more) => {
    const town = mundo.town(id);
    Object.assign(town.herd, more);
    town.res = town.res.map(() => 1e5);
    mundo.store(town);
  };
  const town = mundo.town(id);
  town.levels = town.levels.map((n, k) =>
    k === STABLE ? level : PLACES[k] && k !== DITCH ? Math.max(n, 5) : n,
  );
  mundo.store(town);
  herd({
    mares: town.herd.mares + rule(276),
    plan: turn ? [4, 0, 0] : [0, 0, 4],
  });
  for (let h = 6; h <= 24 * 40 && found.at(-1)[0] === Infinity; h += 6) {
    clock.now += 6 * HOUR;
    const now = mundo.town(id);
    mundo.settle(now, clock.now);
    mundo.store(now);
    const all = now.herd.mares + now.herd.horses + now.herd.mules;
    for (const [n, goal] of goals.entries())
      if (now.herd.mules >= goal && found[n][0] === Infinity)
        found[n] = [h / 24, all * rule(272)];
    herd(h >= turn * 24 ? { plan: [0, 0, 4] } : {});
  }
  w.close();
  return found;
}

/** Towns of each size, with the neighbours and the soldiers that the ones of the
 * copy have, and what may change how long they hold out. */
async function towns() {
  const only = value("pueblo");
  const HELD = {
    "Con comida": {},
    "Sin comida": { food: 0 },
    "Con tropa amiga": { friends: 20 },
    "Con tres vicios": { vices: 3 },
  };
  const sizes = SIZES.filter((s) => !only || s.name.startsWith(only));
  const at = (n) => (n === undefined ? "no" : `${show(n, 1)} h`);
  console.log("## Cuánto aguanta un pueblo\n");
  console.log(
    "Horas de reloj desde que acampan hasta que se subleva · hasta que cambia de dueño. Nadie sale a pelear ni negocia.\n",
  );
  row(
    "Pueblo",
    "Lealtad al empezar",
    "Soldados que pide",
    ...Object.keys(HELD),
  );
  row("---", "---:", "---:", ...Object.keys(HELD).map(() => "---:"));
  for (const size of sizes)
    for (const loyal of [100, 60]) {
      const found = [];
      for (const more of Object.values(HELD))
        found.push(await besiege({ ...size, ...more, loyal }));
      row(
        size.name,
        loyal,
        // Friends count as soldiers inside, so they may ask for more.
        [...new Set(found.map((r) => show(r.need)))].join(" o "),
        ...found.map((r) => `${at(r.rose)} · ${at(r.taken)}`),
      );
    }
  const MORE = {
    "Con la lealtad en 30": { loyal: 30 },
    "Lo asaltan y ganan": { storm: true },
    "Con la mitad de los soldados que pide": { part: 0.5 },
  };
  const medium = sizes.find((s) => s.name === "Mediano");
  if (!medium) return;
  console.log("\n## Otros casos, en el mediano con lealtad 60\n");
  row("Caso", "Se cierra", "Se subleva", "Cambia de dueño", "Queda sin pueblo");
  row("---", "---:", "---:", "---:", "---");
  for (const [name, more] of Object.entries(MORE)) {
    const r = await besiege({ ...medium, ...more });
    row(name, at(r.shut), at(r.rose), at(r.taken), r.out ? "sí" : "no");
  }
}

/** A closed town with loyalty 40 and nothing to eat, where one of the two asks
 * for a third of what it makes in a week, and what the other one does: those who
 * play here have to be able to answer. */
async function deals() {
  const { Player } = await import("./jugadores.mjs");
  const conducts = {
    resiste: (await import("./conductas/resiste.mjs")).default,
    sitia: (await import("./conductas/sitia.mjs")).default,
  };
  const hurt = { ...SIZES[1], food: 0, loyal: 40 };
  const terms = { dias: 7, parte: 0.3, que: "ofrecer" };
  console.log("## Un trato para levantar el sitio\n");
  row("Ofrece", "Contesta", "Quien contesta", "Quedó", "Hay tregua");
  row("---", "---", "---", "---", "---");
  for (const [who, other, conduct] of [
    ["Quien sitia", "El sitiado", "resiste"],
    ["El sitiado", "Quien sitia", "sitia"],
  ])
    for (const [how, luck] of [
      ["de los que pactan", 0.1],
      ["de los que no", 0.9],
    ]) {
      let said;
      const deal = async ({ camp, leader, seats, world: w }) => {
        const [from, to] = conduct === "resiste" ? [1, 2] : [2, 1];
        const { data, status } = await seats[from - 1]("cerco", {
          camp,
          ...terms,
        });
        if (status !== 200) throw new Error(data.error);
        const p = new Player(w, `sim-${to}`, {
          conducts: [],
          kind: "fuerte",
          leader: leader(to),
          rnd: () => luck,
        });
        await p.order("estado");
        await conducts[conduct].visit(p);
        const truce = w.all("SELECT 1 FROM tregua").length > 0;
        const [left] = w.all("SELECT 1 FROM campamento WHERE id=?", camp);
        said = [
          truce ? "Se levanta" : left ? "Sigue el sitio" : "Se fueron",
          truce ? "sí" : "no",
        ];
      };
      await besiege({ ...hurt, deal });
      row(who, other, how, ...said);
    }
}

async function besiege(how) {
  const {
    deal,
    food,
    friends = 0,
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
  const seats = [1, 2, 3].map((n) => w.seat(`sim-${n}`, leader(n)));
  const [one] = seats;
  for (const [n, go] of seats.entries()) {
    const { data } = await go("estado", { mapa: true });
    const [province] = data.map.lands[n + 1];
    const { data: said, status } = await go("fundacion", {
      name: "Pueblo",
      province,
    });
    if (status !== 200) throw new Error(said.error);
  }
  const [mine, prey, other] = w.all(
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
    // Enough for all those days, or nothing at all.
    res: town.res.map((_, r) => (r ? 4000 : (food ?? 200_000))),
    troops: town.troops.map((_, k) => (k ? 0 : men)),
    wares: vices
      ? {
          ...town.wares,
          stock: town.wares.stock.map((n, k) => (k < vices ? 5000 : n)),
        }
      : town.wares,
  }));
  if (friends) {
    // Sent by a third one, and fed by the town they are in.
    w.mundo.sql.exec(
      "INSERT INTO auxilio (town,owner,origin,troops,since,until,due) VALUES (?,?,?,?,?,?,?)",
      prey.id,
      "sim-3",
      other.id,
      JSON.stringify([friends, 0, 0]),
      clock.now,
      clock.now + 90 * DAY,
      clock.now + 90 * DAY,
    );
  }
  w.mundo.forgetAll();
  const target = w.mundo.town(prey.id);
  const need = rule(
    551,
    target.people,
    men + friends,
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
    const state = siege && JSON.parse(siege.state);
    if (state?.closed) out.shut ??= now;
    if (deal && state?.closed) {
      const [{ id }] = w.all("SELECT id FROM campamento");
      await deal({ camp: id, leader, seats, world: w });
      break;
    }
    out.forage = Math.max(out.forage ?? 0, state?.forage ?? 0);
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
