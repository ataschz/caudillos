import assert from "node:assert/strict";
import test from "node:test";
import {
  besiege,
  LONG_AGO,
  march,
  open,
  RICH,
  reply,
  still,
  told,
  town,
} from "./cerco.mjs";
import { landed } from "./past.mjs";

// What both sides of a siege can talk. See servidor/src/parlamento.ts.

const DAY = 86_400_000;

/** The same, without filling its barns with wood. */
const LUMBER = { levels: RICH.levels.with(2, 2) };
const offer = (camp, parte, dias, pago) => ({
  camp,
  dias,
  op: "cerco",
  pago,
  parte,
  que: "ofrecer",
});

test("A besieged caudillo and whoever is outside come to terms", async (t) => {
  const { ask, camp, edit, jump, until } = await open(t, {
    rows: [
      town(1, 0, [200, 20, 0, 0], LUMBER),
      town(2, 1, [30, 0, 0, 0], RICH),
    ],
    since: LONG_AGO,
  });
  const siege = await camp(0, besiege(2, [150, 0, 0]));
  // They talk with an hour that takes an hour, so no offer ends meanwhile.
  await jump(0, still(2, 60));
  const [{ id }] = siege.camps;
  // Whoever besieges may speak first.
  await ask(0, offer(id, 0.6, 5), "hasta la mitad");
  await ask(0, offer(id, 0.5, 15), "hasta 14");
  await ask(0, offer(id, 0, 5), "vacía");
  await ask(0, offer(id, 0.5, 14, [0, 500, 0, 0, 0]));
  let theirs = await ask(1);
  const [asked] = theirs.cercos[0].camps;
  assert.deepEqual(
    [asked.oferta.parte, asked.oferta.dias, asked.oferta.mia],
    [0.5, 14, false]
  );
  assert.deepEqual(asked.oferta.pago, [0, 500, 0, 0, 0]);
  assert.ok(told(theirs, "intimacion"));
  // One every three hours, and they say no in the meantime.
  await ask(0, offer(id, 0.4, 14), "Ya hiciste una oferta");
  await ask(0, { camp: id, op: "cerco", que: "aceptar" }, "ya no está");
  await reply(ask, 1, id, "rechazar");
  assert.ok(told(await ask(0), "rechazo"));
  // The other side answers with its own.
  await ask(1, offer(id, 0.2, 7, [0, 300, 0, 0, 0]));
  const mine = await ask(0);
  const before = mine.towns[0].res[1];
  const closed = Date.now();
  await reply(ask, 0, id);
  theirs = await ask(1);
  assert.deepEqual(theirs.cercos, []);
  const deal = told(theirs, "acuerdo");
  assert.ok(Math.abs(deal.until - closed - 7 * DAY) < DAY / 5);
  assert.deepEqual(
    theirs.acuerdos.map((a) => [a.user, a.tributo.parte, a.tributo.pago]),
    [["Persona0", 0.2, true]]
  );
  // Nobody attacks the other as long as it lasts, and nobody besieges.
  await ask(0, march(2, [0, 20, 0]), "Tenés un acuerdo");
  await ask(0, besiege(2, [0, 20, 0]), "al menos 30");
  await edit(landed());
  const home = await until(0, (s) => !s.marches.length, 30);
  const after = home.towns[0].res[1];
  assert.ok(after >= before + 300, `the payment got home: ${before} ${after}`);
  await ask(0, besiege(2, [100, 0, 0]), "Tenés un acuerdo");
});

test("Words do not look after a town, and what is spent in it does", async (t) => {
  const { ask, camp, jump, peek } = await open(t, {
    rows: [
      town(1, 0, [200, 20, 0, 0], LUMBER),
      town(2, 1, [30, 0, 0, 0], RICH),
    ],
    since: LONG_AGO,
  });
  const tended = async () => {
    const { tables } = (await peek("respaldo")).data;
    return JSON.parse(tables.town.find((x) => x.id === 2).mood).tended;
  };
  const siege = await camp(0, besiege(2, [150, 0, 0]));
  // They talk with an hour that takes an hour, so no offer ends meanwhile.
  await jump(0, still(2, 60));
  const [{ id }] = siege.camps;
  const before = await tended();
  await ask(1, { op: "cerco", que: "consigna", sally: true, town: 2 });
  await ask(0, offer(id, 0, 5, [0, 300, 0, 0, 0]));
  assert.equal(await tended(), before);
  await reply(ask, 1, id);
  const after = await tended();
  assert.ok(after > (before ?? 0), `${before} ${after}`);
});

test("An army cannot be told to camp where it makes no sense", async (t) => {
  const { ask } = await open(t, {
    rows: [
      town(1, 0, [200, 20, 0, 0], RICH),
      town(2, 1, [30, 0, 0, 0]),
      town(3, 0, [30, 0, 0, 0]),
    ],
  });
  await ask(0, besiege(3, [50, 0, 0]), "tuyo");
  await ask(0, march(2, [50, 0, 0], { sitio: { hace: "romper" } }), "ningún");
  await ask(
    0,
    march(2, [50, 0, 0], { sitio: { hace: "tomar" } }),
    "no está libre"
  );
  await ask(
    0,
    march(2, [50, 0, 0], { sitio: { hace: "rezar" } }),
    "No entendimos"
  );
  await ask(0, besiege(2, [50, 0, 0], { viveres: -1 }), "cuántas horas");
  await ask(0, { camp: 7, op: "cerco", que: "levantar" }, "ya no está");
  await ask(
    1,
    { op: "cerco", que: "salir", town: 2, troops: [5, 0, 0] },
    "No hay nadie"
  );
  await ask(
    1,
    { op: "cerco", que: "pedir", town: 2, user: "Persona2" },
    "no está sitiado"
  );
});

test("Without a date for the revision there are no sieges", async (t) => {
  const { ask } = await open(t, {
    rows: [town(1, 0, [200, 20, 0, 0], RICH), town(2, 1, [30, 0, 0, 0])],
    since: null,
  });
  const state = await ask(0);
  assert.equal(state.cercos, undefined);
  await ask(0, besiege(2, [50, 0, 0]), "Todavía no se puede sitiar");
  await ask(
    0,
    { camp: 1, op: "cerco", que: "levantar" },
    "Todavía no se puede sitiar"
  );
});
