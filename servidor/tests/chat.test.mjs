import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { prepare } from "../src/charla.ts";
import { endpoint } from "./panel.mjs";
import { landFor } from "./past.mjs";
import { answered, heard, plaza, said, warned } from "./plaza.mjs";
import { listen, origin, site } from "./site.mjs";

/** What the towns of these people are called. */
const TOWNS = /Posta|Otro Pago/;

/** A site with a way to register people and to open their chat. */
async function town(t) {
  const { db, mf } = await site(t, { DOMINIOS_SUERTE: "calma" });
  const call = async (action, body, who, expected = 200) => {
    const { url, from } = endpoint(action);
    const res = await mf.dispatchFetch(url, {
      body: JSON.stringify({ name: who?.name ?? "nobody", ...body }),
      headers: {
        "cf-connecting-ip": who?.name ?? "nobody",
        "content-type": "application/json",
        cookie: who?.cookie ?? "",
        origin: from,
      },
      credentials: "omit",
      method: "POST",
    });
    const data = await res.json();
    assert.equal(res.status, expected, `${action} ${data.error ?? ""}`);
    return { ...data, cookie: res.headers.get("set-cookie")?.split(";")[0] };
  };
  const door = (who, from = origin) =>
    mf.dispatchFetch(`${origin}/api/dominios/charla`, {
      headers: {
        "cf-connecting-ip": who?.name ?? "nobody",
        cookie: who?.cookie ?? "",
        origin: from,
        upgrade: "websocket",
      },
      credentials: "omit",
    });
  const enter = async (who) => {
    const seat = listen(await door(who));
    const hello = await seat.next((m) => m.t === "hola");
    return { ...seat, hello };
  };
  /** The first town of somebody, which opens the room of their faction. */
  const found = (who, faction) =>
    call(
      "mundo",
      { order: { name: "Posta", op: "fundacion", province: landFor(faction) } },
      who
    );
  const join = async (name, faction, settled = true) => {
    const password = randomBytes(18).toString("hex");
    const { cookie } = await call("register", { name, password });
    const who = { cookie, name, password };
    const caudillo = {
      emblem: 1,
      faction,
      first: "Ana",
      last: name,
      portrait: 1,
      skill: 1,
      story: "",
    };
    await call("caudillo", { caudillo, caudilloRevision: 0 }, who);
    if (settled) {
      await found(who, faction);
    }
    return who;
  };
  /** As if everybody had come to the game that many days ago. */
  const since = (days) =>
    db
      .prepare('UPDATE "user" SET "createdAt"=?')
      .bind(new Date(Date.now() - days * 86_400_000).toISOString())
      .run();
  return { call, db, door, enter, found, join, mf, since };
}

