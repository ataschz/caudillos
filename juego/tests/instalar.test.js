import assert from "node:assert/strict";
import test from "node:test";
import { way } from "../src/instalar.js";

const browser = (userAgent, more = {}, standalone = false) => ({
  navigator: { userAgent, platform: "", maxTouchPoints: 0, ...more },
  matchMedia: () => ({ matches: standalone }),
});
const offer = {};

test("Se instala como cada navegador deja", () => {
  assert.equal(way(browser("Android"), offer), "boton");
  assert.equal(way(browser("iPhone")), "pasos");
  const ipad = { platform: "MacIntel", maxTouchPoints: 5 };
  assert.equal(way(browser("Mac", ipad)), "pasos");
});
test("No se ofrece donde no se puede, ni donde ya está", () => {
  assert.equal(way(browser("Firefox")), "");
  assert.equal(way(browser("Android", {}, true), offer), "");
  assert.equal(way(browser("iPhone", { standalone: true })), "");
});
