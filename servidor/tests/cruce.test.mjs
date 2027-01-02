import assert from "node:assert/strict";
import test from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { intercept } from "../../reglas/alcance.js";
import { WatchGrid } from "../src/cruce-guardias.ts";
import { row, town } from "./niebla.mjs";
import { past, rules } from "./past.mjs";
import "./workers.mjs";

const { chases, Crossings } = await import("../src/cruce.ts");
const rule = await rules();
const [a, b, c, far] = row(0, 5, 10, 60);
const empty = [0, 0, 0, 0, 0];
const hour = 3_600_000;
const ride = (id, kind = "venta", more = {}) => [
  "march",
  {
    id,
    kind,
    owner: "persona-1",
    origin: 2,
    fx: a[0],
    fy: a[1],
    x: c[0],
    y: c[1],
    hero: 0,
    play: 0,
    name: "",
    troops: empty,
    loot: [1000, 0, 0, 0, 0],
    depart: Date.now() - 1,
    arrive: Date.now() + hour,
    ...more,
  },
];
const attack = {
  op: "cruce",
  town: 1,
  march: 1,
  orden: "pelear",
  troops: [0, 0, 1],
};
async function open(t, rows = [], hours = 73, extra = []) {
  const { alive, write } = await past(t, {
    world: "virreinato-2",
    factions: [2, 3, 4],
    rows: [
      town(1, 0, a),
      town(2, 1, b),
      town(3, 1, c),
      town(4, 2, far),
      ...rows,
    ],
  });
  const wake = () =>
    alive(
      hours === null
        ? {}
        : {
            DOMINIOS_REVISION: new Date(
              Date.now() - hours * hour
            ).toISOString(),
          }
    );
  let world = await wake();
  const ask = async (n, order = { op: "estado" }, reason = "") => {
    const { status, data } = await world.play(n, { ...order, mapa: true });
    assert.equal(
      status,
      reason ? 409 : 200,
      JSON.stringify([order, data.error])
    );
    if (reason) {
      assert.ok(data.error.includes(reason), data.error);
    }
    return data;
  };
  const edit = async (queries) => {
    await world.close();
    await write(queries);
    world = await wake();
  };
  await ask(0);
  if (extra.length) {
    await edit(
      rows.some(([, m]) => m.id === 90)
        ? [["UPDATE town SET x=x+15 WHERE id=1", []], ...extra]
        : extra
    );
  }
  return {
    ask,
    edit,
    saved: async () => (await world.ask("respaldo")).data.tables,
  };
}

test("El alcance sigue cada recodo y llega antes que la columna", () => {
  const road = [0, 0, 0, 20, 0, 2500, 20, 20, 10_000];
  const first = intercept(road, 0, 100_000, (x, y) => ({
    ms: Math.hypot(x - 15, y) * 5000,
    way: 1,
  }));
  assert.ok(first && first.at < 25_000 && first.y === 0);
  assert.equal(
    intercept(road, 0, 100_000, () => ({ ms: 100_000, way: 1 })),
    undefined
  );
  assert.ok(
    intercept([0, 0, 0, 1, 0, 10_000], 0, 5000, () => ({ ms: 1001, way: 1 }))
  );
  assert.deepEqual(
    [rule(580), rule(581), rule(582), rule(583)],
    [2, 0.5, 2, 12]
  );
  assert.ok(rule(584, 1) < rule(584, 0));
});

test("Antes de abrir no se aceptan órdenes de cruce", async (t) => {
  const { ask } = await open(t, [ride(1)], 1);
  assert.equal((await ask(0)).cruce, undefined);
  await ask(0, attack, "Todavía");
  await ask(0, { op: "vigilar", town: 1, detener: true }, "Todavía");
});

test("La niebla, un pacto y la bienvenida frenan el cruce", async (t) => {
  const { ask, edit } = await open(t, [ride(1), ride(2, "chasqui")]);
  const seen = await ask(0);
  assert.equal(seen.map.armies.find((m) => m[0] === 1)[10], "carreta");
  assert.equal(seen.map.armies.find((m) => m[0] === 2)[7], "Chasqui");
  await ask(0, { ...attack, march: 2 }, "Ya no ves");
  await ask(2, { ...attack, town: 4 }, "Ya no ves");
  await ask(0, { ...attack, orden: "hostigar", troops: [0, 1, 0] }, "caballo");
  await edit([
    ["UPDATE player SET shield=? WHERE id='persona-1'", [Date.now() + hour]],
  ]);
  await ask(0, attack, "protección");
  await edit([
    ["UPDATE player SET shield=0", []],
    ["INSERT INTO alianza(a,b,since) VALUES('persona-0','persona-1',1)", []],
  ]);
  await ask(0, attack, "pacto");
});

test("Una carreta sin escolta entrega solo lo que cabe y le avisa al dueño", async (t) => {
  const { ask } = await open(t, [ride(1)], 73, [
    ["UPDATE player SET shield=? WHERE id='persona-0'", [Date.now() + hour]],
  ]);
  const before = await ask(0, attack);
  assert.ok(before.shield <= before.now);
  assert.equal(before.marches[0].kind, "cruce");
  await wait(1200);
  const owner = await ask(1);
  assert.equal(owner.marches[0].loot[0], 1000 - rule(11, 4));
  assert.ok(
    owner.reports.some(
      (r) =>
        r.kind === "cruce" &&
        r.text.includes("Persona0") &&
        r.text.includes("sin pelear")
    )
  );
  await ask(0, { ...attack, march: before.marches[0].id }, "Ya no ves");
});

test("Hostigar demora al viajero y cada vez saca menos", async (t) => {
  const { ask } = await open(t, [
    ride(1, "ataque", { troops: [0, 15, 0, 0, 0] }),
  ]);
  let m = (await ask(1)).marches[0];
  for (const previous of [0, 1]) {
    await ask(0, { ...attack, orden: "hostigar", troops: [0, 0, 5] });
    await wait(1200);
    const next = (await ask(1)).marches[0];
    assert.ok(next.arrive > m.arrive);
    assert.equal(
      next.loot[0],
      m.loot[0] - Math.floor(m.loot[0] * rule(584, previous))
    );
    assert.deepEqual(next.troops, m.troops);
    m = next;
  }
  await ask(0, attack, "agotaste");
});

test("La escolta sale con comida y la tropa puede dejar dicho que vuelva", async (t) => {
  const { ask } = await open(t, [
    ride(1, "refuerzo", { troops: [4, 0, 0, 0, 0] }),
  ]);
  const start = await ask(1);
  const result = await ask(1, {
    op: "enviar",
    town: 2,
    to: 3,
    goods: [5, 0, 0, 0, 0],
    escolta: [2, 0, 0],
  });
  const cart = result.marches.find((m) => m.kind === "comercio");
  assert.ok(cart.escolta && cart.viveres.food > 0);
  assert.equal(result.towns[0].troops[0], start.towns[0].troops[0] - 2);
  await ask(1, { op: "alcruzarse", march: 1, volver: true });
  await ask(0, attack);
  await wait(1200);
  const end = await ask(1);
  assert.ok(!end.marches.some((m) => m.id === 1));
  assert.ok(end.reports.some((r) => r.text?.includes("pegó la vuelta")));
});

