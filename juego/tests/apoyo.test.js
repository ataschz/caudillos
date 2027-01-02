import { test } from "node:test";
import assert from "node:assert/strict";
import {
  asking,
  calling,
  lending,
  readNumber,
  remaining,
  sending,
  space,
  support,
} from "../src/apoyo.js";

const fmt = String;
const HOUR = 3_600_000;
const wares = ["Alimento", "Madera", "Oro", "Piedra", "Cueros"];

test("Los números se leen como los escribe la gente", () => {
  assert.equal(readNumber("1.500"), 1500);
  assert.equal(readNumber(" 300 "), 300);
  for (const wrong of ["", "-3", "0", "mil", "2,5"])
    assert.equal(readNumber(wrong), 0, wrong);
});
test("Dice por qué no se puede pedir o mandar", () => {
  const ask = (o) => asking({ n: 100, room: 500, left: 400, fmt, ...o });
  assert.equal(ask(), "");
  assert.match(ask({ n: 0 }), /cuánto/);
  assert.match(ask({ n: 401 }), /hasta 400 más/);
  assert.match(ask({ left: 0 }), /mañana/);
  assert.match(ask({ room: 50 }), /entran 50/);
  const send = (o) =>
    sending({ n: 100, lacks: 300, has: 200, carts: 150, fmt, ...o });
  assert.equal(send(), "");
  assert.match(send({ n: 301 }), /Falta menos: 300/);
  assert.match(send({ n: 201 }), /Tenés 200/);
  assert.match(send({ n: 151 }), /entran 150/);
  assert.match(send({ carts: 0 }), /de viaje/);
});
test("El lugar cuenta lo que ya viene, y el plazo no corre a cada segundo", () => {
  assert.deepEqual(
    space(1000, [100, 990, 1200], [{ loot: [50, 50, 0] }]),
    [850, 0, 0],
  );
  assert.equal(remaining(47.9 * HOUR, 0), "Cierra en 47 horas");
  assert.equal(remaining(HOUR, 0), "Cierra en 1 hora");
  assert.equal(remaining(HOUR - 1, 0), "Cierra en menos de una hora");
});

const town = (id, stock) => ({ id, name: `Pueblo ${id}`, x: id, y: 0, stock });
const card = (o) => ({
  asked: 500,
  gave: [],
  id: "k",
  mine: false,
  open: true,
  place: "<Lejos>",
  sent: 200,
  until: 5 * HOUR,
  user: "Beto",
  what: 1,
  x: 9,
  y: 9,
  ...o,
});
function start(state, answer = () => true) {
  const sent = [],
    asked = [];
  let looks = 0;
  const help = support({
    cap: () => 1000,
    carts: () => 600,
    fleet: () => 2000,
    fmt,
    goods: ["a", "m", "o", "p", "c"],
    hoard: (t) => t.stock,
    idle: (t) => t.idle ?? [0, 0, 0],
    look: () => looks++,
    market: () => true,
    now: () => 0,
    safe: (s) => s.replace(/</g, "&lt;"),
    async send(order) {
      sent.push(order);
      return answer(order);
    },
    span: (s) => `${s} s`,
    state: () => state,
    tile: () => "",
    travel: (kinds) => {
      asked.push(kinds);
      return 60;
    },
    wares,
  });
  return { asked, help, sent, looks: () => looks };
}
const world = (o) => ({
  apoyo: { left: 900, most: 1500, open: [] },
  marches: [],
  shield: 0,
  towns: [town(1, [0, 100, 0, 0, 0]), town(2, [0, 400, 0, 0, 0])],
  ...o,
});

test("Una tarjeta se busca una vez, y si no está lo dice", () => {
  const { help, looks } = start(world());
  help.want(["k", "x"]);
  assert.equal(looks(), 1);
  assert.match(help.card("k"), /Buscando/);
  help.learn([card()], ["k", "x"]);
  help.want(["k", "x"]);
  assert.equal(looks(), 1);
  assert.match(help.card("k"), /200 de 500 de madera/);
  assert.match(help.card("k"), /&lt;Lejos> \(9, 9\)/);
  assert.match(help.card("k"), /data-give="k"/);
  assert.match(help.card("x"), /ya no está/);
  help.learn([card({ mine: true })], ["k"]);
  assert.match(help.card("k"), /data-close="k"/);
  help.learn([card({ open: false, x: undefined })], ["k"]);
  assert.doesNotMatch(help.card("k"), /undefined|button/);
  // An answer about nothing does not erase what is known.
  help.learn(undefined, undefined);
  assert.match(help.card("k"), /Cerrado/);
});
test("Se manda desde el pueblo que más puede, o desde el elegido", async () => {
  const { help, sent } = start(world());
  help.learn([card()], ["k"]);
  assert.match(help.give("k"), /value="2" selected/);
  assert.match(help.give("k"), /value="300"/);
  assert.deepEqual(await help.help("k", "300"), { done: true });
  help.choose({ name: "from", value: "1" });
  assert.match((await help.help("k", "300")).stop, /Tenés 100/);
  assert.deepEqual(sent, [{ op: "apoyar", town: 2, pedido: "k", n: 300 }]);
  const young = start(world({ shield: 9 })).help;
  young.learn([card()], ["k"]);
  assert.match(young.give("k"), /principiante/);
});
test("El pedido sale con sus palabras, y sin amigos no se pide", async () => {
  const state = world();
  const { help, sent } = start(state, (order) => {
    if (order.op === "pedir")
      state.apoyo.open.push({
        ...card({ sent: 0, place: "Pueblo 1" }),
        town: 1,
      });
    return true;
  });
  assert.match(help.ask(0), /nadie más de tu facción/);
  assert.match(help.ask(2), /data-do="pedir"/);
  help.choose({ name: "what", value: "1" });
  assert.match((await help.plead("950")).stop, /900/);
  assert.deepEqual(await help.plead("500"), {
    aid: "k",
    text: "Necesito 500 de madera en Pueblo 1.",
  });
  assert.deepEqual(sent, [{ op: "pedir", town: 1, what: 1, n: 500 }]);
  assert.doesNotMatch(help.ask(2), /data-do="pedir"/);
  assert.match(help.ask(2), /data-tell="k"/);
});

