// The panel of the score: what it says, in what order and for whom.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { rulebook } from "../src/game.js";
import {
  calendar,
  lasting,
  places,
  scoreboard,
  scoreSheet,
} from "../src/marcador.js";

const rule = rulebook(
  new WebAssembly.Module(readFileSync("../reglas/engine.wasm")),
);
const faction = (faction, points, cities, daily) => ({
  faction,
  points,
  cities,
  daily,
});
const board = {
  facciones: [
    faction(3, 1240, 6, 17),
    faction(0, 980, 4, 12),
    faction(2, 980, 3, 7),
    faction(1, 0, 0, 0),
    faction(4, 0, 0, 0),
  ],
  caudillos: [
    { faction: 3, points: 700, user: "Facundo" },
    { faction: 0, points: 512, user: "<b>Ana" },
  ],
};
const banner = (n) => `<svg data-n="${n}"></svg>`;
const me = { banner, mine: 3, user: "Facundo" };
const sheet = (day, pace = 1, seen = board) =>
  scoreSheet(seen, { day, pace, rule }, me);

test("The table shows every faction in its place and marks mine", () => {
  const html = sheet(40),
    rows = html
      .match(/<tbody>.*<\/tbody>/)[0]
      .split("</tr>")
      .slice(0, 5);
  assert.deepEqual(places(board.facciones), [1, 2, 2, 4, 4]);
  assert.match(
    rows[0],
    /class="mine".*Federales del Litoral.*1\.240.*>6<.*\+17/,
  );
  assert.match(rows[0], /Tu facción/);
  assert.equal(html.split("Tu facción").length, 2);
  assert.match(rows[2], /<td>2<\/td>.*Federales bonaerenses/);
  assert.match(rows[4], /<td>4<\/td>.*<td>0<\/td><\/tr>|<td>0<\/td>$/);
  // Names come from people.
  assert(!html.includes("<b>Ana"));
  assert.match(html, /<li class="mine">.*Facundo/);
});
test("It says how long is left and how points add up", () => {
  assert.match(sheet(40), /Caseros empieza en<\/dt><dd>47 días/);
  assert.match(sheet(40), /termina en<\/dt><dd>50 días/);
  assert.match(sheet(40), /de 1 a 5 puntos por día/);
  assert.match(sheet(40), /Los últimos 3 días, desde Caseros, valen el triple/);
  assert.match(sheet(88), /Ya empezó/);
  assert.match(sheet(88), /termina en<\/dt><dd>2 días/);
  assert.match(sheet(90), /La temporada terminó/);
  assert(!sheet(300).includes("termina en"));
  const next = scoreSheet(
    board,
    { day: 91, next: Date.UTC(2027, 3, 4, 12), pace: 1, rule },
    me,
  );
  assert.match(next, /La próxima temporada empieza el .* de abril/);
  assert.match(next, /un recuerdo de esta partida/);
  const nobody = { ...board, caudillos: [] };
  assert.match(sheet(1, 1, nobody), /Todavía nadie sumó/);
});
test("A hurried world counts in real days", () => {
  const { caseros, end, most } = calendar({ day: 80, pace: 2, rule });
  assert.deepEqual([caseros, end, most], [3.5, 5, 10]);
  assert.match(sheet(80, 2), /3 días y 12 horas/);
  assert.match(sheet(80, 2), /\+34/);
  assert.match(sheet(80, 2), /Los últimos 1,5 días/);
});
test("Time is told without false precision", () => {
  assert.equal(lasting(0.01), "menos de una hora");
  assert.equal(lasting(1 / 24), "1 hora");
  assert.equal(lasting(1), "1 día");
  assert.equal(lasting(2.5), "2 días y 12 horas");
  assert.equal(lasting(46.7), "46 días");
});
test("What arrives late does not write over another panel", async (t) => {
  const line = { isConnected: true, querySelector: () => null, innerHTML: "" };
  const dialog = { lastElementChild: line, contains: () => true };
  globalThis.document = { querySelector: () => dialog };
  t.after(() => delete globalThis.document);
  let answer = () => Promise.resolve(board);
  const opened = [];
  const table = scoreboard({
    ask: () => answer(),
    banner,
    era: () => ({ day: 40, pace: 1, rule }),
    me: () => me,
    modal: (title) => opened.push(title),
  });
  await table.open();
  assert.deepEqual(opened, ["Marcador"]);
  assert.match(line.innerHTML, /Litoral/);
  answer = () => Promise.reject(new Error("Sin conexión."));
  await table.open();
  assert.equal(line.innerHTML, "<p>Sin conexión.</p>");
  line.innerHTML = "";
  line.isConnected = false;
  await table.open();
  assert.equal(line.innerHTML, "");
});
test("It tells what helps my faction, without saying which cities", () => {
  const own = (more) =>
    scoreSheet(board, { day: 40, pace: 1, rule }, { ...me, ...more });
  const html = own({ boosts: [0.05, 0, 0.125, 0, 0, 0.1] });
  assert.match(html, /<b>\+5 %<\/b> de alimento/);
  assert.match(html, /<b>\+12,5 %<\/b> de oro/);
  assert.match(html, /<b>\+10 %<\/b> más rápido al marchar/);
  assert(!html.includes("de madera") && !html.includes("de piedra"));
  assert.match(html, /De siempre: /);
  // And it says what it is worth today, not what it was worth before.
  const hits = 100 * (rule(686, 9) - 1);
  assert.match(
    own({ mine: 0, boosts: [0] }),
    new RegExp(`caballería con un ${Math.round(hits)} % más de ataque`),
  );
  assert.match(own({ boosts: [0, 0, 0, 0, 0, 0] }), /cada una le suma algo/);
  // Whoever has no faction yet sees only the score.
  assert(!own({ mine: undefined, boosts: [1] }).includes("Las ventajas"));
});