test("Una denuncia retenida no rompe el pacto y solo la lee la guardia", async (t) => {
  const { ask, edit } = await open(t, [ride(1, "chasqui")]);
  const deadline = Date.now() + hour / 2;
  await edit([
    ["UPDATE player SET shield=? WHERE id='persona-0'", [deadline]],
    ["UPDATE town SET riders=2 WHERE id=2", []],
    [
      "INSERT INTO alianza(a,b,since,a_ends) VALUES ('persona-1','persona-2',1,1)",
      [],
    ],
    [
      "UPDATE march SET trip=? WHERE id=1",
      [
        JSON.stringify({
          held: "persona-0",
          carta: { what: "denuncia", who: "persona-2", since: 1, at: deadline },
        }),
      ],
    ],
  ]);
  const letters = (await ask(0)).cruce.letters;
  assert.equal(letters.length, 1);
  assert.equal(letters[0].to, "Persona2");
  assert.ok(letters[0].message.includes("Denuncia"));
  assert.equal((await ask(2)).cruce.letters.length, 0);
  const hold = { op: "chasquidetenido", march: 1, retener: true };
  await ask(2, hold, "siguió");
  const kept = await ask(0, hold);
  assert.ok(kept.shield <= kept.now);
  const unaware = await ask(1);
  assert.equal(unaware.pactos.vigentes[0].denunciado, true);
  assert.equal(unaware.marches[0].carta.que, "denuncia");
  await ask(0, hold, "siguió");
  await edit([["UPDATE march SET arrive=? WHERE id=1", [Date.now() - 1]]]);
  const end = await ask(1);
  assert.ok(end.reports.some((r) => r.text?.includes("no volvió")));
  assert.equal(end.towns[0].riders, unaware.towns[0].riders - 1);
  assert.equal(end.pactos.vigentes[0].denunciado, undefined);
  assert.ok(JSON.stringify(end.pactos).includes("Persona2"));
});

test("La escolta pelea y la carreta sigue con lo que queda", async (t) => {
  const { ask } = await open(
    t,
    [ride(1, "venta", { troops: [1, 0, 0, 0, 0] })],
    73,
    [
      [
        "UPDATE march SET trip=? WHERE id=1",
        [JSON.stringify({ guard: true, food: 30 })],
      ],
    ]
  );
  await ask(0, { ...attack, troops: [20, 10, 5] });
  await wait(1400);
  const end = await ask(1);
  const cart = end.marches.find((m) => m.id === 1);
  assert.ok(cart);
  assert.ok(cart.loot[0] < 1000);
  assert.ok(!cart.escolta);
  assert.deepEqual(cart.troops, empty);
  assert.ok(end.reports.some((r) => r.text?.includes("Bajas en el cruce")));
  assert.ok(end.reports.some((r) => r.text?.includes("Ganó el atacante")));
});

test("En un trato cada carreta se lleva su escolta", async (t) => {
  const { ask } = await open(t);
  const sold = await ask(0, {
    op: "ofrecer",
    town: 1,
    give: 0,
    given: 100,
    ask: 1,
    asked: 100,
    escolta: [1, 0, 0],
  });
  const buyer = await ask(1, {
    op: "aceptar",
    offer: sold.offers[0].id,
    town: 2,
    escolta: [0, 0, 2],
  });
  assert.deepEqual(buyer.marches[0].troops, [0, 0, 2, 0, 0]);
  assert.deepEqual((await ask(0)).marches[0].troops, [1, 0, 0, 0, 0]);
});

test("Dejar seguir el pedido de ayuda conserva la bienvenida y agota los intentos", async (t) => {
  const deadline = Date.now() + hour / 2;
  const { ask, saved } = await open(t, [ride(1, "chasqui")], 73, [
    ["UPDATE player SET shield=? WHERE id='persona-0'", [deadline]],
    [
      "UPDATE march SET trip=? WHERE id=1",
      [
        JSON.stringify({
          held: "persona-0",
          attempted: [-3, -2],
          carta: {
            what: "auxilio",
            at: deadline,
            who: "persona-2",
            town: 2,
            parte: { afuera: 350, cerrado: true, lealtad: 40, comida: 250 },
          },
        }),
      ],
    ],
  ]);
  const start = await ask(0, { op: "vigilar", town: 1, detener: true });
  assert.ok(start.cruce.places.includes(1));
  assert.ok(start.cruce.letters[0].message.includes("350"));
  const released = await ask(0, {
    op: "chasquidetenido",
    march: 1,
    retener: false,
  });
  assert.ok(released.shield > released.now);
  assert.equal((await ask(0)).cruce.letters.length, 0);
  assert.equal((await ask(1)).marches[0].carta.que, "auxilio");
  assert.deepEqual(
    JSON.parse((await saved()).march[0].trip).attempted,
    [-3, -2]
  );
  await ask(2, { op: "vigilar", town: 1, detener: true }, "tuyo");
});

test("Al entregar, los soldados vuelven sin llevarse la carga", async (t) => {
  const { ask, edit } = await open(t);
  const started = await ask(1, {
    op: "enviar",
    town: 2,
    to: 3,
    goods: [5, 0, 0, 0, 0],
    escolta: [2, 0, 0],
  });
  const cart = started.marches[0];
  await edit([
    ["UPDATE march SET arrive=? WHERE id=?", [Date.now() - 1, cart.id]],
  ]);
  const end = await ask(1);
  assert.ok(end.reports.some((r) => r.kind === "comercio" && r.loot[0] === 5));
  const guard = end.marches.find((m) => m.kind === "vuelta");
  assert.deepEqual(guard.troops, [2, 0, 0, 0, 0]);
  assert.deepEqual(guard.loot, empty);
  assert.equal(guard.origin, 2);
});

test("La guardia intenta una vez en ese lugar, aunque cambie la orden", async (t) => {
  const { ask, saved } = await open(t, [ride(1, "chasqui")]);
  const watch = { op: "vigilar", town: 1, detener: true };
  await ask(0, watch);
  await ask(0, { ...watch, detener: false }, "Esperá");
  const state = await ask(0);
  if (state.cruce.letters.length) {
    await ask(0, { op: "chasquidetenido", march: 1, retener: false });
  }
  await ask(0, watch);
  await ask(0);
  const trip = JSON.parse((await saved()).march[0].trip);
  assert.deepEqual(trip.attempted, [1]);
  assert.ok(!trip.stop);
});

const tripOf = (id, trip) => [
  "UPDATE march SET trip=? WHERE id=?",
  [JSON.stringify(trip), id],
];
const arm = (n) => [n, 0, 0, 0, 0];
const horses = (n) => [0, 0, n, 0, 0];
const pair = [
  "INSERT INTO alianza(a,b,since) VALUES ('persona-1','persona-2',1)",
  [],
];
const joining = { owner: "persona-2", origin: 4 };
const stored = (tables, id) =>
  JSON.parse(tables.march.find((m) => m.id === id).trip);
const dispatch = (troops, more = {}) =>
  ride(90, "cruce", {
    troops,
    owner: "persona-0",
    origin: 1,
    x: a[0],
    y: a[1],
    loot: empty,
    ...more,
  });
const duel = (raid = false, extra = {}) => [
  "UPDATE march SET trip=?,arrive=? WHERE id=90",
  [JSON.stringify({ cut: { id: 1, raid }, ...extra }), Date.now() - 1],
];
const army = () =>
  ride(8, "ataque", { owner: "persona-0", origin: 1, troops: arm(1) });

test("El cruce se abre a las 72 horas, no un minuto antes", async (t) => {
  const before = await open(t, [ride(1)], 72 - 1 / 60);
  await before.ask(0, attack, "Todavía");
  const after = await open(t, [ride(1)], 72);
  assert.ok(
    (await after.ask(0, attack)).marches.some((m) => m.kind === "cruce")
  );
});

test("En un cruce mutuo cada aliado descuenta sus bajas y queda su hospital", async (t) => {
  const { ask, saved } = await open(
    t,
    [
      ride(1, "cruce", { troops: [0, 5, 0, 0, 0] }),
      army(),
      ride(2, "ataque", { ...joining, troops: arm(60) }),
      dispatch(arm(1500)),
    ],
    73,
    [pair, tripOf(1, { cut: { id: 8, raid: false } }), duel()]
  );
  const friend = await ask(2);
  assert.ok(
    friend.reports.some((r) => r.text?.includes("Bajas en el cruce: 60"))
  );
  assert.ok(
    friend.reports.some((r) => r.text?.includes("Peleaste junto a Persona1."))
  );
  assert.ok(!friend.marches.some((m) => m.troops[0] > 0));
  const snapshot = await saved();
  assert.ok(snapshot.herido.some((w) => w.town === 4));
  assert.ok(!snapshot.march.some((m) => m.id === 2));
});

