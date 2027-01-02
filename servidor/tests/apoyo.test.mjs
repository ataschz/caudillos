import assert from "node:assert/strict";
import test from "node:test";
import { dry, past, rules } from "./past.mjs";
import { answered, heard, plaza, said, warned } from "./plaza.mjs";

const NEW = "virreinato-2";
const DAY = 86_400_000;
const STOCK = 1000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const rule = await rules();
const CARTS = rule(21, 1);
/** What anybody may ask for in a day, however small their towns are. */
const LEAST = 1500;

/** Cells of one row where people can live. */
function row(...distances) {
  for (let y = 60; y < 180; y++) {
    for (let x = 30; x < 80; x++) {
      if (
        distances.every((d) => rule(24, x + d, y)) &&
        dry(rule, x, y, Math.max(...distances))
      ) {
        return distances.map((d) => [x + d, y]);
      }
    }
  }
  return assert.fail("There is no such place");
}
const PLACES = row(0, 3, 6, 9, 12);
const town = (id, owner, more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    // A store of level 4 and a market of level 1.
    levels: [3, 1, 0, 0, 0, 4, 0, 0, 0, 1],
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: new Array(5).fill(STOCK),
    rest: 0,
    troops: [0, 0, 0, 0],
    x: PLACES[id - 1][0],
    y: PLACES[id - 1][1],
    ...more,
  },
];

async function open(t, factions, rows, haste = 150) {
  const { alive, write } = await past(t, { factions, rows, world: NEW });
  const wake = async () => {
    const {
      ask: raw,
      close,
      play,
    } = await alive({
      DOMINIOS_PRISA: String(haste),
    });
    const ask = async (n, order, refused) => {
      const { data, status } = await play(n, order);
      if (refused) {
        assert.equal(status, 409, JSON.stringify(order));
        assert.ok(data.error.includes(refused), data.error);
      } else {
        assert.equal(status, 200, `${JSON.stringify(order)} ${data.error}`);
      }
      return data;
    };
    const wait = async (n, what) => {
      for (const end = Date.now() + 20_000; Date.now() < end; ) {
        const state = await ask(n, { op: "estado" });
        if (what(state)) {
          return state;
        }
        await sleep(50);
      }
      return assert.fail(`Waited too long for ${what}`);
    };
    return { ask, close, raw, wait };
  };
  return { ...(await wake()), wake, write };
}
const plea = (from, n = 500, what = 1) => ({
  n,
  op: "pedir",
  town: from,
  what,
});
const help = (from, pedido, n) => ({ n, op: "apoyar", pedido, town: from });
const cards = async (ask, n, ...pedidos) =>
  (await ask(n, { op: "estado", pedidos })).tarjetas;

test("Somebody asks and friends of the same faction send", async (t) => {
  const { ask, wait } = await open(
    t,
    [2, 2, 3, 2],
    [town(1, 0), town(2, 1), town(3, 2), town(4, 3)],
    6000
  );
  for (const wrong of [
    { n: 0 },
    { n: 1.5 },
    { n: "300" },
    { what: 6 },
    { what: -1 },
    { what: null },
  ]) {
    await ask(0, { ...plea(1), ...wrong }, "Elegí qué pedir");
  }
  await ask(0, plea(2), "no es tuyo");
  let state = await ask(0, plea(1));
  assert.equal(state.apoyo.open.length, 1);
  const [{ id }] = state.apoyo.open;
  assert.equal(state.apoyo.left, state.apoyo.most - 500);
  await ask(0, plea(1, 100), "ya tiene un pedido");

  // Whoever has the key sees it, unless they are of another faction.
  const [card] = await cards(ask, 1, id);
  assert.deepEqual(
    [card.user, card.place, card.what, card.asked, card.sent, card.mine],
    ["Persona0", "Pueblo 1", 1, 500, 0, false]
  );
  assert.deepEqual([card.x, card.y], PLACES[0]);
  assert.equal(card.open, true);
  assert.deepEqual(await cards(ask, 2, id), []);
  assert.deepEqual(await cards(ask, 1, "nada", 3, null), []);
  state = await ask(1, { op: "estado" });
  assert.equal(state.tarjetas, undefined);
  assert.deepEqual(state.apoyo.open, [], "nobody is told without the key");

  await ask(2, help(3, id, 100), "ya no está");
  await ask(0, help(1, id, 100), "es tuyo");
  await ask(1, help(2, "nada", 100), "ya no está");
  await ask(1, help(2, id, 0), "cuánto");
  await ask(1, help(2, id, 501), "falta menos: 500");
  await ask(1, help(1, id, 100), "no es tuyo");
  state = await ask(1, help(2, id, 300));
  assert.equal(state.towns[0].carts, CARTS - 300);
  assert.equal(state.marches[0].ayuda, true);
  await ask(3, help(4, id, 201), "falta menos: 200");
  await ask(3, help(4, id, 200));

  const [full] = await cards(ask, 1, id);
  assert.deepEqual(full.gave, [
    { n: 300, user: "Persona1" },
    { n: 200, user: "Persona3" },
  ]);
  assert.deepEqual([full.open, full.x], [false, undefined]);
  await ask(1, help(2, id, 1), "ya no está");
  state = await wait(0, (s) => s.reports.filter((r) => r.ayuda).length === 2);
  assert.ok(state.towns[0].res[1] >= STOCK + 500);
  assert.deepEqual(state.reports.map(({ kind, user }) => [kind, user]).sort(), [
    ["venta", "Persona1"],
    ["venta", "Persona3"],
  ]);
  // Nobody learns from this what is on the map.
  state = await ask(1, { mapa: true, op: "estado" });
  assert.equal(state.marches.length, 0);
});

