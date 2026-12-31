import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TRADES } from "../../reglas/negocios.js";
import { ahead, opens, openings } from "../src/comandancia.js";
import { rulebook } from "../src/game.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const works = [];
works[0] = "Comandancia";
works[7] = "Cuartel";
works[13] = "Hospital";
works[14] = "Parque de artillería";
works[20] = "Establo";
const names = { trades: TRADES, works };

test("La comandancia dice qué abre cada nivel", () => {
  assert.deepEqual(opens(rule, 2, names), [
    "Cuartel",
    "Establo",
    "otro lugar en las afueras",
    "un mangrullo más en el mapa",
  ]);
  assert.deepEqual(opens(rule, 3, names), ["Hospital"]);
  assert.ok(opens(rule, 4, names).includes("un puesto de avanzada más"));
  assert.deepEqual(opens(rule, 5, names), [
    "Parque de artillería",
    "Platería",
    "fundar otro pueblo",
  ]);
  // Some levels open nothing, and they are not listed.
  assert.deepEqual(opens(rule, 7, names), []);
  assert.deepEqual(
    ahead(rule, 5, names).map((a) => a.level),
    [6, 8, 10],
  );
});
test("La lista empieza por lo que sigue y termina con el último nivel", () => {
  const html = openings(rule, 4, names);
  assert.ok(html.indexOf("Nivel 5") < html.indexOf("Nivel 6"));
  assert.doesNotMatch(html, /Nivel 4</);
  assert.match(html, /Parque de artillería, Platería y fundar otro pueblo/);
  assert.match(html, /Desde el nivel 5, eso sí, te pueden atacar con cañones/);
  assert.doesNotMatch(openings(rule, 5, names), /cañones/);
  assert.equal(openings(rule, 10, names), "");
});
test("Nada del tablero tapa algo que se trae de otro archivo", () => {
  // A function with the name of an import takes its place without a word, and
  // the panel that asked for the import breaks.
  const code = readFileSync(
      new URL("../src/mundo.js", import.meta.url),
      "utf8",
    ),
    imported = [...code.matchAll(/^import \{([^}]+)\} from/gm)].flatMap((m) =>
      m[1].split(",").flatMap((s) => s.trim().split(" as ").at(-1) || []),
    ),
    own = [
      ...code.matchAll(
        /^ *(?:async )?function\*? (\w+)|^ {2}const (\w+) = (?:async )?\(/gm,
      ),
    ].map((m) => m[1] ?? m[2]);
  assert.ok(imported.length > 100 && own.length > 50);
  assert.deepEqual(
    own.filter((name) => imported.includes(name)),
    [],
  );
});