test("El que gana el cruce mutuo sigue buscando a su blanco y un jinete casi no lo demora", async (t) => {
  const march = ride(1, "cruce", { troops: horses(300) });
  const { ask, saved } = await open(
    t,
    [march, army(), dispatch(horses(1))],
    73,
    [tripOf(1, { cut: { id: 8, raid: false } }), duel()]
  );
  const end = await ask(1);
  assert.ok(end.reports.some((r) => r.text?.includes("Ganó la columna")));
  const winner = end.marches.find((m) => m.id === 1);
  assert.equal(winner.kind, "cruce");
  assert.equal(
    winner.arrive - march[1].arrive,
    Math.round((rule(587) * 60_000) / 300)
  );
  assert.equal(stored(await saved(), 1).cut.id, 8);
});

test("La tropa propia también defiende a la carreta y al lancero vecino", async (t) => {
  const { ask } = await open(
    t,
    [
      ride(1),
      ride(2, "ataque", { troops: arm(1) }),
      ride(3, "refuerzo", { troops: horses(500) }),
      dispatch(arm(20)),
    ],
    73,
    [duel()]
  );
  const state = await ask(1);
  assert.ok(state.reports.some((r) => r.text?.includes("Ganó la columna")));
  assert.ok(!state.reports.some((r) => r.text?.includes("Peleaste junto")));
  assert.equal(state.marches.find((m) => m.id === 1).loot[0], 1000);
  assert.ok(
    state.marches.find((m) => m.id === 3).arrive >
      state.marches.find((m) => m.id === 3).depart + hour
  );
});

test("La infantería responde, los sobrevivientes cargan lo que cabe y la demora depende de cuántos fueron", async (t) => {
  const target = ride(1, "ataque", {
    troops: [0, 500, 0, 0, 0],
    loot: [10_000, 0, 0, 0, 0],
  });
  const { ask, saved } = await open(t, [target, dispatch(horses(20))], 73, [
    duel(true),
  ]);
  const state = await ask(1);
  const m = state.marches[0];
  assert.equal(m.loot[0], 10_000 - 19 * rule(11, 4));
  assert.ok(
    m.arrive - target[1].arrive > 28_000 && m.arrive - target[1].arrive < 30_000
  );
  const home = (await ask(0)).marches.find((o) => o.kind === "vuelta");
  assert.equal(home.troops[2], 19);
  assert.equal(home.loot[0], 19 * rule(11, 4));
  assert.equal(stored(await saved(), 1).delays, m.arrive - target[1].arrive);
});

test("Un lancero suelto no persigue a nadie, y los fusileros responden igual", async (t) => {
  const march = (troops) => ({ hero: 0, trip: {}, troops });
  const attack = march(horses(20));
  for (const [troops, can] of [
    [[1, 500, 0, 0, 0], false],
    [[9, 500, 0, 0, 0], false],
    [[10, 500, 0, 0, 0], true],
    [[4, 0, 6, 0, 0], true],
    [[0, 500, 0, 0, 0], false],
  ]) {
    assert.equal(chases([march(troops)], attack), can, troops.join());
  }
  // Those who walk next to them in another column count too.
  assert.ok(chases([march([5, 9, 0, 0, 0]), march([5, 0, 0, 0, 0])], attack));

  const target = ride(1, "ataque", { troops: [1, 500, 0, 0, 0] });
  const { ask } = await open(t, [target, dispatch(horses(20))], 73, [
    duel(true),
  ]);
  const state = await ask(1);
  assert.deepEqual(state.marches[0].troops.slice(0, 3), [1, 500, 0]);
  const home = (await ask(0)).marches.find((o) => o.kind === "vuelta");
  assert.equal(home.troops[2], 19);
});

test("Una misma marcha no acumula más de una hora de demora", async (t) => {
  const target = ride(1, "ataque", { troops: [0, 100, 0, 0, 0] });
  const { ask, saved } = await open(t, [target, dispatch(horses(30))], 73, [
    tripOf(1, { delays: hour - 500 }),
    duel(true),
  ]);
  const state = await ask(1);
  assert.equal(state.marches[0].arrive - target[1].arrive, 500);
  assert.equal(stored(await saved(), 1).delays, hour);
});

test("El botín se descarga en casa una sola vez, incluidos los fusiles recuperados", async (t) => {
  const target = ride(1, "ataque", {
    troops: [0, 20, 0, 0, 0],
    loot: [0, 0, 0, 500, 0],
  });
  const { ask, edit, saved } = await open(
    t,
    [target, dispatch(arm(1500), { fx: b[0], fy: b[1], x: a[0], y: a[1] })],
    73,
    [["UPDATE town SET res=json_set(res,'$[3]',0) WHERE id=1", []], duel()]
  );
  const start = await ask(0);
  const back = start.marches.find((m) => m.kind === "vuelta");
  const rifles = stored(await saved(), back.id).rifles;
  assert.ok(rifles > 0);
  await edit([
    ["UPDATE march SET arrive=? WHERE id=?", [Date.now() - 1, back.id]],
  ]);
  for (const _ of [1, 2]) {
    const state = await ask(0);
    assert.equal(state.cruce.rifles, rifles);
    assert.equal(Math.floor(state.towns[0].res[3]), 500);
  }
});

test("Se recuperan los géneros de la carreta y del botín y parte de los fusiles que trae el ladrón", async (t) => {
  const { ask, saved } = await open(
    t,
    [ride(1, "vuelta", { troops: arm(1), loot: empty }), dispatch(arm(100))],
    73,
    [tripOf(1, { wares: [7, 0, 3], spoils: [5, 9, 0], rifles: 11 }), duel()]
  );
  const home = (await ask(0)).marches.find((m) => m.kind === "vuelta");
  const prize = stored(await saved(), home.id);
  assert.deepEqual(prize.spoils, [12, 9, 3]);
  assert.equal(prize.rifles, Math.floor(11 * rule(590)));
});

test("Al cambiar una guardia solo quedan cerca las que bordean el recorrido", () => {
  const grid = new WatchGrid(
    rule(580),
    Array.from({ length: 400 }, (_, i) => ({
      place: i + 1,
      since: 0,
      x: 10 * (i % 20),
      y: 10 * Math.floor(i / 20),
      owner: `persona-${i}`,
    }))
  );
  const nearby = () =>
    [...grid.near([0, 0, 0, 35, 0, 5000, 35, 19, 10_000])].map((g) => g.place);
  assert.ok(nearby().includes(4));
  assert.ok(nearby().length < 20);
  grid.remove(4);
  assert.ok(!nearby().includes(4));
  grid.add({ place: 400, owner: "persona-399", x: 35, y: 20, since: 1 });
  assert.ok(nearby().includes(400));
  assert.deepEqual(grid.places("persona-399"), [400]);
});

test("Al alojarse los prestados, el botín y los caballos vuelven al pueblo de ellos", async (t) => {
  const { ask, saved, edit } = await open(
    t,
    [
      ride(1, "refuerzo", {
        troops: arm(500),
        loot: empty,
        x: far[0],
        y: far[1],
      }),
      dispatch(horses(100), { loot: [0, 0, 0, 250, 0] }),
    ],
    73,
    [pair, tripOf(1, { gift: "persona-2" }), duel()]
  );
  const before = await ask(1);
  const host = (await ask(2)).towns[0].herd;
  const bounty = stored(await saved(), 1).bounty;
  assert.ok(bounty.horses > 0);
  assert.equal(bounty.goods[3], 250);
  await edit([["UPDATE march SET arrive=? WHERE id=1", [Date.now() - 1]]]);
  const end = await ask(1);
  assert.equal(
    end.towns[0].herd.horses,
    before.towns[0].herd.horses + bounty.horses
  );
  assert.equal((await ask(2)).towns[0].herd.horses, host.horses);
  assert.ok(!end.marches.length);
});

