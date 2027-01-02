import assert from "node:assert/strict";
import { open, pact, RICH, still, town } from "./cerco.mjs";
import { seat } from "./past.mjs";
import { host } from "./unidades.mjs";

// An assault by somebody who was lent soldiers, for the tests that count them
// all. Whoever leads it brings their caudillo, guns, riders on lent horses and
// riders of a nation.

const LONG = new Date(Date.now() - 864e6).toISOString();
const FACTIONS = [2, 3, 1, 4];
export const LED = [100, 40, 30, 0, 3];
export const LENT = [150, 60, 45, 0, 0];
export const INSIDE = [80, 40, 20, 0, 2];
// The same with the eleven units: as many of each as of no other, and different
// for each caudillo, so that nobody may take the place of another one.
const units = (from, [lancers, rifles, riders, guns]) =>
  host(
    [lancers, rifles, riders],
    Object.fromEntries(
      Array.from({ length: 11 }, (_, n) => [20 + n, from + 2 * n])
    )
  ).map((n, k) => (k === 4 ? guns : n));
export const UNITS = {
  inside: units(3, [8, 6, 4, 2]),
  led: units(4, [20, 15, 7, 3]),
  others: units(5, [31, 17, 9, 0]),
};
/** What those who lead it have besides soldiers. */
export const WITH = { allied: 12, horses: 5, mounts: 10 };
export const rows = [
  town(1, 0, [7, 5, 3, 0, 0], RICH),
  town(2, 1, INSIDE, RICH),
  town(3, 2, [11, 9, 8, 0, 0], RICH),
  town(4, 3, [400, 300, 50, 0, 1], RICH),
];
export const json = (value) => JSON.stringify(value);
export const camp = (place, who, troops, trip = {}, hero = 0) => [
  "INSERT INTO campamento (town,owner,origin,troops,hero,food,at,since,loot,waits,trip) VALUES (?1,?2,?3,?4,?7,1e9,?5,?5,'[0,0,0,0,0]',0,?6)",
  [
    place,
    `persona-${who}`,
    who + 1,
    json(troops),
    Date.now(),
    json(trip),
    hero,
  ],
];
/** Riders of a nation that somebody has a treaty with. */
export const riders = (who, n, place = 0) => [
  [
    "INSERT INTO auxiliares (owner,nation,came,n,town,since,due) VALUES (?1,1,?2,?2,?3,?4,?5)",
    [`persona-${who}`, n, place, Date.now(), Date.now() + AGES],
  ],
  [
    "INSERT OR REPLACE INTO bond (owner,nation,base,value,at,until,gift,swap,spears) VALUES (?1,1,45,80,?2,?3,0,0,0)",
    [`persona-${who}`, Date.now(), Date.now() + AGES],
  ],
];
const AGES = 9e8;
export const lent = { under: "persona-0" };
/** A closed town, or one that rose and whose day is over. */
export const siege = (place, { x, y }, hasRisen = false) => [
  "INSERT INTO sitio (town,stage,since,until,due,state) VALUES (?1,?2,?3,?4,?5,?6)",
  [
    place,
    hasRisen ? "alzado" : "cerco",
    Date.now(),
    hasRisen ? Date.now() : 0,
    Date.now() + (hasRisen ? 0 : 3_600_000),
    json({
      closed: true,
      cover: 1,
      forage: 0,
      force: 90,
      need: 30,
      place: { host: null, x, y },
      told: [],
      worn: 0,
    }),
  ],
];
export const plus = (a, b, sign = 1) => a.map((n, k) => n + sign * (b[k] ?? 0));
export const sent = (battle) => JSON.parse(battle.troops);

/** What each caudillo has, wherever it is: soldiers by unit, whether they are
 * there themselves, riders of a nation and horses. */
