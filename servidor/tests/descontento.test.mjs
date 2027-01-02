import assert from "node:assert/strict";
import test, { describe } from "node:test";
import { open, rule, sleep, told, town } from "./cerco.mjs";
import { harvest, revised, sameHour, settled } from "./past.mjs";
import "./workers.mjs";

// What it costs to have a town that is not the first: it gives as much as it is
// loyal, except food, and goes free by itself when nobody keeps it. An hour
// takes an hour here, and what goes by is written in the disk.

const { spareSlots, unrestOf } = await import("../src/lealtad.ts");
const HOUR = 3_600_000;
const [LOW, PUTS_UP] = [rule(509, 1), rule(509, 9)];
const near = (a, b, slack = 0.01) =>
  assert.ok(Math.abs(a - b) <= slack, `${a} ${b}`);
/** Everything that makes a town think little of somebody, for a long time. */
const HATED = { levy: 9e15, sacked: 9e15, seized: true, tended: 0 };
/** Leaves a town as it is told. */
const set = (id, { at = settled(), mood, troops }) => [
  "UPDATE town SET at=?1, mood=?2, troops=coalesce(?3,troops) WHERE id=?4",
  [at, JSON.stringify(mood), troops ? JSON.stringify(troops) : null, id],
];
const ago = (hours) => Date.now() - Math.round(hours * HOUR);
/** Two towns of the same caudillo, and one of somebody else. */
const begin = (t, more = {}) =>
  open(t, {
    factions: [2, 3],
    rows: [
      town(1, 0, [20, 0, 0, 0]),
      town(2, 0, [3, 1, 0, 0]),
      town(3, 1, [20, 0, 0, 0]),
    ],
    rush: 1,
    ...more,
  });
const second = ({ towns }) => towns.find((x) => x.id === 2);
const rowOf = async (peek, id) =>
  (await peek("respaldo")).data.tables.town.find((x) => x.id === id);

