import { test } from "node:test";
import assert from "node:assert/strict";
import { suspectsPage } from "../src/sospechas.js";

const none = { alerts: [], bans: [], lengths: [1, 3, 7, 14, 30], limit: 5 };
const one = {
  name: "robot",
  caudillo: "<img src=x> Paz",
  score: 72,
  state: "cola",
  opened: 0,
  last: 0,
  orders: 300,
  days: 7,
  proofs: [
    {
      signal: "regular",
      family: "ritmo",
      n: 16,
      points: 35,
      first: 0,
      last: 0,
      sample: [[1000, "tranquera"]],
    },
    {
      signal: "sinentrada",
      family: "interfaz",
      n: 20,
      points: 40,
      first: 0,
      last: 0,
      sample: [
        [1000, "tranquera"],
        [2000, "inventada"],
      ],
    },
  ],
  ties: [{ kind: "equipo", name: "hermana" }],
  verdicts: [],
};

test("Un pacto entre cuentas que comparten se ve primero, con lo que pagó", () => {
  const person = (name) => ({ joined: 0, minutes: 1, name, orders: 1 });
  const html = suspectsPage({
    ...none,
    cases: [],
    on: true,
    together: [
      { kind: "red", people: [person("ana"), person("eva")] },
      {
        kind: "red",
        pacts: [
          {
            between: ["<b>uno", "dos"],
            since: 0,
            tribute: { payer: "dos", share: 0.3, took: 4200 },
          },
          { between: ["dos", "tres"], siege: 900, since: 0 },
        ],
        people: [person("<b>uno"), person("dos")],
      },
    ],
  });
  assert.match(html, /2 grupos, 1 con un pacto o un trato adentro/);
  assert.match(html, /dos paga el 30 % de su producción: 4\.200 recursos/);
  assert.match(html, /Trato de un sitio entre dos y tres/);
  assert.match(html, /Pagos de una vez: 900 recursos/);
  assert.ok(!html.includes("<b>uno"));
  assert.ok(html.indexOf("Pacto entre") < html.indexOf(">ana<"));
});

test("Un pacto sin mirar se cuenta arriba, y mirado queda aparte", () => {
  const pacts = [
    {
      id: 7,
      at: 0,
      last: 0,
      since: 0,
      between: ["<b>uno", "dos"],
      device: true,
      pact: true,
      world: "Mundo 1",
      decided: null,
    },
    {
      id: 8,
      at: 0,
      last: 0,
      since: 0,
      between: ["tres", "cuatro"],
      device: false,
      pact: false,
      tribute: { payer: "tres", share: 0.2, took: 1500 },
      decided: 5,
      staff: "ana",
      note: "Son <i>hermanos",
    },
  ];
  const html = suspectsPage({ ...none, cases: [], on: true, pacts });
  const [open, rest] = html.split("Pactos ya mirados: 1");
  assert.match(open, /Juego limpio <b>1<\/b>/);
  assert.match(open, /data-pact="7"[^]*Comparten equipo, en Mundo 1/);
  assert.match(open, /no reciben ningún aviso/);
  assert.match(rest, /Tributo entre tres y cuatro/);
  assert.match(rest, /tres paga el 20 % de su producción: 1\.500 recursos/);
  assert.match(rest, /Lo miró <b>ana<\/b>[^]*Son &lt;i&gt;hermanos/);
  assert.equal(html.match(/data-looked/g).length, 1);
  assert.ok(!html.includes("<b>uno"));
  // Somebody who has nothing to look at is told nothing of pacts.
  assert.ok(!/Pactos/.test(suspectsPage({ ...none, cases: [], on: true })));
});

test("Un caso se entiende sin saber cómo se llaman las señales", () => {
  const html = suspectsPage({ ...none, cases: [one], on: true });
  assert.ok(!/<img/.test(html));
  assert.match(html, /Espera siempre lo mismo/);
  assert.match(html, /sin que nadie toque nada/);
  assert.match(html, /Comparte equipo con hermana/);
  assert.match(html, /no es una falta/);
  assert.equal(html.match(/Recibir o no tropa/g).length, 1);
  assert.match(html, /inventada/);
  assert.match(html, /data-verdict="programa"/);
  assert.match(html, /data-verdict="persona"/);
});

test("Lo resuelto queda aparte, con quién lo decidió, y se puede cambiar", () => {
  const verdicts = [
    { verdict: "programa", note: "No <b>duerme", staff: "ana", at: 0 },
  ];
  const html = suspectsPage({
    ...none,
    cases: [{ ...one, state: "confirmado", verdicts }],
    on: true,
  });
  assert.match(html, /No hay nadie para revisar/);
  assert.match(html, /Ya revisados: 1/);
  assert.match(html, /dijo ana/);
  assert.match(html, /No &lt;b&gt;duerme/);
  assert.ok(!/data-verdict="programa"/.test(html));
  assert.match(html, /data-verdict="persona"/);
});

