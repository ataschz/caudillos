import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import { MULE } from "../src/establo.js";
import { OPENS } from "../src/mercado.js";
import { fewer, outfit, provisions } from "../src/provisiones.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const sum = (list) => list.reduce((a, b) => a + b, 0);
const HOUR = 3600;
const plain = (html) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ ([.,])/g, "$1")
    .trim();
/** The panels for whoever has already read how it works, unless told. */
function panels({
  draft = {},
  kept = { read: "1" },
  market = 0,
  now = 0,
  pace = 1,
  slow = 1,
} = {}) {
  return provisions({
    draft,
    fmt: (n) => String(Math.floor(n)),
    has: (t) => t.food,
    market: () => market,
    now: () => now,
    pace: () => pace,
    plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
    rule,
    safe: (s) => s.replaceAll("<", "&lt;"),
    slow: () => slow,
    span: (s) => `${Math.round(s / 60)} min`,
    store: () => ({
      getItem: () => kept.read ?? null,
      setItem: (_, v) => (kept.read = v),
    }),
    tile: (name) => `[${name}]`,
  });
}
const town = (food, mules) => ({
  food,
  herd: { mules },
  id: 1,
  name: "La <Aguada>",
});
const army = (...troops) => ({ all: troops, troops });

test("Cerca van con lo puesto y nada los frena", () => {
  const { html, stop } = panels().pack(town(0, 0), army(10, 0, 0), HOUR / 2);
  assert.equal(stop, false);
  assert.match(plain(html), /Hasta acá van con lo puesto/);
  assert.match(plain(html), /viene uno por cada soldado que pierdas/);
  assert.doesNotMatch(html, /\[mula\]|faltan/);
});

test("Cerca, los cañones igual necesitan sus mulas", () => {
  const going = { all: [10, 0, 0, 0, 2], troops: [10, 0, 0] };
  const { html, stop } = panels().pack(town(0, 5), going, HOUR / 2);
  assert.equal(stop, true);
  assert.match(plain(html), /No hace falta comida.*8 mulas Tenés 5/);
  assert.match(plain(html), /faltan 3 mulas.*Podés llevar menos cañones/);
  assert.equal(panels().pack(town(0, 8), going, HOUR / 2).stop, false);
});

test("Lejos dice cuánta comida y cuántas mulas, y lo que hay", () => {
  const { food, mules, extra, people } = outfit(rule, [40, 0, 8], 6, false);
  const { html, stop } = panels().pack(
    town(5000, 30),
    army(40, 0, 8),
    3 * HOUR,
  );
  assert.equal(stop, false);
  const text = plain(html);
  assert.ok(text.includes(`${food} de alimento Tenés 5000`), text);
  assert.ok(text.includes(`${mules} mulas Tenés 30`), text);
  assert.ok(text.includes("360 min de ida y vuelta"), text);
  assert.ok(
    text.includes(
      `Con lo justo vuelven los tuyos. Con ${extra} de alimento más podés traer hasta ${people} personas que se rindan.`,
    ),
    text,
  );
});

test("Con barro llevan comida para una ida más larga y la vuelta de siempre", () => {
  const { html } = panels({ slow: 1.1 }).pack(
    town(5000, 30),
    army(40, 0, 8),
    3 * HOUR * 1.1,
  );
  const { food } = outfit(rule, [40, 0, 8], 6.3, false);
  const text = plain(html);
  assert.ok(food > outfit(rule, [40, 0, 8], 6, false).food);
  assert.ok(text.includes(`${food} de alimento`), text);
  assert.ok(text.includes("378 min de ida y vuelta"), text);
});

test("Llevar de más suma justo lo que se anunció", () => {
  const less = outfit(rule, [40, 0, 0], 6, false),
    more = outfit(rule, [40, 0, 0], 6, true);
  assert.equal(more.food, less.food + less.extra);
  const { html } = panels({ draft: { demas: true } }).pack(
    town(5000, 30),
    army(40, 0, 0),
    3 * HOUR,
  );
  assert.match(html, /checked/);
  assert.ok(plain(html).includes(`${more.food} de alimento`));
});

test("Si faltan mulas ofrece mandar menos o criar", () => {
  const all = [40, 10, 0],
    hours = 8,
    { food, mules } = outfit(rule, all, hours, false);
  const { html, stop } = panels().pack(
    town(5000, 3),
    army(...all),
    (hours / 2) * HOUR,
  );
  assert.equal(stop, true);
  assert.ok(
    plain(html).includes(`Te faltan ${mules - 3} mulas en La &lt;Aguada>`),
    html,
  );
  assert.match(html, /data-site="32"/);
  const some = html
    .match(/data-fit="([\d,]+)"/)[1]
    .split(",")
    .map(Number);
  const less = outfit(rule, some, hours, false);
  assert.ok(less.mules <= 3 && less.food < food && sum(some) > 0);
  // One more of them would already be too many.
  const next = fewer(rule, {
    chosen: all,
    hours,
    more: false,
    party: [0, 0, 0],
    stock: { food: 5000, mules: less.mules + 1 },
  });
  assert.ok(sum(next) > sum(some));
});

