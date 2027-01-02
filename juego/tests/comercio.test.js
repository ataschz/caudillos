import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import { commerce } from "../src/comercio.js";
import { FAIR } from "../src/crisis.js";
import { HORSE, MULE } from "../src/establo.js";
import { RUNGS, TYPICAL } from "../src/trato.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const HOUR = 3_600_000,
  CITY = 3,
  now = 1e12;
const [X, Y] = [rule(22, CITY, 0), rule(22, CITY, 1)];
const wares = ["Alimento", "Madera", "Oro", "Piedra", "Cueros"];
const plain = (html) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ ([.,:])/g, "$1")
    .trim();
const house = (more) => ({
  id: 7,
  city: CITY,
  cap: 6240,
  done: now - HOUR,
  every: 0,
  next: 0,
  paid: 0,
  rate: 260,
  seen: 0,
  shut: 0,
  stock: 1000,
  took: 0,
  town: 1,
  why: "",
  ...more,
});
/** The panels over a small town with a market, an hour away from everything. */
function board({
  arreos = {},
  carts = 3000,
  casas = [],
  draft = {},
  events = [],
  extra = 0,
  fama = {},
  far = 3600,
  gobierno = [],
  has = 9000,
  hasDroves = true,
  isShut = false,
  limite = 1,
  marches = [],
  others = [],
  over = false,
  shop = 5,
} = {}) {
  const t = {
    id: 1,
    city: 0,
    name: "Rincón <b>",
    levels: new Array(17).fill(shop),
    x: X + 5,
    y: Y,
  };
  // Which ways there are is only known after looking at the trip.
  let looked = false;
  return commerce({
    draft,
    rule,
    state: {
      ciudades: events,
      comercio: { arreos, casas, fama, gobierno, limite },
      marches,
      towns: [t],
    },
    carts: () => carts,
    clockTag: (at) => `${(at - now) / HOUR} h`,
    day: () => "mañana",
    extra: () => extra,
    fmt: (n) => String(Math.round(n)),
    has: () => has,
    hasDroves: () => hasDroves,
    isShut: () => isShut,
    icon: () => "",
    loot: (goods) => (goods ? goods.join() : ""),
    name: (city) => (city === CITY ? "Paraná" : `Ciudad ${city}`),
    now: () => now,
    over: () => over,
    pace: () => 1,
    passage: () => (looked ? "Por dónde" : ""),
    plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
    priceTag: (_, price) => price.join(" "),
    settled: (x, y) => others.some(([a, b]) => a === x && b === y),
    side: () => "Federales",
    span: (s) => `${s / 3600} h`,
    town: () => t,
    tile: () => "",
    travel: () => {
      looked = true;
      return far;
    },
    wares,
  });
}
const known = (value, room = 6) => ({ [CITY]: [value, room] });

