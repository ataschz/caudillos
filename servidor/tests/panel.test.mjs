import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { makeOwner, ownerConfig, panelOrigin } from "./panel.mjs";
import { listen, origin, site } from "./site.mjs";

const api = `${origin}/api/dominios/`;
async function setup(t, config = ownerConfig) {
  const { db, mf } = await site(t, config);
  const post = async (path, body, who, from = panelOrigin) =>
    mf.dispatchFetch(api + path, {
      method: "POST",
      headers: {
        origin: from,
        "content-type": "application/json",
        cookie: who?.cookie ?? "",
        "cf-connecting-ip": who?.name ?? "new",
      },
      credentials: "omit",
      body: JSON.stringify({ name: who?.name ?? "Anon", ...body }),
    });
  const register = async (name) => {
    const response = await post(
      "register",
      { name, password: randomBytes(18).toString("hex") },
      null,
      origin
    );
    assert.equal(response.status, 200);
    return { name, cookie: response.headers.get("set-cookie").split(";")[0] };
  };
  const call = async (who, action, body = {}, expected = 200) => {
    const res = await post(`panel/${action}`, body, who);
    assert.equal(res.headers.get("access-control-allow-origin"), panelOrigin);
    assert.equal(res.headers.get("access-control-allow-credentials"), "true");
    assert.equal(res.headers.get("vary"), "Origin");
    const data = await res.json();
    assert.equal(
      res.status,
      expected,
      `${action} ${JSON.stringify(data).slice(0, 200)}`
    );
    return data;
  };
  const change = (by, who, act, status) =>
    call(by, "rol", { who: who.name, act, reason: "Guardia" }, status);
  return { db, mf, post, register, call, change };
}

test("Only the panel origin may use the session for administration", async (t) => {
  const { mf, post, call, register, db } = await setup(t);
  const preflight = (from) =>
    mf.dispatchFetch(`${api}panel/session`, {
      method: "OPTIONS",
      headers: {
        origin: from,
        "access-control-request-method": "POST",
        "access-control-request-headers": "content-type",
      },
    });
  assert.equal((await preflight(panelOrigin)).status, 204);
  for (const from of [
    origin,
    "https://otro.caudillos.xyz",
    "https://panel.caudillos.xyz.example",
    "null",
  ]) {
    assert.equal((await preflight(from)).status, 403);
    const res = await post("panel/session", {}, null, from);
    assert.equal(res.status, 403);
    assert.equal(res.headers.get("access-control-allow-origin"), null);
  }
  assert.equal((await post("session", {}, null)).status, 403);
  await call(null, "session", {}, 401);
  const guest = await register("Invitado");
  for (const table of ["staff", "admin", "cartero"]) {
    await db.exec(`INSERT INTO ${table} SELECT id FROM "user"`);
  }
  await call(guest, "session", { role: "owner" }, 404);
  assert.equal((await post("metricas", {}, guest, origin)).status, 404);
  assert.equal((await post("admin", {}, guest, origin)).status, 404);
  assert.equal((await post("recados", {}, guest, origin)).status, 200);
  assert.equal(
    (await (await post("session", {}, guest, origin)).json()).staff,
    undefined
  );
});

test("Role changes, reduced responses, immediate revocation and atomic audit", async (t) => {
  const { db, call, change, register, post } = await setup(t);
  const [owner, admin, mod, other, user] = await Promise.all(
    ["Ata", "Admina", "Guardia", "Socia", "Vecino"].map(register)
  );
  await makeOwner(db, "Ata");
  assert.equal((await call(owner, "session")).role, "owner");
  await change(owner, owner, "moderator", 404);
  await change(owner, admin, "owner", 400);
  await call(owner, "rol", { act: "admin", who: admin.name }, 400);
  await change(owner, admin, "admin");
  await change(owner, other, "admin");
  await change(admin, mod, "moderator");
  assert.equal((await call(admin, "session")).permissions.backup, false);
  assert.equal((await call(mod, "session")).role, "moderator");
  assert.equal(
    (await (await post("session", {}, mod, origin)).json()).staff,
    true
  );
  for (const act of ["quitar", "moderator", "admin"]) {
    await change(admin, other, act, 404);
    await change(admin, owner, act, 404);
  }
  await change(admin, user, "admin", 404);
  await change(admin, admin, "quitar", 404);
  await call(admin, "respaldo", {}, 404);
  await call(admin, "anuncio", { act: "dar", who: user.name }, 404);
  await call(admin, "medalla", { act: "dar", who: owner.name }, 404);
  await call(mod, "recados", { seenNotes: [1] }, 404);
  for (const act of [
    "respaldo",
    "equipo",
    "rol",
    "apartar",
    "medalla",
    "metricas",
    "anuncio",
    "sospechas",
    "fallar",
    "desconocido",
  ]) {
    await call(mod, act, { role: "owner", act: "dar", who: user.name }, 404);
  }
  await call(mod, "jugador", { name: "Ata", who: user.name }, 409);
  const profile = await call(mod, "jugador", { who: user.name });
  assert.deepEqual(Object.keys(profile.player).sort(), ["chief", "name"]);
  assert.ok((await call(admin, "jugador", { who: user.name })).player.towns);
  for (const [action, key] of [
    ["jugadores", "players"],
    ["enlinea", "people"],
  ]) {
    const data = await call(mod, action);
    assert.deepEqual(Object.keys(data).sort(), [key, "role", "user"].sort());
    for (const row of data[key]) {
      assert.deepEqual(Object.keys(row).sort(), ["faction", "name"]);
    }
  }
  assert.deepEqual(Object.keys(await call(mod, "charla")).sort(), [
    "chat",
    "month",
    "role",
    "today",
    "user",
  ]);
  assert.equal((await call(mod, "actividad")).entries.length, 0);
  assert.equal(
    (await call(admin, "actividad", { action: "admin" })).entries.length,
    0
  );
  const log = (
    await call(owner, "actividad", { action: "admin", actor: "Ata" })
  ).entries;
  assert.ok(
    log.some(
      (e) =>
        e.target === "Admina" && e.reason === "Guardia" && e.result === "ok"
    )
  );
  assert.ok(log.every((e) => e.actor === "Ata" && e.action === "admin"));
  await change(admin, mod, "quitar");
  await call(mod, "jugadores", {}, 404);
  await change(owner, admin, "moderator");
  await call(admin, "metricas", {}, 404);
  await db.exec("DROP TABLE panel_audit");
  await change(owner, user, "admin", 503);
  assert.equal(
    await db
      .prepare("SELECT COUNT(*) AS n FROM panel_roles WHERE role='admin'")
      .first("n"),
    1
  );
});

