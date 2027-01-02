import assert from "node:assert/strict";
import test from "node:test";
import { PLACES } from "../../reglas/lugares.js";
import { billOf, greatAt, hurryOf } from "../../reglas/mayores.js";
import { past, revised, rules, settled } from "./past.mjs";

// A great work in a hurry, on the compiled worker. What goes by is written on
// the disk while nobody is awake: the town is already up to date until tomorrow,
// so the only thing that moves its store is the work.

const rule = await rules();
const WORLD = "virreinato-2";
const HOUR = 3_600_000;
const [STORE, LEVEL] = [5, 11];
const GOODS = [0, 1, 2, 3, 4];
const LAND = [0, 1, 2, 3, 4, 4, 1, 1, 0, 4, 0, 2, 3, 2];
const LEVELS = PLACES.map((p, n) => (p && "work" in p && n < 20 ? 10 : 0));
const RICH = GOODS.map(() => 40_000);
const WARES = GOODS.concat(0, 0).map(() => 9000);
const DEPOT = { dry: 0, free: 0, shut: 0, stock: WARES };
const { goods: PRICE, seconds } = billOf(rule, greatAt(STORE, LAND), LEVEL);
const less = (a, b) => a.map((v, r) => v - b[r]);
const near = (a, b, text, slack = 1) => {
  for (const [r, v] of a.entries()) {
    assert.ok(Math.abs(v - b[r]) <= slack, `${text}, ${r}: ${a} / ${b}`);
  }
};

function* meadows() {
  for (let y = 60; y < 180; y += 6) {
    for (let x = 40; x < 100; x += 6) {
      if (rule(24, x, y)) {
        yield [x, y];
      }
    }
  }
}

/** A town with a great work going on, and a clock that only goes on by hand. */
async function yard(t, since = revised(2)) {
  const spots = meadows();
  const row = (id, owner) => {
    const [x, y] = spots.next().value;
    const town = { at: Date.now(), city: 0, id, name: `Pueblo ${id}`, rest: 0 };
    const more = { levels: LEVELS.slice(0, 10), owner, res: RICH.slice(0, 4) };
    return ["town", { ...town, ...more, troops: [0, 0, 0, 0], x, y }];
  };
  const { alive, write } = await past(t, {
    factions: [2, 3],
    rows: [row(1, "persona-0"), row(2, "persona-1")],
    world: WORLD,
  });
  let world = await alive(since);
  const play = (order, who = 0) => world.play(who, { town: 1, ...order });
  const ask = async (order, refused, who) => {
    const { data, status } = await play(order, who);
    if (refused) {
      assert.equal(status, 409, JSON.stringify(data).slice(0, 200));
      assert.ok(data.error.includes(refused), data.error);
      return;
    }
    assert.equal(status, 200, data.error);
    return data.towns.find((o) => o.id === 1);
  };
  const edit = async (...queries) => {
    await world.close();
    const found = await write(
      queries.map((q) => (Array.isArray(q) ? q : [q, []]))
    );
    world = await alive(since);
    return found;
  };
  const stock = (res) => [
    "UPDATE town SET res=?, at=? WHERE id=1",
    [JSON.stringify(res), settled()],
  ];
  /** So many hours go by, one after the other, while nobody is looking. */
  const pass = (hours, ...more) => [
    [
      "UPDATE job SET start=start-?1, done=done-?1, apuro=iif(apuro>0,apuro-?1,0)",
      [Math.round(hours * HOUR)],
    ],
    ...more,
  ];
  await play({ op: "estado" });
  const full = { land: LAND, levels: LEVELS, res: RICH, wares: DEPOT };
  await edit(
    [
      `UPDATE town SET ${Object.keys(full).map((k) => `${k}=?`)}, at=${settled()} WHERE id=1`,
      Object.values(full).map((v) => JSON.stringify(v)),
    ],
    "UPDATE player SET shield=0"
  );
  return {
    ask,
    begin: () => ask({ op: "mayor", what: STORE }),
    edit,
    look: () => ask({ op: "estado" }),
    pass,
    play,
    rush: (obra, si, refused, who) =>
      ask({ obra, op: "mayor", que: "apurar", si }, refused, who),
    stock,
  };
}
const great = (town) => town.jobs.find((j) => j.kind === "mayor");
/** How many hours a work lacks, as its clock says. */
const left = (job) => (job.done - Date.now()) / HOUR;
/** What an hour in a hurry takes from the work of these tests. */
const hourOf = ({ each }) =>
  hurryOf(rule, greatAt(STORE, LAND), LEVEL, each / HOUR).goods;

