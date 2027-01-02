import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { endpoint, makeOwner, ownerConfig } from "./panel.mjs";
import { answered, heard, plaza, warned } from "./plaza.mjs";
import { listen, origin, site } from "./site.mjs";

const ADMIN = { admin: true };
const ids = (hello) => hello.mentions.map((m) => m.id);
const settings = (m) => m.t === "ajustes";

/** Rosa is an admin; Beto is of her faction and Lauro is not. */
async function square(t) {
  const { crown, db, enter } = await plaza(t);
  await crown("Rosa");
  const [rosa, beto, lauro] = await Promise.all([
    enter("Rosa", 1, "", ADMIN),
    enter("Beto", 1),
    enter("Lauro", 3),
  ]);
  const say = async (seat, text, room = "mundo", more = {}) => {
    seat.send({ room, t: "decir", text, ...more });
    const { message } = await seat.next((m) => m.message?.text === text);
    return message.id;
  };
  /** How they find the chat when they come back. */
  const back = async (user, faction) => {
    const seat = await enter(user, faction);
    seat.close();
    return seat.hello;
  };
  return { back, beto, crown, db, enter, lauro, rosa, say };
}

test("An admin calls everybody in the world, here or not", async (t) => {
  const { back, beto, lauro, rosa, say } = await square(t);
  assert.equal(rosa.hello.settings.admin, true);
  assert.equal(beto.hello.settings.admin, undefined);
  lauro.close();
  const id = await say(rosa, "Mañana hay temporada nueva, @Todos");
  const { message } = await beto.next(
    heard("Mañana hay temporada nueva, @Todos")
  );
  assert.deepEqual([message.all, message.called], [true, true]);

  // It is kept until it is read, and then it is not news.
  const hello = await back("Lauro", 3);
  assert.deepEqual([ids(hello), hello.mentionsSeen], [[id], 0]);
  assert.equal(hello.rooms[0].messages[0].called, true);
  beto.send({ id, room: "menciones", t: "visto" });
  beto.send({ mentions: true, t: "ajustar" });
  await beto.next(settings);
  const seen = await back("Beto", 1);
  assert.deepEqual([ids(seen), seen.mentionsSeen], [[id], id]);

  // Whoever wrote it is not called, and whoever comes later finds it said.
  const own = await back("Rosa", 1);
  assert.deepEqual(ids(own), []);
  assert.equal(own.rooms[0].messages[0].all, true);
  const late = await back("Caro", 1);
  assert.deepEqual(ids(late), []);
  assert.equal(late.rooms[0].messages[0].all, true);
  assert.equal(late.rooms[0].messages[0].called, undefined);
  const next = await say(rosa, "¡YA EMPEZÓ, @ALL!");
  assert.deepEqual(ids(await back("Caro", 1)), [next]);
});

test("A call in a faction or in a thread stays where it was said", async (t) => {
  const { back, beto, enter, rosa, say } = await square(t);
  const plan = await say(rosa, "@todos a las armas", "faccion");
  await beto.next(heard("@todos a las armas"));
  assert.deepEqual(ids(await back("Beto", 1)), [plan]);
  assert.deepEqual(ids(await back("Lauro", 3)), []);
  // Whoever changes sides does not get what was called there before.
  const lauro = await enter("Lauro", 1);
  assert.deepEqual(ids(lauro.hello), []);
  assert.deepEqual(ids(await back("Beto", 1)), [plan]);

  const root = await say(beto, "¿Cuándo empieza?");
  const answer = await say(rosa, "Hoy, @todos y @Beto", "mundo", {
    thread: root,
  });
  await lauro.next(answered("Hoy, @todos y @Beto"));
  const hello = await back("Beto", 1);
  assert.deepEqual(ids(hello), [plan, answer], "once, though also by name");
  assert.equal(hello.threads[0].unread, 0, "nor again as an answer");
});

test("The first town opens the faction without its old calls", async (t) => {
  const { back, enter, rosa, say } = await square(t);
  const place = async (settled, at = "") => {
    const seat = await enter("Caro", 1, at, { settled });
    seat.close();
    return seat.hello;
  };
  await place(false);
  const world = await say(rosa, "A todos, @todos");
  const old = await say(rosa, "Los de acá, @todos", "faccion");
  assert.deepEqual(ids(await place(false)), [world]);
  // The world was already theirs, so what it called them for is still news.
  const now = await place(true);
  assert.deepEqual(ids(now), [world]);
  const { messages } = now.rooms.find((r) => r.room === "faccion");
  assert.deepEqual([messages[0].id, messages[0].called], [old, undefined]);
  const next = await say(rosa, "Ahora sí, @todos", "faccion");
  assert.deepEqual(ids(await place(true)), [world, next]);
  assert.deepEqual(ids(await back("Beto", 1)), [world, old, next]);

  // In another world it opens apart.
  const away = await enter("Rosa", 1, "doble", ADMIN);
  await place(false, "doble");
  await say(away, "Acá también, @todos", "faccion");
  assert.deepEqual(ids(await place(true, "doble")), []);
  const last = await say(away, "Y ahora, @todos", "faccion");
  assert.deepEqual(ids(await place(true, "doble")), [last]);
  assert.deepEqual(ids(await place(true)), [world, next]);
});

