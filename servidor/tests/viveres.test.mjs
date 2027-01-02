import "./workers.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { catchUp, roomFor, SUPPLY_CART } from "../../reglas/viveres.js";
import { town } from "./niebla.mjs";
import { past, revised, rules, ways } from "./past.mjs";

const rule = await rules();
const path = await ways();
const hour = 3_600_000;
const start = [122, 22];
const ride = (id, kind = "ataque", more = {}) => [
  "march",
  {
    id,
    kind,
    owner: "persona-0",
    origin: 1,
    fx: start[0],
    fy: start[1],
    x: 125,
    y: 22,
    troops: [1, 0, 0, 0, 0],
    hero: 0,
    play: 0,
    loot: [0, 0, 0, 0, 0],
    name: "",
    depart: Date.now() - 1,
    arrive: Date.now() + hour,
    ...more,
  },
];
const send = {
  op: "viveres",
  march: 1,
  town: 1,
  food: 100,
  escolta: [1, 0, 0],
};
async function prepare(t, days = 1) {
  const { alive, write } = await past(t, {
    world: "virreinato-2",
    factions: [2, 3],
    rows: [
      town(1, 0, start),
      town(2, 1, [128, 25]),
      town(3, 0, [122, 23]),
      ride(1),
      ride(2, "vuelta"),
      ride(3, "ataque", { owner: "persona-1", origin: 2 }),
      ride(4, "refuerzo", { fy: 23, y: 23 }),
      ride(5, "comercio"),
    ],
  });
  let world = await alive();
  async function ask(order = { op: "estado" }, reason = undefined) {
    const { status, data } = await world.play(0, order);
    assert.equal(
      status,
      reason ? 409 : 200,
      JSON.stringify([order, data.error])
    );
    if (reason) {
      assert.ok(data.error.includes(reason), data.error);
    }
    return data;
  }
  async function edit(...queries) {
    await world.close();
    await write(queries);
    world = await alive(revised(days));
  }
  await ask();
  await ask(send, "Todavía");
  await edit([
    "UPDATE march SET trip=? WHERE id=1",
    [JSON.stringify({ mules: 1, food: 10 })],
  ]);
  return {
    ask,
    edit,
    saved: async () => (await world.ask("respaldo")).data.tables,
    other: async () => (await world.play(1, { op: "estado" })).data,
  };
}

test("Por camino hay acceso desde la celda vecina, pero no se puede cruzar el campo", () => {
  const road = path([122, 23], [125, 22], [], SUPPLY_CART);
  assert.ok(
    road.cost > 0 && road.cells.slice(1).every(([x, y]) => rule(58, x, y))
  );
  const last = path([122, 23], [125, 23], [], SUPPLY_CART);
  assert.ok(
    last.cost > 0 && last.cells.slice(1, -1).every(([x, y]) => rule(58, x, y))
  );
  assert.equal(path([122, 23], [125, 24], [], SUPPLY_CART).cost, -1);
  assert.equal(
    catchUp(
      [0, 0, 0, 4, 0, 10_000],
      0,
      60_000,
      (op, x) => (op === 58 ? Number(x === 3) : 1),
      { x: 3, y: 1 },
      500,
      (x) => (x > 1 ? { ms: 1, way: 1 } : undefined)
    )?.x,
    2
  );
});

test("Las mulas de los cañones no cargan víveres y el tasajo se cuenta por su peso", () => {
  const troops = [1, 0, 0, 0, 1];
  const each = 2,
    mules = rule(313) + 1;
  const left = each * rule(292);
  assert.equal(roomFor(rule, troops, { each, mules }, left), rule(295));
  assert.equal(
    roomFor(rule, troops, { each, mules, dried: true }, left),
    Math.floor((rule(295) * rule(639, 3)) / rule(639, 4))
  );
  assert.equal(roomFor(rule, troops, { each, mules }, 10_000), 0);
});

