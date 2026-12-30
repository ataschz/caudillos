import { test } from "node:test";
import assert from "node:assert/strict";
import { every, matches, pair, seek, spell } from "../src/buscador.js";

const SIZE = [228, 248];
const places = [
  { name: "Rincón", x: 120, y: 85 },
  { name: "Córdoba", x: 90, y: 100 },
  { name: "Rincón de San José", x: 10, y: 20 },
  { name: "Villa Córdoba", x: 11, y: 21 },
  { name: "Fortín 25 de Mayo", x: 12, y: 22 },
  { name: "Córdoba", x: 88, y: 99, province: true },
];

test("X e Y se pueden escribir de cualquiera de las formas de siempre", () => {
  for (const text of [
    "120 85",
    "120,85",
    " 120, 85 ",
    "(120|85)",
    "[120;85]",
    "120/85",
    "120-85",
    "X 120 · Y 85",
    "x120y85",
    "x: 120, y: 85",
    "X=120 Y=85",
    spell(120, 85),
  ])
    assert.deepEqual(pair(text), [120, 85], text);
  for (const text of [
    "",
    "120",
    "12085",
    "Fortín 25 de Mayo",
    "-5, 3",
    "1 2 3",
  ])
    assert.equal(pair(text), null, text);
});
test("Fuera del mapa se dice hasta dónde llega", () => {
  assert.deepEqual(seek("0 0", [], SIZE), { x: 0, y: 0, cell: true });
  assert.deepEqual(seek("227 247", [], SIZE), { x: 227, y: 247, cell: true });
  for (const text of ["228 0", "0 248", "9999 9999"])
    assert.match(seek(text, [], SIZE).error, /X 0 a 227 y de Y 0 a 247/);
});
test("Un nombre se encuentra sin acentos, sin mayúsculas y sin terminarlo", () => {
  assert.equal(seek("rincon", places, SIZE), places[0]);
  assert.equal(seek("CORDOBA", places, SIZE), places[1]);
  assert.equal(seek("san jose", places, SIZE), places[2]);
  assert.equal(seek("villa", places, SIZE), places[3]);
  assert.equal(seek("25 de mayo", places, SIZE), places[4]);
});
test("Primero lo que se llama igual, después lo que empieza así", () => {
  assert.deepEqual(
    matches("cordoba", places).map((p) => p.x),
    [90, 88, 11],
  );
  assert.deepEqual(
    matches("rincon", places).map((p) => p.x),
    [120, 10],
  );
});
test("Un jugador lleva a los pueblos suyos que se conocen", () => {
  const known = [
    { name: "Rosario", x: 1, y: 1, user: "" },
    { name: "La Lucha", x: 2, y: 2, user: "Ramón_77" },
    { name: "Los Álamos", x: 3, y: 3, user: "ramona" },
    { name: "El Ombú", x: 4, y: 4, user: "Ramón_77" },
    { name: "Ramón", x: 5, y: 5, user: "otro" },
  ];
  const xs = (text) => matches(text, known).map((p) => p.x);
  assert.deepEqual(xs("ramon 77"), [2, 4]);
  // First whatever is called like that, and then whoever is.
  assert.deepEqual(xs("RAMON"), [5, 2, 3, 4]);
  assert.equal(seek("ramona", known, SIZE), known[2]);
  // Of a city that nobody has, or that has not been seen, there is no player.
  assert.deepEqual(xs("undefined"), []);
  assert.match(seek("nadie", known, SIZE).error, /ese nombre/);
});
test("Lo que no está no lleva a ningún lado", () => {
  for (const text of ["Atlántida", "", "   ", "???", "-5, 3"])
    assert.ok(seek(text, places, SIZE).error, text);
});
test("Los números de los bordes siempre tienen lugar", () => {
  for (let scale = 1.5; scale <= 40; scale += 0.5)
    assert.ok(every(scale, 34) * scale >= 34);
  assert.equal(every(40, 34), 1);
});