const fort = (owner = 1) => [
  "INSERT INTO post (id,owner,kind,x,y,name,town,troops,food,at,due,warned,refill,rules) VALUES (9,?,2,?,?,'El Cerrojo',?,'[2,0,0]',2000,?,?,0,0,?)",
  [
    `persona-${owner}`,
    a[0] + 4,
    a[1] + 1,
    owner + 1,
    Date.now() - hour,
    Date.now() + hour,
    JSON.stringify({
      faction: owner + 2,
      friends: [-1, -1],
      named: {},
      rest: [-1, -1],
      since: 0,
    }),
  ],
];
test("El refuerzo queda en el puesto y los animales tomados van al pueblo", async (t) => {
  const { ask } = await open(
    t,
    [
      ride(1, "refuerzo", {
        troops: arm(2),
        loot: empty,
        x: a[0] + 4,
        y: a[1] + 1,
      }),
    ],
    73,
    [
      fort(),
      [
        "UPDATE town SET herd=json_set(herd,'$.horses',0,'$.mules',0) WHERE id=2",
        [],
      ],
      tripOf(1, {
        bounty: { goods: empty, horses: 6, mules: 2 },
        horses: 6,
        mules: 2,
      }),
      ["UPDATE march SET arrive=? WHERE id=1", [Date.now() - 1]],
    ]
  );
  const end = await ask(1);
  assert.equal(end.posts[0].troops[0], 4);
  assert.equal(end.towns[0].herd.horses, 6);
  assert.equal(end.towns[0].herd.mules, 2);
});

test("Si falta la escolta, el vendedor recupera la carga y al comprador no le cuentan por qué", async (t) => {
  const { ask, edit } = await open(t);
  const sold = await ask(0, {
    op: "ofrecer",
    town: 1,
    give: 3,
    given: 100,
    ask: 1,
    asked: 100,
    escolta: [1, 0, 0],
  });
  await edit([["UPDATE town SET troops='[0,0,0,0,0]' WHERE id=1", []]]);
  await ask(
    1,
    { op: "aceptar", offer: sold.offers[0].id, town: 2 },
    "Ese trato ya no está"
  );
  const end = await ask(0);
  assert.equal(end.offers.length, 0);
  assert.ok(end.towns[0].res[3] >= sold.towns[0].res[3] + 100);
  assert.equal((await ask(1)).marches.length, 0);
});

const hold = (march) => ({ op: "chasquidetenido", march, retener: true });
test("La guardia sabe qué pueblo iba a espiar, el dueño puede llamarlo y ve la zona hasta la vuelta", async (t) => {
  const from = { fx: far[0], fy: far[1], depart: Date.now() - 40_000 };
  const { ask, edit, saved } = await open(
    t,
    [ride(1, "chasqui", from), ride(2, "venta", { ...joining, ...from })],
    73,
    [
      tripOf(1, {
        held: "persona-0",
        aim: { manner: "espiar", who: "persona-1", at: Date.now() + hour / 2 },
      }),
    ]
  );
  const guard = await ask(0);
  assert.equal(guard.cruce.letters[0].to, "Pueblo 3");
  assert.ok(!guard.map.armies.some((m) => m[0] === 2));
  const sees = async () =>
    assert.ok((await ask(1)).map.armies.some((m) => m[0] === 2));
  await sees();
  await ask(0, hold(1));
  await sees();
  const back = await ask(1, { op: "volver", march: 1 });
  assert.ok(!back.reports.some((r) => r.text?.includes("no volvió")));
  const id = back.marches[0].id;
  assert.ok(stored(await saved(), id).intercepted);
  await ask(1, { op: "volver", march: id }, "Ya está volviendo");
  await edit([["UPDATE march SET arrive=? WHERE id=?", [Date.now() - 1, id]]]);
  assert.ok((await ask(1)).reports.some((r) => r.text?.includes("no volvió")));
});

test("Una propuesta y una orden retenidas parecen seguir en camino y nunca se entregan", async (t) => {
  const at = Date.now() + hour / 2;
  const { ask, edit, saved } = await open(
    t,
    [
      ride(1, "chasqui"),
      ride(2, "chasqui"),
      ride(3, "ataque", { troops: arm(5) }),
    ],
    73,
    [
      [
        "INSERT INTO propuesta(id,owner,who,share,at,until) VALUES(23,'persona-1','persona-2',0,1,0)",
        [],
      ],
      tripOf(1, {
        held: "persona-0",
        carta: { what: "propuesta", id: 23, who: "persona-2", at },
      }),
      tripOf(2, { held: "persona-0", bid: { march: 3, x: b[0], y: b[1] } }),
      tripOf(3, { word: { at, x: b[0], y: b[1] } }),
    ]
  );
  const start = await ask(1);
  await ask(0, hold(1));
  await ask(0, hold(2));
  const state = await ask(1);
  assert.equal(state.pactos.mandadas[0].id, 23);
  assert.deepEqual(
    state.marches.find((m) => m.id === 3).word,
    start.marches.find((m) => m.id === 3).word
  );
  assert.equal(stored(await saved(), 3).word.blocked, true);
  await edit([
    ["UPDATE march SET trip=json_set(trip,'$.word.at',0) WHERE id=3", []],
    ["UPDATE march SET trip=json_set(trip,'$.carta.at',0) WHERE id=1", []],
  ]);
  assert.equal((await ask(1)).pactos.mandadas[0].until, 0);
  assert.equal((await ask(2)).pactos.recibidas.length, 0);
  assert.equal((await saved()).march.find((m) => m.id === 3).x, c[0]);
  await edit([
    ["UPDATE march SET arrive=? WHERE kind='chasqui'", [Date.now() - 1]],
  ]);
  const end = await ask(1);
  assert.equal(end.pactos.mandadas.length, 0);
  assert.ok(!end.marches.find((m) => m.id === 3).word);
});

test("Al abrirse paso por la fuerza se conservan el cruce, la retirada y los fusiles", async (t) => {
  const cut = { id: 5, raid: true };
  const { ask, saved } = await open(
    t,
    [
      ride(1, "cruce", {
        troops: arm(300),
        loot: empty,
        depart: Date.now() - hour * 0.26,
      }),
    ],
    73,
    [
      fort(0),
      tripOf(1, {
        side: 3,
        pass: "fuerza",
        route: [...a, 0, ...c, 10_000],
        cut,
        flee: true,
        rifles: 7,
        sorties: ["persona-2"],
        delays: 20,
      }),
    ]
  );
  const next = (await ask(1)).marches.find((m) => m.kind === "cruce");
  assert.ok(next && next.id !== 1);
  const onward = stored(await saved(), next.id);
  assert.deepEqual(onward.cut, cut);
  assert.equal(onward.flee, true);
  assert.equal(onward.rifles, 7);
  assert.deepEqual(onward.sorties, ["persona-2"]);
  assert.equal(onward.delays, 20);
});

test("Si dispersan a los que iban sin pedido no pasan hambre en la vuelta", async (t) => {
  const { ask, saved, edit } = await open(
    t,
    [
      ride(1, "refuerzo", {
        troops: arm(40),
        loot: empty,
        depart: Date.now() - 90_000,
      }),
      dispatch(horses(20)),
    ],
    73,
    [tripOf(1, { food: 2, offered: true, gift: "persona-2" }), duel(true)]
  );
  const state = await ask(1);
  const back = state.marches.find((m) => m.kind === "vuelta");
  assert.ok(back);
  assert.ok(!stored(await saved(), back.id).offered);
  await edit([
    ["UPDATE march SET depart=? WHERE id=?", [Date.now() - 13 * hour, back.id]],
  ]);
  // Lancers ride, and some may have fallen turning on those who harassed them.
  const [whole] = (await ask(1)).marches;
  assert.ok(whole.troops[0] > 20 && whole.troops[0] <= 40);
  assert.deepEqual(whole.troops, back.troops);
});

const { Guards } = await import("../src/cruce-chasquis.ts");

