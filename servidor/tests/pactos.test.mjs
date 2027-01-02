import assert from "node:assert/strict";
import test, { describe } from "node:test";
import {
  country,
  FRIEND,
  HOME,
  HOUR,
  heard,
  signed,
  spying,
  sum,
  THEIRS,
  THIRD,
  WIDE,
} from "./pactos.mjs";

// Pacts between caudillos on the compiled worker: how they are signed, what they
// forbid and how they end.

describe("Pacts", { concurrency: 4 }, () => {
  test("Without a date everything is as it was", async (t) => {
    const { ask, attack, look, propose } = await country(t, { since: null });
    const state = await look(0);
    assert.equal(state.pactos, undefined);
    assert.equal(state.revision, undefined);
    await propose("Persona1", 0, "El juego se actualizó");
    await attack(FRIEND, {}, "es de tu misma facción");
    await ask(0, spying(FRIEND), "está de tu lado");
    assert.equal((await attack(THEIRS)).marches.length, 1);
  });

  test("In the first hours there are pacts, and a faction is still a shield", async (t) => {
    const { attack, look, sign } = await country(t, {
      haste: 1000,
      since: 0,
    });
    const { revision } = await look(0);
    assert.equal(
      revision.abre - revision.desde,
      Math.round((72 * HOUR) / 1000)
    );
    await attack(FRIEND, {}, "es de tu misma facción");
    await sign();
    await attack(THEIRS, {}, "Tenés un pacto con Persona1");
  });

  test("An army cannot leave before the factions open to get there later", async (t) => {
    // Persona3 is of the same faction, and out of sight.
    const factions = [2, 3, 2, 2];
    const [x, y] = THIRD;
    const what = [4, x, y, 0, 2, "Pueblo 4", "Persona3", 8, 0];
    const known = {
      news: [],
      posts: {},
      towns: { [`${x},${y}`]: { at: Date.now(), what } },
    };
    const remember = [
      "INSERT OR REPLACE INTO known (owner,data) VALUES ('persona-0',?)",
      [JSON.stringify(known)],
    ];
    const before = await country(t, { factions, haste: 1000, since: 0 });
    await before.edit([remember]);
    await before.attack(THIRD, {}, "Persona3 es de tu misma facción");
    const after = await country(t, { factions });
    await after.edit([remember]);
    await after.attack(THIRD);
    await after.wait(3, (s) => s.reports.some((r) => r.kind === "batalla"));
  });

  test("Afterwards anybody of the same faction can be fought", async (t) => {
    const { ask, attack, edit, look, wait } = await country(t);
    // What they had lent to each other does not fight against its own.
    const lent = (place, owner, origin) => [
      "INSERT INTO auxilio (town,owner,origin,troops,since,until,due) VALUES (?1,?2,?3,'[4,0,0]',?4,0,?4)",
      [place, owner, origin, Date.now()],
    ];
    await edit([lent(3, "persona-0", 1), lent(1, "persona-2", 3)]);
    await ask(0, spying(FRIEND));
    await attack(FRIEND, { troops: [30, 20, 0] });
    const state = await wait(0, (s) =>
      s.reports.some((r) => r.kind === "batalla")
    );
    const back = ({ reports }) =>
      reports
        .filter((r) => r.kind === "auxilio" && r.why === "ataque")
        .map((r) => r.side)
        .sort();
    assert.deepEqual(back(state), [0, 1]);
    const other = await look(2);
    assert.deepEqual(back(other), [0, 1]);
    assert.ok(other.reports.some((r) => r.kind === "batalla"));
  });

  test("An empty post of whoever has a pact is not burnt", async (t) => {
    const { attack, edit, look, wait } = await country(t);
    const place = [HOME[0] + 4, HOME[1]];
    await edit(
      [
        [
          "INSERT INTO post (owner,kind,x,y,name,town,troops,food,at,due,warned,refill) VALUES ('persona-1',1,?1,?2,'El Ombú',2,'[0,0,0]',0,?3,?4,0,0)",
          [...place, Date.now(), Date.now() + 90 * HOUR],
        ],
      ],
      1
    );
    await attack(place);
    // They signed it while the army was out there, and it did not hear of it.
    await edit([signed(0, 1), ["UPDATE march SET arrive=?+900", [Date.now()]]]);
    const { reports } = await wait(0, (s) =>
      s.reports.some((r) => r.kind === "protegido")
    );
    assert.equal(reports.find((r) => r.kind === "protegido").reason, "pacto");
    assert.ok(!reports.some((r) => r.kind === "quemado"));
    assert.equal((await look(1)).posts.length, 1);
  });

  test("Whoever denounces a pact never learns where the other one lives", async (t) => {
    const { edit, look, pact } = await country(t);
    const nothing = JSON.stringify({ news: [], posts: {}, towns: {} });
    await edit([
      signed(0, 3),
      [
        "INSERT OR REPLACE INTO known (owner,data) VALUES ('persona-3',?)",
        [nothing],
      ],
    ]);
    const state = await pact(3, { que: "denunciar", user: "Persona0" });
    assert.deepEqual([state.marches, state.pactos.vigentes], [[], []]);
    assert.equal(heard(state, "terminado")[0].user, "Persona0");
    assert.equal(heard(await look(0), "denuncia")[0].user, "Persona3");
    const { map } = await look(3);
    assert.ok(!map.towns.some((p) => p[6] === "Persona0"));
  });

  test("Help from another faction is told without a name to everybody else", async (t) => {
    const { ask, edit, look } = await country(t);
    await edit([
      signed(1, 2),
      [
        "UPDATE town SET res='[900,0,0,0,0]', levels=json_set(?,'$[4]',0) WHERE id=3",
        [JSON.stringify(WIDE)],
      ],
    ]);
    await ask(2, { n: 500, op: "pedir", town: 3, what: 4 });
    const key = (await look(2)).apoyo.open[0].id;
    await ask(1, { n: 100, op: "apoyar", pedido: key, town: 2 });
    await ask(0, { n: 50, op: "apoyar", pedido: key, town: 1 });
    const read = async (n) =>
      (await ask(n, { op: "estado", pedidos: [key] })).tarjetas[0];
    const named = [
      { n: 100, user: "Persona1" },
      { n: 50, user: "Persona0" },
    ];
    assert.deepEqual((await read(2)).gave, named);
    assert.deepEqual((await read(1)).gave, named);
    const card = await read(0);
    assert.deepEqual(card.gave, [named[1], { n: 100 }]);
    assert.ok(!JSON.stringify(card).toLowerCase().includes("persona1"));
    assert.ok(!JSON.stringify(card).includes("persona-1"));
  });

  test("It is signed from the report, and then nobody goes against the other", async (t) => {
    const { ask, attack, edit, look, pact, propose, wait } = await country(t);
    await propose("Nadie", 0, "No conocés ningún pueblo");
    await propose("Persona0", 0, "Ese sos vos");
    await propose("Persona1", 0.15, "Elegí qué parte");
    await edit([], 1);
    const sent = await propose("Persona1", 0);
    assert.deepEqual(sent.marches[0].carta, {
      que: "propuesta",
      user: "Persona1",
    });
    assert.equal(sent.pactos.mandadas[0].until, 0, "still on the road");
    assert.deepEqual((await look(1)).pactos.recibidas, [], "nobody knows yet");
    await propose("Persona1", 0, "Ya le propusiste");
    await edit([
      [
        "UPDATE march SET arrive=?1+900, trip=json_set(trip,'$.carta.at',?1)",
        [Date.now()],
      ],
    ]);
    const told = await wait(1, (s) => s.pactos.recibidas.length);
    const [letter] = told.pactos.recibidas;
    assert.equal(heard(told, "propuesta")[0].propuesta, letter.id);
    // An army that was already on its way turns round. It left in a slower world,
    // where the letter does not grow old while a busy computer gets there.
    await edit([["UPDATE propuesta SET until=?", [Date.now() + HOUR]]], 1);
    await attack(THEIRS);
    const pacted = await pact(1, { id: letter.id, que: "aceptar" });
    assert.equal(pacted.pactos.vigentes[0].user, "Persona0");
    const mine = await look(0);
    assert.ok(mine.marches.every((m) => m.kind !== "ataque"));
    assert.ok(
      mine.reports.some((r) => r.kind === "protegido" && r.reason === "pacto")
    );
    assert.deepEqual(mine.pactos.mandadas, []);
    await attack(THEIRS, {}, "Tenés un pacto con Persona1. No se atacan.");
    await ask(0, spying(THEIRS), "No se espían");
    // Only the two of them know.
    for (const n of [2, 3]) {
      const other = await look(n);
      assert.deepEqual(other.pactos.vigentes, []);
      assert.ok(!JSON.stringify(other).includes('"alianza"'));
    }
    await edit([]);
    const visit = { ...spying(THEIRS), modo: "visitar" };
    await wait(0, (s) => s.riders > 0);
    await ask(0, visit);
    const { reports } = await wait(0, (s) =>
      s.reports.some((r) => r.kind === "mirada")
    );
    assert.ok(reports.find((r) => r.kind === "mirada").obras.length);
  });

  test("Friends of another faction lend soldiers, send goods and hear of attacks", async (t) => {
    const { ask, attack, edit, look, sign, wait } = await country(t);
    const help = {
      food: 400,
      op: "defender",
      town: 1,
      troops: [5, 0, 0],
      x: THEIRS[0],
      y: THEIRS[1],
    };
    await ask(0, help, "ningún pueblo de tu facción ni de alguien");
    // Hides, which come so slowly that there is always room for more.
    await edit([
      "UPDATE town SET res='[900,0,0,0,0]', levels=json_set(levels,'$[4]',0) WHERE id=2",
    ]);
    await ask(1, { n: 500, op: "pedir", town: 2, what: 4 });
    const key = (await look(1)).apoyo.open[0].id;
    await ask(0, { n: 100, op: "apoyar", pedido: key, town: 1 }, "ya no está");
    const { pactos } = await sign().then(() => look(0));
    assert.equal(pactos.pedidos[0].id, key);
    assert.equal(pactos.pedidos[0].user, "Persona1");
    await ask(0, { n: 100, op: "apoyar", pedido: key, town: 1 });
    // They may also go by the land of those with a pact.
    await ask(0, { ...help, ruta: { modo: "aliada" } });
    await wait(1, (s) => s.auxilio && sum(s.auxilio.tengo?.[0]?.troops ?? [5]));
    // Persona3 attacks Persona1, and both of them hear it.
    await ask(3, {
      kind: "ataque",
      op: "marchar",
      town: 4,
      troops: [5, 0, 0],
      x: THEIRS[0],
      y: THEIRS[1],
    });
    const [danger] = (await look(0)).pactos.peligros;
    assert.deepEqual(
      [danger.foe, danger.place, danger.user],
      ["Persona3", "Pueblo 2", "Persona1"]
    );
    assert.deepEqual((await look(2)).pactos.peligros, []);
    await attack(THEIRS, {}, "Tenés un pacto");
  });

  test("Somebody who says no is left alone for a day, and nobody waits for ever", async (t) => {
    const { look, pact, propose, wait } = await country(t);
    await propose("Persona1", 0);
    const { pactos } = await wait(1, (s) => s.pactos.recibidas.length);
    const [{ id }] = pactos.recibidas;
    await pact(3, { id, que: "aceptar" }, "ya no está");
    await pact(1, { id, que: "rechazar" });
    await pact(1, { id, que: "aceptar" }, "ya no está");
    const state = await look(0);
    assert.equal(heard(state, "rechazo")[0].user, "Persona1");
    assert.equal(state.pactos.esperan[0].user, "Persona1");
    await wait(0, (s) => s.riders > 0);
    await propose("Persona1", 0, "te dijo que no");
  });

  test("Whoever never answers does not keep the other waiting for ever", async (t) => {
    const { edit, wait } = await country(t);
    await edit([
      [
        "INSERT INTO propuesta (owner,who,share,at,until) VALUES ('persona-0','persona-1',0,0,?)",
        [Date.now() + 2000],
      ],
    ]);
    const state = await wait(0, (s) => heard(s, "vencida").length);
    assert.deepEqual(state.pactos.mandadas, []);
    assert.deepEqual(state.pactos.esperan, [], "and may be asked again");
  });

  test("It ends when the chasqui gets there, and he can be called back", async (t) => {
    const { ask, attack, edit, look, pact, sign, wait } = await country(t);
    await sign();
    await edit([], 1);
    const end = { que: "denunciar", user: "Persona1" };
    await pact(3, end, "No tenés un pacto");
    const { marches } = await pact(0, end);
    await pact(0, end, "con tu denuncia");
    const [rider] = marches.filter((m) => m.carta);
    assert.equal(rider.carta.que, "denuncia");
    assert.equal((await look(0)).pactos.vigentes[0].denunciado, true);
    assert.equal((await look(1)).pactos.vigentes[0].denunciado, undefined);
    await attack(THEIRS, {}, "Tenés un pacto");
    await ask(0, { march: rider.id, op: "volver" });
    assert.equal((await look(0)).pactos.vigentes[0].denunciado, undefined);
    // Without a single chasqui somebody goes all the same.
    await edit(["DELETE FROM march", "UPDATE town SET riders=0"]);
    await pact(0, end);
    const state = await wait(1, (s) => heard(s, "denuncia").length);
    assert.deepEqual(state.pactos.vigentes, []);
    assert.equal(state.map.traidores.length, 0);
    await wait(0, (s) => !s.marches.length);
    assert.equal((await attack(THEIRS)).marches.length, 1);
  });

  test("Both may say that it is over, and the first one to get there ends it", async (t) => {
    const { ask, edit, look, pact, sign, wait } = await country(t);
    await sign();
    await edit([], 1);
    // Those on the road get there now, the first to leave before the other.
    const arrive = (now = Date.now()) =>
      edit([
        [
          "UPDATE march SET arrive=?1+900+id, trip=json_set(trip,'$.carta.at',?1+id) WHERE json_type(trip,'$.carta')='object'",
          [now],
        ],
      ]);
    const end = (n) => pact(n, { que: "denunciar", user: `Persona${1 - n}` });
    const said = async (n) => (await look(n)).pactos.vigentes[0].denunciado;
    const { marches } = await end(0);
    await end(1);
    assert.deepEqual([await said(0), await said(1)], [true, true]);
    // The first one never gets there, and that is nothing to the second.
    const rider = marches.find((m) => m.carta).id;
    await ask(0, { march: rider, op: "volver" });
    assert.deepEqual([await said(0), await said(1)], [undefined, true]);
    await arrive();
    const state = await wait(0, (s) => heard(s, "denuncia").length);
    assert.deepEqual(state.pactos.vigentes, []);
    assert.equal(heard(await look(1), "terminado").length, 1);
    // Of two that cross each other, the last finds nothing to end.
    await edit(["DELETE FROM march"]);
    await sign();
    await edit([], 1);
    await end(0);
    await end(1);
    await arrive();
    const both = (s) =>
      heard(s, "denuncia").length + heard(s, "terminado").length;
    await wait(0, (s) => !s.pactos.vigentes.length);
    await wait(0, (s) => !s.marches.length);
    await wait(1, (s) => !s.marches.length);
    assert.deepEqual([both(await look(0)), both(await look(1))], [2, 2]);
  });

  test("A traitor is known as one, and has nobody inside", async (t) => {
    const { arrive, attack, edit, look, sign, wait } = await country(t);
    await sign();
    const lend = (place, owner, origin) => [
      "INSERT INTO auxilio (town,owner,origin,troops,since,until,due) VALUES (?1,?2,?3,'[0,4,0]',?4,0,?4)",
      [place, owner, origin, Date.now()],
    ];
    // Nobody gets anywhere until it is time.
    await edit([lend(2, "persona-0", 1), lend(1, "persona-1", 2)], 1);
    await attack(THEIRS, {}, "Tenés un pacto");
    // An order that cannot be followed breaks nothing.
    const many = { traicion: true, troops: [900, 0, 0] };
    await attack(THEIRS, many, "tropa");
    assert.equal((await look(0)).pactos.vigentes.length, 1);
    const state = await attack(THEIRS, { traicion: true });
    assert.deepEqual(state.pactos.vigentes, []);
    assert.ok(state.marches.some((m) => m.kind === "ataque"));
    const back = (s) =>
      s.reports.filter((r) => r.kind === "auxilio" && r.why === "pacto");
    assert.equal(back(state).length, 2, "theirs and those of the other");
    const victim = await look(1);
    assert.equal(heard(victim, "traicion")[0].user, "Persona0");
    assert.ok(
      victim.marches.some((m) => m.kind === "vuelta" && m.troops[1] === 4)
    );
    // Everybody sees it, and nobody is told against whom.
    const other = await look(3);
    assert.deepEqual(other.map.traidores, [["Persona0", 1]]);
    await arrive(0, (s) => s.reports.some((r) => r.kind === "batalla"));
    // Against somebody without a pact it is a plain attack.
    await wait(0, (s) => !s.marches.length);
    const [x, y] = THIRD;
    await attack([x, y], { traicion: true });
    assert.deepEqual((await look(3)).map.traidores, [["Persona0", 1]]);
  });
});
