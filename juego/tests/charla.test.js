import { test } from "node:test";
import assert from "node:assert/strict";
import { calling, Talk } from "../src/charla.js";

const message = (id, room, extra = {}) => ({
  id,
  room,
  user: "Benicio",
  name: "Benicio Paz",
  faction: 1,
  text: "Texto " + id,
  at: id,
  mine: false,
  ...extra,
});
function start(t) {
  const lines = [],
    warnings = [];
  const talk = new Talk({
    change() {},
    warn: (...w) => warnings.push(w),
    socket() {
      const s = {
        readyState: 1,
        sent: [],
        send: (m) => s.sent.push(m === "p" ? m : JSON.parse(m)),
        close() {},
        hear: (m) => s.onmessage({ data: JSON.stringify(m) }),
      };
      lines.push(s);
      return s;
    },
  });
  t.after(() => talk.close());
  talk.open("ws://prueba");
  return { talk, lines, warnings };
}
const hello = (rooms, muted = []) => ({ t: "hola", user: "Ana", muted, rooms });

test("La charla cuenta lo que falta leer y lo marca", (t) => {
  const { talk, lines } = start(t);
  const [line] = lines;
  assert.equal(talk.say("mundo", "Hola"), false, "todavía no entró");
  line.hear(
    hello([
      { room: "mundo", messages: [message(1, "mundo")], seen: 0 },
      { room: "faccion", messages: [message(2, "faccion")], seen: 1 },
    ]),
  );
  assert.equal(talk.unread("mundo"), 0, "lo anterior a llegar no es novedad");
  assert.equal(talk.unread("faccion"), 1);
  talk.read("mundo");
  assert.deepEqual(line.sent.at(-1), { t: "visto", room: "mundo", id: 1 });
  line.hear({ t: "mensaje", message: message(3, "mundo") });
  line.hear({ t: "mensaje", message: message(3, "mundo") });
  assert.equal(talk.unread("mundo"), 1, "el mismo mensaje no llega dos veces");
  assert.equal(talk.waiting, 1, "el mundo no suma afuera");
  const other = { user: "Benicio", name: "Benicio Paz", faction: 1 };
  line.hear({ t: "mensaje", message: message(4, "@Benicio"), other });
  assert.equal(talk.waiting, 2);
  line.hear({ t: "borrado", id: 4 });
  assert.equal(talk.waiting, 1);
});

test("Lo que el servidor rechaza vuelve, y la línea se rehace", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  const { talk, lines, warnings } = start(t);
  const rooms = [{ room: "mundo", messages: [], seen: 0 }];
  lines[0].hear(hello(rooms));
  assert.ok(talk.say("mundo", "Muy rápido"));
  lines[0].hear({ t: "aviso", text: "Esperá." });
  assert.deepEqual(warnings, [
    ["Esperá.", { room: "mundo", text: "Muy rápido" }],
  ]);
  const letter = talk.write({ user: "Lautaro", name: "Lautaro", faction: 3 });
  lines[0].onclose({ reason: "" });
  assert.equal(talk.on, false);
  t.mock.timers.tick(1400);
  assert.equal(lines.length, 2);
  lines[1].hear(hello(rooms));
  assert.ok(talk.rooms.has(letter), "la carta sin empezar sigue ahí");
  // A line that stops answering is replaced too.
  t.mock.timers.tick(50_000);
  assert.equal(lines[1].sent.at(-1), "p");
  t.mock.timers.tick(50_000);
  t.mock.timers.tick(1400);
  assert.equal(lines.length, 3);
  // Another tab took the place: wait until somebody looks at this one.
  lines[2].onclose({ reason: "Otra pestaña" });
  t.mock.timers.tick(60_000);
  assert.equal(lines.length, 3);
  talk.wake();
  assert.equal(lines.length, 4);
});

const full = (rooms, extra = {}) => ({
  ...hello(rooms),
  settings: { letters: "todos", mentions: true, world: true },
  threads: [],
  mentions: [],
  mentionsSeen: 0,
  ...extra,
});