describe("A town that is not the first", { concurrency: 4 }, () => {
  test("It gives as much as it is loyal, except food", async (t) => {
    const { ask, edit } = await begin(t);
    const city = Array.from({ length: 36 }, (_, n) => n + 1).find(
      (k) => !rule(640, k)
    );
    const seen = [];
    for (const value of [90, 45]) {
      await edit(
        ...[1, 2].map((id) => set(id, { mood: { tended: 9e15, value } })),
        [
          "UPDATE town SET owner='persona-0', at=?, mood=? WHERE city=?",
          [settled(), JSON.stringify({ tended: 9e15, value }), city],
        ]
      );
      const { towns } = await ask(0);
      const [first, other] = towns;
      const old = towns.find((x) => x.city === city);
      for (const one of [first, old]) {
        assert.equal(one.loyalty.value, value);
        assert.equal(one.loyalty.spare, undefined);
      }
      assert.deepEqual(other.loyalty.spare, [1, -1]);
      seen.push([first, other, old].map(({ rates }) => rates));
      // The same as the first one, for what its land gives.
      const troops = ({ troops: [a, b] }) => a * rule(7, 2) + b * rule(7, 3);
      const food = (x) => harvest(rule, x, troops(x)) / (x.gives[0] + x.meat);
      near(food(other), food(first));
    }
    // Half as loyal, half of everything else. The first one and the old cities
    // go on as they were.
    const usual = rule(501, 90) / rule(501, 45);
    for (const [n, times] of [usual, 2, usual].entries()) {
      // Of the stone nobody spends any.
      const [much, little] = seen.map((towns) => towns[n][3]);
      assert.ok(little > 0);
      near(much / little, times);
    }
  });

  test("It begins to count when nobody keeps it, and its caudillo knows", async (t) => {
    const { ask, edit, heard, peek } = await begin(t, { rings: 0 });
    // It goes under it while nobody looks.
    const mood = { ...HATED, value: LOW + 2.5 };
    const { began, state } = await sameHour(async () => {
      await edit(set(2, { at: ago(6), mood }));
      // It is under 30 from the third time that the clock strikes.
      const first = Math.ceil(ago(6) / HOUR);
      return { began: (first + 2) * HOUR, state: await ask(0) };
    });
    const { loyalty, people } = second(state);
    near(loyalty.until, began + PUTS_UP * HOUR, 1000);
    const news = told(state, "descontento");
    assert.equal(news.place, "Pueblo 2");
    assert.equal(news.until, loyalty.until);
    assert.equal(news.needs, rule(560, Math.floor(people)));
    // It is told a single time, however often they look.
    await edit();
    const again = await ask(0);
    const all = again.reports.filter((r) => r.que === "descontento");
    assert.equal(all.length, 1);
    const title = "Pueblo 2 se puede sublevar";
    for (let n = 0; n < 100 && !heard.some((h) => h.title === title); n++) {
      await sleep(50);
    }
    assert.equal(heard.filter((h) => h.title === title).length, 1);
    // Nobody else knows.
    assert.equal(told(await ask(1), "descontento"), undefined);
    assert.ok(JSON.parse((await rowOf(peek, 2)).mood).unrest);
  });

  test("Its garrison stops it, and so does being loyal enough", async (t) => {
    const { ask, edit } = await begin(t);
    const unrest = ago(40);
    const count = async (change) => {
      await edit(set(2, { at: ago(2), troops: [3, 1, 0, 0], ...change }));
      return second(await ask(0)).loyalty;
    };
    const low = { ...HATED, unrest, value: 10 };
    near((await count({ mood: low })).until, unrest + PUTS_UP * HOUR, 1000);
    const { people } = second(await ask(0));
    const enough = rule(560, Math.floor(people));
    const kept = await count({ mood: low, troops: [enough + 2, 0, 0, 0] });
    assert.equal(kept.until, undefined);
    assert.ok(kept.value < LOW);
    // With a few less than that it goes on.
    assert.ok((await count({ mood: low, troops: [5, 0, 0, 0] })).until);
    const glad = { tended: Date.now(), unrest, value: LOW - 1 };
    const well = await count({ mood: glad });
    assert.ok(well.value >= LOW);
    assert.equal(well.until, undefined);
    // A siege already says what comes of it.
    const siege = { began: ago(1), bottom: 0, from: 60, grip: 0.5 };
    const shut = await count({ mood: { ...low, siege } });
    assert.equal(shut.until, undefined);
  });

  test("Once the hours are over it goes free, as any town that rose", async (t) => {
    const { ask, edit, heard, peek } = await begin(t, { rings: 0 });
    const mood = (hours) => ({ ...HATED, unrest: ago(hours), value: 5 });
    await edit(
      set(1, { mood: { tended: 9e15, value: 80 } }),
      set(2, { at: ago(0.1), mood: mood(PUTS_UP - 2) }),
      "UPDATE player SET home=2 WHERE id='persona-0'"
    );
    assert.ok(second(await ask(0)));
    await edit(set(2, { at: ago(0.1), mood: mood(PUTS_UP + 2) }));
    const state = await ask(0);
    assert.equal(second(state), undefined);
    assert.deepEqual(
      state.towns.map((x) => x.id),
      [1]
    );
    assert.equal(told(state, "suelto").alone, true);
    // Those who were in it go to the other town, with their caudillo.
    // This world was asleep, so they may have got there already.
    const [way] = state.marches;
    const there = way ? way.troops : state.towns[0].troops;
    assert.deepEqual(there.slice(0, 2), way ? [3, 1] : [23, 1]);
    const { player } = (await peek("respaldo")).data.tables;
    const { home } = player.find((p) => p.id === "persona-0");
    assert.ok(way ? way.hero : home === 1);
    const row = await rowOf(peek, 2);
    assert.equal(row.owner, null);
    assert.equal(
      JSON.parse(row.troops)[0],
      rule(561, row.people),
      "its people look after it"
    );
    const { sitio } = (await peek("respaldo")).data.tables;
    assert.equal(sitio.find((x) => x.town === 2).stage, "libre");
    const title = "Pueblo 2 ya no es tuyo";
    for (let n = 0; n < 100 && !heard.some((h) => h.title === title); n++) {
      await sleep(50);
    }
    assert.ok(heard.some((h) => h.title === title));
  });

  test("It is the same if nobody looked in all that time", async (t) => {
    const { ask, edit } = await begin(t);
    const mood = { ...HATED, value: 10 };
    await edit(
      ...[1, 2].map((id) =>
        set(id, { at: ago(PUTS_UP + 3), mood, troops: [1, 0, 0, 0] })
      )
    );
    // The first one is not lost for that, however long it takes.
    const { towns } = await ask(0);
    assert.deepEqual(
      towns.map((x) => x.id),
      [1]
    );
    assert.ok(towns[0].loyalty.value < LOW);
    assert.equal(towns[0].loyalty.until, undefined);
  });

  test("Until sieges begin nobody loses it, and the hours count from then", async (t) => {
    const { DOMINIOS_REVISION: since } = revised(1);
    const { ask, edit } = await begin(t, { since });
    await edit(set(2, { at: ago(20), mood: { ...HATED, value: 5 } }));
    const state = await ask(0);
    const opens = Date.parse(since) + rule(530) * HOUR;
    near(second(state).loyalty.until, opens + PUTS_UP * HOUR, 1);
    assert.equal(told(state, "descontento"), undefined);
  });

  test("Without a date for the revision there is no such thing", async (t) => {
    const { ask, edit, peek } = await begin(t, { since: null });
    await edit(set(2, { at: ago(60), mood: { ...HATED, value: 5 } }));
    const town2 = second(await ask(0));
    assert.equal(town2.loyalty, undefined);
    near(town2.rates[1], town2.gives[1]);
    assert.equal((await rowOf(peek, 2)).owner, "persona-0");
  });

  test("What is kept stays the same to the millisecond", () => {
    const now = Date.now();
    const pace = { haste: 2, rush: 1 };
    const unrest = now - 12_345_678;
    const [isSpare, hours] = spareSlots({ unrest }, false, now, pace);
    assert.equal(isSpare, 1);
    const more = { at: now, from: 0, pace };
    assert.equal(unrestOf({ unrest }, hours, more), unrest);
    assert.equal(unrestOf({}, hours, more), unrest);
    // It stopped, and began again a while ago.
    assert.equal(unrestOf({ unrest }, 1, more), now - HOUR);
    assert.equal(unrestOf({ unrest }, -1, more), undefined);
    assert.equal(unrestOf({}, 5, { ...more, from: now - 99 }), now - 99);
    assert.deepEqual(spareSlots({ unrest }, true, now, pace), [1, -2]);
    assert.deepEqual(spareSlots({}, false, now, pace), [1, -1]);
  });
});
