import assert from "node:assert/strict";
import { test } from "node:test";
import {
  chosen,
  factionSize,
  door,
  elective,
  gathers,
  keepsake,
  MAIN,
  shelf,
  welcome,
} from "../src/mundos.js";

const NOW = 1_800_000_000_000;
const one = { id: MAIN, name: "Mundo 1", haste: 1, opens: 0 },
  two = { id: "doble", name: "Mundo 2", haste: 2, opens: NOW - 1 },
  soon = { ...two, opens: NOW + 1 },
  undated = { ...two, opens: null };

test("With a single open world nobody has to choose", () => {
  assert.equal(chosen([one, soon], null, NOW), one);
  assert.equal(chosen([one, undated], "doble", NOW), one);
  assert.equal(chosen([], null, NOW), null);
});
test("With two, the first time is asked and then it is remembered", () => {
  assert.equal(chosen([one, two], null, NOW), null);
  assert.equal(chosen([one, two], "doble", NOW), two);
  assert.equal(chosen([one, two], "otro", NOW), null);
});

test("Each world keeps its own page of the book, and the first one keeps the old name", () => {
  const kept = new Map(),
    store = () => ({
      getItem: (k) => kept.get(k) ?? null,
      setItem: (k, v) => kept.set(k, v),
    });
  shelf(MAIN, store).setItem("libro", "1");
  shelf("doble", store).setItem("libro", "2");
  assert.deepEqual(
    [...kept],
    [
      ["libro", "1"],
      ["libro-doble", "2"],
    ],
  );
  assert.equal(shelf("doble", store).getItem("libro"), "2");
  // And another season begins with nothing read.
  for (const id of [MAIN, "doble"])
    assert.equal(shelf(id, store, 2).getItem("libro"), null);
  shelf(MAIN, store, 2).setItem("libro", "3");
  assert.equal(shelf(MAIN, store).getItem("libro"), "1");
  assert.equal(kept.get("libro-uno-t2"), "3");
});

test("A door tells the days people live, not those of the season", () => {
  const rule = (op, day) => (op === 73 ? 90 : 1810 * 12 + 4 + day),
    sign = { day: 4.2, online: 3, people: 1, mine: null };
  const show = (world, more = {}) =>
    door(world, { rule, shield: () => "", emblem: 0, now: NOW, ...more });
  assert.match(show(one, { sign }), /Día 5 de 90/);
  const fast = show(two, { sign });
  assert.match(fast, /Día 3 de 45/);
  assert.match(fast, /1 caudillo, 3 en línea/);
  assert.match(fast, /data-world="doble"/);
  // The season is only told from the second on, and so is what comes next.
  assert.doesNotMatch(show(one, { sign }), /temporada/);
  assert.match(
    show({ ...one, season: 2 }, { sign }),
    /Segunda temporada\. Velocidad normal/,
  );
  const over = show(one, { sign: { ...sign, day: 91, next: NOW } });
  assert.match(over, /La temporada terminó\. La próxima empieza el/);
  assert.match(show(undated), /Abre pronto/);
  assert.doesNotMatch(show(soon), /<button/);
  // Open, but it did not answer: nobody can enter, and it says so.
  assert.match(show(two), /No responde/);
  assert.match(
    show(two, { sign: { ...sign, mine: 4 } }),
    /Federales del Interior/,
  );
});

test("What is kept of a season is told in a line", () => {
  const mine = {
    world: MAIN,
    season: 1,
    faction: 3,
    place: 1,
    points: 1212,
    towns: 3,
    cities: 1,
    hero: 1,
  };
  assert.equal(
    keepsake(mine, [one, two]),
    "Mundo 1, primera temporada. Federales del Litoral, primeros. Diste 1.212 puntos y terminaste con 3 pueblos y 1 ciudad histórica. Fuiste de los tres que más le dieron a la facción ganadora.",
  );
  assert.equal(
    keepsake(
      {
        world: "doble",
        season: 12,
        faction: 1,
        place: 3,
        points: 0,
        towns: 1,
        cities: 0,
        hero: 0,
      },
      [one, two],
    ),
    "Mundo 2, temporada 12. Liga del Interior, tercera. No diste puntos y terminaste con 1 pueblo.",
  );
  // Nobody gathered anything: nobody had a place.
  assert.match(
    keepsake({ ...mine, place: 0, points: 0, hero: 0 }, [one]),
    /Litoral\. No diste/,
  );
  // Another season tells about the one before, and only of that world.
  const at = { ...one, season: 2 };
  assert.match(welcome(at, [mine], [one]), /1\.212 puntos/);
  assert.doesNotMatch(
    welcome(at, [{ ...mine, world: "doble" }], [one]),
    /puntos/,
  );
  assert.deepEqual([one, at, two].map(elective), [false, true, true]);
  // And beginning close to the faction is offered in the same ones.
  assert.deepEqual([one, at, two].map(gathers), [false, true, true]);
});

test("How big a faction is, beside the others", () => {
  const sizes = [12, 40, 80, 1, 0];
  assert.match(
    factionSize(sizes, 2),
    /width:100%.*80 caudillos, la más grande/,
  );
  assert.match(factionSize(sizes, 1), /width:50%.*40 caudillos</);
  assert.match(factionSize(sizes, 3), /1 caudillo</);
  assert.match(factionSize(sizes, 4), /width:0%.*Nadie todavía, la más chica/);
  // Nobody is the biggest of equals, and an empty world has no bars.
  assert.doesNotMatch(factionSize([5, 5, 1, 1, 1], 0), /la más/);
  assert.match(factionSize([0, 0, 0, 0, 0], 0), /width:0%.*Nadie todavía</);
  // A server from before says nothing.
  assert.equal(factionSize(undefined, 0), "");
});