test("Players talk, choose whom to hear and the staff keeps order", async (t) => {
  const { call, db, door, enter, join, mf, since } = await town(t);
  assert.equal((await door(undefined)).status, 401);
  const people = await Promise.all([
    join("Rosario", 1),
    join("Benicio", 1),
    join("Lautaro", 3),
    join("Clemente", 3),
    join("Gobierno", 0),
  ]);
  const [rosario, benicio, lautaro, clemente, owner] = people;
  await since(4);
  assert.equal((await door(rosario, "https://otro.example")).status, 403);
  const [ro, be, la] = await Promise.all(
    [rosario, benicio, lautaro].map(enter)
  );
  assert.deepEqual(
    ro.hello.rooms.map((r) => r.room),
    ["mundo", "faccion"]
  );

  // The world hears everything, a faction only its own.
  ro.send({ t: "decir", room: "mundo", text: "  Buen \n día\u202e " });
  const { message } = await la.next(heard("Buen día"));
  assert.equal(message.user, "Rosario");
  assert.equal(message.mine, false);
  assert.equal((await ro.next(heard("Buen día"))).message.mine, true);
  ro.send({ t: "decir", room: "faccion", text: "Ataquemos de noche" });
  await be.next(heard("Ataquemos de noche"));

  // Letters reach both ends and nobody else.
  ro.send({ t: "decir", room: "@lautaro", text: "¿Hacemos las paces?" });
  const letter = await la.next(heard("¿Hacemos las paces?"));
  assert.equal(letter.message.room, "@Rosario");
  assert.equal(letter.other.user, "Rosario");
  assert.equal(
    (await ro.next(heard("¿Hacemos las paces?"))).message.room,
    "@Lautaro"
  );
  ro.send({ t: "decir", room: "@Nadie", text: "¿Hola?" });
  await ro.next((m) => m.t === "aviso" && m.text.includes("todavía no entró"));

  // What was said is there for whoever arrives later, except other rooms.
  const cl = await enter(clemente);
  assert.deepEqual(said(cl.hello, "mundo"), ["Buen día"]);
  assert.deepEqual(said(cl.hello, "faccion"), []);
  assert.equal(cl.hello.rooms.length, 2);
  cl.send({ t: "denunciar", id: letter.message.id, why: "otro" });
  await cl.next((m) => m.t === "aviso" && m.text.includes("ya no está"));

  // Too fast, and the same again.
  be.send({ t: "decir", room: "mundo", text: "Vendo caballos" });
  be.send({ t: "decir", room: "mundo", text: "Vendo caballos" });
  await be.next((m) => m.t === "aviso" && m.text === "Ya dijiste eso.");
  for (let n = 0; n < 6; n++) {
    be.send({ t: "decir", room: "mundo", text: `Oferta ${n}` });
  }
  await be.next((m) => m.t === "aviso" && m.text.includes("muy rápido"));
  be.send({ t: "decir", room: "mundo", text: "x".repeat(900) });
  await be.next((m) => m.t === "aviso");

  // Not hearing somebody hides also the past.
  la.send({ t: "silenciar", who: "benicio" });
  const calm = await la.next((m) => m.t === "hola");
  assert.deepEqual(calm.muted, ["Benicio"]);
  assert.deepEqual(said(calm, "mundo"), ["Buen día"]);
  la.send({ t: "escuchar", who: "Benicio" });
  const again = await la.next((m) => m.t === "hola");
  assert.ok(said(again, "mundo").includes("Vendo caballos"));

  // Three different people hide a message at once.
  const offer = again.rooms[0].messages.find((m) => m.text === "Oferta 1");
  for (const seat of [ro, la, la, cl]) {
    seat.send({ t: "denunciar", id: offer.id, why: "spam" });
  }
  await be.next((m) => m.t === "borrado" && m.id === offer.id);

  // Only the staff sees the reports and decides.
  await call("denuncias", {}, rosario, 404);
  await call("resolver", { message: offer.id, act: "nada" }, rosario, 404);
  await db
    .prepare(
      `INSERT INTO panel_roles SELECT id,'admin','seed',1 FROM "user" WHERE username='gobierno'`
    )
    .run();
  const { reports } = await call("denuncias", {}, owner);
  assert.equal(reports.length, 1);
  assert.equal(reports[0].n, 3);
  assert.equal(reports[0].user, "Benicio");
  assert.equal(reports[0].hidden, 1);
  assert.equal(reports[0].before.at(-1).text, "Oferta 0");
  const left = await call(
    "resolver",
    { act: "callar", days: 1, reason: "spam", message: offer.id },
    owner
  );
  assert.deepEqual(left.reports, []);
  be.send({ t: "decir", room: "mundo", text: "¿Me escuchan?" });
  await be.next((m) => m.t === "aviso" && m.text.includes("24 h"));

  // Whoever leaves takes their words along.
  await call("delete", { password: rosario.password }, rosario);
  la.send({ t: "escuchar", who: "Benicio" });
  const after = await la.next((m) => m.t === "hola");
  assert.ok(!said(after, "mundo").includes("Buen día"));
  assert.equal(after.rooms.length, 2);

  // Every night leaves out what is more than thirty days old.
  const rooms = await mf.getDurableObjectNamespace("DOMINIOS_CHARLA");
  const room = rooms.get(rooms.idFromName("virreinato-1"));
  const night = async (days) => {
    const now = Date.now() + days * 86_400_000;
    await room.fetch("https://charla/limpiar", {
      body: JSON.stringify({ now }),
      method: "POST",
    });
    la.send({ t: "escuchar", who: "Benicio" });
    return said(await la.next((m) => m.t === "hola"), "mundo").length;
  };
  assert.ok((await night(29)) > 0);
  assert.equal(await night(31), 0);
});

