import assert from "node:assert/strict";
import { past, revised, rules } from "./past.mjs";
import "./workers.mjs";

// Worlds to try the units in, before and after the day of the revision.

export const rule = await rules();
export const HOUR = 3_600_000;
export const SORTS = 11;
export const [MILITIA, INFANTE, CAZADOR] = [20, 26, 27];
export const [LLANERO, GRANADERO, GAUCHO] = [28, 29, 30];
export const [CORDOBA, SALTA, MENDOZA] = [5, 8, 12];
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export const sum = (list) => list.reduce((a, b) => a + b, 0);
export const men = (n) => [
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  n,
  0,
  0,
  ...new Array(10).fill(0),
];
/** So many of each unit, by what the rules call them. */
export const some = (all) =>
  Array.from({ length: SORTS }, (_, n) => all[MILITIA + n] ?? 0);

/** A free cell of a province, close to its city. */
export function near(land, far = 3) {
  const [cx, cy] = [rule(22, land, 0), rule(22, land, 1)];
  for (let r = far; r < far + 20; r++) {
    for (let y = cy - r; y <= cy + r; y++) {
      for (const x of [cx - r, cx + r]) {
        if (rule(24, x, y) && rule(13, x, y) % 32 === land) {
          return [x, y];
        }
      }
    }
  }
  return assert.fail("There is no room");
}
export const town = (id, owner, [x, y], troops, more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [9, 3, 3, 3, 3, 9, 9, 9, 0, 3],
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: new Array(5).fill(9000),
    rest: 0,
    troops,
    x,
    y,
    ...more,
  },
];

/** A world where the revision began `days` ago, or has no date yet. */
export async function open(
  t,
  { days = 1, factions = [2, 4], haste = 1, rows }
) {
  const { alive, write } = await past(t, {
    factions,
    rows,
    world: "virreinato-2",
  });
  let dated = days ? revised(days) : {};
  const wake = () => alive({ DOMINIOS_PRISA: String(haste), ...dated });
  let world = await wake();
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
    world = await wake();
  };
  await look();
  await edit([
    "UPDATE town SET herd=json_set(herd,'$.mules',40,'$.horses',30), people=90, folk=?, barred=?, calm=?",
    [JSON.stringify(men(90)), Date.now() + 9e9, Date.now() + 9e9],
  ]);
  const wait = async (what, n = 0) => {
    for (const end = Date.now() + 20_000; Date.now() < end; ) {
      const state = await look(n);
      if (what(state)) {
        return state;
      }
      await sleep(60);
    }
    return assert.fail(`Never ${what}`);
  };
  /** Those who are on the way get there now. */
  const hurry = () =>
    edit(
      `UPDATE march SET depart=${Date.now()}-(arrive-depart), arrive=${Date.now() + 20}`
    );
  const raw = (...of) => world.ask(...of);
  /** Opens it again with something else said to the server. */
  const become = (said) => {
    dated = said;
    return edit();
  };
  /** The day of the revision comes. */
  const begin = () => become(revised(1));
  return { ask, become, begin, edit, hurry, look, raw, wait };
}
export const here = (state, id = 1) => state.towns.find((t) => t.id === id);

const armOf = (unit) => rule(670, MILITIA + unit) - 2;
/** An army with so many common ones of each arm, and so many of each unit. */
export function host(common, units = {}) {
  const list = some(units);
  const men = [...common];
  for (const [unit, n] of list.entries()) {
    men[armOf(unit)] += n;
  }
  return [...men, 0, 0, ...list];
}
/** The same people as groups: the common ones of each arm, and each unit. */
export function groups(troops) {
  const units = Array.from({ length: SORTS }, (_, n) => troops[5 + n] ?? 0);
  const common = troops.slice(0, 3);
  for (const [unit, n] of units.entries()) {
    common[armOf(unit)] -= n;
  }
  assert.ok(
    common.every((n) => n >= 0),
    `more of a unit than of its arm: ${JSON.stringify(troops)}`
  );
  return [...common, ...units];
}
/** Everybody in several armies, as those groups. */
export const all = (armies) =>
  armies
    .map((a) => groups(typeof a === "string" ? JSON.parse(a) : a))
    .reduce((a, b) => a.map((n, k) => n + b[k]), new Array(3 + SORTS).fill(0));
export const plus = (...lists) =>
  lists.reduce((a, b) => a.map((n, k) => n + b[k]));
