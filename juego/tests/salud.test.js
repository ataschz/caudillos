import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import { HOSPITAL, pieces, workOf } from "../src/plano.js";
import { cares, ward } from "../src/salud.js";

const engine = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(engine);
const { beds, detail, panel } = ward({
  clockTag: (at) => `<time>${at}</time>`,
  left: (at) => at - 100,
  plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
  rule,
  tile: () => "",
});
const town = (level, list = []) => ({
  beds: list,
  levels: Array.from({ length: HOSPITAL + 1 }, (_, n) =>
    n === HOSPITAL ? level : 1,
  ),
});

test("Cada nivel del hospital dice cuántos salva y cuánto tardan", () => {
  assert.equal(cares(rule, 0, 1), "Se salva el 15 %, en pie en 24 h");
  assert.equal(cares(rule, 10, 1), "Se salva el 35 %, en pie en 12 h");
  assert.equal(cares(rule, 10, 2), "Se salva el 35 %, en pie en 6 h");
  assert.equal(cares(rule, 10, 1, 0.25), "Se salva el 35 %, en pie en 9 h");
  const html = panel(town(5));
  assert.match(html, /Con capilla, 40 %<\/small><\/span><b>25 %/);
  assert.match(html, /Si pierden lejos.*<b>13 %/);
  assert.match(html, /Ahora no hay heridos/);
  assert.doesNotMatch(html, /undefined|NaN|—|<button/);
});

test("Se ve quién está en cama y hasta cuándo", () => {
  assert.equal(beds({}), "");
  assert.equal(beds(town(0)), "");
  const list = [
    { n: 1, until: 200 },
    { n: 3, until: 300 },
  ];
  assert.match(beds(town(1, list)), /4 heridos se reponen.*<time>300/);
  assert.match(beds(town(1, list.slice(0, 1))), /1 herido se repone</);
});

test("El parte cuenta los heridos de quien lo lee", () => {
  assert.equal(detail({}), "");
  assert.match(
    detail({ hurt: { n: 2, until: 900 } }),
    /2 de los que cayeron están heridos\. Vuelven a la tropa en <time>900/,
  );
  assert.match(detail({ hurt: { n: 1, until: 50 } }), /Ya volvieron/);
});

test("El hospital tiene su lugar en el pueblo y se ve al construirlo", () => {
  assert.equal(workOf(HOSPITAL), 13);
  const seen = (level) =>
    pieces(1, town(level).levels).filter((p) => p.name === "hospital").length;
  assert.deepEqual([seen(0), seen(1), seen(10)], [0, 1, 1]);
});