test("Las reacciones se ven enseguida y no se cuentan dos veces", (t) => {
  const { talk, lines } = start(t);
  const [line] = lines;
  const own = message(5, "mundo");
  line.hear(full([{ room: "mundo", messages: [own], seen: 5 }]));
  const [m] = talk.rooms.get("mundo").messages;
  talk.react(5, "mate");
  assert.deepEqual(line.sent.at(-1), {
    t: "reaccionar",
    id: 5,
    kind: "mate",
    on: true,
  });
  const news = { t: "reaccion", id: 5, kind: "mate" };
  line.hear({ ...news, user: "Ana", on: true });
  line.hear({ ...news, user: "Lautaro", on: true });
  assert.deepEqual(m.reactions, [
    { kind: "mate", n: 2, who: ["Ana", "Lautaro"], mine: true },
  ]);
  // The same tap takes it away, and a refusal gives it back.
  talk.react(5, "mate");
  assert.equal(line.sent.at(-1).on, false);
  assert.equal(m.reactions[0].n, 1);
  line.hear({ ...news, user: "Ana", on: true });
  assert.equal(m.reactions[0].n, 2);
  for (const user of ["Ana", "Lautaro"])
    line.hear({ ...news, user, on: false });
  assert.deepEqual(m.reactions, []);
  // Of many people only the first names arrive.
  m.reactions = [{ kind: "risa", n: 3, who: ["Lautaro"] }];
  line.hear({ ...news, kind: "risa", user: "Clemente", on: false });
  assert.equal(m.reactions[0].n, 2);
});

test("Un hilo se abre aparte y avisa a quien participa", (t) => {
  const { talk, lines, warnings } = start(t);
  const [line] = lines;
  const root = message(5, "mundo", { user: "Ana", mine: true });
  line.hear(full([{ room: "mundo", messages: [root], seen: 5 }]));
  const reply = (id, extra) =>
    message(id, "mundo", { thread: 5, user: "Benicio", ...extra });
  line.hear({ t: "respuesta", message: reply(6), root });
  line.hear({ t: "respuesta", message: reply(7) });
  const { messages } = talk.rooms.get("mundo");
  assert.equal(messages.length, 1, "la conversación no se llena de respuestas");
  assert.equal(messages[0].answers.n, 2);
  assert.equal(messages[0].answers.last.text, "Texto 7");
  assert.equal(messages[0].answers.last.name, "Benicio Paz");
  assert.equal(talk.waiting, 1, "el servidor dice cuáles son tuyas");
  talk.unfold(5);
  assert.deepEqual(line.sent.at(-1), { t: "abrir", id: 5 });
  line.hear({ t: "hilo", root, messages: [reply(6), reply(7)] });
  talk.readThread();
  assert.deepEqual(line.sent.at(-1), { t: "visto", thread: 5, id: 7 });
  assert.equal(talk.waiting, 0);
  // What is said while it is open goes there, and what is refused comes back.
  assert.ok(talk.say("mundo", "Trato hecho", 5));
  assert.equal(line.sent.at(-1).thread, 5);
  line.hear({ t: "aviso", text: "Esperá." });
  assert.deepEqual(warnings.at(-1)[1], {
    room: "mundo",
    text: "Trato hecho",
    thread: 5,
  });
  line.hear({ t: "respuesta", message: reply(8, { user: "Ana", mine: true }) });
  assert.equal(talk.thread.messages.length, 3);
  line.hear({ t: "borrado", id: 8, thread: 5 });
  assert.equal(talk.thread.messages.length, 2);
  assert.equal(talk.copies(5).values().next().value.answers.n, 2);
  // Without the message that began it there is no thread.
  line.hear({ t: "borrado", id: 5 });
  assert.equal(talk.thread, null);
  assert.equal(talk.threads.size, 0);
  talk.unfold(99);
  line.hear({ t: "aviso", text: "Ese mensaje ya no está." });
  assert.equal(talk.thread, null);
});

test("Una mención cuenta una sola vez y se apaga al leerla", (t) => {
  const { talk, lines } = start(t);
  const [line] = lines;
  const old = message(3, "mundo", { names: ["Ana"] });
  line.hear(
    full(
      [
        { room: "mundo", messages: [], seen: 1 },
        { room: "faccion", messages: [], seen: 1 },
      ],
      { mentions: [old], mentionsSeen: 3 },
    ),
  );
  assert.equal(talk.waiting, 0);
  const first = message(6, "mundo", { names: ["Ana"] }),
    second = message(7, "faccion", { names: ["Benicio", "Ana"] });
  line.hear({ t: "mensaje", message: first });
  line.hear({ t: "mensaje", message: second });
  line.hear({
    t: "mensaje",
    message: message(8, "mundo", { names: ["Bruno"] }),
  });
  assert.equal(talk.yours, 2);
  assert.equal(talk.waiting, 2, "la de la facción no suma dos veces");
  // Reading only the last one does not mark the one before.
  talk.saw([second]);
  assert.equal(talk.yours, 1);
  assert.equal(talk.mentionsSeen, 3);
  talk.saw([first]);
  assert.deepEqual(line.sent.at(-1), { t: "visto", room: "menciones", id: 7 });
  assert.equal(talk.yours, 0);
});

