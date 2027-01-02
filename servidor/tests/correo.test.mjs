import assert from "node:assert/strict";
import test from "node:test";
import { Log, LogLevel, Response } from "miniflare";
import { origin, site } from "./site.mjs";

const DAY = 86_400_000;
const password = "una clave bien larga";
const SUBJECT = /Subject: (\d{6}) es tu código/;
const TO = /To: (\S+)/;
const THROWN = /temporales/;
const OWNED = /la cuenta Ana_1,/;
const WRONG = /no es correcto/;
const SOON = /hace poco/;
const INVALID = /correo válido/;
const ASLEEP = /suspendida/;

/** What the worker sent, read from what Miniflare says that it would send. */
class Mailbox extends Log {
  sent = [];
  constructor() {
    super(LogLevel.INFO);
  }
  log(message) {
    const code = SUBJECT.exec(message)?.[1];
    if (code) {
      this.sent.push({ code, to: TO.exec(message)?.[1] });
    }
  }
}

async function town(t, outside) {
  const log = new Mailbox();
  const { db, mf } = await site(t, {}, 150, outside, {
    email: { send_email: [{ name: "DOMINIOS_CORREO" }] },
    log,
  });
  let homes = 0;
  const browser = () => {
    homes += 1;
    const home = `192.0.2.${homes}`;
    let cookie = "";
    const headers = () => ({
      "cf-connecting-ip": home,
      "content-type": "application/json",
      cookie,
      origin,
    });
    const call = async (action, body = {}, expected = 200) => {
      const res = await mf.dispatchFetch(`${origin}/api/dominios/${action}`, {
        body: JSON.stringify(body),
        headers: headers(),
        method: "POST",
      });
      const data = await res.json();
      assert.equal(res.status, expected, `${action} ${data.error ?? ""}`);
      cookie = res.headers.get("set-cookie")?.split(";")[0] ?? cookie;
      return data;
    };
    return { call, headers };
  };
  /** The last code, once it has arrived. */
  const arrived = async (n) => {
    for (let i = 0; i < 100 && log.sent.length < n; i++) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    assert.equal(log.sent.length, n);
    return log.sent.at(-1);
  };
  const count = async (sql) =>
    (await db.prepare(`SELECT COUNT(*) AS n FROM ${sql}`).first()).n;
  /** As if the last minute had been long ago. */
  const wait = () => db.prepare("UPDATE correo_envio SET at=at-61000").run();
  return { arrived, browser, count, db, log, mf, wait };
}

test("Nobody has an account without an address of their own", async (t) => {
  const { arrived, browser, count, log, wait } = await town(t);
  const ana = browser();
  const who = { name: "Ana_1", password };
  for (const mail of ["", 7, "ana", "ana@casa", "a b@gmail.com", "+x@a.com"]) {
    const no = await ana.call("register", { ...who, mail }, 409);
    assert.match(no.error, INVALID);
  }
  const mail = "Ana.Sosa+juego@gmail.com";
  const told = await ana.call("register", { ...who, mail });
  assert.deepEqual(told, { mailing: mail.toLowerCase(), user: null });
  assert.equal(await count('"user"'), 0);
  const { code, to } = await arrived(1);
  assert.equal(to, mail.toLowerCase());

  // Again at once there is no other, and a wrong one opens nothing.
  const soon = await ana.call("register", { ...who, mail }, 409);
  assert.match(soon.error, SOON);
  const bad = String((Number(code) + 1) % 1_000_000).padStart(6, "0");
  const no = await ana.call("register", { ...who, mail, mailCode: bad }, 409);
  assert.match(no.error, WRONG);
  assert.equal(await count('"user"'), 0);
  const entered = await ana.call("register", { ...who, mail, mailCode: code });
  assert.equal(entered.user, who.name);
  assert.deepEqual(entered.mail, {
    address: mail.toLowerCase(),
    suspended: false,
    until: null,
  });
  // The code served once.
  const late = browser();
  const second = { name: "Ana_2", password };
  await late.call("register", { ...second, mail, mailCode: code }, 409);

  // The same mailbox written in another way is the same one.
  await wait();
  const other = "anasosa@googlemail.com";
  await late.call("register", { ...second, mail: other });
  const { code: mine } = await arrived(2);
  const taken = await late.call(
    "register",
    { ...second, mail: other, mailCode: mine },
    409
  );
  assert.match(taken.error, OWNED);
  assert.equal(await count('"user"'), 1);

  // Without the account, its address is free again.
  await ana.call("delete", who);
  assert.equal(await count("correo"), 0);
  await late.call("register", { ...second, mail: other, mailCode: mine });
  assert.equal(log.sent.length, 2);
});

test("A code cannot be guessed, nor asked for without end", async (t) => {
  const { arrived, browser, db, wait } = await town(t);
  const { call } = browser();
  const who = { mail: "ana@gmail.com", name: "Ana_1", password };
  await call("register", who);
  const { code } = await arrived(1);
  const bad = String((Number(code) + 1) % 1_000_000).padStart(6, "0");
  for (let n = 0; n < 5; n++) {
    await call("register", { ...who, mailCode: bad }, 409);
  }
  await call("register", { ...who, mailCode: code }, 409);
  for (let n = 2; n <= 5; n++) {
    await wait();
    await call("register", who);
    await arrived(n);
  }
  await wait();
  assert.match((await call("register", who, 409)).error, SOON);
  // One that is late is no longer good.
  const { code: last } = await arrived(5);
  await db.prepare("UPDATE correo_codigo SET until=0").run();
  await call("register", { ...who, mailCode: last }, 409);
});

