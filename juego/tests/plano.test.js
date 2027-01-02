import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LOTS, PLACES } from "../../reglas/lugares.js";
import { Game } from "../src/game.js";
import {
  COUNTRY,
  CRAFT,
  EAST,
  FIELDS,
  moved,
  paths,
  pieces,
  SITES,
  spot,
  stage,
  workOf,
} from "../src/plano.js";
import { land, shore } from "../src/shore.js";
import { Life } from "../src/vida.js";

const engine = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const levels = (n) => new Array(10).fill(n);
const everywhere = (n) => new Array(PLACES.length).fill(n);
const KINDS = [0, 1, 2, 3, 4]; // chacra, aserradero, mina, cantera, vaquería
const village = (map, l, troops = [12, 8, 3]) =>
  Game.village(engine, { map, civ: 3, hero: true, troops, levels: l });
const life = (map, l, o = {}) =>
  new Life({
    id: 7,
    map,
    levels: l,
    troops: [12, 8, 3],
    hero: true,
    tint: [1, 1, 1],
    busy: [],
    solid: [],
    ...o,
  });

test("Los edificios están donde dice el plano, en los cuatro terrenos", () => {
  for (const map of [0, 1, 2, 3]) {
    const game = village(map, levels(1), [0, 0, 0]),
      { w } = game,
      // The rules keep the places of the old turn, for the battles.
      places = game.all(0).map((i) => moved(w[i + 2], w[i + 3]));
    for (const [n, at] of SITES.entries()) {
      // Numbers that are kept for something else have no place.
      assert.equal(!!at, !!PLACES[n], `lugar ${n}`);
      if (!at) continue;
      const [x, z] = at;
      assert(land(map, x, z, 0.5), `obra ${n} en el mapa ${map}`);
      if (FIELDS.includes(n) || n === 8 || n >= 16) continue;
      assert(
        places.some(([a, b]) => Math.hypot(a - x, b - z) < 0.6),
        `obra ${n} en el mapa ${map}: ${JSON.stringify(places)}`,
      );
    }
  }
});
test("Un asentamiento crece hasta metrópoli, y con él su gente", () => {
  const seen = [1, 2, 4, 6, 8].map((n) => stage(levels(n)));
  assert.deepEqual(seen, [1, 1, 2, 3, 4]);
  assert.equal(stage([1, 1, 0, 0, 0, 1, 0, 0, 0, 0]), 0);
  let people = 0;
  for (let n = 1; n <= 10; n++) {
    const crowd = life(1, levels(n)).agents.filter(
      (a) => a.go === "errand",
    ).length;
    assert(crowd >= people, `nivel ${n}`);
    people = crowd;
  }
});
test("Nadie camina sobre el agua ni se pierde", () => {
  for (const map of [0, 1, 2, 3])
    for (const l of [[1, 1, 0, 0, 0, 1, 0, 0, 0, 0], levels(4), levels(10)]) {
      const place = life(map, l);
      for (let t = 0; t < 1200; t++) {
        place.step(0.1);
        for (const a of place.agents) {
          assert(Number.isFinite(a.x + a.z + a.angle + a.step), a.kind);
          if (t % 40 === 0 && a.go !== "drill")
            assert(
              land(map, a.x, a.z, 0.05),
              `${a.kind} ${a.go} en ${a.x.toFixed(1)}, ${a.z.toFixed(1)} mapa ${map}`,
            );
        }
      }
      for (const a of place.agents) assert(place.frame(a), a.kind);
    }
});
test("Cada lugar del campo muestra lo que hay y crece con el nivel", () => {
  for (const kind of KINDS)
    for (const n of FIELDS) {
      const lots = new Array(LOTS).fill(kind),
        only = (k) => everywhere(0).map((_, i) => (i === n ? k : 0)),
        own = (k) =>
          pieces(1, only(k), lots).filter(
            (p) =>
              Math.hypot(p.x - SITES[n][0], p.z - SITES[n][1]) < 6.5 &&
              (p.wild === null || p.wild === n),
          ),
        wild = own(0);
      // Before anybody works there, the land itself; later, none of it.
      assert(wild.length > 0 && wild.every((p) => p.wild === n), `obra ${n}`);
      assert(own(1).length > 0 && own(1).every((p) => p.wild === null));
      assert(own(10).length > own(1).length);
      assert(SITES[n][1] < 0);
      assert(paths(only(1), 1, lots)(...SITES[n]) < 0);
      const place = life(1, only(3), { lots });
      assert(place.agents.some((a) => a.kind === "peon"));
      assert.equal(place.sources.length, 1);
    }
});
test("Los caminos llegan solo a los lugares trabajados", () => {
  const none = paths(everywhere(0)),
    one = paths(everywhere(0).map((_, n) => (n === 15 ? 1 : 0)));
  for (const n of FIELDS) assert(none(...SITES[n]) > 1, `obra ${n}`);
  assert(one(...SITES[15]) < 0.2);
  for (const n of FIELDS.filter((n) => n !== 15))
    assert(one(...SITES[n]) > 1, `obra ${n}`);
});
test("Cada lado del campo entra en su encuadre y ningún lugar pisa a otro", () => {
  for (const n of FIELDS) {
    const [x, z] = SITES[n],
      [x1, z1, x2, z2] = COUNTRY[EAST.includes(n) ? 1 : 0];
    assert(x - 3 > x1 && x + 3 < x2 && z - 3 > z1 && z + 2 < z2, `obra ${n}`);
    for (const m of FIELDS)
      if (m !== n)
        assert(Math.hypot(x - SITES[m][0], z - SITES[m][1]) > 8, `${n} y ${m}`);
  }
});
test("Cualquier trabajo sirve en cualquier lugar, en los cuatro terrenos", () => {
  for (const map of [0, 1, 2, 3])
    for (const kind of KINDS)
      for (const level of [3, 10]) {
        const lots = new Array(LOTS).fill(kind),
          name = `tierra ${kind}, mapa ${map}, nivel ${level}`,
          place = life(map, everywhere(level), { lots, busy: [0, 10] });
        for (const n of FIELDS) {
          const near = (a) =>
            Math.hypot(a.x - SITES[n][0], a.z - SITES[n][1]) < 6;
          assert(land(map, ...SITES[n], 2.5), `obra ${n}, ${name}`);
          assert(shore(map, ...SITES[n]) > 3.5, `obra ${n}, ${name}`);
          assert(
            place.agents.some((a) => a.kind === "peon" && near(a)),
            `sin gente en la obra ${n}, ${name}`,
          );
          const way = place.route(spot(-3.6, -8), SITES[n]);
          assert(way.length > 0, `no se llega a la obra ${n}, ${name}`);
          assert(near({ x: way.at(-1)[0], z: way.at(-1)[1] }));
        }
        const count = (k) => FIELDS.filter((n) => workOf(n, lots) === k).length;
        assert(place.saws.length >= count(2), name);
        assert.equal(place.mills.length, count(3), name);
        for (let t = 0; t < 160; t++) {
          place.step(0.2);
          if (t % 20 === 0)
            for (const a of place.agents)
              if (a.go !== "drill")
                assert(
                  land(map, a.x, a.z, 0.05),
                  `${a.kind} ${a.go} en ${a.x.toFixed(1)}, ${a.z.toFixed(1)}, ${name}`,
                );
        }
        for (const a of place.agents) assert(place.frame(a), a.kind);
      }
});
test("La tierra sin trabajar se despeja cuando empieza la obra", () => {
  const lots = [2, 1, 4, 3, 0, 4, 1, 1, 0, 0, 0, 2, 3, 2],
    near = (l, n) => l.pieces.filter((p) => p.wild === n);
  const before = life(1, everywhere(0), { lots }),
    during = life(1, everywhere(0), { lots, busy: [0, 10, 11] });
  assert(near(before, 10).length > near(during, 10).length);
  assert(near(before, 11).length > near(during, 11).length);
  assert.equal(during.pieces.filter((p) => p.name === "obra").length, 3);
  const beasts = (l) => l.agents.filter((a) => a.kind === "vaca").length;
  assert(
    beasts(before) >
      beasts(
        life(1, everywhere(0), { lots: [2, 1, 2, 3, 0, 0, ...lots.slice(6)] }),
      ),
  );
});