/** Two from one faction and one from another, all of them connected. */
async function meeting(t) {
  const site = await town(t);
  const who = await Promise.all([
    site.join("Rosario", 1),
    site.join("Benicio", 1),
    site.join("Lautaro", 3),
  ]);
  const [ro, be, la] = await Promise.all(who.map(site.enter));
  // Whatever was sent before this has already arrived.
  const settled = async (seat) => {
    seat.send({
      t: "escuchar",
      who: seat.hello.user === "Benicio" ? "Rosario" : "Benicio",
    });
    return await seat.next((m) => m.t === "hola");
  };
  return { ...site, be, la, ro, settled, who };
}

test("Messages gather reactions and answers", async (t) => {
  const { be, call, db, la, ro, settled, who } = await meeting(t);
  ro.send({ t: "decir", room: "mundo", text: "Cambio madera por plata" });
  const { id } = (await la.next(heard("Cambio madera por plata"))).message;

  // One tap adds it for everybody, the same one takes it away.
  const changed = (m) => m.t === "reaccion";
  la.send({ t: "reaccionar", id, kind: "mate", on: true });
  la.send({ t: "reaccionar", id, kind: "mate", on: true });
  assert.deepEqual(await ro.next(changed), {
    id,
    kind: "mate",
    on: true,
    t: "reaccion",
    user: "Lautaro",
  });
  be.send({ t: "reaccionar", id, kind: "cualquiera", on: true });
  be.send({ t: "reaccionar", id, kind: "mate", on: true });
  assert.equal((await ro.next(changed)).user, "Benicio");
  be.send({ t: "reaccionar", id, kind: "risa", on: true });
  be.send({ t: "reaccionar", id, kind: "risa", on: false });
  await ro.next((m) => m.t === "reaccion" && !m.on);
  const [mate, ...others] = (await settled(la)).rooms[0].messages[0].reactions;
  assert.deepEqual(others, []);
  assert.deepEqual([mate.kind, mate.mine, mate.n], ["mate", true, 2]);
  assert.deepEqual(mate.who.sort(), ["Benicio", "Lautaro"]);

  // Answers live in the thread: the room only counts them.
  la.send({ t: "decir", room: "mundo", text: "¿Cuánta?", thread: id });
  const answer = await ro.next(answered("¿Cuánta?"));
  assert.equal(answer.message.thread, id);
  assert.equal(answer.root.text, "Cambio madera por plata", "it is theirs");
  assert.equal((await be.next(answered("¿Cuánta?"))).root, undefined);
  be.send({ t: "decir", text: "A mí me sobra", thread: id });
  await ro.next(answered("A mí me sobra"));
  const late = await settled(ro);
  assert.deepEqual(said(late, "mundo"), ["Cambio madera por plata"]);
  const { answers } = late.rooms[0].messages[0];
  assert.equal(answers.n, 2);
  assert.equal(answers.last.text, "A mí me sobra");
  assert.equal(answers.last.name, "Ana Benicio");
  assert.deepEqual(
    late.threads.map((o) => [o.id, o.unread]),
    [[id, 2]]
  );
  ro.send({ t: "visto", thread: id, id: answers.last.id });
  assert.equal((await settled(ro)).threads[0].unread, 0);

  // It opens whole, also from one of its answers, and is one level deep.
  ro.send({ t: "abrir", id: answer.message.id });
  const open = await ro.next((m) => m.t === "hilo");
  assert.equal(open.root.id, id);
  assert.deepEqual(
    open.messages.map((m) => m.text),
    ["¿Cuánta?", "A mí me sobra"]
  );
  ro.send({ t: "decir", text: "Otro nivel", thread: answer.message.id });
  await ro.next(warned("no se puede responder"));

  // Muting hides the answers and the reactions of that person too.
  ro.send({ t: "silenciar", who: "Benicio" });
  const calm = (await ro.next((m) => m.t === "hola")).rooms[0].messages[0];
  assert.equal(calm.answers.n, 1);
  assert.deepEqual(calm.reactions[0].who, ["Lautaro"]);
  be.send({ t: "decir", text: "¿Me leés?", thread: id });
  await la.next(answered("¿Me leés?"));
  ro.send({ t: "abrir", id });
  assert.equal((await ro.next((m) => m.t === "hilo")).messages.length, 1);

  // Faction threads stay in the faction, and letters have none.
  ro.send({ t: "decir", room: "faccion", text: "Junten caballos" });
  const own = (await be.next(heard("Junten caballos"))).message.id;
  la.send({ t: "decir", text: "Los escucho", thread: own });
  await la.next(warned("ya no está"));
  la.send({ t: "abrir", id: own });
  await la.next(warned("ya no está"));
  la.send({ t: "reaccionar", id: own, kind: "risa", on: true });
  assert.equal(
    (await la.next((m) => m.t === "reaccion" && m.id === own)).on,
    false
  );
  la.send({ t: "decir", room: "@Rosario", text: "En privado" });
  const letter = (await ro.next(heard("En privado"))).message.id;
  ro.send({ t: "decir", text: "Hilo", thread: letter });
  await ro.next(warned("no se puede responder"));

  // Reports of an answer show how the thread began.
  la.send({ t: "denunciar", id: answers.last.id, why: "spam" });
  await la.next(warned("Gracias"));
  await db
    .prepare(
      `INSERT INTO panel_roles SELECT id,'admin','seed',1 FROM "user" WHERE username='lautaro'`
    )
    .run();
  const { reports } = await call("denuncias", {}, who[2]);
  assert.equal(reports[0].thread, id);
  assert.deepEqual(
    reports[0].before.map((m) => m.text),
    ["Cambio madera por plata", "¿Cuánta?"]
  );
  await call(
    "resolver",
    { act: "borrar", reason: "spam", message: answers.last.id },
    who[2]
  );
  assert.equal((await be.next((m) => m.t === "borrado")).thread, id);

  // Too many taps are refused and the page learns how it stayed.
  for (let n = 0; n < 12; n++) {
    be.send({ t: "reaccionar", id, kind: "espadas", on: n % 2 === 0 });
  }
  await be.next(warned("muy rápido"));

  // A thread leaves with the message that began it.
  await call("delete", { password: who[0].password }, who[0]);
  const left = await settled(la);
  assert.deepEqual(said(left, "mundo"), []);
  assert.deepEqual(left.threads, []);
  la.send({ t: "abrir", id: answers.last.id });
  await la.next(warned("ya no está"));
});

