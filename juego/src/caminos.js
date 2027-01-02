// The ways across the country: the same search the server does, so what the map
// shows before sending somebody is what they will do.
import { start } from "./motor.js";
import { passes } from "./pasos.js";
import { lines, stops as houses } from "./postas.js";
import { formerly } from "./vados-viejos.js";

const ZONES = 339_264,
  SHY = 340_000,
  TRAIL = 340_800,
  SIZE = 348_000,
  MOST_ZONES = 300,
  COLS = 228,
  WHOLE = 10_000;

/** Who goes, which is what leaving the road costs. */
export const WARRIORS = 0,
  FEET = 1,
  WHEELS = 2,
  /** Everybody, until the day of the revision of 2027: they know no rivers. */
  ANYWHERE = 3;
const FEW_ZONES = 90; // as many as were looked at until then

/** Finds ways with the rules of the world: `find(from, to, voyage)` gives the
 * cost, in cells of open ground, and the turns as [x, y, share]*. The voyage is
 * the same as in servidor/src/camino.ts: whom to go around, whom to keep off,
 * where to go by and who goes. */
export function pathfinder(module) {
  const blood = start(module),
    page = blood.memory.grow(Math.ceil((SIZE * 8) / 65_536)) * 65_536,
    known = new Map();
  /** Every cell and what it cost, through all the stops, or nothing. */
  const legs = (stops, { around = [], shy = [], who = FEET }) => {
    const b = new Float64Array(blood.memory.buffer, page, SIZE),
      steps = [];
    for (let n = 1; n < stops.length; n++) {
      for (const [start, all] of [
        [ZONES, around],
        [SHY, shy],
      ]) {
        const list = all.slice(0, who === ANYWHERE ? FEW_ZONES : MOST_ZONES);
        b.set([list.length, ...list.flat()], start);
      }
      blood.way(page, SIZE, ...stops[n - 1], ...stops[n], who);
      if (!b[TRAIL]) return [];
      const before = steps.at(-1)?.[2] ?? 0;
      for (let k = n > 1 ? 1 : 0; k < b[TRAIL]; k++) {
        const cell = b[TRAIL + 1 + k * 2];
        steps.push([
          cell % COLS,
          Math.floor(cell / COLS),
          before + b[TRAIL + 2 + k * 2],
        ]);
      }
    }
    return steps;
  };
  return (from, to, voyage = {}) => {
    const { around = [], shy = [], via = [], who = FEET } = voyage;
    const key = [from, to, who, via, around, shy].map(String).join("|");
    if (known.has(key)) return known.get(key);
    let steps = legs([from, ...via, to], voyage);
    // There is no way for them: somebody takes them across the country.
    const isLost = !steps.length;
    if (isLost) steps = legs([from, to], { who: WARRIORS });
    const cost = steps.at(-1)?.[2] ?? 0,
      route = steps.flatMap(([x, y, spent]) => [
        x,
        y,
        Math.round((spent / (cost || 1)) * WHOLE),
      ]);
    if (known.size > 60) known.delete(known.keys().next().value);
    const found = { cost, isLost, route, who };
    known.set(key, found);
    return found;
  };
}

/** Whoever left before there were roads goes in a straight line. */
export const routeOf = ({ fx, fy, route, x, y }) =>
  route?.length ? route : [fx, fy, 0, x, y, WHOLE];

/** Where somebody is at a moment, and how many turns they have behind. */
export function whereabouts(march, now) {
  const route = routeOf(march),
    lasts = Math.max(1, march.arrive - march.depart),
    share = Math.min(1, Math.max(0, (now - march.depart) / lasts)) * WHOLE;
  let n = 3;
  while (n < route.length - 3 && route[n + 2] <= share) n += 3;
  const [ax, ay, a, bx = ax, by = ay, b = WHOLE] = route.slice(n - 3, n + 3),
    part = Math.min(1, Math.max(0, (share - a) / Math.max(1, b - a)));
  return { x: ax + (bx - ax) * part, y: ay + (by - ay) * part, passed: n };
}

/** The roads of the time as lists of cells. */
export const roads = lines.map(([x, y, steps]) => {
  const cells = [[x, y]];
  for (const step of steps) {
    x += (step % 3) - 1;
    y += Math.floor(step / 3) - 1;
    cells.push([x, y]);
  }
  return cells;
});

