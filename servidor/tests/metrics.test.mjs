import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { endpoint, makeOwner, ownerConfig } from "./panel.mjs";
import { origin, site } from "./site.mjs";

const PHONE = "Mozilla/5.0 (Linux; Android 14) Mobile";
const DAY = 86_400_000;
const OBEYED = /case "([a-z]+)":/g;
const LISTED = /"([a-z]+)"/g;
const dayOf = (time) => new Date(time - DAY / 8).toISOString().slice(0, 10);

test("The old addresses lead to the new ones", async (t) => {
  const { mf } = await site(t);
  const goes = async (from) => {
    const res = await mf.dispatchFetch(from, { redirect: "manual" });
    return [res.status, res.headers.get("location")];
  };
  assert.deepEqual(await goes(`${origin}/dominios?sala=ABCDE`), [
    301,
    `${origin}/?sala=ABCDE`,
  ]);
  assert.deepEqual(await goes(`${origin}/dominios/panel`), [
    302,
    "https://panel.caudillos.xyz/",
  ]);
  assert.deepEqual(await goes("http://caudillos.xyz/?sala=ABCDE"), [
    301,
    `${origin}/?sala=ABCDE`,
  ]);
  assert.deepEqual(await goes("https://www.caudillos.xyz/panel"), [
    302,
    "https://panel.caudillos.xyz/",
  ]);
});

