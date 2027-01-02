import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import { cities } from "../src/ciudades.js";
import { unpack } from "../src/unidades.js";
import { FAIR, HISTORY, MUTINY, TROUBLES } from "../src/crisis.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const HOUR = 3_600_000,
  CITY = 3,
  now = 1e12;
const [FAMINE, EPIDEMIC] = [1, 2];
const plain = (html) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const event = (more) => ({
  id: 9,
  city: CITY,
  kind: FAMINE,
  stage: 1,
  since: now - 2 * HOUR,
  until: now + 20 * HOUR,
  need: 2000,
  got: 500,
  mine: 0,
  ...more,
});
/** The panels over a small town with a market, an hour away from everything. */
function board(
  events,
  { draft = {}, town = {}, carts = 800, far = 3600 } = {},
) {
  const t = {
    id: 1,
    city: 0,
    name: "Rincón <b>",
    levels: new Array(17).fill(5),
    ...town,
  };
  return cities({
    draft,
    rule,
    state: { ciudades: events },
    carts: () => carts,
    clockTag: (at) => `${(at - now) / HOUR} h`,
    fmt: String,
    goods: ["", "", "", "", ""],
    has: () => 1000,
    icon: () => "",
    loot: (goods) => (goods ? goods.join() : ""),
    name: () => "Paraná",
    now: () => now,
    passage: () => "",
    span: (s) => `${s / 3600} h`,
    tile: () => "",
    town: () => t,
    travel: () => far,
    wares: ["Alimento", "Madera", "Oro", "Piedra", "Cueros"],
  });
}