test("Si faltan mulas dice dónde se compran, según el mercado que haya", () => {
  const see = (market) =>
    panels({ market }).pack(town(5000, 3), army(40, 10, 0), 4 * HOUR).html;
  assert.match(plain(see(0)), /Con un mercado también las podés comprar/);
  assert.doesNotMatch(see(0), /data-muleteer/);
  assert.match(plain(see(1)), /se compran con oro: en Salta\. .*Comprar mulas/);
  assert.match(plain(see(OPENS)), /en Salta, o a otro caudillo en Tratos/);
  const fed = panels({ market: 3 }).pack(
    town(60, 50),
    army(30, 0, 0),
    4 * HOUR,
  );
  assert.doesNotMatch(fed.html, /comprar|data-muleteer/i);
  // Salta is the one that sells them, for the rules too.
  assert.equal(rule(333, 8), MULE);
});

test("Si falta comida no manda a criar mulas, y si no hay nada no ofrece a nadie", () => {
  const { html, stop } = panels().pack(town(60, 50), army(30, 0, 0), 4 * HOUR);
  assert.equal(stop, true);
  assert.match(plain(html), /Te faltan \d+ de alimento en/);
  assert.doesNotMatch(html, /data-site/);
  const none = panels().pack(town(0, 0), army(30, 0, 0), 4 * HOUR);
  assert.doesNotMatch(none.html, /data-fit/);
  assert.match(plain(none.html), /no pueden ir tan lejos/);
});

test("La partida del caudillo va igual, y también come", () => {
  const some = fewer(rule, {
    chosen: [20, 0, 0],
    hours: 8,
    more: false,
    party: [6, 0, 0],
    stock: { food: 5000, mules: 3 },
  });
  assert.ok(outfit(rule, [some[0] + 6, 0, 0], 8, false).mules <= 3);
  assert.ok(outfit(rule, [some[0] + 7, 0, 0], 8, false).mules >= 3);
});

test("En el mundo rápido el mismo camino lleva la misma comida", () => {
  const slow = panels().pack(town(5000, 30), army(40, 0, 0), 4 * HOUR);
  const fast = panels({ pace: 2 }).pack(
    town(5000, 30),
    army(40, 0, 0),
    2 * HOUR,
  );
  const said = (html) => html.match(/(\d+) de alimento/)[1];
  assert.equal(said(slow.html), said(fast.html));
});

test("La primera vez lo explica solo, y después se puede volver a abrir", () => {
  const draft = {},
    kept = {},
    larder = panels({ draft, kept });
  const see = () => larder.pack(town(9, 9), army(5, 0, 0), HOUR / 2).html;
  assert.match(see(), /Entendido/);
  larder.press(false);
  assert.equal(kept.read, "1");
  assert.doesNotMatch(see(), /Entendido/);
  assert.match(see(), /data-lesson="1"/);
  larder.press(true);
  assert.match(see(), /Entendido/);
});

test("En camino se ve cuánta comida queda y para cuánto", () => {
  const larder = panels({ now: 2 * HOUR * 1000 });
  const march = { depart: 0, viveres: { each: 50, food: 400, mules: 5 } };
  assert.equal(
    plain(larder.line(march)),
    "Les quedan 300 de alimento, para 360 min de viaje",
  );
  march.viveres.guests = 8;
  assert.match(larder.line(march), /Vienen con ellos 8 personas/);
  assert.equal(larder.line({ depart: 0 }), "");
});

test("El parte cuenta quién se sumó, a quién soltaron y lo que sobró", () => {
  const { detail, headline } = panels();
  assert.equal(
    plain(detail({ guests: 8, yielded: 13, surplus: 120.4 })),
    "Se sumaron 8 de los vencidos. Van a vivir a tu pueblo. A otros 5 los soltaron: no había comida para la vuelta. Van a sobrar 120 de alimento, que vuelven al galpón.",
  );
  assert.equal(
    plain(detail({ guests: 0, yielded: 1 })),
    "A uno que se rindió lo soltaron: no había comida para la vuelta.",
  );
  assert.equal(
    plain(detail({ dropped: { food: 200, mules: 3 } })),
    "Dejaron atrás 200 de alimento y 3 mulas. Ahora es tuyo.",
  );
  assert.equal(detail({ kind: "batalla" }), "");
  assert.match(
    headline({ kind: "sinviveres", place: "<b>" }),
    /llegar a &lt;b>/,
  );
});