test("Only the owner sees the numbers of the game", async (t) => {
  const { db, mf } = await site(t, {
    ...ownerConfig,
    DOMINIOS_SUERTE: "calma",
  });
  const call = async (action, body, who, expected = 200) => {
    const { url, from } = endpoint(action);
    const res = await mf.dispatchFetch(url, {
      body: JSON.stringify({ name: who?.name ?? "nobody", ...body }),
      headers: {
        "content-type": "application/json",
        cookie: who?.cookie ?? "",
        origin: from,
        "user-agent": who?.agent ?? "Mozilla/5.0 (X11; Linux)",
      },
      credentials: "omit",
      method: "POST",
    });
    const data = await res.json();
    assert.equal(res.status, expected, `${action} ${data.error ?? ""}`);
    return { ...data, cookie: res.headers.get("set-cookie")?.split(";")[0] };
  };
  const join = async (name, agent) => {
    const password = randomBytes(18).toString("hex");
    const { cookie } = await call("register", { name, password });
    const who = { agent, cookie, name, password };
    await call(
      "caudillo",
      {
        caudillo: {
          emblem: 1,
          faction: 2,
          first: "Ana",
          last: "Paz",
          portrait: 1,
          skill: 1,
          story: "",
        },
        caudilloRevision: 0,
      },
      who
    );
    return who;
  };
  // Visits are written after the answer.
  const until = async (query, want) => {
    for (let n = 0; n < 50; n++) {
      const row = await db.prepare(query).first();
      if (want(row)) {
        return row;
      }
      await new Promise((resolve) => setTimeout(resolve, 40));
    }
    assert.fail(query);
  };

  await call("session", {});
  await until("SELECT n FROM tally WHERE what='puerta'", (r) => r?.n === 1);
  // The game that opens from the landing is still the same visit.
  await call("session", { from: "portada", seen: true });
  await until("SELECT n FROM arrival WHERE link='portada'", (r) => r?.n === 1);
  await until("SELECT n FROM tally WHERE what='puerta'", (r) => r?.n === 1);
  await db.exec("DELETE FROM arrival");

  const owner = await join("owner");
  const guest = await join("guest", PHONE);
  // Nobody else learns that there is a panel.
  for (const action of [
    "metricas",
    "respaldo",
    "enlinea",
    "jugadores",
    "jugador",
    "apartar",
  ]) {
    const body = { act: "apartar", fresh: true, who: "owner" };
    await call(action, body, undefined, 401);
    assert.deepEqual(await call(action, body, guest, 404), {
      cookie: undefined,
      error: "Ruta desconocida.",
    });
  }
  await db.exec(
    `INSERT INTO staff (user_id) SELECT id FROM "user" WHERE username='owner'`
  );
  await makeOwner(db, "owner");
  assert.equal((await call("session", {}, guest)).staff, undefined);
  assert.equal((await call("session", {}, owner)).staff, true);

  // Looking is not playing, and asking twice in a minute is one minute.
  const order = (who, o) => call("mundo", { order: o }, who);
  await order(guest, { op: "estado" });
  await order(guest, { op: "estado" });
  await order(guest, { name: "Los Sauces", op: "fundacion", province: 5 });
  const seen = await until(
    `SELECT v.* FROM visit v JOIN "user" u ON u.id=v.user_id WHERE u.name='guest'`,
    (r) => r?.orders === 1
  );
  assert.deepEqual([seen.minutes, seen.mobile], [1, 1]);
  // A gap of two minutes inside a battle counts as two; an hour, as a new visit.
  for (const [gap, minutes] of [
    [2 * 60_000, 3],
    [3_600_000, 4],
  ]) {
    await db.exec(
      `UPDATE visit SET last=last-${gap} WHERE user_id='${seen.user_id}'`
    );
    await order(guest, { op: "estado" });
    await until(
      `SELECT minutes FROM visit WHERE user_id='${seen.user_id}'`,
      (r) => r.minutes === minutes
    );
  }

  const good = {
    cap: 60,
    fps: 59.5,
    low: 48,
    ping: 90,
    scene: "batalla",
    seconds: 200,
    work: 4.2,
  };
  await call(
    "pulso",
    {
      pulse: {
        errors: ["TypeError: x\n is not a function", "", 7],
        gpu: "Mali G57",
        scenes: [good, { ...good, fps: 22 }],
      },
    },
    guest
  );
  await call(
    "pulso",
    {
      pulse: {
        errors: "no",
        scenes: [
          { ...good, fps: "60" },
          { ...good, scene: "otra" },
        ],
      },
    },
    guest
  );
  await call("pulso", {}, guest);
  await call("pulso", {}, undefined, 401);

  // Somebody who arrived ten days ago and came back the next day.
  const born = Date.now() - 10 * DAY;
  await db
    .prepare(`UPDATE "user" SET "createdAt"=? WHERE name='guest'`)
    .bind(new Date(born).toISOString())
    .run();
  const insert = db.prepare(
    "INSERT INTO visit (day,user_id,first,last,minutes,orders,mobile) VALUES (?,?,1,1,5,1,0)"
  );
  await insert.bind(dayOf(born), seen.user_id).run();
  const fresh = { fresh: true };
  const before = await call("metricas", fresh, owner);
  assert.deepEqual(before.cohorts, [
    { d1: 0, d3: 0, d7: 0, day: dayOf(born), n: 1 },
  ]);
  await insert.bind(dayOf(born + DAY), seen.user_id).run();

  // Asking again in a minute answers with what was already counted.
  assert.deepEqual((await call("metricas", {}, owner)).cohorts, before.cohorts);
  const m = await call("metricas", fresh, owner);
  const copy = await call("respaldo", {}, owner);
  assert.equal(copy.tables.town.filter((r) => r.owner).length, 1);
  assert.ok(copy.tables.player.length && copy.at > 0);

  // Every night the same copy stays in the database, for a week.
  for (let n = 1; n <= 8; n++) {
    await db
      .prepare("INSERT INTO backup (day,part,data) VALUES (?,0,'{}')")
      .bind(`2020-01-0${n}`)
      .run();
  }
  const worker = await mf.getWorker();
  await worker.scheduled({ cron: "17 7 * * *" });
  await until("SELECT COUNT(*) AS n FROM backup", (r) => r?.n === 7);
  const kept = await db
    .prepare("SELECT data FROM backup ORDER BY day DESC, part")
    .first();
  assert.deepEqual(JSON.parse(kept.data).tables.town, copy.tables.town);
  assert.deepEqual(m.cohorts, [
    { d1: 1, d3: 0, d7: 0, day: dayOf(born), n: 1 },
  ]);
  // The owner is not a player.
  const { accounts, apart, day, month, today, week, weekBefore } = m.people;
  assert.deepEqual(
    { accounts, apart, day, month, today, week, weekBefore },
    {
      accounts: 1,
      apart: 1,
      day: 1,
      month: 1,
      today: 0,
      week: 1,
      weekBefore: 1,
    }
  );
  assert.equal(m.people.since, dayOf(born));
  assert.equal(m.days.length, 3);
  assert.deepEqual(
    [m.days.at(-1).active, m.days.at(-1).fresh, m.days.at(-1).played],
    [1, 0, 1]
  );
  assert.deepEqual(m.funnel.week.steps[0], { n: 0, step: "cuenta" });
  assert.deepEqual(m.funnel.month, {
    back: { due: 1, n: 1 },
    steps: [
      { n: 1, step: "cuenta" },
      { n: 1, step: "caudillo" },
      { n: 1, step: "pueblo" },
      { n: 0, step: "obra" },
      { n: 0, step: "tropa" },
      { n: 0, step: "ataque" },
    ],
  });
  assert.equal(m.world.rulers, 1);
  assert.deepEqual(
    m.world.factions.map((f) => [f.faction, f.players, f.towns]),
    [
      [0, 0, 0],
      [1, 0, 0],
      [2, 1, 1],
      [3, 0, 0],
      [4, 0, 0],
    ]
  );
  assert.equal(m.world.cells.length, 1);
  assert.equal(m.ages[0].from, 8);
  assert.ok(m.tallies.some((r) => r.what === "orden:fundacion" && r.n === 1));
  assert.ok(!m.tallies.some((r) => r.what === "orden:inventada"));
  assert.ok(m.read.base > 0 && m.read.world > 0);
  const [speed] = m.speed;
  assert.equal(m.speed.length, 1);
  assert.deepEqual([speed.name, speed.n, speed.slow], ["batalla:1", 2, 1]);
  assert.equal(m.machines[0].name, "Mali G57");
  assert.deepEqual(
    m.errors.map((e) => e.text),
    ["TypeError: x is not a function"]
  );
  assert.deepEqual([m.faults.n, m.pings.length], [1, 1]);
  assert.deepEqual(m.graphics, []);
  // Nothing that identifies an account leaves the server.
  assert.ok(!JSON.stringify(m).includes(seen.user_id));
  assert.ok(!JSON.stringify(m).includes("guest"));

  // Leaving takes the visits along.
  await call("delete", { password: guest.password }, guest);
  assert.equal(
    (
      await db
        .prepare("SELECT COUNT(*) AS n FROM visit WHERE user_id=?")
        .bind(seen.user_id)
        .first()
    ).n,
    0
  );

  // An account deleted while the world was away leaves its towns that night.
  const late = await join("late");
  await order(late, { name: "Tarde", op: "fundacion", province: 5 });
  const worlds = await mf.getDurableObjectNamespace("DOMINIOS_MUNDO");
  const rulers = async () => {
    const res = await worlds
      .get(worlds.idFromName("virreinato-2"))
      .fetch("https://mundo/caudillos", { body: "{}", method: "POST" });
    return (await res.json()).ids.length;
  };
  assert.equal(await rulers(), 1);
  await worker.scheduled({ cron: "17 7 * * *" });
  await new Promise((resolve) => setTimeout(resolve, 500));
  assert.equal(await rulers(), 1);
  await db.prepare(`DELETE FROM "user" WHERE username='late'`).run();
  await worker.scheduled({ cron: "17 7 * * *" });
  for (let n = 0; n < 50 && (await rulers()); n++) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.equal(await rulers(), 0);
});

