import assert from "node:assert/strict";
import test from "node:test";
import { at, midway, open, row, town } from "./niebla.mjs";
import { rules } from "./past.mjs";

const HASTE = 3000;
const rule = await rules();
const SIGHT = rule(53, 0, 0);
const HOUR = 3_600_000;
/** Everything known gets a few hours older, and maybe something changes. */
const later = (what, ...changes) => [
  ...changes,
  [
    "UPDATE known SET data=json_set(data, ?1, json_extract(data, ?1)-?2) WHERE owner='persona-0'",
    [`$.${what}.at`, HOUR],
  ],
];

/** One chasqui, and two towns to go from one to the other. */
async function between(t, a, b, more, haste = HASTE) {
  const { ask, edit, wait } = await open(t, {
    factions: [2, 3, 2],
    haste,
    riders: 1,
    rows: [town(1, 0, a, { troops: [40, 60, 10, 0] }), town(2, 0, b), ...more],
  });
  /** Whether a chasqui left them on the way, what it said, and what is known
   * when they arrive. */
  const trip = async (order) => {
    let ride;
    const { now } = await ask(0, { play: false, town: 1, ...order });
    const state = await wait(0, (s) => {
      ride ??= s.rides[0];
      assert.ok(ride || s.riders === 1, "nobody left without a reason");
      return !s.marches.length;
    });
    return { now, ride, rode: ride !== undefined, state };
  };
  const army = {
    hero: false,
    kind: "refuerzo",
    op: "marchar",
    // On foot, so that there is time for a chasqui to ride ahead.
    troops: [0, 5, 0],
    x: b[0],
    y: b[1],
  };
  const carts = { goods: [0, 100, 0, 0, 0], op: "enviar", to: 2 };
  await edit(["DELETE FROM known"]);
  return { army, carts, edit, trip };
}

test("A chasqui only rides by himself with something new", async (t) => {
  const [a, c] = row(0, 50);
  const lone = midway(a, c);
  const { army, carts, edit, trip } = await between(t, a, c, [
    town(3, 1, lone),
  ]);
  const old = `towns."${lone}"`;
  const first = await trip(army);
  assert.equal(first.rode, true, "nobody knew that place");
  assert.deepEqual(first.ride.from, { back: false, x: c[0], y: c[1] });
  await edit(later(old));
  const again = await trip(army);
  assert.equal(again.rode, false, "it is the same as before");
  assert.ok(at(again.state, lone)[9] > again.now, "but the date is of today");

  // A town that grows is not worth a ride, but it is told on arrival.
  await edit(
    later(
      old,
      "UPDATE town SET levels='[4,2,2,2,2,0,0,0,0,3,0,0,0,0,0,0,0]' WHERE id=3"
    )
  );
  const grown = await trip(army);
  assert.equal(grown.rode, false);
  assert.equal(at(grown.state, lone)[7], 15);

  // Another owner is, unless they are carts: those tell it on arrival.
  await edit(later(old, "UPDATE town SET owner='persona-2' WHERE id=3"));
  const taken = await trip(carts);
  assert.equal(taken.rode, false);
  assert.equal(at(taken.state, lone)[6], "Persona2");
  await edit(later(old, "UPDATE town SET owner='persona-1' WHERE id=3"));
  const back = await trip(army);
  assert.equal(back.rode, true);
  assert.equal(at(back.state, lone)[6], "Persona1");

  // And so is an empty place.
  await edit(later(old, "DELETE FROM town WHERE id=3"));
  const gone = await trip(army);
  assert.equal(gone.rode, true);
  assert.equal(at(gone.state, lone), undefined);
});

test("The mangrullos of others are news once", async (t) => {
  const [a, c] = row(0, 50);
  const far = [a[0], a[1] + 40];
  const spot = midway(a, c);
  const { army, edit, trip } = await between(t, a, c, [town(3, 1, far)]);
  const old = `posts."${spot}"`;
  const post = ({ map }) =>
    map.posts.find(([, , x, y]) => x === spot[0] && y === spot[1]);
  const now = Date.now();
  await edit([
    [
      "INSERT INTO post (owner,kind,x,y,name,town,troops,food,at,due,warned,refill) VALUES ('persona-1',1,?,?,'La Loma',3,'[5,0,0,0]',50000,?,?,0,0)",
      [...spot, now, now + 1000 * HOUR],
    ],
  ]);
  const first = await trip(army);
  assert.equal(first.rode, true);
  assert.equal(post(first.state)[5], "La Loma");
  await edit(later(old));
  const again = await trip(army);
  assert.equal(again.rode, false);
  assert.ok(post(again.state)[7] > again.now);
  await edit(later(old, "DELETE FROM post"));
  const gone = await trip(army);
  assert.equal(gone.rode, true);
  assert.equal(post(gone.state), undefined);
});

test("What is in sight from home needs no chasqui", async (t) => {
  const [a, near, c] = row(0, 6, 50);
  assert.ok(near[0] - a[0] < SIGHT);
  const { army, edit, trip } = await between(t, a, c, [town(3, 1, near)]);
  const first = await trip(army);
  assert.equal(at(first.state, near)[6], "Persona1");
  assert.equal(first.rode, false);
  await edit(["UPDATE town SET owner='persona-2' WHERE id=3"]);
  const taken = await trip(army);
  assert.equal(at(taken.state, near)[6], "Persona2");
  assert.equal(taken.rode, false);
});

test("A camp is news when it is found, and when it moves", async (t) => {
  // One that never moves, with room for a town on each side.
  const [camp, x, y] = [20, 107, 157];
  assert.ok(rule(92, camp, 5), "it stays there");
  assert.deepEqual(
    [0, 1].map((k) => Math.round(rule(93, camp, 0, k))),
    [x, y]
  );
  const { army, edit, trip } = await between(
    t,
    [x - 20, y - 3],
    [x + 20, y - 3],
    [],
    // A chasqui takes a second at least, so the army cannot run.
    1000
  );
  const seen = ({ map }) => map.camps.find(([id]) => id === camp);
  const first = await trip(army);
  assert.equal(first.rode, true);
  assert.ok(seen(first.state));
  await edit(later(`camps."${camp}"`));
  const again = await trip(army);
  assert.equal(again.rode, false);
  assert.ok(seen(again.state)[5] > again.now);

  // They remember it far from there.
  await edit([
    `UPDATE known SET data=json_set(data, '$.camps."${camp}".x', ${x - 30}) WHERE owner='persona-0'`,
  ]);
  const moved = await trip(army);
  assert.equal(moved.rode, true);
  assert.equal(Math.round(seen(moved.state)[2]), x);
});