test("Las afueras no cambian en nada una batalla", () => {
  // Whatever stands to the east, the armies find the same ten buildings.
  for (const map of [0, 1, 2, 3]) {
    const some = levels(6),
      full = [...some, ...everywhere(8).slice(10)],
      [a, b] = [village(map, some), village(map, full)];
    for (let n = 0; n < 40; n++) for (const g of [a, b]) g.advance(0.05);
    assert.deepEqual([...a.w], [...b.w], `mapa ${map}`);
  }
});

test("Cada nivel del aserradero se ve distinto, en cualquier lugar", () => {
  const lots = new Array(LOTS).fill(1),
    camp = FIELDS.filter((n) => workOf(n, lots) === 2);
  assert(camp.length > 10);
  for (const map of [0, 1, 2, 3])
    for (const n of camp) {
      const all = Array.from({ length: 10 }, (_, i) => {
        const only = everywhere(0).map((_, k) => (k === n ? i + 1 : 0)),
          { saws, agents } = life(map, only, { lots });
        for (const { high, men } of saws) {
          assert.deepEqual(
            men.map((a) => a.saw),
            high ? ["above", "below"] : ["saw", "saw"],
          );
          assert(men.every((a) => agents.includes(a)));
        }
        const things = pieces(map, only, lots)
          .filter((p) => p.wild === null)
          .map((p) => [p.name, p.scale]);
        return { saws: saws.map((s) => s.high).join(), things };
      });
      const looks = new Set(all.map((l) => JSON.stringify(l)));
      assert.equal(looks.size, 10, `obra ${n}, mapa ${map}`);
      // On the ground first, then high, and in the end two of them.
      assert.deepEqual(
        all.map((l) => l.saws),
        [
          ...new Array(3).fill("false"),
          ...new Array(4).fill("true"),
          ...new Array(3).fill("true,true"),
        ],
      );
    }
});
test("Sin figuras, la sierra se dibuja con su gente y nadie sale dos veces", () => {
  const place = life(1, everywhere(8), { lots: new Array(LOTS).fill(1) });
  const count = (body) => {
    let sprites = 0;
    const men = new Map();
    place.show(
      () => sprites++,
      () => {},
      () => {},
      (a) => {
        if (a.saw) men.set(a, (men.get(a) ?? 0) + 1);
        return body;
      },
    );
    assert.equal(men.size, place.saws.length * 2);
    assert([...men.values()].every((n) => n === 1));
    return sprites;
  };
  const others = place.agents.filter((a) => !a.saw && !a.inside).length;
  // One picture for each saw, against the log and its blade.
  assert.equal(count(null) - others, count(true) - place.saws.length);
});
test("Cada oficio con su herramienta: hacha, pico o azada", () => {
  const lots = new Array(LOTS).fill(1),
    tools = { 1: undefined, 2: "chop", 3: "pick", 4: "pick" };
  for (const kind of [1, 2, 3, 4]) {
    const n = FIELDS.find((f) => workOf(f, lots) === kind),
      only = everywhere(0).map((_, k) => (k === n ? 4 : 0)),
      hands = life(1, only, { lots }).agents.filter(
        (a) => a.kind === "peon" && a.go === "work",
      );
    assert(hands.length);
    assert.equal(hands[0].tool, tools[kind], `obra ${kind}`);
    if (kind === 2) assert(hands.every((a) => a.tool === "chop"));
  }
});
test("Cada nivel de la mina se ve distinto, en cualquier lugar", () => {
  for (const map of [0, 1, 2, 3])
    for (const n of FIELDS) {
      const lots = new Array(LOTS).fill(2);
      if (workOf(n, lots) !== 3) continue; // it is always something else
      const looks = Array.from({ length: 10 }, (_, i) => {
        const only = everywhere(0).map((_, k) => (k === n ? i + 1 : 0)),
          { mills } = life(map, only, { lots });
        return JSON.stringify([
          mills.length,
          pieces(map, only, lots)
            .filter((p) => p.wild === null)
            .map((p) => [p.name, p.scale]),
        ]);
      });
      assert.equal(new Set(looks).size, 10, `obra ${n}, mapa ${map}`);
    }
});

