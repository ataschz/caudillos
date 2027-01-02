import { test } from "node:test";
import assert from "node:assert/strict";
import { sheetPage } from "../src/jugadores.js";

const page = (medal, medalKind) =>
  sheetPage(
    undefined,
    { player: { name: "Rosa", medal, medalKind, towns: [], chief: null } },
    { today: "2026-12-30", players: [] },
  );

test("La ficha deja dar, cambiar y sacar la medalla", () => {
  assert(page(null).includes("Dar la medalla"));
  assert(!page(null).includes('data-medal="quitar"'));
  const html = page('el "arte" <b>');
  assert(html.includes("Cambiar la medalla"));
  assert(html.includes('data-medal="quitar"'));
  assert(html.includes("Colaborador: el &quot;arte&quot; &lt;b&gt;"));
  assert(page("").includes("«Colaborador»"));
});
test("Se elige cuál, y la ficha muestra la que tiene", () => {
  const chosen = (html) => html.match(/value="(\w+)" selected/g);
  for (const html of [page(null), page(""), page("", "colaborador")])
    assert.deepEqual(chosen(html), ['value="colaborador" selected']);
  const html = page("avisa", "cazador");
  assert.deepEqual(chosen(html), ['value="cazador" selected']);
  assert(html.includes("Todos leen: «Cazador de bugs: avisa»"));
  assert(page(null).includes(">Cazador de bugs</option>"));
});
test("Con un servidor de antes no se ofrece", () => {
  assert(!page(undefined).includes("medal"));
});
test("A los de una unidad no los cuenta dos veces", () => {
  const army = [30, 20, 10, 0, 2];
  const some = [5, 0, 0, 7, 0, 0, 0, 9, 0, 0, 0];
  const shown = (troops) =>
    sheetPage(
      undefined,
      {
        player: {
          name: "Rosa",
          chief: null,
          towns: [{ name: "Luján", people: 90, res: [], troops, works: [] }],
        },
      },
      { today: "2026-12-30", players: [] },
    ).match(/· (\S+) en tropas/)[1];
  assert.equal(shown(army), "62");
  assert.equal(shown([...army, ...some]), "62");
  assert.equal(shown([3, 0, 0]), "3");
});
