import assert from "node:assert/strict";
import test from "node:test";
import { past, revised, rules, ways } from "./past.mjs";

const NEW = "virreinato-2";
const HASTE = 700;
const HOUR = 3_600_000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const { drawn } = await import("../src/suerte.ts");
const rule = await rules();
const way = await ways();
const city = (n) => [rule(22, n, 0), rule(22, n, 1)];
const apart = ([a, b], [x, y]) => Math.max(Math.abs(a - x), Math.abs(b - y));
/** The closest place to a cell where there can be a town. */
const settle = ([x, y], far = 3) => {
  for (let d = far; d < 9; d++) {
    for (let i = -d; i <= d; i++) {
      for (let j = -d; j <= d; j++) {
        if (
          Math.max(Math.abs(i), Math.abs(j)) === d &&
          rule(24, x + i, y + j)
        ) {
          return [x + i, y + j];
        }
      }
    }
  }
  return assert.fail("There is no room there");
};
/** Santa Fe and Paraná, one in front of the other. */
const [west, east] = [settle(city(2)), settle(city(3))];
const LEVELS = [8, 1, 1, 1, 1, 6, 6, 0, 0, 6, 0, 0, 0, 0, 0, 0, 4];

const town = (id, owner, [x, y], more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: LEVELS,
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: new Array(5).fill(50_000),
    rest: 0,
    troops: [300, 200, 100, 0],
    x,
    y,
    ...more,
  },
];
async function open(t, rows, since = revised(0.0003)) {
  const { alive, write } = await past(t, {
    factions: [2],
    rows,
    world: NEW,
  });
  let world = await alive({ ...since, DOMINIOS_PRISA: String(HASTE) });
  const ask = async (order, refused) => {
    const { data, status } = await world.play(0, order);
    if (refused) {
      assert.equal(status, 409, JSON.stringify(order));
      assert.ok(data.error.includes(refused), data.error);
    } else {
      assert.equal(status, 200, `${JSON.stringify(order)} ${data.error}`);
    }
    return data;
  };
  const wait = async (what, most = 40_000) => {
    for (const end = Date.now() + most; Date.now() < end; ) {
      const state = await ask({ op: "estado" });
      if (what(state)) {
        return state;
      }
      await sleep(50);
    }
    return assert.fail(`Waited too long for ${what}`);
  };
  const reopen = async (haste, queries) => {
    await world.close();
    await write(queries.map((q) => (Array.isArray(q) ? q : [q, []])));
    world = await alive({ ...since, DOMINIOS_PRISA: String(haste) });
  };
  const edit = (...queries) => reopen(HASTE, queries);
  /** From here on time goes by as in the real world. */
  const calm = (...queries) => reopen(1, queries);
  await ask({ op: "estado" });
  return { ask, calm, edit, wait };
}
/** Every cell of a route, which only keeps its turns. */
const cellsOf = (route) => {
  const all = [];
  for (let n = 3; n < route.length; n += 3) {
    const [a, b, , x, y] = route.slice(n - 3, n + 3);
    const many = Math.max(1, Math.abs(x - a), Math.abs(y - b));
    for (let k = n > 3 ? 1 : 0; k <= many; k++) {
      all.push([
        Math.round(a + ((x - a) * k) / many),
        Math.round(b + ((y - b) * k) / many),
      ]);
    }
  }
  return all;
};
/** Steps over a river, and whether each of them is at a pass. */
const crossed = (route) => {
  const cells = cellsOf(route);
  return cells.flatMap((c, n) =>
    n && rule(601, ...cells[n - 1], ...c)
      ? [rule(600, ...cells[n - 1]) || rule(600, ...c)]
      : []
  );
};
/** Somewhere that one can ask to go by, a bit out of the way. */
const landmark = (from, to) => {
  const direct = new Set(way(from, to, [], 2).cells.map(String));
  for (let d = 4; d < 30; d++) {
    for (let i = -d; i <= d; i++) {
      for (let j = -d; j <= d; j++) {
        const spot = [from[0] + i, from[1] + j];
        if (
          Math.max(Math.abs(i), Math.abs(j)) === d &&
          rule(600, ...spot) &&
          !direct.has(String(spot))
        ) {
          return spot;
        }
      }
    }
  }
  return assert.fail("There is nowhere to go by");
};