test("Cada cosa que puede pasar tiene sus textos, sobrios y sin culpas", () => {
  assert.equal(TROUBLES.length - 1, rule(170));
  assert.equal(FAIR, 4);
  TROUBLES.slice(1).forEach((it, k) => {
    const said = [
      it.name,
      it.text,
      it.plea,
      it.away,
      it.ruler(0.6, 0.75),
      ...[it.soon, it.now, it.over].map((f) => f("Paraná")),
    ];
    // Where it weakens the defence, it says where those people are.
    assert.equal(!!it.away, rule(162, k + 1, 2) > 0, it.name);
    assert(it.text && it.plea);
    for (const text of said)
      assert.doesNotMatch(
        text,
        /indi[oa]s?\b|esclav|negros|extranjer|culpa|peste|—|!/i,
      );
  });
});
test("La línea de historia es de una ciudad que existe y de esos años", () => {
  for (const [kind, known] of Object.entries(HISTORY))
    for (const [city, text] of Object.entries(known)) {
      assert(TROUBLES[kind] && rule(28, +city) > 0, `${kind} en ${city}`);
      assert(text.length < 125 && text.endsWith("."), text);
      for (const [year] of text.matchAll(/\b1[78]\d\d\b/g))
        assert(+year >= 1810 && +year <= 1852, text);
      assert.doesNotMatch(text, /indi[oa]s?\b|esclav|negros|extranjer|—/i);
    }
});
test("La ficha dice qué pasa, cuánto falta y cuánto baja la defensa", () => {
  const drop = Math.round(rule(162, FAMINE, 2) * 100);
  let said = plain(board([event()]).card(CITY));
  assert.match(said, /^Hambruna/);
  assert.match(said, /Termina en 20 h/);
  assert(said.includes(`Defensa ${drop} % menos`), said);
  assert.match(said, /No se pierde a nadie/);
  assert.match(said, /Juntaron 500 de 2000 de alimento/);
  said = plain(board([event({ stage: 0, since: now + 9 * HOUR })]).card(CITY));
  assert.match(said, /^Se anuncia: hambruna/);
  assert.match(said, /Empieza en 9 h Dura 11 h/);
  // In any other city there is nothing to say.
  assert.equal(board([event()]).card(CITY + 1), "");
  // A fair weakens nobody and is not helped.
  said = plain(board([event({ kind: FAIR, need: 0, got: 0 })]).card(CITY));
  assert.doesNotMatch(said, /Defensa|Juntaron/);
  assert.match(said, /95 por cada 100/);
});
test("Lo que solo está anunciado todavía no se siente", () => {
  const t = { city: CITY, barred: now + 20 * HOUR },
    troops = [20, 10, 5];
  for (const kind of [FAMINE, EPIDEMIC, MUTINY]) {
    const soon = board([event({ kind, stage: 0 })]);
    assert.deepEqual(soon.steady(CITY, troops), troops);
    assert.equal(soon.works(t), 1);
    assert.equal(soon.shut(t), false);
    const felt = board([event({ kind })]);
    assert.deepEqual(
      felt.steady(CITY, troops),
      troops.map((n) => rule(163, kind, n)),
    );
    assert.equal(felt.works(t), rule(162, kind, 4));
  }
  assert.equal(board([event({ kind: EPIDEMIC })]).shut(t), true);
  const fair = (stage) => board([event({ kind: FAIR, stage })]).rate(t, 0.7);
  assert.deepEqual([fair(0), fair(1)], [0.7, rule(167)]);
});
test("No se manda de más, ni lo que no hay, ni lo que llega tarde", () => {
  const stop = (amount, more, e) =>
    board([event(e)], { draft: { aid: amount }, ...more }).check(
      "socorrer",
      CITY,
    );
  assert.equal(stop(600), "");
  assert.match(stop(20), /desde 50/);
  assert.match(stop(70.5), /desde 50/);
  assert.match(stop(1501), /Hacen falta 1500, no más/);
  assert.match(stop(1200), /Rincón &lt;b&gt; tenés 1000/);
  assert.match(stop(900), /entran 800/);
  assert.match(stop(600, { far: 21 * 3600 }), /cuando ya terminó/);
  assert.match(
    stop(600, { town: { levels: new Array(17).fill(0) } }),
    /no tiene mercado/,
  );
  // It offers half of the store, and never more than what is missing.
  const offer = (e) =>
    board([event(e)])
      .card(CITY)
      .match(/name="aid"[^>]*value="(\d+)"/)[1];
  assert.equal(offer(), "500");
  assert.equal(offer({ got: 1800 }), "200");
  // The last bit is taken even if it is less than a cart.
  assert.equal(stop(30, {}, { got: 1970 }), "");
  // Whoever rules it gives from its own store, without carts.
  assert.equal(stop(900, { town: { city: CITY }, carts: 0, far: 1e9 }), "");
  assert.match(board([]).check("socorrer", CITY), /ya terminó/);
});
test("Las carretas a la feria no llegan ni antes ni después", () => {
  const stop = (draft, more, e) =>
    board([event({ kind: FAIR, ...e })], { draft, ...more }).check(
      "feriar",
      CITY,
    );
  assert.equal(stop({ amount: 500, give: 4, take: 0 }), "");
  assert.match(stop({ amount: 500, give: 1, take: 1 }), /distinto/);
  assert.match(
    stop({ give: 4, take: 0 }, {}, { stage: 0, since: now + 5 * HOUR }),
    /dentro de 4 h/,
  );
  assert.match(stop({ give: 4, take: 0 }, { far: 30 * 3600 }), /ya terminó/);
  // Nothing leaves until both are chosen, and then the button says it.
  assert.equal(stop({}), "Elegí qué das y qué recibís.");
  const words = (draft) => board([event({ kind: FAIR })], { draft }).deal();
  assert.equal(words({ give: 4 }), "Mandar");
  assert.match(
    words({ amount: 500, give: 4, take: 0 }),
    /^Mandar 500 de cueros por \d+ de alimento$/,
  );
});
test("La orden lleva el evento, el pueblo y lo elegido", () => {
  const on = board([event()], { draft: { aid: "600", pass: 2 } });
  assert.deepEqual(on.order("socorrer", CITY)[0], {
    amount: 600,
    event: 9,
    op: "socorrer",
    paso: 2,
    town: 1,
  });
  const fair = board([event({ kind: FAIR })], {
    draft: { amount: "300", give: 1, take: 2 },
  });
  const [order] = fair.order("feriar", CITY);
  assert.deepEqual([order.amount, order.give, order.take], [300, 1, 2]);
  assert.equal(board([]).order("feriar", CITY), undefined);
});
test("Cada parte tiene título y cuenta lo que corresponde", () => {
  const on = board([]);
  for (const stage of [
    "anuncio",
    "empieza",
    "termina",
    "gracias",
    "tarde",
    "cambio",
  ])
    for (let what = 1; what <= 4; what++) {
      const r = { kind: "ciudad", stage, what, city: CITY, place: "<i>Paraná" };
      assert(on.headline(r).includes("Paraná"));
      assert(!(on.headline(r) + on.detail(r)).includes("<i>"));
      assert(plain(on.detail(r)).length > 10);
    }
  const battle = { kind: "batalla", crisis: MUTINY };
  assert.match(plain(on.detail(battle)), /motín\. Se defendió con menos/);
  assert.match(
    plain(on.detail({ ...battle, apart: [3, 2, 0] })),
    /5 de los tuyos no estaban en su puesto.*Siguen en la ciudad/,
  );
  // An army that has units says after the fifth who they are, and nobody else.
  const many = [3, 2, 0, 0, 0, 3, ...new Array(10).fill(0)];
  const sent = { ...battle, apart: many };
  for (const r of [sent, unpack(structuredClone(sent))])
    assert.match(plain(on.detail(r)), /\b5 de los tuyos no estaban/);
  assert.equal(on.detail({ kind: "batalla" }), "");
  assert.equal(on.headline({ kind: "batalla" }), undefined);
});