test("An account pending email verification cannot use the panel after the deadline", async (t) => {
  const { db, register, call } = await setup(t);
  const admin = await register("Admina");
  await db.exec(
    `INSERT INTO panel_roles SELECT id,'admin','seed',1 FROM "user"`
  );
  await call(admin, "session");
  await db.exec(
    'DELETE FROM correo; INSERT OR REPLACE INTO correo_plazo SELECT id,1 FROM "user"'
  );
  for (const action of ["session", "sospechas", "equipo"]) {
    assert.equal((await call(admin, action, {}, 403)).suspended, true);
  }
});

test("Missing owner configuration closes role management", async (t) => {
  const { db, register, change } = await setup(t, {});
  const admin = await register("Admina");
  await db.exec(
    `INSERT INTO panel_roles SELECT id,'admin','seed',1 FROM "user"`
  );
  const guest = await register("Invitado");
  await change(admin, guest, "moderator", 404);
});

test("A moderator may only silence a reported player for one or seven days", async (t) => {
  const { db, mf, call, register, post } = await setup(t);
  const [mod, player, reporter, staff] = await Promise.all(
    ["Guardia", "Vecino", "Testigo", "Colega"].map(register)
  );
  await db.exec(
    `INSERT INTO panel_roles SELECT id,'moderator','seed',1 FROM "user" WHERE name IN ('Guardia','Colega')`
  );
  async function enter(who) {
    const res = await post(
      "caudillo",
      {
        caudillo: {
          emblem: 1,
          faction: 1,
          first: "Ana",
          last: who.name,
          portrait: 1,
          skill: 1,
          story: "",
        },
        caudilloRevision: 0,
      },
      who,
      origin
    );
    assert.equal(res.status, 200);
    const seat = listen(
      await mf.dispatchFetch(`${api}charla`, {
        headers: { cookie: who.cookie, origin, upgrade: "websocket" },
      }),
      30_000
    );
    await seat.next((m) => m.t === "hola");
    return seat;
  }
  const [other, accuser, author] = await Promise.all(
    [staff, reporter, player].map(enter)
  );
  async function report(socket, text) {
    socket.send({ t: "decir", room: "mundo", text });
    const { message } = await accuser.next((m) => m.message?.text === text);
    accuser.send({ t: "denunciar", id: message.id, why: "spam" });
    await accuser.next((m) => m.t === "aviso" && m.text.includes("Gracias"));
    return {
      message: message.id,
      act: "callar",
      days: 7,
      reason: "Spam reiterado",
    };
  }
  const protectedCase = await report(other, "Del equipo");
  assert.equal((await call(mod, "denuncias")).reports[0].protected, true);
  await call(mod, "resolver", protectedCase, 404);
  const sample = await report(author, "Texto de prueba");
  for (const days of [0, -1, 2, 36_500, 1.5, "7"]) {
    await call(mod, "resolver", { ...sample, days }, 404);
  }
  await call(mod, "resolver", { ...sample, reason: " " }, 400);
  await call(mod, "resolver", { ...sample, message: 9_999_999 }, 409);
  await call(mod, "resolver", sample);
  await call(mod, "resolver", sample, 409);
  const { entries } = await call(mod, "actividad");
  assert.ok(
    entries.every((e) => e.actor === "Guardia" && e.action === "resolver")
  );
  const done = entries.find((e) => e.result === "ok");
  assert.ok(
    done &&
      entries.some(
        (e) => e.operation === done.operation && e.result === "inicio"
      )
  );
  assert.ok(!JSON.stringify(entries).includes("Texto de prueba"));
  for (const socket of [author, other, accuser]) {
    socket.close();
  }
});