test("There is a limit to what one may get in a day, whoever sends", async (t) => {
  const big = { levels: [3, 1, 0, 0, 0, 10, 0, 0, 0, 1] };
  const { ask } = await open(
    t,
    [2, 2, 2],
    [town(1, 0, big), town(2, 1), town(3, 2), town(4, 0, big), town(5, 0, big)]
  );
  let state = await ask(0, { op: "estado" });
  const { left, most } = state.apoyo;
  const made = state.towns.reduce(
    (n, o) => n + o.gives.reduce((a, b) => a + b, 0),
    0
  );
  assert.equal(most, Math.max(LEAST, Math.floor(made * 6)));
  assert.equal(left, most);
  // More than what fits, or than the day allows, in one town or in many.
  await ask(0, plea(1, 1e6), "entran");
  await ask(0, plea(1, most + 1), "Por hoy");
  await ask(0, plea(1, most - 100));
  await ask(0, plea(4, 101, 3), "hasta 100 más");
  await ask(0, plea(4, 100, 3));
  await ask(0, plea(5, 1), "ya pediste todo");
  state = await ask(0, { op: "estado" });
  assert.equal(state.apoyo.left, 0);

  // What was sent counts, also once the request is closed. What was not, no.
  const { id } = state.apoyo.open.find((o) => o.town === 1);
  await ask(1, help(2, id, 400));
  await ask(1, { op: "desistir", pedido: id });
  assert.equal((await cards(ask, 1, id))[0].open, true, "only whoever asked");
  state = await ask(0, { op: "desistir", pedido: id });
  assert.equal(state.apoyo.left, most - 400 - 100);
  await ask(2, help(3, id, 100), "ya no está");
  assert.deepEqual((await cards(ask, 2, id))[0].gave, [
    { n: 400, user: "Persona1" },
  ]);
});

test("Newcomers may ask but not send, and nobody sends without carts", async (t) => {
  const bare = { levels: [3, 1, 0, 0, 0, 4, 0, 0, 0, 0] };
  const { ask, close, wake, write } = await open(
    t,
    [2, 2, 2],
    [town(1, 0), town(2, 1), town(3, 2, bare)]
  );
  let state = await ask(0, plea(1));
  const [{ id }] = state.apoyo.open;
  await ask(2, help(3, id, 100), "mercado");
  await ask(1, help(2, id, 500));
  await close();
  await write([
    ["UPDATE player SET shield=?", [Date.now() + DAY]],
    ["UPDATE march SET arrive=arrive+?", [DAY]],
  ]);
  const again = await wake();
  state = await again.ask(0, plea(1, 100, 3));
  const key = state.apoyo.open[0].id;
  await again.ask(1, help(2, key, 100), "protección de principiante");
});

test("Help is only for who asked for it", async (t) => {
  const { ask, close, wake, write } = await open(
    t,
    [2, 2, 3],
    [town(1, 0), town(2, 1), town(3, 2)]
  );
  const { apoyo } = await ask(0, plea(1));
  const [{ id }] = apoyo.open;
  await ask(1, help(2, id, 300));
  await close();
  // Somebody else rules it now.
  await write([["UPDATE town SET owner='persona-2' WHERE id=1", []]]);
  const after = await wake();
  await after.ask(1, help(2, id, 100), "ya no está");
  assert.equal((await cards(after.ask, 1, id))[0].open, false);
  const state = await after.wait(1, (s) =>
    s.reports.some((r) => r.kind === "comercio")
  );
  assert.equal(state.reports[0].loot[1], 300);
  const { reports } = await after.ask(2, { op: "estado" });
  assert.deepEqual(reports, []);
  // Whoever leaves takes their requests along.
  await after.raw("olvidar", { id: "persona-0" });
  assert.deepEqual(await cards(after.ask, 1, id), []);
});