test("Each link says who came, who joined and who stays", async (t) => {
  const { db, mf } = await site(t, {
    ...ownerConfig,
    DOMINIOS_SUERTE: "calma",
  });
  const call = async (action, body, cookie = "", expected = 200) => {
    const { url, from } = endpoint(action);
    const res = await mf.dispatchFetch(url, {
      body: JSON.stringify(body),
      headers: { "content-type": "application/json", cookie, origin: from },
      method: "POST",
    });
    const data = await res.json();
    assert.equal(res.status, expected, `${action} ${data.error ?? ""}`);
    return { ...data, cookie: res.headers.get("set-cookie")?.split(";")[0] };
  };
  // Counting happens after the answer.
  const until = async (query, n) => {
    let seen;
    for (let k = 0; k < 50 && seen !== n; k++) {
      await new Promise((resolve) => setTimeout(resolve, 40));
      seen = (await db.prepare(query).first()).n;
    }
    assert.equal(seen, n, query);
  };
  const password = randomBytes(18).toString("hex");
  const join = async (name, from) => {
    const { cookie } = await call("register", { from, name, password });
    return { cookie, name };
  };
  const total = "SELECT COALESCE(SUM(n),0) AS n FROM arrival";

  const owner = await join("owner");
  await db.exec(
    `INSERT INTO staff (user_id) SELECT id FROM "user" WHERE username='owner'`
  );
  await db.exec(
    `INSERT INTO panel_roles SELECT id,'admin','seed',1 FROM "user" WHERE username='owner'`
  );
  const origins = async () =>
    (await call("metricas", { fresh: true, name: "owner" }, owner.cookie))
      .origins;
  assert.deepEqual(await origins(), []);

  for (const from of ["x-video", "x-video", "reddit", "x-video"]) {
    await call("session", { from });
  }
  await until(total, 4);
  // What is not a label counts as a visit and nothing else.
  for (const from of ["<b>", "X", "", 7, null, { a: 1 }, "a".repeat(31)]) {
    await call("session", { from });
  }
  await until("SELECT n FROM tally WHERE what='puerta'", 11);
  await until(total, 4);
  // Who is already in does not arrive.
  await call("session", { from: "x-video" }, owner.cookie);

  const stays = await join("stays", "x-video");
  await join("leaves", "x-video");
  await join("invents", "nunca-visto");
  await until("SELECT COUNT(*) AS n FROM origin", 2);

  const id = async (name) =>
    (
      await db
        .prepare(`SELECT id FROM "user" WHERE username=?`)
        .bind(name)
        .first()
    ).id;
  const born = Date.now() - 9 * DAY;
  await db.exec(`UPDATE arrival SET day='${dayOf(born)}' WHERE link='reddit'`);
  for (const name of ["stays", "leaves"]) {
    await db
      .prepare(`UPDATE "user" SET "createdAt"=? WHERE username=?`)
      .bind(new Date(born).toISOString(), name)
      .run();
  }
  const visit = db.prepare(
    "INSERT INTO visit (day,user_id,first,last,minutes,orders,mobile) VALUES (?,?,1,1,5,1,0)"
  );
  // Six days later is still the first week.
  await visit.bind(dayOf(born + 6 * DAY), await id("leaves")).run();
  await visit.bind(dayOf(born + 7 * DAY), await id("stays")).run();
  // The owner came without a link too, but is not a player.
  assert.deepEqual(await origins(), [
    { came: 3, due: 2, joined: 2, link: "x-video", stayed: 1 },
    { came: 1, due: 0, joined: 0, link: "reddit", stayed: 0 },
    { came: 0, due: 0, joined: 1, link: "", stayed: 0 },
  ]);

  // The label leaves with the account.
  await call("delete", { name: "stays", password }, stays.cookie);
  await until("SELECT COUNT(*) AS n FROM origin", 1);

  // Nobody can fill the panel with invented links.
  await db.exec(
    "WITH RECURSIVE k(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM k WHERE n<200) INSERT INTO arrival SELECT '2026-01-01','lleno-'||n,1 FROM k"
  );
  await call("session", { from: "otro-mas" });
  await call("session", { from: "reddit" });
  await until("SELECT SUM(n) AS n FROM arrival WHERE link='reddit'", 2);
  await until("SELECT COUNT(*) AS n FROM arrival WHERE link='otro-mas'", 0);
});