test("Each hour in a hurry counts as two, and all of them make it ten times dearer", async (t) => {
  const { begin, edit, look, pass, rush, stock } = await yard(t);
  const job = great(await begin());
  const whole = job.each / HOUR;
  assert.ok(whole >= (seconds / 3600) * 0.5, "It takes days");
  const on = great(await rush(job.id, true));
  assert.equal(on.done, job.done, "Nothing moves until an hour is over");
  assert.ok(Math.abs(on.apuro - Date.now() - HOUR) < 60_000);
  const before = await look();
  assert.deepEqual(before.res, less(RICH, PRICE), "Nor is it paid");
  // Three hours and a bit: three of them count twice.
  await edit(...pass(3.5));
  const after = await look();
  assert.ok(Math.abs(left(great(after)) - (left(on) - 6.5)) < 0.01, "Twice");
  near(
    less(before.res, after.res),
    hourOf(job).map((v) => v * 3),
    "So much for each"
  );
  // What a region sends was paid to begin with.
  assert.deepEqual(after.wares.stock, before.wares.stock);
  // And until it ends: nine times more than the usual, in half the time.
  let [spent, hours] = [less(before.res, after.res), 3.5];
  for (let n = 0; n < 14; n++) {
    await edit(...pass(6, stock(RICH)));
    const town = await look();
    spent = spent.map((v, r) => v + RICH[r] - town.res[r]);
    hours += 6;
    if (!great(town)) {
      assert.deepEqual(town.grand, { [STORE]: 1 });
      break;
    }
    assert.ok(hours < whole / 2, "It is over in half of the time");
  }
  near(
    spent,
    PRICE.map((v) => v * 9),
    "Nine times more",
    PRICE[1] * 0.001
  );
});

test("Without goods it goes on as always, and hurries again by itself", async (t) => {
  const { begin, edit, look, pass, rush, stock } = await yard(t);
  const job = great(await begin());
  const due = hourOf(job);
  // All the goods but one: nothing is spent for half a hurry.
  const scarce = RICH.with(1, Math.floor(due[1]) - 1);
  await edit(stock(scarce));
  const on = great(await rush(job.id, true));
  await edit(...pass(5.5));
  const poor = await look();
  assert.ok(Math.abs(left(great(poor)) - (left(on) - 5.5)) < 0.01, "As always");
  assert.deepEqual(poor.res, scarce, "Nothing was spent");
  assert.ok(great(poor).apuro > Date.now(), "It is still waiting for them");
  // There is enough again, and nobody gives any order.
  await edit(...pass(2, stock(RICH)));
  const rich = await look();
  const gained = left(great(poor)) - left(great(rich));
  assert.ok(Math.abs(gained - 4) < 0.02, `Two hours more: ${gained}`);
  near(
    less(RICH, rich.res),
    due.map((v) => v * 2),
    "And it pays for them"
  );
});

