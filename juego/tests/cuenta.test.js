import { test } from "node:test";
import assert from "node:assert/strict";
import { practice } from "../src/accounts.js";

test("Mi cuenta no habla de partidas guardadas a quien solo juega en el mundo", () => {
  assert.equal(practice(null, false), "");
});
test("Con una práctica dice que lo es, y que el pueblo se guarda solo", () => {
  const kept = practice("Rosas · Pampa · 03:20", false);
  assert.match(kept, /Batalla de práctica/);
  assert.match(kept, /Guardada en la nube: Rosas · Pampa · 03:20\./);
  assert.match(kept, /Tu pueblo se guarda solo\./);
  const fresh = practice(null, true);
  assert.match(
    fresh,
    /Todavía no guardaste ninguna\. Tu pueblo se guarda solo\./,
  );
});
