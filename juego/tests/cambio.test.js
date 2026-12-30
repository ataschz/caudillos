import assert from "node:assert/strict";
import test from "node:test";
import { goods, most, pick, swap } from "../src/cambio.js";

const [FOOD, WOOD, STONE] = [0, 1, 3];
const at = (more) =>
  swap({
    amount: 280,
    give: STONE,
    take: FOOD,
    has: 900.7,
    rate: 0.53,
    space: 5000,
    ...more,
  });

test("El botón dice lo que va a pasar, con lo que da el pueblo de verdad", () => {
  assert.deepEqual(at(), {
    said: "Cambiar 280 de piedra por 148 de alimento",
    stop: "",
  });
  // What does not fit is lost: it is said before and not after.
  const tight = at({ space: 20.9 });
  assert.equal(tight.stop, "");
  assert.match(
    tight.said,
    /^Cambiar 280 de piedra por 20 de alimento <small>No entra más/,
  );
});
test("No se cambia nada hasta elegir los dos recursos", () => {
  const none = at({ give: undefined, take: undefined });
  assert.deepEqual(none, {
    said: "Cambiar",
    stop: "Elegí qué das y qué recibís.",
  });
  assert.equal(at({ give: undefined }).stop, "Elegí qué das.");
  assert.equal(at({ take: undefined }).stop, "Elegí qué recibís.");
  assert.equal(at({ take: undefined }).said, "Cambiar");
  assert.match(at({ take: STONE }).stop, /distinto/);
});
test("Tampoco con una cantidad que no va", () => {
  assert.equal(at({ amount: 901 }).stop, "Tenés 900 de piedra.");
  for (const amount of [0, -5, 1.5, NaN])
    assert.equal(at({ amount }).stop, "Elegí cuánto.");
  assert.match(at({ amount: 1 }).stop, /tan poco/);
  assert.equal(at({ space: 0 }).stop, "En el galpón no entra más alimento.");
  assert.equal(at({ space: -300 }).stop, "En el galpón no entra más alimento.");
});
test("Las listas empiezan sin nada elegido y no repiten el del otro lado", () => {
  const names = ["Alimento", "Madera", "Oro"];
  const empty = pick(names, undefined, { hint: "Das…" });
  assert.match(empty, /^<option value="" disabled selected>Das…/);
  assert.equal(empty.match(/selected/g).length, 1);
  const other = pick(names, FOOD, { hint: "Recibís…", except: WOOD });
  assert.doesNotMatch(other, /Madera/);
  assert.match(other, /value="0" selected>Alimento/);
  assert.doesNotMatch(pick(names, undefined, { only: [2] }), /Alimento|Madera/);
});
test("En tu mercado se elige con un toque, y el del otro lado no se puede", () => {
  const names = ["Alimento", "Madera", "Oro"],
    as = { name: "take", title: "Recibís", face: () => "" };
  assert.doesNotMatch(goods(names, undefined, as), /checked|disabled/);
  const row = goods(names, FOOD, { ...as, except: WOOD });
  assert.match(row, /value="0" checked/);
  assert.match(row, /value="1" +disabled/);
  assert.equal(row.match(/type="radio" name="take"/g).length, 3);
});
test("Lo máximo es lo que hay, o lo que llena el galpón", () => {
  const all = (more) =>
    most({ has: 900.7, rate: 0.5, space: Infinity, ...more });
  assert.equal(all(), 900);
  assert.equal(all({ space: 100 }), 200);
  assert.equal(all({ space: 0 }), 1);
  assert.equal(
    at({ amount: all({ space: 100 }), rate: 0.5, space: 100 }).stop,
    "",
  );
});
