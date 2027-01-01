import assert from "node:assert/strict";
import test from "node:test";
import { hands } from "../src/senal.js";

function page(t, webdriver = false) {
  const heard = {};
  let now = 1000;
  const before = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { webdriver },
  });
  t.after(() => Object.defineProperty(globalThis, "navigator", before));
  const take = hands(
    { addEventListener: (name, heed) => (heard[name] = heed) },
    () => now,
  );
  return {
    take,
    wait: (ms) => (now += ms),
    does: (name, more) => heard[name]({ isTrusted: true, ...more }),
  };
}

test("A mouse that moves and clicks is a hand", (t) => {
  const { take, wait, does } = page(t);
  does("pointermove");
  does("pointerdown", { pointerType: "mouse" });
  does("click");
  wait(80);
  assert.deepEqual(take(), {
    mano: 80,
    maquina: false,
    falsa: false,
    quieta: false,
  });
});

test("A finger, a keyboard and a screen reader never move a mouse", (t) => {
  const { take, does } = page(t);
  does("pointerdown", { pointerType: "touch" });
  assert.equal(take().quieta, false);
  does("keydown", { key: "x" });
  assert.equal(take().quieta, false);
  // A reader only clicks.
  does("click");
  const { mano, quieta, falsa } = take();
  assert.deepEqual([mano, quieta, falsa], [0, false, false]);
});

test("A click made by a program is not a hand", (t) => {
  const { take, does } = page(t, true);
  does("click", { isTrusted: false });
  assert.deepEqual(take(), {
    mano: -1,
    maquina: true,
    falsa: true,
    quieta: false,
  });
  // Each order tells only of itself.
  assert.equal(take().falsa, false);
});

test("It never says which key nor where", (t) => {
  const { take, does } = page(t);
  does("keydown", { key: "s", code: "KeyS" });
  does("pointerdown", { pointerType: "mouse", clientX: 731, clientY: 412 });
  assert.deepEqual(Object.keys(take()).sort(), [
    "falsa",
    "mano",
    "maquina",
    "quieta",
  ]);
});