test("Cada ciudad tiene lo suyo, con su nombre y una línea sobria", () => {
  assert.equal(RUNGS.length, 4);
  for (let city = 1; rule(28, city) > 0; city++) {
    const [name, text] = TYPICAL[city];
    assert(name && text.endsWith(".") && text.length < 125, text);
    assert.equal(name, name[0].toLowerCase() + name.slice(1));
    for (const [year] of text.matchAll(/\b1[78]\d\d\b/g))
      assert(+year >= 1810 && +year <= 1852, text);
    assert.doesNotMatch(text, /indi[oa]s?\b|esclav|negros|extranjer|—|!/i);
    // It never buys what it sells, and always lacks two things.
    const wants = wares.filter((_, r) => rule(201, city, r));
    assert.equal(wants.length, 2);
    assert(!wants.includes(wares[rule(200, city)]), name);
  }
  assert.equal(rule(28, TYPICAL.length), rule(28, 99));
});
test("La ficha empieza plegada: quién sos ahí, qué vende y qué compra", () => {
  const said = plain(board().card(CITY));
  assert.match(said, /^Reputación: desconocido Vende cal \(piedra\)\./);
  assert.match(said, /Compra alimento y madera 10 /);
  assert.match(said, /Casa de comercio Desde 60 de reputación$/);
  assert.doesNotMatch(board().card(CITY), /<form/);
  // With code that does not know about this there is nothing to show.
  const old = commerce({ state: {}, rule });
  assert.equal(old.card(CITY), "");
  assert.equal(old.warning(X, Y), "");
  assert.deepEqual(old.dates(), []);
});
test("El trato dice a cuánto cambian y hasta dónde suma hoy", () => {
  const open = (more) =>
    plain(board({ draft: { fold: "trato" }, ...more }).card(CITY));
  let said = open();
  assert.match(said, /Cambian a 70 por cada 100/);
  assert.match(said, /Desde 25 sos conocido: cambian a 78/);
  assert.match(said, /suman reputación los próximos 510\b/);
  // Six points at the first price: what the form proposes, and not more.
  said = open({ draft: { fold: "trato", give: 0 } });
  assert.match(said, /Mandar 510 de alimento por 357 de cal \(piedra\) 1 h/);
  assert.match(open({ fama: known(90, 0) }), /Por hoy ya no suma más/);
  // What is on its way counts first.
  const cart = { loot: [400, 0, 0, 0, 0], para: { trade: { city: CITY } } };
  assert.match(open({ marches: [cart] }), /los próximos 110\b/);
  assert.match(open({ over: true }), /ya no se comercia/);
  const fair = [{ city: CITY, kind: FAIR, stage: 1 }];
  said = board({ draft: { fold: "trato" }, events: fair }).card(CITY);
  assert.match(said, /Hay feria/);
  assert.doesNotMatch(said, /<form/);
});
test("Por dónde van aparece en todas las formas de mandar carretas", () => {
  const see = (more, city = CITY) => plain(board(more).card(city));
  const casa = { casas: [house()], fama: known(70) };
  for (const html of [
    see({ draft: { fold: "trato" } }),
    see({ draft: { fold: "trato", give: 0 } }),
    see({ ...casa, draft: { fold: "casa" } }),
    see({ ...casa, draft: { every: 12, fold: "casa" } }),
    see({ arreos: { 8: 10 }, draft: { fold: "arreo", heads: 3 } }, 8),
    see({ carts: 0, draft: { fold: "trato" } }),
  ])
    assert.match(html, /Por dónde/);
});
test("No se manda lo que no hay ni lo que no entra", () => {
  const stop = (amount, more) =>
    board({ draft: { amount, give: 0 }, ...more }).check("comerciar", CITY);
  assert.equal(stop(500), "");
  assert.match(stop(20), /desde 50/);
  assert.match(stop(70.5), /desde 50/);
  assert.match(stop(9500), /Rincón &lt;b&gt; tenés 9000/);
  assert.match(stop(4000), /juntas llevan 3.000/);
  assert.match(stop(500, { shop: 0 }), /no tiene mercado/);
  const [order] = board({ draft: { amount: 300, give: 0 } }).order(
    "comerciar",
    CITY,
  );
  assert.deepEqual(order, {
    amount: 300,
    city: CITY,
    give: 0,
    op: "comerciar",
    paso: undefined,
    town: 1,
  });
  // What was chosen for another city is not what this one lacks.
  const other = board({ draft: { give: 4 } });
  assert.equal(other.order("comerciar", CITY)[0].give, undefined);
  assert.equal(other.check("comerciar", CITY), "Elegí qué das.");
  assert.equal(other.deal(CITY), "Mandar");
  assert.match(
    board({ draft: { amount: 300, give: 0 } }).deal(CITY),
    /^Mandar 300 de alimento por \d+ de /,
  );
});
test("Para abrir una casa hacen falta confianza, mercado y recursos", () => {
  const open = (more) => board({ draft: { fold: "casa" }, ...more }).card(CITY);
  assert.match(plain(open()), /hacen falta 60 puntos de reputación y tenés 10/);
  assert.doesNotMatch(open(), /data-comercio="abrircasa"/);
  const fama = known(70);
  assert.match(plain(open({ fama })), /0 2400 1200 1800 600 Abrir una casa/);
  assert.match(open({ fama, limite: 0 }), /mercado de nivel 3/);
  assert.match(open({ fama, has: 1000 }), /no te alcanza/);
  assert.match(open({ fama, has: 1000 }), /disabled/);
});
test("La casa muestra lo guardado, el envío y lo que cobraron", () => {
  const see = (more, rest) =>
    plain(
      board({
        casas: [house(more)],
        draft: { fold: "casa" },
        fama: known(70),
        ...rest,
      }).card(CITY),
    );
  let said = see({ seen: now - HOUR, took: 900, paid: 100 });
  assert.match(said, /1000 de 6240/);
  assert.match(said, /trajeron 900, después de pagar 100 de impuesto/);
  // An hour of travel is an hour of work.
  assert.match(said, /Traer 1260/);
  assert.match(see({ done: now + 5 * HOUR }), /Abre en 5 h/);
  assert.match(see({ shut: now + 9 * HOUR }), /La ciudad la cierra en 9 h/);
  said = see({ every: 12, next: now + 3 * HOUR, why: "lleno" });
  assert.match(said, /cada 12 horas Salen en 3 h La última vez no entraba/);
  assert.match(see({ stock: 0 }, { far: 60 }), /Esperá a que junte/);
  assert.match(see({}, { over: true }), /Guardado, en cal/);
  assert.doesNotMatch(see({}, { over: true }), /Traer/);
  const at = board({ casas: [house()], draft: { every: 12 } });
  assert.deepEqual(at.order("acopiar", CITY)[0], {
    city: CITY,
    every: 12,
    op: "acopiar",
    paso: undefined,
    town: 1,
  });
  // The rhythms of the usual loads are more than the ones there are here.
  const odd = board({ casas: [house()], draft: { every: 3 } });
  assert.equal(odd.order("acopiar", CITY)[0].every, undefined);
});
test("Cerrar pide confirmación", () => {
  const draft = { fold: "casa" };
  const at = board({ casas: [house()], draft });
  assert.doesNotMatch(at.card(CITY), /data-comercio="cerrarcasa"/);
  assert.equal(at.press({ comercio: "cerrar", city: "3" }), undefined);
  assert.match(at.card(CITY), /Lo que costó no se recupera/);
  assert.deepEqual(at.press({ comercio: "cerrarcasa", city: "3" })[0], {
    city: 3,
    op: "cerrarcasa",
  });
});
test("Solo quien gobierna ve las casas ajenas, y pone el impuesto", () => {
  const casas = [
    { done: 0, faction: 2, id: 8, shut: 0, user: "Facundo <i>" },
    { done: 0, faction: 2, id: 9, shut: now + HOUR, user: "Juana" },
  ];
  const said = board({
    draft: { fold: "gobierno" },
    gobierno: [{ casas, city: CITY, got: 1234, tax: 17 }],
  }).card(CITY);
  assert.match(plain(said), /2 casas de otros caudillos 17 %/);
  assert.match(said, /Facundo &lt;i&gt;/);
  assert.match(plain(said), /juntaste 1234/);
  assert.match(plain(said), /Juana Federales\. Cierra en 1 h/);
  assert.match(said, /value="17" selected/);
  assert.doesNotMatch(said, /Reputación/);
  // Anybody else is told nothing that depends on who rules.
  assert.doesNotMatch(
    plain(board({ fama: known(70), casas: [house()] }).card(CITY)),
    /gobierna|impuesto/,
  );
});
test("Antes de atacar se avisa qué se pierde", () => {
  assert.equal(board().warning(X, Y), "");
  assert.match(board({ fama: known(40) }).warning(X, Y), /perdés 30 de/);
  assert.match(board({ fama: known(12) }).warning(X, Y), /perdés 12 de/);
  const said = board({ fama: known(70), casas: [house()] }).warning(X, Y);
  assert.match(said, /tu casa de comercio en Paraná cierra/);
  const next = [X + 3, Y];
  assert.equal(board({ fama: known(40) }).warning(...next), "");
  assert.match(
    board({ fama: known(40), others: [next] }).warning(...next),
    /muy cerca de Paraná: si lo saqueás, ahí perdés 8/,
  );
  assert.equal(
    board({ fama: known(40), others: [[X + 20, Y]] }).warning(X + 20, Y),
    "",
  );
});
test("El mercado junta las casas, dónde te conocen y qué hay cerca", () => {
  const t = { name: "Rincón", x: X + 5, y: Y };
  let said = plain(board({ limite: 0 }).summary(t));
  assert.match(said, /necesitás un mercado de nivel 3/);
  assert.match(said, /Ciudades cerca de Rincón Paraná/);
  said = plain(
    board({ casas: [house({ every: 6 })], fama: known(70) }).summary(t),
  );
  assert.match(said, /Paraná Cal\. 1000 de 6240 guardados cada 6 h/);
  assert.match(said, /Donde te conocen Paraná De confianza\./);
  assert.match(said, /Otras cerca de Rincón Ciudad/);
});
test("Salta vende mulas, y Potosí compra las que sobran", () => {
  const [SALTA, POTOSI] = [8, 19],
    draft = { fold: "arreo", heads: 3 },
    price = rule(335, MULE, rule(202));
  // Nothing of this in the other cities.
  assert.doesNotMatch(plain(board().card(CITY)), /mulas|caballos/);
  const salta = (more) => board({ arreos: { [SALTA]: 10 }, draft, ...more });
  const card = plain(salta().card(SALTA));
  assert.match(card, new RegExp(`Venden mulas A ${price} de oro.*quedan 10`));
  assert.match(card, new RegExp(`Pagás ${3 * price} de oro`));
  assert.equal(salta().check("arrear", SALTA), "");
  assert.match(salta({ has: 100 }).check("arrear", SALTA), /tenés 100/);
  assert.match(salta({ carts: 200 }).check("arrear", SALTA), /entran 200/);
  assert.match(salta({ arreos: { 8: 2 } }).check("arrear", SALTA), /2 más/);
  assert.match(salta({ shop: 0 }).check("arrear", SALTA), /mercado/);
  assert.deepEqual(salta().order("arrear", SALTA)[0], {
    op: "comerciar",
    animal: MULE,
    city: SALTA,
    count: 3,
    paso: undefined,
    town: 1,
  });
  const potosi = board({ draft: { ...draft, beast: HORSE }, has: 2 });
  assert.match(plain(potosi.card(POTOSI)), /Compran caballos y mulas/);
  assert.match(potosi.check("arrear", POTOSI), /tenés 2 caballos/);
  assert.match(
    plain(board().summary({ x: X, y: Y, name: "R" })),
    /Compra caballos y mulas/,
  );
  assert.match(
    board().headline({
      kind: "comercio",
      stage: "trato",
      place: "Salta",
      gave: [0, 0, 9, 0, 0],
      loot: [0, 0, 0, 0, 0, 0, 3],
    }),
    /Compraste animales en Salta/,
  );
});
test("Los partes cuentan cada cosa", () => {
  const at = board();
  const r = (stage, more) => ({
    kind: "comercio",
    city: CITY,
    place: "Paraná <b>",
    stage,
    ...more,
  });
  const loot = [0, 0, 0, 700, 0];
  for (const one of [
    r("trato", { gave: [1000, 0, 0, 0, 0], loot, more: 6 }),
    r("carga", { loot, paid: 70 }),
    r("nada"),
    r("quieto", { loot }),
    r("casa"),
    r("aviso", { until: now }),
    r("sigue"),
    r("cerrada", { loot }),
    r("perdida", { loot }),
  ]) {
    assert.match(at.headline(one), /Paraná &lt;b&gt;/, one.stage);
    assert(plain(at.detail(one)).length > 10, one.stage);
  }
  assert.match(at.detail(r("trato", { gave: loot, loot, more: 0 })), /ya no/);
  // The loads between towns are told as always.
  const usual = { kind: "comercio", place: "Rincón", loot };
  assert.equal(at.headline(usual), undefined);
  assert.equal(at.detail(usual), "");
});
test("En el camino se sabe a qué van", () => {
  const at = board();
  const cart = (trade) => at.load({ name: "Paraná", para: { trade } });
  assert.equal(cart({ city: CITY }), "Carretas a cambiar en Paraná");
  assert.equal(cart({ city: CITY, hold: 900 }), "Carretas a tu casa de Paraná");
  assert.equal(at.load({ name: "Fortín" }), "");
});

