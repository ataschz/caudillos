import assert from "node:assert/strict";
import test from "node:test";
import {
  besiege,
  HOUR,
  march,
  open,
  pact,
  RICH,
  reply,
  sleep,
  told,
  town,
} from "./cerco.mjs";

// What a siege has to do with pacts, truces and the protection of beginners, how
// much can be paid to end one, and what each one knows of it.

const sum = (list) => list.reduce((a, b) => a + b, 0);
const offer = (camp, parte, pago = [0, 0, 0, 0, 0]) => ({
  camp,
  dias: 7,
  op: "cerco",
  pago,
  parte,
  que: "ofrecer",
});
const breakIn = (from, more) => ({
  ...march(2, [200, 0, 0]),
  sitio: { hace: "romper" },
  town: from,
  ...more,
});
/** The besieger, the besieged and somebody else, each with a town. */
const THREE = [
  town(1, 0, [300, 20, 0, 0], RICH),
  town(2, 1, [30, 0, 0, 0], RICH),
  town(3, 2, [300, 300, 0, 0], RICH),
];
const LONG = new Date(Date.now() - 864e6).toISOString();
const truce = (a, b) =>
  `INSERT INTO tregua (a,b,until) VALUES ('persona-${a}','persona-${b}',${Date.now() + 9e6})`;

test("What is paid at once has a limit, and not every week", async (t) => {
  const { ask, before, camp, edit } = await open(t, {
    rows: THREE,
    since: LONG,
  });
  const { camps } = await camp(0, besiege(2, [200, 0, 0]));
  const [{ id, pago }] = camps;
  const held = (await ask(1)).cercos[0].camps[0].pago;
  assert.deepEqual(pago, held, "both are told the same");
  assert.ok(pago.hasta > 0, JSON.stringify(pago));
  const over = [0, pago.hasta + 1, 0, 0, 0];
  await before(async () => {
    // No offer gets old while they talk.
    await ask(0, offer(id, 0, over), "De una vez se pueden pagar hasta");
    // Nobody who is just beginning pays anything at once.
    await edit(
      `UPDATE player SET shield=${Date.now() + 9e6} WHERE id='persona-1'`
    );
    assert.equal((await ask(0)).cercos[0].camps[0].pago.nuevo, true);
    await ask(0, offer(id, 0, [0, 1, 0, 0, 0]), "protección de bienvenida");
    await edit("UPDATE player SET shield=0");
    await ask(1, offer(id, 0, [0, pago.hasta, 0, 0, 0]));
    await reply(ask, 0, id);
  });
  // The other way round it is still the same two.
  await edit("DELETE FROM tregua", "UPDATE town SET troops='[300,0,0,0,0]'");
  const back = await camp(1, { ...besiege(1, [200, 0, 0]), town: 2 });
  const [theirs] = back.camps;
  await before(async () => {
    const { pago: again } = (await ask(1)).cercos[0].camps[0];
    assert.ok(again.desde > Date.now() && again.hasta === 0);
    await ask(1, offer(theirs.id, 0, [0, 1, 0, 0, 0]), "Ya hubo un pago");
    // And what was offered before is looked at again when they say yes.
    await ask(1, offer(theirs.id, 0.1));
    await reply(ask, 0, theirs.id);
  });
  assert.equal((await ask(0)).acuerdos.length, 1);
});

test("One goes and the other stays, and nobody pays more than half", async (t) => {
  const { ask, before, camp, until } = await open(t, {
    rows: THREE,
    since: LONG,
  });
  await camp(0, besiege(2, [150, 0, 0]), pact(0, 2));
  await camp(2, { ...besiege(2, [150, 0, 0]), town: 3 });
  const { camps } = (await ask(1)).cercos[0];
  const [mine, other] = [0, 2].map((n) =>
    camps.find((c) => c.user === `Persona${n}`)
  );
  await before(async () => {
    await ask(1, offer(mine.id, 0.5));
    await reply(ask, 0, mine.id);
    const stays = await ask(1);
    assert.deepEqual(told(stays, "acuerdo").quedan, ["Persona2"]);
    assert.deepEqual(
      stays.cercos[0].camps.map((c) => c.user),
      ["Persona2"]
    );
    assert.equal(told(stays, "levantado"), undefined);
    // And whoever promised peace does not feed those who stay.
    await ask(
      0,
      { camp: other.id, food: 9, op: "cerco", que: "vianda", town: 1 },
      "Tenés un acuerdo"
    );
    await ask(1, offer(other.id, 0.5));
    await reply(ask, 2, other.id);
    const free = await ask(1);
    assert.deepEqual(free.cercos, []);
    assert.equal(told(free, "acuerdo").quedan, undefined);
  });
  const gave = (state) => state.acuerdos.map((a) => sum(a.tributo.dio));
  const first = await until(1, (s) => Math.min(...gave(s)) > 20, 30);
  const from = gave(first);
  await sleep(4 * HOUR);
  const last = await ask(1);
  const hours = (last.now - first.now) / HOUR;
  const paid = gave(last).map((n, k) => (n - from[k]) / hours);
  const makes = sum(last.towns[0].gives);
  assert.ok(paid[0] > 0 && paid[1] > 0, JSON.stringify(paid));
  assert.ok(sum(paid) <= makes * 0.5 * 1.3, JSON.stringify([paid, makes]));
});

