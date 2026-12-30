import assert from "node:assert/strict";
import {
  createDecipheriv,
  createECDH,
  createPublicKey,
  hkdfSync,
  randomBytes,
  verify,
} from "node:crypto";
import test from "node:test";
import { passFor, publicKey, seal } from "../src/sobre.ts";
import { past, rules } from "./past.mjs";
import { origin, site } from "./site.mjs";

const HOUR = 3_600_000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const PASS = /^vapid t=(.+)\.([^.]+), k=(.+)$/;
const EVERYTHING = { ataque: true, galpon: true, obra: true };
const b64 = (bytes) => Buffer.from(bytes).toString("base64url");
const raw = (text) => Buffer.from(text, "base64url");

/** What the browser of a phone does with a notice. */
function phone(n, host = "fcm.googleapis.com") {
  const pair = createECDH("prime256v1");
  pair.generateKeys();
  const auth = randomBytes(16);
  const own = pair.getPublicKey();
  const read = (sealed) => {
    const salt = sealed.subarray(0, 16);
    const theirs = sealed.subarray(21, 21 + sealed[20]);
    const body = sealed.subarray(21 + sealed[20]);
    const derive = (key, seed, info, size) =>
      Buffer.from(hkdfSync("sha256", key, seed, info, size));
    const secret = derive(
      pair.computeSecret(theirs),
      auth,
      Buffer.concat([Buffer.from("WebPush: info\0"), own, theirs]),
      32
    );
    const lock = createDecipheriv(
      "aes-128-gcm",
      derive(secret, salt, "Content-Encoding: aes128gcm\0", 16),
      derive(secret, salt, "Content-Encoding: nonce\0", 12)
    );
    lock.setAuthTag(body.subarray(-16));
    const text = Buffer.concat([
      lock.update(body.subarray(0, -16)),
      lock.final(),
    ]);
    assert.equal(text.at(-1), 2);
    return JSON.parse(text.subarray(0, -1));
  };
  const endpoint = `https://${host}/fcm/send/${n}`;
  return { device: { auth: b64(auth), endpoint, p256dh: b64(own) }, read };
}

/** The signature is the one of the key that browsers were given. */
function check(header, aud, key) {
  const [, claim, sign, k] = PASS.exec(header);
  assert.equal(k, key);
  const point = raw(k);
  const jwk = {
    crv: "P-256",
    kty: "EC",
    x: b64(point.subarray(1, 33)),
    y: b64(point.subarray(33)),
  };
  assert.ok(
    verify(
      "sha256",
      Buffer.from(claim),
      {
        dsaEncoding: "ieee-p1363",
        key: createPublicKey({ format: "jwk", key: jwk }),
      },
      raw(sign)
    )
  );
  const said = JSON.parse(raw(claim.split(".")[1]));
  assert.equal(said.aud, aud);
  assert.ok(said.exp > Date.now() / 1000);
  assert.ok(said.exp < Date.now() / 1000 + 86_400);
}

test("A notice is closed as the standard says", () => {
  // The example of RFC 8291, appendix A.
  const sealed = seal(
    {
      auth: "BTBZMqHH6r4Tts7J_aSIgg",
      p256dh:
        "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
    },
    "When I grow up, I want to be a watermelon",
    {
      key: raw("yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw"),
      salt: raw("DGv6ra1nlYgDCS1FRnbzlw"),
    }
  );
  assert.equal(
    b64(sealed),
    "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN"
  );
});

test("The key does not change while the secret is the same", async () => {
  assert.equal(publicKey("uno"), publicKey("uno"));
  assert.notEqual(publicKey("uno"), publicKey("otro"));
  const pass = await passFor("https://web.push.apple.com/abc", "uno");
  check(pass, "https://web.push.apple.com", publicKey("uno"));
});

