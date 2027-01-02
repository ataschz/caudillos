import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import { life, manned, mines } from "../src/minas.js";
const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const DAY = 86400000;
const town = (wear = 0, idle = false) => ({
  at: 0,
  levels: [5, 4, 4, 1, 1],
  minas: { 3: [wear, 0, idle], 4: [wear, 0] },
  x: 30,
  y: 50,
});
const panel = mines({
  rule: () => rule,
  now: () => 0,
  pace: () => 1,
  fmt: String,
  safe: String,
});
test("Cada mejora mantiene el desgaste, levanta el piso y aumenta la producción", () => {
  for (const n of [3, 4])
    for (const wear of [0, 0.5, 1]) {
      const t = town(wear);
      let previous = 0;
      for (let l = 1; l <= 10; l++) {
        t.levels[n] = l;
        const { floor, share, left } = life(rule, t, n, 0);
        assert.equal(floor, (20 + 3 * (l - 1)) / 100);
        assert.ok(
          Math.abs(
            left - (1 - wear) * rule(397, t.x, t.y, n) * 1.1 ** (l - 1),
          ) < 1e-8,
        );
        const amount = share * rule(3, n - 1, l);
        assert.ok(amount > previous);
        previous = amount;
      }
    }
});
test("Pampa, sierra y mundo rápido cambian el ritmo, el descanso tiene tope", () => {
  const t = town();
  const model = (op, ...args) => (op === 397 ? 70 : rule(op, ...args));
  const hills = (op, ...args) => (op === 397 ? 140 : rule(op, ...args));
  assert.equal(life(model, t, 3, 35 * DAY).share, 0.6);
  assert.equal(life(hills, t, 3, 70 * DAY).share, 0.6);
  assert.equal(life(model, t, 3, 17.5 * DAY, 2).share, 0.6);
  assert.equal(life(rule, town(1, true), 3, 15 * DAY, 2).share, 1);
  assert.equal(life(rule, town(1, true), 3, 45 * DAY).share, 1);
  assert.deepEqual(manned(town(1, true)), [5, 4, 4, 0, 1]);
  assert.deepEqual(manned(town(1)), t.levels);
});
test("En un mundo más rápido el panel dice lo que entra por hora del reloj", () => {
  const fast = mines({
    fmt: String,
    now: () => 0,
    pace: () => 2,
    rule: () => rule,
    safe: String,
  });
  const gives = (l) => rule(3, 2, l),
    said = (html) => Number(/(\d+) por hora/.exec(html)[1]);
  const on = (from) => [
    said(from.panel(town(), 3, 2, gives)),
    said(from.step(town(), 3, 2, { days: 0, gives })),
  ];
  const slow = on(panel);
  assert.ok(slow.every((n) => n > 0));
  assert.deepEqual(
    on(fast).map((n, i) => Math.abs(n - 2 * slow[i]) <= 1),
    [true, true],
  );
});
test("Panel, mejora y partes distinguen rendimiento, pausa y piso", () => {
  const gives = (l) => rule(3, 2, l);
  const html = panel.panel(town(0.5), 3, 2, gives);
  assert.match(html, /progress/);
  assert.match(html, /60 %/);
  assert.match(html, /42 por hora/);
  assert.match(html, /Dejar descansar/);
  assert.match(
    panel.step(town(1), 3, 2, { days: 1, gives }),
    /23 %.*23 por hora.*23 %/,
  );
  const paused = panel.panel(town(0.5, true), 3, 2, gives);
  assert.match(paused, /0 por hora/);
  assert.match(paused, /Volver a trabajar/);
  assert.match(paused, /15 días/);
  for (const kind of [0, 1, 4])
    assert.equal(panel.panel(town(), 1, kind, gives), "");
  for (const stage of [1, 2]) {
    const r = {
      kind: "mina",
      stage,
      places: [3],
      works: [3],
      place: "Posta",
      yields: [stage === 1 ? 50 : 20],
    };
    assert.match(panel.detail(r), stage === 1 ? /50 %/ : /20 %/);
    assert.match(panel.headline(r), /Posta/);
  }
});

test("El panel y la mejora muestran unidades enteras aunque la veta rinda una fracción", () => {
  const gives = () => 251.3247;
  assert.match(panel.panel(town(), 3, 2, gives), /251 por hora/);
  assert.match(panel.step(town(), 3, 2, { days: 0, gives }), /251 por hora/);
});