test("Carts cross the Paraná by a pass, and by the one they were told", async (t) => {
  const { ask, calm, wait } = await open(t, [
    town(1, 0, west),
    town(2, 0, east, { res: [500, 500, 500, 500, 500] }),
  ]);
  const send = { goods: [500, 0, 0, 0, 0], op: "enviar", to: 2, town: 1 };
  let [cart] = (await ask(send)).marches;
  const over = crossed(cart.route);
  assert.ok(over.length > 0 && over.every(Boolean), `${over}`);
  const expected = way(west, east, [], 2).cost * rule(12, 0, 2, 0) * 1000;
  assert.ok(Math.abs(cart.arrive - cart.depart - expected / HASTE) < 3);
  await wait((s) => !s.marches.length);

  const spot = landmark(west, east);
  const ruta = { por: [spot] };
  [cart] = (await ask({ ...send, ruta })).marches;
  assert.ok(cellsOf(cart.route).some((c) => apart(c, spot) === 0));
  assert.ok(crossed(cart.route).every(Boolean));
  await wait((s) => !s.marches.length);
  // What is not a place to go by is not asked for.
  [cart] = (
    await ask({ ...send, ruta: { modo: "x", por: [[1, 1], 7] } })
  ).marches;
  assert.ok(Math.abs(cart.arrive - cart.depart - expected / HASTE) < 3);

  // Loads that leave on their own remember it.
  await calm("DELETE FROM march");
  let state = await ask({
    every: 24,
    goods: [500, 0, 0, 0, 0],
    op: "programar",
    ruta,
    to: 2,
    town: 1,
  });
  assert.ok(cellsOf(state.marches[0].route).some((c) => apart(c, spot) === 0));
  // It was due a moment ago, and takes hours to get there.
  await calm("DELETE FROM march", [
    "UPDATE convoy SET at=?",
    [Date.now() - 1000],
  ]);
  state = await ask({ op: "estado" });
  [cart] = state.marches;
  assert.ok(cellsOf(cart.route).some((c) => apart(c, spot) === 0));
});

test("A chasqui can tell those on the way to take another one", async (t) => {
  const far = settle(city(5));
  const { ask, edit, wait } = await open(t, [
    town(1, 0, west),
    town(2, 0, far),
  ]);
  await edit("UPDATE town SET riders=3");
  const [x, y] = far;
  let state = await ask({
    hero: false,
    kind: "refuerzo",
    op: "marchar",
    town: 1,
    troops: [10, 0, 0],
    x,
    y,
  });
  const [army] = state.marches;
  const order = { march: army.id, op: "desviar", x, y };
  await ask(order, "Ya van para ahí");
  await ask({ ...order, ruta: {}, x: x + 1 }, "solo les podés cambiar");
  const many = new Array(rule(606) + 1).fill(far);
  await ask({ ...order, ruta: { por: many } }, "como mucho");
  // Somewhere ahead of them, and not behind.
  const middle = way(west, far, [], 1).cells[24];
  const spot = landmark(middle, far);
  state = await ask({ ...order, ruta: { por: [spot] } });
  assert.ok(state.marches.find((m) => m.id === army.id).word.way);
  const rider = state.marches.find((m) => m.kind === "chasqui");
  assert.ok(rider.orden.way, "and not that they go to the same place");
  state = await wait((s) =>
    s.marches.some((m) => m.id === army.id && m.arrive !== army.arrive)
  );
  const { depart, route, ruta } = state.marches.find((m) => m.id === army.id);
  assert.equal(depart, army.depart);
  assert.deepEqual(ruta, { por: [spot] });
  assert.ok(cellsOf(route).some((c) => apart(c, spot) === 0));
  state = await wait((s) => !s.marches.length);
  assert.equal(state.reports[0].kind, "refuerzo");
});

test("Nobody is told to go by where they have already been", async (t) => {
  const far = settle(city(5));
  const { ask, calm } = await open(t, [town(1, 0, west), town(2, 0, far)]);
  await calm("UPDATE town SET riders=3");
  const [x, y] = far;
  let state = await ask({
    hero: false,
    kind: "refuerzo",
    op: "marchar",
    ruta: { cierre: "esperar", modo: "barata" },
    town: 1,
    troops: [10, 0, 0],
    x,
    y,
  });
  const [{ arrive, depart, id }] = state.marches;
  const behind = landmark(west, far);
  // They have done three quarters of it.
  const shift = "UPDATE march SET depart=depart-?, arrive=arrive-?";
  const gone = Math.round((arrive - depart) * 0.75);
  await calm([shift, [gone, gone]]);
  const order = { march: id, op: "desviar", x, y };
  await ask({ ...order, ruta: { por: [behind] } }, "ya lo dejaron atrás");
  state = await ask({ op: "estado" });
  assert.equal(state.marches.length, 1, "no chasqui left");
  assert.deepEqual(state.marches[0].ruta, {
    cierre: "esperar",
    modo: "barata",
  });

  // Asking again and again costs the world too much. Nothing else has to wait.
  for (let n = 0; n < 17; n++) {
    await ask({ ...order, ruta: { por: [behind] } }, "ya lo dejaron atrás");
  }
  await ask({ ...order, ruta: { por: [behind] } }, "muchas órdenes");
  await ask({ op: "construir", town: 1, what: 99 }, "no existe");
});

