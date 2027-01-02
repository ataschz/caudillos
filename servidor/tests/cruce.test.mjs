import assert from "node:assert/strict";
import test from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { intercept } from "../../reglas/alcance.js";
import { row, town } from "./niebla.mjs";
import { past, rules } from "./past.mjs";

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
    alive({
      DOMINIOS_REVISION: new Date(Date.now() - hours * hour).toISOString(),
    });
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
    await edit(extra);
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
  await ask(0, { ...attack, orden: "hostigar", troops: [1, 0, 0] }, "caballo");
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
    ride(1, "ataque", { troops: [15, 0, 0, 0, 0] }),
  ]);
  let m = (await ask(1)).marches[0];
  for (const previous of [0, 1]) {
    await ask(0, { ...attack, orden: "hostigar" });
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
    ["INSERT INTO alianza VALUES ('persona-1','persona-2',1,'persona-1')", []],
    [
      "UPDATE march SET trip=? WHERE id=1",
      [
        JSON.stringify({
          held: "persona-0",
          carta: { what: "denuncia", who: "persona-2", at: deadline },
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
  await ask(0, hold, "siguió");
  await edit([["UPDATE march SET arrive=? WHERE id=1", [Date.now() - 1]]]);
  const end = await ask(1);
  assert.ok(end.reports.some((r) => r.text?.includes("no volvió")));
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
  const { ask } = await open(t, [ride(1, "chasqui")], 73, [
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
  const state = await ask(0);
  if (state.cruce.letters.length) {
    await ask(0, { op: "chasquidetenido", march: 1, retener: false });
  }
  await ask(0, { ...watch, detener: false });
  await ask(0, watch);
  await ask(0);
  const trip = JSON.parse((await saved()).march[0].trip);
  assert.deepEqual(trip.attempted, [1]);
  assert.ok(!trip.stop);
});
