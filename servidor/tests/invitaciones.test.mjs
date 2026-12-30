import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { past, seat } from "./past.mjs";
import { listen, origin, site } from "./site.mjs";

const DAY = 86_400_000;
const CODE = /^[a-hj-np-z2-9]{10}$/;
const NEAR = 10;
const OTHERS = /otra facción/;
const NO_ROOM = /cerca de quien te invitó/;

async function country(t) {
  const { db, mf } = await site(
    t,
    {
      DOMINIOS_DOBLE: new Date(Date.now() - DAY).toISOString(),
      DOMINIOS_SUERTE: "calma",
    },
    5000,
    undefined,
    {
      ratelimits: {
        DOMINIOS_JUEGO: { simple: { limit: 5000, period: 60 } },
        DOMINIOS_LIMIT: { simple: { limit: 5000, period: 60 } },
      },
    }
  );
  const call = async (action, body, cookie = "", expected = 200) => {
    const res = await mf.dispatchFetch(`${origin}/api/dominios/${action}`, {
      body: JSON.stringify(body),
      headers: { "content-type": "application/json", cookie, origin },
      method: "POST",
    });
    const data = await res.json();
    assert.equal(res.status, expected, `${action} ${data.error ?? ""}`);
    return { ...data, cookie: res.headers.get("set-cookie")?.split(";")[0] };
  };
  const join = async (name, faction, invite) => {
    const password = randomBytes(18).toString("hex");
    const { cookie } = await call("register", { invite, name, password });
    const caudillo = {
      emblem: 1,
      faction,
      first: "Ana",
      last: "Sosa",
      portrait: 1,
      skill: 1,
      story: "",
    };
    await call("caudillo", { caudillo, caudilloRevision: 0, name }, cookie);
    const ask = (action, body, expected) =>
      call(action, { name, ...body }, cookie, expected);
    return {
      ask,
      cookie,
      found: (more, world, expected) =>
        ask(
          "mundo",
          { order: { name: "Posta", op: "fundacion", ...more }, world },
          expected
        ),
      name,
      password,
    };
  };
  const chat = async (who) => {
    const res = await mf.dispatchFetch(`${origin}/api/dominios/charla`, {
      headers: { cookie: who.cookie, origin, upgrade: "websocket" },
    });
    return listen(res);
  };
  return { call, chat, db, join, mf };
}
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test("A guest begins next to the friend who invited them", async (t) => {
  const { call, db, join } = await country(t);
  const juan = await join("Juan", 3);
  const { code, guests, best } = await juan.ask("invitar");
  assert.match(code, CODE);
  assert.deepEqual([guests, best], [[], []]);
  assert.equal((await juan.ask("invitar")).code, code);

  // Before any account: only the name, and nothing for a code that is not.
  const seen = await call("convite", { code });
  assert.deepEqual(seen.host, { user: "Juan" });
  for (const bad of ["zzzzzzzzzz", "' OR 1=1", 5, undefined]) {
    assert.equal((await call("convite", { code: bad })).host, null);
  }

  const rosa = await join("Rosa", 3, code);
  const otra = await join("Otra", 2, code);
  const lone = await join("Lone", 2, "zzzzzzzzzz");
  assert.equal((await lone.ask("anfitrion")).host, null);
  // Their friend has no town yet.
  assert.deepEqual((await rosa.ask("anfitrion")).host, {
    faction: null,
    province: null,
    room: false,
    user: "Juan",
  });
  // As the page does: it looks at the world before founding.
  for (const who of [juan, rosa, otra, lone]) {
    await who.ask("mundo", { order: { op: "estado" } });
  }
  assert.match((await rosa.found({ junto: true }, "uno", 409)).error, NO_ROOM);

  const home = (await juan.found({ province: 2 })).towns[0];
  const { host } = await rosa.ask("anfitrion");
  assert.deepEqual(host, {
    faction: 3,
    province: 2,
    room: true,
    user: "Juan",
  });
  // Nobody chooses whose neighbour to be: it comes from the account.
  assert.match(
    (await lone.found({ host: "Juan", junto: true }, "uno", 409)).error,
    NO_ROOM
  );
  const [town] = (await rosa.found({ junto: true })).towns;
  assert.ok(apart(town, home) >= 2, "Not on top of it");
  assert.ok(apart(town, home) < 4, "The closest place");
  // Those of another faction go to their land, and are told why.
  assert.match((await otra.found({ junto: true }, "uno", 409)).error, OTHERS);
  await otra.found({ province: 2 }, "uno", 409);
  await otra.found({ province: 1 });
  // The other world is another country, where Juan has nothing.
  assert.equal(
    (await rosa.ask("anfitrion", { world: "doble" })).host.province,
    null
  );
  await rosa.found({ province: 2 }, "doble");

  // Who guests are is only for who invited them.
  assert.deepEqual((await juan.ask("invitar")).guests, [
    { counts: false, user: "Otra" },
    { counts: false, user: "Rosa" },
  ]);
  assert.deepEqual((await lone.ask("invitar")).guests, []);

  // A new link leaves the old one without use, and keeps who came.
  const renewed = await juan.ask("invitar", { act: "cambiar" });
  assert.notEqual(renewed.code, code);
  assert.equal(renewed.guests.length, 2);
  assert.equal((await call("convite", { code })).host, null);
  await join("Tarde", 2, code);
  assert.equal((await juan.ask("invitar")).guests.length, 2);

  // It leaves with either account.
  await rosa.ask("delete", { password: rosa.password });
  await otra.ask("delete", { password: otra.password });
  assert.deepEqual((await juan.ask("invitar")).guests, []);
  await join("Sol", 2, renewed.code);
  await juan.ask("delete", { password: juan.password });
  for (const table of ["invite", "guest"]) {
    const { n } = await db
      .prepare(
        `SELECT COUNT(*) AS n FROM ${table} WHERE user_id NOT IN (SELECT id FROM "user" WHERE name='Lone')`
      )
      .first();
    assert.equal(n, 0, table);
  }
});