test("Dice si el registro está apagado", () => {
  assert.match(suspectsPage({ ...none, cases: [], on: false }), /está apagado/);
});

const alert = {
  id: 4,
  name: "robot",
  at: 0,
  score: 88,
  signs: { webdriver: 30 },
  state: "abierta",
  seen: null,
  said: null,
  staff: null,
};
const ban = {
  id: 9,
  name: "robot",
  reason: "Un programa",
  days: 3,
  started: 0,
  until: 1,
  staff: "ana",
  active: 1,
};

test("Quien llegó al límite se destaca, con la duración que le toca", () => {
  const html = suspectsPage({
    ...none,
    alerts: [1, 2, 3, 4, 5].map((id) => ({ ...alert, id })),
    bans: [{ ...ban, active: 0 }],
    cases: [one],
    on: true,
  });
  assert.match(html, /Llegó al límite/);
  assert.match(html, /data-who="robot"/);
  assert.match(html, /<option value="7" selected>/);
  assert.match(html, /Alertas mandadas: 5/);
  assert.match(html, /Suspender otra cuenta/);
});

test("Lo que espera una respuesta va primero, y lo que escribió no es HTML", () => {
  const html = suspectsPage({
    ...none,
    alerts: [{ ...alert, state: "disputa", said: "<img src=x>" }],
    bans: [{ ...ban, appeal: "<img src=y>", appealed: 1 }],
    cases: [one],
    on: true,
  });
  assert.ok(!/<img/.test(html));
  assert.match(html, /<h3>Juego limpio <b>3<\/b>/);
  assert.ok(
    html.indexOf("Esperan una respuesta") < html.indexOf("data-suspect"),
  );
  for (const act of ["mantener", "desestimar", "levantar", "rechazar"])
    assert.match(html, new RegExp(`data-punish="${act}"`));
  // Somebody who is already out is not thrown out again.
  assert.match(html, /Suspendida ahora/);
  assert.ok(!/data-who="robot"/.test(html));
});

test("Las cuentas que comparten se ven aunque no tengan un caso", () => {
  const people = ["hermana", "<i>hermano"].map((name) => ({
    name,
    caudillo: name === "hermana" ? "Ana Paz" : null,
    faction: name === "hermana" ? 1 : null,
    joined: 0,
    minutes: 90,
    orders: 12,
  }));
  const html = suspectsPage({
    cases: [],
    on: true,
    together: [{ kind: "red", people }],
  });
  assert.match(html, /La misma red: 1 grupo/);
  assert.ok(!/El mismo equipo/.test(html));
  assert.match(html, /Liga del Interior/);
  assert.match(html, /sin caudillo/);
  assert.match(html, /no es una falta/);
  assert.ok(!/<i>hermano/.test(html));
  assert.ok(!/comparten/.test(suspectsPage({ cases: [], on: true })));
});

test("Se ve entre quiénes van y vienen los pueblos", () => {
  const towns = [
    { at: 1, name: "<i>Talas", winner: "ana" },
    { at: 2, name: "<i>Talas", winner: "beto" },
  ];
  const html = suspectsPage({
    cases: [],
    on: true,
    traded: [{ between: ["ana", "beto"], towns }],
  });
  assert.match(html, /Pueblos que van y vienen/);
  assert.match(html, /ana y beto/);
  assert.ok(!/<i>Talas/.test(html));
  assert.ok(!/van y vienen/.test(suspectsPage({ cases: [], on: true })));
});

test("Quien le dejó a otro todo lo que se puede en un día se lee aparte", () => {
  const html = suspectsPage({
    ...none,
    cases: [],
    on: true,
    tolled: [
      { days: [{ at: 0, n: 1500 }], owner: "<b>uno", payer: "dos" },
      { days: [{ at: 0, n: 2100 }], owner: "tres", payer: "dos" },
    ],
  });
  assert.match(html, /Peajes que llegan al tope/);
  assert.match(html, /<b>dos<\/b> le pagó a <b>tres<\/b>/);
  assert.match(html, /2\.100 recursos/);
  assert.ok(!html.includes("<b><b>uno"));
  // An older server says nothing about it.
  const old = suspectsPage({ ...none, cases: [], on: true });
  assert.ok(!old.includes("Peajes que llegan"));
});
