import assert from "node:assert/strict";
import test from "node:test";
import { past, rules } from "./past.mjs";
import "./workers.mjs";

const { Field, reckon, withMore } = await import("../src/motor.ts");
const { dismount, riding } = await import("../src/montados.ts");

// Before the day of the revision. Since then lancers have their own horses, and
// montados-revision.test.mjs tells how it is.
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const rule = await rules();
/** Nobody but grown men, so that nobody is born while the test goes on. */
const men = (n) => [0, 0, 0, 0, 0, 0, 0, n, 0, 0, ...new Array(10).fill(0)];

const HOME = [rule(22, 1, 0) - 8, rule(22, 1, 1)];
/** A free cell so many cells away, on land. */
function spot(far, fits = (x, y) => rule(24, x, y)) {
  for (let n = far; n < far + 30; n++) {
    for (let y = HOME[1] - n; y <= HOME[1] + n; y++) {
      for (const x of [HOME[0] - n, HOME[0] + n]) {
        const near = Math.max(Math.abs(x - HOME[0]), Math.abs(y - HOME[1]));
        if (near === n && fits(x, y)) {
          return [x, y];
        }
      }
    }
  }
  return assert.fail("There is no room");
}
const camp = (far, level) => spot(far, (x, y) => rule(15, x, y) === level);
const NEAR = camp(3, 1);
const FAR = camp(38, 3);

const town = (id, owner, [x, y], troops) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [8, 1, 1, 1, 1, 9, 9, 9, 0, 0],
    name: `Pueblo ${id}`,
    owner: owner === null ? null : `persona-${owner}`,
    res: new Array(5).fill(9000),
    rest: 0,
    troops,
    x,
    y,
  },
];

async function open(t, { haste = 60, rows = [], troops = [50, 20, 10, 0] }) {
  const { alive, write } = await past(t, {
    factions: [2, 3],
    rows: [town(1, 0, HOME, troops), ...rows],
    world: "virreinato-2",
  });
  let world = await alive({ DOMINIOS_PRISA: String(haste) });
  const ask = async (order, refused, n = 0) => {
    const { data, status } = await world.play(n, order);
    assert.equal(status, refused ? 409 : 200, JSON.stringify([order, data]));
    if (refused) {
      assert.ok(data.error.includes(refused), data.error);
    }
    return data;
  };
  const look = (n = 0) => ask({ mapa: true, op: "estado" }, "", n);
  const edit = async (...queries) => {
    await world.close();
    await write(queries.map((q) => (Array.isArray(q) ? q : [q, []])));
    world = await alive({ DOMINIOS_PRISA: String(haste) });
  };
  await look();
  await edit([
    "UPDATE town SET herd=json_set(herd,'$.mules',40,'$.horses',30), people=60, folk=?, barred=?, calm=? WHERE owner IS NOT NULL",
    [JSON.stringify(men(60)), Date.now() + 9e9, Date.now() + 9e9],
  ]);
  /** Those who are on the way get there now, having walked all of it. */
  const hurry = () => {
    const now = Date.now();
    return edit(
      `UPDATE march SET depart=${now}-(arrive-depart), arrive=${now + 20}`
    );
  };
  const wait = async (what, n = 0) => {
    for (const end = Date.now() + 20_000; Date.now() < end; ) {
      const state = await look(n);
      const found = what(state);
      if (found) {
        return state;
      }
      await sleep(60);
    }
    return assert.fail(`Never ${what}`);
  };
  return { ask, edit, hurry, look, wait };
}
const go = ([x, y], troops, more = {}) => ({
  hero: false,
  kind: "ataque",
  op: "marchar",
  play: false,
  town: 1,
  troops,
  x,
  y,
  ...more,
});
const lasts = ({ arrive, depart }) => arrive - depart;
const herdOf = (state, n = 0) => state.towns[n].herd;