test("La chacra, la cantera y la vaquería ganan algo en cada nivel, en cualquier lugar", () => {
  for (const [lot, kind] of [
    [0, 1],
    [3, 4],
    [4, 10],
  ]) {
    const lots = new Array(LOTS).fill(lot),
      works = FIELDS.filter((n) => workOf(n, lots) === kind);
    assert(works.length > 10);
    for (const map of [0, 1, 2, 3])
      for (const n of works) {
        let before = new Set();
        for (let level = 1; level < 11; level++) {
          const only = everywhere(0).map((_, k) => (k === n ? level : 0)),
            things = new Set(
              pieces(map, only, lots)
                .filter((p) => p.wild === null)
                .map((p) => [p.name, p.x, p.z].join()),
            );
          assert(
            [...things].some((p) => !before.has(p)),
            `tierra ${lot}, obra ${n}, mapa ${map}, nivel ${level}`,
          );
          before = things;
        }
      }
  }
});

test("Con todas las obras al máximo, lo nuevo no se encima con nada", () => {
  const LATE =
    /^(noria|casco|granero|cosecha|molino|rastra|calera|grua|talladas|bebedero|yerra|estancia|barraca|graseria|carretacueros)$/;
  for (const map of [0, 1, 2, 3])
    for (const lots of [
      undefined,
      ...KINDS.map((k) => new Array(LOTS).fill(k)),
    ]) {
      const all = pieces(map, everywhere(10), lots).filter(
        (p) => p.wild === null && p.r > 0,
      );
      for (const a of all)
        if (LATE.test(a.name))
          for (const b of all)
            if (a !== b)
              assert(
                Math.hypot(a.x - b.x, a.z - b.z) > a.r + b.r - 0.8,
                `${a.name} y ${b.name}, mapa ${map}, tierra ${lots?.[0]}`,
              );
    }
});

