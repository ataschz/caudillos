import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { Response } from "miniflare";
import { origin, site } from "./site.mjs";

const keys = {
  GOOGLE_CLIENT_ID: "juego.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET: "de-prueba",
};
const encode = (part) =>
  Buffer.from(JSON.stringify(part)).toString("base64url");
const COOKIE = /^([^=]+)=([^;]*)/;
const HTTP_ONLY = /httponly/i;
const SECURE = /; secure/i;
const GONE = /max-age=0/i;
const STRICT = /samesite=strict/i;
const FAILED = /\?google=error&error=/;
const TAKEN = /google=error&error=account_already_linked/;
const SHARED = /^[78]+$/;
const OWNED = /la cuenta Nueva_1,/;
const COME_BACK = /entrar con Google/;
let homes = 0;
const old = { name: "Veterana", password: randomBytes(18).toString("hex") };

/** A browser: keeps cookies, and says which site a visit comes from. */
function browser(mf) {
  const jar = new Map();
  homes += 1;
  const home = `192.0.2.${homes}`;
  const send = async (path, init, crossSite = false) => {
    const cookie = [...jar]
      .filter(([, { strict }]) => !(crossSite && strict))
      .map(([name, { value }]) => `${name}=${value}`)
      .join("; ");
    const res = await mf.dispatchFetch(`${origin}${path}`, {
      ...init,
      headers: { ...init?.headers, "cf-connecting-ip": home, cookie },
      redirect: "manual",
    });
    for (const line of res.headers.getSetCookie()) {
      const [, name, value] = line.match(COOKIE);
      assert.match(line, HTTP_ONLY);
      assert.match(line, SECURE);
      if (GONE.test(line)) {
        jar.delete(name);
      } else {
        jar.set(name, { strict: STRICT.test(line), value });
      }
    }
    return res;
  };
  const call = async (action, body = {}, expected = 200) => {
    const res = await send(`/api/dominios/${action}`, {
      body: JSON.stringify(body),
      headers: { "content-type": "application/json", origin },
      method: "POST",
    });
    const data = await res.json();
    assert.equal(res.status, expected, `${action} ${data.error ?? ""}`);
    return data;
  };
  /** Goes to Google and says yes there as `sub`. Gives the way back. */
  const leave = async (sub, action = "google", body = {}) => {
    const { url } = await call(action, body);
    const there = new URL(url);
    assert.equal(there.origin, "https://accounts.google.com");
    assert.equal(there.searchParams.get("scope"), "openid email");
    assert.equal(
      there.searchParams.get("redirect_uri"),
      `${origin}/api/dominios/callback/google`
    );
    const code = `${sub}~${there.searchParams.get("nonce") ?? ""}`;
    const back = new URLSearchParams({
      code,
      state: there.searchParams.get("state"),
    });
    return `/api/dominios/callback/google?${back}`;
  };
  const arrive = async (path) => {
    const res = await send(path, {}, true);
    assert.equal(res.status, 302);
    return res.headers.get("location");
  };
  const google = async (...trip) => arrive(await leave(...trip));
  return { arrive, call, google, jar, leave, send };
}

const answer = (request) => {
  assert.equal(request.url, "https://oauth2.googleapis.com/token");
  return request.text().then((text) => {
    const [sub, nonce] = new URLSearchParams(text).get("code").split("~");
    const now = Math.floor(Date.now() / 1000);
    const claims = {
      aud: keys.GOOGLE_CLIENT_ID,
      // Number 9 says nothing of their address, and 7 and 8 share that of 1.
      email:
        sub === "999" ? undefined : `g${sub.replace(SHARED, "111")}@gmail.com`,
      email_verified: true,
      exp: now + 3600,
      iat: now,
      iss: "https://accounts.google.com",
      nonce: nonce || undefined,
      sub,
    };
    return Response.json({
      access_token: "permiso-secreto",
      expires_in: 3600,
      id_token: `${encode({ alg: "RS256", kid: "1" })}.${encode(claims)}.eA`,
      scope: "openid",
      token_type: "Bearer",
    });
  });
};

test("Without keys there is no Google", async (t) => {
  const { mf } = await site(t);
  const { call, send } = browser(mf);
  assert.equal((await call("session")).google, false);
  await call("google", {}, 404);
  assert.equal((await send("/api/dominios/callback/google")).status, 404);
  const { google, password } = await call("register", old);
  assert.equal(google, undefined);
  assert.equal(password, true);
});