test("Con cuatrocientas guardias y trescientos chasquis se leen los puestos una vez", () => {
  const now = 1_000_000;
  const places = Array.from({ length: 400 }, (_, i) => ({
    place: i + 1,
    since: 0,
    x: 10 * (i % 20),
    y: 10 * Math.floor(i / 20),
    owner: `persona-${i + 1}`,
  }));
  const marches = new Map(
    Array.from({ length: 300 }, (_, i) => [
      i + 1,
      {
        id: i + 1,
        kind: "chasqui",
        owner: "otro",
        fx: 1,
        fy: i % 180,
        x: 190,
        y: i % 180,
        depart: now,
        arrive: now * 2,
        trip: {},
      },
    ])
  );
  let queries = 0,
    lookups = 0;
  const guards = new Guards({
    rows() {
      queries++;
      return places;
    },
    write: () => undefined,
    marches: () => marches,
    open: () => true,
    forbidden: () => assert.fail("Todavía no se cruzaron"),
    place() {
      lookups++;
      return { owner: "guardia", x: 4, y: 2 };
    },
    refuse: assert.fail,
  });
  for (const m of marches.values()) {
    guards.plan(m, now);
  }
  guards.set({ id: "guardia" }, 401, true, now);
  guards.set({ id: "guardia" }, 401, false, now + 3000);
  assert.equal(queries, 1);
  assert.equal(lookups, 2);
});

test("Aunque la guardia acierte siempre, una tercera no puede detener al chasqui", (t) => {
  const roll = t.mock.method(Math, "random", () => 0);
  const m = { ...ride(1, "chasqui")[1], trip: {} };
  const now = m.depart + 1;
  const posts = [1, 2, 3].map((place) => ({
    place,
    owner: "guardia",
    x: m.fx,
    y: m.fy,
    since: 0,
  }));
  const guards = new Guards({
    rows: () => posts,
    write: () => undefined,
    report: () => undefined,
    open: () => true,
    marches: () => new Map([[m.id, m]]),
    player: (id) => ({ id }),
    place: (id) => posts[id - 1],
    forbidden: () => false,
  });
  guards.plan(m, now);
  for (const id of [1, 2]) {
    assert.equal(m.trip.stop.place, id);
    guards.try(m.id, now);
    assert.equal(m.trip.held, "guardia");
    guards.decide({ id: "guardia" }, m.id, false, now);
  }
  assert.equal(m.trip.stop, undefined);
  m.trip.stop = { ...posts[2], at: now };
  guards.try(m.id, now);
  assert.equal(roll.mock.callCount(), 2);
  assert.equal(m.trip.held, undefined);
  assert.deepEqual(m.trip.attempted, [1, 2]);
});

test("La vuelta de una columna vencida pierde la marca de tropa sin pedido", () => {
  const m = {
    ...ride(1, "refuerzo", { troops: arm(5) })[1],
    trip: { offered: true, food: 40 },
  };
  const attack = {
    ...dispatch(arm(1500))[1],
    loot: [...empty],
    trip: { cut: { id: 1, raid: false } },
  };
  let back;
  const world = new Crossings({
    player: (id) => ({ id }),
    open: () => true,
    forbidden: () => false,
    marches: () => new Map([[1, m]]),
    prepare: (v) => v,
    report: () => undefined,
    home: () => undefined,
    back(_p, v) {
      back = v;
    },
    fallen: () => 0,
    ally: () => undefined,
  });
  world.meet({ id: attack.owner }, attack, m.depart + 1);
  assert.equal(back.trip.offered, undefined);
  assert.equal(back.trip.food, 0);
});

test("Cuando abandonás un pueblo se levanta la guardia de ese lugar", async (t) => {
  const { ask, edit, saved } = await open(t);
  const state = await ask(1, { op: "vigilar", town: 3, detener: true });
  assert.deepEqual(state.cruce.places, [3]);
  const at = Date.now() - 1;
  await edit([
    ["INSERT INTO corte(at,until) VALUES(0,?)", [at]],
    ["INSERT INTO eleccion(owner,town,at) VALUES('persona-1',2,?)", [at]],
  ]);
  const after = await ask(1);
  assert.deepEqual(
    after.towns.map((m) => m.id),
    [2]
  );
  assert.deepEqual(after.cruce.places, []);
  assert.deepEqual((await saved()).vigilar, []);
});

test("Perder un chasqui no anula la denuncia que mandó el otro caudillo", async (t) => {
  // Each of them knows where the other one lives, or nobody would ride.
  const met = (who, id, [x, y], user, faction) => {
    const what = [id, x, y, 0, faction, `Pueblo ${id}`, user, 10, 0];
    const towns = { [`${x},${y}`]: { at: Date.now(), what } };
    return [
      "INSERT OR REPLACE INTO known (owner,data) VALUES (?,?)",
      [who, JSON.stringify({ news: [], posts: {}, towns })],
    ];
  };
  const { ask, edit } = await open(t, [], 73, [
    pair,
    met("persona-1", 4, far, "Persona2", 4),
    met("persona-2", 2, b, "Persona1", 3),
  ]);
  const first = await ask(1, {
    op: "pactar",
    que: "denunciar",
    user: "Persona2",
  });
  const rider = first.marches.find((m) => m.carta).id;
  await edit([
    [
      "UPDATE march SET trip=json_set(trip,'$.held','persona-0') WHERE id=?",
      [rider],
    ],
  ]);
  await ask(0, hold(rider));
  const other = await ask(2, {
    op: "pactar",
    que: "denunciar",
    user: "Persona1",
  });
  assert.equal(other.pactos.vigentes[0].denunciado, true);
  assert.equal((await ask(1)).pactos.vigentes[0].denunciado, true);
  await edit([
    ["UPDATE march SET arrive=? WHERE id=?", [Date.now() - 1, rider]],
  ]);
  const sender = await ask(1);
  assert.ok(sender.reports.some((r) => r.text?.includes("no volvió")));
  assert.equal(sender.pactos.vigentes[0].denunciado, undefined);
  assert.equal((await ask(2)).pactos.vigentes[0].denunciado, true);
});

/** Carts, guns and then how many of those are of each unit, by its place. */
const units = (arms, all) => [
  ...arms,
  0,
  0,
  ...Array.from({ length: 11 }, (_, n) => all[n] ?? 0),
];
const [
  MUSKETS,
  BLANDENGUES,
  INFANTES,
  CAZADORES,
  LLANEROS,
  GRANADEROS,
  GAUCHOS,
] = [1, 3, 6, 7, 8, 9, 10];
const LOSSES =
  /^Bajas en el cruce: (\d+)\. Heridos que vuelven: (\d+)\.(?: Dispersos que se juntan otra vez: (\d+)\.)?/;
/** What somebody was told that they lost at a meeting, and got back. */
const losses = (state) =>
  state.reports.flatMap(({ text }) => {
    const found = LOSSES.exec(text ?? "");
    return found ? [found.slice(1).map((n) => Number(n ?? 0))] : [];
  });

test("Dos columnas que pelean juntas se reparten a todos los que quedan, con unidades o sin ellas", async (t) => {
  const columns = [
    [120, 80, 0, 0, 0],
    units([90, 60, 70], { [CAZADORES]: 40, [GAUCHOS]: 30, [LLANEROS]: 25 }),
  ];
  const { ask, saved } = await open(
    t,
    [
      ride(1, "ataque", { troops: columns[0] }),
      ride(2, "ataque", { ...joining, troops: columns[1] }),
      dispatch([150, 60, 60, 0, 0]),
    ],
    73,
    [pair, duel()]
  );
  const told = [...losses(await ask(1)), ...losses(await ask(2))];
  assert.equal(told.length, 2);
  const tables = await saved();
  const total = (list) => list.reduce((a, b) => a + b, 0);
  const gone = columns.map((before, n) => {
    const now = JSON.parse(tables.march.find((m) => m.id === n + 1).troops);
    // The common ones of each arm and each unit lose their own.
    for (const [place, was] of before.entries()) {
      const left = now[place] ?? 0;
      assert.ok(Number.isInteger(left) && left <= was, `${before} ${now}`);
      // Nearly in proportion to how many of them went.
      if (place > 4 && was) {
        assert.ok(left > was / 3, `${before} ${now}`);
      }
    }
    return total(before.slice(0, 3)) - total(now.slice(0, 3));
  });
  // Dead, hurt and scattered are those who are missing, and nobody else.
  assert.deepEqual(
    told.map(([n]) => n),
    gone
  );
  assert.ok(gone.every((n) => n > 0));
  const beds = total(
    tables.herido
      .filter((w) => w.town > 1)
      .map((w) => total(JSON.parse(w.troops).slice(0, 3)))
  );
  assert.equal(total(told.map(([, hurt, loose]) => hurt + loose)), beds);
});

