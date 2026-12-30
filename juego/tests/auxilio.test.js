import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  crowd,
  guests,
  helpers,
  larder,
  sendBack,
  turnBack,
} from "../src/auxilio.js";
import { rulebook } from "../src/game.js";
import { envelope } from "../src/recado.js";
import { roll } from "../src/reservas.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);

const guest = (o) => ({
  busy: false,
  id: 7,
  place: "Lejos",
  town: 1,
  troops: [8, 0, 4],
  until: 9000,
  user: "<Beto>",
  x: 3,
  y: 4,
  ...o,
});
const board = (state, draft = {}) =>
  guests({
    clockTag: (t) => `[${t}]`,
    draft,
    fmt: String,
    left: (t) => t,
    pace: () => 1,
    rule,
    span: (seconds) => `${Math.round(seconds / 3600)} h`,
    plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
    safe: (s) => s.replace(/</g, "&lt;"),
    state,
    tile: (name) => `(${name})`,
    wounded: () => "",
  });
const town = { id: 1, name: "Pueblo 1" };

test("La tropa se nombra como se habla", () => {
  assert.equal(crowd([1, 0, 0]), "1 lancero");
  assert.equal(crowd([3, 2, 1]), "3 lanceros, 2 fusileros y 1 jinete");
  assert.equal(crowd([0, 0, 0]), "");
});
test("La tropa de amigos se cuenta con la que viene", () => {
  const state = {
    auxilio: { aca: [guest(), guest({ town: 2 })], afuera: [] },
    incoming: [
      { ayuda: true, town: 1, troops: [1, 1, 0] },
      { ayuda: true, loot: [5], town: 1 },
      // Nobody asked for these, so they leave the place for others.
      { ayuda: true, sinpedir: true, town: 1, troops: [9, 9, 9] },
    ],
  };
  state.auxilio.aca.push(guest({ id: 9, sinpedir: true }));
  assert.equal(helpers(state, town), 14);
  assert.equal(helpers({}, town), 0);
});
test("Cada lado ve la suya, y pregunta antes de mandarla de vuelta", () => {
  assert.equal(board({}).list(town), "");
  const state = {
    auxilio: { aca: [guest(), guest({ id: 8, town: 2 })], afuera: [guest()] },
  };
  const html = board(state).list(town);
  assert.match(html, /De &lt;Beto><small>8 lanceros y 4 jinetes/);
  assert.match(html, /Mandar de vuelta/);
  assert.match(html, /En Lejos, de &lt;Beto>/);
  assert.match(html, /Que vuelvan/);
  assert.doesNotMatch(html, /data-dismiss|data-lent="8"/);
  assert.match(board(state, { lent: 7 }).list(town), /data-dismiss="7"/);
  state.auxilio.aca[0].busy = true;
  state.auxilio.afuera = [];
  assert.match(board(state).list(town), /Están peleando/);
  assert.doesNotMatch(board(state).list(town), /button/);
});
test("Los partes dicen qué pasó de cada lado", () => {
  const { detail, headline, stood } = board({});
  const news = (o) => ({
    kind: "auxilio",
    place: "Lejos",
    side: 0,
    troops: [8, 0, 4],
    user: "Beto",
    ...o,
  });
  assert.equal(headline({ kind: "batalla" }), undefined);
  assert.equal(detail({ kind: "batalla" }), undefined);
  for (const que of [
    "hambre",
    "llegada",
    "salida",
    "vuelta",
    "siguen",
    "batalla",
  ])
    for (const side of [0, 1])
      for (const why of [
        "bando",
        "comida",
        "plazo",
        "pueblo",
        "rechazo",
        "sueldo",
        "tranquera",
        "viveres",
        "volver",
      ]) {
        const r = news({
          que,
          side,
          why,
          left: [0, 0, 1],
          sinpedir: que === "salida" || why === "viveres",
          until: 5,
        });
        assert.ok(headline(r).includes("Lejos"));
        assert.doesNotMatch(headline(r) + detail(r), /undefined|NaN/);
      }
  assert.match(
    detail(news({ que: "batalla", left: [2, 0, 0], horses: 1 })),
    /Quedan en pie 2 lanceros.*1 caballo de los caídos vuelve/,
  );
  assert.match(detail(news({ que: "vuelta", why: "comida" })), /sin comida/);
  assert.equal(stood({}), "");
  assert.match(stood({ lent: [12, 9] }), /12 soldados eran.*Cayeron 3/);
});
test("Los que están con amigos se cuentan en la tropa de uno", () => {
  const { lent, total } = roll({
    auxilio: { aca: [], afuera: [guest()] },
    marches: [],
    towns: [{ jobs: [], troops: [1, 1, 1, 0, 0] }],
  });
  assert.deepEqual(lent, [8, 0, 4, 0, 0]);
  assert.deepEqual(total, [9, 1, 5, 0, 0]);
});
test("Los víveres dicen cuánto dura la tropa, y cuándo no alcanza", () => {
  const troops = [10, 0, 5],
    trip = { back: 6, go: 6, troops };
  const none = larder(rule, { ...trip, food: 0 });
  assert.ok(none.each > 0 && none.least >= none.each * 6);
  // What is offered at first is there and back, with a day in the town.
  const usual = larder(rule, { ...trip, food: none.usual });
  assert.ok(usual.stay >= 30 && usual.stay < 32);
  assert.equal(usual.safe, usual.stay - (6 - rule(342)));
  // Close by they can walk back on an empty stomach.
  const near = larder(rule, { back: 1, food: none.usual, go: 1, troops });
  assert.equal(near.safe, near.stay);

  const { pack } = board({});
  const said = (food, has = 5000) => pack({ ...trip, food, has });
  assert.deepEqual(pack({ ...trip, has: 9, troops: [0, 0, 0] }).html, "");
  assert.equal(said(undefined).food, Math.ceil(none.usual));
  assert.equal(said(undefined).stop, "");
  assert.match(said(undefined).html, /Para que vuelvan todos, llamalos antes/);
  assert.match(
    pack({ back: 1, food: 900, go: 1, has: 900, troops }).html,
    /quedarse \d+ h y volver todos/,
  );
  // Never more than there is.
  assert.equal(said(undefined, 20).food, 20);
  assert.match(said(6000).stop, /En tu galpón hay 5000/);
  assert.match(said(1).stop, /Para llegar necesitan/);
  const many = { ...trip, food: 9000, has: 9000 };
  assert.equal(pack({ ...many, troops: [100, 5, 5] }).stop, "");
  assert.match(pack({ ...many, troops: [100, 5, 6] }).stop, /hasta 110/);
  const tight = said(Math.ceil(none.least) + 1);
  assert.equal(tight.stop, "");
  assert.match(tight.html, /van a morir algunos de hambre/);
});
test("La que no se pidió se ve distinta de cada lado", () => {
  const unasked = guest({ salvo: 500, sinpedir: true, viveres: 320 });
  const state = { auxilio: { aca: [unasked], afuera: [] } };
  let html = board(state).list(town);
  assert.match(html, /Comen lo que trajeron: les queda 320 de alimento/);
  assert.doesNotMatch(html, /tu galpón|vuelvan todos/);
  html = board({ auxilio: { aca: [unasked, guest()], afuera: [] } }).list(town);
  assert.match(html, /Los que pediste comen de tu galpón/);
  state.auxilio = { aca: [], afuera: [unasked] };
  html = board(state).list(town);
  assert.match(html, /Para que vuelvan todos, tienen que salir en \[500\]/);
  assert.doesNotMatch(html, /les dan de comer/);
  unasked.salvo = -1;
  assert.match(board(state).list(town), /van a morir algunos de hambre/);
  assert.match(
    board(state, { lent: 7 }).list(town),
    /No les alcanza la comida para volver/,
  );
});
test("La que viene se manda de vuelta sin esperarla", () => {
  const { coming } = board({});
  assert.equal(coming({ id: 3 }), "");
  const m = { id: 3, sinpedir: true, troops: [1, 0, 0] };
  assert.match(coming(m), /data-lent="m3">Mandar de vuelta/);
  assert.match(board({}, { lent: "m3" }).coming(m), /data-turnback="3"/);
  // A guest with the same number is somebody else.
  assert.doesNotMatch(board({}, { lent: 3 }).coming(m), /data-turnback/);
  // The town that is on the screen is not lost with either order.
  for (const order of [turnBack("3"), sendBack("3")]) {
    const sent = envelope(order, { en: "pueblo", mapa: false });
    for (const [key, value] of Object.entries(order))
      assert.equal(sent[key], value, key);
  }
});
test("Los partes dicen que nadie la pidió, y llevan a cortarla", () => {
  const { detail, headline } = board({});
  const news = (o) => ({
    kind: "auxilio",
    place: "Pueblo 1",
    side: 1,
    sinpedir: true,
    troops: [8, 0, 4],
    user: "Beto",
    until: 9,
    ...o,
  });
  const left = news({ que: "salida" });
  assert.equal(headline(left), "Beto manda tropa a defender Pueblo 1");
  for (const r of [left, news({ que: "llegada" })]) {
    assert.match(detail(r), /8 lanceros y 4 jinetes/);
    assert.match(detail(r), /No la pediste/);
    assert.match(detail(r), /data-gatepost="ver"/);
  }
  assert.doesNotMatch(
    detail(news({ que: "llegada", sinpedir: false })),
    /No la pediste|gatepost/,
  );
  assert.match(
    detail(news({ que: "hambre", side: 0, left: [5, 0, 4] })),
    /Murieron 3 de 12/,
  );
  const all = news({ que: "hambre", side: 0, left: [0, 0, 0] });
  assert.match(headline(all), /murió de hambre/);
});
test("La tranquera se abre y se cierra en la Comandancia", () => {
  assert.equal(board({}).door(), "");
  const door = (abierta) => board({ auxilio: { abierta } }).door();
  assert.match(door(true), /data-gatepost checked/);
  assert.doesNotMatch(door(false), /checked/);
});
