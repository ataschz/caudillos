import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { endpoint, makeOwner, ownerConfig } from "./panel.mjs";
import { listen, origin, site } from "./site.mjs";

/** Tables that are not ours. */
const INNER = /^(_cf|sqlite)/;
const TEXT = "hizo la interfaz y el arte de las obras";

async function town(t) {
  const { db, mf } = await site(t, {
    ...ownerConfig,
    DOMINIOS_SUERTE: "calma",
  });
  const call = async (action, body, who, expected = 200) => {
    const { url, from } = endpoint(action);
    const res = await mf.dispatchFetch(url, {
      body: JSON.stringify({ name: who?.name ?? "nobody", ...body }),
      headers: {
        "cf-connecting-ip": randomBytes(4).join("."),
        "content-type": "application/json",
        cookie: who?.cookie ?? "",
        origin: from,
      },
      // Otherwise it tries again on its own when it is told who are you.
      credentials: "omit",
      method: "POST",
    });
    const data = await res.json();
    assert.equal(res.status, expected, `${action} ${data.error ?? ""}`);
    return { ...data, cookie: res.headers.get("set-cookie")?.split(";")[0] };
  };
  const join = async (name) => {
    const password = randomBytes(18).toString("hex");
    const { cookie } = await call("register", { name, password });
    return { cookie, name, password };
  };
  const seen = async (who) => (await call("session", {}, who)).medals;
  return { call, db, join, mf, seen };
}

test("Only the team gives the medal, and everybody sees it", async (t) => {
  const { call, db, join, seen } = await town(t);
  const [rosa, juan, boss, chatty, carrier] = await Promise.all(
    ["Rosa", "Juan", "Jefe", "Vocero", "Lector"].map(join)
  );
  const put = (table, name) =>
    db
      .prepare(
        `INSERT INTO ${table} (user_id) SELECT id FROM "user" WHERE name=?`
      )
      .bind(name)
      .run();
  await Promise.all([
    db.exec(
      `INSERT INTO panel_roles SELECT id,'admin','seed',1 FROM "user" WHERE name='Jefe'`
    ),
    put("admin", "Vocero"),
    put("cartero", "Lector"),
  ]);
  const give = (by, more, expected) =>
    call(
      "medalla",
      { act: "dar", merit: TEXT, who: "rosa", ...more },
      by,
      expected
    );

  // Neither themselves, nor the admins of the chat, nor who reads the notes.
  for (const who of [rosa, juan, chatty, carrier]) {
    await give(who, {}, 404);
  }
  await call("medalla", { act: "dar", who: "rosa" }, undefined, 401);
  assert.deepEqual(await seen(rosa), []);

  assert.equal((await give(boss)).medal, TEXT);
  const worn = [{ kind: "colaborador", text: TEXT, user: "Rosa" }];
  for (const who of [rosa, juan, boss]) {
    assert.deepEqual(await seen(who), worn);
  }
  const page = await call("jugador", { who: "Rosa" }, boss);
  assert.equal(page.player.medal, TEXT);
  assert.equal(
    (await call("jugador", { who: "Juan" }, boss)).player.medal,
    null
  );

  // Again it only changes what it says, which is short and plain.
  assert.equal(
    (await give(boss, { merit: "  dos\n líneas " })).medal,
    "dos líneas"
  );
  assert.equal((await give(boss, { merit: "a".repeat(500) })).medal.length, 80);
  assert.equal((await give(boss, { merit: { a: 1 } })).medal, "");
  assert.deepEqual(await seen(juan), [
    { kind: "colaborador", text: "", user: "Rosa" },
  ]);
  // Nobody has that name, and nobody gets it.
  assert.equal((await give(boss, { who: "Nadie" })).medal, null);
  assert.equal((await give(boss, { who: { a: 1 } })).medal, null);
  assert.equal((await seen(juan)).length, 1);

  assert.equal((await give(boss, { act: "quitar" })).medal, null);
  assert.deepEqual(await seen(rosa), []);
});

