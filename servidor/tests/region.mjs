import assert from "node:assert/strict";
import { past, seat as person, revised, rules, settled } from "./past.mjs";

// A world for what each region makes and for the great cities, which may wake up
// before the day when all of it begins, after it, and before it again.

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
export const rule = await rules();
export const seat = (city) => [rule(22, city, 0), rule(22, city, 1)];
export const near = (a, b, by = 1) =>
  assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);
export const sum = (list) => list.reduce((a, b) => a + b, 0);
export const at = ({ towns }, id) => towns.find((o) => o.id === id);

/** Free cells around a city, the closest first. */
export function around(city, many, from = 4) {
  const [x, y] = seat(city);
  const found = [];
  for (let n = from; found.length < many; n++) {
    for (const [a, b] of [
      [x - n, y],
      [x, y - n],
      [x, y + n],
      [x + n, y],
    ]) {
      if (rule(24, a, b)) {
        found.push([a, b]);
      }
    }
  }
  return found;
}
export const row = (id, owner, [x, y], more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [8, 4, 4, 4, 4, 10, 8, 8, 0, 10],
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: new Array(5).fill(20_000),
    rest: 0,
    troops: [20, 0, 0, 0],
    x,
    y,
    ...more,
  },
];
export const ruled = (city, owner, more = {}) =>
  row(city, owner, seat(city), { city, name: `Ciudad ${city}`, ...more });
export const stock = (id, load) => [
  "UPDATE town SET wares=json_set(wares,'$.stock',json(?)) WHERE id=?",
  [JSON.stringify(load), id],
];
export const arrive = () =>
  `UPDATE march SET depart=${Date.now() - HOUR}, arrive=${Date.now() - 500}`;
/** What a city thinks of somebody, which does not fade while a test looks. */
export const fame = (n, city, value) =>
  `INSERT OR REPLACE INTO fama (owner,city,value,peak,at,room,aid) VALUES ('persona-${n}',${city},${value},${value},${settled()},6,0)`;
/** Days into the season when a chapter begins, as the great cities count them. */
export const dayOf = (chapter) => rule(72, chapter);

/** `days` since all of it began, or nothing if there is no date yet, and `day` of
 * the season. */
export async function open(t, rows, { day = 2, days, factions = [2, 3] } = {}) {
  const { alive, write } = await past(t, {
    factions,
    rows,
    world: "virreinato-2",
  });
  let bindings = days === undefined ? {} : revised(days);
  let world = await alive(bindings);
  const edit = async (...queries) => {
    await world.close();
    const found = await write(
      queries.map((q) => (Array.isArray(q) ? q : [q, []]))
    );
    world = await alive(bindings);
    return found;
  };
  /** The date is another, or none. */
  const turn = (since, ...queries) => {
    bindings = since === undefined ? {} : revised(since);
    return edit(...queries);
  };
  const answer = (n, order, faction = factions[n]) =>
    world.ask("orden", { order, seat: person(n, faction) });
  const ask = async (n, order = { op: "estado" }, refused = undefined) => {
    const { data, status } = await answer(n, order);
    assert.equal(status, refused ? 409 : 200, JSON.stringify([order, data]));
    if (refused) {
      assert.ok(data.error.includes(refused), data.error);
    }
    return data;
  };
  const jump = (to) => `UPDATE era SET start=${Date.now() - to * DAY}`;
  await ask(0);
  await edit(jump(day), "UPDATE player SET shield=0");
  return {
    answer,
    ask,
    edit,
    jump,
    turn,
    world: (action, body) => world.ask(action, body),
  };
}
