import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { endpoint } from "./panel.mjs";
import { rules } from "./past.mjs";
import { listen, origin, site, version } from "./site.mjs";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const CLOSED = /todavía no abrió/;

/** The site with the second world open since then, or not yet. */
async function country(t, opens, bindings = {}) {
  const { db, mf } = await site(
    t,
    {
      DOMINIOS_SUERTE: "calma",
      ...(opens && { DOMINIOS_DOBLE: new Date(opens).toISOString() }),
      ...bindings,
    },
    5000,
    undefined,
    {
      ratelimits: {
        DOMINIOS_LIMIT: { simple: { limit: 5000, period: 60 } },
        DOMINIOS_JUEGO: { simple: { limit: 5000, period: 60 } },
      },
    }
  );
  const call = async (action, body, cookie = "", expected = 200) => {
    const { url, from } = endpoint(action);
    const res = await mf.dispatchFetch(url, {
      body: JSON.stringify(body),
      headers: { "content-type": "application/json", cookie, origin: from },
      method: "POST",
    });
    const data = await res.json();
    assert.equal(res.status, expected, `${action} ${data.error ?? ""}`);
    return { ...data, cookie: res.headers.get("set-cookie")?.split(";")[0] };
  };
  const open = (path, cookie) =>
    mf.dispatchFetch(`${origin}/api/dominios/${path}`, {
      headers: { cookie, origin, upgrade: "websocket" },
    });
  const join = async (name, faction) => {
    const password = randomBytes(18).toString("hex");
    const { cookie } = await call("register", { name, password });
    const caudillo = {
      emblem: 1,
      faction,
      first: "Ana",
      last: "Sosa",
      portrait: 1,
      skill: 1,
      story: "",
    };
    const lead = (change = {}, revision = 0, expected = 200) =>
      call(
        "caudillo",
        {
          name,
          caudillo: { ...caudillo, ...change },
          caudilloRevision: revision,
        },
        cookie,
        expected
      );
    await lead();
    const play = (order, world, expected) =>
      call("mundo", { name, order, world }, cookie, expected);
    return { cookie, lead, name, password, play };
  };
  return { call, db, join, open };
}

test("A world that has not opened is announced and lets nobody in", async (t) => {
  const soon = Date.now() + DAY;
  const { call, join, open } = await country(t, soon);
  const ana = await join("Ana_1", 2);
  const { worlds } = await call("session", {}, ana.cookie);
  assert.deepEqual(
    worlds.map(({ haste, id, opens }) => [id, haste, opens]),
    [
      ["uno", 1, 0],
      ["doble", 2, soon],
    ]
  );
  const no = await ana.play({ op: "estado" }, "doble", 409);
  assert.match(no.error, CLOSED);
  await ana.play({ op: "estado" }, "cualquiera", 409);
  assert.equal((await open("charla?mundo=doble", ana.cookie)).status, 409);
  const { open: doors } = await call("mundos", { name: ana.name }, ana.cookie);
  assert.deepEqual(
    doors.map((d) => d.id),
    ["uno"]
  );
  // How big each faction is: only those who have a town.
  assert.deepEqual(doors[0].sizes, [0, 0, 0, 0, 0]);
  const { map } = await ana.play({ mapa: true, op: "estado" });
  assert.deepEqual(map.sizes, [0, 0, 0, 0, 0]);
});

test("Without a date the second world is not decided yet", async (t) => {
  const { call, join } = await country(t);
  const ana = await join("Ana_1", 2);
  const { worlds } = await call("session", {}, ana.cookie);
  assert.equal(worlds[1].opens, null);
  await ana.play({ op: "estado" }, "doble", 409);
});

