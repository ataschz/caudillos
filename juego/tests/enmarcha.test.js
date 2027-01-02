import { test } from "node:test";
import assert from "node:assert/strict";
import { agenda, running, standing, tripName } from "../src/enmarcha.js";

const NOW = 100_000;
const town = (id, name, more) => ({
  id,
  name,
  jobs: [],
  levels: [3, 4, 4, 4, 4, 4, 4, 4],
  ...more,
});
const job = (id, kind, what, more) => ({
  id,
  kind,
  what,
  qty: 1,
  start: NOW - 1000,
  each: 1000,
  done: NOW + 1000 * id,
  ...more,
});
const world = (more) => ({ marches: [], towns: [], ...more });
/** The window, with the drawing of the board in plain text. */
const desk = (state) =>
  agenda({
    attempt: (task) => task(),
    clockTag: (t) => `[${t - NOW}]`,
    day: (t) => `(${t - NOW})`,
    faceOf: () => "cara",
    icons: { wait: "", work: "" },
    making: (t, j) => ["", `${j.kind} ${j.what} x${j.qty}`],
    market: 9,
    now: () => NOW,
    plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
    safe: (text) => String(text).replace(/</g, "&lt;"),
    siteOf: (j) => (j.kind === "obra" ? j.what : 7),
    soldiers: () => ["lancero", "lanceros"],
    state: () => state,
    tile: () => "",
    titleOf: (t, what) => `Lugar ${what}`,
    traffic: () => "<section>caminos</section>",
    workTag: (t) => `[${t - NOW}]`,
  });

test("Cada cosa en marcha dice qué es, en qué pueblo y cuánto falta", () => {
  const state = world({
    registro: [],
    towns: [
      town(1, "Posta", {
        jobs: [
          job(1, "obra", 2),
          job(3, "tropa", 2, { qty: 4, done: NOW + 500 }),
        ],
        espera: { what: 6, why: "" },
      }),
      town(2, "<b>Tala", { jobs: [job(2, "mejora", 0)] }),
    ],
  });
  const html = desk(state).sheet();
  assert.match(
    html,
    /data-town="1" data-place="2">.*obra 2 x1, nivel 5<small><b>Posta<\/b><\/small>.*\[1000\]/,
  );
  assert.match(
    html,
    /data-town="2" data-place="7">.*mejora 0 x1<small><b>&lt;b>Tala<\/b><\/small><\/span>\[2000\]/,
  );
  // Of several, when the next one is ready and when all of them are.
  assert.match(
    html,
    /tropa 2 x4.*Posta.*sale en \[500\]<\/small><\/span>\[3500\]/,
  );
  assert.match(
    html,
    /Lugar 6, nivel 5<small><b>Posta.*En espera: empieza sola/,
  );
  assert.match(html, /caminos/);
  assert.equal(running(state), 4);
});
test("Lo que espera su turno lo dice, y las dos cuadrillas no se esperan", () => {
  const t = town(1, "Posta", {
    jobs: [
      job(1, "obra", 2),
      job(2, "obra", 3),
      job(3, "obra", 2),
      job(4, "tropa", 2),
      job(5, "tropa", 3),
    ],
  });
  const { line, sheet } = desk(world({ registro: [], towns: [t] }));
  const html = sheet();
  assert.equal(html.match(/Arranca cuando termine/g).length, 1);
  assert.match(html, /obra 2 x1, nivel 6/);
  // The barracks shows only what it is making.
  const own = line(t, ["tropa"]);
  assert.equal(own.match(/class="line"/g).length, 2);
  assert.match(own, /tropa 3 x1<small>En cola/);
  assert.doesNotMatch(own, /tropa 2 x1<small>En cola|obra/);
  assert.equal(line(t, ["pieza"]), "");
});
test("El registro cuenta cuándo empezó y cuándo terminó cada cosa", () => {
  const entry = { group: "work", place: "Posta", type: "obra", name: "Chacra" };
  const state = world({
    marches: [{ id: 9 }],
    towns: [town(1, "Posta", { jobs: [job(2, "obra", 1)] })],
    registro: [
      {
        ...entry,
        id: 9,
        group: "march",
        type: "refuerzo",
        to: "Tala",
        start: NOW - 5,
      },
      { ...entry, id: 4, level: 9, start: NOW + 50 },
      { ...entry, id: 2, level: 6, start: NOW - 10 },
      {
        ...entry,
        id: 3,
        type: "tropa",
        what: 2,
        qty: 5,
        start: NOW - 90,
        end: NOW - 20,
      },
      { ...entry, id: 1, level: 5, start: NOW - 80, end: NOW - 10 },
      { ...entry, id: 7, type: "tropa", what: 2, end: NOW - 70 },
    ],
  });
  const html = desk(state).sheet().split("Registro")[1];
  assert.match(
    html,
    /Chacra, nivel 5<small><b>Posta<\/b><\/small><small>Empezó: \(-80\)\. Terminó: \(-10\)/,
  );
  assert.match(html, /Chacra, nivel 6.*?Empezó: \(-10\)\. Sigue en marcha/);
  assert.match(html, /5 lanceros.*?Empezó: \(-90\)\. Terminó: \(-20\)/);
  assert.match(html, /Tropa a Tala.*?Salió: \(-5\)\. Sigue en marcha/);
  // From before the log, when it is not known how many they were.
  assert.match(
    html,
    /<span>Lanceros<small><b>Posta<\/b><\/small><small>Terminó: \(-70\)/,
  );
  // What has not begun is only in the queue.
  assert.doesNotMatch(html, /nivel 9/);
  assert.ok(html.indexOf("nivel 5") < html.indexOf("5 lanceros"));
});
test("Lo que se cortó no figura como terminado", () => {
  const state = world({ towns: [town(1, "Posta")] });
  const seen = (more) =>
    standing({ id: 1, group: "work", start: NOW - 9, ...more }, state, NOW);
  assert.equal(seen({}), "cortado");
  assert.equal(seen({ end: NOW, cut: true }), "cortado");
  assert.equal(seen({ end: NOW }), "terminado");
  assert.equal(seen({ start: NOW + 9 }), "espera");
  // A march and a work may have the same number.
  const roads = world({ marches: [{ id: 1 }] });
  assert.equal(
    standing({ id: 1, group: "work", start: 0 }, roads, NOW),
    "cortado",
  );
  assert.equal(
    standing({ id: 1, group: "march", start: 0 }, roads, NOW),
    "marcha",
  );
});
test("Cada viaje tiene su nombre, también a donde nadie le puso uno", () => {
  assert.equal(
    tripName({ type: "vuelta", to: "Posta", troops: [1] }),
    "Tropa de vuelta a Posta",
  );
  assert.equal(tripName({ type: "vuelta", to: "Posta" }), "De vuelta a Posta");
  assert.equal(tripName({ type: "ataque", to: "" }), "Ataque a un campamento");
  assert.equal(
    tripName({ type: "puesto", to: "El Paso" }),
    "A levantar El Paso",
  );
});
test("Sin nada en marcha lo dice, y el registro avisa si no llegó", () => {
  const html = desk(world({ towns: [town(1, "Posta")] })).sheet();
  assert.match(html, /No hay nada en marcha|caminos/);
  assert.match(html, /Buscando el registro/);
});