test("El @ propone a quien escribió y a quien está conectado", (t) => {
  assert.deepEqual(calling("Che @lau", 8), { start: 4, text: "lau" });
  assert.deepEqual(calling("@", 1), { start: 0, text: "" });
  assert.equal(calling("ana@lau", 7), null, "un correo no llama a nadie");
  assert.equal(calling("Che @lau vení", 13), null);
  const { talk, lines } = start(t);
  const messages = [
    message(1, "mundo", { user: "Lautaro" }),
    message(2, "mundo", { user: "Laura" }),
    message(3, "mundo", { user: "Lara", mine: true }),
    message(4, "mundo", { user: "Lazaro" }),
  ];
  lines[0].hear({
    ...full([{ room: "mundo", messages, seen: 4 }]),
    muted: ["Lazaro"],
  });
  lines[0].hear({
    t: "nombres",
    people: [
      { user: "Lautaro", name: "", faction: 1 },
      { user: "Ladislao", name: "", faction: 2 },
    ],
  });
  assert.deepEqual(
    talk.meant("mundo", "LA").map((p) => p.user),
    ["Laura", "Lautaro", "Ladislao"],
  );
});

test("Con un servidor anterior la charla sigue como estaba", (t) => {
  const { talk, lines } = start(t);
  lines[0].hear(hello([{ room: "mundo", messages: [], seen: 1 }]));
  assert.equal(talk.settings, null);
  lines[0].hear({ t: "mensaje", message: message(2, "mundo") });
  assert.equal(talk.unread("mundo"), 1);
  lines[0].hear({ t: "ajustes", settings: { letters: "nadie" } });
  assert.equal(talk.settings.letters, "nadie");
});

const crew = (room, name, users, extra) => ({
  room,
  name,
  people: users.map((user, n) => ({
    user,
    name: user + " Paz",
    faction: 1,
    ...(!n && { owner: true }),
  })),
  ...extra,
});

test("Los grupos van después de la facción y cuentan lo suyo", (t) => {
  const { talk, lines, warnings } = start(t);
  const [line] = lines;
  const other = { user: "Benicio", name: "", faction: 1 };
  line.hear(
    full([
      { room: "mundo", messages: [], seen: 0 },
      { room: "faccion", messages: [], seen: 0 },
      { room: "@Benicio", other, messages: [], seen: 0 },
    ]),
  );
  assert.equal(talk.grouped, false, "un servidor anterior no los tiene");
  const one = crew("g:1", "Los de siempre", ["Benicio", "Ana"]),
    two = crew("g:2", "Otros", ["Ana"], { asked: [] });
  line.hear({
    ...full([
      { room: "mundo", messages: [], seen: 0 },
      { room: "faccion", messages: [], seen: 0 },
      { room: "g:1", messages: [message(2, "g:1")], seen: 0 },
      { room: "@Benicio", other, messages: [], seen: 0 },
    ]),
    groups: [one],
    invites: [{ room: "g:2", name: "Otros", user: "Lauro", faction: 1, n: 1 }],
  });
  assert.equal(talk.grouped, true);
  assert.equal(talk.unread("g:1"), 1, "nada es anterior a haber entrado");
  assert.equal(talk.gathered, 2);
  assert.equal(talk.waiting, 2);
  // What was said stays when somebody comes or goes.
  line.hear({ t: "grupos", groups: [one, two], invites: [] });
  assert.deepEqual(
    [...talk.rooms.keys()],
    ["mundo", "faccion", "g:1", "g:2", "@Benicio"],
  );
  assert.equal(talk.rooms.get("g:1").messages.length, 1);
  assert.deepEqual(warnings, []);
  assert.deepEqual(
    talk.meant("g:1", "be").map((p) => p.user),
    ["Benicio"],
  );

  // Out of it nothing is left of what was said there.
  const root = message(2, "g:1", { names: ["Ana"] });
  line.hear({
    t: "respuesta",
    message: message(3, "g:1", { thread: 2, names: ["Ana"] }),
    root,
  });
  line.hear({ t: "mensaje", message: message(4, "faccion") });
  talk.unfold(2);
  line.hear({ t: "hilo", root, messages: [] });
  assert.equal(talk.yours, 1);
  line.hear({ t: "grupos", groups: [two], invites: [] });
  assert.deepEqual(warnings, [["Ya no estás en Los de siempre."]]);
  assert.equal(talk.rooms.has("g:1"), false);
  assert.equal(talk.thread, null);
  assert.equal(talk.threads.size, 0);
  assert.equal(talk.yours, 0);
  assert.equal(talk.rooms.get("faccion").messages.length, 1);
});

