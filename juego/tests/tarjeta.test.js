import { test } from "node:test";
import assert from "node:assert/strict";
import {
  NOTICES,
  close,
  folded,
  recall,
  shrink,
  standing,
  tucked,
} from "../src/tarjeta.js";

/** The browser's memory, as a player would have it. */
function memory(kept = null) {
  const box = { getItem: () => kept, setItem: (_, v) => (kept = v) };
  return () => box;
}
const old = [{ id: "b" }, { id: "a" }],
  list = [{ id: "c" }, ...old];
const ids = (notices, marks) => standing(notices, marks).map((n) => n.id);

test("Cada aviso está completo y tiene su propio id", () => {
  assert.equal(new Set(NOTICES.map((n) => n.id)).size, NOTICES.length);
  for (const { id, title, text, action } of NOTICES) {
    assert.ok(id && title && text);
    if (!action) continue;
    assert.ok(action.label);
    assert.ok(action.open || action.href.startsWith("https://"));
  }
});
test("Se empieza por el más nuevo, con la tarjeta abierta", () => {
  const marks = recall(memory());
  assert.deepEqual(ids(list, marks), ["c", "b", "a"]);
  assert.equal(tucked(list, marks), false);
});
test("En el teléfono empieza chica, y se abre solo cuando se la toca", () => {
  const phone = true;
  for (const marks of [{}, { b: "chico" }, { a: "cerrado" }]) {
    assert.equal(folded(list, marks, { phone, opened: false }), true);
    assert.equal(folded(list, marks, { phone, opened: true }), false);
  }
  // Where there is room, as always: a new one opens the card.
  const marks = { a: "chico", b: "chico" };
  assert.equal(folded(old, marks, { phone: false, opened: false }), true);
  assert.equal(folded(list, marks, { phone: false, opened: false }), false);
});
test("El que se cierra no vuelve, y deja ver el otro", () => {
  const store = memory();
  close("b", recall(store), store);
  assert.deepEqual(ids(old, recall(store)), ["a"]);
  close("a", recall(store), store);
  assert.deepEqual(ids(old, recall(store)), []);
});
test("Minimizada queda así hasta que se la vuelve a abrir", () => {
  const store = memory();
  shrink(true, old, recall(store), store);
  assert.equal(tucked(old, recall(store)), true);
  assert.deepEqual(ids(old, recall(store)), ["b", "a"]);
  shrink(false, old, recall(store), store);
  assert.equal(tucked(old, recall(store)), false);
});
test("Un aviso nuevo la abre aunque se haya cerrado o minimizado otro", () => {
  const store = memory();
  close("b", recall(store), store);
  shrink(true, old, recall(store), store);
  assert.equal(tucked(old, recall(store)), true);
  assert.equal(tucked(list, recall(store)), false);
  assert.deepEqual(ids(list, recall(store)), ["c", "a"]);
});
test("Si el navegador no recuerda, anda igual mientras dure la página", () => {
  const refuses = () => {
    throw new Error("SecurityError");
  };
  const full = () => ({ getItem: () => null, setItem: refuses });
  for (const store of [refuses, full, () => null]) {
    let marks = recall(store);
    assert.deepEqual(marks, {});
    marks = shrink(true, old, marks, store);
    assert.equal(tucked(old, marks), true);
    marks = close("b", marks, store);
    assert.deepEqual(ids(old, marks), ["a"]);
  }
});
test("Un dato roto cuenta como no haber hecho nada", () => {
  for (const junk of ["", "null", "zzz", "[]", "7", '{"b":1}'])
    assert.deepEqual(recall(memory(junk)), {});
});
