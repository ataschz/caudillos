import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { Miniflare } from "miniflare";
import { createServer } from "vite";
import { listen, origin, site } from "./site.mjs";

const DAY = 86_400_000;
/** From the beginning of a season to the next: ninety days and a week. */
const TURN = 97 * DAY;
/** What the first world has written in production. Never to be changed. */
const MAY = Date.parse("2026-12-27T21:39:04.332Z");
const FIRST = "virreinato-2";
const RECALL = /Recuerdos/;
const ANA = /Ana_1/;
const HOLE = `export class Mundo {
  constructor(ctx) { this.sql = ctx.storage.sql; }
  async fetch(request) {
    for (const [query, values] of await request.json()) this.sql.exec(query, ...values);
    return new Response("ok");
  }
}
export default { fetch: () => new Response() };`;

/** The list of worlds, as the server compiles it. */
async function calendar(t) {
  const vite = await createServer({
    appType: "custom",
    configFile: false,
    logLevel: "error",
    optimizeDeps: { noDiscovery: true },
    plugins: [
      {
        enforce: "pre",
        load: async (id) =>
          id.endsWith(".wasm")
            ? `export default new WebAssembly.Module(Uint8Array.from(atob("${(await readFile(id)).toString("base64")}"), (c) => c.charCodeAt(0)))`
            : null,
        name: "rules",
      },
    ],
    server: { middlewareMode: true, watch: null, ws: false },
  });
  t.after(() => vite.close());
  return await vite.ssrLoadModule("/src/mundos.ts");
}

test("The season comes from the clock, to the millisecond", async (t) => {
  const { realmAt, seasonAt, seasons } = await calendar(t);
  const now = (env, at, which) => seasons(env, at)[which].at(-1);
  // The world of today stays in its object until the week of rest is over.
  for (const at of [0, MAY, MAY + 89 * DAY, MAY + 90 * DAY, MAY + TURN - 1]) {
    const { opens, season, starts, store } = now({}, at, 0);
    assert.deepEqual([store, season, starts, opens], [FIRST, 1, MAY, 0]);
  }
  const second = now({}, MAY + TURN, 0);
  assert.deepEqual(
    [second.store, second.season, second.starts],
    [`${FIRST}-t2`, 2, MAY + TURN]
  );
  assert.equal(now({}, MAY + 2 * TURN - 1, 0).season, 2);
  assert.equal(now({}, MAY + 2 * TURN, 0).store, `${FIRST}-t3`);

  // At double speed ninety days are forty five, and the week is as long.
  const opened = Date.parse("2027-01-02T21:00:00-03:00");
  const env = { DOMINIOS_DOBLE: "2027-01-02T21:00:00-03:00" };
  const fast = 52 * DAY;
  for (const [at, season, store] of [
    [opened - 1, 1, "virreinato-doble"],
    [opened + fast - 1, 1, "virreinato-doble"],
    [opened + fast, 2, "virreinato-doble-t2"],
    [opened + 2 * fast, 3, "virreinato-doble-t3"],
  ]) {
    const realm = now(env, at, 1);
    assert.deepEqual([realm.season, realm.store], [season, store]);
    assert.equal(realm.starts, opened + (season - 1) * fast);
  }

  // Without a date there is nothing to count.
  for (const no of [{}, { DOMINIOS_DOBLE: "" }, { DOMINIOS_DOBLE: "pronto" }]) {
    const { opens, season, starts, store } = now(no, MAY + 10 * TURN, 1);
    assert.deepEqual(
      [opens, season, starts, store],
      [null, 1, null, "virreinato-doble"]
    );
  }
  assert.equal(seasonAt(null, 2, MAY), 1);
  // A battle from before worlds and seasons were written on it.
  assert.equal(realmAt({}).store, FIRST);
});

/** The whole site on a disk that is kept. `move` closes it and opens it again
 * as if so many days had gone by, for the clock and for what is written. */