test("There are two kinds, and only the team chooses", async (t) => {
  const { call, db, join, seen } = await town(t);
  const [rosa, juan, boss, chatty, carrier] = await Promise.all(
    ["Rosa", "Juan", "Jefe", "Vocero", "Lector"].map(join)
  );
  await db.exec(
    `INSERT INTO panel_roles SELECT id,'admin','seed',1 FROM "user" WHERE name='Jefe'; INSERT INTO admin (user_id) SELECT id FROM "user" WHERE name='Vocero'; INSERT INTO cartero (user_id) SELECT id FROM "user" WHERE name='Lector'`
  );
  const give = (by, more, expected) =>
    call(
      "medalla",
      { act: "dar", medalKind: "cazador", merit: TEXT, who: "rosa", ...more },
      by,
      expected
    );
  const outsiders = [rosa, juan, chatty, carrier];

  for (const who of outsiders) {
    await give(who, {}, 404);
  }
  assert.deepEqual(await seen(juan), []);
  const { medal, medalKind } = await give(boss);
  assert.deepEqual([medal, medalKind], [TEXT, "cazador"]);
  const worn = [{ kind: "cazador", text: TEXT, user: "Rosa" }];
  assert.deepEqual(await seen(juan), worn);
  const page = await call("jugador", { who: "Rosa" }, boss);
  assert.equal(page.player.medalKind, "cazador");
  // Nobody else changes it or takes it away.
  for (const who of outsiders) {
    await give(who, { medalKind: "colaborador", merit: "otra" }, 404);
    await give(who, { act: "quitar" }, 404);
  }
  // Nor does the team make one up.
  for (const wrong of [
    "otra",
    "",
    "constructor",
    "Cazador",
    null,
    1,
    ["cazador"],
  ]) {
    await give(boss, { medalKind: wrong }, 400);
  }
  assert.deepEqual(await seen(juan), worn);

  // A panel from before says no kind, and leaves the one there is.
  assert.equal(
    (await give(boss, { medalKind: undefined, merit: "avisa" })).medalKind,
    "cazador"
  );
  assert.equal(
    (await give(boss, { medalKind: undefined, who: "juan" })).medalKind,
    "colaborador"
  );
  assert.equal(
    (await give(boss, { medalKind: "colaborador" })).medalKind,
    "colaborador"
  );
  // Still one for each.
  assert.equal((await seen(juan)).length, 2);
  assert.equal((await give(boss, { act: "quitar" })).medalKind, null);
  assert.equal((await seen(juan)).length, 1);
});

test("Those given before there were kinds stay as they were", async (t) => {
  const { db, join, seen } = await town(t);
  const rosa = await join("Rosa");
  const run = async (file) =>
    db.exec(
      (await readFile(`migrations/${file}`, "utf8")).replaceAll("\n", " ")
    );
  await db.exec("DROP TABLE medal");
  await run("0016_medallas.sql");
  await db
    .prepare(
      `INSERT INTO medal (user_id,text,at) SELECT id,?,1 FROM "user" WHERE name='Rosa'`
    )
    .bind(TEXT)
    .run();
  await run("0018_medalla_tipo.sql");
  assert.deepEqual(await seen(rosa), [
    { kind: "colaborador", text: TEXT, user: "Rosa" },
  ]);
});

test("It leaves with the account, and nothing else ever kept it", async (t) => {
  const { call, db, join, mf, seen } = await town(t);
  const [rosa, juan, boss] = await Promise.all(
    ["Rosa", "Juan", "Jefe"].map(join)
  );
  await makeOwner(db, "Jefe");
  await call("medalla", { act: "dar", merit: TEXT, who: "Rosa" }, boss);
  for (const who of [rosa, juan]) {
    const caudillo = {
      emblem: 1,
      faction: 1,
      first: "Ana",
      last: who.name,
      portrait: 1,
      skill: 1,
      story: "",
    };
    await call("caudillo", { caudillo, caudilloRevision: 0 }, who);
    const order = { name: who.name, op: "fundacion", province: 1 };
    await call("mundo", { order }, who);
  }
  const enter = async (who) => {
    const seat = listen(
      await mf.dispatchFetch(`${origin}/api/dominios/charla`, {
        headers: {
          "cf-connecting-ip": randomBytes(4).join("."),
          cookie: who.cookie,
          origin,
          upgrade: "websocket",
        },
      })
    );
    return { ...seat, hello: await seat.next((m) => m.t === "hola") };
  };
  /** Everything that the chat, the world and its score, and the database say. */
  const kept = async () => {
    const chat = await enter(juan);
    chat.close();
    const { results } = await db
      .prepare("SELECT name FROM sqlite_master WHERE type='table'")
      .all();
    const tables = {};
    for (const { name } of results.filter((r) => !INNER.test(r.name))) {
      tables[name] = (
        await db.prepare(`SELECT * FROM "${name}"`).all()
      ).results;
    }
    const { medal, ...rest } = tables;
    return {
      medal,
      rest: JSON.stringify([
        chat.hello,
        await call("respaldo", {}, boss),
        await call("mundo", { order: { marcador: true, op: "estado" } }, juan),
        rest,
      ]),
    };
  };
  const rosaTalks = await enter(rosa);
  rosaTalks.send({ room: "mundo", t: "decir", text: "Buenas" });
  await rosaTalks.next((m) => m.message?.text === "Buenas");
  rosaTalks.close();

  const before = await kept();
  assert.equal(before.medal.length, 1);
  assert(before.rest.includes("Buenas"));
  assert(!before.rest.includes(TEXT));

  await call("delete", { password: rosa.password }, rosa);
  const after = await kept();
  assert.deepEqual(after.medal, []);
  assert(!after.rest.includes("Buenas"));
  assert(!after.rest.includes(TEXT));
  assert.deepEqual(await seen(juan), []);
});

test("Without the table everybody still gets in", async (t) => {
  const { db, join, seen } = await town(t);
  const rosa = await join("Rosa");
  await db.exec("DROP TABLE medal");
  assert.deepEqual(await seen(rosa), []);
});