test("Help can turn round, and it is missing again", async (t) => {
  let { ask, close, wake, write } = await open(
    t,
    [2, 2, 2],
    [town(1, 0), town(2, 1), town(3, 2)],
    1
  );
  let state = await ask(0, plea(1));
  const { left } = state.apoyo;
  const [{ id }] = state.apoyo.open;
  await ask(2, help(3, id, 100));
  await ask(1, help(2, id, 150));
  await ask(1, help(2, id, 250));
  assert.equal((await cards(ask, 0, id))[0].open, false, "all of it is coming");
  // They take as long to come back as they had been going. With ten minutes
  // behind them and ten ahead, nobody arrives anywhere while this is asked.
  await close();
  await write([
    ["UPDATE march SET depart=depart-600000, arrive=arrive+600000", []],
    ["UPDATE apoyo SET at=at-600000", []],
  ]);
  ({ ask, close } = await wake());
  state = await ask(1, { op: "estado" });
  assert.equal(state.marches.length, 2, "they are still on their way");
  const back = (march) => ({ march, op: "volver" });
  const { id: out } = state.marches.find((m) => m.loot[1] === 250);
  await ask(0, back(out), "no es tuya");
  state = await ask(1, back(out));
  const home = state.marches.find((m) => m.loot[1] === 250);
  assert.deepEqual(
    [home.kind, home.ayuda, home.x, home.y],
    ["comercio", undefined, ...PLACES[1]]
  );
  assert.ok(home.arrive - home.depart >= 600_000);
  assert.equal(state.towns[0].carts, CARTS - 400);
  await ask(1, back(out), "ya llegó");
  await ask(1, back(home.id), "Ya están volviendo");
  let [card] = await cards(ask, 0, id);
  assert.deepEqual([card.open, card.sent], [true, 250]);
  assert.deepEqual(card.gave, [
    { n: 100, user: "Persona2" },
    { n: 150, user: "Persona1" },
  ]);
  state = await ask(0, { op: "estado" });
  assert.equal(state.apoyo.left, left);
  assert.equal(state.incoming.length, 2);

  // The rest of theirs too, and then nobody says that they gave anything.
  state = await ask(1, { op: "estado" });
  await ask(1, back(state.marches.find((m) => m.ayuda).id));
  [card] = await cards(ask, 0, id);
  assert.deepEqual(card.gave, [{ n: 100, user: "Persona2" }]);
  // Their carts are still busy.
  await ask(1, help(2, id, 201), "pueden llevar 200 más");
  await ask(1, help(2, id, 200));
  await close();
  await write([["UPDATE march SET depart=depart-9e7, arrive=depart-8e7", []]]);
  const after = await wake();
  const wood = async (n) =>
    Math.round((await after.ask(n, { op: "estado" })).towns[0].res[1] / 20) *
    20;
  assert.deepEqual(
    [await wood(0), await wood(1), await wood(2)],
    [STOCK + 300, STOCK - 200, STOCK - 100]
  );
});

test("In the group only those of the same faction and world see it", async (t) => {
  const { enter } = await plaza(t);
  const rosa = await enter("Rosa", 1);
  const beto = await enter("Beto", 1);
  const caro = await enter("Caro", 2);
  rosa.send({ name: "Los de siempre", t: "crear" });
  const { room } = await rosa.next((m) => m.t === "creado");
  for (const other of [beto, caro]) {
    rosa.send({ room, t: "invitar", who: other.user });
    await other.next((m) => m.t === "grupos" && m.invites.length);
    other.send({ on: true, room, t: "contestar" });
    await other.next((m) => m.t === "grupos" && m.groups.length);
  }
  const aid = "0b9f2a34-1f0e-4c52-9d6a-2f6b1c0d9e11";
  const text = "Pide 500 de madera";
  rosa.send({ aid, room, t: "decir", text });
  const { message } = await beto.next(heard(text));
  assert.equal(message.aid, aid);
  beto.send({ t: "decir", text: "Te mando mañana", thread: message.id });
  await rosa.next(answered("Te mando mañana"));
  beto.send({ id: message.id, kind: "mate", on: true, t: "reaccionar" });
  await rosa.next((m) => m.t === "reaccion");
  rosa.send({ room, t: "decir", text: "Hola a todos" });
  const heardFirst = [];
  await caro.next((m) => {
    heardFirst.push(m);
    return heard("Hola a todos")(m);
  });
  assert.ok(!JSON.stringify(heardFirst).includes("madera"));
  assert.ok(!heardFirst.some((m) => ["reaccion", "respuesta"].includes(m.t)));
  // Nor by asking for it.
  caro.send({ id: message.id, t: "abrir" });
  await caro.next(warned("ya no está"));
  caro.send({ id: message.id, kind: "mate", on: true, t: "reaccionar" });
  await caro.next(warned("ya no está"));
  const back = await enter("Caro", 2);
  assert.deepEqual(said(back.hello, room), ["Hola a todos"]);
  // The same person in another world is not of that side.
  const away = await enter("Beto", 1, "rapido");
  assert.deepEqual(said(away.hello, room), ["Hola a todos"]);
  const home = await enter("Beto", 1);
  assert.deepEqual(said(home.hello, room), [text, "Hola a todos"]);
  // Outside a group it is only words.
  rosa.send({ aid, room: "mundo", t: "decir", text: "En Mundo" });
  assert.equal((await caro.next(heard("En Mundo"))).message.aid, undefined);
});