/** Two places with no road between them. */
function country() {
  for (let y = 190; y < 225; y += 2) {
    for (let x = 88; x < 120; x += 2) {
      const [from, to] = [
        [x, y],
        [x + 14, y + 3],
      ];
      if (
        rule(24, ...from) &&
        rule(24, ...to) &&
        way(from, to, [], 1).cells.every((c) => !rule(58, ...c))
      ) {
        return [from, to];
      }
    }
  }
  return assert.fail("There are roads everywhere");
}

test("Off the road some stay behind, and nobody on the way home", async (t) => {
  const [from, to] = country();
  const militia = [1400, ...new Array(10).fill(0)];
  const { ask, edit, wait } = await open(t, [
    town(1, 0, from, { troops: [1500, 1000, 500, 0, 0, ...militia] }),
    town(2, 0, to),
  ]);
  const troops = [1500, 1000, 500];
  let state = await ask({
    hero: false,
    kind: "refuerzo",
    op: "marchar",
    town: 1,
    troops,
    unidades: militia,
    x: to[0],
    y: to[1],
  });
  const [army] = state.marches;
  const hours = ((army.arrive - army.depart) * HASTE) / HOUR;
  const likely = rule(604, 3000, hours);
  assert.ok(likely >= 2, `${hours} horas`);
  state = await wait((s) => s.reports.some((r) => r.kind === "rezagados"));
  const told = state.reports.find((r) => r.kind === "rezagados");
  // Nothing is drawn here, so what is over does not count.
  const n = told.ill + told.lost;
  assert.ok(Math.abs(n - likely) < 1, `${n}, ${likely}`);
  assert.ok(Math.abs(told.ill - told.lost) <= 1);
  const sum = (list) => list.slice(0, 3).reduce((a, b) => a + b, 0);
  assert.equal(sum(state.towns.find((o) => o.id === 2).troops), 3600 - n);
  state = await wait((s) => !s.marches.length);
  assert.equal(sum(state.towns.find((o) => o.id === 1).troops), told.lost);
  // The militia stays behind as anybody else, and is still militia.
  const raw = (id) => state.towns.find((o) => o.id === id).troops[5] ?? 0;
  assert.ok(raw(2) < 1400 && raw(2) >= 1400 - n, `${raw(2)} de ${n}`);
  const all = raw(1) + raw(2);
  assert.ok(all <= 1400 && all >= 1400 - told.ill, `${all}`);

  // Those who left before it was so lose nobody, and keep their way.
  const before = sum(state.towns.find((o) => o.id === 2).troops);
  await edit([
    "INSERT INTO march (owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,depart,arrive,trip) VALUES ('persona-0','refuerzo',1,?,?,?,?,'[200,0,0,0]',0,'[0,0,0,0,0]','',0,?,?,?)",
    [
      ...to,
      ...from,
      Date.now() - 1e6,
      Date.now() + 2000,
      JSON.stringify({ route: [...from, 0, ...to, 10_000], side: 2 }),
    ],
  ]);
  state = await wait((s) => !s.marches.length);
  assert.equal(sum(state.towns.find((o) => o.id === 2).troops), before + 200);
});

test("What does not reach a whole soldier is drawn by lot", () => {
  const lots = (n) =>
    Array.from({ length: 1000 }, (_, k) => drawn(n, () => k / 1000));
  const all = (n) => lots(n).reduce((a, b) => a + b, 0) / 1000;
  for (const n of [0, 0.06, 0.5, 2, 2.25]) {
    assert.ok(Math.abs(all(n) - n) < 0.002, `${n}, ${all(n)}`);
    assert.ok(lots(n).every((k) => k === Math.floor(n) || k === Math.ceil(n)));
  }
  assert.equal(
    drawn(0.99, () => 1),
    0
  );
});