test("The panel knows who is here, who plays most and what they did", async (t) => {
  const { db, mf } = await site(t, {
    ...ownerConfig,
    DOMINIOS_SUERTE: "calma",
  });
  const password = randomBytes(18).toString("hex");
  const call = async (action, body, who) => {
    const { url, from } = endpoint(action);
    const res = await mf.dispatchFetch(url, {
      body: JSON.stringify({ name: who?.name, ...body }),
      headers: {
        "content-type": "application/json",
        cookie: who?.cookie ?? "",
        origin: from,
        "user-agent": who?.agent ?? "Mozilla/5.0 (X11; Linux)",
      },
      method: "POST",
    });
    const data = await res.json();
    assert.equal(res.status, 200, `${action} ${data.error ?? ""}`);
    return { ...data, cookie: res.headers.get("set-cookie")?.split(";")[0] };
  };
  const join = async (name, faction, agent) => {
    const { cookie } = await call("register", { name, password });
    const who = { agent, cookie, name };
    if (faction >= 0) {
      const caudillo = {
        emblem: 1,
        faction,
        first: "Ana",
        last: "Paz",
        portrait: 1,
        skill: 1,
        story: "",
      };
      await call("caudillo", { caudillo, caudilloRevision: 0 }, who);
    }
    return who;
  };
  const row = (query) => db.prepare(query).first();
  const until = async (query, want) => {
    let last;
    for (let n = 0; n < 50; n++) {
      last = await row(query);
      if (want(last)) {
        return last;
      }
      await new Promise((resolve) => setTimeout(resolve, 40));
    }
    assert.fail(`${query} ${JSON.stringify(last)}`);
  };
  const order = (who, o) => call("mundo", { order: o }, who);

  const owner = await join("Owner", 0);
  await db.exec(
    `INSERT INTO staff (user_id) SELECT id FROM "user" WHERE username='owner'`
  );
  await db.exec(
    `INSERT INTO panel_roles SELECT id,'admin','seed',1 FROM "user" WHERE username='owner'`
  );
  const ana = await join("Ana", 2, PHONE);
  const beto = await join("Beto", 3);
  const caro = await join("Caro", -1);
  await order(ana, { en: "mapa", op: "estado" });
  await order(ana, { name: "Areco", op: "fundacion", province: 5 });
  const { towns } = await order(ana, { en: "charla", op: "estado" });
  await order(beto, { en: "<b>otra</b>", op: "estado" });
  await order(owner, { en: "pueblo", op: "estado" });
  // Asking for news without a caudillo is still being here.
  await call("mundo", { order: { op: "estado" } }, caro).catch(() => 0);
  await until("SELECT COUNT(*) AS n FROM visit", (r) => r.n >= 3);
  await until("SELECT n FROM crowd", (r) => r);

  const fresh = { fresh: true };
  const here = await call("enlinea", fresh, owner);
  const find = (name) => here.people.find((p) => p.name === name);
  assert.deepEqual(
    [find("Ana").where, find("Ana").faction, find("Ana").mobile],
    ["charla", 2, 1]
  );
  assert.equal(find("Beto").where, "");
  assert.deepEqual([find("Owner").apart, find("Ana").apart], [1, 0]);
  assert.ok(here.now - find("Ana").began < 60_000);
  assert.ok(here.people.every((p) => p.id === undefined));
  assert.equal(here.span, 3);
  assert.equal(here.peak.at, here.crowd[0].at);
  assert.ok(here.crowd[0].n <= 3);

  // Without a sign of theirs in three minutes, they are gone.
  const { id } = await row(`SELECT id FROM "user" WHERE username='beto'`);
  await db.exec(`UPDATE visit SET last=last-200000 WHERE user_id='${id}'`);
  const later = await call("enlinea", fresh, owner);
  assert.ok(!later.people.some((p) => p.name === "Beto"));
  // Coming back begins another stretch; two quick signs do not.
  await db.exec(`UPDATE visit SET began=1 WHERE user_id='${id}'`);
  await order(beto, { op: "estado" });
  const { began } = await until(
    `SELECT began FROM visit WHERE user_id='${id}'`,
    (r) => r.began > 1
  );
  await db.exec(`UPDATE visit SET last=last-60000 WHERE user_id='${id}'`);
  await order(beto, { op: "estado" });
  await until(
    `SELECT began, minutes FROM visit WHERE user_id='${id}'`,
    (r) => r.minutes === 3 && r.began === began
  );

  // A work and some troops leave their mark on whoever orders them.
  await order(ana, { op: "construir", town: towns[0].id, what: 1 });
  const list = await call("jugadores", fresh, owner);
  const mine = list.players.find((p) => p.name === "Ana");
  assert.deepEqual(
    [mine.towns, mine.faction, mine.battles, mine.apart, mine.days.length],
    [1, 2, 0, 0, 1]
  );
  assert.equal(mine.days[0][2], 2);
  assert.ok(list.players.every((p) => p.id === undefined));
  const m = await call("metricas", fresh, owner);
  assert.deepEqual(
    m.funnel.week.steps.map((s) => s.n),
    [3, 2, 1, 1, 0, 0]
  );
  assert.ok(m.world.annals.some((a) => a.what.startsWith("gasta:")));
  assert.equal(m.world.since, list.since);

  const page = await call("jugador", { who: "Ana" }, owner);
  assert.equal(page.player.chief.name, "Ana Paz");
  assert.equal(page.player.towns[0].name, "Areco");
  assert.ok(page.player.towns[0].works.length > 0);
  assert.ok(!JSON.stringify(page).includes('"id"'));
  for (const who of ["nadie", 7, null]) {
    assert.equal((await call("jugador", { who }, owner)).player, null);
  }

  // An account set apart leaves every number, and comes back.
  await call("apartar", { act: "apartar", who: "Ana" }, owner);
  const without = await call("metricas", {}, owner);
  assert.deepEqual([without.people.accounts, without.world.rulers], [2, 0]);
  const marked = await call("enlinea", {}, owner);
  assert.equal(marked.people.find((p) => p.name === "Ana").apart, 1);
  await call("apartar", { act: "contar", who: "Ana" }, owner);
  const back = await call("metricas", {}, owner);
  assert.deepEqual([back.people.accounts, back.world.rulers], [3, 1]);

  // What somebody did leaves with their account.
  await call("delete", { password }, ana);
  const end = await call("metricas", fresh, owner);
  assert.equal(end.funnel.week.steps[2].n, 0);
});

