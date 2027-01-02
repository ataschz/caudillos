import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { endpoint } from "./panel.mjs";
import { RULES } from "./reglas-vigia.mjs";
import { listen, origin, site, version } from "./site.mjs";

const INSIDE = /score|signs|rules|cliente|sinin/;
const DAY = 86_400_000;
const SCRIPT = { "user-agent": "curl/8.5" };
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
const caudillo = {
  emblem: 1,
  faction: 2,
  first: "Ana",
  last: "Paz",
  portrait: 1,
  skill: 1,
  story: "",
};

async function team(t) {
  const { db, mf } = await site(
    t,
    {
      DOMINIOS_SUERTE: "calma",
      DOMINIOS_VIGIA_HMAC: randomBytes(32).toString("hex"),
      DOMINIOS_VIGIA_REGLAS: JSON.stringify(RULES),
    },
    2000
  );
  let home = 0;
  const join = async (name) => {
    home += 1;
    const jar = {};
    const headers = () => ({
      "cf-connecting-ip": `10.0.0.${home}`,
      "content-type": "application/json",
      cookie: Object.values(jar).join("; "),
      origin,
      ...SCRIPT,
    });
    const ask = async (action, body = {}) => {
      const { url, from } = endpoint(action);
      const res = await mf.dispatchFetch(url, {
        body: JSON.stringify({ name, ...body }),
        headers: { ...headers(), origin: from },
        method: "POST",
      });
      for (const cookie of res.headers.getSetCookie()) {
        const [pair] = cookie.split(";");
        jar[pair.split("=")[0]] = pair;
      }
      return {
        data: await res.json(),
        news: res.headers.get("x-alerta"),
        status: res.status,
      };
    };
    const open = (path) =>
      mf.dispatchFetch(`${origin}/api/dominios/${path}`, {
        headers: { ...headers(), upgrade: "websocket" },
      });
    const password = randomBytes(18).toString("hex");
    assert.equal((await ask("register", { password })).status, 200);
    await ask("caudillo", { caudillo, caudilloRevision: 0 });
    const { id } = await db
      .prepare('SELECT id FROM "user" WHERE username=?')
      .bind(name)
      .first();
    return { ask, id, open, password };
  };
  const boss = await join("jefa");
  await db
    .prepare("INSERT INTO panel_roles VALUES (?, 'admin', 'seed', 1)")
    .bind(boss.id)
    .run();
  const robot = await join("robot");
  const founded = await robot.ask("mundo", {
    order: { name: "Posta", op: "fundacion", province: 1 },
  });
  assert.equal(founded.status, 200, founded.data.error);
  const town = founded.data.towns[0].id;
  let turn = 0;
  const order = () => {
    turn += 1;
    return robot.ask("mundo", {
      order: { abierta: turn % 2 === 0, op: "tranquera", town },
    });
  };
  const play = async (times) => {
    for (let n = 0; n < times; n++) {
      assert.equal((await order()).status, 200);
    }
    // What is watched is written after the answer.
    await pause(400);
  };
  const alerts = async () => {
    const { results } = await db
      .prepare("SELECT * FROM vigia_alerta ORDER BY id")
      .all();
    return results;
  };
  /** Warned `days` ago, without waiting for it. */
  const warned = (days = 1, seen = null) =>
    db
      .prepare(
        "INSERT INTO vigia_alerta (user_id,at,score,rules,signs,seen) VALUES (?,?,90,'prueba','{\"cliente\":30}',?)"
      )
      .bind(robot.id, Date.now() - days * DAY, seen)
      .run();
  const fair = async () => (await robot.ask("session")).data.fair;
  const punish = (act, more = {}) => boss.ask("sancionar", { act, ...more });
  return { alerts, boss, db, fair, join, order, play, punish, robot, warned };
}

test("The warning comes alone, once a day, and never says why", async (t) => {
  const { alerts, db, fair, play, robot } = await team(t);
  await play(12);
  assert.equal((await alerts()).length, 0, "too few orders");
  await play(20);
  assert.equal((await alerts()).length, 1);
  await play(40);
  assert.equal((await alerts()).length, 1, "one a day");
  const told = await fair();
  assert.equal(told.count, 1);
  assert.equal(told.limit, 5);
  assert.equal(told.days, 3);
  assert.equal(told.ban, null);
  assert.equal(told.alerts[0].fresh, true);
  // Nothing of how it was found leaves the server.
  assert.doesNotMatch(JSON.stringify(told), INSIDE);
  // Once the world forgets them, the account says that there is something new.
  await robot.ask("caudillo", { caudillo, caudilloRevision: 1 });
  const order = { op: "estado" };
  assert.equal((await robot.ask("mundo", { order })).news, "1");
  await robot.ask("alerta", { act: "vista" });
  await robot.ask("caudillo", { caudillo, caudilloRevision: 2 });
  assert.equal((await robot.ask("mundo", { order })).news, null);
  assert.equal((await fair()).alerts[0].fresh, false);
  const { n } = await db.prepare("SELECT COUNT(*) AS n FROM sancion").first();
  assert.equal(n, 0, "nobody is suspended alone");
});

test("Nobody is warned who is of the team or plays by hand", async (t) => {
  const { alerts, boss, db, play, robot, warned } = await team(t);
  await db
    .prepare("INSERT INTO vigia_exenta (user_id,reason) VALUES (?,'prueba')")
    .bind(robot.id)
    .run();
  await play(32);
  assert.equal((await alerts()).length, 0);
  await db.prepare("DELETE FROM vigia_exenta").run();
  await db
    .prepare(
      "INSERT INTO vigia_caso (user_id,score,state,rules,opened,last) VALUES (?,90,'cola','prueba',1,?)"
    )
    .bind(robot.id, Date.now())
    .run();
  await warned(3);
  const { data } = await boss.ask("fallar", { act: "persona", who: "robot" });
  assert.equal(data.alerts[0].state, "desestimada");
  await play(32);
  assert.equal((await alerts()).length, 1, "they were just cleared");
});

