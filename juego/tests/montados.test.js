import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import { horsemen, lesson, paceOf, saddled } from "../src/montados.js";
import { attach } from "../src/unidades.js";
import { appetite, fewer, outfit } from "../src/provisiones.js";

const module = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(module);
const plain = (html) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ ([.,:])/g, "$1")
    .trim();
const town = (horses, troops = [100, 20, 10], levels = 5) => ({
  id: 1,
  herd: { horses, mares: 0, mules: 0 },
  level: levels,
  res: [900, 900, 900, 900, 900],
  troops,
  x: 130,
  y: 185,
});
const panels = (draft = {}) =>
  horsemen({
    draft: { horses: 0, ...draft },
    rule,
    barracks: (t) => t.level,
    faction: () => 2,
    fmt: String,
    has: (t, r) => t.res[r],
    plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
    priceTag: (_, price) => `[${price}]`,
    spare: (t) => t.troops,
    takes: (_, s) => `${s} s`,
    tile: (name) => `[${name}]`,
  });

test("Van tantos caballos como hay y como fusileros a pie", () => {
  assert.equal(saddled(town(40), [5, 100, 5], 60), 40);
  assert.equal(saddled(town(40), [10, 5, 5], 40), 5);
  // Lancers and riders have their own, and so does mounted infantry.
  assert.equal(saddled(town(40), [9, 0, 5], 40), 0);
  const mixed = attach([0, 9, 0], [0, 0, 0, 0, 0, 0, 4]);
  assert.equal(saddled(town(40), mixed, 40), 5);
  assert.equal(saddled({ troops: [0, 1, 0] }, [0, 1, 0], 3), 0);
});

test("Solo van más rápido si nadie va a pie", () => {
  assert.deepEqual(paceOf([60, 40, 0], 39), [2, 3]);
  assert.deepEqual(paceOf([60, 40, 0], 40), [2, 4]);
  assert.deepEqual(paceOf([60, 0, 5], 0), [2, 4]);
  assert.deepEqual(paceOf([0, 0, 0], 0), []);
  // Cazadores go on foot, whatever horses the others take.
  const mixed = attach([0, 9, 0], [0, 0, 0, 0, 0, 0, 0, 4]);
  assert.deepEqual(paceOf(mixed, 5), [4, 27]);
});

test("La fila de caballos explica qué pasa con los que eligió", () => {
  const { line, row } = panels();
  const said = (all, mounts, attack) =>
    plain(row(town(40), { all, mounts }, attack)).replace(/.*de 40 /, "");
  assert.equal(
    said([10, 5, 6], 3),
    "A caballo: 3 fusileros. A pie: 2 fusileros. Van al paso de los de a pie.",
  );
  assert.equal(
    said([4, 2, 2], 2, true),
    "Van todos a caballo, al paso de los jinetes. Los fusileros se bajan para pelear.",
  );
  assert.match(said([4, 2, 2, 0, 1], 2), /paso de los cañones\.$/);
  assert.match(
    said([4, 2, 0], 0),
    /ya van montados\. Con un caballo para cada/,
  );
  // To live in another town they do not fight.
  assert.doesNotMatch(said([4, 2, 2], 2), /pelear/);
  const row0 = row(town(0), { all: [0, 9, 0], mounts: 0 });
  assert.equal(row0, "");
  assert.equal(row(town(9, [9, 0, 5]), { all: [9, 0, 5], mounts: 0 }), "");
  // The same words for those who are on their way.
  assert.equal(line({ troops: [4, 0, 2] }), "");
  assert.equal(
    plain(line({ montados: 5, troops: [4, 9, 6] })),
    "A caballo: 5 fusileros",
  );
  assert.equal(
    plain(line({ montados: 5, troops: [2, 3, 0] })),
    "A caballo: 3 fusileros. 2 caballos sueltos",
  );
  assert.equal(
    plain(line({ montados: 2, troops: [0, 0, 6] })),
    "2 caballos sueltos",
  );
});

test("Los caballos que llevan también comen", () => {
  const each = rule(7, 4) - rule(7, 2);
  assert.equal(
    appetite(rule, [10, 0, 0], 6),
    appetite(rule, [10, 0, 0]) + 6 * each,
  );
  const plenty = outfit(rule, [0, 40, 0], 6, false, 40),
    walking = outfit(rule, [0, 40, 0], 6, false);
  assert.ok(plenty.food > walking.food && plenty.mules >= walking.mules);
  const some = fewer(rule, {
    chosen: [0, 40, 0],
    hours: 6,
    more: false,
    mounts: 40,
    party: [0, 0, 0],
    stock: { food: plenty.food / 2, mules: 99 },
  });
  const load = outfit(rule, some, 6, false, some[1]);
  assert.ok(some[1] < 40 && load.food <= plenty.food / 2);
});

test("En el cuartel los lanceros aprenden otro oficio por la diferencia", () => {
  const { price } = lesson(rule, 4, 2, 5, town(0));
  assert.deepEqual(
    price,
    [0, 1, 2, 3, 4].map((r) =>
      Math.max(0, rule(673, 4, r, 2, 130, 185) - rule(673, 2, r, 2, 130, 185)),
    ),
  );
  const { school } = panels({ oficio: 4 });
  assert.match(plain(school(town(3))), /Tenés 100 lanceros.*caballo: tenés 3/);
  assert.match(school(town(3)), /data-alumnos="3"/);
  assert.match(school(town(0)), /Criar caballos/);
  // Without the barracks for it, or without lancers, there is nothing to say.
  assert.doesNotMatch(school(town(3, [9, 0, 0], 2)), />Jinetes</);
  assert.equal(school(town(3, [9, 0, 0], 1)), "");
  assert.equal(school(town(3, [0, 9, 0])), "");
  const [order] = panels({ oficio: 4, alumnos: 7 }).order(town(9));
  assert.deepEqual(order, {
    op: "especializar",
    town: 1,
    what: 4,
    count: 7,
  });
});

test("El parte cuenta a los lanceros que pelearon a caballo", () => {
  const { detail } = panels();
  assert.equal(detail({}), "");
  assert.match(
    detail({ astride: [30, 22] }),
    /30 de tus lanceros.*Quedaron 22/,
  );
  assert.match(detail({ astride: [1, 0], side: 1 }), /Uno de sus.*ninguno/);
});
