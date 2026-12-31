import { test } from "node:test";
import assert from "node:assert/strict";
import {
  SHOUTS,
  dangers,
  inflow,
  recall,
  sidebar,
  signal,
} from "../src/barra.js";

/** The browser's memory, as a player would have it. */
function memory(kept = null) {
  const box = {
    getItem: () => kept,
    setItem: (_, v) => (kept = v),
    removeItem: () => (kept = null),
  };
  return () => box;
}
const calm = { battles: [], threats: [], alarms: [], robos: [] },
  card = { site: 3 };

test("Empieza a la vista y recuerda cómo se lo dejó", () => {
  const store = memory();
  assert.equal(sidebar(store).shows(null), true);
  sidebar(store).press(null);
  assert.equal(recall(store), true);
  const later = sidebar(store);
  assert.equal(later.shows(null), false);
  later.press(null);
  assert.equal(sidebar(store).shows(null), true);
});
test("Escondido, aparece con una ficha y se va al cerrarla", () => {
  const store = memory(),
    bar = sidebar(store);
  bar.press(null);
  assert.equal(bar.shows(card), true);
  assert.equal(bar.shows(null), false);
  assert.equal(recall(store), true);
});
test("La flecha cierra la ficha que vino sola, sin cambiar de idea", () => {
  const store = memory(),
    bar = sidebar(store);
  bar.press(null);
  assert.equal(bar.press(card), false);
  assert.equal(bar.hidden, true);
  assert.equal(recall(store), true);
});
test("Con el panel a la vista, la flecha lo esconde aunque haya una ficha", () => {
  const bar = sidebar(memory());
  assert.equal(bar.press(card), true);
  assert.equal(bar.shows(null), false);
});
test("Un dato roto o un navegador que no recuerda no lo esconden", () => {
  const refuses = () => {
    throw new Error("SecurityError");
  };
  assert.equal(sidebar(memory("zzz")).hidden, false);
  const bar = sidebar(refuses);
  assert.equal(bar.hidden, false);
  // It works all the same while the page lasts.
  bar.press(null);
  assert.equal(bar.shows(null), false);
});
test("En calma la pestaña no avisa nada", () => {
  assert.equal(signal(calm), null);
  assert.equal(signal({}), null);
});
test("La batalla que espera una orden va antes que lo que está por llegar", () => {
  const state = {
    ...calm,
    battles: [
      { id: 1, until: 900 },
      { id: 2, until: 700 },
    ],
    threats: [{ id: 3, arrive: 500 }],
  };
  assert.deepEqual(signal(state, 2), { kind: "batalla", until: 700, count: 5 });
  // One that has begun has no clock, and is the most urgent of all.
  state.battles.push({ id: 4, until: 800, live: true });
  assert.deepEqual(signal(state), { kind: "batalla", until: 0, count: 4 });
});
test("De lo que viene se muestra lo primero que llega", () => {
  const state = {
    ...calm,
    threats: [{ id: 1, arrive: 900 }],
    alarms: [{ id: 2, arrive: 300 }],
    robos: [{ id: 3, arrive: 100 }],
  };
  assert.deepEqual(signal(state), { kind: "robo", until: 100, count: 3 });
  assert.deepEqual(
    dangers(state).map((d) => d.id),
    [3, 2, 1],
  );
});
test("Lo que puede esperar un poco avisa sin alarma", () => {
  assert.deepEqual(signal(calm, 2), { kind: "aviso", until: 0, count: 2 });
});
test("Cada peligro tiene cómo anunciarse", () => {
  const state = {
    battles: [{ id: 1 }],
    threats: [{ id: 2 }],
    alarms: [{ id: 3 }],
    robos: [{ id: 4 }],
  };
  for (const { kind } of dangers(state)) assert.ok(SHOUTS[kind]);
});
test("Con el galpón lleno la barra dice que no entra más", () => {
  const says = (kept, rate) => inflow(kept, 900, rate, String);
  assert.equal(says(900, 25), "lleno");
  assert.equal(says(900, 0), "lleno");
  // What was brought from elsewhere may be over the limit.
  assert.equal(says(1200, 25), "lleno");
  assert.equal(says(899, 25), "+25/h");
  // It is going down, so it will not be full for long.
  assert.equal(says(900, -5), "−5/h");
});