test("La marca queda donde se dejó de leer aunque ya cuente como leído", (t) => {
  const { talk, lines } = start(t);
  const [line] = lines;
  const messages = [
    message(1, "faccion"),
    message(2, "faccion", { user: "Ana", mine: true }),
    message(3, "faccion"),
    message(4, "faccion"),
  ];
  line.hear(
    full([
      { room: "mundo", messages: [message(9, "mundo")], seen: 0 },
      { room: "faccion", messages, seen: 1 },
    ]),
  );
  assert.equal(talk.pin("mundo"), false, "nunca la leyó: nada es novedad");
  assert.equal(talk.firstNew("mundo"), undefined);
  assert.equal(talk.pin("faccion"), true);
  assert.equal(talk.firstNew("faccion"), 3, "lo propio no es nuevo");
  talk.read("faccion");
  assert.equal(talk.unread("faccion"), 0);
  line.hear({ t: "mensaje", message: message(10, "faccion") });
  assert.equal(talk.firstNew("faccion"), 3, "lo que llega no la mueve");
  assert.equal(talk.firstNew("mundo"), undefined, "es de una sola sala");
  // Coming back with nothing new leaves it, and a new line does not lose it.
  talk.read("faccion");
  assert.equal(talk.pin("faccion"), false);
  line.hear(full([{ room: "faccion", messages, seen: 10 }]));
  assert.equal(talk.firstNew("faccion"), 3);
  // Without the message below it goes to the next one, never to later ones.
  line.hear({ t: "borrado", id: 3 });
  assert.equal(talk.firstNew("faccion"), 4);
  line.hear({ t: "borrado", id: 4 });
  line.hear({ t: "mensaje", message: message(11, "faccion") });
  assert.equal(talk.firstNew("faccion"), undefined);
});

test("La marca se va al contestar en esa sala y no en otra", (t) => {
  const { talk, lines } = start(t);
  const [line] = lines;
  const own = (id, room) => message(id, room, { user: "Ana", mine: true });
  line.hear(
    full([
      { room: "mundo", messages: [], seen: 1 },
      { room: "faccion", messages: [message(3, "faccion")], seen: 1 },
    ]),
  );
  talk.pin("faccion");
  line.hear({ t: "mensaje", message: own(4, "mundo") });
  assert.equal(talk.firstNew("faccion"), 3);
  line.hear({ t: "mensaje", message: own(5, "faccion") });
  assert.equal(talk.firstNew("faccion"), undefined);
});

test("Si lo último leído ya no está cargado, todo lo que se ve es nuevo", (t) => {
  const { talk, lines } = start(t);
  const [line] = lines;
  const other = { user: "Benicio", name: "Benicio Paz", faction: 1 },
    messages = Array.from({ length: 60 }, (_, n) => message(100 + n, "mundo"));
  line.hear(
    full([
      { room: "mundo", messages, seen: 7 },
      { room: "@Benicio", other, messages: [message(5, "@Benicio")], seen: 0 },
    ]),
  );
  assert.ok(talk.pin("mundo"));
  assert.equal(talk.firstNew("mundo"), 100);
  assert.ok(talk.pin("@Benicio"), "la primera carta es nueva entera");
  assert.equal(talk.firstNew("@Benicio"), 5);
  assert.equal(talk.firstNew("mundo"), undefined, "hay una sola marca");
});

test("Un aviso para todos cuenta como mención solo a quien le llega", (t) => {
  const { talk, lines } = start(t);
  const [line] = lines;
  const rooms = [{ room: "mundo", messages: [], seen: 1 }];
  line.hear(full(rooms, { mentionsSeen: 1 }));
  const mine = message(5, "mundo", { all: true, called: true });
  line.hear({ t: "mensaje", message: mine });
  line.hear({ t: "mensaje", message: message(6, "mundo", { all: true }) });
  assert.equal(talk.yours, 1);
  talk.saw([mine]);
  assert.equal(talk.yours, 0);
  assert.deepEqual(line.sent.at(-1), { t: "visto", room: "menciones", id: 5 });
});

test("El @ ofrece llamar a todos solo a un admin", (t) => {
  const { talk, lines } = start(t);
  const messages = ["Tomas", "Todosantos", "Allende"].map((user, n) =>
    message(n + 1, "mundo", { user }),
  );
  const rooms = [{ room: "mundo", messages, seen: 3 }];
  const meant = (text) => talk.meant("mundo", text).map((p) => p.user);
  lines[0].hear(full(rooms));
  assert.deepEqual(meant("todos"), ["Todosantos"]);
  assert.deepEqual(meant("all"), ["Allende"]);
  const { settings } = talk;
  lines[0].hear({ t: "ajustes", settings: { ...settings, admin: true } });
  // Last while it could be somebody else, first once it is written.
  assert.deepEqual(meant("to"), ["Todosantos", "Tomas", "todos"]);
  assert.deepEqual(meant("todos"), ["todos", "Todosantos"]);
  assert.deepEqual(meant("ALL"), ["all", "Allende"]);
  assert.deepEqual(meant("al"), ["Allende"]);
});

