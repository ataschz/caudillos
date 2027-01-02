// A world with a pass of a river, and somebody on each side of it. See
// pasos.test.mjs and guardias.test.mjs.
import assert from "node:assert/strict";
import { past, revised, rules, ways } from "./past.mjs";

export const rule = await rules();
export const way = await ways();
export const HASTE = 700;
export const GUARD = 4;
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export const reach = ([a, b], [x, y]) =>
  Math.max(Math.abs(a - x), Math.abs(b - y));
export const cities = Array.from({ length: 36 }, (_, n) => [
  rule(22, n + 1, 0),
  rule(22, n + 1, 1),
]);
const [cols, rows] = [rule(23, 0), rule(23, 1)];
export const free = (cell) => rule(24, ...cell) > 0;

/** Whether a way goes over the river by a pass, and not only next to it. */
export const crosses = (cells, pass) =>
  cells.some(
    (c, n) =>
      n > 0 &&
      rule(601, ...cells[n - 1], ...c) &&
      [cells[n - 1], c].some((end) => reach(end, pass) === 0)
  );

/** A pass with a place to live on each bank and another for whoever holds it. */
export function crossing(wanted) {
  for (let n = 0; n < cols * rows; n++) {
    const pass = [n % cols, Math.floor(n / cols)];
    const [x, y] = pass;
    if (
      !(rule(600, x, y) && wanted(pass)) ||
      rule(15, x, y) ||
      cities.some((c) => reach(c, pass) < 4)
    ) {
      continue;
    }
    const around = (far) =>
      Array.from({ length: (2 * far + 1) ** 2 }, (_, i) => [
        x + (i % (2 * far + 1)) - far,
        y + Math.floor(i / (2 * far + 1)) - far,
      ]).filter((cell) => reach(cell, pass) === far && free(cell));
    const beside = around(1)[0];
    const ends = [...around(4), ...around(5)];
    for (const from of beside ? ends : []) {
      const to = ends.find((cell) => {
        const { cells = [] } =
          reach(cell, from) > 6 ? way(from, cell, [], 2) : {};
        return crosses(cells, pass);
      });
      const lair =
        to &&
        [7, 8, 9]
          .flatMap(around)
          .find((c) => reach(c, from) > 3 && reach(c, to) > 3);
      if (lair) {
        return { beside, from, lair, pass, to };
      }
    }
  }
  return assert.fail("There is no such pass");
}
export const ford = crossing((cell) => !rule(611, ...cell));
export const gate = crossing((cell) => rule(611, ...cell));

export const town = (id, owner, [x, y], more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [8, 1, 1, 1, 1, 6, 6, 0, 0, 6],
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: new Array(5).fill(8000),
    rest: 0,
    troops: [60, 40, 20, 1],
    x,
    y,
    ...more,
  },
];

/** 0 has a town on each side of the pass. 1 and 2 are of the same faction, and
 * 1 lives near. */
export async function open(
  t,
  { from, lair, to },
  { env, more = [], near } = {}
) {
  const { alive, write } = await past(t, {
    factions: [2, 3, 3],
    rows: [town(1, 0, from), town(2, 0, to), near ?? town(3, 1, lair), ...more],
    world: "virreinato-2",
  });
  // The revision has just begun, and factions are still a shield.
  let how = { ...revised(0.0003), DOMINIOS_PRISA: String(HASTE), ...env };
  let world = await alive(how);
  const ask = async (n, order, refused) => {
    const { data, status } = await world.play(n, order);
    assert.equal(status, refused ? 409 : 200, JSON.stringify([order, data]));
    if (refused) {
      assert.ok(data.error.includes(refused), data.error);
    }
    return data;
  };
  const wait = async (n, what) => {
    for (const end = Date.now() + 25_000; Date.now() < end; ) {
      const state = await ask(n, { mapa: true, op: "estado" });
      if (what(state)) {
        return state;
      }
      await sleep(50);
    }
    return assert.fail(`Waited too long for ${what}`);
  };
  const edit = async (...queries) => {
    await world.close();
    await write(queries.map((q) => (Array.isArray(q) ? q : [q, []])));
    world = await alive(how);
  };
  await ask(0, { op: "estado" });
  /** The day of the revision comes. */
  const begin = (...queries) => {
    how = { ...how, ...revised(0.0003) };
    return edit(...queries);
  };
  return { ask, begin, edit, raw: (...a) => world.ask(...a), wait };
}
export const hold = ([x, y], at, troops, more = {}) => ({
  food: 3000,
  kind: "guardia",
  name: `Guardia ${at}`,
  op: "levantar",
  town: at,
  troops,
  x,
  y,
  ...more,
});
export const decree = (post, more = {}) => ({
  faccion: [0, 0],
  op: "reglas",
  post,
  resto: [-1, -1],
  salvo: [],
  ...more,
});
export const send = (more = {}) => ({
  goods: [1000, 0, 0, 400, 0],
  op: "enviar",
  to: 2,
  town: 1,
  ...more,
});
export const told = (kind) => (s) => s.reports.some((r) => r.kind === kind);
export const still = (s) => !s.marches.length;
export const shown = (s, { pass }) =>
  s.map.posts.find(([, , x, y]) => x === pass[0] && y === pass[1]);

/** A guard that closes the pass for everybody, or asks for something. */
export const block = async ({ ask, wait }, fee, pass = ford.pass) => {
  await ask(1, hold(pass, 3, [10, 0, 0]));
  const { posts } = await wait(1, (s) => s.posts.length);
  await ask(1, decree(posts[0].id, { resto: fee }));
  return posts[0].id;
};
export const reinforce = (more = {}) => ({
  hero: false,
  kind: "refuerzo",
  op: "marchar",
  town: 1,
  troops: [20, 0, 0],
  x: ford.to[0],
  y: ford.to[1],
  ...more,
});
export const through = { por: [ford.pass] };
export const only = (s, kind) => s.reports.filter((r) => r.kind === kind);

export const river = (cells) =>
  cells.some((c, n) => n > 0 && rule(601, ...cells[n - 1], ...c));
export const ring = ([x, y], far) =>
  Array.from({ length: (2 * far + 1) ** 2 }, (_, i) => [
    x + (i % (2 * far + 1)) - far,
    y + Math.floor(i / (2 * far + 1)) - far,
  ]).filter((cell) => reach(cell, [x, y]) === far);
export const passes = Array.from(
  { length: rule(23, 0) * rule(23, 1) },
  (_, n) => [n % rule(23, 0), Math.floor(n / rule(23, 0))]
).filter((cell) => rule(600, ...cell) && !rule(611, ...cell));

/** Homes on the same bank of a pass, from where nobody crosses it, and another
 * for whoever holds it. */
export function bank(pass, goals) {
  const wet = (from, to) => river(way(from, to, [], 1).cells);
  for (const from of [6, 7, 8].flatMap((far) => ring(pass, far))) {
    const isNear = free(from) && goals.every((to) => !wet(from, to));
    const lair =
      isNear &&
      ring(pass, 5).find((c) => free(c) && reach(c, from) > 3 && !wet(c, pass));
    if (lair) {
      return { from, lair, pass };
    }
  }
}
export function hamlet() {
  for (const pass of passes) {
    const [to, far] = [1, 2].map((n) => ring(pass, n).find(free));
    const found =
      to && far && !rule(15, ...pass) ? bank(pass, [to, far]) : undefined;
    if (found) {
      return { ...found, far, to };
    }
  }
  return assert.fail("Nobody lives next to a pass");
}