test("Lancers learn something else for the difference, and riders take a horse", async (t) => {
  const { ask, edit, look } = await open(t, {});
  const before = (await look()).towns[0];
  const teach = (what, count) => ({ count, op: "especializar", town: 1, what });
  let [here] = (await ask(teach(3, 5))).towns;
  assert.deepEqual(here.troops, [45, 20, 10, 0, 0]);
  assert.equal(here.mouths, before.mouths);
  assert.equal(here.people, before.people);
  for (const r of [1, 2, 3, 4]) {
    const spent = before.res[r] - here.res[r];
    assert.ok(Math.abs(spent - 5 * rule(321, 3, r, 2)) < 5, `${r}: ${spent}`);
  }
  [here] = (await ask(teach(4, 6))).towns;
  assert.equal(here.herd.horses, 24);
  await ask(teach(4, 30), "caballos");
  await ask(teach(2, 1), "Elegí en qué");
  await ask(teach(3, 50), "No tenés tantas tropas");
  // They come out as what they learnt, and nobody is lost.
  await edit("UPDATE job SET start=0, done=0, each=1");
  [here] = (await look()).towns;
  assert.deepEqual(here.troops, [39, 25, 16, 0, 0]);
  assert.equal(here.mouths, before.mouths);
  await edit(
    `UPDATE town SET levels='${JSON.stringify([8, 1, 1, 1, 1, 9, 9, 3, 0, 0])}'`
  );
  await ask(teach(4, 1), "cuartel en nivel 4");
});

test("They go as fast as riders only if nobody walks", async (t) => {
  const { ask, look } = await open(t, {});
  const send = async (troops, caballos) => {
    const { marches } = await ask(go(NEAR, troops, { caballos }));
    const march = marches.find((m) => !seen.has(m.id));
    seen.add(march.id);
    return march;
  };
  const seen = new Set();
  const foot = lasts(await send([5, 0, 0], 0));
  const some = await send([5, 5, 0], 6);
  const all = await send([5, 5, 0], 10);
  const riders = await send([0, 0, 5], 0);
  assert.equal(some.montados, 6);
  assert.ok(Math.abs(lasts(some) - foot) < 5);
  assert.ok(Math.abs(lasts(all) - lasts(riders)) < 5);
  assert.ok(lasts(all) < 0.7 * foot);
  assert.equal(herdOf(await look()).horses, 14);
  await ask(go(NEAR, [5, 5, 0], { caballos: 11 }), "Son 10 a pie");
  await ask(go(NEAR, [0, 0, 2], { caballos: 1 }), "ya van montados");
  await ask(go(NEAR, [20, 0, 0], { caballos: 15 }), "caballo");
  await ask(go(NEAR, [5, 0, 0], { caballos: -1 }), "Elegí cuántos caballos");
  assert.equal(herdOf(await look()).horses, 14);
});

test("Their horses eat on a long way, and come back with them", async (t) => {
  const { ask, edit, hurry, look, wait } = await open(t, {});
  const state = await ask(go(FAR, [30, 20, 0], { caballos: 30 }));
  const [{ viveres }] = state.marches;
  assert.equal(viveres.each, 50 * rule(7, 2) + 30 * (rule(7, 4) - rule(7, 2)));
  assert.equal(herdOf(state).horses, 0);
  await hurry();
  const { marches, reports } = await wait((s) => s.reports.length);
  const [report] = reports;
  assert.equal(report.won, true);
  assert.deepEqual(report.sent, [30, 20, 0]);
  const [out, left] = report.astride;
  assert.equal(out, 30);
  assert.ok(left <= report.left[0]);
  // Lancers again, all of them, and nobody became a trained rider.
  assert.equal(report.left[2], 0);
  assert.equal(marches[0].montados, left || undefined);
  await hurry();
  await wait((s) => !s.marches.length);
  await edit("UPDATE town SET at=at");
  const here = (await look()).towns[0];
  assert.equal(here.herd.horses, left + (report.horses ?? 0));
  assert.equal(here.troops[2], 10);
});

