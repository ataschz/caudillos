import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { RULES } from "./reglas-vigia.mjs";
import { origin, site } from "./site.mjs";

const CHROME =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
const BRANDS = '"Chromium";v="140", "Google Chrome";v="140"';
const KEYS = {
  DOMINIOS_VIGIA_HMAC: randomBytes(32).toString("hex"),
  DOMINIOS_VIGIA_REGLAS: JSON.stringify(RULES),
};
const TABLES = ["vigia_caso", "vigia_prueba", "vigia_lazo"];
const DEVICE = /__Secure-dominios\.equipo=([0-9a-f]{32})/;
const CLOSED = /HttpOnly; Secure; SameSite=Strict/;
const PAGE = { en: "pueblo", minas: true, tropa: true };
const HAND = { falsa: false, mano: 80, maquina: false, quieta: false };
const DAY = 86_400_000;
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

async function game(t, bindings = KEYS) {
  const { db, mf } = await site(
    t,
    { DOMINIOS_SUERTE: "calma", ...bindings },
    2000
  );
  const join = async (name, address = "10.0.0.1") => {
    const jar = {};
    const ask = async (action, body = {}, headers = {}) => {
      const res = await mf.dispatchFetch(`${origin}/api/dominios/${action}`, {
        body: JSON.stringify({ name, ...body }),
        credentials: "omit",
        headers: {
          "cf-connecting-ip": address,
          "content-type": "application/json",
          cookie: Object.values(jar).join("; "),
          origin,
          "sec-ch-ua": BRANDS,
          "user-agent": CHROME,
          ...headers,
        },
        method: "POST",
      });
      const set = res.headers.getSetCookie();
      for (const cookie of set) {
        const [pair] = cookie.split(";");
        jar[pair.split("=")[0]] = pair;
      }
      return { data: await res.json(), set, status: res.status };
    };
    const password = randomBytes(18).toString("hex");
    assert.equal((await ask("register", { password })).status, 200);
    const caudillo = {
      emblem: 1,
      faction: 2,
      first: "Ana",
      last: "Paz",
      portrait: 1,
      skill: 1,
      story: "",
    };
    await ask("caudillo", { caudillo, caudilloRevision: 0 });
    const { id } = await db
      .prepare('SELECT id FROM "user" WHERE username=?')
      .bind(name)
      .first();
    const order = (what, senal, headers) =>
      ask("mundo", { order: what, senal }, headers);
    const founded = await order(
      { name: "Posta", op: "fundacion", province: 1, ...PAGE },
      HAND
    );
    assert.equal(founded.status, 200, founded.data.error);
    const town = founded.data.towns[0].id;
    let turn = 0;
    /** An order that is always good, and never the same as the one before. */
    const act = (senal, headers, page = PAGE) => {
      turn += 1;
      return order(
        turn % 2
          ? { name: `Posta ${turn}`, op: "nombrar", town, ...page }
          : { abierta: turn % 4 === 0, op: "tranquera", town, ...page },
        senal,
        headers
      );
    };
    return { act, ask, id, jar, order, password, town };
  };
  const proofs = async (id) => {
    const { results } = await db
      .prepare("SELECT * FROM vigia_prueba WHERE user_id=? ORDER BY signal")
      .bind(id)
      .all();
    return results;
  };
  const caseOf = (id) =>
    db.prepare("SELECT * FROM vigia_caso WHERE user_id=?").bind(id).first();
  // What is watched is written after the answer.
  const until = async (look, what) => {
    for (let n = 0; n < 60; n++) {
      const found = await look();
      if (found) {
        return found;
      }
      await pause(50);
    }
    assert.fail(what);
  };
  return { caseOf, db, join, mf, proofs, until };
}