async function country(t, days, more = {}) {
  const folder = await mkdtemp(join(tmpdir(), "temporadas-"));
  t.after(() => rm(folder, { force: true, recursive: true }));
  const DOMINIOS_AUTH_SECRET = randomBytes(32).toString("base64");
  const may = Date.now() - days * DAY;
  const disk = {
    d1Persist: `${folder}/d1`,
    durableObjectsPersist: `${folder}/do`,
    ratelimits: {
      DOMINIOS_JUEGO: { simple: { limit: 5000, period: 60 } },
      DOMINIOS_LIMIT: { simple: { limit: 5000, period: 60 } },
    },
  };
  let here;
  const open = async (first, empty) => {
    here = await site(
      { after: (f) => t.after(() => f().catch(() => undefined)) },
      {
        DOMINIOS_AUTH_SECRET,
        DOMINIOS_MAYO: String(first),
        DOMINIOS_SUERTE: "calma",
        ...more,
      },
      5000,
      undefined,
      disk,
      empty
    );
  };
  await open(may, true);
  /** Straight to the disk of the first season, while nobody is awake. */
  const write = async (queries) => {
    const mf = new Miniflare({
      compatibilityDate: "2025-09-02",
      durableObjects: {
        DOMINIOS_MUNDO: { className: "Mundo", useSQLite: true },
      },
      durableObjectsPersist: disk.durableObjectsPersist,
      modules: true,
      script: HOLE,
    });
    const all = await mf.getDurableObjectNamespace("DOMINIOS_MUNDO");
    const { ok } = await all.get(all.idFromName(FIRST)).fetch("https://m/", {
      body: JSON.stringify(queries),
      method: "POST",
    });
    await mf.dispose();
    assert.ok(ok);
  };
  /** `written` is how long ago the world itself says that it began. */
  const move = async (ago, queries = [], written = ago) => {
    await here.mf.dispose();
    const now = Date.now();
    const [first, own] = [ago, written].map((n) => now - n * DAY);
    await write([["UPDATE era SET start=?", [own]], ...queries]);
    await open(first, false);
    return first;
  };
  const call = async (action, body, cookie = "", expected = 200) => {
    const res = await here.mf.dispatchFetch(
      `${origin}/api/dominios/${action}`,
      {
        body: JSON.stringify(body),
        headers: { "content-type": "application/json", cookie, origin },
        method: "POST",
      }
    );
    const data = await res.json();
    assert.equal(res.status, expected, `${action} ${data.error ?? ""}`);
    return { ...data, cookie: res.headers.get("set-cookie")?.split(";")[0] };
  };
  const join_ = async (name, faction) => {
    const password = randomBytes(18).toString("hex");
    const { cookie } = await call("register", { name, password });
    const caudillo = {
      emblem: 1,
      faction,
      first: "Ana",
      last: "Sosa",
      portrait: 1,
      skill: 1,
      story: "",
    };
    const lead = (change, revision, expected) =>
      call(
        "caudillo",
        {
          name,
          caudillo: { ...caudillo, ...change },
          caudilloRevision: revision,
        },
        cookie,
        expected
      );
    await lead({}, 0);
    return {
      cookie,
      forget: () => call("delete", { name, password }, cookie),
      lead,
      look: () => call("session", {}, cookie),
      play: (order, season, expected) =>
        call("mundo", { name, order, season }, cookie, expected),
      talk: async () => {
        const line = listen(
          await here.mf.dispatchFetch(`${origin}/api/dominios/charla`, {
            headers: { cookie, origin, upgrade: "websocket" },
          })
        );
        return { ...line, hello: await line.next((m) => m.t === "hola") };
      },
    };
  };
  const ask = async (store, action, body = {}) => {
    const all = await here.mf.getDurableObjectNamespace("DOMINIOS_MUNDO");
    const res = await all
      .get(all.idFromName(store))
      .fetch(`https://mundo/${action}`, {
        body: JSON.stringify(body),
        method: "POST",
      });
    return await res.json();
  };
  const rows = async (query) => (await here.db.prepare(query).all()).results;
  const night = async (query, enough) => {
    await (await here.mf.getWorker()).scheduled({ cron: "17 7 * * *" });
    for (let n = 0; n < 100; n++) {
      const found = await rows(query);
      if (enough(found)) {
        return found;
      }
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error(`Never: ${query}`);
  };
  return { ask, call, join: join_, move, night, rows };
}

const KEPT = `SELECT username AS who, world, season, faction, place, points, towns, cities, hero
  FROM recuerdo JOIN "user" u ON u.id=user_id ORDER BY username`;
const found = { name: "Rincon", op: "fundacion", province: 2 };
const id = (who) => `(SELECT id FROM player WHERE user='${who}')`;
/** Ana holds two cities of the winners, and Leo went second. */
const ending = [
  [`UPDATE town SET owner=${id("Ana_1")} WHERE city IN (1,2)`, []],
  ["UPDATE marcador SET at=?", [Date.now()]],
  ...[
    ["''", 3, 500],
    [id("Ana_1"), 3, 212.4],
    ["''", 2, 90],
    [id("Leo_1"), 2, 90],
  ].map(([who, faction, n]) => [
    `INSERT INTO puntos VALUES (${who},?,?)`,
    [faction, n],
  ]),
];

test("A season ends, its world rests and everybody begins again in another", async (t) => {
  const { ask, call, join: enter, move, night, rows } = await country(t, 80);
  const [ana, leo, eva] = [
    await enter("Ana_1", 3),
    await enter("Leo_1", 2),
    // Never had anything.
    await enter("Eva_1", 1),
  ];
  await ana.play(found);
  await leo.play({ ...found, province: 1 });
  await eva.play({ op: "estado" });
  const chat = await ana.talk();
  chat.send({ room: "faccion", t: "decir", text: "Plan de antes" });
  chat.send({ room: "@Eva_1", t: "decir", text: "Nadie" });
  chat.close();
  // While it is played nobody takes anything.
  await night("SELECT 1 FROM backup", (r) => r.length > 0);
  assert.deepEqual(await rows(KEPT), []);

  // Three days after the end, in the week of rest.
  let may = await move(93, ending);
  const over = await ana.play({ marcador: true, op: "estado" }, 1);
  assert.equal(over.era.next, may + TURN);
  assert.ok(over.marcador.final);
  const kept = [
    {
      cities: 2,
      faction: 3,
      hero: 1,
      place: 1,
      points: 212,
      season: 1,
      towns: 1,
      who: "ana_1",
      world: "uno",
    },
    {
      cities: 0,
      faction: 2,
      hero: 0,
      place: 2,
      points: 90,
      season: 1,
      towns: 1,
      who: "leo_1",
      world: "uno",
    },
  ];
  assert.deepEqual(await night(KEPT, (r) => r.length > 0), kept);
  // Another night brings what is missing and does not touch the rest.
  await call("session", {}, ana.cookie);
  await rows("UPDATE recuerdo SET points=7 WHERE faction=3");
  await rows("DELETE FROM recuerdo WHERE faction=2");
  const again = await night(KEPT, (r) => r.length > 1);
  assert.deepEqual(
    again.map((r) => r.points),
    [7, 90]
  );

  // The next one has begun. A page of the one before finds out, and so does one
  // that is older than the seasons.
  may = await move(98);
  for (const season of [1, undefined]) {
    const no = await ana.play({ ...found, name: "Tarde" }, season, 409);
    assert.equal(no.turned, true);
  }
  const { caudillo, keepsakes, worlds } = await ana.look();
  assert.equal(worlds[0].season, 2);
  assert.equal(caudillo.first, "Ana");
  assert.equal(keepsakes.length, 1);
  assert.deepEqual([keepsakes[0].season, keepsakes[0].place], [1, 1]);
  assert.deepEqual((await eva.look()).keepsakes, []);
  const fresh = await ana.play({ op: "estado" }, 2);
  assert.deepEqual([fresh.towns, fresh.reports], [[], []]);
  // It began when it had to, not when she came.
  assert.equal(fresh.era.start, may + TURN);
  assert.equal(fresh.era.chapter, 3);

  // The caudillo can change without a town, and so can the side.
  await ana.lead({ first: "Juana" }, 1);
  assert.equal((await ana.play({ faction: 4, op: "bando" }, 2)).faction, 4);
  assert.equal((await ana.look()).caudillo.faction, 4);
  const mate = await leo.play({ faction: 4, op: "bando" }, 2);
  assert.equal(mate.faction, 4);
  const [town] = (await ana.play({ ...found, name: "Nuevo", province: 10 }, 2))
    .towns;
  assert.equal(town.name, "Nuevo");
  await leo.play({ ...found, province: 9 }, 2);
  const [a, l] = [await ana.talk(), await leo.talk()];
  assert.deepEqual(
    a.hello.rooms.map((r) => [r.room, r.messages.length]),
    [
      ["mundo", 0],
      ["faccion", 0],
    ]
  );
  a.send({ room: "faccion", t: "decir", text: "Plan de ahora" });
  const { message } = await l.next((m) => m.t === "mensaje");
  assert.deepEqual([message.text, message.faction], ["Plan de ahora", 4]);
  a.close();
  l.close();
  await ana.play({ faction: 1, op: "bando" }, 2, 409);
  // Editing them later with the side of the account does not get stuck either.
  await ana.lead({ faction: 3, first: "Eva" }, 2);
  assert.equal((await ana.play({ op: "estado" }, 2)).faction, 4);
  const { open } = await call("mundos", { name: "Leo_1" }, leo.cookie);
  assert.deepEqual([open[0].season, open[0].people], [2, 2]);

  // The one before is as it was left.
  const { tables } = await ask(FIRST, "respaldo");
  assert.equal(tables.town.filter((r) => r.owner).length, 4);
  assert.deepEqual(
    tables.era.map((e) => e.start),
    [may]
  );
  assert.deepEqual(await rows(KEPT), again);

  // Whoever leaves for good leaves both, and only their points stay.
  await ana.forget();
  assert.deepEqual(
    (await rows(KEPT)).map((r) => r.who),
    ["leo_1"]
  );
  for (const store of [FIRST, `${FIRST}-t2`]) {
    const all = await ask(store, "respaldo");
    assert.doesNotMatch(JSON.stringify(all.tables), ANA);
  }
  const left = (await ask(FIRST, "respaldo")).tables.puntos;
  assert.equal(left.find((p) => p.faction === 3 && !p.owner).n, 500);

  // And if their towns stayed behind in the one before, a night frees them.
  await rows(`DELETE FROM "user" WHERE username='leo_1'`);
  await call("session", {}, eva.cookie);
  await night("SELECT 1 FROM backup", (r) => r.length > 0);
  for (let n = 0; n < 100; n++) {
    const { ids } = await ask(FIRST, "caudillos");
    if (ids.length < 2) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert.fail("Leo is still there");
});

test("Nobody leaves a world that says it is still being played", async (t) => {
  const { ask, join: enter, move } = await country(t, 80);
  const ana = await enter("Ana_1", 3);
  await ana.play(found);
  // The list says that three seasons went by, and the world that it is on its
  // day 60: the world is right.
  for (const [list, own] of [
    [98, 60],
    [98, 96],
    [300, 60],
  ]) {
    await move(list, [], own);
    const { worlds } = await ana.look();
    assert.equal(worlds[0].season, 1, `${list} and ${own}`);
    const { era, towns } = await ana.play({ op: "estado" }, 1);
    assert.deepEqual(
      towns.map((x) => x.name),
      ["Rincon"]
    );
    assert.ok(era.next > Date.now());
    await ana.play({ op: "estado" }, 2, 409);
  }
  // The other way around, it waits for the list.
  await move(60, [], 300);
  assert.equal((await ana.look()).worlds[0].season, 1);
  assert.equal((await ana.play({ op: "estado" }, 1)).towns.length, 1);
  assert.equal((await ask(FIRST, "caudillos")).ids.length, 1);
});

test("What could not be kept in time is read later from the old world", async (t) => {
  const { join: enter, move, night, rows } = await country(t, 80);
  const [ana, leo] = [await enter("Ana_1", 3), await enter("Leo_1", 2)];
  await ana.play(found);
  await leo.play({ ...found, province: 1 });
  await move(93, ending);
  await rows("ALTER TABLE recuerdo RENAME TO ausente");
  const [fault] = await night("SELECT text FROM fault", (r) => r.length > 0);
  assert.match(fault.text, RECALL);
  // Nobody is left out because of that.
  assert.deepEqual((await ana.look()).keepsakes, []);
  await move(98);
  await ana.play({ op: "estado" }, 2);
  await rows("ALTER TABLE ausente RENAME TO recuerdo");
  const kept = await night(KEPT, (r) => r.length > 0);
  assert.deepEqual(
    kept.map((k) => [k.who, k.season, k.points, k.hero]),
    [
      ["ana_1", 1, 212, 1],
      ["leo_1", 1, 90, 0],
    ]
  );
});

test("The double speed world turns after forty five days and a week", async (t) => {
  const opened = Date.now() - 53 * DAY;
  const { call, join: enter } = await country(t, 1, {
    DOMINIOS_DOBLE: new Date(opened).toISOString(),
  });
  const ana = await enter("Ana_1", 3);
  const { worlds } = await ana.look();
  assert.deepEqual(
    worlds.map((w) => w.season),
    [1, 2]
  );
  const order = { name: "Ana_1", order: { op: "estado" }, world: "doble" };
  await call("mundo", { ...order, season: 1 }, ana.cookie, 409);
  const { era, prisa } = await call(
    "mundo",
    { ...order, season: 2 },
    ana.cookie
  );
  assert.deepEqual(
    [era.start, era.next, prisa],
    [opened + 52 * DAY, opened + 104 * DAY, 2]
  );
});