test("Quien gana el cruce junta los fusiles de todos los que llevaban uno", async (t) => {
  const arms = {
    [BLANDENGUES]: 2,
    [CAZADORES]: 1,
    [GRANADEROS]: 2,
    [MUSKETS]: 1,
  };
  const found = {};
  for (const [unit, arm] of Object.entries(arms)) {
    const men = [0, 0, 0];
    men[arm] = 20;
    const { ask, saved } = await open(
      t,
      [
        ride(1, "ataque", { troops: units(men, { [unit]: 20 }) }),
        dispatch(horses(1500)),
      ],
      73,
      [duel()]
    );
    const home = (await ask(0)).marches.find((m) => m.kind === "vuelta");
    found[unit] = stored(await saved(), home.id).rifles ?? 0;
  }
  const line = found[CAZADORES];
  assert.ok(line > 0);
  // What the militia carries is old, and nobody wants it.
  assert.deepEqual(found, {
    [BLANDENGUES]: line,
    [CAZADORES]: line,
    [GRANADEROS]: line,
    [MUSKETS]: 0,
  });
});

test("En el cruce cada uno conserva sus unidades y la milicia dispersa se junta otra vez", async (t) => {
  const { ask, saved } = await open(
    t,
    [
      ride(1, "ataque", { troops: units([0, 0, 300], { [GAUCHOS]: 200 }) }),
      ride(2, "ataque", {
        ...joining,
        troops: units([400, 0, 0], { [LLANEROS]: 150 }),
      }),
      dispatch(units([0, 40, 0], { [MUSKETS]: 40 })),
    ],
    73,
    [pair, duel()]
  );
  const state = await ask(1);
  assert.ok(state.reports.some((r) => r.text?.includes("Ganó la columna")));
  const tables = await saved();
  for (const [id, arm, many, unit, n] of [
    [1, 2, 300, GAUCHOS, 200],
    [2, 0, 400, LLANEROS, 150],
  ]) {
    const troops = JSON.parse(tables.march.find((m) => m.id === id).troops);
    assert.ok(troops[arm] > many - 40 && troops[arm] <= many);
    assert.ok(troops[5 + unit] > n - 40 && troops[5 + unit] <= n);
    assert.ok(!stored(tables, id).rifles);
  }
  const loose = tables.herido.find((w) => w.town === 1 && w.loose);
  const back = JSON.parse(loose.troops);
  assert.ok(back[1] > 0 && back[5 + MUSKETS] === back[1]);
  assert.ok(
    (await ask(0)).reports.some((r) =>
      r.text?.includes(`se juntan otra vez: ${back[1]}.`)
    )
  );
});

test("Hostiga quien va montado: el lancero y el infante montado sí, el cazador no", async (t) => {
  const { ask } = await open(
    t,
    [ride(1, "ataque", { troops: [0, 15, 0, 0, 0] })],
    73,
    [
      [
        "UPDATE town SET troops=? WHERE id=1",
        [
          JSON.stringify(
            units([50, 50, 0], { [INFANTES]: 10, [CAZADORES]: 10 })
          ),
        ],
      ],
    ]
  );
  const raid = { ...attack, orden: "hostigar" };
  const only = (unit) =>
    Array.from({ length: 11 }, (_, n) => Number(n === unit));
  await ask(
    0,
    { ...raid, troops: [0, 1, 0], unidades: only(CAZADORES) },
    "caballo"
  );
  const before = (await ask(0)).towns[0].troops;
  const after = await ask(0, {
    ...raid,
    troops: [1, 1, 0],
    unidades: only(INFANTES),
  });
  const left = after.towns[0].troops;
  assert.deepEqual([left[0], left[1]], [before[0] - 1, before[1] - 1]);
  assert.equal(left[5 + INFANTES], before[5 + INFANTES] - 1);
  assert.equal(left[5 + CAZADORES], before[5 + CAZADORES]);
  await ask(0, { ...raid, troops: [1, 0, 0] });
});

test("De un puesto salen las unidades que se eligen y vuelven como eran", async (t) => {
  const { ask } = await open(
    t,
    [ride(1, "venta", { fx: a[0] + 4, fy: a[1] + 1 })],
    73,
    [
      fort(0),
      [
        "UPDATE post SET troops=? WHERE id=9",
        [JSON.stringify(units([2, 3, 0], { [INFANTES]: 1, [LLANEROS]: 2 }))],
      ],
    ]
  );
  const only = (unit, n) =>
    Array.from({ length: 11 }, (_, k) => (k === unit ? n : 0));
  const [{ troops: guard }] = (await ask(0)).posts;
  const order = { ...attack, post: 9, troops: [1, 0, 0] };
  await ask(0, { ...order, unidades: only(LLANEROS, 3) }, "esa guardia");
  await ask(0, { ...order, unidades: only(0, 0) }, "esa guardia");
  const out = await ask(0, { ...order, unidades: only(LLANEROS, 1) });
  const left = out.posts[0].troops;
  assert.deepEqual([left[0], left[1]], [1, 3]);
  assert.equal(left[5 + LLANEROS], 1);
  assert.equal(left[5 + INFANTES], 1);
  await wait(2300);
  const back = await ask(0);
  assert.ok(!back.marches.length);
  assert.deepEqual(back.posts[0].troops, guard);
});

for (const kind of [2, 4]) {
  test(`La guardia de ${kind === 4 ? "un paso" : "un puesto"} detiene chasquis y vuelve al mismo lugar después del cruce`, async (t) => {
    const { ask, saved } = await open(
      t,
      [ride(1, "venta", { fx: a[0] + 4, fy: a[1] + 1 })],
      73,
      [
        fort(0),
        ["UPDATE post SET kind=?,chest='[0,700,0,0,0]' WHERE id=9", [kind]],
        [
          "UPDATE town SET levels=json_set(levels,'$[0]',?) WHERE id=1",
          [rule(55, 2, 2)],
        ],
      ]
    );
    const start = await ask(0, { op: "vigilar", post: 9, detener: true });
    assert.ok(start.cruce.places.includes(-9));
    await ask(1, { op: "vigilar", post: 9, detener: true }, "tuyo");
    await ask(0, { ...attack, post: 8 }, "puesto");
    await ask(0, { ...attack, post: 9 }, "esa guardia");
    const order = { ...attack, post: 9, troops: [1, 0, 0] };
    await ask(0, { ...order, hero: true }, "esa guardia");
    await ask(0, { ...order, troops: [2, 0, 0] }, "un soldado");
    const out = await ask(0, order);
    assert.deepEqual(out.limits.puesto, [1, 1]);
    assert.equal(out.posts[0].chest[1], 700);
    assert.equal(out.posts[0].troops[0], 1);
    assert.deepEqual(out.towns[0].troops, start.towns[0].troops);
    const sent = (await saved()).march.find((m) => m.kind === "cruce");
    assert.deepEqual([sent.fx, sent.fy], [a[0] + 4, a[1] + 1]);
    await wait(2300);
    const back = await ask(0);
    assert.equal(back.posts[0].troops[0], 2);
    assert.equal(back.posts[0].chest[1], 700);
    assert.ok(back.posts[0].chest[0] > 0);
    assert.deepEqual(back.towns[0].troops, start.towns[0].troops);
    assert.ok(!back.marches.length);
  });
}