test("Desde el día del cambio la carreta alcanza solo a la tropa propia y vuelve con lo que sobra", async (t) => {
  const { ask } = await prepare(t);
  for (const march of [2, 3, 5]) {
    await ask({ ...send, march }, "columna tuya");
  }
  await ask({ ...send, march: 4 }, "come de tu pueblo");
  await ask({ ...send, food: 0 }, "cuántos");
  await ask({ ...send, food: 9_999_999 }, "carretas");
  const sent = await ask(send);
  assert.ok(!sent.cruce);
  assert.ok(sent.marches.some((m) => m.kind === "abasto" && m.escolta));
  await wait(2300);
  const end = await ask();
  const target = end.marches.find((m) => m.id === 1);
  assert.ok(target.viveres.food > 60 && target.viveres.food <= 64);
  assert.ok(
    end.reports.some(
      (r) => r.text?.includes("recibió") && r.text.includes("Vuelven")
    )
  );
  assert.ok(!end.marches.some((m) => m.kind === "abasto"));
});

test("Si la columna cambia de camino, la carreta trae todo de vuelta y avisa", async (t) => {
  const { ask, edit } = await prepare(t);
  const sent = await ask({ ...send, town: 3 });
  const cart = sent.marches.find((m) => m.kind === "abasto");
  assert.ok(cart && cart.arrive > cart.depart);
  await edit(
    [
      "UPDATE march SET trip=json_set(trip,'$.changedRoad',?) WHERE id=1",
      [Date.now()],
    ],
    ["UPDATE march SET arrive=? WHERE id=?", [Date.now() - 1, cart.id]]
  );
  const end = await ask();
  assert.equal(end.marches.find((m) => m.id === 1).viveres.food, 10);
  assert.ok(
    end.marches.some(
      (m) => m.kind === "comercio" && m.escolta && m.loot[0] === 100
    )
  );
  assert.ok(end.reports.some((r) => r.text?.includes("Cambió el camino")));
});

const { deliverFood } = await import("../src/viveres.ts");

test("Si ya llegaron, salieron del camino o se demoraron, nadie se queda con los víveres", () => {
  const now = Date.now();
  for (const [changes, why] of [
    [{ arrive: now }, "ya llegó"],
    [{ fy: 28 }, "alejó del camino"],
    [{ fx: 124 }, "No coincidieron"],
  ]) {
    const m = ride(1, "ataque", {
      trip: { food: 10 },
      depart: now - 1000,
      ...changes,
    })[1];
    const cart = ride(2, "abasto", {
      x: 122,
      y: 22,
      trip: { follow: { id: 1 } },
      loot: [100, 0, 0, 0, 0],
    })[1];
    let report = "";
    deliverFood(
      {
        marches: () => new Map([[1, m]]),
        report: (_owner, _t, text) => {
          report = text;
        },
      },
      cart,
      now
    );
    assert.ok(report.includes(why), report);
    assert.equal(cart.loot[0], 100);
    assert.equal(m.trip.food, 10);
  }
});
test("Después de un asalto entregan solo el tasajo que quedó, sin mezclar la comida de la escolta", () => {
  const now = Date.now();
  const m = ride(1, "ataque", {
    trip: { food: 0, mules: 1, dried: true },
    depart: now - 1000,
  })[1];
  const cart = ride(2, "abasto", {
    x: 122,
    y: 22,
    trip: {
      follow: { id: 1, dried: true },
      food: 12,
      wares: [0, 0, 0, 0, 0, 4, 0],
    },
  })[1];
  let saved;
  deliverFood(
    {
      haste: 1,
      marches: () => new Map([[1, m]]),
      report: () => undefined,
      save: (v) => {
        saved = v;
      },
    },
    cart,
    now
  );
  assert.equal(saved.trip.food, 4 * rule(639, 4));
  assert.equal(saved.trip.fedAt, now);
  assert.equal(cart.trip.wares[5], 0);
  assert.equal(cart.trip.food, 12);
});