test("Addresses to throw away do not serve", async (t) => {
  const asked = [];
  const { arrived, browser, log } = await town(t, (request) => {
    const domain = new URL(request.url).searchParams.get("name");
    asked.push(domain);
    if (domain === "silencio.com") {
      return new Response("", { status: 502 });
    }
    const host = domain === "vtxyz.net" ? "prd.10minutemail.com" : "mx.a.com";
    return Response.json({ Answer: [{ data: `10 ${host}.`, type: 15 }] });
  });
  const { call } = browser();
  const who = { name: "Ana_1", password };
  for (const mail of ["a@yopmail.com", "a@x.mailinator.com", "a@vtxyz.net"]) {
    assert.match(
      (await call("register", { ...who, mail }, 409)).error,
      THROWN,
      mail
    );
  }
  assert.equal(log.sent.length, 0);
  // Neither an honest domain nor one nobody knows about stays out.
  await call("register", { ...who, mail: "a@estancia.com" });
  await call("register", { ...who, mail: "a@silencio.com" });
  await call("register", { ...who, mail: "a@gmail.com" });
  await arrived(3);
  assert.deepEqual(asked, ["vtxyz.net", "estancia.com", "silencio.com"]);
});

test("Accounts from before have a week to give an address", async (t) => {
  const { arrived, browser, count, db, mf } = await town(t);
  const ana = browser();
  const who = { name: "Ana_1", password };
  const { recoveryCode } = await ana.call("register", who);
  const carrier = browser();
  await carrier.call("register", { name: "Cartera", password });
  await db
    .prepare(
      `INSERT INTO cartero (user_id) SELECT id FROM "user" WHERE username='cartera'`
    )
    .run();
  await db.prepare("DELETE FROM correo").run();

  // The week begins when they are told, and only once.
  await ana.call("load", who);
  assert.equal(await count("correo_plazo"), 0);
  const { mail } = await ana.call("session");
  assert.deepEqual([mail.address, mail.suspended], [null, false]);
  assert.ok(Math.abs(mail.until - Date.now() - 7 * DAY) < 60_000);
  assert.deepEqual((await ana.call("session")).mail, mail);
  await ana.call("load", who);
  // The account that carries the notes is of nobody.
  assert.equal((await carrier.call("session")).mail, null);
  assert.equal(await count("correo_plazo"), 1);

  // After it, the account waits: nothing is lost, and nothing can be done.
  await db.prepare("UPDATE correo_plazo SET until=1").run();
  assert.equal((await ana.call("session")).mail.suspended, true);
  for (const action of ["load", "engine", "mundos", "mundo", "caudillo"]) {
    const no = await ana.call(action, { ...who, order: { op: "ver" } }, 403);
    assert.match(no.error, ASLEEP);
    assert.equal(no.suspended, true);
  }
  for (const door of ["charla", "duelo", "batalla"]) {
    const res = await mf.dispatchFetch(
      `${origin}/api/dominios/${door}?version=0123456789abcdef`,
      { headers: { ...ana.headers(), upgrade: "websocket" } }
    );
    assert.equal(res.status, 403, door);
  }
  // Neither entering again nor another password gives more time.
  const again = browser();
  assert.equal((await again.call("login", who)).mail.suspended, true);
  const back = await again.call("recover", { ...who, code: recoveryCode });
  assert.equal(back.mail.suspended, true);

  // With an address it goes on as it was.
  const address = "ana@gmail.com";
  const told = await again.call("correo", { ...who, mail: address });
  assert.deepEqual([told.user, told.mailing], [who.name, address]);
  const { code } = await arrived(1);
  // The code is only for the account that asked for it.
  await browser().call(
    "register",
    {
      mail: address,
      mailCode: code,
      name: "Otra",
      password,
    },
    409
  );
  const kept = await again.call("correo", {
    ...who,
    mail: address,
    mailCode: code,
  });
  assert.deepEqual(kept.mail, { address, suspended: false, until: null });
  await again.call("load", who);
  assert.equal(await count("correo_plazo"), 0);

  // And it can be changed.
  await again.call("correo", { ...who, mail: "ana@outlook.com" });
  const { code: next } = await arrived(2);
  const moved = await again.call("correo", {
    ...who,
    mail: "ana@outlook.com",
    mailCode: next,
  });
  assert.equal(moved.mail.address, "ana@outlook.com");
  assert.equal(await count("correo WHERE canon='ana@gmail.com'"), 0);
});

test("If the code cannot leave, it does not count", async (t) => {
  const { db, mf } = await site(t);
  const ask = async () => {
    const res = await mf.dispatchFetch(`${origin}/api/dominios/register`, {
      body: JSON.stringify({ mail: "ana@gmail.com", name: "Ana_1", password }),
      headers: { "content-type": "application/json", origin },
      method: "POST",
    });
    return { ...(await res.json()), status: res.status };
  };
  const first = await ask();
  assert.equal(first.status, 409);
  assert.deepEqual(await ask(), first);
  const { text } = await db.prepare("SELECT text FROM fault").first();
  assert.equal(text, "Correo: E_NO_BINDING");
});