/** A world with two neighbours, and everything that leaves for the phones. */
async function town(t, bindings = {}) {
  const sent = [];
  const gone = new Set();
  const { db, mf } = await site(
    t,
    { DOMINIOS_SUERTE: "calma", ...bindings },
    9999,
    async (request) => {
      sent.push({
        body: Buffer.from(await request.arrayBuffer()),
        headers: Object.fromEntries(request.headers),
        url: request.url,
      });
      return new Response(null, { status: gone.has(request.url) ? 410 : 201 });
    }
  );
  const call = async (action, body, who, expected = 200) => {
    const res = await mf.dispatchFetch(`${origin}/api/dominios/${action}`, {
      body: JSON.stringify({ name: who?.name ?? "nobody", ...body }),
      headers: {
        "cf-connecting-ip": who?.name ?? "nobody",
        "content-type": "application/json",
        cookie: who?.cookie ?? "",
        origin,
      },
      credentials: "omit",
      method: "POST",
    });
    const data = await res.json();
    assert.equal(res.status, expected, `${action} ${data.error ?? ""}`);
    return { ...data, cookie: res.headers.get("set-cookie")?.split(";")[0] };
  };
  const join = async (name, faction, province) => {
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
    const play = (order, expected) => call("mundo", { order }, who, expected);
    const state = await play({
      name: `Pueblo ${name}`,
      op: "fundacion",
      province,
    });
    return { ...who, play, town: state.towns[0] };
  };
  const arrives = async (count) => {
    for (const end = Date.now() + 20_000; Date.now() < end; ) {
      if (sent.length >= count) {
        return sent.splice(0, count);
      }
      await sleep(25);
    }
    return assert.fail(`${sent.length} notices of ${count}`);
  };
  const turnOn = (who, { device }, wants = EVERYTHING) =>
    call("avisos", { act: "guardar", device, wants }, who);
  return { arrives, call, db, gone, join, sent, turnOn };
}

test("Each phone chooses what it wants to hear about", async (t) => {
  const { arrives, call, db, gone, join, sent, turnOn } = await town(t);
  const ana = await join("Ana", 1, 5);
  const beto = await join("Beto", 3, 2);
  const [mine, other] = [phone("uno"), phone("dos")];
  const asked = { device: mine.device };

  await call("avisos", { act: "ver" }, undefined, 401);
  const { key, wants } = await call("avisos", { act: "ver", ...asked }, ana);
  assert.equal(raw(key).length, 65);
  assert.equal(wants, null);

  // Only whoever carries the notices of a browser is ever called.
  for (const endpoint of [
    "http://fcm.googleapis.com/a",
    "https://fcm.googleapis.com:8443/a",
    "https://fcm.googleapis.com.example/a",
    "https://push.apple.com.example/a",
    "https://localhost/a",
    "nada",
  ]) {
    await call(
      "avisos",
      { act: "guardar", device: { ...mine.device, endpoint }, wants },
      ana,
      400
    );
  }
  for (const bad of [
    { auth: "AAAA" },
    { p256dh: b64(Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 7)])) },
    { p256dh: 5 },
  ]) {
    await call(
      "avisos",
      { act: "guardar", device: { ...mine.device, ...bad } },
      ana,
      400
    );
  }

  assert.deepEqual((await turnOn(ana, mine)).wants, EVERYTHING);
  assert.equal(sent.length, 0);
  await call("avisos", { act: "probar", ...asked }, ana);
  const [hello] = await arrives(1);
  assert.equal(hello.url, mine.device.endpoint);
  check(hello.headers.authorization, "https://fcm.googleapis.com", key);
  assert.equal(hello.headers["content-encoding"], "aes128gcm");
  assert.equal(mine.read(hello.body).title, "Los avisos funcionan");

  // Somebody else neither sees it, nor uses it, nor turns it off.
  for (const act of ["ver", "probar", "quitar"]) {
    assert.equal((await call("avisos", { act, ...asked }, beto)).wants, null);
  }
  assert.equal(sent.length, 0);
  const some = { ataque: false, galpon: false, obra: true };
  assert.deepEqual((await turnOn(ana, mine, some)).wants, some);
  assert.deepEqual(
    (await call("avisos", { act: "ver", ...asked }, ana)).wants,
    some
  );

  // A phone that changes hands goes with whoever uses it now.
  await turnOn(beto, mine);
  assert.equal(
    (await call("avisos", { act: "ver", ...asked }, ana)).wants,
    null
  );
  // One that is no longer there is forgotten.
  await turnOn(ana, other);
  gone.add(other.device.endpoint);
  const left = await call(
    "avisos",
    { act: "probar", device: other.device },
    ana
  );
  assert.equal(left.wants, null);
  const count = async () =>
    (await db.prepare("SELECT count(*) AS n FROM aviso").first()).n;
  assert.equal(await count(), 1);
  // An account keeps the last ones, and takes them along when it leaves.
  for (let n = 0; n < 10; n++) {
    await turnOn(beto, phone(`mas-${n}`, "web.push.apple.com"));
  }
  assert.equal(await count(), 8);
  await call("delete", { password: beto.password }, beto);
  assert.equal(await count(), 0);
});

