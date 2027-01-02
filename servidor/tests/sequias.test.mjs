import assert from "node:assert/strict";
import test from "node:test";
import { after, before, PLACES, seeded, shares } from "../tools/sequias.js";
import { harvest, past, rules } from "./past.mjs";

const HASTE = 12_000;
const HOUR = 3_600_000 / HASTE;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sum = (list) => list.reduce((a, b) => a + b, 0);
const rule = await rules();
const [LASTS, NOTICE, REST] = [0, 1, 2].map((k) => rule(520, k));
const [AT_ONCE, MOST] = [0, 1].map((k) => rule(521, k));
const land = ([x, y]) => rule(13, x, y) % 32;
const near = (city) => [rule(22, city, 0) - 4, rule(22, city, 1)];
// One town in each of two provinces of the plains.
const HOMES = [near(1), near(2)];

/** What must be true of a season, however lucky it was. */
function sound({ dry, wet }, haste = 1) {
  // No storm begins where there is a drought, or is about to be one.
  for (const [p, at] of wet) {
    const spoken = dry.find(
      ([q, from, until]) =>
        p === q &&
        from - NOTICE + 0.01 * haste < at &&
        at < until - 0.01 * haste
    );
    assert.equal(spoken, undefined, `A storm at ${at} in ${p}`);
  }
  const starts = dry.map(([, from]) => from);
  for (const from of starts) {
    const same = dry.filter(([, a, b]) => a <= from && from < b);
    assert.ok(same.length <= AT_ONCE, `${same.length} at once`);
  }
  for (const p of new Set(dry.map(([q]) => q))) {
    const mine = dry.filter(([q]) => q === p);
    assert.ok(mine.length <= MOST, `${mine.length} in ${p}`);
    for (const [n, [, from, until]] of mine.entries()) {
      assert.ok(Math.abs(until - from - LASTS) < 0.01 * haste);
      if (n) {
        assert.ok(from - mine[n - 1][2] >= REST - 0.01 * haste);
      }
    }
  }
  for (const part of shares(dry).values()) {
    assert.ok(part < 0.15, `${part}`);
  }
}

test("No province is dry for more than 15 % of a season", () => {
  const lands = PLACES.map(([, p]) => p);
  const all = seeded(7, () => Array.from({ length: 40 }, () => after(lands)));
  let usual = 0;
  let wet = 0;
  for (const season of all) {
    const { dry, wet: storms } = season;
    sound(season);
    for (const p of lands) {
      const many = dry.filter(([q]) => q === p).length;
      assert.ok(many >= 2, `${many} in ${p}`);
      usual += Number(many === 4 || many === 5);
    }
    // No storm is lost where nobody lives.
    assert.ok(storms.every(([p]) => lands.includes(p)));
    wet += storms.length;
  }
  assert.ok(usual > 0.95 * 40 * lands.length, `${usual}`);
  assert.ok(wet > 30 * 40);
  // About a tenth of the time, and far less than before.
  const now = sum(all.flatMap(({ dry }) => [...shares(dry).values()]));
  const share = now / 40 / lands.length;
  assert.ok(share > 0.09 && share < 0.11, `${share}`);
  const old = seeded(7, () => shares(before(PLACES)));
  assert.ok([...old.values()].every((part) => part > 0.2));
});

test("With few provinces, or in a faster world, it is the same", () => {
  for (const [lands, haste] of [
    [[1], 1],
    [[1, 12], 1],
    [[2, 4, 5, 7, 23], 1],
    [PLACES.map(([, p]) => p), 2],
    [[], 1],
  ]) {
    const all = seeded(11, () =>
      Array.from({ length: 20 }, () => after(lands, { haste }))
    );
    for (const season of all) {
      sound(season, haste);
      assert.ok(season.dry.every(([p]) => lands.includes(p)));
    }
    const each = sum(all.map(({ dry }) => dry.length)) / 20 / lands.length;
    assert.ok(!lands.length || (each > 3.5 && each <= MOST), `${each}`);
  }
});

/** A world with two neighbours, each in a province. Something happens to those
 * in `fates` as soon as it wakes up, and what is up to `luck`. */
async function open(
  t,
  happenings,
  { fates = [], haste = HASTE, luck = "calma" } = {}
) {
  const { alive, write } = await past(t, {
    factions: [2, 3],
    rows: HOMES.map(([x, y], n) => [
      "town",
      {
        at: Date.now(),
        city: 0,
        id: n + 1,
        levels: [5, 4, 1, 1, 1, 9, 9, 0, 0, 0],
        name: `Pueblo ${n}`,
        owner: `persona-${n}`,
        res: new Array(5).fill(5000),
        rest: 0,
        troops: [5, 0, 0, 0],
        x,
        y,
      },
    ]),
    world: "virreinato-2",
  });
  let world = await alive({ DOMINIOS_SUERTE: "calma" });
  await world.play(0, { op: "estado" });
  await world.close();
  const now = Date.now();
  const hour = 3_600_000 / haste;
  await write([
    ...happenings.map(
      ([kind, province, hours, terms = "[0,0,0,0]", town = 0]) => [
        "INSERT INTO happening (kind,owner,town,province,x,y,level,terms,since,until) VALUES (?,'persona-0',?,?,0,0,0,?,?,?)",
        [kind, town, province, terms, now, now + Math.round(hours * hour)],
      ]
    ),
    ...fates.map((n) => [
      "INSERT INTO fate (owner,at,seen) VALUES (?,?,?)",
      [`persona-${n}`, now, now + 9e9],
    ]),
  ]);
  world = await alive({
    DOMINIOS_PRISA: String(haste),
    DOMINIOS_SUERTE: luck,
  });
  const ask = async (n, order, status = 200) => {
    const answer = await world.play(n, order);
    assert.equal(answer.status, status, JSON.stringify(answer.data));
    return answer.data;
  };
  const wait = async (n, what) => {
    for (const end = Date.now() + 40_000; Date.now() < end; ) {
      const state = await ask(n, { mapa: true, op: "estado" });
      if (what(state)) {
        return state;
      }
      await sleep(60);
    }
    return assert.fail(`Never ${what}`);
  };
  return { ask, wait };
}
const reaped = (town) =>
  harvest(rule, town, sum(town.troops.map((n, i) => n * rule(7, i + 2))));

