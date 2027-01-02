import assert from "node:assert/strict";
import test from "node:test";
import { revised, seat } from "./past.mjs";
import {
  CAZADOR,
  CORDOBA,
  GAUCHO,
  HOUR,
  here,
  MILITIA,
  near,
  open,
  rule,
  SORTS,
  some,
  town,
} from "./unidades.mjs";

// Until the day of the revision the game is the one of before the units, and
// what had begun by then ends as it began. There is a way back too.

const units = await import("../src/unidades.ts");
const MARK = 1280;
const PACE = (k) => rule(12, k, 2, 0);

/** Every list as long as an army with units, by what it is called. */
function long(value, key, found = new Set()) {
  if (Array.isArray(value) && value.length === 5 + SORTS) {
    found.add(key);
  }
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      if (k !== "map") {
        long(v, Array.isArray(value) ? key : k, found);
      }
    }
  }
  return [...found];
}
/** Two neighbours at war, and who is fighting. */
async function war(t, more = {}) {
  const [home, there] = [near(CORDOBA), near(CORDOBA, 7)];
  const world = await open(t, {
    rows: [town(1, 0, home, [60, 0, 20, 0]), town(2, 1, there, [20, 0, 0, 0])],
    ...more,
  });
  const peace = [
    "UPDATE town SET calm=0, barred=0",
    "UPDATE player SET home=0, shield=0",
  ];
  await world.edit(...peace);
  const attack = (troops, more_) =>
    world.ask({
      ...{ hero: false, kind: "ataque", op: "marchar", play: true, town: 1 },
      ...{ troops, x: there[0], y: there[1] },
      ...more_,
    });
  const arrive = async () => {
    await world.hurry();
    const { battles } = await world.wait((s) => s.battles?.length);
    return battles[0].id;
  };
  const enter = async (id) => {
    const said = await world.raw("entrar", { id, seat: seat(0, 2) });
    return said.data.fight.setup;
  };
  return { ...world, arrive, attack, enter, home, peace, there };
}
const isMarked = ([ground]) => Math.floor(ground / MARK) % 2 === 1;

test("Without a date nothing is recruited, priced or paced as new", async (t) => {
  const { arrive, ask, attack, enter, look } = await war(t, { days: 0 });
  const before = here(await look());
  assert.equal((await look()).revision, undefined);
  const train = (what, no) =>
    ask({ count: 2, op: "entrenar", town: 1, what }, no);
  for (let unit = MILITIA; unit < MILITIA + SORTS; unit++) {
    // As if nobody had heard of them.
    await train(unit, "Elegí qué tropa y cuántos.");
  }
  const after = here(await train(4));
  for (const r of [1, 2, 3, 4]) {
    const due = 2 * rule(8, 4, r, 2);
    assert.ok(Math.abs(before.res[r] - after.res[r] - due) < 3, `good ${r}`);
  }
  // A lancer walks, and may take a horse of the town.
  const lasts = ({ marches }) => {
    const last = marches.reduce((a, b) => (b.id > a.id ? b : a));
    return last.arrive - last.depart;
  };
  const walk = lasts(await attack([5, 0, 0]));
  const ride = lasts(await attack([0, 0, 5]));
  const lent = lasts(await attack([5, 0, 0], { caballos: 5 }));
  assert.ok(Math.abs(walk / ride - PACE(2) / PACE(4)) < 0.02, `${walk / ride}`);
  assert.ok(Math.abs(lent - ride) < 50);
  const setup = await enter(await arrive());
  assert.equal(isMarked(setup), false);
  assert.equal(
    setup.slice(53).some((n) => n > 0),
    false
  );
});

test("Sixteen marches are not an army: every horse that is out is counted", async (t) => {
  const { edit, home, look, there } = await war(t, { days: 0 });
  const now = Date.now();
  await edit(
    ...Array.from({ length: 5 + SORTS }, () => [
      "INSERT INTO march (owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,depart,arrive,trip) VALUES ('persona-0','ataque',1,?,?,?,?,'[1,0,0,0,0]',0,'[0,0,0,0,0]','',0,?,?,?)",
      [...there, ...home, now, now + HOUR, '{"horses":1}'],
    ])
  );
  assert.equal(here(await look()).horsesAway, 5 + SORTS);
});