test("An @ calls one person, unless they would rather not", async (t) => {
  const { be, la, ro, settled } = await meeting(t);
  ro.send({
    t: "decir",
    room: "mundo",
    text: "Che @lautaro, mirá. Y @Nadie, y ana@Benicio",
  });
  const { message } = await la.next((m) => m.t === "mensaje");
  assert.deepEqual(message.names, ["Lautaro"]);
  const hello = await settled(la);
  assert.deepEqual(
    hello.mentions.map((m) => m.id),
    [message.id]
  );
  assert.equal(hello.mentionsSeen, 0);
  la.send({ t: "visto", room: "menciones", id: message.id });
  assert.equal((await settled(la)).mentionsSeen, message.id);

  // In the faction only its people can be called.
  ro.send({ t: "decir", room: "faccion", text: "@Benicio y @Lautaro" });
  assert.deepEqual(
    (await be.next((m) => m.message?.room === "faccion")).message.names,
    ["Benicio"]
  );

  // Names to complete come from people connected now, and a few letters.
  const ask = async (seat, text) => {
    seat.send({ t: "nombres", room: "mundo", text });
    return (await seat.next((m) => m.t === "nombres")).people.map(
      (p) => p.user
    );
  };
  assert.deepEqual(await ask(ro, "la"), ["Lautaro"]);
  assert.deepEqual(await ask(ro, "ro"), [], "not oneself");
  ro.send({ t: "nombres", room: "mundo", text: "" });

  // Muted: said, but it calls nobody, and the author is not told.
  la.send({ t: "silenciar", who: "Benicio" });
  await la.next((m) => m.t === "hola");
  be.send({ t: "decir", room: "mundo", text: "@Lautaro contestame" });
  await ro.next(heard("@Lautaro contestame"));
  la.send({ t: "escuchar", who: "Benicio" });
  assert.equal((await la.next((m) => m.t === "hola")).mentions.length, 1);

  // Turned off: the name stays as plain text and the author learns why.
  la.send({ t: "ajustar", mentions: false });
  assert.deepEqual((await la.next((m) => m.t === "ajustes")).settings, {
    letters: "todos",
    mentions: false,
    world: true,
  });
  ro.send({ t: "decir", room: "mundo", text: "¿Y ahora, @Lautaro?" });
  assert.equal(
    (await be.next(heard("¿Y ahora, @Lautaro?"))).message.names,
    undefined
  );
  await ro.next(warned("Lautaro no recibe menciones"));
  assert.deepEqual(await ask(ro, "la"), []);
  assert.equal((await settled(la)).mentions.length, 1);
});

