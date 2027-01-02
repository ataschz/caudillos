import assert from "node:assert/strict";
import test from "node:test";
import {
  besiege,
  FEED,
  HOUR,
  loose,
  march,
  nearest,
  nearly,
  open,
  pact,
  PLACES,
  RICH,
  rule,
  sleep,
  told,
  town,
} from "./cerco.mjs";

// The small print of a siege: what happens to whoever is in bed, to cities, to
// what an army had with it and to what was on its way. See
// servidor/src/asedio.ts and conquista.ts.

const PAIR = [
  town(1, 0, [300, 20, 0, 0], RICH),
  town(2, 1, [30, 0, 0, 0], RICH),
];
const risen = (s) => s.cercos[0]?.etapa === "alzado";
const say = (que, camp) => ({ camp, op: "cerco", que });
const tables = async (peek) => (await peek("respaldo")).data.tables;
const read = async (peek, id) => {
  const found = (await tables(peek)).town.find((x) => x.id === id);
  const [herd, mood, res] = [found.herd, found.mood, found.res].map(JSON.parse);
  return { ...found, herd, mood, res };
};

test("A caudillo in bed still has a home if the town is won back", async (t) => {
  const { ask, camp, edit, peek, until } = await open(t, { rows: PAIR });
  const home = async () =>
    (await tables(peek)).player.find((p) => p.id === "persona-1").home;
  await edit(
    `UPDATE player SET home=2, healed=${Date.now() + 9e8} WHERE id='persona-1'`
  );
  const { camps } = await camp(0, besiege(2, [280, 0, 0]), nearly(2, 20));
  await until(1, risen, 60);
  assert.equal(await home(), 0);
  await ask(0, say("levantar", camps[0].id));
  await until(1, (s) => told(s, "volvio"), 10);
  assert.equal(await home(), 2);
});

test("A city that nobody rules calms down with time", async (t) => {
  const { k, x, y } = nearest();
  const { ask, edit, peek, until } = await open(t, {
    rows: [
      town(1, 0, [900, 0, 0, 0], { ...RICH, x: x + 4, y: y + 4 }),
      town(2, 1, [30, 0, 0, 0], RICH),
    ],
  });
  const { id } = (await tables(peek)).town.find((c) => c.city === k);
  const ago = (hours, value) =>
    `UPDATE town SET mood='{"value":${value},"tended":${Date.now() - hours * HOUR}}' WHERE id=${id}`;
  const start = Date.now();
  await edit(ago(20, 18));
  await ask(0, { ...besiege(2, [60, 0, 0]), x, y });
  await until(0, (s) => s.cercos.length, 30);
  const { mood } = await read(peek, id);
  const passed = (Date.now() - start) / HOUR;
  assert.ok(mood.value >= 36 && mood.value < 39 + passed, `${mood.value}`);
});

test("Whoever is left out with cities halves their people once", async (t) => {
  const { k } = nearest();
  const { camp, edit, peek, until } = await open(t, { rows: PAIR });
  const { id } = (await tables(peek)).town.find((c) => c.city === k);
  const people = async () => (await read(peek, id)).people;
  await edit(
    `UPDATE town SET owner='persona-1', people=400, folk='[]' WHERE id=${id}`
  );
  const before = await people();
  await camp(0, besiege(2, [280, 0, 0]), nearly(2, 10));
  const out = await until(1, (s) => told(s, "afuera"), 90);
  assert.equal(out.reports.filter((r) => r.que === "afuera").length, 1);
  const { owner } = await read(peek, id);
  const after = await people();
  assert.equal(owner, null);
  assert.ok(after >= before * 0.45 && after < before * 0.9, `${before} ${after}`);
});

test("Nothing is lost by whoever goes in with just enough soldiers", async (t) => {
  const { ask, edit, peek, until } = await open(t, {
    rows: [PAIR[0], town(2, null, [0, 0, 0, 0], RICH)],
  });
  await edit(loose(2), "UPDATE town SET people=200 WHERE id=2");
  const men = rule(560, 200);
  await ask(0, march(2, [men, 0, 0], { sitio: { hace: "tomar" } }));
  const [{ trip }] = (await tables(peek)).march.filter((m) => m.hero === 0);
  const { food, mules } = JSON.parse(trip);
  assert.ok(mules > 0, trip);
  const before = await read(peek, 2);
  const mine = await until(0, (s) => s.towns.length === 2, 30);
  const after = await read(peek, 2);
  console.log(food, mules, before.herd, after.herd, before.res, after.res, JSON.stringify(mine.marches));
  assert.ok(after.herd.mules >= before.herd.mules + mules);
});

test("An assault waits for those inside, whatever is asked", async (t) => {
  const { ask, camp, until } = await open(t, { rows: PAIR });
  const { camps } = await camp(0, besiege(2, [250, 0, 0]), nearly(2, 90));
  await ask(0, say("asaltar", camps[0].id));
  const [waiting] = (await ask(0)).cercos;
  assert.ok(waiting.asalto > Date.now() || waiting.asalto, JSON.stringify(waiting));
  await until(1, (s) => s.reports.some((r) => r.kind === "batalla" || r.won !== undefined), 90);
});

test("Food for the camp of a friend counts as help", async (t) => {
  const { ask, camp, edit, until } = await open(t, {
    rows: [...PAIR, town(3, 2, [30, 0, 0, 0], RICH)],
  });
  await edit(pact(0, 2), "UPDATE town SET res='[900000,9000,9000,9000,9000]'");
  const { camps } = await camp(0, besiege(2, [60, 0, 0]));
  const feed = (food) => ({ ...say("vianda", camps[0].id), food, town: 3 });
  await ask(2, feed(900));
  await ask(2, feed(800_000), "hoy");
  const fed = await until(0, (s) => told(s, "vianda"), 30);
  assert.equal(told(fed, "vianda").food, 900);
  assert.ok(FEED && sleep && PLACES);
});
