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

const TOMORROW = { DOMINIOS_REVISION: "" };
/** Where there is a pass and, until that day, the weakest outlaws. */
const CAMP = [137, 146];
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
