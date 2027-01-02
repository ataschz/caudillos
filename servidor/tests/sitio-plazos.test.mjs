import assert from "node:assert/strict";
import test from "node:test";
import {
  besiege,
  HOUR,
  loose,
  march,
  nearly,
  open,
  RICH,
  rule,
  sleep,
  told,
  town,
} from "./cerco.mjs";

// What ends by itself in a siege, or stops because of something else: an offer
// that gets old, a caudillo who is suspended, a tribute that cannot get in and
// the end of the season. See servidor/src/parlamento.ts and asedio.ts.

const say = (que, camp, more = {}) => ({ camp, op: "cerco", que, ...more });
const offer = (camp, parte = 0.2) =>
  say("ofrecer", camp, { dias: 5, pago: [0, 0, 0, 0, 0], parte });
const PAIR = [
  town(1, 0, [300, 20, 0, 0], RICH),
  town(2, 1, [30, 0, 0, 0], RICH),
];

test("An offer can be taken back, and does not wait for ever", async (t) => {
  const { ask, camp, until } = await open(t, { rows: PAIR });
  const [{ id }] = (await camp(0, besiege(2, [150, 0, 0]))).camps;
  const offered = async (n) => (await ask(n)).cercos[0].camps[0].oferta;
  await ask(0, offer(id));
  await ask(1, say("retirar", id), "ya no está");
  await ask(0, say("retirar", id));
  assert.equal(await offered(1), undefined);
  assert.equal(told(await ask(1), "retiro").user, "Persona0");
  await ask(1, say("aceptar", id), "ya no está");
  // The one who is besieged makes another, and nobody answers.
  const since = Date.now();
  await ask(1, offer(id));
  const { hasta } = await offered(0);
  const stands = rule(550, 25) * HOUR;
  assert.ok(Math.abs(hasta - since - stands) < 5 * HOUR, `${hasta - since}`);
  await sleep(Math.max(0, hasta - Date.now()) + HOUR / 2);
  await until(0, (s) => !s.cercos[0].camps[0].oferta, 2);
  await ask(0, say("aceptar", id), "ya no está");
});

test("Nobody besieges somebody who is suspended", async (t) => {
  const { ask, camp, peek, until } = await open(t, { rows: PAIR });
  await camp(0, besiege(2, [150, 0, 0]));
  const out = (until) =>
    peek("apartados", { apartados: until ? [{ id: "persona-1", until }] : [] });
  assert.equal((await out(Date.now() + 9e6)).status, 200);
  const home = await until(0, (s) => !(s.cercos.length || s.marches.length));
  assert.equal(told(home, "bond").reason, "apartado");
  assert.equal(home.towns[0].troops[0], 300);
  await ask(0, besiege(2, [150, 0, 0]));
  const again = await until(
    0,
    (s) => !(s.cercos.length || s.marches.length),
    30
  );
  assert.equal(again.towns[0].troops[0], 300, "they came back");
});

test("A tribute does not get into a closed town", async (t) => {
  const { ask, camp, edit, peek, until } = await open(t, {
    rows: [...PAIR, town(3, 2, [30, 0, 0, 0], RICH)],
  });
  const took = async () => {
    const { tables } = (await peek("respaldo")).data;
    return JSON.parse(tables.tributo[0].took).reduce((a, b) => a + b);
  };
  const siege = await camp(0, besiege(2, [250, 0, 0]), nearly(2, 90), [
    "INSERT INTO tributo VALUES ('persona-2','persona-1','pacto',0.2,?1,?1,NULL,'[0,0,0,0,0]')",
    [Date.now()],
  ]);
  assert.ok(siege.cerrado);
  await edit("UPDATE town SET res='[500,500,500,500,500]' WHERE id=2");
  const before = await took();
  await sleep(4 * HOUR);
  await ask(1);
  assert.equal(await took(), before, "it stays with whoever pays");
  await ask(0, say("levantar", siege.camps[0].id));
  await until(1, (s) => !s.cercos.length);
  await sleep(3 * HOUR);
  await ask(1);
  assert.ok((await took()) > before);
});

test("After the last battle of the season nobody rules a new town", async (t) => {
  const { ask, edit, until } = await open(t, {
    rows: [PAIR[0], town(2, null, [0, 0, 0, 0], RICH)],
  });
  await edit(loose(2));
  await ask(0, march(2, [150, 0, 0], { sitio: { hace: "tomar" } }));
  await edit(`UPDATE era SET start=${Date.now() - 91 * 86_400_000}`);
  const home = await until(0, (s) => !s.marches.length, 60);
  assert.equal(home.towns.length, 1);
  const shut = home.reports.find((r) => r.kind === "protegido");
  assert.equal(shut.reason, "paz");
});