test("A battle from before the day ends by its rules, and the next by the new ones", async (t) => {
  const { arrive, ask, attack, begin, edit, enter, look, peace, wait } =
    await war(t, { days: 0 });
  await ask({ count: 2, op: "entrenar", town: 1, what: 2 });
  await attack([30, 0, 0], { caballos: 20 });
  const id = await arrive();
  const old = await enter(id);
  assert.equal(isMarked(old), false);

  await begin();
  assert.ok((await look()).revision);
  assert.deepEqual(await enter(id), old);
  // Whoever was learning comes out as a lancer, already paid for.
  await edit("UPDATE job SET start=0, done=0, each=1");
  assert.equal(here(await look()).troops[0], 32);
  // Nobody leads it: it is over on its own, and everybody is somewhere.
  await edit("UPDATE battle SET until=1");
  const state = await wait((s) => s.reports.some((r) => r.kind === "batalla"));
  const report = state.reports.find((r) => r.kind === "batalla");
  assert.equal(report.sent[0], 30);
  assert.ok(report.astride, "They fought on horses of the town");
  assert.equal(report.juntan, undefined);

  await edit("DELETE FROM march", "DELETE FROM report", ...peace);
  await attack([20, 0, 0]);
  const now = await enter(await arrive());
  assert.ok(isMarked(now));
  assert.deepEqual(now.slice(53, 55), [3, 5]);
});

test("Who sees a column from afar knows how many, and not who", async (t) => {
  const { ask, attack, edit, look } = await war(t);
  const troops = [60, 0, 20, 0, 0, ...some({ [MILITIA]: 50 })];
  await edit(["UPDATE town SET troops=? WHERE id=1", [JSON.stringify(troops)]]);
  await attack([50, 0, 0], { unidades: some({ [MILITIA]: 50 }) });
  const mine = (await look()).marches[0];
  assert.equal(units.unitsOf(mine.troops)[0], 50);
  const seen = await ask({ mapa: true, op: "estado" }, "", 1);
  // All but where it is by now, which changes from one look to the next.
  const columnsOf = ({ map }) =>
    map.armies
      .filter(([id]) => id === mine.id)
      .map(([id, , , ...rest]) => [id, ...rest]);
  const columns = columnsOf(seen);
  const other = JSON.stringify([columns, seen.incoming]);
  // With common soldiers they see the very same.
  await edit("UPDATE march SET troops='[50,0,0,0,0]'");
  const plain = await ask({ mapa: true, op: "estado" }, "", 1);
  assert.ok(columns.length || seen.incoming.length);
  assert.equal(JSON.stringify([columnsOf(plain), plain.incoming]), other);
  assert.deepEqual(long([columns, seen.incoming]), []);
  assert.deepEqual(long(seen.towns), []);
});