export function census(tables) {
  const { auxiliares, battle, campamento, march, player, town: towns } = tables;
  const all = {};
  const add = (owner, troops, { hero = 0, trip = {} } = {}, sign = 1) => {
    if (!owner?.startsWith("persona-")) {
      return;
    }
    const { allied = 0, horses = 0, mounts = 0 } = trip;
    const men = NOBODY.map((_, k) => troops[k] ?? 0);
    const more = [...men, hero, allied, horses + mounts];
    all[owner] = plus(all[owner] ?? more.map(() => 0), more, sign);
  };
  for (const { herd, owner, troops } of towns) {
    add(owner, JSON.parse(troops), {
      trip: { horses: JSON.parse(herd).horses },
    });
  }
  for (const { home, id } of player) {
    add(id, NOBODY, { hero: Number(home > 0) });
  }
  for (const { n, owner, town: place } of auxiliares) {
    add(owner, NOBODY, { trip: { allied: place ? n : 0 } });
  }
  for (const { hero, owner, trip, troops } of [...march, ...campamento]) {
    add(owner, JSON.parse(troops), { hero, trip: JSON.parse(trip) });
  }
  for (const b of battle) {
    const trip = JSON.parse(b.trip);
    add(b.owner, sent(b), { hero: b.hero, trip });
    if (!b.since) {
      continue;
    }
    if (b.town) {
      const foe = JSON.parse(b.foe);
      add(b.foeowner, [...foe.slice(0, 3), 0, trip.guns ?? 0, ...foe.slice(5)]);
    }
    // Those who were lent are still counted in their own camp.
    for (const { troops } of trip.campo?.band ?? []) {
      add(b.owner, troops, {}, -1);
    }
  }
  return all;
}
// The three arms, carts, guns and the eleven units.
const NOBODY = new Array(16).fill(0);
export const without = (all, gone) =>
  Object.fromEntries(
    Object.entries(all).filter(([who]) => !gone.includes(Number(who.at(-1))))
  );

/** A siege with soldiers of a friend, in which an hour takes an hour. It may be
 * of a city that somebody rules, and each of them may bring others. */
export async function world(
  t,
  {
    also = [],
    city,
    inside = INSIDE,
    led = LED,
    more = [],
    others = LENT,
    own = WITH,
  } = {}
) {
  const all = await open(t, {
    factions: FACTIONS,
    rows: [...rows, ...also],
    rush: 1,
    since: LONG,
  });
  const { ask, edit, peek } = all;
  const tables = async () => (await peek("respaldo")).data.tables;
  const place = city
    ? (await tables()).town.find((c) => c.city === city)
    : rows[1][1];
  await edit(
    pact(0, 2),
    siege(place.id, place),
    camp(place.id, 0, led, own, 1),
    ...riders(0, WITH.allied),
    "UPDATE player SET home=0 WHERE id='persona-0'",
    camp(place.id, 2, others, lent),
    [
      "UPDATE town SET owner='persona-1', troops=? WHERE id=?",
      [json(inside), place.id],
    ],
    still(place.id, 90),
    ...more
  );
  const fights = async () => (await tables()).battle;
  const count = async () => census(await tables());
  /** Somebody goes in to lead it, so that it begins and nobody has won. */
  const begin = async (n) => {
    const [{ id }] = await fights();
    const { data, status } = await peek("entrar", {
      id,
      seat: seat(n, FACTIONS[n]),
    });
    assert.equal(status, 200, json(data));
    const [battle] = await fights();
    assert.ok(battle.since > 0);
    return battle;
  };
  const storm = async () => {
    const { id } = (await ask(0)).cercos[0].camps.find((c) => c.mio);
    await ask(0, {
      camp: id,
      hero: true,
      op: "cerco",
      play: true,
      que: "asaltar",
    });
  };
  const leave = async (n) =>
    assert.equal((await peek("olvidar", { id: `persona-${n}` })).status, 200);
  /** The fight is over, and everybody who is left has as many as before. */
  const same = async (before, ...gone) => {
    await ask([0, 1, 2, 3].find((n) => !gone.includes(n)));
    assert.deepEqual(await fights(), []);
    assert.deepEqual(without(await count(), gone), without(before, gone));
  };
  /** Besides, they all go home, and there they are. */
  const settled = async (before, ...gone) => {
    await same(before, ...gone);
    // Those who were left with nobody to lead them go at the next look at it.
    await edit(`UPDATE sitio SET due=${Date.now()}`);
    await same(before, ...gone);
    await edit(`UPDATE march SET arrive=${Date.now()}`);
    await same(before, ...gone);
    const { campamento, march } = await tables();
    assert.deepEqual([campamento, march], [[], []]);
  };
  /** It ends with a winner. There was next to nobody inside, so that most are
   * left, and nobody has more than they had. */
  const finish = async (who = 0) => {
    const before = await count();
    await edit(`UPDATE battle SET until=${Date.now()}`);
    await ask(who);
    assert.deepEqual(await fights(), []);
    const now = await count();
    for (const one of ["persona-0", "persona-2"]) {
      const text = json([one, before[one], now[one]]);
      for (const [k, n] of before[one].entries()) {
        assert.ok(now[one][k] <= n, text);
        assert.ok(k > 2 || now[one][k] >= n * 0.7 - 2, text);
      }
    }
  };
  return {
    ...all,
    begin,
    count,
    fights,
    finish,
    leave,
    same,
    settled,
    storm,
    tables,
  };
}
