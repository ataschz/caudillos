// Some outlaws camped where there are passes since the revision. They leave that
// day, but nobody finds an empty place because of it.
import assert from "node:assert/strict";
import test from "node:test";
import {
  GUARD,
  hold,
  only,
  open,
  reach,
  ring,
  rule,
  still,
  told,
} from "./guardias.mjs";

const TOMORROW = {
  DOMINIOS_REVISION: new Date(Date.now() + 864e5).toISOString(),
};
/** Where there is a pass and, until that day, the weakest outlaws. */
const CAMP = [137, 146];
const sum = (list) => list.reduce((a, b) => a + b, 0);
const live = (c) => rule(24, ...c) > 0;
const [from] = ring(CAMP, 3).filter(live);
const to = ring(CAMP, 4).find((c) => live(c) && reach(c, from) > 3);
const lair = ring(CAMP, 5).find(
  (c) => live(c) && reach(c, from) > 3 && reach(c, to) > 3
);
const place = { from, lair, to };
const attack = {
  hero: false,
  kind: "ataque",
  op: "marchar",
  play: false,
  town: 1,
  troops: [50, 30, 15],
  x: CAMP[0],
  y: CAMP[1],
};
/** Everybody on the road had left long before. */
const EARLY = "UPDATE march SET depart=depart-600000";
/** And nobody gets there for a while. */
const SLOW = "UPDATE march SET arrive=arrive+600000, depart=depart-600000";

test("The outlaws of a pass stay until the revision, and then leave", async (t) => {
  assert.deepEqual(
    [rule(600, ...CAMP) > 0, rule(15, ...CAMP, 1), rule(15, ...CAMP)],
    [true, 1, 0]
  );
  const { ask, begin, wait } = await open(t, place, { env: TOMORROW });
  await ask(1, { ...hold(CAMP, 3, [10, 0, 0]), kind: "mangrullo" }, "no hay");
  await ask(0, attack);
  // They had left, so they find whom they were looking for.
  await begin(EARLY);
  const state = await wait(0, told("batalla"));
  const [fight] = only(state, "batalla");
  assert.ok(fight.won, JSON.stringify(fight));
  assert.ok(fight.loot[0] > 0);
  await wait(0, still);
  // And that was the last time.
  await ask(0, attack, "Ahí no");
  await ask(1, hold(CAMP, 3, [10, 0, 0]));
  const { posts } = await wait(1, (s) => s.posts.length);
  assert.equal(posts[0].kind, GUARD);
});

test("Whoever went against outlaws does not fight the guard there", async (t) => {
  const { ask, begin, edit, wait } = await open(t, place, { env: TOMORROW });
  await ask(0, attack);
  await begin(SLOW);
  await ask(1, hold(CAMP, 3, [10, 0, 0]));
  await wait(1, (s) => s.posts.length);
  assert.equal((await ask(0, { op: "estado" })).marches[0].kind, "ataque");
  await edit("UPDATE march SET arrive=arrive-600000 WHERE kind='ataque'");
  const state = await wait(0, told("vacio"));
  assert.equal(only(state, "batalla").length, 0);
  await wait(0, still);
  const { posts, towns } = await ask(1, { op: "estado" });
  assert.deepEqual(posts[0].troops.slice(0, 3), [10, 0, 0]);
  assert.equal(towns.length, 1);
  assert.deepEqual(
    (await ask(0, { op: "estado" })).towns[0].troops.slice(0, 3),
    [60, 40, 20]
  );
});

test("A town founded on a pass the day before stays there", async (t) => {
  const pass = ring(from, 6)
    .concat(ring(from, 7), ring(from, 8), ring(from, 9), ring(from, 10))
    .find((c) => rule(600, ...c) && rule(24, ...c, 1) && !live(c));
  assert.ok(pass, "there is another pass near");
  const { ask, begin, wait } = await open(t, place, { env: TOMORROW });
  const settle = {
    kind: "fundar",
    name: "La Víspera",
    op: "marchar",
    town: 1,
    x: pass[0],
    y: pass[1],
  };
  await ask(0, settle);
  await begin(EARLY);
  const state = await wait(0, (s) => s.towns.length > 2);
  const own = state.towns.find((x) => x.name === "La Víspera");
  assert.deepEqual([own.x, own.y], pass);
  // Nobody takes the pass from under them.
  await ask(1, hold(pass, 3, [10, 0, 0]));
  const back = await wait(1, still);
  assert.equal(back.posts.length, 0);
  assert.equal(back.towns[0].troops[0], 60);
});

test("A battle that waits for its chief goes on after that day", async (t) => {
  const { ask, begin, edit, wait } = await open(t, place, { env: TOMORROW });
  await ask(0, { ...attack, play: true });
  const { battles } = await wait(0, (s) => s.battles.length);
  await begin("UPDATE battle SET until=until+600000");
  let state = await ask(0, { op: "estado" });
  assert.deepEqual(
    state.battles.map(({ id }) => id),
    battles.map(({ id }) => id)
  );
  // Nobody comes to lead it.
  await edit("UPDATE battle SET until=0");
  state = await wait(0, told("batalla"));
  assert.equal(only(state, "vacio").length, 0);
});

