import assert from "node:assert/strict";
import test from "node:test";
import {
  besiege,
  FEED,
  HOUR,
  LONG_AGO,
  loose,
  march,
  nearest,
  nearly,
  open,
  pact,
  RICH,
  RUSH,
  rule,
  still,
  told,
  town,
} from "./cerco.mjs";
import { landed } from "./past.mjs";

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
  const { ask, camp, edit, jump, peek, until } = await open(t, {
    rows: PAIR,
    since: LONG_AGO,
  });
  const home = async () =>
    (await tables(peek)).player.find((p) => p.id === "persona-1").home;
  await edit(
    `UPDATE player SET home=2, healed=${Date.now() + 9e8} WHERE id='persona-1'`
  );
  const { camps } = await camp(0, besiege(2, [280, 0, 0]));
  await jump(0, nearly(2, 1));
  await ask(1);
  // It rises, and those outside have most of a day left before they go in.
  await jump(2);
  await until(1, risen);
  assert.equal(await home(), 0);
  await ask(0, say("levantar", camps[0].id));
  await ask(1);
  await jump(1);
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
  assert.ok(
    after >= before * 0.45 && after < before * 0.9,
    `${before} ${after}`
  );
});

test("Nothing is lost by whoever goes in with just enough soldiers", async (t) => {
  // Slow enough to load them on the way, and for nobody to be born meanwhile.
  const { ask, edit, peek, until } = await open(t, {
    rows: [PAIR[0], town(2, null, [0, 0, 0, 0], RICH)],
    rush: 1,
    since: LONG_AGO,
  });
  await edit(
    loose(2),
    "UPDATE town SET people=200 WHERE id=2",
    // What they give to whoever lives there.
    "UPDATE town SET res='[300000,300000,300000,300000,300000]' WHERE id=1"
  );
  const men = rule(560, 200);
  await ask(0, march(2, [men, 0, 0], { sitio: { hace: "tomar" } }));
  await edit(
    "UPDATE march SET loot='[0,0,0,0,700]', trip=json_set(trip,'$.mules',7,'$.horses',5)",
    landed()
  );
  const mine = await until(0, (s) => s.towns.length === 2, 30);
  const after = await read(peek, 2);
  assert.deepEqual(mine.marches, [], "nobody goes home");
  assert.equal(after.troops, JSON.stringify([men, 0, 0, 0, 0]));
  assert.ok(after.herd.mules >= 300 + 7);
  assert.ok(after.herd.horses >= 30 + 5);
  assert.ok(after.res[4] >= 9000 + 700);
});

test("An assault waits for those inside, whatever is asked", async (t) => {
  const { ask, camp, edit, jump, until } = await open(t, {
    rows: PAIR,
    since: LONG_AGO,
  });
  const { camps } = await camp(0, besiege(2, [250, 0, 0]));
  // From now on, the time there is to get ready is two whole hours.
  await jump(0, still(2, 90));
  await ask(0, say("asaltar", camps[0].id));
  const [waiting] = (await ask(0)).cercos;
  assert.ok(waiting.asalto);
  const [fight] = (await ask(0)).battles;
  assert.ok(fight.until > Date.now(), "there is time to get ready");
  // Nobody has to wait in any other battle that neither of the two wants.
  await ask(0, { battle: fight.id, op: "postura", play: false });
  const later = (await ask(1)).battles.find((b) => b.id === fight.id);
  assert.equal(later?.until, fight.until);
  await edit(`UPDATE battle SET until=${Date.now()}`);
  await until(1, (s) => s.reports.some((r) => r.won !== undefined), 90);
});

test("Food for the camp of a friend counts as help", async (t) => {
  const { ask, camp, edit, until } = await open(t, {
    rows: [...PAIR, town(3, 2, [30, 0, 0, 0], RICH)],
  });
  await edit(pact(0, 2), "UPDATE town SET res='[900000,9000,9000,9000,9000]'");
  const { camps } = await camp(0, besiege(2, [60, 0, 0]));
  const feed = (food) => ({ ...say("vianda", camps[0].id), food, town: 3 });
  await ask(2, feed(900));
  // As if they had been given all they may have in a day, which is five seconds
  // here: this one does not end.
  await edit([
    "INSERT INTO apoyo (owner,at,n) VALUES ('persona-0',?,1e9)",
    [Date.now() + 9e8],
  ]);
  await ask(2, feed(900), "ya recibió toda la ayuda");
  const fed = await until(0, (s) => told(s, "vianda"), 30);
  assert.equal(told(fed, "vianda").food, 900);
});

test("What others had offered to a town does not wait for who takes it", async (t) => {
  const { ask, camp, peek, until } = await open(t, {
    rows: [...PAIR, town(3, 2, [30, 0, 0, 0], RICH)],
  });
  // The offer is there before the town begins to give in.
  await camp(0, besiege(2, [280, 0, 0]), nearly(2, 20), [
    "INSERT INTO happening (kind,owner,town,province,x,y,level,terms,since,until) VALUES ('oferta','persona-2',3,0,0,0,2,'[1,50,2,50]',?1,?1+900000000)",
    [Date.now()],
  ]);
  assert.ok(await until(0, (s) => s.towns.length === 2, 90));
  const { happening } = await tables(peek);
  assert.deepEqual(
    happening.filter((h) => h.kind === "oferta"),
    []
  );
  // And whoever made it has its goods again.
  assert.ok((await ask(2)).reports.some((r) => r.kind === "vencida"));
});

test("Between the date and the first siege, the capital stays where it is", async (t) => {
  // Some days more: an hour of these is 200 ms.
  const { ask, edit } = await open(t, {
    rows: [PAIR[0], town(2, 0, [60, 0, 0, 0], RICH)],
    rush: 60,
    since: new Date(Date.now() - 1000).toISOString(),
  });
  await edit(
    "INSERT INTO raiz (town,origin,rank,step,hungry,at) VALUES (2,1,1,99,0,0)",
    "UPDATE player SET home=2"
  );
  const early = await ask(0);
  assert.ok(early.revision.abre > Date.now());
  assert.equal(early.capital.town, 1);
  await ask(0, { op: "capital", town: 2 }, "Todavía no se puede mudar");
});

test("Soldiers do not go from a town that rose to another that did", async (t) => {
  const { ask, camp, edit, peek, until } = await open(t, {
    rows: [
      town(1, 0, [700, 20, 0, 0], RICH),
      PAIR[1],
      // Nobody leaves this one, which is the first to rise.
      town(3, 1, [0, 0, 0, 0], RICH),
    ],
    // Whoever besieges goes in after a day, and it has to be seen before.
    rush: RUSH / 20,
  });
  await ask(0, besiege(3, [300, 0, 0]));
  await camp(0, besiege(2, [300, 0, 0]));
  await until(0, (s) => s.cercos.length === 2, 100);
  const rises = async (id, ...queries) => {
    await edit(
      FEED,
      nearly(id, 1),
      `UPDATE sitio SET state=json_set(state,'$.shut',12) WHERE town=${id}`,
      ...queries
    );
    const isUp = (c) => c.town === id && c.etapa === "alzado";
    await until(1, (s) => s.cercos.some(isUp), 100);
  };
  await rises(3, still(2, 90));
  await rises(2);
  const { campamento, march, town: towns } = await tables(peek);
  const all = (list) =>
    list
      .filter((c) => c.owner === "persona-1")
      .reduce((n, c) => n + JSON.parse(c.troops)[0], 0);
  assert.equal(all(towns), 0);
  assert.equal(all(march), 0);
  assert.ok(all(campamento) > 0, "they wait outside one of them");
});