/** What each kind of pass of the rules is among the stops of the map. */
const KINDS = [0, 1, 3, 4, 2];
/** Everything with a name on the ways: column, row, kind and name, and the river
 * if it crosses one. Kinds: 0 posta, 1 ford, 2 mountain pass, 3 canoes, 4
 * bridge. */
export const stops = [
  ...houses.filter(([x, y]) => !passes.some((p) => p[0] === x && p[1] === y)),
  ...passes.map(([x, y, kind, name, river]) => [
    x,
    y,
    KINDS[kind],
    name,
    kind === 4 ? "" : river,
  ]),
];
/** The same until the day of the revision of 2027, in the order of then. */
export const formerStops = houses.filter(
  ([x, y]) => !formerly.some((f) => f[1] === x && f[2] === y),
);
for (const [n, ...stop] of formerly) formerStops.splice(n, 0, stop);
const byCell = (list) => new Map(list.map((s) => [s[0] + s[1] * COLS, s])),
  places = [byCell(stops), byCell(formerStops)];
/** What there is on a cell. `isOld`, as the map showed it until that day. */
export const stopAt = (x, y, isOld = 0) =>
  places[Number(isOld)].get(x + y * COLS);

/** The passes that a way goes through, as stops, in order. The way has to be
 * one that `find` gave, cell by cell. */
export function crossings(rule, { route }) {
  const list = [];
  for (let n = 3; n < route.length; n += 3) {
    const [a, b, , x, y] = route.slice(n - 3, n + 3);
    if (!rule(601, a, b, x, y)) continue;
    const stop = rule(600, a, b) ? stopAt(a, b) : stopAt(x, y);
    if (stop && list.at(-1) !== stop) list.push(stop);
  }
  return list;
}
/** How much of the time, from 0 to 1, a way goes off the roads. */
export function wild(rule, { route }) {
  let out = 0;
  for (let n = 3; n < route.length; n += 3) {
    const [a, b, from, x, y, to] = route.slice(n - 3, n + 3);
    out += ((to - from) * (2 - rule(58, a, b) - rule(58, x, y))) / 2;
  }
  return out / WHOLE;
}

/** At which share of a way somebody gets closest to a place. */
export function along(route, [x, y]) {
  let [least, share] = [Infinity, 0];
  for (let n = 3; n < route.length; n += 3) {
    const [ax, ay, a, bx, by, b] = route.slice(n - 3, n + 3),
      [dx, dy] = [bx - ax, by - ay],
      long = dx * dx + dy * dy,
      t = long
        ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / long))
        : 0,
      far = Math.hypot(ax + dx * t - x, ay + dy * t - y);
    if (far < least) [least, share] = [far, a + (b - a) * t];
  }
  return share;
}

const WATCH = 2.01; // an outpost stops whoever gets this close
/** Share of a way at which it gets to an outpost, or -1. Whoever leaves from
 * there is already inside. */
export function entrance(route, x, y) {
  for (let n = 3; n < route.length; n += 3) {
    const [ax, ay, a, bx, by, b] = route.slice(n - 3, n + 3);
    let [from, to] = [0, 1];
    for (const [start, step, at] of [
      [ax, bx - ax, x],
      [ay, by - ay, y],
    ]) {
      if (step === 0) {
        if (Math.abs(start - at) > WATCH) to = -1;
        continue;
      }
      const [p, q] = [(at - WATCH - start) / step, (at + WATCH - start) / step];
      from = Math.max(from, Math.min(p, q));
      to = Math.min(to, Math.max(p, q));
    }
    if (from <= to) return n === 3 && !from ? -1 : a + (b - a) * from;
  }
  return -1;
}
/** The same for whoever is on a pass, who only stops those who cross it: see
 * servidor/src/pasos.ts. The way has to be one that `find` gave. */
export function reached(rule, way, x, y) {
  const { route, who } = way;
  if (who === ANYWHERE || !rule(600, x, y)) return entrance(route, x, y);
  const isHere = (n) => route[n] === x && route[n + 1] === y;
  // A bridge over a stream is crossed by whoever goes over it.
  const loose = rule(615, x, y) > 0;
  for (let n = 3; n < route.length; n += 3)
    if (
      (isHere(n) && loose) ||
      ((isHere(n) || isHere(n - 3)) &&
        rule(601, ...route.slice(n - 3, n - 1), ...route.slice(n, n + 2)))
    )
      return route[n - 1];
  return -1;
}