test("It is announced, whoever digs in time is ready, and it ends", async (t) => {
  // It is announced once the world is awake, however long that takes, and then
  // only smugglers come.
  const { ask, wait } = await open(t, [], {
    fates: [0],
    luck: `3${"2".repeat(40)}`,
  });
  let state = await ask(0, { mapa: true, op: "estado" });
  const [{ drying, id: town }] = state.towns;
  const usual = reaped(state.towns[0]);
  assert.equal(state.towns[0].dry, undefined);
  assert.ok(Math.abs(drying.until - drying.from - LASTS * HOUR) <= 1);
  assert.deepEqual(state.map.drying, [
    [land(HOMES[0]), drying.from, drying.until],
  ]);
  assert.deepEqual(state.map.dry, []);
  // The neighbour sees it on the map, and it is not theirs.
  const other = await ask(1, { mapa: true, op: "estado" });
  assert.equal(other.towns[0].drying, undefined);
  assert.equal(other.map.drying.length, 1);
  await ask(1, { op: "pozos", town: 2 }, 409);

  // The wells change nothing until it begins, and then serve for all of it.
  state = await ask(0, { op: "pozos", town });
  assert.equal(state.towns[0].wells, true);
  assert.equal(reaped(state.towns[0]), usual);
  await ask(0, { op: "pozos", town }, 409);
  state = await wait(0, (s) => s.towns[0].dry);
  assert.ok(Date.now() >= drying.from);
  assert.equal(state.towns[0].dry, drying.until);
  assert.equal(state.towns[0].drying, undefined);
  assert.equal(state.towns[0].wells, true);
  assert.equal(reaped(state.towns[0]), Math.floor(usual * rule(37, 1)));
  assert.deepEqual(state.map.drying, []);
  await sleep(NOTICE * HOUR);
  // A day later there are still wells.
  state = await ask(0, { op: "estado" });
  assert.equal(reaped(state.towns[0]), Math.floor(usual * rule(37, 1)));
  state = await wait(0, (s) => !s.towns[0].dry);
  assert.ok(Date.now() >= drying.until);
  assert.equal(state.towns[0].wells, false);
  assert.equal(reaped(state.towns[0]), usual);
  const kinds = state.reports.map(({ kind }) => kind);
  assert.ok(kinds.includes("sequia") && kinds.includes("lluvia"));
});

test("The one that was going on ends at its time, and the sky sends the next", async (t) => {
  const [first, second] = HOMES.map(land);
  const { ask, wait } = await open(
    t,
    [
      // As they were kept before: a day long, with its wells.
      ["sequia", first, 20],
      ["pozos", first, 20.1, "[0,0,0,0]", 1],
      ["raso", 0, 1, "[2,0,0,0]"],
    ],
    // Slower, so that it is still going on when the world wakes up.
    { haste: HASTE / 2, luck: "" }
  );
  const { towns } = await ask(0, { op: "estado" });
  assert.equal(towns[0].wells, true);
  // The only other province where somebody lives.
  const state = await wait(1, (s) => s.towns[0].drying);
  assert.equal(state.map.drying[0][0], second);
  const told = state.reports.find(({ kind }) => kind === "amago");
  assert.equal(told.province, second);
  assert.equal(told.from, state.towns[0].drying.from);
  const after_ = await wait(0, (s) => !s.towns[0].dry);
  assert.ok(Date.now() >= towns[0].dry);
  assert.equal(after_.towns[0].wells, false);
  // It rests, so nothing is announced there.
  assert.equal(after_.towns[0].drying, undefined);
});

test("No storm falls where there is a drought, or is about to be one", async (t) => {
  const [first, second] = HOMES.map(land);
  const clouds = new Array(6).fill(["nublado", 0, 0]);
  // Both by themselves and by the luck of somebody who plays.
  const sky = { fates: [0, 1], haste: 60, luck: "44" };
  const [dry, half] = await Promise.all(
    [
      [["sequia", first, 40], ["amago", second, 20], ...clouds],
      [["sequia", first, 40], ...clouds],
    ].map(async (happenings) => {
      const { wait } = await open(t, happenings, sky);
      // Those who were not given a storm got smugglers.
      return Promise.all([0, 1].map((n) => wait(n, (s) => s.map.dry.length)));
    })
  );
  for (const [n, state] of dry.entries()) {
    assert.equal(state.map.storm ?? undefined, undefined);
    assert.ok(!state.reports.some(({ kind }) => kind === "temporal"));
    assert.equal(state.deals.length, 1, `Persona ${n}`);
  }
  // In the other world it rains, but only where there is no drought.
  for (const state of half) {
    assert.equal(state.map.storm.province, second);
  }
  const wet = half.map((s) => s.reports.some((r) => r.kind === "temporal"));
  assert.deepEqual(wet, [false, true]);
});