test("A program is found and recorded, and only the warning tells it", async (t) => {
  const { caseOf, join, proofs, until } = await game(t);
  const bot = await join("robot");
  const ana = await join("ana_paz", "10.0.0.2");
  const answers = [];
  for (let n = 0; n < 30; n++) {
    answers.push(await bot.act(undefined, { "user-agent": "curl/8.5" }, {}));
  }
  const found = await until(async () => {
    const it = await caseOf(bot.id);
    return it?.state === "cola" && it;
  }, "the case");
  assert.equal(found.rules, RULES.version);
  assert.ok(found.score >= RULES.queue);
  const signs = await proofs(bot.id);
  const families = new Set(signs.map((s) => s.family));
  assert.ok(families.has("declarada") && families.has("interfaz"));
  const [script] = signs.filter((s) => s.signal === "cliente");
  const sample = JSON.parse(script.sample);
  assert.ok(sample.length > 0 && sample.length <= 10);
  // Only when and which: no name, place, address or text.
  for (const [at, op] of sample) {
    assert.equal(typeof at, "number");
    assert.ok(["nombrar", "tranquera"].includes(op));
  }

  // It goes on playing, with the same answers as anybody.
  const mine = await ana.act(HAND);
  const theirs = await bot.act(undefined, { "user-agent": "curl/8.5" }, {});
  assert.equal(theirs.status, 200);
  assert.deepEqual(Object.keys(theirs.data), Object.keys(mine.data));
  assert.ok(answers.every((a) => a.status === 200));
  const { data } = await bot.ask("session");
  assert.equal(data.user, "robot");
  const { data: hers } = await ana.ask("session");
  assert.equal(data.fair.count, 1);
  assert.equal(hers.fair, undefined);
  const kept = Object.keys(hers);
  assert.deepEqual(
    Object.keys(data).filter((key) => key !== "fair"),
    kept
  );
});

test("One family alone never reaches the queue, two do", async (t) => {
  const { caseOf, join, until } = await game(t);
  const one = await join("una_sola");
  // No hand at all, but with pauses that nobody could measure.
  for (let n = 0; n < 24; n++) {
    await one.act({ ...HAND, mano: -1 });
    await pause(110 + ((n * 37) % 90));
  }
  const alone = await until(async () => {
    const it = await caseOf(one.id);
    return it?.score > RULES.caps.interfaz - 5 && it;
  }, "one family");
  assert.equal(alone.state, "observacion");
  // The same, answering before anybody could.
  for (let n = 0; n < 14; n++) {
    await one.act({ ...HAND, mano: -1 });
  }
  await until(
    async () => (await caseOf(one.id))?.state === "cola",
    "two families"
  );
});

test("Somebody who plays by hand leaves no case", async (t) => {
  const { caseOf, join, proofs } = await game(t);
  const ana = await join("ana_paz");
  await pause(150);
  for (let n = 0; n < 40; n++) {
    await ana.act(n % 3 ? HAND : { ...HAND, mano: 900, quieta: n % 2 === 0 });
    // So uneven that a slow machine does not make them look alike.
    await pause(110 + ((n * 53) % 140) * 4);
  }
  // Looking, as the page does alone, is not an order.
  for (let n = 0; n < 10; n++) {
    await ana.order({ op: "estado", ...PAGE });
  }
  await pause(300);
  assert.equal(await caseOf(ana.id), null);
  assert.deepEqual(await proofs(ana.id), []);
});

test("Devices and networks are only marks, and add nothing", async (t) => {
  const { caseOf, db, join, until } = await game(t);
  const [ana, eva] = [await join("ana_paz"), await join("eva_paz")];
  const { set } = await ana.ask("session");
  const own = set.find((cookie) => DEVICE.test(cookie));
  assert.match(own, CLOSED);
  // A sister plays on the same computer.
  const [, device] = DEVICE.exec(own);
  eva.jar.device = `__Secure-dominios.equipo=${device}`;
  await eva.ask("session");
  const { results } = await until(async () => {
    const all = await db.prepare("SELECT * FROM vigia_lazo").all();
    return all.results.length === 4 && all;
  }, "the marks");
  for (const kind of ["equipo", "red"]) {
    const marks = results.filter((r) => r.kind === kind).map((r) => r.mark);
    assert.equal(marks.length, 2);
    assert.equal(marks[0], marks[1]);
  }
  const text = JSON.stringify(results);
  assert.ok(!(text.includes("10.0.0.1") || text.includes(device)));
  assert.equal(await caseOf(ana.id), null);
  assert.equal(await caseOf(eva.id), null);
});

test("Without its rules nothing is watched", async (t) => {
  const { db, join } = await game(t, {});
  const bot = await join("robot");
  for (let n = 0; n < 15; n++) {
    await bot.act(undefined, { "user-agent": "curl/8.5" }, {});
  }
  const { set } = await bot.ask("session");
  assert.ok(!set.some((cookie) => DEVICE.test(cookie)));
  await pause(300);
  for (const table of TABLES) {
    const { n } = await db
      .prepare(`SELECT COUNT(*) AS n FROM ${table}`)
      .first();
    assert.equal(n, 0, table);
  }
});

