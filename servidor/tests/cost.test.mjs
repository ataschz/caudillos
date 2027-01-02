import assert from "node:assert/strict";
import test from "node:test";
import { landFor } from "./past.mjs";
import { site } from "./site.mjs";

const PEOPLE = 80;

test("Looking at a full world costs the same as at an empty one", async (t) => {
  const { mf } = await site(t);
  const worlds = await mf.getDurableObjectNamespace("DOMINIOS_MUNDO");
  const world = worlds.get(worlds.idFromName("virreinato-2"));
  const ask = async (action, body = {}) => {
    const res = await world.fetch(`https://mundo/${action}`, {
      body: JSON.stringify(body),
      method: "POST",
    });
    const data = await res.json();
    assert.equal(res.status, 200, data.error);
    return data;
  };
  const seat = (n) => ({
    caudillo: {
      emblem: 0,
      faction: n % 5,
      first: "Ana",
      last: "Sosa",
      portrait: 0,
      skill: 1,
    },
    id: `persona-${n}`,
    user: `Persona${n}`,
  });
  const play = (n, order) => ask("orden", { order, seat: seat(n) });
  const cost = async (n, order) => {
    const { reads } = await ask("consumo");
    await play(n, order);
    return (await ask("consumo")).reads - reads;
  };
  const start = (n) =>
    play(n, { name: "Posta", op: "fundacion", province: landFor(n % 5) });

  const { reads: waking } = await ask("consumo");
  await start(0);
  await play(0, { op: "estado" });
  const alone = await cost(0, { op: "estado" });
  for (let n = 1; n < PEOPLE; n++) {
    await start(n);
  }
  const { reads: before } = await ask("consumo");
  for (let n = 0; n < PEOPLE; n++) {
    await play(n, { op: "estado" });
  }
  const crowd = ((await ask("consumo")).reads - before) / PEOPLE;
  t.diagnostic(`waking ${waking}, alone ${alone}, in a crowd ${crowd}`);
  assert.ok(crowd < alone + 5, `${crowd} rows, ${alone} when alone`);
  assert.ok(crowd < 40, `${crowd} rows`);
});
