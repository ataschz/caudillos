// A small world with fog: a few towns in a row and somebody who looks around.
import assert from "node:assert/strict";
import { dry, landed, past, rules } from "./past.mjs";

const NEW = "virreinato-2";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const rule = await rules();
const PLENTY = 50_000;

/** Cells in a row, some way apart, that are good for somebody. */
function find(distances, isGood) {
  for (let y = 60; y < 180; y++) {
    for (let x = 40; x < 90; x++) {
      if (isGood(x, y)) {
        return distances.map((d) => [x + d, y]);
      }
    }
  }
  return assert.fail("There is no such place");
}
/** A row of cells where people can live, so distances are easy to tell. */
export const row = (...distances) =>
  find(
    distances,
    (x, y) =>
      distances.every((d) => rule(24, x + d, y)) &&
      dry(rule, x, y, Math.max(...distances))
  );
/** The same with rivers in between, which nobody minds until the revision. */
export const oldRow = (...distances) =>
  find(distances, (x, y) => distances.every((d) => rule(24, x + d, y, 1)));

/** Everything of a town except the works of now, which come later. */
export const town = (id, owner, [x, y], more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [3, 1, 1, 1, 1, 0, 0, 0, 0, 3],
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: new Array(5).fill(PLENTY),
    rest: 0,
    troops: [40, 20, 10, 0],
    x,
    y,
    ...more,
  },
];

export async function open(t, { env = {}, factions, haste, riders = 0, rows }) {
  const { alive, write } = await past(t, { factions, rows, world: NEW });
  let world;
  const wake = async (speed = haste) => {
    world = await alive({ ...env, DOMINIOS_PRISA: String(speed) });
  };
  const ask = async (n, order, refused) => {
    const { data, status } = await world.play(n, order);
    if (refused) {
      assert.equal(status, 409, JSON.stringify(order));
      assert.ok(data.error.includes(refused), data.error);
    } else {
      assert.equal(status, 200, `${JSON.stringify(order)} ${data.error}`);
    }
    return data;
  };
  const look = (n) => ask(n, { mapa: true, op: "estado" });
  const wait = async (n, what) => {
    for (const end = Date.now() + 15_000; Date.now() < end; ) {
      const state = await look(n);
      if (what(state)) {
        return state;
      }
      await sleep(50);
    }
    return assert.fail(`Waited too long for ${what}`);
  };
  /** Changes the disk behind everybody's back. */
  const edit = async (queries, speed) => {
    await world.close();
    await write(queries.map((q) => (Array.isArray(q) ? q : [q, []])));
    await wake(speed);
  };
  /** Everybody gets to where they are going, and whoever leaves from there as
   * well, until something is so. Nobody waits for the clock. */
  const arrive = async (n, what) => {
    for (let turn = 0; turn < 6; turn++) {
      await edit([landed()]);
      const state = await look(n);
      if (what(state)) {
        return state;
      }
    }
    return assert.fail(`They got there, but never ${what}`);
  };
  await wake();
  await world.play(0, { op: "estado" });
  if (riders) {
    const levels = [3, 1, 1, 1, 1, 0, 0, 0, 0, 3, ...new Array(6).fill(0), 3];
    await edit([
      [
        "UPDATE town SET riders=?, levels=? WHERE id=1",
        [riders, JSON.stringify(levels)],
      ],
    ]);
  }
  const raw = (...args) => world.ask(...args);
  return { arrive, ask, edit, look, raw, wait };
}

export const at = ({ map }, [x, y]) =>
  map.towns.find((p) => p[1] === x && p[2] === y);
