import assert from "node:assert/strict";
import { cp, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Miniflare } from "miniflare";
import { HOMELANDS } from "../../reglas/tierras.js";
import { site } from "./site.mjs";

// Worlds that were already going on in 2026: ten works, four goods and no land.
const SCHEMA = [
  "CREATE TABLE player (id TEXT PRIMARY KEY, user TEXT NOT NULL, leader TEXT NOT NULL, shield INTEGER NOT NULL, home INTEGER NOT NULL, healed INTEGER NOT NULL)",
  "CREATE TABLE town (id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT, name TEXT NOT NULL, x INTEGER NOT NULL, y INTEGER NOT NULL, city INTEGER NOT NULL, levels TEXT NOT NULL, res TEXT NOT NULL, at INTEGER NOT NULL, troops TEXT NOT NULL, rest INTEGER NOT NULL, UNIQUE (x, y))",
  "CREATE TABLE march (id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL, kind TEXT NOT NULL, origin INTEGER NOT NULL, x INTEGER NOT NULL, y INTEGER NOT NULL, fx INTEGER NOT NULL, fy INTEGER NOT NULL, troops TEXT NOT NULL, hero INTEGER NOT NULL, loot TEXT NOT NULL, name TEXT NOT NULL, play INTEGER NOT NULL, foeplay INTEGER NOT NULL DEFAULT 0, depart INTEGER NOT NULL, arrive INTEGER NOT NULL)",
];
const HOLE = `export class Mundo {
  constructor(ctx) { this.sql = ctx.storage.sql; }
  async fetch(request) {
    const found = [];
    for (const [query, values] of await request.json()) found.push(this.sql.exec(query, ...values).toArray());
    return Response.json(found);
  }
}
export default { fetch: () => new Response() };`;

export const rules = async () => {
  const { exports: blood } = new WebAssembly.Instance(
    new WebAssembly.Module(await readFile("../reglas/engine.wasm"))
  );
  return (op, a = 0, b = 0, c = 0, d = 0, e = 0) =>
    blood.rule(op, a, b, c, d, e);
};

/** What a town gives for what it would, with as loyal as it is. Until the
 * revision there is no such thing. */
export const zeal = (rule, { loyalty }) =>
  loyalty ? rule(501, loyalty.value) : 1;

/** What the works of a town would bring to the table, whatever its loyalty adds
 * or takes: what is left, and what its people and its `troops` eat. The four
 * youngest groups eat less. */
export const harvest = (rule, town, troops = 0) => {
  const { folk, people, rates } = town;
  const young = folk.slice(0, 4).reduce((a, b) => a + b, 0);
  const all = rates[0] + (people - young * (1 - rule(131))) * rule(88) + troops;
  return Math.round((all / zeal(rule, town)) * 1e6) / 1e6;
};

/** Whether somebody can walk so many cells to the east without finding a river
 * or a ridge, so that distances are easy to tell. */
export const dry = (rule, x, y, far) =>
  Array.from({ length: far }, (_, n) => x + n).every(
    (at) => !rule(601, at, y, at + 1, y)
  );

/** What it costs to go from one cell to another, and through where: as everybody
 * goes until the revision, or as `who` does from that day on. */
export const ways = async () => {
  const { exports: blood } = new WebAssembly.Instance(
    new WebAssembly.Module(await readFile("../reglas/engine.wasm"))
  );
  const size = 348_000;
  const page = blood.memory.grow(Math.ceil((size * 8) / 65_536)) * 65_536;
  return (from, to, around = [], who = 3, shy = []) => {
    const buffer = new Float64Array(blood.memory.buffer, page, size);
    buffer.set([around.length, ...around.flat()], 339_264);
    buffer.set([shy.length, ...shy.flat()], 340_000);
    const cost = blood.way(page, size, ...from, ...to, who);
    const cells = Array.from({ length: buffer[340_800] }, (_, n) => {
      const cell = buffer[340_801 + n * 2];
      return [cell % 228, Math.floor(cell / 228)];
    });
    return { cells, cost };
  };
};

const HOUR = 3_600_000;
/** People come, and animals are born, when the clock strikes the hour. A town
 * that is already up to date until tomorrow does not notice, however long a test
 * takes. To be written in its column `at`. */
export const settled = () => Date.now() + 24 * HOUR;
/** What the towns have stands still, however long a test takes: only an order, or
 * whoever gets there, changes it. */
export const still = () => `UPDATE town SET at=${settled()}`;
/** Whoever is on the way has been there for some time more, and so have the
 * orders that go after them. */