test("Only what the game knows is counted, and there is an end to the errors", async (t) => {
  const { db, mf } = await site(t);
  const call = async (action, body, cookie = "") => {
    const { url, from } = endpoint(action);
    const res = await mf.dispatchFetch(url, {
      body: JSON.stringify({ name: "Ana", ...body }),
      headers: { "content-type": "application/json", cookie, origin: from },
      credentials: "omit",
      method: "POST",
    });
    await res.json();
    return res;
  };
  const password = randomBytes(18).toString("hex");
  const entered = await call("register", { password });
  const cookie = entered.headers.get("set-cookie").split(";")[0];
  await call("mundo", { order: { op: "inventada" } }, cookie);
  await call("mundo", { order: { op: "fundacion" } }, cookie);
  const counted = "SELECT what FROM tally WHERE what LIKE 'orden:%'";
  for (let n = 0; n < 50 && !(await db.prepare(counted).first()); n++) {
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
  const { results } = await db.prepare(counted).all();
  assert.deepEqual(results, [{ what: "orden:fundacion" }]);

  const today = dayOf(Date.now());
  await db.batch(
    Array.from({ length: 200 }, (_, n) =>
      db
        .prepare("INSERT INTO fault (day,text,n,last) VALUES (?,?,1,0)")
        .bind(today, `Error ${n}`)
    )
  );
  await call("pulso", { pulse: { errors: ["Error 7", "Otro más"] } }, cookie);
  const kept = await db
    .prepare("SELECT COUNT(*) AS n, MAX(n) AS most FROM fault")
    .first();
  assert.deepEqual(kept, { most: 2, n: 200 });

  // Where it failed, from the pages that say it and from those that do not.
  // What nobody could have sent by playing is left empty.
  await call(
    "pulso",
    {
      pulse: {
        errors: [
          { scene: "mapa", spot: "reglas 21 < jugar-a1.js:1:20", text: "Ay" },
          { scene: "https://otra", spot: 7, text: "Ay" },
        ],
        version: "2026-12-29 15:00 UTC",
      },
    },
    cookie
  );
  await call(
    "pulso",
    { pulse: { errors: [{ text: "Ay" }], version: "Ana" } },
    cookie
  );
  const { results: traces } = await db
    .prepare(
      "SELECT text, version, scene, spot, browser, n FROM trace ORDER BY text, version, scene"
    )
    .all();
  const trace = { browser: "Otro", n: 1, scene: "", spot: "", version: "" };
  const build = "2026-12-29 15:00 UTC";
  assert.deepEqual(
    traces.slice(0, 3).map(({ spot, ...rest }) => rest),
    [
      { browser: "Otro", n: 1, scene: "", text: "Ay", version: "" },
      { browser: "Otro", n: 1, scene: "", text: "Ay", version: build },
      { browser: "Otro", n: 1, scene: "mapa", text: "Ay", version: build },
    ]
  );
  assert.equal(traces[2].spot, "reglas 21 < jugar-a1.js:1:20");
  assert.deepEqual(traces.slice(3), [
    { ...trace, text: "Error 7" },
    { ...trace, text: "Otro más" },
  ]);
});

test("Every order of the world can be counted", async () => {
  const [world, numbers] = await Promise.all(
    ["mundo", "metricas"].map((name) => readFile(`src/${name}.ts`, "utf8"))
  );
  const names = (text, from, to, each) => {
    const start = text.indexOf(from);
    const part = text.slice(start, text.indexOf(to, start));
    return [...part.matchAll(each)].map((m) => m[1]).sort();
  };
  const obeyed = names(world, "private obey(", "default:", OBEYED);
  assert.ok(obeyed.length > 30);
  assert.deepEqual(
    names(numbers, "export const ORDERS", "]);", LISTED),
    obeyed.filter((op) => op !== "estado" && op !== "leer")
  );
});
