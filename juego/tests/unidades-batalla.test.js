import { test } from "node:test";
import assert from "node:assert/strict";
import { NAMED, UNITS } from "../../reglas/unidades.js";
import { cardOf } from "../src/unidades.js";
import { PLAIN, WOODED } from "../tools/unidades/medir.mjs";
import { odds, onPaper, only } from "../tools/unidades/nivelar.mjs";
import { ALL } from "../tools/unidades/papel.mjs";

// What the units are said to do, fought out with the engine of the game: armies
// that spent the same, from both sides. See docs/unidades.md.

const arm = (n) => ({ mix: [0, 1, 2].map((k) => Number(k === n)) });
const [lancers, rifles, riders] = [arm(0), arm(1), arm(2)];
/** How often a beats b on the field and with nobody there. */
async function both(pairs, more) {
  onPaper(false);
  const field = await odds(pairs, more);
  onPaper(true);
  const paper = await odds(pairs, more);
  onPaper(false);
  return pairs.map((_, n) => [field[n], paper[n]]);
}

test("Con gente y sin ella gana el mismo, unidad por unidad", async () => {
  const pairs = ALL.flatMap((a, n) => ALL.slice(n + 1).map((b) => [a, b]));
  const got = await both(
    pairs.map((pair) => pair.map(({ army }) => army)),
    {
      grounds: [PLAIN[0], WOODED[1], PLAIN[2], WOODED[3]],
      sizes: [3000, 5500],
    },
  );
  const wrong = [];
  let clear = 0;
  got.forEach(([field, paper], n) => {
    // Those that the field leaves open may go either way on paper.
    if (field > 12 && field < 88) return;
    clear++;
    if (field > 50 !== paper > 50)
      wrong.push([...pairs[n].map(({ name }) => name), field, paper].join(" "));
  });
  assert.ok(clear > 60, `${clear}`);
  assert.deepEqual(wrong, []);
});

test("Quien le gana a otro le gana con cualquier facción y cualquier doctrina", async () => {
  const sides = [0, 1, 2, 3, 4].map((faction) => ({
    creed: faction + 1,
    faction,
  }));
  const pairs = sides.flatMap((own) => [
    [lancers, { ...riders, ...own }],
    [riders, { ...rifles, ...own }],
    [rifles, { ...lancers, ...own }],
  ]);
  const got = await both(pairs);
  got.forEach(([field, paper], n) => {
    const who = `${["lancero", "jinete", "fusilero"][n % 3]} contra la facción ${Math.floor(n / 3)}`;
    // The closest is against the port, that brings more riflemen for the same.
    assert.ok(field > 60, `${who}, en el campo: ${field}`);
    assert.ok(paper > 60, `${who}, sin nadie: ${paper}`);
  });
});

const raid = { ...riders, creed: 9 },
  square = { ...rifles, closed: true };
/** What each card says and against whom it is fought. `holds` is not to lose. */
const SAID = {
  20: [
    [/Frena a los jinetes/, riders, "wins"],
    [/Pierde con los lanceros/, lancers, "loses"],
    [/fusileros de línea/, rifles, "loses"],
  ],
  21: [
    [/Pierde con cualquier tropa de línea/, lancers, "loses"],
    [/Pierde con cualquier tropa de línea/, rifles, "loses"],
    [/Pierde con cualquier tropa de línea/, riders, "loses"],
  ],
  22: [
    [/Alcanza a los fusileros sueltos/, rifles, "holds"],
    [/Pierde con los lanceros/, lancers, "loses"],
    [/los jinetes de línea/, riders, "loses"],
  ],
  23: [
    [/malones/, raid, "wins"],
    [/montoneros/, only(5), "wins"],
    [/gauchos/, only(11), "wins"],
    [/milicia a caballo/, only(3), "wins"],
    [/Pierde con los lanceros/, lancers, "loses"],
    [/fusileros en fila cerrada/, square, "loses"],
  ],
  24: [
    [/Les gana a los fusileros sueltos/, rifles, "wins"],
    [/Pierde con los lanceros/, lancers, "loses"],
    [/en fila cerrada/, square, "loses"],
  ],
  25: [
    [/Les gana a los jinetes/, riders, "wins"],
    [/Pierde con los fusileros/, rifles, "loses"],
  ],
  26: [
    [/Les gana a los montoneros/, only(5), "wins"],
    [/toda la caballería ligera/, only(3), "wins"],
    [/toda la caballería ligera/, only(11), "wins"],
    [/pierde con los jinetes y los lanceros/, riders, "loses"],
    [/pierde con los jinetes y los lanceros/, lancers, "loses"],
  ],
  27: [
    [/Aguanta de frente a los jinetes/, riders, "holds"],
    [/con los montoneros/, only(5), "loses"],
    [/los granaderos/, only(10), "loses"],
  ],
  28: [
    [/Les gana a los jinetes/, riders, "wins"],
    [/a la milicia/, only(1), "wins"],
    [/Pierde con los fusileros/, rifles, "loses"],
  ],
  29: [
    [/Les gana a los fusileros que no cerraron filas/, rifles, "wins"],
    [/Pierde con los lanceros/, lancers, "loses"],
    [/fusileros en fila cerrada/, square, "loses"],
  ],
  30: [
    [/En el monte les gana a los fusileros/, rifles, "wins", WOODED],
    [/no les cede a los jinetes de línea/, riders, "holds", WOODED],
    [/Pierde con los lanceros/, lancers, "loses"],
    [/en campo abierto, con los jinetes de línea/, riders, "loses"],
  ],
};
test("Cada ficha dice la verdad", async () => {
  const claims = Object.entries(SAID).flatMap(([k, all]) =>
    all.map((claim) => [Number(k), ...claim]),
  );
  assert.equal(Object.keys(SAID).length, UNITS.length);
  for (const [k, text] of claims) assert.match(cardOf(k), text, `${k}`);
  const play = async (grounds) => {
    const mine = claims.filter(([, , , , where = PLAIN]) => where === grounds);
    const got = await odds(
      mine.map(([k, , foe]) => [only(k - NAMED + 1), foe]),
      { grounds, sizes: [3500, 5500] },
    );
    return mine.map((claim, n) => [...claim.slice(0, 4), got[n]]);
  };
  for (const [k, text, , what, won] of [
    ...(await play(PLAIN)),
    ...(await play(WOODED)),
  ]) {
    const right = { holds: won >= 38, loses: won <= 35, wins: won >= 65 }[what];
    assert.ok(right, `${k} ${text}: gana ${won} de 100`);
  }
});