export const later = (ms) => [
  `UPDATE march SET depart=depart-?1, arrive=arrive-?1, trip=${[
    "word",
    "aim",
  ].reduce(
    (trip, what) =>
      `iif(json_extract(trip,'$.${what}') IS NULL, ${trip}, json_set(${trip},'$.${what}.at',json_extract(trip,'$.${what}.at')-?1))`,
    "trip"
  )}`,
  [ms],
];
/** Whoever is on the way gets there now, having walked all of it and looked
 * halfway at whatever they were sent to see. */
export const landed = () => {
  const now = Date.now();
  return `UPDATE march SET depart=depart+${now}-arrive, arrive=${now},
    trip=iif(json_extract(trip,'$.aim') IS NULL, trip, json_set(trip,'$.aim.at',json_extract(trip,'$.aim.at')+${now}-arrive))`;
};
/** And this looks twice at something that happened until now, with the same
 * hours each time: if the clock struck in between, it looks again. */
export async function sameHour(look) {
  const hour = () => Math.floor(Date.now() / HOUR);
  for (;;) {
    const began = hour();
    const found = await look();
    if (hour() === began) {
      return found;
    }
  }
}

/** What a world is told for the general revision to have begun some days ago. */
export const revised = (days) => ({
  DOMINIOS_REVISION: new Date(Date.now() - days * 86_400_000).toISOString(),
});

/** The first province where a faction may begin. */
export const landFor = (faction) => HOMELANDS[faction][0];

const insert = (table, row) => {
  const values = Object.values(row).map((v) =>
    v && typeof v === "object" ? JSON.stringify(v) : v
  );
  const holes = values.map(() => "?").join();
  return [
    `INSERT INTO ${table} (${Object.keys(row)}) VALUES (${holes})`,
    values,
  ];
};

export const seat = (n, faction = n % 5) => ({
  caudillo: {
    emblem: 0,
    faction,
    first: "Ñata",
    last: "Sosa",
    portrait: 0,
    skill: 1,
  },
  id: `persona-${n}`,
  user: `Persona${n}`,
});

/** Writes an old world on disk and wakes it up with the worker of today.
 * `alive` opens it again, as many times as needed, and `write` changes what is
 * on the disk between one time and the next. */
export async function past(t, { factions = [], rows, warned = false, world }) {
  const original = await mkdtemp(join(tmpdir(), "caudillos-"));
  let folder = original;
  t.after(() => rm(original, { force: true, recursive: true }));
  const copy = async () => {
    const target = await mkdtemp(join(tmpdir(), "caudillos-copy-"));
    t.after(() => rm(target, { force: true, recursive: true }));
    await cp(original, target, { recursive: true });
    folder = target;
  };
  const seats = factions.map((faction, n) => seat(n, faction));
  // Straight to the disk of the world, while nobody is awake. It gives back what
  // each of the queries found.
  const write = async (queries) => {
    const mf = new Miniflare({
      compatibilityDate: "2025-09-02",
      durableObjects: {
        DOMINIOS_MUNDO: { className: "Mundo", useSQLite: true },
      },
      durableObjectsPersist: folder,
      modules: true,
      script: HOLE,
    });
    const all = await mf.getDurableObjectNamespace("DOMINIOS_MUNDO");
    const answer = await all
      .get(all.idFromName(world))
      .fetch("https://mundo/", {
        body: JSON.stringify(queries),
        method: "POST",
      });
    const found = answer.ok && (await answer.json());
    await mf.dispose();
    assert.ok(found);
    return found;
  };
  await write([
    ...SCHEMA.map((q) => [q, []]),
    ...seats.map(({ caudillo, id, user }) =>
      insert("player", {
        healed: 0,
        home: 0,
        id,
        leader: caudillo,
        shield: 0,
        user,
      })
    ),
    ...rows.map(([table, row]) => insert(table, row)),
  ]);
  const alive = async (bindings = {}, outside = undefined) => {
    const now = await site(
      { after: (f) => t.after(() => f().catch(() => undefined)) },
      { DOMINIOS_SUERTE: "calma", ...bindings },
      150,
      outside,
      { durableObjectsPersist: folder }
    );
    const worlds = await now.mf.getDurableObjectNamespace("DOMINIOS_MUNDO");
    const ask = async (action, body = {}, name = world) => {
      const res = await worlds
        .get(worlds.idFromName(name))
        .fetch(`https://mundo/${action}`, {
          body: JSON.stringify(body),
          method: "POST",
        });
      return { data: await res.json(), status: res.status };
    };
    const play = async (n, order, name = world) => {
      const { data, status } = await ask(
        "orden",
        { order, seat: seats[n] },
        name
      );
      // Everybody who comes from an old world is told about the firewood. Only
      // lena.test.mjs is about that.
      if (!warned && data?.reports) {
        data.reports = data.reports.filter((r) => r.kind !== "lena");
      }
      return { data, status };
    };
    return { ask, close: () => now.mf.dispose(), db: now.db, mf: now.mf, play };
  };
  return { alive, copy, write };
}
