import { test } from "node:test";
import assert from "node:assert/strict";
import { grip, heading, heart, sail, steers } from "../src/teclas.js";

const near = (a, b, more) =>
  assert(Math.abs(a - b) < 1e-9, `${more ?? ""} ${a} y ${b}`);
const map = (more) => ({
  x: 100,
  y: 100,
  scale: 10,
  cols: 200,
  rows: 300,
  ...more,
});

test("WASD y las flechas dicen lo mismo, y las contrarias se anulan", () => {
  for (const [keys, way] of [
    [["w"], [0, -1]],
    [["arrowup"], [0, -1]],
    [
      ["s", "arrowdown"],
      [0, 1],
    ],
    [
      ["a", "arrowdown"],
      [-1, 1],
    ],
    [["d"], [1, 0]],
    [
      ["a", "d"],
      [0, 0],
    ],
    [
      ["p", " "],
      [0, 0],
    ],
    [[], [0, 0]],
  ])
    assert.deepEqual(heading(new Set(keys)), way, keys.join());
});
test("El mapa va a la misma velocidad de cerca, de lejos y en diagonal", () => {
  const far = ({ scale }, way, times = 60) => {
    let m = map({ scale });
    for (let n = 0; n < times; n++) {
      const [x, y] = sail(m, way, 1 / times);
      m = { ...m, x, y };
    }
    return Math.hypot(m.x - 100, m.y - 100) * scale;
  };
  near(far({ scale: 10 }, [1, 0]), 600);
  near(far({ scale: 64 }, [0, -1]), 600);
  near(far({ scale: 10 }, [1, 1]), 600, "en diagonal");
  near(far({ scale: 10 }, [-1, 0], 24), 600, "en una máquina lenta");
});
test("Las teclas paran en el borde del mapa, como al arrastrar", () => {
  assert.deepEqual(sail(map(), [-1, -1], 60), [0, 0]);
  assert.deepEqual(sail(map(), [1, 1], 60), [200, 300]);
  // Against one border it still goes along it.
  const [x, y] = sail(map({ x: 200 }), [1, 1], 0.1);
  assert.equal(x, 200);
  assert(y > 100);
  assert.deepEqual(sail(map(), [0, 0], 1), [100, 100]);
});

/** Something on the page that is inside of all these. */
const inside = (...all) => ({
  closest: (list) => list.split(", ").find((s) => all.includes(s)) ?? null,
});
test("Las teclas no mueven nada mientras se escribe o se elige", () => {
  const body = {};
  for (const tab of ["pueblo", "mapa"]) {
    assert(steers(body, body, tab));
    assert(steers(inside("button", "#asa"), body, tab));
    assert(steers(inside("#crown button"), body, tab), "al cerrar el menú");
    for (const where of ["input", "select", "textarea", "[contenteditable]"])
      assert(!steers(inside(where), body, tab), where);
    // The arrows go down these.
    for (const where of ["#board", "#talk", "#news", "dialog"])
      assert(!steers(inside("button", where), body, tab), where);
  }
  assert(steers(inside("button"), body, "mapa"), "quedó el foco en Mapa");
  assert(!steers(inside("button"), body, "pueblo"), "el pueblo sigue igual");
});

test("En la batalla solo las flechas mueven la cámara", () => {
  assert.deepEqual(heading(new Set(["w", "d"]), false), [0, 0]);
  assert.deepEqual(heading(new Set(["w", "arrowdown"]), false), [0, 1]);
});

test("La cámara va a donde hay alguien, no al medio de dos mitades", () => {
  assert.deepEqual(heart([[3, 4]]), [3, 4]);
  const places = [
    [-20, 0],
    [-19, 0],
    [20, 0],
  ];
  assert.deepEqual(heart(places), [-19, 0]);
});

test("La cámara sigue a la última letra que sigue apretada", () => {
  const held = [{ key: "q" }, { key: "w" }],
    last = (...keys) => grip(held, new Set(keys)).at(-1)?.key;
  assert.equal(last("q", "w"), "w");
  assert.equal(last("q"), "q", "vuelve a la que quedó apretada");
  assert.equal(last("arrowup"), undefined);
  assert.equal(last(), undefined, "al perder el foco no queda trabada");
});