test("The same account rules in both worlds, each with its towns, pace and side", async (t) => {
  const opened = Date.now() - 2 * DAY;
  const { call, db, join, open } = await country(t, opened);
  const ana = await join("Ana_1", 2);
  const leo = await join("Leo_1", 3);

  // The season of the second began when it opened, and goes twice as fast.
  const there = await ana.play({ op: "estado" }, "doble");
  assert.equal(there.prisa, 2);
  assert.equal(there.era.start, opened);
  assert.equal(there.era.chapter, 4);
  const home = await ana.play({ op: "estado" });
  // Nobody younger can be called to the war, in any of them.
  assert.deepEqual([home.leva, there.leva], [14, 14]);
  assert.equal(home.prisa, 1);
  assert.equal(home.era.chapter, 3);

  // Another side in the second, only until founding, and the first keeps its own.
  assert.equal(there.faction, 2);
  assert.equal(
    (await ana.play({ op: "bando", faction: 4 }, "doble")).faction,
    4
  );
  await ana.play({ op: "bando", faction: 9 }, "doble", 409);
  await ana.play({ op: "bando", faction: 1 }, undefined, 409);
  const [one, two] = [
    await ana.play({ op: "fundacion", province: 1, name: "Uno" }),
    await ana.play({ op: "fundacion", province: 10, name: "Dos" }, "doble"),
  ];
  assert.deepEqual([one.faction, two.faction], [2, 4]);
  assert.deepEqual(
    [one.towns, two.towns].map((l) => l.map((x) => x.name)),
    [["Uno"], ["Dos"]]
  );
  await ana.play({ op: "bando", faction: 1 }, "doble", 409);
  // The town of one world is nobody's in the other.
  await ana.play({ op: "nombrar", town: 999, name: "Otro" }, "doble", 409);
  // The protection of newcomers is as long in days of the season.
  const calm = (s) => Math.round((s.shield - s.now) / HOUR);
  assert.deepEqual([calm(one), calm(two)], [72, 36]);
  // Works take half.
  const work = async (world) => {
    const s = await ana.play(
      { op: "construir", town: (world ? two : one).towns[0].id, what: 0 },
      world
    );
    const [job] = s.towns[0].jobs;
    return job.done - s.now;
  };
  const [slow, fast] = [await work(), await work("doble")];
  assert.ok(Math.abs(slow / fast - 2) < 0.1, `${slow} ${fast}`);

  // Changing the caudillo does not change the side chosen in the second.
  await ana.lead({ first: "Eva" }, 1);
  assert.equal((await ana.play({ op: "estado" }, "doble")).faction, 4);
  assert.equal((await ana.play({ op: "estado" })).faction, 2);

  // The signs.
  await leo.play({ op: "estado" }, "doble");
  const { open: doors } = await call("mundos", { name: ana.name }, ana.cookie);
  assert.deepEqual(
    doors.map(({ id, mine, online, people }) => [id, mine, online, people]),
    [
      ["uno", 2, 1, 1],
      ["doble", 4, 2, 1],
    ]
  );
  assert.ok(Math.abs(doors[1].day - 4) < 0.01);

  // Talking: what is said to one world is not heard in the other, and letters
  // reach both.
  const talk = async (who, world) => {
    const line = listen(
      await open(`charla${world ? `?mundo=${world}` : ""}`, who.cookie)
    );
    return { ...line, hello: await line.next((m) => m.t === "hola") };
  };
  const heard = (text) => (m) => m.t === "mensaje" && m.message.text === text;
  const [a1, a2, l1, l2] = [
    await talk(ana),
    await talk(ana, "doble"),
    await talk(leo),
    await talk(leo, "doble"),
  ];
  a2.send({ t: "decir", room: "mundo", text: "Hola al doble" });
  const { message } = await l2.next(heard("Hola al doble"));
  assert.deepEqual([message.room, message.faction], ["mundo", 4]);
  a1.send({ t: "decir", room: "mundo", text: "Hola al uno" });
  assert.equal((await l1.next(heard("Hola al uno"))).message.faction, 2);
  a1.send({ t: "decir", room: "@Leo_1", text: "En privado" });
  await l1.next(heard("En privado"));
  await l2.next(heard("En privado"));
  const back = await talk(leo, "doble");
  const past = Object.fromEntries(
    back.hello.rooms.map((r) => [r.room, r.messages.map((m) => m.text)])
  );
  assert.deepEqual(past.mundo, ["Hola al doble"]);
  assert.deepEqual(past["@Ana_1"], ["En privado"]);
  // What the first world would have heard came before the letter, and did not.
  const again = await talk(leo);
  assert.deepEqual(
    again.hello.rooms[0].messages.map((m) => m.text),
    ["Hola al uno"]
  );
  again.close();
  for (const line of [a1, a2, l1, l2, back]) {
    line.close();
  }

  // The panel counts each world, and only for the staff.
  await db
    .prepare(
      `INSERT INTO panel_roles SELECT id,'admin','seed',1 FROM "user" WHERE username='leo_1'`
    )
    .run();
  for (const [world, side] of [
    [undefined, 2],
    ["doble", 4],
  ]) {
    const page = await call(
      "jugador",
      { name: leo.name, who: "ana_1", world },
      leo.cookie
    );
    assert.equal(page.player.chief.faction, side);
  }

  // The account leaves both worlds.
  await call("delete", { name: ana.name, password: ana.password }, ana.cookie);
  const after = await call("mundos", { name: leo.name }, leo.cookie);
  assert.deepEqual(
    after.open.map((d) => d.mine),
    [null, null]
  );
  const { map } = await leo.play({ op: "estado", mapa: true }, "doble");
  assert.ok(map);
});

test("A battle of the second world is told there", async (t) => {
  // Slow enough for a battle to wait some time for whoever wants to lead it.
  const { join, open } = await country(t, Date.now() - 1000, {
    DOMINIOS_PRISA: "200",
  });
  const rule = await rules();
  const ana = await join("Ana_1", 3);
  const first = await ana.play(
    { op: "fundacion", province: 3, name: "Dos" },
    "doble"
  );
  assert.equal(first.prisa, 400);
  const [town] = first.towns;
  let camp;
  for (let y = 0; y < rule(23, 1); y++) {
    for (let x = 0; x < rule(23, 0); x++) {
      const far = Math.hypot(x - town.x, y - town.y);
      if (rule(15, x, y) === 1 && (!camp || far < camp.far)) {
        camp = { far, x, y };
      }
    }
  }
  await ana.play(
    {
      op: "marchar",
      kind: "ataque",
      town: town.id,
      x: camp.x,
      y: camp.y,
      troops: [6, 2, 0],
      hero: true,
      play: true,
    },
    "doble"
  );
  const wait = async (find) => {
    for (let i = 0; i < 150; i++) {
      const found = find(await ana.play({ op: "estado" }, "doble"));
      if (found) {
        return found;
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error("It never happened");
  };
  const fight = await wait((s) => s.battles[0]);
  // The first world knows nothing about it.
  const door = `batalla?id=${fight.id}&version=${version}`;
  assert.equal((await open(door, ana.cookie)).status, 409);
  const room = listen(await open(`${door}&mundo=doble`, ana.cookie));
  await room.next((m) => m.t === "inicio");
  room.send({ t: "listo" });
  await room.next((m) => Array.isArray(m) && m[1]);
  // Walking away, the lieutenant finishes and the second world hears of it.
  room.close();
  const report = await wait(
    (s) => s.reports[0].kind === "batalla" && s.reports[0]
  );
  assert.equal(report.won, true);
});
