import { test } from "node:test";
import assert from "node:assert/strict";
import { suspectsPage } from "../src/sospechas.js";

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

test("Un caso se entiende sin saber cómo se llaman las señales", () => {
  const html = suspectsPage({ cases: [one], on: true });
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
  assert.match(suspectsPage({ cases: [], on: false }), /está apagado/);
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
