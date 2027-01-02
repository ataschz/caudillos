import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  crossings,
  FEET,
  pathfinder,
  stopAt,
  stops,
  WARRIORS,
  WHEELS,
  wild,
} from "../src/caminos.js";
import { rulebook } from "../src/game.js";
import { onTheWay, rerouted, routes, strayed, through } from "../src/rutas.js";

const module = await WebAssembly.compile(
  await readFile(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(module),
  find = pathfinder(module);
const city = (n) => [rule(22, n, 0), rule(22, n, 1)];

test("Cada paso de la lista está en las reglas, y no falta ninguno", () => {
  const passes = stops.filter((s) => rule(600, s[0], s[1]));
  assert.equal(passes.length, rule(608));
  for (const [x, y, kind, name] of passes) {
    assert.equal([0, 1, 3, 4, 2][rule(600, x, y)], kind, name);
    assert(name.length > 4, `${x},${y}`);
  }
  // Nobody can tell apart two with the same name.
  assert.equal(new Set(passes.map((s) => s[3])).size, passes.length);
});
test("Un río grande se cruza solo por un paso, y sale en la ruta", () => {
  const [from, to] = [city(2), city(3)];
  for (const who of [FEET, WHEELS]) {
    const way = find(from, to, { who }),
      over = crossings(rule, way);
    assert(over.length > 0);
    for (let n = 3; n < way.route.length; n += 3) {
      const [a, b, , x, y] = way.route.slice(n - 3, n + 3);
      if (rule(601, a, b, x, y))
        assert(rule(600, a, b) || rule(600, x, y), `${x},${y}`);
    }
  }
  assert(
    find(from, to, { who: WARRIORS }).cost <= find(from, to).cost,
    "a los guerreros no los frena",
  );
});
test("Salir del camino cuesta más, y a las carretas más todavía", () => {
  const home = city(1);
  const [x, y] = [home[0] - 9, home[1] + 12];
  const [feet, wheels] = [FEET, WHEELS].map((who) =>
    find(home, [x, y], { who }),
  );
  assert(wheels.cost > feet.cost);
  assert(wild(rule, feet) > 0 && wild(rule, feet) <= 1);
  assert.equal(wild(rule, find(home, home)), 0);
});
test("Pasar por un lugar no cambia por dónde se sale ni adónde se llega", () => {
  const [from, to] = [city(1), city(5)],
    spot = onTheWay(from, to, []).at(-1);
  const way = find(from, to, { via: [spot.slice(0, 2)] }),
    cells = way.route.reduce(
      (all, v, n) => (n % 3 ? all : [...all, `${v},${way.route[n + 1]}`]),
      [],
    );
  assert(cells.includes(`${spot[0]},${spot[1]}`));
  assert.deepEqual(way.route.slice(-3), [...to, 10_000]);
  assert(way.cost >= find(from, to).cost - 1e-9);
});

const town = { id: 7, x: city(1)[0], y: city(1)[1] };
const memory = (kept) => {
  const store = { kept };
  return [
    store,
    () => ({
      getItem: () => store.kept,
      setItem: (_, v) => {
        store.kept = v;
      },
    }),
  ];
};
function desk({
  barriers = [],
  mates = new Set(),
  strangers = [],
  store,
  to = city(5),
  isRevised = true,
  ...more
} = {}) {
  const draft = {},
    trip = { t: town, x: to[0], y: to[1], trade: true, who: WHEELS, ...more };
  const on = {
    rule,
    draft,
    avoided: (_, thrifty) =>
      barriers.filter((p) => thrifty || p.asks < 0).map((p) => [p.x, p.y]),
    barriers: () => barriers,
    cities: () => [[...city(4), 0, "Santa Fe"]],
    find: ({ t, x, y }, how) => find([t.x, t.y], [x, y], how),
    name: (x, y) => stopAt(x, y)?.[3] ?? "",
    neighbours: () => [],
    pace: () => 1,
    revised: () => isRevised,
    seconds: (_, way) => way.cost * 1000,
    span: (s) => `${Math.round(s)} s`,
    mates: () => mates,
    strangers: () => strangers,
    toll: (n) => `${n} %`,
    trip: () => trip,
  };
  return { draft, lanes: routes(on, store ?? memory(null)[1]), trip };
}
const middle = () => {
  const { route } = find([town.x, town.y], city(5), { who: WHEELS }),
    n = Math.floor(route.length / 6) * 3;
  return { asks: 10, name: "La Cruz", x: route[n], y: route[n + 1] };
};

test("Ofrece la más corta, y otra que no paga si alguien cobra", () => {
  const alone = desk().lanes.chooser();
  assert.equal(alone.match(/name="modo"/g).length, 1);
  assert.match(alone, /La más corta/);
  assert.match(alone, /Sin peajes/);
  const { draft, lanes, trip } = desk({ barriers: [middle()] }),
    both = lanes.chooser();
  assert.equal(both.match(/name="modo"/g).length, 2);
  assert.match(both, /Paga 10 %/);
  assert.match(both, /La que menos paga/);
  assert.equal(lanes.voyage(trip).around.length, 0);
  lanes.write("modo", "barata");
  assert.equal(lanes.voyage(trip).around.length, 1);
  assert.equal(draft.ruta.modo, "barata");
  // To walk by one that is unavoidable is still a way.
  assert.deepEqual(lanes.take().ruta, { modo: "barata" });
});

test("Por tierra de aliados aparece con un pacto y evita a los demás", () => {
  const { x, y } = middle(),
    strangers = [[x, y]];
  assert.doesNotMatch(desk({ strangers }).lanes.chooser(), /tierra de aliados/);
  const { lanes, trip } = desk({ mates: new Set(["Juana"]), strangers });
  assert.match(lanes.chooser(), /Por tierra de aliados/);
  lanes.write("modo", "aliada");
  assert.deepEqual(lanes.voyage(trip).shy, strangers);
  // No more than the server takes, and the closest to where they go.
  const many = Array.from({ length: 400 }, (_, n) => [trip.x + n, trip.y]);
  const crowd = desk({ mates: new Set(["Juana"]), strangers: many });
  crowd.lanes.write("modo", "aliada");
  const { shy } = crowd.lanes.voyage(crowd.trip);
  assert.equal(shy.length, 300);
  assert.deepEqual(shy[299], many[299]);
});

test("La ruta se recuerda para cada destino, y la común no ocupa lugar", () => {
  const [store, open] = memory(null),
    first = desk({ store: open });
  first.lanes.take().keep();
  assert.equal(store.kept, null);
  const [x, y] = onTheWay([town.x, town.y], city(5), [])[3];
  first.lanes.write("via", `${x},${y}`);
  first.lanes.write("cierre", "esperar");
  const taken = first.lanes.take();
  assert.deepEqual(taken.ruta, { cierre: "esperar", por: [[x, y]] });
  taken.keep();
  const again = desk({ store: open });
  assert.deepEqual(again.lanes.take().ruta, taken.ruta);
  assert.deepEqual(desk({ store: open, to: city(4) }).lanes.take().ruta, {});
  again.lanes.drop(0);
  assert.deepEqual(again.lanes.take().ruta, { cierre: "esperar" });
  // What somebody else wrote there does not break anything.
  assert.deepEqual(desk({ store: memory("{")[1] }).lanes.take().ruta, {});
  assert.deepEqual(desk({ store: memory('{"a":1}')[1] }).lanes.take().ruta, {});
});
test("Nadie pide pasar por más lugares de los que se puede", () => {
  const { lanes } = desk();
  const spots = onTheWay([town.x, town.y], city(5), []).slice(0, rule(606));
  for (const [x, y] of spots) lanes.write("via", `${x},${y}`);
  const html = lanes.chooser();
  assert.equal(html.match(/data-via/g).length, rule(606));
  assert.doesNotMatch(html, /name="via"/);
});
test("Dice cuántos se van a quedar atrás, y el parte qué fue de ellos", () => {
  const wilds = desk({ men: 400, to: [town.x - 9, town.y + 12], trade: false });
  assert.match(wilds.lanes.chooser(), /fuera del camino/);
  assert.match(wilds.lanes.chooser(), /se quedan atrás unos \d+ soldados/);
  const few = desk({ men: 10, to: [town.x - 9, town.y + 12], trade: false });
  assert.match(
    few.lanes.chooser(),
    /puede quedar atrás 1 soldado: pasa \d+ de/,
  );
  const alone = desk({ men: 1, to: [town.x - 9, town.y + 12], trade: false });
  assert.doesNotMatch(alone.lanes.chooser(), /atrás/);
  assert.match(
    strayed({ kind: "rezagados", ill: 1, lost: 2 }),
    /1 se enfermó .*2 se perdieron y vuelven/,
  );
  assert.equal(strayed({ kind: "venta" }), "");
});

test("Cuando no hay ruta se sabe, y no se cuenta como una más", () => {
  // The corner of the map is open sea.
  assert.equal(find(city(1), [0, 0], { who: FEET }).isLost, true);
  assert(find(city(1), [0, 0], { who: FEET }).cost > 0);
  for (let n = 2; n <= rule(23, 2, 0); n++)
    if (rule(22, n, 0) > 0) assert.equal(find(city(1), city(n)).isLost, false);
});
test("Pasar por un lugar más no cambia los otros, y van en orden", () => {
  const { route } = find(city(1), city(5)),
    [a, b, c] = onTheWay(city(1), city(5), []).filter((_, n) => n % 3 === 1);
  const por = [a, c].map((s) => s.slice(0, 2)),
    all = through(route, por, b.slice(0, 2));
  assert.deepEqual(
    all,
    [a, b, c].map((s) => s.slice(0, 2)),
  );
  assert.equal(por.length, 2);
  assert.deepEqual(through(route, [], [3, 4]), [[3, 4]]);
});
test("Los partes dicen qué pasó con el camino", () => {
  const say = (r) =>
    rerouted(r, {
      name: (x, y) => stopAt(x, y)?.[3] ?? "",
      span: (s) => `${s} s`,
    });
  const [pass] = stops.filter((s) => s[2] === 1);
  const desvio = { kind: "desvio", por: [pass.slice(0, 2)], user: "Rosa" };
  assert(say(desvio).includes(`sin pasar por ${pass[3]}`));
  assert.match(say(desvio), /Rosa no los dejó pasar/);
  assert.match(say({ ...desvio, why: "oro" }), /No les alcanzó el oro/);
  assert.match(say({ kind: "cerrado", user: "Rosa", why: "peaje" }), /peaje/);
  assert.equal(say({ kind: "cerrado", user: "Rosa" }), "");
  assert.match(say({ every: 4, kind: "demora" }), /las 4 horas/);
  const stuck = say({ cause: "Te faltan 10.", every: 4, kind: "demora" });
  assert.match(stuck, /Te faltan 10\. Lo intenta de nuevo/);
  const lista = [
    { every: 4, from: "A", lasts: 5000, late: true, over: [pass], to: "B" },
    { every: 24, from: "B", lasts: 9000, late: false, over: [], to: "A" },
  ];
  const html = say({ kind: "envios", lista });
  assert(html.includes(`Cruza por ${pass[3]}`));
  assert.match(html, /5 s.*9 s/s);
  assert.equal(html.match(/Tarda más que/g).length, 1);
});