test("Una ciudad cerrada no ofrece cambiar, ni animales, ni abrir una casa", () => {
  const POTOSI = 19,
    fama = { [POTOSI]: [80, 6] };
  const at = (fold, more) =>
    board({
      draft: { fold, give: 0 },
      fama,
      hasDroves: false,
      isShut: true,
      ...more,
    });
  for (const fold of ["trato", "casa", "arreo"]) {
    const html = at(fold).card(POTOSI);
    assert.doesNotMatch(html, /data-form|data-comercio="abrircasa"/, fold);
    assert.match(plain(html), /Cerrada en estos años/);
  }
  assert.match(at("trato").check("comerciar", POTOSI), /no comercia/);
  // Whoever had a house there keeps what it gathers.
  const mine = at("casa", {
    casas: [house({ city: POTOSI, every: 4, why: "cerrada" })],
  });
  const text = plain(mine.card(POTOSI));
  assert.match(text, /esperan a que abra.*Cancelar.*lo guardado te espera/);
  assert.match(mine.check("acopiar", POTOSI), /no comercia/);
  // Open again, all of it is there.
  const open = at("arreo", { hasDroves: true, isShut: false });
  assert.match(open.card(POTOSI), /data-form="arrear"/);
  const none = at("arreo", { isShut: false });
  assert.doesNotMatch(none.card(POTOSI), /data-form="arrear"|Compran/);
});