test("Dice por qué no se pueden pedir o mandar soldados", () => {
  assert.match(calling({ n: 0 }), /cuántos/);
  assert.equal(calling({ n: 5000 }), "");
  const lend = (troops, lacks = 10) =>
    lending({ troops, lacks, has: [8, 4, 0] });
  assert.equal(lend([8, 2, 0]), "");
  assert.match(lend([0, 0, 0]), /cuántos/);
  assert.match(lend([0, 0, 1]), /No tenés/);
  assert.match(lend([8, 3, 0]), /menos: 10/);
  assert.match(lend([2, 0, 0], 1), /uno solo/);
});
test("Los soldados se piden aparte de los recursos, y además de los que ya están", async () => {
  const state = world({
    auxilio: {
      aca: [{ town: 1, troops: [5, 0, 0] }],
      afuera: [],
    },
    incoming: [
      { ayuda: true, town: 1, troops: [0, 0, 3] },
      { ayuda: true, loot: [9, 0, 0, 0, 0], town: 1 },
    ],
  });
  state.apoyo.open.push({ ...card(), id: "goods", town: 1 });
  const { help, sent } = start(state, () => {
    state.apoyo.open.push({
      ...card({ asked: 28, id: "men", place: "Pueblo 1", sent: 8, what: 5 }),
      town: 1,
    });
    return true;
  });
  assert.match(help.ask(2), /ya tiene un pedido abierto de recursos/);
  help.choose({ name: "what", value: "5" });
  assert.match(help.ask(2), /Ya hay 8 de amigos.*se quedan hasta que/);
  assert.match((await help.plead("0")).stop, /cuántos/);
  assert.deepEqual(await help.plead("20"), {
    aid: "men",
    text: "Necesito 20 soldados en Pueblo 1.",
  });
  assert.deepEqual(sent, [{ op: "pedir", town: 1, what: 5, n: 28 }]);
  assert.match(help.ask(2), /pedido abierto de soldados/);
});
test("Se eligen los soldados que van, y el viaje es el del más lento", async () => {
  const state = world();
  state.towns[1].idle = [12, 0, 4];
  const { asked, help, sent } = start(state);
  help.learn([card({ asked: 20, sent: 12, what: 5 })], ["k"]);
  assert.match(help.card("k"), /Faltan 8 soldados/);
  const page = help.give("k");
  // Only the towns with somebody to send, and nobody is chosen for them.
  assert.doesNotMatch(page, /Pueblo 1|name="k1"/);
  assert.match(page, /name="k0"[^>]*value=""/);
  assert.deepEqual(asked.at(-1), [2, 4]);
  assert.match((await help.help("k")).stop, /cuántos/);
  help.choose({ name: "k2", value: "9" });
  assert.match((await help.help("k")).stop, /No tenés/);
  help.choose({ name: "k2", value: "3" });
  help.give("k");
  assert.deepEqual(asked.at(-1), [4]);
  assert.deepEqual(await help.help("k"), {
    done: true,
    said: "Salió la tropa.",
  });
  assert.deepEqual(sent, [
    { op: "apoyar", town: 2, pedido: "k", troops: [0, 0, 3] },
  ]);
  // Those who went are not chosen again for another request.
  assert.match(help.give("k"), /name="k2"[^>]*value=""/);
  state.towns[1].idle = [0, 0, 0];
  assert.match(help.give("k"), /No tenés soldados/);
});

test("La ayuda de otra facción figura sin nombre", () => {
  const { help } = start(world());
  help.learn([card({ gave: [{ n: 50, user: "Ana" }, { n: 150 }] })], ["k"]);
  assert.match(help.card("k"), /Mandaron: Ana 50, otros 150\./);
});