test("El oficio de la tierra se ve en todos los niveles y no pisa nada", () => {
  const [x, z] = SITES[CRAFT];
  for (const map of [0, 1, 2, 3])
    for (const craft of [0, 4])
      for (let level = 1; level <= 10; level++) {
        const all = pieces(
            ...[map, everywhere(level), undefined, 2, [1, 2, 3, 5, 6, 7, 0]],
            ...[undefined, craft],
          ).filter((p) => p.wild === null && p.r > 0),
          [own, twin] = all.filter((p) => p.x === x && p.z === z);
        assert(own && !twin, `mapa ${map}, nivel ${level}`);
        assert.equal(own.name === "saladero", craft > 0);
        for (const b of all)
          assert(
            b === own || Math.hypot(x - b.x, z - b.z) > own.r + b.r,
            `${own.name} y ${b.name}, mapa ${map}, nivel ${level}`,
          );
      }
});

test("El horno, el lavadero y las barras no pisan nada de los vecinos", () => {
  const late = /^(fundicion|lavadero|barras)$/,
    // The ploughed land is flat and people walk on it, but it takes its room.
    size = (p) => (p.name === "surcos" ? 1.7 * p.scale : p.r);
  let seen = 0;
  for (const map of [0, 1, 2, 3])
    for (const n of FIELDS)
      for (const kind of KINDS) {
        const lots = new Array(LOTS).fill(kind);
        if ("lot" in PLACES[n]) lots[PLACES[n].lot] = 2;
        if (workOf(n, lots) !== 3) continue;
        const only = everywhere(0).map((_, k) => (k === n ? 10 : 0)),
          rest = everywhere(10).map((l, k) => (k === n ? 0 : l)),
          of = (l) => pieces(map, l, lots).filter((p) => p.wild === null),
          mine = of(only).filter((p) => late.test(p.name));
        assert.equal(mine.length, 3);
        for (const a of mine)
          for (const b of of(rest)) {
            seen++;
            assert(
              Math.hypot(a.x - b.x, a.z - b.z) > a.r + size(b) - 0.8,
              `${a.name} y ${b.name}, obra ${n}, mapa ${map}, tierra ${kind}`,
            );
          }
      }
  assert(seen > 1000);
});