test("Nobody calls a crowd nor the same person over and over", async (t) => {
  const { enter, join, la, ro } = await meeting(t);
  await enter(await join("Clemente", 3));
  await enter(await join("Gregorio", 2));
  ro.send({
    t: "decir",
    room: "mundo",
    text: "@Benicio @Lautaro @Clemente @Gregorio",
  });
  await ro.next(warned("hasta 3 personas"));
  for (let n = 0; n < 5; n++) {
    ro.send({
      t: "decir",
      room: "mundo",
      text: `${n} @Benicio @Lautaro @Clemente`,
    });
  }
  await la.next(heard("3 @Benicio @Lautaro @Clemente"));
  await ro.next(warned("mucha gente"));
});

test("Each one decides about the world and their letters", async (t) => {
  const { be, enter, la, ro, settled, who } = await meeting(t);
  ro.send({ t: "decir", room: "mundo", text: "Buenas" });
  const { id } = (await la.next(heard("Buenas"))).message;
  assert.deepEqual(la.hello.settings, {
    letters: "todos",
    mentions: true,
    world: true,
  });

  // Out of the world nothing from it arrives, and nothing can be done there.
  la.send({ t: "ajustar", world: false });
  const out = await la.next((m) => m.t === "hola");
  assert.deepEqual(
    out.rooms.map((r) => r.room),
    ["faccion"]
  );
  assert.equal(out.settings.world, false);
  la.send({ t: "decir", room: "mundo", text: "¿Se oye?" });
  await la.next(warned("No estás en Mundo"));
  for (const order of [
    { t: "abrir", id },
    { t: "decir", thread: id, text: "¿Se oye?" },
    { t: "denunciar", id, why: "spam" },
  ]) {
    la.send(order);
    await la.next(warned("ya no está"));
  }
  ro.send({ t: "decir", room: "mundo", text: "@Lautaro, volvé" });
  await be.next(heard("@Lautaro, volvé"));
  ro.send({ t: "reaccionar", id, kind: "bien", on: true });
  ro.send({ t: "decir", room: "@Lautaro", text: "Te hablo por acá" });
  let world = 0;
  await la.next((m) => {
    world += Number(m.message?.room === "mundo" || m.t === "reaccion");
    return heard("Te hablo por acá")(m);
  });
  assert.equal(world, 0);
  // It is kept with the account, and can be undone.
  const again = await enter(who[2]);
  assert.equal(again.hello.settings.world, false);
  assert.deepEqual(again.hello.mentions, []);
  la.send({ t: "ajustar", world: true });
  assert.equal(
    said(await again.next((m) => m.t === "hola"), "mundo").length,
    2
  );

  // Only allies: the same faction and whoever they wrote to.
  const letter = (from, to, text) =>
    from.send({ t: "decir", room: `@${to}`, text });
  be.send({ t: "ajustar", letters: "aliados", world: "no" });
  assert.deepEqual((await be.next((m) => m.t === "ajustes")).settings, {
    letters: "aliados",
    mentions: true,
    world: true,
  });
  letter(la, "Benicio", "¿Quién sos?");
  await la.next(warned("solo recibe mensajes privados de sus aliados"));
  letter(ro, "Benicio", "Somos del mismo lado");
  await be.next(heard("Somos del mismo lado"));
  letter(be, "Lautaro", "Decime vos");
  await la.next(heard("Decime vos"));
  letter(la, "Benicio", "Ahora sí");
  const heardIt = (await be.next(heard("Ahora sí"))).message.id;

  // Nobody: what was said stays to be read, but it goes no further.
  be.send({ t: "ajustar", letters: "nadie" });
  await be.next((m) => m.t === "ajustes");
  letter(ro, "Benicio", "¿Estás?");
  await ro.next(warned("prefiere no recibir"));
  letter(be, "Rosario", "Acá estoy");
  await be.next(warned("Elegiste que nadie"));
  la.send({ t: "reaccionar", id: heardIt, kind: "risa", on: true });
  await la.next(warned("prefiere no recibir"));
  assert.ok(said(await settled(be), "@Lautaro").includes("Ahora sí"));
  be.send({ t: "ajustar", letters: "cualquiera" });
  assert.equal(
    (await be.next((m) => m.t === "ajustes")).settings.letters,
    "nadie"
  );
});