test("Nobody agrees to an offer that they did not see", async (t) => {
  const { ask, camp, jump } = await open(t, { rows: THREE, since: LONG });
  const [{ id }] = (await camp(0, besiege(2, [150, 0, 0]))).camps;
  const seen = async () => (await ask(1)).cercos[0].camps[0].oferta;
  await ask(0, { ...offer(id, 0.1), dias: 1 });
  const first = await seen();
  // Before it is answered, another one takes its place.
  await jump(0, "UPDATE campamento SET trip=json_remove(trip,'$.talks')");
  await ask(0, { ...offer(id, 0.5), dias: 14 });
  const late = { camp: id, oferta: first.id, op: "cerco" };
  await ask(1, { ...late, que: "aceptar" }, "La oferta cambió");
  await ask(1, { ...late, que: "rechazar" }, "La oferta cambió");
  await ask(1, { camp: id, op: "cerco", que: "aceptar" }, "Recargá el juego");
  const last = await seen();
  assert.deepEqual([last.parte, last.dias], [0.5, 14]);
  const { acuerdos } = await reply(ask, 1, id);
  assert.equal(acuerdos[0].tributo.parte, 0.5);
});

test("A siege against somebody at two places ends in both", async (t) => {
  const { ask, camp, jump, until } = await open(t, {
    rows: [
      town(1, 0, [400, 20, 0, 0], RICH),
      town(2, 1, [30, 0, 0, 0], RICH),
      town(3, 1, [30, 0, 0, 0], RICH),
    ],
    since: LONG,
  });
  const { camps } = await camp(0, besiege(2, [150, 0, 0]));
  await ask(0, besiege(3, [150, 0, 0]));
  await until(0, (s) => s.cercos.length === 2, 20);
  await jump(0);
  await ask(1, offer(camps[0].id, 0.1));
  await reply(ask, 0, camps[0].id);
  assert.deepEqual((await ask(0)).cercos, []);
  assert.deepEqual((await ask(1)).cercos, []);
});

test("Whoever has given their word does not break a circle", async (t) => {
  const { ask, camp, edit, until } = await open(t, { rows: THREE });
  await camp(0, besiege(2, [60, 0, 0]), pact(0, 2), pact(1, 2));
  await ask(2, breakIn(3), "pacto");
  // An agreement is not broken by anybody.
  await edit("DELETE FROM alianza", truce(0, 2));
  await ask(2, breakIn(3, { traicion: true }), "Tenés un acuerdo");
  // Nor by those who were already on their way.
  await edit("DELETE FROM tregua");
  const sent = await ask(2, breakIn(3));
  assert.equal(sent.marches.length, 1);
  await edit(pact(0, 2));
  const back = await until(2, (s) => told(s, "nopelea"), 30);
  assert.equal(told(back, "nopelea").user, "Persona0");
  assert.equal((await ask(1)).cercos[0].camps.length, 1);
  await until(2, (s) => !s.marches.length, 30);
  // Whoever breaks the pact does it in front of everybody.
  await ask(2, breakIn(3, { traicion: true }));
  assert.deepEqual((await ask(2)).pactos.vigentes, []);
  assert.ok(await until(1, (s) => told(s, "roto"), 30));
});

test("A beginner who goes for a circle is a beginner no more", async (t) => {
  const { ask, camp } = await open(t, { rows: THREE });
  const until = Date.now() + 9e6;
  await camp(
    0,
    besiege(2, [60, 0, 0]),
    `UPDATE player SET shield=${until} WHERE id='persona-2'`
  );
  assert.equal((await ask(2)).shield, until);
  await ask(2, breakIn(3));
  const after = await ask(2);
  assert.ok(!(after.shield > Date.now()), String(after.shield));
});

test("What is out of sight is not told by a refusal", async (t) => {
  const { ask, camp } = await open(t, {
    rows: [THREE[0], THREE[1], town(4, 2, [300, 300, 0, 0], RICH)],
  });
  // They remember the town, and do not see it.
  const go = (n) => ask(2, { ...breakIn(4), troops: [n, 0, 0] });
  const before = await go(30);
  await camp(0, besiege(2, [60, 0, 0]), pact(0, 2));
  const after = await go(20);
  assert.ok(before.marches.length && after.marches.length);
});

test("Each one knows their part of a siege", async (t) => {
  const { ask, camp, edit } = await open(t, {
    factions: [2, 3, 1, 0],
    rows: [...THREE, town(4, 3, [30, 0, 0, 0], RICH)],
  });
  await camp(0, besiege(2, [200, 0, 0]), pact(1, 2), pact(0, 3));
  const inside = (await ask(1)).cercos[0];
  assert.ok(inside.cae > Date.now() && inside.lealtad > 0);
  assert.equal(inside.aguanta, undefined);
  const outside = (await ask(0)).cercos[0];
  assert.deepEqual([outside.cae, outside.lealtad], [undefined, undefined]);
  assert.ok([0, 1, 2].includes(outside.aguanta));
  const friend = (await ask(2)).cercos[0];
  assert.deepEqual(
    [friend.amigo, friend.quienes, friend.tropa, friend.cerrado],
    [true, ["Persona0"], 200, true]
  );
  const theirs = ["cae", "aguanta", "lealtad", "tono", "hace", "fuerza"];
  for (const key of [...theirs, "cubierto", "salen", "asalto"]) {
    assert.equal(friend[key], undefined, key);
  }
  assert.deepEqual(friend.camps, []);
  // A friend of whoever besieges is told nothing that is not on their map.
  assert.deepEqual((await ask(3)).cercos, []);
  await edit("DELETE FROM alianza");
  assert.deepEqual((await ask(2)).cercos, []);
});
