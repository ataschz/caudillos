import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { RULES } from "./reglas-vigia.mjs";
import { origin, site } from "./site.mjs";

const SCRIPT = { "user-agent": "curl/8.5" };
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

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
  const join = async (name) => {
    const jar = {};
    const ask = async (action, body = {}) => {
      const res = await mf.dispatchFetch(`${origin}/api/dominios/${action}`, {
        body: JSON.stringify({ name, ...body }),
        headers: {
          "cf-connecting-ip": "10.0.0.1",
          "content-type": "application/json",
          cookie: Object.values(jar).join("; "),
          origin,
          ...SCRIPT,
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
    const { id } = await db
      .prepare('SELECT id FROM "user" WHERE username=?')
      .bind(name)
      .first();
    return { ask, id };
  };
  const boss = await join("jefa");
  await db
    .prepare("INSERT INTO staff (user_id) VALUES (?)")
    .bind(boss.id)
    .run();
  const robot = await join("robot");
  const caudillo = {
    emblem: 1,
    faction: 2,
    first: "Ana",
    last: "Paz",
    portrait: 1,
    skill: 1,
    story: "",
  };
  await robot.ask("caudillo", { caudillo, caudilloRevision: 0 });
  const founded = await robot.ask("mundo", {
    order: { name: "Posta", op: "fundacion", province: 1 },
  });
  assert.equal(founded.status, 200, founded.data.error);
  const town = founded.data.towns[0].id;
  const play = async (times) => {
    for (let n = 0; n < times; n++) {
      const { status } = await robot.ask("mundo", {
        order: { abierta: n % 2 === 0, op: "tranquera", town },
      });
      assert.equal(status, 200);
    }
  };
  /** What is watched is written after the answer. */
  const until = async (state) => {
    for (let n = 0; n < 60; n++) {
      const { data } = await boss.ask("sospechas");
      if (data.cases[0]?.state === state) {
        return data;
      }
      await pause(50);
    }
    assert.fail(`Never ${state}`);
  };
  return { boss, db, play, robot, until };
}

test("The team sees a case with its reasons, and nobody else does", async (t) => {
  const { boss, play, robot, until } = await team(t);
  await play(15);
  const { cases, on } = await until("cola");
  assert.equal(on, true);
  assert.equal(cases.length, 1);
  const [one] = cases;
  assert.equal(one.name, "robot");
  assert.equal(one.caudillo, "Ana Paz");
  assert.ok(one.proofs.some((p) => p.signal === "cliente" && p.sample.length));
  assert.deepEqual(one.verdicts, []);
  // Neither accounts nor marks leave the server.
  assert.ok(!JSON.stringify(cases).includes(robot.id));
  for (const action of ["sospechas", "fallar"]) {
    const { status } = await robot.ask(action, {
      act: "persona",
      who: "robot",
    });
    assert.equal(status, 404);
  }
  assert.equal((await until("cola")).cases[0].verdicts.length, 0);
  const wrong = [
    { act: "ban", who: "robot" },
    { act: "programa", nota: " ", who: "robot" },
    { act: "persona", who: "nadie" },
  ];
  for (const body of wrong) {
    const { data, status } = await boss.ask("fallar", body);
    assert.ok(status >= 400 && status < 500 && data.error, body.act);
  }
});

test("A program stays one, and the player goes on as before", async (t) => {
  const { boss, play, robot, until } = await team(t);
  await play(15);
  await until("cola");
  const { data } = await boss.ask("fallar", {
    act: "programa",
    nota: "No mira el juego",
    who: "robot",
  });
  const [{ state, verdicts }] = data.cases;
  assert.equal(state, "confirmado");
  assert.equal(verdicts[0].staff, "jefa");
  assert.equal(verdicts[0].note, "No mira el juego");
  await play(5);
  await until("confirmado");
  assert.equal((await robot.ask("session")).data.user, "robot");
});

test("A mistake is forgotten, and only new proofs open it again", async (t) => {
  const { boss, db, play, until } = await team(t);
  await play(15);
  await until("cola");
  await pause(200);
  const { data } = await boss.ask("fallar", { act: "persona", who: "robot" });
  const [one] = data.cases;
  assert.equal(one.state, "descartado");
  assert.deepEqual(one.proofs, []);
  await play(2);
  await pause(300);
  await until("descartado");
  await play(15);
  const { cases } = await until("cola");
  // What was decided before is still there to see.
  assert.equal(cases[0].verdicts[0].verdict, "persona");
  const { n } = await db
    .prepare("SELECT COUNT(*) AS n FROM vigia_fallo")
    .first();
  assert.equal(n, 1);
});