/** Two towns send soldiers, and both wait for their chief before the camp. */
async function twice(t) {
  const world = await open(t, place, { env: TOMORROW });
  const { ask, edit, wait } = world;
  for (const from of [1, 2]) {
    await ask(0, { ...attack, play: true, town: from });
    await wait(0, (s) => s.battles.length === from);
    await edit("UPDATE battle SET until=until+600000");
  }
  return world;
}
/** Nobody came to lead them, and time is up. */
const decide = () => ["UPDATE battle SET until=?", [Date.now()]];
const taken = (state) =>
  only(state, "batalla")
    .map(({ loot }) => loot[0])
    .sort((a, b) => a - b);

test("Two attacks on the same outlaws take what they had once", async (t) => {
  const load = rule(17, 1);
  await t.test("and both of them until the revision", async (u) => {
    const { edit, wait } = await twice(u);
    await edit(decide());
    const state = await wait(0, (s) => only(s, "batalla").length === 2);
    assert.deepEqual(taken(state), [load, load]);
  });
  await t.test("when they wait for the other one", async (u) => {
    const { ask, begin, wait } = await twice(u);
    await begin(decide());
    await wait(0, told("vacio"));
    const state = await wait(0, still);
    assert.deepEqual(taken(state), [load]);
    assert.deepEqual([state.battles.length, state.towns.length], [0, 2]);
    // Those who found nobody lost nobody.
    const whole = (await ask(0, { op: "estado" })).towns.filter(
      ({ troops }) => troops.slice(0, 3).join() === "60,40,20"
    );
    assert.ok(whole.length > 0);
  });
  await t.test("when both were already fighting", async (u) => {
    const { begin, wait } = await twice(u);
    const foe = [2, 3, 4].map((k) => rule(16, 1, k));
    await begin([
      "UPDATE battle SET since=?1, until=?1, foe=?2",
      [Date.now(), JSON.stringify(foe)],
    ]);
    const state = await wait(0, (s) => only(s, "batalla").length === 2);
    assert.deepEqual(taken(state), [0, load]);
  });
  await t.test("and nothing else that was theirs either", async (u) => {
    const { begin, wait } = await twice(u);
    const foe = [14, 11, 6];
    const now = Date.now();
    // With food for everybody who gives themselves up. The second ones to win
    // have a chief, whom nobody follows nor respects for it.
    await begin(
      [
        "UPDATE battle SET since=?1, until=?1, foe=?2, trip=json_set(trip,'$.food',90000)",
        [now, JSON.stringify(foe)],
      ],
      "UPDATE battle SET hero=1, until=until+1 WHERE id=(SELECT MAX(id) FROM battle)"
    );
    const state = await wait(0, (s) => only(s, "batalla").length === 2);
    const all = only(state, "batalla");
    const late = all.find((r) => r.hero);
    const first = all.find((r) => !r.hero);
    assert.ok(late.won && first.won);
    const fallen = (r) => sum(foe) - sum(r.foeLeft);
    assert.ok(rule(293, fallen(first)) > 1);
    assert.deepEqual(
      [first, late].map((r) => [r.yielded ?? 0, r.guests]),
      [
        [rule(293, fallen(first)), rule(293, fallen(first))],
        [0, 0],
      ]
    );
    /** Horses of their own who fell, and of the outlaws. */
    const loose = (r, theirs) =>
      rule(278, r.sent[2] - r.left[2] + theirs * (foe[2] - r.foeLeft[2]));
    assert.ok(loose(first, 1) > loose(first, 0));
    assert.deepEqual(
      [first.horses, late.horses],
      [loose(first, 1), loose(late, 0)]
    );
    assert.deepEqual([late.followers, late.respect], [undefined, undefined]);
  });
});

test("A guard is not fought by those who went against the outlaws", async (t) => {
  const { ask, begin, edit, wait } = await open(t, place, { env: TOMORROW });
  const ARRIVE = "UPDATE march SET arrive=arrive-600000 WHERE kind='ataque'";
  await ask(0, attack);
  await ask(0, { ...attack, town: 2 });
  await begin(SLOW);
  // The first ones beat the outlaws, and somebody takes the pass.
  await edit(`${ARRIVE} AND origin=1`);
  await wait(0, told("batalla"));
  await ask(1, hold(CAMP, 3, [10, 0, 0]));
  const before = (await wait(1, (s) => s.posts.length)).posts[0];
  await edit(`${ARRIVE} AND origin=2`);
  await wait(0, told("vacio"));
  const state = await wait(0, still);
  assert.equal(only(state, "batalla").length, 1);
  assert.deepEqual(state.towns[1].troops.slice(0, 3), [60, 40, 20]);
  const [post] = (await ask(1, { op: "estado" })).posts;
  assert.deepEqual(post.troops.slice(0, 3), [10, 0, 0]);
  assert.ok(before.food - post.food < 300, `${before.food} ${post.food}`);

  // Whoever is sent there from now on does go against it.
  await ask(0, { ...attack, town: 2 });
  const fight = await wait(0, (s) => only(s, "batalla").length === 2);
  assert.ok(fight.reports.some((r) => r.place === "Guardia 3"));
});

test("Where they were sent counts from when they were told", async (t) => {
  const { ask, begin, edit, wait } = await open(t, place, { env: TOMORROW });
  await ask(0, attack);
  await begin(SLOW);
  await ask(1, hold(CAMP, 3, [10, 0, 0]));
  await wait(1, (s) => s.posts.length);
  // As if a chasqui had told them today to go against the guard.
  await edit([
    "UPDATE march SET arrive=arrive-600000, trip=json_set(trip,'$.since',?) WHERE kind='ataque'",
    [Date.now()],
  ]);
  const state = await wait(0, told("batalla"));
  assert.equal(only(state, "vacio").length, 0);
});