test("With no room near, guests are told before founding", async (t) => {
  const { mf } = await site(t, { DOMINIOS_SUERTE: "calma" });
  const worlds = await mf.getDurableObjectNamespace("DOMINIOS_MUNDO");
  const world = worlds.get(worlds.idFromName("virreinato-2"));
  const ask = async (action, body, expected = 200) => {
    const res = await world.fetch(`https://mundo/${action}`, {
      body: JSON.stringify(body),
      method: "POST",
    });
    const data = await res.json();
    assert.equal(res.status, expected, data.error);
    return data;
  };
  const found = (n, more, expected) =>
    ask(
      "orden",
      {
        host: "persona-0",
        order: { name: "Posta", op: "fundacion", ...more },
        seat: seat(n, 3),
      },
      expected
    );
  const [home] = (await found(0, { province: 4 })).towns;
  // Friends fill the surroundings, each one in the closest place that is left.
  let last = 0;
  let n = 1;
  while ((await ask("anfitrion", { id: "persona-0" })).room) {
    const [town] = (await found(n, { junto: true })).towns;
    const far = apart(town, home);
    assert.ok(far <= NEAR && far >= last && far >= 2, `${far} after ${last}`);
    last = far;
    n += 1;
    assert.ok(n < 200, "It never fills up");
  }
  assert.ok(n > 30, `Room for ${n}`);
  assert.match((await found(n, { junto: true }, 409)).error, NO_ROOM);
  await found(n, { province: 2 });
});

test("It counts with a comandancia of level 5 and a week of playing", async (t) => {
  const town = (id, owner, x, home = 1) => [
    "town",
    {
      at: Date.now(),
      city: 0,
      id,
      levels: [home, ...new Array(9).fill(1)],
      name: `Posta ${id}`,
      owner: `persona-${owner}`,
      res: [500, 500, 500, 500],
      rest: Date.now(),
      troops: [0, 0, 0, 0],
      x,
      y: 120,
    },
  ];
  const { alive } = await past(t, {
    factions: [3, 3, 3, 3],
    // A single town is enough for the first guest. The second has two, but
    // neither got that far.
    rows: [
      town(1, 1, 80, 5),
      town(2, 2, 84, 4),
      town(3, 2, 88),
      town(4, 3, 92, 5),
    ],
    world: "virreinato-2",
  });
  const { db, mf } = await alive();
  const now = Date.now();
  const started = now - 9 * DAY;
  const date = new Date(now).toISOString();
  for (const n of [0, 1, 2, 3]) {
    await db
      .prepare(
        `INSERT INTO "user" (id,name,email,"emailVerified","createdAt","updatedAt",username) VALUES (?1,?2,?2,0,?3,?3,?2)`
      )
      .bind(`persona-${n}`, `persona${n}`, date)
      .run();
  }
  for (const n of [1, 2, 3]) {
    await db
      .prepare(
        "INSERT INTO guest (user_id,host_id,at) VALUES (?,'persona-0',?)"
      )
      .bind(`persona-${n}`, started)
      .run();
    // The third one left after three days.
    const last = n === 3 ? started + 3 * DAY : now;
    await db
      .prepare(
        "INSERT INTO visit (day,user_id,first,last,minutes,orders,mobile) VALUES ('2026-12-28',?1,?2,?2,1,1,0)"
      )
      .bind(`persona-${n}`, last)
      .run();
  }
  await (await mf.getWorker()).scheduled({ cron: "17 7 * * *" });
  const counted = () =>
    db
      .prepare("SELECT user_id AS id FROM guest WHERE played IS NOT NULL")
      .all()
      .then(({ results }) => results.map((r) => r.id));
  // It goes on after the answer.
  for (let n = 0; n < 100 && !(await counted()).length; n++) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.deepEqual(await counted(), ["persona-1"]);
});

test("Whoever brings friends is on the list and has a title in the chat", async (t) => {
  const { chat, db, join } = await country(t);
  const juan = await join("Juan", 3);
  const { code } = await juan.ask("invitar");
  const rosa = await join("Rosa", 3, code);
  await join("Pepe", 3, code);
  assert.deepEqual((await juan.ask("invitar")).best, []);
  assert.equal((await juan.ask("session")).brought, 0);
  await db
    .prepare(
      "UPDATE guest SET played=? WHERE user_id=(SELECT id FROM \"user\" WHERE name='Rosa')"
    )
    .bind(Date.now())
    .run();
  const { guests } = await juan.ask("invitar");
  assert.deepEqual(
    new Set(guests.map((g) => `${g.user} ${g.counts}`)),
    new Set(["Rosa true", "Pepe false"])
  );
  const { best } = await rosa.ask("invitar");
  assert.deepEqual(best, [
    { emblem: 1, faction: 3, mine: false, n: 1, place: 1, user: "Juan" },
  ]);
  assert.equal((await juan.ask("session")).brought, 1);
  assert.equal((await rosa.ask("session")).brought, 0);

  // The chat says it next to the name.
  const [a, b] = [await chat(juan), await chat(rosa)];
  a.send({ room: "mundo", t: "decir", text: "Buenas" });
  const heard = await b.next((m) => JSON.stringify(m).includes("Buenas"));
  assert.ok(JSON.stringify(heard).includes('"brought":1'));
  a.close();
  b.close();
});