test("La escolta queda fija y si faltan soldados sale la carreta sola con aviso", async (t) => {
  const { ask, edit } = await open(t, [], 73, [
    ["UPDATE town SET res='[1000,0,1000,0,0]' WHERE id=3", []],
  ]);
  const escolta = [2, 0, 0];
  const out = await ask(1, {
    op: "programar",
    town: 2,
    to: 3,
    every: 4,
    goods: [0, 100, 0, 0, 0],
    escolta,
  });
  assert.ok(out.marches[0].escolta);
  assert.deepEqual(out.convoys[0].escolta, escolta);
  await edit([
    ["DELETE FROM march", []],
    ["UPDATE town SET troops='[1,0,0,0,0]' WHERE id=2", []],
    ["UPDATE convoy SET at=?", [Date.now() - 1]],
  ]);
  const next = await ask(1);
  assert.ok(!next.marches[0].escolta);
  assert.ok(next.reports.some((r) => r.text?.includes("sin escolta")));
  assert.deepEqual(next.convoys[0].escolta, escolta);
});

test("El puesto recibe sus víveres automáticos con la escolta elegida", async (t) => {
  const { ask, edit } = await open(t, [], 73, [fort(0)]);
  const escolta = [1, 0, 0];
  const start = await ask(0, {
    op: "abastecer",
    town: 1,
    post: 9,
    food: 100,
    repetir: true,
    ya: false,
    escolta,
  });
  assert.deepEqual(start.posts[0].escolta, escolta);
  await edit([["UPDATE post SET due=?,food=1 WHERE id=9", [Date.now() - 1]]]);
  const out = await ask(0);
  assert.ok(out.marches.some((m) => m.kind === "abasto" && m.escolta));
});

test("La escolta viaja a la ciudad, tanto para vender como para socorrer", async (t) => {
  const now = Date.now();
  const { ask } = await open(t, [], 73, [
    [
      "INSERT INTO crisis (id,city,kind,since,until,need,got,stage) VALUES (9,3,3,?,?,1000,0,1)",
      [now - hour, now + 96 * hour],
    ],
  ]);
  const escolta = [1, 0, 0];
  const trade = await ask(0, {
    op: "comerciar",
    town: 1,
    city: 3,
    amount: 100,
    give: 1,
    escolta,
  });
  assert.ok(trade.marches[0].escolta);
  const aid = await ask(0, {
    op: "socorrer",
    event: 9,
    town: 1,
    amount: 100,
    escolta,
  });
  assert.equal(aid.marches.filter((m) => m.escolta).length, 2);
});

test("Al volver a un puesto vacío, perdido, lleno o en pelea, siguen al pueblo con la carga", async (t) => {
  const cases = ["vacío", "ajeno", "lleno", "pelea", "desarmado"];
  const rows = [],
    queries = [];
  for (const [k, why] of cases.entries()) {
    const id = 9 + k,
      x = a[0] + 4,
      y = a[1] + 1 + k;
    const [sql, args] = fort(0);
    args[2] = y;
    queries.push([sql.replace("VALUES (9,?", `VALUES (${id},?`), args]);
    const troops = why === "lleno" ? rule(55, 2, 1) : Number(why !== "vacío");
    queries.push([
      "UPDATE post SET troops=?,owner=?,kind=? WHERE id=?",
      [
        JSON.stringify([troops, 0, 0]),
        why === "ajeno" ? "persona-1" : "persona-0",
        why === "ajeno" ? 4 : 2,
        id,
      ],
    ]);
    if (why === "desarmado") {
      queries.push(["DELETE FROM post WHERE id=?", [id]]);
    }
    if (why === "pelea") {
      queries.push([
        "INSERT INTO battle (id,owner,origin,town,x,y,troops,hero,foeowner,foe,foehero,play,foeplay,until,since,post,trip) VALUES ('x','persona-1',2,0,?,?,'[5,0,0,0]',0,'persona-0','[10,0,0]',0,1,1,?,?,?,'{}')",
        [x, y, Date.now() + hour, Date.now(), id],
      ]);
    }
    rows.push(
      ride(id, "vuelta", {
        owner: "persona-0",
        origin: 1,
        troops: arm(1),
        x,
        y,
        loot: [0, 33, 0, 0, 0],
      })
    );
    queries.push(tripOf(id, { fromPost: id, horses: 1, rifles: 1 }));
  }
  queries.push(["UPDATE march SET arrive=?", [Date.now() - 1]]);
  const { ask, saved } = await open(t, rows, 73, queries);
  const state = await ask(0);
  assert.equal(state.marches.length, cases.length);
  assert.ok(
    state.marches.every(
      (m) =>
        m.kind === "vuelta" &&
        m.x === a[0] &&
        m.y === a[1] &&
        m.troops[0] === 1 &&
        m.loot[1] === 33
    )
  );
  assert.equal(state.posts.find((p) => p.id === 9).troops[0], 0);
  assert.equal((await ask(1)).posts[0].troops[0], 1);
  assert.ok(
    (await saved()).march.every(
      (m) => JSON.parse(m.trip).horses === 1 && JSON.parse(m.trip).rifles === 1
    )
  );
});
test("Sin fecha los víveres automáticos que vuelven de un puesto perdido dejan parte", async (t) => {
  const { ask, edit } = await open(t, [], null, [
    fort(0),
    ["UPDATE post SET due=?,food=1,refill=100 WHERE id=9", [Date.now() - 1]],
  ]);
  const start = await ask(0);
  assert.ok(!start.cruce);
  assert.equal(start.marches[0].kind, "abasto");
  await edit([
    ["DELETE FROM post", []],
    ["UPDATE march SET depart=?,arrive=?", [Date.now() - hour, Date.now() - 1]],
  ]);
  assert.equal((await ask(0)).marches[0].kind, "comercio");
  await edit([
    ["UPDATE march SET depart=?,arrive=?", [Date.now() - hour, Date.now() - 1]],
  ]);
  const end = await ask(0);
  assert.ok(
    end.reports.some((r) => r.kind === "comercio" && r.loot[0] === 100)
  );
});
test("La escolta automática no toca la reserva, queda fuera del registro y avisa una sola vez", async (t) => {
  const { ask, edit } = await open(t, [], 73, [
    ["UPDATE town SET res='[1000,0,1000,0,0]' WHERE id=3", []],
    [
      "UPDATE town SET res='[80,1000,1000,1000,1000]',troops='[300,0,0,0,0]' WHERE id=2",
      [],
    ],
  ]);
  const start = await ask(1, {
    op: "programar",
    town: 2,
    to: 3,
    every: 4,
    goods: [0, 100, 0, 0, 0],
    escolta: [1, 0, 0],
    registro: true,
  });
  const cart = start.marches[0];
  assert.ok(cart && !cart.escolta);
  assert.equal(
    start.registro.find((m) => m.group === "march" && m.id === cart.id).troops,
    undefined
  );
  assert.ok(
    start.reports.some((r) =>
      r.text?.includes("sin escolta por falta de alimento")
    )
  );
  await edit([
    ["DELETE FROM march", []],
    ["UPDATE convoy SET at=?", [Date.now() - 1]],
  ]);
  const again = await ask(1);
  assert.ok(!again.marches[0].escolta);
  assert.equal(
    again.reports.filter((r) => r.text?.includes("sin escolta")).length,
    1
  );
});
test("El acopio muestra la escolta fija y la borra al cerrar la casa", async (t) => {
  const { ask, saved } = await open(t, [], 73, [
    [
      "INSERT INTO casa (owner,city,tier,done,told,stock,at,town,every,next,pass,why,seen,took,paid,shut,ruler) VALUES ('persona-0',3,1,?,1,0,?,1,0,0,'pagar','',0,0,0,0,'')",
      [Date.now() - hour, Date.now()],
    ],
  ]);
  const escolta = [1, 0, 0];
  const out = await ask(0, {
    op: "acopiar",
    city: 3,
    town: 1,
    every: 12,
    escolta,
  });
  assert.deepEqual(out.comercio.casas[0].escolta, escolta);
  await ask(0, { op: "cerrarcasa", city: 3 });
  assert.deepEqual((await saved()).guardia_fija, []);
});
test("Al hacer volver la escolta llegan también los animales ganados y los géneros", async (t) => {
  const { ask, edit } = await open(
    t,
    [
      ride(1, "comercio", {
        troops: arm(2),
        fx: b[0],
        fy: b[1],
        depart: Date.now() - hour,
        loot: empty,
      }),
    ],
    73,
    [
      tripOf(1, {
        guard: true,
        food: 100,
        seized: { horses: 3, mules: 2 },
        horses: 1,
        wares: [3, 0, 0, 0, 0, 0, 0],
      }),
    ]
  );
  const start = (await ask(1)).towns[0];
  const back = await ask(1, { op: "volver", march: 1 });
  assert.equal(back.marches[0].kind, "vuelta");
  await edit([["UPDATE march SET arrive=?", [Date.now() - 1]]]);
  const end = (await ask(1)).towns[0];
  assert.equal(end.herd.horses, start.herd.horses + 4);
  assert.equal(end.herd.mules, start.herd.mules + 2);
  assert.equal(end.troops[0], start.troops[0] + 2);
  assert.ok(end.wares.stock[0] > start.wares.stock[0] + 2);
});