const rule = await rules();
const CAP = rule(4, 6);
/** Two neighbours, each with a phone, whose world can be edited while asleep. */
async function neighbours(t, bindings = {}) {
  const [x, y] = [rule(22, 1, 0), rule(22, 1, 1)];
  const free = Array.from({ length: 30 }, (_, n) => x - 4 - n).filter((a) =>
    rule(24, a, y)
  );
  const place = (id, a) => [
    "town",
    {
      at: Date.now(),
      city: 0,
      id,
      levels: [6, 1, 1, 1, 1, 6, 1, 1, 0, 0],
      name: `Pueblo ${id}`,
      owner: `persona-${id - 1}`,
      res: new Array(4).fill(CAP / 2),
      rest: 0,
      troops: [20, 0, 0, 0],
      x: a,
      y,
    },
  ];
  const { alive, write } = await past(t, {
    factions: [2, 3],
    rows: [place(1, free[0]), place(2, free[5])],
    world: "virreinato-2",
  });
  const phones = [phone("cero"), phone("uno")];
  const sent = [];
  const open = async () => {
    const world = await alive(bindings, async (request) => {
      const n = phones.findIndex((p) => p.device.endpoint === request.url);
      const body = Buffer.from(await request.arrayBuffer());
      sent.push({ n, ...phones[n].read(body) });
      return new Response(null, { status: 201 });
    });
    for (const [n, { device }] of phones.entries()) {
      const id = `persona-${n}`;
      await world.db
        .prepare(
          `INSERT INTO "user" (id,name,email,"emailVerified","createdAt","updatedAt") VALUES (?1,?1,?1,0,0,0)`
        )
        .bind(id)
        .run();
      await world.db
        .prepare("INSERT INTO aviso VALUES (?,?,?,?,1,1,1,0)")
        .bind(device.endpoint, id, device.p256dh, device.auth)
        .run();
    }
    return world;
  };
  let world = await open();
  await world.ask("cartel");
  /** What came out since the last time, once `count` arrived. A moment more
   * would show the ones that should not be there. */
  const heard = async (count) => {
    for (const end = Date.now() + 20_000; Date.now() < end; ) {
      if (sent.length >= count) {
        break;
      }
      await sleep(25);
    }
    await sleep(300);
    return sent.splice(0);
  };
  return {
    ask: (...all) => world.ask(...all),
    edit: async (...queries) => {
      await world.close();
      await write(queries.map((q) => (Array.isArray(q) ? q : [q, []])));
      world = await open();
    },
    free,
    heard,
    play: async (n, order) => {
      const { data, status } = await world.play(n, order);
      assert.equal(status, 200, data.error);
      return data;
    },
    y,
  };
}

test("An attack rings on the phone of whoever is attacked", async (t) => {
  const { free, heard, play, y } = await neighbours(t);
  const march = { kind: "ataque", op: "marchar", town: 2, y };
  const attack = { ...march, troops: [5, 0, 0], x: free[0] };
  const { marches } = await play(1, attack);
  const [first, ...more] = await heard(1);
  assert.equal(more.length, 0);
  assert.deepEqual(first, {
    at: marches[0].arrive,
    body: "Persona1. Llegada: {hora}.",
    n: 0,
    tag: `ataque-${marches[0].id}`,
    title: "Viene un ataque a Pueblo 1",
  });
  // Calling it back and sending it again does not keep the phone ringing.
  await play(1, { march: marches[0].id, op: "volver" });
  await play(1, attack);
  assert.deepEqual(await heard(0), []);
});