test("What was said before threads existed is still there", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE person (id TEXT PRIMARY KEY, user TEXT NOT NULL COLLATE NOCASE, name TEXT NOT NULL, faction INTEGER NOT NULL);
    CREATE TABLE message (id INTEGER PRIMARY KEY AUTOINCREMENT, room TEXT NOT NULL, author TEXT NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0);
    INSERT INTO person VALUES ('a','Rosario','Ana Rosario',1);
    INSERT INTO message (room,author,text,at) VALUES ('mundo','a','Buen día',1);`);
  const sql = {
    exec(query) {
      if (query.startsWith("PRAGMA")) {
        return { toArray: () => db.prepare(query).all() };
      }
      db.exec(query);
    },
  };
  prepare(sql);
  prepare(sql);
  const message = db.prepare("SELECT * FROM message").get();
  assert.equal(message.text, "Buen día");
  assert.equal(message.thread, 0);
  const person = db.prepare("SELECT * FROM person").get();
  assert.deepEqual(
    [person.world, person.mentions, person.letters],
    [1, 1, "todos"]
  );
});

test("The room of a faction opens with the first town", async (t) => {
  const { enter, found, join } = await town(t);
  const [ana, berta] = await Promise.all([
    join("Anahi", 1, false),
    join("Berta", 1),
  ]);
  const [an, be] = await Promise.all([ana, berta].map(enter));
  assert.deepEqual(
    an.hello.rooms.map((r) => r.room),
    ["mundo"]
  );
  be.send({ t: "decir", room: "faccion", text: "@Anahi, en el vado" });
  const { message } = await be.next(heard("@Anahi, en el vado"));
  an.send({ t: "decir", room: "faccion", text: "¿A qué hora?" });
  await an.next(warned("cuando fundás tu primer pueblo"));
  for (const order of [
    { t: "abrir", id: message.id },
    { t: "decir", thread: message.id, text: "¿A qué hora?" },
    { t: "denunciar", id: message.id, why: "spam" },
  ]) {
    an.send(order);
    await an.next(warned("ya no está"));
  }
  // Coming back does not tell it either, not even that they were named.
  const before = await enter(ana);
  assert.equal(JSON.stringify(before.hello).includes("vado"), false);
  await assert.rejects(an.next(heard("@Anahi, en el vado"), 300));

  // The page that was open is closed, and comes back with the room.
  await found(ana, 1);
  const now = await enter(ana);
  assert.deepEqual(said(now.hello, "faccion"), ["@Anahi, en el vado"]);
  now.send({ t: "decir", room: "faccion", text: "Llegué" });
  await be.next(heard("Llegué"));
});

test("Whoever changes sides leaves the rooms of the old one", async (t) => {
  const { ask, enter } = await plaza(t);
  const [an, be] = [await enter("Anahi", 1), await enter("Berta", 1)];
  be.send({ t: "decir", room: "faccion", text: "Nos vemos en el vado" });
  await an.next(heard("Nos vemos en el vado"));

  // The page that was open hears and says nothing more.
  await ask("mudar", { id: an.id });
  be.send({ t: "decir", room: "faccion", text: "Mejor en la posta" });
  await be.next(heard("Mejor en la posta"));
  await assert.rejects(an.next(heard("Mejor en la posta"), 400));
  try {
    an.send({ t: "decir", room: "faccion", text: "¿A qué hora?" });
  } catch {
    // It is already closed.
  }
  const now = await enter("Anahi", 3);
  assert.deepEqual(said(now.hello, "faccion"), []);
  now.send({ t: "decir", room: "faccion", text: "Llegué" });
  await now.next(heard("Llegué"));
  const other = await enter("Berta", 1);
  assert.deepEqual(said(other.hello, "faccion"), [
    "Nos vemos en el vado",
    "Mejor en la posta",
  ]);
});

test("Accounts made for it do not hide what others say", async (t) => {
  const { enter } = await plaza(t);
  const fresh = { born: Date.now() - 86_400_000 };
  const ro = await enter("Rosario");
  ro.send({ t: "decir", room: "mundo", text: "Vendo caballos" });
  const { id } = (await ro.next(heard("Vendo caballos"))).message;
  const report = async (name, more) => {
    const seat = await enter(name, 1, "", more);
    seat.send({ t: "denunciar", id, why: "spam" });
    await seat.next((m) => m.t === "aviso");
  };
  const gone = (m) => m.t === "borrado" && m.id === id;
  // Without a town, or too new: the staff reads them, and that is all.
  await report("Uno", fresh);
  await report("Dos", fresh);
  await report("Tres", { settled: false });
  await report("Cuatro");
  await report("Cinco");
  await assert.rejects(ro.next(gone, 300));
  await report("Seis");
  await ro.next(gone);
});

test("The chat names the account and the caudillo as it is now, never a town", async (t) => {
  const { call, enter, join } = await town(t);
  const ana = await join("ana", 2);
  const beto = await join("beto", 2);
  const [first, other] = [await enter(ana), await enter(beto)];
  const says = async (seat, text) => {
    seat.send({ room: "faccion", t: "decir", text });
    return (await other.next(heard(text))).message;
  };
  const before = await says(first, "uno");
  const { towns } = await call("mundo", { order: { op: "estado" } }, ana);
  await call(
    "mundo",
    { order: { name: "Otro Pago", op: "nombrar", town: towns[0].id } },
    ana
  );
  const after = await says(first, "dos");
  for (const line of [before, after]) {
    assert.equal(line.user, "ana");
    assert.equal(line.name, "Ana ana");
    assert.ok(!TOWNS.test(JSON.stringify(line)));
  }
  // The page that was open comes back on its own, with the new name.
  const caudillo = {
    emblem: 1,
    faction: 2,
    first: "Juana",
    last: "Paz",
    portrait: 1,
    skill: 1,
    story: "",
  };
  await call("caudillo", { caudillo, caudilloRevision: 1 }, ana);
  await first.closed;
  const again = await enter(ana);
  assert.equal((await says(again, "tres")).name, "Juana Paz");
  assert.deepEqual(said(again.hello, "faccion"), ["uno", "dos"]);
});