test("The accounts of the team are left out", async (t) => {
  const { caseOf, db, join, proofs } = await game(t);
  const bot = await join("lector");
  await db
    .prepare("INSERT INTO vigia_exenta (user_id,reason) VALUES (?,'equipo')")
    .bind(bot.id)
    .run();
  for (let n = 0; n < 15; n++) {
    await bot.act(undefined, { "user-agent": "curl/8.5" }, {});
  }
  await bot.ask("session");
  await pause(300);
  assert.equal(await caseOf(bot.id), null);
  assert.deepEqual(await proofs(bot.id), []);
  const ties = await db.prepare("SELECT 1 FROM vigia_lazo").first();
  assert.equal(ties, null);
});

test("It all goes away with the account", async (t) => {
  const { caseOf, db, join, mf, proofs, until } = await game(t);
  const bot = await join("robot");
  for (let n = 0; n < 15; n++) {
    await bot.act(undefined, { "user-agent": "curl/8.5" }, {});
  }
  await bot.ask("session");
  await until(() => caseOf(bot.id), "the case");
  const gone = await bot.ask("delete", { password: bot.password });
  assert.equal(gone.status, 200, gone.data.error);
  for (const table of TABLES) {
    const { n } = await db
      .prepare(`SELECT COUNT(*) AS n FROM ${table}`)
      .first();
    assert.equal(n, 0, table);
  }
  // Nor does whoever watched it remember: the next order there is the first.
  const other = await join("otra_paz");
  const watchers = await mf.getDurableObjectNamespace("DOMINIOS_VIGIA");
  const watcher = watchers.get(watchers.idFromName(bot.id));
  const now = Date.now();
  const deed = { fake: false, hand: 80, op: "nombrar", script: true, ui: true };
  for (let n = 0; n < 3; n++) {
    await watcher.fetch("https://vigia/orden", {
      body: JSON.stringify({ deed, end: now, start: now, user: other.id }),
      method: "POST",
    });
  }
  const [sign] = await proofs(other.id);
  assert.deepEqual([sign.signal, sign.n], ["cliente", 3]);
});

test("Every night what is old is forgotten", async (t) => {
  const { db, join, mf } = await game(t, {});
  const [ana, eva, leo] = [
    await join("ana_paz"),
    await join("eva_paz"),
    await join("leo_paz"),
  ];
  const now = Date.now();
  const ago = (days) => now - days * DAY;
  const tie = (who, kind, days) =>
    db
      .prepare("INSERT INTO vigia_lazo VALUES (?,?,?,?,?)")
      .bind(who.id, kind, `${kind}${days}`, ago(days), ago(days));
  const proof = (who, days) =>
    db
      .prepare(
        "INSERT INTO vigia_prueba VALUES (?,'regular','ritmo',1,1,?,?,'[]')"
      )
      .bind(who.id, ago(days), ago(days));
  const open = (who, days) =>
    db
      .prepare(
        "INSERT INTO vigia_caso (user_id,score,state,rules,opened,last) VALUES (?,70,'cola','x',?,?)"
      )
      .bind(who.id, ago(days), ago(days));
  await db.batch([
    tie(ana, "red", 29),
    tie(ana, "red", 31),
    tie(ana, "equipo", 179),
    tie(ana, "equipo", 181),
    // Without a case, with one, and with one that nobody looked at in time.
    proof(ana, 31),
    proof(eva, 31),
    open(eva, 31),
    proof(leo, 91),
    open(leo, 91),
  ]);
  const worker = await mf.getWorker();
  await worker.scheduled({ cron: "17 7 * * *" });
  const left = async (query) => (await db.prepare(query).all()).results;
  for (
    let n = 0;
    n < 60 && (await left("SELECT 1 FROM vigia_lazo")).length > 2;
    n++
  ) {
    await pause(50);
  }
  assert.deepEqual(
    (await left("SELECT mark FROM vigia_lazo ORDER BY mark")).map(
      (r) => r.mark
    ),
    ["equipo179", "red29"]
  );
  assert.deepEqual(await left("SELECT user_id FROM vigia_prueba"), [
    { user_id: eva.id },
  ]);
  assert.deepEqual(await left("SELECT user_id FROM vigia_caso"), [
    { user_id: eva.id },
  ]);
});