test("A work that ends rings unless its owner is looking", async (t) => {
  const { ask, edit, heard, play } = await neighbours(t, {
    DOMINIOS_PRISA: "2000",
  });
  const ending = (town, ago, what = 2) => [
    "INSERT INTO job (town,kind,what,qty,start,each,done) VALUES (?,'obra',?,1,0,0,?)",
    [town, what, Date.now() - ago],
  ];
  await edit(ending(1, 60_000), ending(2, 3 * HOUR));
  await ask("cartel");
  // The one of the other town ended long ago.
  const [work, ...more] = await heard(1);
  assert.equal(more.length, 0);
  assert.equal(work.n, 0);
  assert.equal(work.title, "Aserradero de Pueblo 1: obra terminada");
  assert.ok(work.body.startsWith("Nivel 2."));

  // Whoever is there when it ends has seen it.
  await play(0, { op: "construir", town: 1, what: 1 });
  for (const end = Date.now() + 40_000; ; ) {
    const [town] = (await play(0, { op: "estado" })).towns;
    if (town.levels[1] === 2) {
      break;
    }
    assert.ok(Date.now() < end, "It never ended");
    await sleep(50);
  }
  assert.deepEqual(await heard(0), []);
});

test("The work that waited is told with the one that ended", async (t) => {
  const { ask, edit, heard, play } = await neighbours(t);
  const FARM = 1;
  const HOUSES = 6;
  const wait = (what) =>
    play(0, { espera: true, op: "construir", town: 1, what });
  const end = [
    "UPDATE job SET start=?1-each, done=?1 WHERE what=?2",
    [Date.now() - 60_000, FARM],
  ];
  await play(0, { op: "construir", town: 1, what: FARM });
  await play(0, { op: "construir", town: 1, what: 2 });
  await wait(HOUSES);
  await edit(end);
  await ask("cartel");
  const [begun, ...more] = await heard(1);
  assert.equal(more.length, 0);
  assert.ok(begun.body.startsWith("Nivel 2. Empezó y se pagó"), begun.body);
  assert.ok(begun.body.includes("Casas, nivel 2"), begun.body);

  // Without enough, what is missing is said only once.
  await edit("DELETE FROM job");
  await play(0, { op: "construir", town: 1, what: FARM });
  await wait(FARM);
  await edit(
    end,
    ["DELETE FROM job WHERE what<>?", [FARM]],
    [
      "UPDATE town SET res='[0,0,0,0,0]', at=? WHERE id=1",
      [Date.now() - 60_000],
    ]
  );
  await ask("cartel");
  const [lacking] = await heard(1);
  assert.ok(lacking.body.includes("Falta madera, oro y piedra"), lacking.body);
  await edit(["UPDATE espera SET at=1", []]);
  await ask("cartel");
  assert.deepEqual(await heard(0), []);
});

test("A store rings when something new does not fit", async (t) => {
  const { ask, edit, heard, play } = await neighbours(t);
  const ids = ["persona-0", "persona-1"];
  const look = async () => {
    await ask("galpones", { ids });
    return heard(0);
  };
  const fill = (id, ...full) => [
    "UPDATE town SET res=?, at=? WHERE id=?",
    [
      JSON.stringify([0, 1, 2, 3, 4].map((r) => (full.includes(r) ? CAP : 50))),
      Date.now(),
      id,
    ],
  ];
  assert.deepEqual(await look(), []);

  await edit(fill(1, 1), fill(2, 1));
  // Who has the game open sees it there, and is not told later either.
  await play(1, { op: "estado" });
  const [full, ...more] = await look();
  assert.equal(more.length, 0);
  assert.deepEqual([full.n, full.title], [0, "Se llenó el galpón"]);
  assert.equal(full.body, "Pueblo 1: madera.");
  await edit("SELECT 1");
  assert.deepEqual(await look(), []);

  // Another one a moment later waits, and then they are told together.
  await edit(fill(1, 1, 2));
  assert.deepEqual(await look(), []);
  await edit(["UPDATE lleno SET at=at-?", [7 * HOUR]], fill(1, 1, 2));
  assert.equal((await look())[0].body, "Pueblo 1: madera, oro.");

  // Spending some and filling up again within hours is not news.
  await edit(fill(1));
  assert.deepEqual(await look(), []);
  await edit(fill(1, 1));
  assert.deepEqual(await look(), []);
});