test("Google opens new accounts and the ones from before", async (t) => {
  const { db, mf } = await site(t, keys, 150, answer);
  const count = async (sql) =>
    (await db.prepare(`SELECT COUNT(*) AS n FROM ${sql}`).first()).n;

  // Somebody new arrives, chooses a name and returns later.
  const one = browser(mf);
  assert.equal((await one.call("session")).google, true);
  assert.equal(
    await one.google("111", "google", { code: "ABCDE" }),
    `${origin}/login?sala=ABCDE`
  );
  const arrived = await one.call("session");
  assert.deepEqual([arrived.user, arrived.naming], [null, true]);
  await one.call("mundo", { name: "nadie", order: { op: "ver" } }, 409);
  await one.call("nombre", { name: "no vale" }, 400);

  const veteran = browser(mf);
  await veteran.call("register", old);
  await one.call("nombre", { name: "VETERANA" }, 409);
  assert.equal((await one.call("session")).naming, true);
  // The link they came by outlives the trip to Google.
  const visitor = browser(mf);
  await visitor.call("session", { from: "x-video" });
  for (let n = 0; n < 50 && !(await count("arrival")); n++) {
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
  const named = await one.call("nombre", { from: "x-video", name: "Nueva_1" });
  for (let n = 0; n < 50 && !(await count("origin")); n++) {
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
  assert.equal(await count("origin WHERE link='x-video'"), 1);
  assert.deepEqual(
    [named.user, named.google, named.password],
    ["Nueva_1", true, false]
  );
  await one.call("nombre", { name: "Otra" }, 409);
  assert.equal((await one.call("session")).user, "Nueva_1");
  const again = browser(mf);
  assert.equal(await again.google("111"), `${origin}/login`);
  assert.equal((await again.call("session")).user, "Nueva_1");
  await browser(mf).call(
    "login",
    { name: "Nueva_1", password: old.password },
    403
  );

  // Nothing that Google gave is kept, except who it is.
  const row = await db
    .prepare(
      `SELECT "accessToken" a, "refreshToken" r, "idToken" i, "accountId" id, email, u.name
       FROM account JOIN "user" u ON u.id="userId" WHERE "providerId"='google'`
    )
    .first();
  assert.deepEqual(row, {
    a: null,
    email: "111@google.invalid",
    i: null,
    id: "111",
    name: "Nueva_1",
    r: null,
  });

  // An account from before links Google from inside.
  const link = { name: old.name };
  assert.equal((await veteran.call("session")).google, false);
  assert.match(await veteran.google("111", "vincular", link), TAKEN);
  assert.equal(
    await veteran.google("222", "vincular", link),
    `${origin}/?google=vinculada`
  );
  assert.equal((await veteran.call("session")).google, true);
  const elsewhere = browser(mf);
  await elsewhere.google("222");
  assert.equal((await elsewhere.call("session")).user, old.name);

  // Another one arrives from Google first and joins what they had.
  const third = { name: "Tercera", password: randomBytes(18).toString("hex") };
  await browser(mf).call("register", third);
  const joining = browser(mf);
  await joining.google("333");
  await joining.call("unir", { ...third, password: old.password }, 403);
  await joining.call("unir", old, 409);
  assert.equal((await joining.call("session")).naming, true);
  assert.equal((await joining.call("unir", third)).user, third.name);
  assert.equal((await joining.call("session")).google, true);
  assert.equal(await count('"user" WHERE username IS NULL'), 0);
  const later = browser(mf);
  await later.google("333");
  assert.equal((await later.call("session")).user, third.name);

  // Whoever gives up halfway can link that same Google to what they have.
  const fourth = { name: "Cuarta", password: randomBytes(18).toString("hex") };
  const regret = browser(mf);
  await regret.google("666");
  await regret.call("logout", { name: "nadie" });
  assert.equal(await count('"user" WHERE username IS NULL'), 0);
  assert.equal((await regret.call("session")).naming, undefined);
  await regret.call("register", fourth);
  assert.equal(
    await regret.google("666", "vincular", { name: fourth.name }),
    `${origin}/?google=vinculada`
  );
  await regret.call("delete", fourth);

  // The way back only serves whoever began the trip, and once.
  const thief = browser(mf);
  const honest = browser(mf);
  const path = await honest.leave("444");
  assert.match(await thief.arrive(path), FAILED);
  assert.equal(thief.jar.size, 0);
  const refused = "/api/dominios/callback/google?error=access_denied&state=x";
  assert.match(await thief.arrive(refused), FAILED);
  const trip = await honest.leave("444");
  assert.equal(await honest.arrive(trip), `${origin}/login`);
  assert.match(await honest.arrive(trip), FAILED);
  // Whoever says no at Google returns to the invitation they had.
  const invited = await thief.leave("555", "google", { code: "ABCDE" });
  const { searchParams } = new URL(invited, origin);
  assert.equal(
    await thief.arrive(
      `/api/dominios/callback/google?error=access_denied&state=${searchParams.get("state")}`
    ),
    `${origin}/login?google=error&sala=ABCDE&error=access_denied`
  );

  // Those who never choose a name are forgotten the next day.
  assert.equal(await count('"user" WHERE username IS NULL'), 1);
  const worker = await mf.getWorker();
  await worker.scheduled({ cron: "17 7 * * *" });
  assert.equal(await count('"user" WHERE username IS NULL'), 1);
  await db
    .prepare(
      `UPDATE "user" SET "createdAt"='2026-01-01T00:00:00.000Z' WHERE username IS NULL`
    )
    .run();
  await worker.scheduled({ cron: "17 7 * * *" });
  for (
    let n = 0;
    n < 50 && (await count('"user" WHERE username IS NULL'));
    n++
  ) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.equal(await count('"user" WHERE username IS NULL'), 0);
  assert.equal(await count('"user"'), 3);

  // Without a password, only a recent session deletes the account.
  await db
    .prepare(`UPDATE session SET "createdAt"='2026-01-01T00:00:00.000Z'`)
    .run();
  const kept = await one.call("delete", { name: "Nueva_1" }, 403);
  assert.match(kept.error, COME_BACK);
  await veteran.call("delete", { name: old.name }, 403);
  const fresh = browser(mf);
  await fresh.google("111");
  await fresh.call("delete", { name: "Nueva_1" });
  assert.equal(await count(`account WHERE "accountId"='111'`), 0);
  assert.equal(await count('"user"'), 2);
});

test("Google says the address of whoever comes from there", async (t) => {
  const { db, mf } = await site(t, keys, 150, answer);
  const one = browser(mf);
  await one.google("111");
  const { mail } = await one.call("nombre", { name: "Nueva_1" });
  assert.deepEqual(mail, {
    address: "g111@gmail.com",
    suspended: false,
    until: null,
  });

  // Another Google with the same address is the same person.
  const two = browser(mf);
  await two.google("888");
  const no = await two.call("nombre", { name: "Nueva_2" }, 409);
  assert.match(no.error, OWNED);
  assert.equal((await two.call("session")).naming, true);
  // Without one there is no account.
  const three = browser(mf);
  await three.google("999");
  await three.call("nombre", { name: "Nueva_3" }, 409);

  // An account from before gets it by going there, also if it was suspended.
  const veteran = browser(mf);
  await veteran.call("register", old);
  await db.prepare("DELETE FROM correo WHERE address LIKE 'vet%'").run();
  assert.equal((await veteran.call("session")).mail.address, null);
  await db.prepare("UPDATE correo_plazo SET until=1").run();
  await veteran.call("load", { name: old.name }, 403);
  await veteran.google("777", "vincular", { name: old.name });
  const refused = await veteran.call("session");
  assert.match(refused.refusal, OWNED);
  assert.equal(refused.mail.suspended, true);
  assert.equal((await veteran.call("session")).refusal, undefined);
  await veteran.google("222", "vincular", { name: old.name });
  assert.equal((await veteran.call("session")).mail.address, "g222@gmail.com");
  await veteran.call("load", { name: old.name });
  // Nothing of whoever has one already waits to be used.
  await db.prepare("DELETE FROM correo_google").run();
  await browser(mf).google("111");
  const left = await db.prepare("SELECT COUNT(*) n FROM correo_google").first();
  assert.equal(left.n, 0);
});