test("There is a way back: nobody is lost, and the code from before can read it", async (t) => {
  const { arrive, attack, become, edit, enter, look, raw, there, wait } =
    await war(t);
  const army = (all, list) => JSON.stringify([...all, 0, 0, ...some(list)]);
  await edit(
    [
      "UPDATE town SET troops=? WHERE id=1",
      [army([60, 30, 20], { [CAZADOR]: 25, [GAUCHO]: 20, [MILITIA]: 50 })],
    ],
    [
      "UPDATE town SET troops=? WHERE id=2",
      [army([20, 6, 4], { [MILITIA]: 15, [CAZADOR]: 6 })],
    ],
    "ALTER TABLE herido ADD COLUMN loose INTEGER NOT NULL DEFAULT 0",
    [
      "INSERT INTO herido (town,troops,folk,done,loose) VALUES (1,?,0,?,1)",
      [army([8, 0, 0], { [MILITIA]: 8 }), Date.now() + HOUR],
    ],
    [
      "INSERT INTO job (town,kind,what,qty,start,each,done) VALUES (1,'tropa',29,2,?1,1e9,?1+1e9),(1,'tropa',22,2,?1,1e9,?1+1e9),(1,'obra',22,1,?1,1e9,?1+1e9)",
      [Date.now()],
    ]
  );
  await attack([10, 5, 5], {
    unidades: some({ [CAZADOR]: 5, [GAUCHO]: 5, [MILITIA]: 10 }),
  });
  // It has begun, so who defends the place is already written.
  const id = await arrive();
  await enter(id);
  await attack([10, 0, 0], { unidades: some({ [MILITIA]: 10 }) });
  // Whoever is attacked calls their soldiers back, so these come now.
  await edit([
    "INSERT INTO auxilio (town,owner,origin,troops,since,until,due) VALUES (1,'persona-1',2,?,?,0,?)",
    [army([6, 0, 0], { [MILITIA]: 6 }), Date.now(), Date.now() + HOUR],
  ]);
  // And what others keep inside of something else: who starved on the way, and
  // who was lent to a camp that is going to storm a town.
  const few = army([3, 2, 0], { [MILITIA]: 2, [CAZADOR]: 1 });
  await edit([
    `UPDATE march SET trip=json_set(trip,'$.starved',json(?1),'$.campo',json_object('band',json_array(json_object('id',1,'owner','persona-1','troops',json(?1))),'sent',json(?1))) WHERE kind='ataque'`,
    [few],
  ]);
  const tables = async () => (await raw("respaldo")).data.tables;
  const ARMIES = ["town", "march", "battle", "post", "auxilio", "herido"];
  const count = (all) =>
    ARMIES.map((name) =>
      all[name].map(({ troops }) => units.count(JSON.parse(troops)))
    );
  const before = await tables();
  const mixed = (all) =>
    ARMIES.filter((name) =>
      all[name].some(({ troops }) => JSON.parse(troops).length > 5)
    );
  assert.deepEqual(mixed(before), [
    "town",
    "march",
    "battle",
    "auxilio",
    "herido",
  ]);

  // With a date it does nothing: there would be more of them in a minute.
  await become({ ...revised(1), DOMINIOS_VOLVER: "unidades" });
  await look();
  assert.equal(mixed(await tables()).length, 5);
  await become({ DOMINIOS_VOLVER: "unidades" });
  await look();
  const after = await tables();
  assert.deepEqual(mixed(after), []);
  assert.deepEqual(count(after), count(before));
  assert.deepEqual(
    after.job.map(({ kind, what }) => [kind, what]),
    [
      ["tropa", 4],
      ["tropa", 4],
      ["obra", 22],
    ]
  );
  assert.ok(after.herido.every((w) => !w.loose));
  for (const row of [...after.battle, ...after.march]) {
    const { troops, foe = "[]", trip } = row;
    assert.deepEqual(long([troops, foe, trip].map((v) => JSON.parse(v))), []);
    assert.equal(JSON.parse(trip).era, undefined);
  }
  assert.ok(there);
  // The other code writes who defends, and who is in bed, with three places, and
  // lays what it finds there in the plan of a battle, one thing after another.
  const wide = (list) => list.map((text) => JSON.parse(text).length);
  const [battle] = after.battle;
  assert.deepEqual(wide([battle.foe, battle.troops]), [3, 5]);
  assert.deepEqual(wide(after.herido.map((w) => w.troops)), [3]);
  assert.deepEqual(wide(after.auxilio.map((w) => w.troops)), [3]);
  const plan = await enter(id);
  assert.equal(isMarked(plan), false);

  // And that very code, if somebody has it built:
  //   ANTES=<its folder>/servidor/dist node --test tests/unidades-fecha.test.mjs
  if (!process.env.ANTES) {
    return;
  }
  process.env.DIST = process.env.ANTES;
  t.after(() => {
    process.env.DIST = "dist";
  });
  await become({});
  assert.deepEqual(await enter(id), plan);
  await edit("UPDATE battle SET until=1");
  const { reports } = await wait((s) =>
    s.reports.some((r) => r.kind === "batalla")
  );
  const { foe, foeLeft, left, sent } = reports.find(
    (r) => r.kind === "batalla"
  );
  assert.deepEqual([sent, foe], [[10, 5, 5], plan.slice(10, 13)]);
  assert.ok(left.every((n, k) => n <= sent[k]));
  assert.ok(foeLeft.length === 3 && foeLeft.every((n, k) => n <= foe[k]));
});