test("A warning is answered or disputed, and the team decides", async (t) => {
  const { boss, fair, punish, robot, warned } = await team(t);
  await warned(1);
  await warned(2);
  await warned(20, Date.now() - 10 * DAY);
  await warned(95);
  const before = await fair();
  assert.equal(before.count, 3, "the old one does not count");
  const [late, two, one] = [...before.alerts].reverse();
  const say = (act, message, nota = "Juego con teclado") =>
    robot.ask("alerta", { act, message, nota });
  assert.equal(late.open, 0);
  assert.ok(one.open > Date.now());
  assert.equal((await say("desestimar", late.id)).status, 409);
  assert.equal((await say("desestimar", one.id, " ")).status, 409);
  assert.equal((await say("desestimar", one.id)).data.fair.pending, 1);
  assert.equal((await say("desestimar", one.id)).status, 409);
  const answered = (await say("responder", two.id)).data.fair;
  assert.equal(answered.count, 2);
  // Nobody answers for another.
  assert.equal(
    (await boss.ask("alerta", { act: "responder", message: two.id, nota: "a" }))
      .status,
    409
  );
  const { data } = await boss.ask("sospechas");
  assert.equal(data.alerts[0].said, "Juego con teclado");
  assert.equal(data.alerts[0].name, "robot");
  assert.equal((await punish("mantener", { message: one.id })).status, 400);
  await punish("mantener", { message: one.id, nota: "Fue sin nadie" });
  assert.equal((await fair()).count, 3);
  assert.equal((await fair()).alerts[0].note, "Fue sin nadie");
  await punish("desestimar", { message: two.id });
  assert.equal((await fair()).count, 2);
});

test("A suspension cuts everything at once, and can be taken back", async (t) => {
  const { boss, db, fair, join, order, play, punish, robot, warned } =
    await team(t);
  await play(3);
  for (const days of [1, 2, 3, 4, 5]) {
    await warned(days);
  }
  const chat = listen(await robot.open("charla"));
  await chat.next((m) => m.t === "hola");
  const given = { days: 3, nota: "Juega un programa", who: "robot" };
  const wrong = [
    { ...given, nota: "" },
    { ...given, days: 400 },
    { ...given, who: "nadie" },
    { ...given, who: "jefa" },
  ];
  for (const body of wrong) {
    assert.equal((await punish("suspender", body)).status, 400);
  }
  assert.equal(
    (await robot.ask("sancionar", { act: "suspender", ...given })).status,
    404
  );
  const { data } = await punish("suspender", given);
  assert.equal(data.bans[0].staff, "jefa");
  assert.equal(data.bans[0].active, 1);
  assert.equal((await punish("suspender", given)).status, 400, "only once");
  await chat.closed;

  // The world trusted this session a moment ago.
  const cut = await order();
  assert.equal(cut.status, 403);
  assert.ok(cut.data.suspended > Date.now());
  for (const action of ["mundos", "engine", "pulso", "invitar", "vincular"]) {
    assert.equal((await robot.ask(action)).status, 403, action);
  }
  for (const path of ["charla", `duelo?version=${version}`]) {
    assert.equal((await robot.open(path)).status, 403, path);
  }
  const told = await fair();
  assert.equal(told.ban.reason, "Juega un programa");
  assert.equal(told.count, 0, "the warnings were used");
  // Signing in again changes nothing.
  const again = await robot.ask("login", { password: robot.password });
  assert.ok(again.data.fair.ban);
  assert.equal((await order()).status, 403);
  const other = await join("vecina");
  assert.equal((await other.ask("mundos")).status, 200);

  const appeal = (nota) => robot.ask("alerta", { act: "apelar", nota });
  assert.equal((await appeal("")).status, 409);
  assert.equal((await appeal("Era yo")).data.fair.ban.appeal, "Era yo");
  assert.equal((await appeal("Otra vez")).status, 409);
  const { id } = (await boss.ask("sospechas")).data.bans[0];
  await punish("rechazar", { message: id, nota: "Lo revisamos" });
  assert.equal((await fair()).ban.answer, "Lo revisamos");
  const lifted = await punish("levantar", {
    message: id,
    nota: "Fue un error",
  });
  const [ban] = lifted.data.bans;
  assert.deepEqual(
    [ban.active, ban.lifter, ban.why, ban.staff],
    [0, "jefa", "Fue un error", "jefa"]
  );
  assert.equal((await order()).status, 200);
  assert.equal(await fair(), undefined);

  // It also ends alone, and the next one is longer.
  await punish("suspender", given);
  await db
    .prepare("UPDATE sancion SET until=? WHERE lifted IS NULL")
    .bind(Date.now() - 1)
    .run();
  assert.equal((await order()).status, 200);
  await warned(1);
  assert.equal((await fair()).days, 7);
});

test("A suspended account may leave, and takes everything along", async (t) => {
  const { db, punish, robot, warned } = await team(t);
  await warned(1);
  await punish("suspender", { days: 30, nota: "Programa", who: "robot" });
  const gone = await robot.ask("delete", { password: robot.password });
  assert.equal(gone.status, 200);
  for (const table of ["vigia_alerta", "sancion"]) {
    const { n } = await db
      .prepare(`SELECT COUNT(*) AS n FROM ${table}`)
      .first();
    assert.equal(n, 0, table);
  }
});
