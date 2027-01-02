import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { row, town } from "./niebla.mjs";
import { DAY, signed } from "./pactos.mjs";
import { endpoint } from "./panel.mjs";
import { past } from "./past.mjs";
import { RULES } from "./reglas-vigia.mjs";

// The alert about accounts that share a device or a network and have a pact or a
// tribute with each other: what the team sees, and that nobody else hears of it.

const pause = (ms) => new Promise((done) => setTimeout(done, ms));
const PAID = 1000;

async function here(t) {
  const cells = row(0, 3, 6, 9);
  const { alive, write } = await past(t, {
    factions: [2, 3, 2, 4],
    rows: cells.map((cell, n) => town(n + 1, n, cell)),
    world: "virreinato-2",
  });
  const env = {
    DOMINIOS_REVISION: new Date(Date.now() - 400 * DAY).toISOString(),
    DOMINIOS_VIGIA_HMAC: randomBytes(32).toString("hex"),
    DOMINIOS_VIGIA_REGLAS: JSON.stringify(RULES),
  };
  const before = await alive(env);
  await before.play(0, { op: "estado" });
  await before.close();
  const now = Date.now();
  await write([
    signed(0, 1),
    // These two share nothing, and the last one is trusted by the team.
    signed(1, 2),
    signed(0, 3),
    // This one gave in to a siege, without any pact.
    [
      "INSERT INTO tributo (payer,payee,why,share,since,at,until,took) VALUES (?,?,?,?,?,?,?,?)",
      [
        "persona-2",
        "persona-0",
        "sitio",
        0.2,
        now,
        now,
        now + DAY,
        JSON.stringify([PAID, 0, 0, 0, 0]),
      ],
    ],
  ]);
  const { db, mf, play } = await alive(env);
  const person = (n) =>
    db
      .prepare(
        'INSERT INTO "user" (id,name,username,email,emailVerified,createdAt,updatedAt) VALUES (?1,?2,?3,?1,0,?4,?4)'
      )
      .bind(
        `persona-${n}`,
        `Persona${n}`,
        `persona${n}`,
        new Date().toISOString()
      );
  const link = (n, kind, mark) =>
    db
      .prepare("INSERT INTO vigia_lazo VALUES (?,?,?,?,?)")
      .bind(`persona-${n}`, kind, mark, now, now);
  await db.batch([
    ...[0, 1, 2, 3].map(person),
    link(0, "equipo", "aaa"),
    link(1, "equipo", "aaa"),
    link(0, "red", "bbb"),
    link(2, "red", "bbb"),
    link(3, "red", "bbb"),
    db.prepare(
      "INSERT INTO vigia_exenta (user_id, reason) VALUES ('persona-3','Prueba')"
    ),
  ]);
  return { db, mf, play };
}

async function enter(mf, name) {
  const jar = {};
  const ask = async (action, body = {}) => {
    const { url, from } = endpoint(action);
    const res = await mf.dispatchFetch(url, {
      body: JSON.stringify({ name, ...body }),
      headers: {
        "content-type": "application/json",
        cookie: Object.values(jar).join("; "),
        origin: from,
      },
      method: "POST",
    });
    for (const cookie of res.headers.getSetCookie()) {
      const [pair] = cookie.split(";");
      jar[pair.split("=")[0]] = pair;
    }
    return { data: await res.json(), status: res.status };
  };
  const password = randomBytes(18).toString("hex");
  assert.equal((await ask("register", { password })).status, 200);
  return ask;
}

test("The team hears of a pact between accounts that share something, and nobody else", async (t) => {
  const { db, mf, play } = await here(t);
  const boss = await enter(mf, "jefa");
  await db
    .prepare(
      "INSERT INTO panel_roles SELECT id, 'admin', 'seed', 1 FROM \"user\" WHERE username='jefa'"
    )
    .run();
  const night = async (ready) => {
    await (await mf.getWorker()).scheduled({ cron: "17 7 * * *" });
    for (let n = 0; n < 100; n++) {
      const { data } = await boss("sospechas");
      if (ready(data.pacts)) {
        return data;
      }
      await pause(50);
    }
    return assert.fail("The night was too long");
  };
  const heard = (await play(1, { op: "estado" })).data.reports.length;

  const { bans, cases, pacts, ...rest } = await night((all) => all.length);
  const by = (who) => pacts.find((p) => p.between.includes(who));
  assert.equal(pacts.length, 2, JSON.stringify(pacts));
  const [pact, tribute] = [by("Persona1"), by("Persona2")];
  assert.deepEqual([pact.device, pact.pact], [true, true]);
  assert.equal(pact.tribute, undefined);
  assert.deepEqual([tribute.device, tribute.pact], [false, false]);
  assert.equal(tribute.tribute.payer, "Persona2");
  assert.equal(tribute.tribute.share, 0.2);
  assert.ok(tribute.tribute.took >= PAID);
  assert.equal(pact.world, "Mundo 1");
  // No account leaves the server, and nobody is a case or is warned for it.
  assert.ok(!JSON.stringify([pacts, rest]).includes("persona-"));
  assert.deepEqual([cases, bans, rest.alerts], [[], [], []]);
  const { reports } = (await play(1, { op: "estado" })).data;
  assert.equal(reports.length, heard);

  // Somebody looks at it, once. The next night does not bring it back.
  const say = { message: pact.id, nota: "Son hermanos" };
  const { data } = await boss("pacto", say);
  const [left, seen] = data.pacts;
  assert.equal(left.id, tribute.id);
  assert.deepEqual(
    [seen.id, seen.staff, seen.note],
    [pact.id, "jefa", "Son hermanos"]
  );
  assert.equal((await boss("pacto", say)).status, 400);
  const after = await night((all) => all.every((p) => p.last > pact.last));
  assert.equal(after.pacts.length, 2);
  assert.equal(after.pacts[1].staff, "jefa");
  assert.deepEqual(
    await db
      .prepare(
        "SELECT actor,target,reason,result FROM panel_audit WHERE action='pacto' AND result='ok'"
      )
      .first(),
    {
      actor: "jefa",
      reason: "Son hermanos",
      result: "ok",
      target: "Persona0 y Persona1",
    }
  );

  // Once it is over it stays a while, and goes away with either account.
  await db.prepare("DELETE FROM \"user\" WHERE id='persona-1'").run();
  const { data: alone } = await boss("sospechas");
  assert.deepEqual(
    alone.pacts.map((p) => p.id),
    [tribute.id]
  );
  await db
    .prepare("UPDATE vigia_pacto SET last=?")
    .bind(Date.now() - 91 * DAY)
    .run();
  await db.prepare("DELETE FROM vigia_lazo").run();
  assert.deepEqual((await night((all) => !all.length)).pacts, []);
});
