import "./workers.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { catchUp, roomFor, SUPPLY_CART } from "../../reglas/viveres.js";
import { town } from "./niebla.mjs";
import { past, revised, rules, ways } from "./past.mjs";
import {
  all,
  CAZADOR,
  GAUCHO,
  GRANADERO,
  groups,
  host,
  MILITIA,
  plus,
} from "./unidades.mjs";

const { deliverFood, recordHunger, spareFood } = await import(
  "../src/viveres.ts"
);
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
async function prepare(t, days = 1, extra = []) {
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
  await edit(
    [
      "UPDATE march SET trip=? WHERE id=1",
      [JSON.stringify({ mules: 1, food: 10 })],
    ],
    ...extra
  );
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
  assert.ok(path([122, 23], [125, 24]).cost > 0);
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

test("Antes del cambio se cruza el río derecho y la carreta de víveres busca un paso", () => {
  const from = [147, 130];
  const to = [148, 131];
  assert.equal(rule(601, ...from, ...to), 1);
  assert.deepEqual(path(from, to).cells, [from, to]);
  const { cells } = path(from, to, [], SUPPLY_CART);
  assert.ok(cells.length > 2);
  assert.ok(cells.some((cell) => rule(600, ...cell)));
  for (const [i, cell] of cells.entries()) {
    if (i) {
      assert.ok(rule(609, ...cells[i - 1], ...cell));
    }
  }
});

test("Las mulas de los cañones no cargan víveres y el tasajo se cuenta por su peso", () => {
  const troops = [1, 0, 0, 0, 1];
  const each = 2,
    mules = rule(313) + 1;
  const left = each * rule(292);
  assert.equal(roomFor(rule, troops, { each, mules }, left), rule(295));
  assert.equal(
    roomFor(rule, troops, { each, mules, dried: left }, left),
    Math.floor((rule(295) * rule(639, 3)) / rule(639, 4))
  );
  assert.equal(roomFor(rule, troops, { each, mules }, 10_000), 0);
  // Half a mule of fresh food and a quarter of dried meat, which weighs less.
  const half = rule(295) / 2;
  const meat = half * rule(639, 3);
  const both = { each, mules, dried: meat / 2 };
  assert.equal(
    roomFor(rule, troops, both, left + half + meat / 2),
    Math.floor(meat / 2 / rule(639, 4))
  );
  assert.equal(
    roomFor(rule, troops, { ...both, dried: meat }, left + half + meat),
    0
  );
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

test("Ni la columna ni la escolta pierden sus unidades por los víveres", async (t) => {
  const column = host([2, 3, 1], { [GAUCHO]: 4, [GRANADERO]: 2, [MILITIA]: 6 });
  // Nobody common stays at home, so the escort is of the units.
  const home = host([0, 0, 0], { [CAZADOR]: 5, [MILITIA]: 7 });
  const { ask, edit, saved } = await prepare(t, 1, [
    ["UPDATE town SET troops=? WHERE id=1", [JSON.stringify(home)]],
    [
      "UPDATE march SET troops=?, trip=? WHERE id=1",
      [JSON.stringify(column), JSON.stringify({ food: 10, mules: 9 })],
    ],
  ]);
  const count = async () => {
    const { march, town: towns } = await saved();
    const of = (ids) => march.filter((m) => ids(m)).map((m) => m.troops);
    return {
      cart: all(of((m) => m.id > 5)),
      column: all(of((m) => m.id === 1)),
      home: all([towns.find((x) => x.id === 1).troops]),
    };
  };
  await ask({ ...send, escolta: [4, 3, 0] });
  const going = await count();
  assert.deepEqual(
    going.cart,
    groups(host([0, 0, 0], { [CAZADOR]: 3, [MILITIA]: 4 }))
  );
  assert.deepEqual(plus(going.home, going.cart), groups(home));
  await edit([
    "UPDATE march SET arrive=? WHERE kind='abasto'",
    [Date.now() + 1500],
  ]);
  await wait(2000);
  const fed = (await ask()).marches.find((m) => m.id === 1);
  assert.ok(fed.viveres.food > 10, JSON.stringify(fed.viveres));
  await edit(["UPDATE march SET arrive=? WHERE id>5", [Date.now() - 1]]);
  await ask();
  const end = await count();
  assert.deepEqual(end.column, groups(column));
  assert.deepEqual(plus(end.home, end.cart), groups(home));
});

test("Los que se murieron de hambre quedan anotados por lo que eran", () => {
  const troops = host([4, 4, 4], { [CAZADOR]: 6, [MILITIA]: 8 });
  const left = host([2, 3, 4], { [CAZADOR]: 5, [MILITIA]: 6 });
  const fed = { troops: left, trip: {} };
  recordHunger({ troops, trip: { offered: true } }, fed);
  assert.deepEqual(
    plus(groups(left), groups(fed.trip.starved)),
    groups(troops)
  );
  // All of the units are dead, so the list of who is left is a short one.
  const last = { troops: [2, 3, 4, 0, 0], trip: {} };
  recordHunger({ troops: left, trip: { ...fed.trip, offered: true } }, last);
  assert.deepEqual(
    plus(groups(last.troops), groups(last.trip.starved)),
    groups(troops)
  );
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

test("Si ya llegaron, salieron del camino o se demoraron, nadie se queda con los víveres", () => {
  const now = Date.now();
  for (const [changes, why] of [
    [{ arrive: now }, "ya llegó"],
    [{ fy: 28 }, "alejó del camino"],
    [{ fx: 124 }, "No coincidieron"],
    [
      { fx: 124, trip: { food: 10, delayedAt: now - 5 } },
      "Una pelea demoró a la columna",
    ],
    [{ fx: 124, trip: { food: 10, delayedAt: now - 5000 } }, "No coincidieron"],
  ]) {
    const m = ride(1, "ataque", {
      trip: { food: 10 },
      depart: now - 1000,
      ...changes,
    })[1];
    const cart = ride(2, "abasto", {
      depart: now - 1000,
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
    trip: { food: 0, mules: 1, dried: 30 },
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
  assert.equal(saved.trip.dried, saved.trip.food);
  assert.equal(saved.trip.fedAt, now);
  assert.equal(cart.trip.wares[5], 0);
  assert.equal(cart.trip.food, 12);
});

test("El alimento y el tasajo de una tropa no se confunden al recibir ni al devolver", () => {
  const now = Date.now();
  const m = ride(1, "ataque", {
    trip: { food: 20, mules: 9, dried: 50 },
    depart: now,
  })[1];
  const cart = (dried, load) =>
    ride(2, "abasto", {
      x: 122,
      y: 22,
      trip: { follow: { id: 1, dried }, ...load.trip },
      loot: [load.fresh ?? 0, 0, 0, 0, 0],
    })[1];
  const world = {
    haste: 1,
    marches: () => new Map([[1, m]]),
    report: () => undefined,
    save: () => undefined,
  };
  // They had eaten all the fresh food, and some of the meat.
  deliverFood(world, cart(false, { fresh: 30 }), now);
  assert.deepEqual([m.trip.food, m.trip.dried], [50, 20]);
  const wares = [0, 0, 0, 0, 0, 2, 0];
  deliverFood(world, cart(true, { trip: { wares } }), now);
  const meat = 20 + 2 * rule(639, 4);
  assert.deepEqual([m.trip.food, m.trip.dried], [30 + meat, meat]);
  const spare = spareFood(m.trip);
  assert.equal(spare.loot[0], 30);
  assert.equal(spare.trip.wares[5], Math.floor(meat / rule(639, 4)));
  assert.equal(spareFood({ food: 9, offered: true }), undefined);
});

test("Mandar un solo alimento a cuatrocientos lanceros no cambia lo que come el pueblo", async (t) => {
  const { ask, saved } = await prepare(t, 4, [
    ["UPDATE march SET troops='[400,0,0,0,0]',x=122,y=23,fy=22 WHERE id=4", []],
    ["UPDATE march SET kind='ataque',trip='{\"light\":true}' WHERE id=5", []],
  ]);
  const before = (await ask()).towns[0].rates[0];
  for (const march of [4, 5]) {
    await ask(
      { ...send, march, food: 1, escolta: undefined },
      "come de tu pueblo"
    );
  }
  const after = await ask();
  assert.equal(after.towns[0].rates[0], before);
  assert.ok(before < -700);
  assert.ok(!after.marches.some((m) => m.kind === "abasto"));
  const tables = await saved();
  assert.ok(
    tables.march
      .filter((m) => [4, 5].includes(m.id))
      .every((m) => JSON.parse(m.trip).food === undefined)
  );
});

test("Al entregar comida a la guardia del puesto se levanta el límite de viaje corto", async (t) => {
  const { ask, saved } = await prepare(t, 4, [
    [
      'UPDATE march SET kind=\'cruce\',trip=\'{"food":1,"light":true,"fromPost":9}\' WHERE id=1',
      [],
    ],
  ]);
  await ask({ ...send, food: 3 });
  await wait(1300);
  await ask();
  const trip = JSON.parse((await saved()).march.find((m) => m.id === 1).trip);
  assert.ok(trip.food > 3 && trip.food <= 4);
  assert.equal(trip.light, undefined);
});

test("La entrega no crea provisiones si al llegar la tropa come del pueblo", () => {
  const now = Date.now();
  const m = ride(1, "refuerzo", { trip: {} })[1];
  const cart = ride(2, "abasto", {
    x: 122,
    trip: { follow: { id: 1 } },
    loot: [100, 0, 0, 0, 0],
  })[1];
  let reason;
  deliverFood(
    {
      marches: () => new Map([[1, m]]),
      report: (_, __, text) => {
        reason = text;
      },
    },
    cart,
    now
  );
  assert.equal(m.trip.food, undefined);
  assert.equal(cart.loot[0], 100);
  assert.ok(reason.includes("come de su pueblo"), reason);
});

test("Si hacés volver la carreta a mitad de camino vuelve toda la carga con su escolta", async (t) => {
  const { ask, edit } = await prepare(t, 4);
  const sent = await ask({ ...send, town: 3 });
  const cart = sent.marches.find((m) => m.kind === "abasto");
  await edit([
    "UPDATE march SET depart=?,arrive=? WHERE id=?",
    [Date.now() - hour, Date.now() + hour, cart.id],
  ]);
  const back = await ask({ op: "volver", march: cart.id });
  const home = back.marches.find((m) => m.kind === "comercio" && m.escolta);
  assert.equal(home.loot[0], 100);
  assert.equal(home.paraColumna, undefined);
  assert.equal(home.troops[0], 1);
  assert.equal(home.y, 23);
  assert.equal(back.marches.find((m) => m.id === 1).viveres.food, 10);
});

test("Si la columna pega la vuelta y la carreta pierde el pueblo de salida, la escolta lleva la comida a otro pueblo propio", async (t) => {
  const { ask, edit } = await prepare(t, 4);
  const sent = await ask({ ...send, town: 3 });
  const cart = sent.marches.find((m) => m.kind === "abasto");
  await ask({ op: "volver", march: 1 });
  await edit(
    ["UPDATE town SET owner='persona-1' WHERE id=3", []],
    ["UPDATE march SET x=124,arrive=? WHERE id=?", [Date.now() - 1, cart.id]]
  );
  const back = await ask();
  const home = back.marches.find((m) => m.kind === "comercio" && m.escolta);
  assert.equal(home.loot[0], 100);
  assert.equal(home.troops[0], 1);
  assert.equal(home.y, 22);
  assert.ok(back.reports.some((r) => r.text?.includes("dejó de marchar")));
});

for (const escorts of [true, false]) {
  test(
    escorts
      ? "Un asalto vence a la escolta de víveres y la carreta sigue sin carga"
      : "La carreta vuelve con todo si derrotan a la columna en camino",
    async (t) => {
      const { ask, edit, other } = await prepare(t, 4, [
        ["UPDATE player SET shield=0", []],
      ]);
      const sent = await ask({ ...send, town: 3 });
      const cart = sent.marches.find((m) => m.kind === "abasto");
      await edit([
        "UPDATE march SET kind='cruce',troops='[500,0,0,0,0]',x=122,y=?,trip=?,depart=?,arrive=? WHERE id=3",
        [
          escorts ? 23 : 22,
          JSON.stringify({ cut: { id: escorts ? cart.id : 1, raid: false } }),
          cart.depart - 1000,
          cart.depart + 1,
        ],
      ]);
      const fought = await ask();
      assert.ok(
        fought.reports.some(
          (r) => r.kind === "cruce" && r.text.includes("Ganó el atacante")
        ),
        JSON.stringify(fought.reports.slice(0, 2))
      );
      const journey = fought.marches.find((m) => m.id === cart.id);
      if (escorts) {
        assert.ok(!journey.escolta);
        assert.equal(journey.loot[0], 0);
        assert.ok(
          (await other()).marches.some(
            (m) => m.kind === "vuelta" && m.loot[0] >= 100
          )
        );
      } else {
        assert.equal(journey.loot[0], 100);
        assert.ok(!fought.marches.some((m) => m.id === 1));
      }
      await edit([
        "UPDATE march SET arrive=? WHERE id=?",
        [Date.now() - 1, cart.id],
      ]);
      const home = await ask();
      if (escorts) {
        assert.equal(home.marches.find((m) => m.id === 1).viveres.food, 10);
      } else {
        assert.ok(
          home.marches.some(
            (m) => m.kind === "comercio" && m.loot[0] === 100 && m.escolta
          )
        );
      }
    }
  );
}

for (const toll of [10, -1]) {
  test(
    toll > 0
      ? "El puesto cobra peaje a la carreta antes de entregar los víveres"
      : "La carreta de víveres vuelve si el paso está cerrado",
    async (t) => {
      const { ask, edit, other } = await prepare(t, 4, [
        ["UPDATE player SET shield=0", []],
        [
          "UPDATE march SET fx=125,x=126,arrive=? WHERE id=1",
          [Date.now() + 24 * hour],
        ],
        [
          "INSERT INTO post (id,owner,kind,x,y,name,town,troops,food,at,due,warned,refill,rules) VALUES (9,'persona-1',2,125,23,'El Cerrojo',2,'[2,0,0]',2000,?,?,0,0,?)",
          [
            Date.now() - hour,
            Date.now() + hour,
            JSON.stringify({
              faction: 3,
              friends: [0, 0],
              rest: [toll, toll],
              named: {},
              since: 0,
            }),
          ],
        ],
      ]);
      const sent = await ask({ ...send, escolta: undefined });
      const cart = sent.marches.find((m) => m.kind === "abasto");
      await edit([
        "UPDATE march SET depart=?,arrive=? WHERE id=?",
        [Date.now() - 60_000, Date.now() - 1, cart.id],
      ]);
      const after = await ask();
      const back = after.marches.find(
        (m) => m.kind === "comercio" && m.id !== 5
      );
      assert.ok(
        after.reports.some((r) => r.kind === (toll > 0 ? "peaje" : "cerrado")),
        JSON.stringify(after.reports.slice(0, 3))
      );
      if (toll > 0) {
        assert.equal((await other()).posts[0].chest[0], 10);
        assert.equal(back.loot[0], 36);
      } else {
        assert.equal(after.marches.find((m) => m.id === 1).viveres.food, 10);
        assert.equal(back.loot[0], 100);
      }
    }
  );
}

test("El parte al llegar cuenta a quienes murieron de hambre antes de recibir comida", async (t) => {
  const now = Date.now();
  const { ask, edit } = await prepare(t, 4, [
    ["INSERT INTO alianza(a,b,since) VALUES ('persona-0','persona-1',1)", []],
    [
      "UPDATE march SET kind='refuerzo',troops='[50,0,0,0,0]',x=128,y=25,depart=?,arrive=?,trip=? WHERE id=1",
      [
        now - 4 * hour,
        now + hour,
        JSON.stringify({
          food: 0,
          offered: true,
          gift: "persona-1",
          route: [122, 22, 0, 122, 22, 9000, 128, 25, 10_000],
        }),
      ],
    ],
  ]);
  await ask({ ...send, escolta: undefined });
  await wait(1300);
  const met = await ask();
  const column = met.marches.find((m) => m.id === 1);
  assert.equal(column.troops[0], 40);
  assert.ok(column.viveres.food > 0);
  assert.ok(!met.reports.some((r) => r.que === "hambre"));
  await edit(["UPDATE march SET arrive=? WHERE id=1", [Date.now() - 1]]);
  const home = await ask();
  const hunger = home.reports.filter((r) => r.que === "hambre");
  assert.equal(hunger.length, 1);
  assert.deepEqual(hunger[0].troops, [50, 0, 0]);
  assert.deepEqual(hunger[0].left, [40, 0, 0]);
});