test("Las escoltas van y vuelven con las compras de animales y géneros sin descontarse otra vez", async (t) => {
  const { ask, edit } = await open(t);
  const start = (await ask(0)).towns[0];
  const buy = { op: "comerciar", town: 1, count: 1, escolta: [1, 0, 0] };
  await ask(0, { ...buy, city: 4, animal: 5 });
  const out = await ask(0, { ...buy, city: 1, ware: 6, paga: 2 });
  assert.equal(out.marches.filter((m) => m.escolta).length, 2);
  const arrive = () =>
    edit([
      [
        "UPDATE march SET depart=?,arrive=?",
        [Date.now() - hour, Date.now() - 1],
      ],
    ]);
  await arrive();
  const back = await ask(0);
  assert.equal(
    back.marches.filter((m) => m.escolta && m.kind === "comercio").length,
    2
  );
  assert.equal(back.towns[0].troops[0], start.troops[0] - 2);
  assert.ok(back.marches.some((m) => m.animales?.[0] === 1));
  assert.ok(back.marches.some((m) => m.generos?.[6] === 1));
  await arrive();
  await ask(0);
  await wait(1200);
  const end = await ask(0);
  assert.ok(!end.marches.length);
  assert.equal(end.towns[0].troops[0], start.troops[0]);
  assert.equal(end.towns[0].herd.horses, start.herd.horses + 1);
  assert.equal(end.towns[0].wares.stock[6], start.wares.stock[6] + 1);
});

test("El botín entero espera en el cofre hasta que sale la carreta", async (t) => {
  const { ask, edit, saved } = await open(
    t,
    [
      ride(1, "vuelta", {
        owner: "persona-0",
        origin: 1,
        troops: arm(1),
        x: a[0] + 4,
        y: a[1] + 1,
        loot: [3, 17, 0, 0, 0],
      }),
    ],
    73,
    [
      fort(0),
      tripOf(1, {
        fromPost: 9,
        horses: 3,
        mules: 1,
        rifles: 2,
        spoils: [0, 0, 0, 0, 0, 0, 5],
      }),
      ["UPDATE march SET arrive=?", [Date.now() - 1]],
    ]
  );
  const state = await ask(0);
  const p = state.posts[0];
  assert.deepEqual(p.chest, [3, 17, 0, 0, 0, 3, 1, 0, 0, 0, 0, 0, 0, 5]);
  assert.equal(p.fusiles, 2);
  assert.equal(state.cruce.rifles, 0);
  const sent = await ask(0, { op: "recaudar", post: 9, town: 1 });
  assert.deepEqual(sent.posts[0].chest, empty);
  assert.equal(sent.marches.length, 1);
  assert.equal(stored(await saved(), sent.marches[0].id).rifles, 2);
  await edit([["UPDATE march SET arrive=?", [Date.now() - 1]]]);
  const end = await ask(0);
  assert.equal(end.cruce.rifles, 2);
  assert.equal(end.towns[0].herd.horses, state.towns[0].herd.horses + 3);
  assert.equal(end.towns[0].wares.stock[6], state.towns[0].wares.stock[6] + 5);
});

test("Se puede apagar la vigilancia mientras está peleando la guardia", async (t) => {
  const { ask } = await open(t, [], 73, [
    fort(0),
    ["UPDATE post SET troops='[0,0,0]' WHERE id=9", []],
    ["INSERT INTO vigilar VALUES('persona-0',-9,1)", []],
  ]);
  const state = await ask(0, { op: "vigilar", post: 9, detener: false });
  assert.ok(!state.cruce.places.includes(-9));
  await ask(0, { op: "vigilar", post: 9, detener: true }, "con guardia");
});

test("Sin fecha se sigue viendo al chasqui ajeno que espera su hora, solo dentro de la vista propia", async (t) => {
  const future = () =>
    ride(1, "chasqui", {
      depart: Date.now() + hour,
      arrive: Date.now() + hour * 2,
    });
  for (const hours of [null, 73]) {
    const { ask } = await open(t, [future()], hours);
    const shown = (await ask(0)).map.armies.find((m) => m[0] === 1);
    assert.equal(shown?.[7], hours === null ? "Persona1" : undefined);
    assert.ok(!(await ask(2)).map.armies.some((m) => m[0] === 1));
  }
});

test("Después de diecisiete cruces en un minuto todavía se puede mandar un refuerzo", async (t) => {
  const carts = Array.from({ length: 18 }, (_, i) =>
    ride(1 + i, "venta", { fx: a[0] + 2 })
  );
  const { ask } = await open(t, [
    ...carts,
    town(
      5,
      0,
      far.map((v, i) => (i ? v : v - 5))
    ),
  ]);
  const meet = (march) => ({ ...attack, march, troops: [1, 0, 0] });
  for (let n = 1; n <= 17; n++) {
    await ask(0, meet(n));
  }
  const sent = await ask(0, {
    op: "marchar",
    kind: "refuerzo",
    town: 1,
    troops: [1, 0, 0],
    x: far[0] - 5,
    y: far[1],
  });
  assert.ok(sent.marches.some((m) => m.kind === "refuerzo"));
  await ask(0, meet(18), "muchas órdenes");
  await ask(0);
});

test("Al reforzar quedan víveres en el puesto y el pueblo, y de lo del amigo vuelven a casa", async (t) => {
  const { ask, edit } = await open(
    t,
    [
      ride(1, "refuerzo", {
        troops: arm(2),
        loot: empty,
        x: a[0] + 4,
        y: a[1] + 1,
      }),
      ride(2, "refuerzo", {
        troops: arm(2),
        loot: empty,
        x: far[0],
        y: far[1],
      }),
      ride(3, "refuerzo", { troops: arm(2), loot: empty }),
    ],
    73,
    [
      fort(),
      pair,
      tripOf(1, { food: 100 }),
      tripOf(2, { gift: "persona-2", food: 100 }),
      tripOf(3, { food: 100 }),
      [
        "UPDATE march SET depart=?,arrive=?",
        [Date.now() - 1000, Date.now() - 1],
      ],
      ["UPDATE post SET food=100,at=?", [Date.now() - 1000]],
      ["UPDATE town SET res='[0,0,0,0,0]' WHERE id IN (2,3,4)", []],
    ]
  );
  const end = await ask(1);
  assert.ok(end.posts[0].food >= 195, JSON.stringify(end.posts[0]));
  assert.ok(end.towns.find((m) => m.id === 3).res[0] >= 95);
  const back = end.marches.find((m) => m.kind === "comercio");
  assert.ok(back?.loot[0] >= 99, JSON.stringify(end.marches));
  assert.ok((await ask(2)).towns[0].res[0] < 10);
  await edit([
    ["UPDATE march SET arrive=? WHERE id=?", [Date.now() - 1, back.id]],
  ]);
  assert.ok((await ask(1)).towns.find((m) => m.id === 2).res[0] >= 95);
});
