import { test } from "node:test";
import assert from "node:assert/strict";
import { habits } from "../src/costumbre.js";
import { outposts, PUESTO } from "../src/puestos.js";

/** The browser's memory, as a player would have it. */
function memory(kept = null) {
  const box = { getItem: () => kept, setItem: (_, v) => (kept = v) };
  return () => box;
}
const both = { play: true, pass: true };

test("La primera vez se dirige y se paga, y no hace falta avisar nada", () => {
  const usual = habits(memory());
  assert.equal(usual.play({}), true);
  assert.equal(usual.pass({}), "pagar");
  assert.equal(usual.note({}, both), "");
});
test("La salida que sigue arranca como la última, también al volver a entrar", () => {
  const store = memory();
  habits(store).sent({ play: false, pass: "rodear" }, true);
  const later = habits(store);
  assert.equal(later.play({}), false);
  assert.equal(later.pass({}), "rodear");
  assert.match(
    later.note({}, both),
    /la última vez:<\/b> la batalla se resuelve sola y rodean los puestos\./,
  );
  later.sent({ play: true, pass: "pagar" }, true);
  assert.equal(habits(store).note({}, both), "");
});
test("Lo elegido a mano manda, y ya no se avisa", () => {
  const usual = habits(memory('{"play":false,"pass":"rodear"}'));
  assert.equal(usual.play({ play: true }), true);
  assert.equal(usual.pass({ pass: "fuerza" }), "fuerza");
  assert.equal(usual.note({ play: true, pass: "pagar" }, both), "");
  assert.doesNotMatch(usual.note({ play: true }, both), /batalla/);
  // Moving soldiers between towns has no battle to lead.
  assert.doesNotMatch(usual.note({}, { pass: true }), /batalla/);
  assert.doesNotMatch(usual.note({}, { play: true }), /puestos/);
});
test("Pelear con un puesto no se recuerda", () => {
  const store = memory();
  habits(store).sent({ pass: "rodear" }, true);
  habits(store).sent({ pass: "fuerza" }, true);
  assert.equal(habits(store).pass({}), "rodear");
  assert.equal(
    habits(memory('{"play":true,"pass":"fuerza"}')).pass({}),
    "pagar",
  );
});
test("Mover tropa no cambia quién dirige", () => {
  const store = memory('{"play":false,"pass":"pagar"}');
  habits(store).sent({ play: true, pass: "rodear" }, false);
  assert.equal(habits(store).play({}), false);
  assert.equal(habits(store).pass({}), "rodear");
});
test("Un navegador que no guarda, o guardó cualquier cosa, no rompe nada", () => {
  const shut = () => {
    throw new Error("sin permiso");
  };
  const usual = habits(shut);
  usual.sent({ play: false }, true);
  assert.equal(usual.play({}), false);
  for (const odd of ["null", "{", "7", '{"play":"no","pass":3}']) {
    assert.equal(habits(memory(odd)).play({}), true);
    assert.equal(habits(memory(odd)).pass({}), "pagar");
  }
});
test("Solo la tropa sale con la costumbre: las carretas empiezan pagando", () => {
  const post = { kind: PUESTO, x: 5, y: 5, name: "La Cruz", fee: [10, 2] };
  const camp = (draft) =>
    outposts({
      draft,
      heading: () => ({ route: [] }),
      known: () => [post],
      lanes: { chooser: () => "" },
      revised: () => true,
      rule: () => 0,
      usual: habits(memory('{"play":true,"pass":"rodear"}')),
    });
  const marked = (html) => html.match(/value="(\w+)" checked/)[1];
  assert.equal(marked(camp({}).passage(false)), "rodear");
  assert.equal(marked(camp({}).passage(true)), "pagar");
  assert.equal(marked(camp({ pass: "fuerza" }).passage(false)), "fuerza");
  // Who does not say how they go pays, and does not change their way.
  assert.deepEqual(camp({}).avoided(false, 1, 1), []);
  assert.deepEqual(camp({}).avoided(false, 1, 1, "rodear"), [[5, 5]]);
});