test("La casa que queda en una metrópoli no cuenta para abrir otras", () => {
  const gifts = [5, 7, 8].map((city, id) => house({ city, gift: true, id }));
  const draft = { fold: "casa" };
  const { card, summary } = board({ casas: gifts, draft, fama: known(80) });
  const offer = card(CITY);
  assert.match(offer, /data-comercio="abrircasa" data-city="3" >/);
  assert.ok(
    plain(offer).includes(
      [0, 1, 2, 3, 4].map((r) => rule(213, 1, r)).join(" "),
    ),
  );
  const t = { id: 1, levels: [], name: "Rincón", x: X, y: Y };
  assert.match(
    plain(summary(t)),
    /Podés abrir 1 casa donde.*metrópoli no cuenta/,
  );
});

test("Cerca de una ciudad que ayuda a vender, los animales también valen más", () => {
  const POTOSI = 19,
    fama = { [POTOSI]: [50, 6] };
  const draft = { beast: MULE, fold: "arreo", heads: 10 };
  const text = (extra) => plain(board({ draft, extra, fama }).card(POTOSI));
  const usual = rule(336, MULE, 50);
  assert.match(text(0), new RegExp(`Te pagan ${usual * 10} de oro`));
  assert.match(
    text(0.15),
    new RegExp(`Te pagan ${Math.floor(usual * 11.5 + 1e-6)} de oro`),
  );
});
test("Al cambiar la hora del acopio sigue elegida la escolta de la casa", () => {
  const draft = { fold: "casa", every: 12 };
  const panel = board({
    casas: [house({ every: 6, escolta: [2, 0, 1] })],
    draft,
    fama: known(70),
  });
  assert.match(plain(panel.card(CITY)), /Escolta programada de 3/);
  assert.deepEqual(
    [draft.acopiar_0, draft.acopiar_1, draft.acopiar_2],
    [2, 0, 1],
  );
  draft.acopiar_2 = 0;
  panel.card(CITY);
  assert.equal(draft.acopiar_2, 0);
});