test("In a group it calls those who were there", async (t) => {
  const { back, beto, enter, lauro, rosa, say } = await square(t);
  rosa.send({ name: "Los de siempre", t: "crear" });
  const { room } = await rosa.next((m) => m.t === "creado");
  const bring = async (seat) => {
    rosa.send({ room, t: "invitar", who: seat.user });
    await seat.next((m) => m.t === "grupos" && m.invites.length > 0);
    seat.send({ on: true, room, t: "contestar" });
    await seat.next((m) => m.t === "grupos" && m.groups.length > 0);
  };
  await bring(beto);
  const id = await say(rosa, "Nos juntamos, @todos", room);
  await beto.next(heard("Nos juntamos, @todos"));
  await bring(lauro);
  assert.deepEqual(ids(await back("Beto", 1)), [id]);
  assert.deepEqual(ids(await back("Lauro", 3)), [], "arrived later");

  // An admin does not enter where they are not.
  beto.send({ name: "Sin Rosa", t: "crear" });
  const other = await beto.next((m) => m.t === "creado");
  const again = await enter("Rosa", 1, "", ADMIN);
  again.send({ room: other.room, t: "decir", text: "@todos" });
  await again.next(warned("ya no está"));
});

test("Without the role it is plain text, whatever the page says", async (t) => {
  const { back, beto, db, enter, lauro, rosa, say } = await square(t);
  const forged = { admin: true, all: true, called: true, calls: 1 };
  await say(beto, "Vengan @todos", "mundo", forged);
  const { message } = await lauro.next(heard("Vengan @todos"));
  assert.deepEqual([message.all, message.called], [undefined, undefined]);
  await beto.next(warned("Solo un admin"));
  assert.deepEqual(ids(await back("Lauro", 3)), []);
  beto.send({ ...forged, mentions: true, t: "ajustar" });
  assert.equal((await beto.next(settings)).settings.admin, undefined);

  // The database decides, not what the page knew when it was opened.
  const caro = await enter("Caro", 1, "", ADMIN);
  await say(caro, "Ahora yo, @todos");
  await caro.next(warned("Solo un admin"));
  await db.exec("DELETE FROM admin");
  await say(rosa, "¿Siguen ahí, @todos?");
  await rosa.next(warned("Solo un admin"));
  assert.deepEqual(ids(await back("Lauro", 3)), []);
});

test("Whoever would rather not be called is not, nor later", async (t) => {
  const { back, beto, enter, lauro, rosa, say } = await square(t);
  const caro = await enter("Caro", 2);
  const first = await say(rosa, "Uno, @todos");
  beto.send({ mentions: false, t: "ajustar" });
  await beto.next(settings);
  lauro.send({ t: "silenciar", who: "Rosa" });
  await lauro.next((m) => m.t === "hola");
  caro.send({ t: "ajustar", world: false });
  await caro.next((m) => m.t === "hola");
  await say(rosa, "Dos, @todos");
  assert.equal(
    (await beto.next(heard("Dos, @todos"))).message.called,
    undefined
  );
  assert.deepEqual(ids(await back("Beto", 1)), []);
  assert.deepEqual(ids(await back("Lauro", 3)), []);
  assert.deepEqual(ids(await back("Caro", 2)), []);

  beto.send({ mentions: true, t: "ajustar" });
  await beto.next(settings);
  lauro.send({ t: "escuchar", who: "Rosa" });
  assert.deepEqual(ids(await lauro.next((m) => m.t === "hola")), []);
  caro.send({ t: "ajustar", world: true });
  assert.deepEqual(ids(await caro.next((m) => m.t === "hola")), []);
  const third = await say(rosa, "Tres, @todos");
  assert.ok(first < third);
  for (const [user, faction] of [
    ["Beto", 1],
    ["Lauro", 3],
    ["Caro", 2],
  ]) {
    assert.deepEqual(ids(await back(user, faction)), [third], user);
  }
  // Hearing somebody who was not muted changes nothing.
  lauro.send({ t: "escuchar", who: "Rosa" });
  assert.deepEqual(ids(await lauro.next((m) => m.t === "hola")), [third]);
  // In the faction there is nothing to turn off.
  beto.send({ mentions: false, t: "ajustar" });
  const own = await say(rosa, "Nosotros, @todos", "faccion");
  assert.deepEqual(ids(await back("Beto", 1)), [own]);
});

