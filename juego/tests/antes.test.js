import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import { horsemen, lesson, paceOf, saddled } from "../src/montados.js";
import { appetite, fewer, outfit } from "../src/provisiones.js";
import {
  attach,
  keep,
  paceIn,
  priceOf,
  treadOf,
  units,
} from "../src/unidades.js";

// Until the revision has a date, and until it comes, the board is the one of
// before the units. The tests about horses are those that were there.
keep({ revision: undefined });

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

test("Van tantos caballos como hay y como gente a pie", () => {
  assert.equal(saddled(town(40), [100, 0, 5], 60), 40);
  assert.equal(saddled(town(40), [10, 5, 5], 40), 15);
  assert.equal(saddled(town(40), [0, 0, 5], 40), 0);
  assert.equal(saddled({ troops: [1, 0, 0] }, [1, 0, 0], 3), 0);
});

test("Solo van más rápido si nadie va a pie", () => {
  assert.deepEqual(paceOf([60, 40, 0], 40), [2, 3]);
  assert.deepEqual(paceOf([60, 40, 0], 100), [4]);
  assert.deepEqual(paceOf([60, 0, 5], 0), [2, 4]);
  assert.deepEqual(paceOf([0, 0, 5], 0), [4]);
  assert.deepEqual(paceOf([0, 0, 0], 0), []);
});

test("La fila de caballos explica qué pasa con los que eligió", () => {
  const { row } = panels();
  const all = [100, 0, 0];
  assert.match(
    plain(row(town(40), { all, mounts: 40 }, true)),
    /A caballo: 40 lanceros\. A pie: 60 lanceros\. Van al paso de los de a pie\. .*mejor contra fusileros, peor contra lanceros/,
  );
  assert.match(
    plain(row(town(40), { all: [10, 5, 0], mounts: 15 }, true)),
    /Van todos a caballo.*fusileros se bajan/,
  );
  // To live in another town they do not fight.
  assert.doesNotMatch(plain(row(town(40), { all, mounts: 40 })), /pelean/);
  assert.equal(row(town(0), { all, mounts: 0 }), "");
  assert.equal(row(town(9, [0, 0, 5]), { all: [0, 0, 5], mounts: 0 }), "");
});

test("Se dice quién monta, quién camina y que el jinete ya tiene caballo", () => {
  const { line, row } = panels();
  const said = (all, mounts) =>
    plain(row(town(40), { all, mounts })).replace(/.*de 40 /, "");
  assert.equal(
    said([10, 5, 6], 5),
    "A caballo: 5 lanceros, más 6 jinetes con caballo propio. A pie: 5 lanceros y 5 fusileros. Van al paso de los de a pie.",
  );
  assert.equal(
    said([4, 9, 1], 7),
    "A caballo: 4 lanceros y 3 fusileros, más 1 jinete con caballo propio. A pie: 6 fusileros. Van al paso de los de a pie.",
  );
  assert.equal(
    said([1, 1, 0], 1),
    "A caballo: 1 lancero. A pie: 1 fusilero. Van al paso de los de a pie.",
  );
  // The guns are slower than anybody.
  assert.match(said([4, 0, 2, 0, 1], 2), /A pie: 2 .*paso de los cañones\.$/);
  assert.equal(
    said([4, 0, 2], 4),
    "Van todos a caballo, al paso de los jinetes.",
  );
  assert.match(
    said([4, 0, 2], 0),
    /^Los jinetes tienen caballo propio\. Con un/,
  );
  assert.match(said([4, 0, 0], 0), /^Con un caballo para cada uno/);
  // The same words for those who are on their way.
  assert.equal(line({ troops: [4, 0, 2] }), "");
  assert.equal(
    plain(line({ montados: 5, troops: [4, 9, 6] })),
    "A caballo: 4 lanceros y 1 fusilero, más 6 jinetes con caballo propio",
  );
  assert.equal(
    plain(line({ montados: 5, troops: [2, 1, 0] })),
    "A caballo: 2 lanceros y 1 fusilero. 2 caballos sueltos",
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
  const plenty = outfit(rule, [40, 0, 0], 6, false, 40),
    walking = outfit(rule, [40, 0, 0], 6, false);
  assert.ok(plenty.food > walking.food && plenty.mules >= walking.mules);
  const some = fewer(rule, {
    chosen: [40, 0, 0],
    hours: 6,
    more: false,
    mounts: 40,
    party: [0, 0, 0],
    stock: { food: plenty.food / 2, mules: 99 },
  });
  const load = outfit(rule, some, 6, false, some[0]);
  assert.ok(some[0] < 40 && load.food <= plenty.food / 2);
});

test("En el cuartel los lanceros aprenden otro oficio por la diferencia", () => {
  const { price } = lesson(rule, 4, 2, 5, town(0));
  assert.deepEqual(
    price,
    [0, 1, 2, 3, 4].map((r) =>
      Math.max(0, rule(8, 4, r, 2) - rule(8, 2, r, 2)),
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

test("Antes de la fecha no se ofrece milicia, ni unidades, ni doctrinas", () => {
  const { doctrine, haul, offered } = units({ faction: () => 2, rule });
  for (let land = 0; land <= 18; land++) assert.deepEqual(offered(land), []);
  assert.equal(doctrine() + haul({ x: 129, y: 185 }), "");
  keep({ revision: { abre: 2, desde: 1 } });
  assert.equal(offered(5).length, 4);
  assert.ok(doctrine() && haul({ x: 129, y: 185 }));
  keep({});
  assert.deepEqual(offered(5), []);
});

test("Los precios, el paso y el barro son los de antes", () => {
  const spots = [
    { x: 129, y: 185 },
    { x: 73, y: 96 },
  ];
  for (const k of [2, 3, 4, 3.5])
    for (const faction of [0, 1, 2, 3, 4]) {
      for (const spot of spots)
        assert.deepEqual(
          priceOf(rule, k, faction, spot),
          [0, 1, 2, 3, 4].map((r) => rule(8, k, r, faction)),
        );
      assert.equal(paceIn(rule, k, faction, 0), rule(12, k, faction, 0));
    }
  assert.ok(paceIn(rule, 2, 2, 0) > paceIn(rule, 4, 2, 0) * 1.3);
  assert.equal(treadOf(2), 2);
  // Whoever already has some of a unit still sees them.
  assert.equal(
    saddled(town(40), attach([9, 9, 0], [5, 0, 0, 0, 0, 0, 0, 3]), 40),
    10,
  );
});