test("Whoever turns round, or goes to live in another town, keeps the horses", async (t) => {
  const other = spot(6);
  const { ask, hurry, look, wait } = await open(t, {
    rows: [town(2, 0, other, [0, 0, 0, 0])],
  });
  const [{ id }] = (await ask(go(NEAR, [8, 0, 0], { caballos: 8 }))).marches;
  await ask({ march: id, op: "volver" });
  assert.equal((await look()).marches[0].montados, 8);
  await hurry();
  assert.equal(herdOf(await wait((s) => !s.marches.length)).horses, 30);
  await ask(go(other, [8, 0, 0], { caballos: 8, kind: "refuerzo" }));
  await hurry();
  const { towns } = await wait((s) => !s.marches.length);
  const [here, there] = towns;
  assert.deepEqual(
    [here.herd.horses, there.herd.horses - here.herd.horses],
    [22, there.herd.horses - 22]
  );
  assert.equal(there.troops[0], 8);
  assert.ok(there.herd.horses >= 8);
});

test("If nobody comes back, their horses are for whoever stood up to them", async (t) => {
  const there = spot(6);
  const { ask, edit, hurry, wait } = await open(t, {
    rows: [town(2, 1, there, [60, 60, 20, 0])],
  });
  await edit("UPDATE town SET herd=json_set(herd,'$.horses',0) WHERE id=2");
  await ask({ mapa: true, op: "estado" });
  await edit("UPDATE town SET herd=json_set(herd,'$.horses',12) WHERE id=1");
  await ask(go(there, [6, 6, 0], { caballos: 12 }));
  await hurry();
  const state = await wait((s) => s.reports.length, 1);
  const [report] = state.reports;
  assert.equal(report.won, true);
  assert.equal(report.astride[0], 6);
  const got = herdOf(state).horses;
  // Half of the horses of the fallen, and none twice.
  assert.ok(got >= 4 && got <= 12, `${got}`);
});

test("Those who were on their way before there were any go on as they left", async (t) => {
  const { ask, edit, hurry, look, wait } = await open(t, {});
  await ask(go(NEAR, [20, 0, 5]));
  await edit("UPDATE march SET trip=json_remove(trip,'$.mounts')");
  await hurry();
  const { reports } = await wait((s) => s.reports.length);
  assert.equal(reports[0].astride, undefined);
  assert.equal(reports[0].won, true);
  await hurry();
  await wait((s) => !s.marches.length);
  assert.ok(herdOf(await look()).horses >= 30);
});

test("Led or not, those who rode come back as lancers and nobody is added", () => {
  const troops = [20, 16, 4, 0];
  const foe = [0, 14, 0];
  const plain = [1, 2, 0, 1, ...troops.slice(0, 3), 2, 0, 0, ...foe, 0];
  const more = (mounts, guns) =>
    withMore(plain, {
      guns,
      kits: [],
      militia: 0,
      riding: riding(troops, mounts),
    });
  // With guns behind them, which stand on their own ground.
  const setup = more(23, [2, 0]);
  const field = new Field(setup);
  const count = (fits) => {
    let n = 0;
    for (let i = 32; i < field.w[0]; i += 24) {
      n += Number(field.w[i + 1] === 0 && fits(field.w[i], field.w[i + 11]));
    }
    return n;
  };
  // Twenty lancers ride and three horses are for riflemen, who get down.
  assert.equal(
    count((k, mark) => k === 4 && mark === -2),
    20
  );
  assert.equal(
    count((k) => k === 2),
    0
  );
  assert.equal(
    count((k) => k === 4),
    25
  );
  assert.deepEqual(field.outcome().left, troops.slice(0, 3));
  assert.equal(field.outcome().riding, 20);
  assert.deepEqual(field.outcome().guns, [2, 0]);
  field.finish();
  for (const end of [field.outcome(), reckon(setup)]) {
    assert.equal(end.won, true);
    assert.ok(end.riding <= Math.min(20, end.left[0]));
    assert.ok(end.left.every((n, k) => n >= 0 && n <= troops[k]));
    const { kept, loose } = dismount({ trip: { mounts: 23 }, troops }, end, 20);
    assert.equal(kept + loose, 23);
    assert.equal(kept, 3 + end.riding);
  }
  // Without horses the setup is what it always was.
  assert.equal(more(0, [0, 0]), plain);
});
