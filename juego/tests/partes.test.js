import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { readdirSync, readFileSync } from "node:fs";
import { REPORTS } from "../../reglas/partes.js";
import { rulebook } from "../src/game.js";
import { reports, UNKNOWN } from "../src/partes.js";

// The game imports its pictures, and here only their names matter.
registerHooks({
  load: (url, context, next) =>
    /\.(webp|png|jpg|svg)$/.test(url)
      ? { format: "module", shortCircuit: true, source: 'export default ""' }
      : next(url, context),
});
/** Every module that gives titles, by its file. */
const PARTS = {
  "auxiliares.js": "auxiliaries",
  "auxilio.js": "guests",
  "ciudades.js": "cities",
  "comercio.js": "commerce",
  "eleccion.js": "choosing",
  "fundar.js": "founding",
  "hallazgos.js": "findings",
  "iglesia.js": "church",
  "metropolis.js": "metropolises",
  "minas.js": "mines",
  "miradas.js": "glances",
  "pactos.js": "diplomacy",
  "poblacion.js": "household",
  "provisiones.js": "provisions",
  "pueblos.js": "peoples",
  "sitio.js": "sieges",
  "vetas.js": "veins",
};
const parts = await Promise.all(
  Object.entries(PARTS).map(
    async ([file, name]) => (await import(`../src/${file}`))[name],
  ),
);

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
// What the board lends to each part. Titles only need names and rules.
const on = new Proxy(
  { rule, state: {}, draft: {}, wares: [], safe: String, fmt: String },
  { get: (has, key) => has[key] ?? (() => "") },
);
const { headline, knows } = reports({
  provinces: ["Buenos Aires"],
  safe: String,
  tellers: parts.map((part) => part(on)),
});
/** One of each kind, with what the server puts in it. */
const SAMPLES = {
  agotada: { mine: true, what: 0 },
  agravio: { nation: 1 },
  alianza: { que: "firmado" },
  auxiliares: { n: 2, nation: 1 },
  batalla: { name: "Ata", side: 0, won: true },
  ciudad: { city: 1, stage: "anuncio", what: 1 },
  dejada: { what: 0 },
  demora: { every: 4, from: "Luján" },
  eleccion: { place: "Luján", que: "aviso", until: 5 },
  faena: { what: 0 },
  hallazgo: { lista: [{ how: "nuevo", what: "pueblo" }] },
  malon: { name: "Malón ranquel" },
  metropoli: { left: "Córdoba" },
  mina: { places: [3], stage: 1, works: [3] },
  mirada: { manner: "espiar", n: 1, obras: [0] },
  mision: { mission: 1 },
  pacto: { name: "Malón ranquel" },
  parcela: { mission: 1 },
  partida: { gone: [1, 0, 0, 0] },
  rezagados: { ill: 1, lost: 2 },
  peaje: { tolls: [{ place: "Paso" }] },
  sitio: { que: "sitiado" },
  veta: { size: 1, what: 0 },
  visita: { nation: 1 },
};
const sample = (kind) => ({
  kind,
  place: "Rincón",
  province: 0,
  user: "Ata",
  ...SAMPLES[kind],
});

test("Cada parte que manda el servidor tiene título", () => {
  for (const kind of REPORTS) {
    const said = headline(sample(kind));
    assert.ok(knows(sample(kind)), `${kind} no tiene título`);
    assert.ok(said.length > 5 && !/undefined|null|NaN/.test(said), said);
  }
});

test("Una ciudad libre tiene guarnición aunque no tenga caudillo", () => {
  const report = { kind: "batalla", place: "Paraná", side: 0, won: false };
  assert.equal(
    headline({ ...report, freeCity: true }),
    "La guarnición de Paraná rechazó tu ataque",
  );
  assert.equal(headline(report), "Perdiste en Paraná");
  assert.equal(
    headline({ ...report, freeCity: true, won: true, conquered: true }),
    "Paraná es tuya",
  );
});

test("Si no se puede atacar, el parte dice por qué", () => {
  const says = (reason) =>
    headline({ kind: "protegido", place: "Luján", reason });
  assert.match(says("nuevo"), /protección de los recién llegados/);
  assert.match(says("faccion"), /es de tu facción/);
  assert.match(says("coalicion"), /Coalición/);
  assert.match(says("pacto"), /tenés un pacto con su dueño/);
  // Those from before do not have it.
  assert.equal(says(), "Luján no se puede atacar. Tu ejército vuelve.");
});

test("Si la ciudad la tomaron los suyos, el parte dice cuándo y quién", () => {
  const says = (reason, taken) =>
    headline({ kind: "protegido", place: "Paraná", reason, taken });
  assert.equal(
    says("faccion", "espera"),
    "Mientras tu ejército esperaba para pelear, alguien de tu facción tomó Paraná. Tu tropa vuelve entera",
  );
  assert.match(says("coalicion", "espera"), /alguien de la Coalición tomó/);
  assert.match(says("faccion", "viaje"), /viajaba, alguien de tu facción tomó/);
  // It may have been another army of the same caudillo.
  assert.match(says("propia", "viaje"), /viajaba, otro ejército tuyo tomó/);
});

test("Un parte que esta página no conoce pide recargar", () => {
  for (const kind of ["de otro día", undefined])
    assert.equal(headline({ kind }), UNKNOWN);
  assert.ok(!knows({ kind: "de otro día" }));
});

test("Todos los que ponen títulos están en el juego y en esta prueba", () => {
  const src = new URL("../src/", import.meta.url),
    read = (f) => readFileSync(new URL(f, src), "utf8"),
    [, listed] = read("mundo.js").match(/tellers: \[([^\]]*)\]/);
  // The firewood gives its own to poblacion.js.
  const own = ["lena.js", "mundo.js", "partes.js"],
    found = readdirSync(src).filter(
      (f) =>
        f.endsWith(".js") && !own.includes(f) && /\bheadline\b/.test(read(f)),
    );
  assert.deepEqual(found.sort(), Object.keys(PARTS).sort());
  assert.equal(listed.split(",").filter((s) => s.trim()).length, found.length);
});