test("Only the whole word calls, and never in a letter", async (t) => {
  const { back, beto, crown, enter, rosa, say } = await square(t);
  await enter("Todosantos", 1);
  // Two of them, since one alone would go too fast.
  await crown("Caro");
  const caro = await enter("Caro", 1, "", ADMIN);
  await say(rosa, "¿Qué hacés, @beto?", "@Beto");
  await say(rosa, "Entre nosotros, @todos", "@Beto");
  const { message } = await beto.next(heard("Entre nosotros, @todos"));
  assert.equal(message.all, undefined);
  for (const text of [
    "@todosantos",
    "correo@todos",
    "@@all",
    "@todos_",
    "@allá",
    "todos",
  ]) {
    await say(text.length > 6 ? caro : rosa, text);
    assert.equal((await beto.next(heard(text))).message.all, undefined, text);
  }
  assert.deepEqual(ids(await back("Beto", 1)), []);
  const id = await say(caro, "(@todos), vengan");
  assert.deepEqual(ids(await back("Beto", 1)), [id]);
});

test("The panel gives the role and takes it away at once", async (t) => {
  const { db, mf } = await site(t, {
    ...ownerConfig,
    DOMINIOS_SUERTE: "calma",
  });
  const call = async (action, body, who, expected = 200) => {
    const { url, from } = endpoint(action);
    const res = await mf.dispatchFetch(url, {
      body: JSON.stringify({ name: who.name, ...body }),
      headers: {
        "cf-connecting-ip": who.name,
        "content-type": "application/json",
        cookie: who.cookie ?? "",
        origin: from,
      },
      method: "POST",
    });
    const data = await res.json();
    assert.equal(res.status, expected, `${action} ${data.error ?? ""}`);
    return { ...data, cookie: res.headers.get("set-cookie")?.split(";")[0] };
  };
  const password = randomBytes(18).toString("hex");
  const join = async (name) => {
    const { cookie } = await call("register", { password }, { name });
    const who = { cookie, name };
    const caudillo = {
      emblem: 1,
      faction: 1,
      first: "Ana",
      last: "Paz",
      portrait: 1,
      skill: 1,
      story: "",
    };
    await call("caudillo", { caudillo, caudilloRevision: 0 }, who);
    return who;
  };
  const enter = async ({ cookie, name }, query = "") => {
    const seat = listen(
      await mf.dispatchFetch(`${origin}/api/dominios/charla${query}`, {
        headers: {
          "cf-connecting-ip": name,
          cookie,
          origin,
          upgrade: "websocket",
          "x-seat": encodeURIComponent(JSON.stringify(ADMIN)),
        },
      })
    );
    return { ...seat, hello: await seat.next((m) => m.t === "hola") };
  };
  const [owner, ana, beto] = await Promise.all(
    ["Gobierno", "Rosario", "Benicio"].map(join)
  );
  await makeOwner(db, "Gobierno");
  const [an, be] = [await enter(ana, "?admin=true"), await enter(beto)];
  assert.equal(an.hello.settings.admin, undefined);

  // Only whoever opens the panel gives it, and having it does not open the panel.
  await call(
    "anuncio",
    { reason: "prueba", act: "dar", who: "Rosario" },
    ana,
    404
  );
  const given = await call(
    "anuncio",
    { reason: "prueba", act: "dar", who: "Rosario" },
    owner
  );
  assert.equal(given.admin, true);
  assert.equal((await an.next(settings)).settings.admin, true);
  assert.equal(
    (await call("jugador", { who: "Rosario" }, owner)).player.admin,
    1
  );
  await call(
    "anuncio",
    { reason: "prueba", act: "dar", who: "Benicio" },
    ana,
    404
  );
  await call("jugadores", {}, ana, 404);
  assert.equal(
    (
      await call(
        "anuncio",
        { reason: "prueba", act: "dar", who: "Nadie" },
        owner
      )
    ).admin,
    false
  );
  an.send({ room: "mundo", t: "decir", text: "Hola @todos" });
  assert.equal((await be.next(heard("Hola @todos"))).message.called, true);
  assert.equal((await enter(ana)).hello.settings.admin, true);

  await call(
    "anuncio",
    { reason: "prueba", act: "quitar", who: "Rosario" },
    owner
  );
  an.send({ room: "mundo", t: "decir", text: "Chau @todos" });
  assert.equal((await an.next(settings)).settings.admin, undefined);
  assert.equal((await be.next(heard("Chau @todos"))).message.all, undefined);
  await an.next(warned("Solo un admin"));

  // Nobody new can be called like everybody.
  for (const name of ["Todos", "ALL"]) {
    await call("register", { password }, { name }, 409);
  }
  await call("register", { password }, { name: "todosantos" });
});

test("The first admins are those of the panel", async () => {
  const db = new DatabaseSync(":memory:");
  db.exec(`CREATE TABLE "user" (id TEXT PRIMARY KEY); CREATE TABLE staff (user_id TEXT PRIMARY KEY);
    INSERT INTO "user" VALUES ('a'),('b'); INSERT INTO staff VALUES ('a');`);
  db.exec(await readFile("migrations/0013_admin.sql", "utf8"));
  assert.deepEqual(
    db
      .prepare("SELECT user_id FROM admin")
      .all()
      .map((r) => r.user_id),
    ["a"]
  );
});