const letter = (user, ids, more = {}) => ({
  room: "@" + user,
  other: { user, name: user + " Paz", faction: 1 },
  messages: ids.map((id) => message(id, "@" + user, { user })),
  seen: 0,
  ...more,
});
const order = (talk) => talk.shown.map((r) => r.room);

test("Los privados van por el último mensaje, detrás de Mundo y Facción", (t) => {
  const { talk, lines } = start(t);
  lines[0].hear(
    hello([
      { room: "mundo", messages: [message(9, "mundo")], seen: 0 },
      { room: "faccion", messages: [], seen: 0 },
      letter("Ciro", [8]),
      letter("Dora", [5]),
    ]),
  );
  assert.deepEqual(order(talk), ["mundo", "faccion", "@Ciro", "@Dora"]);
  lines[0].hear({ t: "mensaje", message: message(10, "@Dora") });
  assert.deepEqual(order(talk), ["mundo", "faccion", "@Dora", "@Ciro"]);
  // Two that begin now, before a word is said in them.
  talk.write({ user: "Eva", name: "Eva Paz", faction: 2 });
  talk.write({ user: "Fito", name: "Fito Paz", faction: 2 });
  assert.deepEqual(order(talk).slice(2), ["@Eva", "@Fito", "@Dora", "@Ciro"]);
});
test("Un privado cerrado se esconde y vuelve con lo hablado", (t) => {
  const { talk, lines } = start(t),
    [line] = lines;
  line.hear(
    hello([
      { room: "mundo", messages: [], seen: 0 },
      letter("Ciro", [3, 4]),
      letter("Dora", [2]),
    ]),
  );
  assert.equal(talk.waiting, 3);
  assert.equal(talk.shut("mundo"), false, "solo los privados");
  assert(talk.shut("@Ciro"));
  assert.deepEqual(line.sent.at(-1), { t: "guardar", room: "@Ciro", id: 4 });
  assert.deepEqual(order(talk), ["mundo", "@Dora"]);
  assert.equal(talk.visible("@Ciro"), undefined);
  assert.equal(talk.waiting, 1, "lo cerrado no queda sin leer");
  // They write again.
  line.hear({ t: "mensaje", message: message(5, "@Ciro") });
  assert.deepEqual(order(talk), ["mundo", "@Ciro", "@Dora"]);
  assert.deepEqual(
    talk.visible("@Ciro").messages.map((m) => m.id),
    [3, 4, 5],
  );
  assert.equal(talk.unread("@Ciro"), 1);
  // Closed again, and opened by who closed it.
  talk.shut("@Ciro");
  assert.deepEqual(
    talk.closed.map((r) => r.room),
    ["@Ciro"],
  );
  assert.equal(talk.write({ user: "Ciro" }), "@Ciro");
  assert.deepEqual(line.sent.at(-1), { t: "guardar", room: "@Ciro", id: 0 });
  assert.equal(talk.visible("@Ciro").messages.length, 3);
});
test("Un privado se cierra también en las otras pantallas de uno", (t) => {
  const { talk, lines } = start(t),
    [line] = lines;
  line.hear(
    hello([letter("Ciro", [3], { shut: 3 }), letter("Dora", [4], { shut: 2 })]),
  );
  assert.deepEqual(order(talk), ["@Dora"], "Dora escribió después");
  line.hear({ t: "cerrado", room: "@Dora", id: 4 });
  assert.deepEqual(order(talk), []);
  line.hear({ t: "cerrado", room: "@Ciro", id: 0 });
  assert.deepEqual(order(talk), ["@Ciro"]);
  line.hear({ t: "cerrado", room: "@Nadie", id: 7 });
  // One without a word is not known by the server.
  talk.write({ user: "Eva", name: "Eva Paz", faction: 2 });
  const { length } = line.sent;
  assert(talk.shut("@Eva"));
  assert.equal(line.sent.length, length);
  assert.equal(talk.rooms.has("@Eva"), false);
  // Without a line nothing is said to be closed.
  line.readyState = 3;
  assert.equal(talk.shut("@Ciro"), false);
  assert(talk.visible("@Ciro"));
});