test("Turning it on and off many times gives nothing away", async (t) => {
  const { begin, edit, look, pass, play, rush } = await yard(t);
  const job = great(await begin());
  const before = await look();
  // As many orders as anybody would give: none of them counts as a way to find.
  for (let n = 0; n < 60; n++) {
    const order = { obra: job.id, op: "mayor", que: "apurar", si: n % 2 === 0 };
    const { status } = await play(order);
    assert.equal(status, 200);
  }
  let town = await look();
  assert.deepEqual(town.res, before.res);
  assert.equal(great(town).done, job.done);
  assert.ok(!("apuro" in great(town)), "It is off");
  // An hour that was not finished is neither paid nor gained.
  for (let n = 0; n < 2; n++) {
    await rush(job.id, true);
    await edit(...pass(0.9));
    await rush(job.id, false);
  }
  town = await look();
  assert.deepEqual(town.res, before.res);
  assert.ok(Math.abs(left(great(town)) - (left(job) - 1.8)) < 0.02);
  // Asking twice for the same does not begin the hour again.
  const first = great(await rush(job.id, true)).apuro;
  assert.equal(great(await rush(job.id, true)).apuro, first);
  // What was gained stays when it is turned off.
  await edit(...pass(1.1));
  const gained = await look();
  const off = await rush(job.id, false);
  assert.equal(great(off).done, great(gained).done);
  assert.deepEqual(off.res, gained.res);
});

test("It is the same if the world starts again in the middle", async (t) => {
  const ends = [];
  for (const parts of [[6.5], [1.5, 0.25, 2, 2.75]]) {
    const { begin, edit, look, pass, rush } = await yard(t);
    const job = great(await begin());
    await rush(job.id, true);
    for (const hours of parts) {
      await edit(...pass(hours));
      await look();
    }
    const town = await look();
    ends.push([town.res, job.done - great(town).done]);
  }
  near(ends[0][0], ends[1][0], "The same is left", 0.01);
  const apart = Math.abs(ends[0][1] - ends[1][1]);
  assert.ok(apart < 2, `And the same was gained: ${apart}`);
});

test("Calling it off gives back what it always did, hurried or not", async (t) => {
  const { ask, begin, edit, look, pass, rush, stock } = await yard(t);
  const back = PRICE.map((v) => Math.floor(v * rule(472)));
  for (const isHurried of [false, true]) {
    await edit(stock(RICH));
    const job = great(await begin());
    if (isHurried) {
      await rush(job.id, true);
    }
    await edit(...pass(4.5));
    const before = await look();
    const order = { obra: job.id, op: "mayor", que: "cancelar" };
    const after = await ask(order);
    near(less(after.res, before.res), back, `Hurried: ${isHurried}`, 0.01);
    assert.equal(great(after), undefined);
  }
  // Nobody hurries a work that is not there, and nothing is left behind.
  await rush(1, true, "ya no está");
  await edit(...pass(3));
  assert.equal(great(await look()), undefined);
});

test("The last stretch is paid for what it is", async (t) => {
  const { begin, edit, look, pass, rush, stock } = await yard(t);
  const job = great(await begin());
  await rush(job.id, true);
  // An hour and a half to go: one goes by, and what it gains is the half left.
  const at = Date.now();
  await edit(
    [
      "UPDATE job SET done=?1, start=?1-each, apuro=?2",
      [at + 1.5 * HOUR, at + HOUR],
    ],
    stock(RICH)
  );
  await edit(...pass(1.01));
  const town = await look();
  assert.equal(great(town), undefined);
  assert.deepEqual(town.grand, { [STORE]: 1 });
  near(
    less(RICH, town.res),
    hourOf(job).map((v) => v / 2),
    "Half an hour of it",
    PRICE[1] * 0.001
  );
});

test("Only its owner hurries it, and nobody before the revision", async (t) => {
  const { begin, look, play, rush } = await yard(t);
  const job = great(await begin());
  assert.ok(!("apuro" in job), "It does not travel if nobody asked");
  await rush(job.id, undefined, "Decí si");
  const order = { obra: job.id, op: "mayor", que: "apurar", si: true };
  const { status } = await play(order, 1);
  assert.equal(status, 409);
  assert.ok(!("apuro" in great(await look())));
  const old = await yard(t, {});
  await old.rush(1, true, "página quedó vieja");
});
