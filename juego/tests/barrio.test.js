import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import atlas from "../art/atlas.json" with { type: "json" };
import extra from "../art/pueblo.json" with { type: "json" };
import { PLACES } from "../../reglas/lugares.js";
import { census, grow, neighbourhood } from "../src/barrio.js";
import { Game } from "../src/game.js";
import {
  FIELDS,
  moved,
  paths,
  PLACED,
  pieces,
  plot,
  roadway,
  SITES,
  spot,
  stage,
} from "../src/plano.js";
import { land, shore } from "../src/shore.js";
import { Life } from "../src/vida.js";

const engine = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const MAPS = [0, 1, 2, 3],
  SEEDS = [1, 7, 230];
const all = (n) => new Array(17).fill(n);
// People and levels of a place as it grows.
const AGES = [
  [25, [1, 1, 1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
  [60, [3, 2, 2, 1, 1, 2, 1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0]],
  [200, [5, 4, 4, 3, 3, 5, 4, 3, 2, 3, 2, 0, 0, 0, 0, 0, 1]],
  [400, [7, 6, 6, 5, 5, 7, 7, 5, 4, 5, 4, 3, 3, 2, 0, 0, 3]],
  [784, all(10)],
];
const crowd = (people, more = {}) => census({ people, room: people, ...more });
const segment = (x, z, [a, b, c, d]) => {
  const [dx, dz] = [c - a, d - b],
    t = ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1),
    k = Math.max(0, Math.min(1, t));
  return Math.hypot(x - a - dx * k, z - b - dz * k);
};
const place = (map, [people, levels], o = {}) =>
  new Life({
    ...{ id: 7, map, levels, troops: [8, 4, 2], hero: true, tint: [1, 1, 1] },
    ...{ busy: [], solid: [], crowd: crowd(people) },
    ...o,
  });

test("El barrio es siempre el mismo y crece sin mover ninguna casa", () => {
  for (const map of MAPS)
    for (const seed of SEEDS) {
      const spots = (g) => g.houses.map((h) => [h.x, h.z]);
      let before = [];
      for (let n = 0; n <= 121; n++) {
        const now = grow(map, seed, { built: n, lived: n }, 2),
          again = grow(map, seed, { built: n, lived: n }, 4);
        assert.deepEqual(spots(now), spots(again), "la etapa no las mueve");
        assert.deepEqual(spots(now).slice(0, before.length), before);
        assert(now.houses.length - before.length <= 1, "de a una");
        before = spots(now);
      }
      assert(before.length >= 64, `${before.length} casas, mapa ${map}`);
      assert.equal(before.length, neighbourhood(map, seed).houses);
    }
  const [a, b] = [neighbourhood(1, 3), neighbourhood(1, 4)];
  assert.notDeepEqual(
    a.lots.map((l) => l.x),
    b.lots.map((l) => l.x),
    "cada pueblo tiene el suyo",
  );
});
test("Las casas de la obra no se enciman con nada, en ningún nivel", () => {
  const HOUSE = 6,
    trades = [1, 2, 3, 4];
  let seen = 0;
  for (const map of MAPS)
    for (let level = 1; level <= 10; level++)
      // At the pace of the town, ahead of it and behind it.
      for (const [own, rest] of [
        [level, level],
        [level, 10],
        [10, level],
      ]) {
        const levels = PLACES.map((_, n) => (n === HOUSE ? own : rest)),
          game = Game.village(engine, {
            ...{ map, civ: 3, hero: false, troops: [0, 0, 0] },
            levels: levels.slice(0, 10),
          }),
          { w } = game,
          built = game.all().map((i) => {
            const [x, z] = moved(w[i + 2], w[i + 3]);
            return { name: `edificio ${w[i]}`, kind: w[i], x, z, r: w[i + 6] };
          }),
          mine = built.filter((b) => b.kind === HOUSE);
        assert.equal(mine.length, Math.ceil(own / 2));
        for (const seed of SEEDS) {
          const hood = grow(map, seed, crowd(800), stage(levels)),
            others = [0, 1, 2].flatMap((chapel) =>
              pieces(map, levels, undefined, chapel, trades),
            );
          for (const h of mine)
            for (const p of [
              ...built,
              ...others,
              ...hood.houses,
              ...hood.things,
            ]) {
              if (p === h) continue;
              seen++;
              assert(
                Math.hypot(p.x - h.x, p.z - h.z) > h.r + p.r + 0.3,
                `casa en ${plot(h.x, h.z).map((v) => v.toFixed(1))} con ${p.name}, mapa ${map}, casas ${own}, el resto ${rest}`,
              );
            }
        }
      }
  assert(seen > 1e5);
});
test("Las casas y la gente a la vista salen de la población", () => {
  let last = { built: 0, out: 0 };
  for (let people = 0; people <= 800; people += 5) {
    const now = crowd(people);
    assert(now.built >= last.built && now.out >= last.out, `${people}`);
    assert(now.built - last.built <= 1, "de a poco");
    last = now;
  }
  assert(last.built > 100 && last.out > 80);
  // Whoever leaves, or dies, leaves the house behind.
  const full = census({ people: 300, room: 320 }),
    poor = census({ people: 120, room: 320 });
  assert.equal(full.built, full.lived);
  assert(poor.lived < full.lived / 2 && poor.built > poor.lived);
  const { houses } = grow(1, 7, poor, 3);
  assert(houses.some((h) => h.empty) && houses.some((h) => !h.empty));
  // Troops live there too, though they are not neighbours.
  assert(census({ people: 60, mouths: 60 }).lived > crowd(60).lived);
  // Ages count, and a saving card shows fewer.
  const young = [200, 200, 100, 100, 50, 50, 100, 100, 50, 50],
    old = [20, 20, 10, 10, 20, 20, 300, 300, 150, 150];
  assert(
    census({ people: 1000, folk: young }).kids >
      census({ people: 1000, folk: old }).kids,
  );
  assert(census({ people: 400 }, 1).out < census({ people: 400 }).out);
  assert(census({ people: 400 }, 2).out < census({ people: 400 }, 1).out);
});
test("Ninguna casa pisa edificios, calles, caminos, agua ni otra casa", () => {
  for (const map of MAPS) {
    const roads = roadway(map);
    assert(roads.length > 10);
    for (const seed of SEEDS)
      for (const [people, levels] of AGES) {
        const s = stage(levels),
          { houses, things, streets } = grow(map, seed, crowd(people), s),
          name = `mapa ${map}, semilla ${seed}, ${people} habitantes`,
          known = pieces(map, levels);
        for (const h of houses) {
          const at = `${h.name} en ${h.x.toFixed(1)}, ${h.z.toFixed(1)}, ${name}`;
          assert(land(map, h.x, h.z, h.r), `agua: ${at}`);
          assert(shore(map, h.x, h.z) > h.r, `orilla: ${at}`);
          for (const n of PLACED) {
            const [x, z] = SITES[n];
            const [u, v] = plot(
              h.x - x + spot(0, 0)[0],
              h.z - z + spot(0, 0)[1],
            );
            assert(
              Math.hypot(h.x - x, h.z - z) >
                h.r + (n === 0 || FIELDS.includes(n) ? 2.4 : 1),
              `obra ${n}: ${at}`,
            );
            // Nor does it stand between a building and whoever looks at it.
            if (!FIELDS.includes(n) && n !== 16)
              assert(
                !(Math.abs(u) < 1.2 && v > 0 && v < 2.6),
                `tapa la obra ${n}: ${at}`,
              );
          }
          for (const road of roads)
            assert(segment(h.x, h.z, road) > h.r + 0.3, `camino: ${at}`);
          for (const [a, b, c, d, w] of streets)
            if (w > 0.4)
              assert(
                segment(h.x, h.z, [a, b, c, d]) > h.r + 0.1,
                `calle: ${at}`,
              );
          for (const p of known)
            assert(
              Math.hypot(h.x - p.x, h.z - p.z) > (h.r + p.r) * 0.8,
              `${p.name}: ${at}`,
            );
          for (const other of houses)
            assert(
              other === h || Math.hypot(h.x - other.x, h.z - other.z) > 1.7,
              `otra casa: ${at}`,
            );
        }
        for (const p of [...houses, ...things]) {
          assert(
            p.name === "corral" || extra.pueblo[p.name] || atlas.campo[p.name],
            `no hay figura de ${p.name}`,
          );
          assert(land(map, p.x, p.z), `${p.name}, ${name}`);
        }
      }
  }
});
test("A cada casa se llega por la calle", () => {
  for (const map of MAPS)
    for (const age of [AGES[0], AGES[2], AGES[4]]) {
      const life = place(map, age),
        far = [];
      for (const h of life.houses) {
        const way = life.route(spot(-3.6, 2.5), [h.x + 0.3, h.z + 1.5]),
          end = way.at(-1);
        if (!end || Math.hypot(end[0] - h.x, end[1] - h.z) > 3)
          far.push([h.x.toFixed(1), h.z.toFixed(1)].join());
      }
      assert.deepEqual(far, [], `mapa ${map}, ${age[0]} habitantes`);
    }
});
test("Nadie atraviesa una casa, y cada cual vuelve a la suya", () => {
  for (const map of MAPS) {
    const life = place(map, AGES[3]);
    let indoors = 0;
    for (let t = 0; t < 900; t++) {
      life.step(0.1);
      for (const a of life.agents) {
        if (a.inside) indoors++;
        if (t % 10 || a.inside || !["errand", "play"].includes(a.go)) continue;
        const house = life.houses.find(
          // On the doorstep one is going in.
          (h) =>
            a.z < h.z + 0.6 && Math.hypot(h.x - a.x, h.z - a.z) < h.r * 0.6,
        );
        assert(
          !house,
          `${a.kind} sobre ${house?.name} en ${a.x.toFixed(1)}, ${a.z.toFixed(1)}, mapa ${map}`,
        );
        assert(land(map, a.x, a.z, 0.05));
      }
    }
    assert(indoors > 0, "alguien entró a su casa");
    assert(life.agents.some((a) => a.go === "play"));
  }
});
test("Una casa nueva se levanta a la vista, salvo que se pida quietud", () => {
  const levels = AGES[2][1],
    at = (people, o) => place(1, [people, levels], o);
  const before = at(200),
    after = at(213, { before }),
    fresh = after.houses.length - before.houses.length;
  assert(fresh > 0 && after.rising.length === fresh);
  const drawn = (life) => {
    let works = 0;
    life.show(
      (f) => (works += f === atlas.campo.obra),
      () => {},
      () => {},
    );
    return works;
  };
  assert.equal(drawn(after), fresh);
  for (let t = 0; t < 70; t++) after.step(0.1);
  assert.equal(after.rising.length, 0);
  assert.equal(drawn(after), 0);
  assert(!after.agents.some((a) => a.until), "los albañiles se van");
  for (const a of at(213, { before }).agents)
    if (a.inside)
      assert(
        a.home && Math.hypot(a.home.x - a.x, a.home.z - a.z) < 1,
        "sigue en su casa",
      );
  assert.equal(at(213, { before, still: true }).rising.length, 0);
  assert.equal(at(400, { before }).rising.length, 0, "nadie miraba");
});
test("El suelo solo se pinta otra vez cuando cambian las calles", () => {
  const levels = AGES[2][1],
    [a, b] = [place(1, [200, levels]), place(1, [201, levels])];
  assert.equal(a.plan.key, b.plan.key);
  assert.notEqual(a.plan.key, place(1, [230, levels]).plan.key);
  // And a trodden path reaches every door.
  for (const h of a.houses) assert(a.path(h.x, h.z + 1.1) < 1, h.name);
  assert(paths(levels)(30, 5) >= 3, "sin gente no hay calles allá");
});
test("El barrio es solo un adorno: la batalla no lo conoce", () => {
  const game = Game.village(engine, {
    ...{ map: 1, civ: 3, hero: false, troops: [0, 0, 0], levels: all(10) },
  });
  assert.equal(game.plan, undefined);
  assert.equal(game.life, undefined);
});
