import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { seek } from "../src/buscador.js";
import { rulebook } from "../src/game.js";
import { isBarred, landmarks, notThere, stopsFor } from "../src/lugares.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const source = (name) =>
  readFileSync(new URL(`../src/${name}`, import.meta.url), "utf8");
const PASS = [127, 57]; // nobody could settle there before either

test("Sin fecha el buscador ofrece los lugares de siempre", () => {
  const [before, after] = [false, true].map(landmarks);
  assert.deepEqual([before.length, after.length], [71, 272]);
  assert.ok(before.some(({ name }) => name === "Cruce del Plata"));
  // Not one of them is known only since the revision.
  const names = stopsFor(false).map((s) => s[3]);
  assert.deepEqual(
    before.map(({ name }) => name),
    names,
  );
});
test("Sin fecha una búsqueda lleva adonde llevaba", () => {
  // Among those that match alike, the order of the list decides.
  const first = (text, isRevised = false) =>
    seek(text, landmarks(isRevised), [228, 248]).name;
  for (const [text, name] of [
    ["Posta", "Posta de Luján"],
    ["Paso", "Paso del Río Segundo"],
    ["Cruce", "Cruce del Paraná"],
    ["san", "Posta de San Nicolás"],
  ])
    assert.equal(first(text), name);
  // The whole list, cell by cell, is the one from before the revision.
  const text = stopsFor(false)
    .map((s) => s.join())
    .join(";");
  assert.equal(
    createHash("sha256").update(text).digest("hex"),
    "849c194e901bf0d76b2eb865ec17b4991ef4d782672c0c9907a02562873f5079",
  );
});
test("Sin fecha un paso nuevo es una celda como cualquiera", () => {
  assert.ok(rule(600, ...PASS) > 0);
  assert.equal(rule(24, ...PASS, 1), 0);
  assert.equal(
    notThere(rule, PASS, false),
    "Territorio de las naciones indígenas. No se puede fundar.",
  );
  assert.match(notThere(rule, PASS, true), /Encima de un paso/);
  for (const list of [landmarks(false), stopsFor(false)])
    assert.ok(!list.some((s) => (s.x ?? s[0]) === PASS[0] && s.y === PASS[1]));
});
test("Sin fecha ningún puesto lleva el cartel de quién lo cerró", () => {
  for (const [fees, told] of [
    [[-1, -1], undefined],
    [[0, -1], undefined],
    [[0, 0], 1],
    [undefined, 1],
  ]) {
    assert.equal(isBarred(fees, false, told), false);
    assert.equal(isBarred(fees, true, told), true);
  }
  assert.equal(isBarred([0, 0], true), false);
  assert.equal(isBarred(undefined, true), false);
});
test("Nadie más mira los pasos nuevos sin mirar la fecha", () => {
  // Whoever takes the list of today from caminos.js shows what nobody should
  // know yet. The ways to choose from only exist since the revision.
  const fromWays = /import \{([^}]*)\} from "\.\/caminos\.js"/;
  const users = readdirSync(new URL("../src/", import.meta.url))
    .filter((f) => f.endsWith(".js"))
    .filter((f) => /\bstops\b/.test(source(f).match(fromWays)?.[1] ?? ""));
  assert.deepEqual(users.sort(), ["lugares.js", "rutas.js"]);
  const board = source("mundo.js");
  // And the board never asks for a pass without the date.
  for (const [line] of board.matchAll(/.*rule\(600,.*/g))
    assert.match(line, /pacts\.started\(\) && rule\(600,/);
  assert.match(board, /\.\.\.landmarks\(pacts\.started\(\)\)/);
  assert.match(board, /notThere\(rule, \[x, y\], pacts\.started\(\)\)/);
  assert.equal(board.match(/shut: isBarred\(/g).length, 2);
});
