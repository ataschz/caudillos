import { rule, way } from "./motor";

// Where somebody who is on the way is, and what can be seen from there.

/** Column, row and share of the time, from 0 to 10.000, of every turn. */
export type Route = number[];
const WHOLE = 10_000;
export type Spot = [x: number, y: number];

/** Who goes, which is what leaving the road costs. Warriors know the land and
 * cross it, and its rivers, wherever they please. */
export const WARRIORS = 0;
export const FEET = 1;
export const WHEELS = 2;
/** Everybody, until the day of the revision of 2027: they know no rivers. */
export const ANYWHERE = 3;
/** As many as were looked at until then. */
const FEW_ZONES = 90;

/** How somebody goes from one place to another. */
export interface Voyage {
  /** Places that they go around, if they can. */
  around?: Spot[];
  /** Places that they keep off, if that is not much longer. */
  shy?: Spot[];
  /** Places to go by, in order. */
  via?: Spot[];
  who?: number;
}

export interface Trip {
  /** What it takes, in cells of open ground. */
  cost: number;
  /** There was no way for them, and somebody took them across the country. */
  isLost: boolean;
  route: Route;
  steps: [x: number, y: number, cost: number][];
  who: number;
}

export interface Moving {
  arrive: number;
  depart: number;
  fx: number;
  fy: number;
  trip?: { route?: Route };
  x: number;
  y: number;
}

/** How many times somebody had to look for a way, since this began. */
let searches = 0;
export const searched = () => searches;

/** Every cell of a way with what it cost to get there. Nothing if some part of
 * it cannot be done. */
function legs(stops: Spot[], { around = [], shy = [], who = FEET }: Voyage) {
  const cols = rule(23, 0);
  const steps: Trip["steps"] = [];
  for (let n = 1; n < stops.length; n++) {
    searches++;
    const zones = who === ANYWHERE ? around.slice(0, FEW_ZONES) : around;
    const leg = way(stops[n - 1], stops[n], zones, shy, who);
    const before = steps.at(-1)?.[2] ?? 0;
    if (!leg.length) {
      return [];
    }
    for (const [cell, cost] of n > 1 ? leg.slice(1) : leg) {
      steps.push([cell % cols, Math.floor(cell / cols), before + cost]);
    }
  }
  return steps;
}

/** The last ways that were found. They only depend on what was asked, so the
 * same question does not cross the country twice. */
const found = new Map<string, Trip>();
const KEPT = 200;

/** Finds a way and keeps only its turns. Everybody gets everywhere: if there is
 * no pass for them, somebody of the place takes them across. */
export function travel(from: Spot, to: Spot, voyage: Voyage = {}): Trip {
  const { around, shy, via, who } = voyage;
  const key = JSON.stringify([from, to, who, via, around, shy]);
  const trip = found.get(key) ?? search(from, to, voyage);
  found.delete(key);
  found.set(key, trip);
  if (found.size > KEPT) {
    for (const [oldest] of found) {
      found.delete(oldest);
      break;
    }
  }
  return trip;
}

function search(from: Spot, to: Spot, voyage: Voyage): Trip {
  let steps = legs([from, ...(voyage.via ?? []), to], voyage);
  const { who = FEET } = voyage;
  const isLost = !steps.length;
  if (isLost) {
    steps = legs([from, to], { who: WARRIORS });
  }
  const cost = steps.at(-1)?.[2] ?? 0;
  const route = steps.flatMap(([x, y, spent], n) => {
    const [before, after] = [steps[n - 1], steps[n + 1]];
    const straight =
      before &&
      after &&
      x - before[0] === after[0] - x &&
      y - before[1] === after[1] - y;
    // A turn, or a change of ground that they would notice.
    const even =
      straight && Math.abs(after[2] - spent - (spent - before[2])) < 0.08;
    return even ? [] : [x, y, Math.round((spent / (cost || 1)) * WHOLE)];
  });
  return { cost, isLost, route, steps, who };
}

/** Whoever left before there were roads goes in a straight line. */
export const routeOf = ({ fx, fy, trip, x, y }: Moving): Route =>
  trip?.route?.length ? trip.route : [fx, fy, 0, x, y, WHOLE];

/** Where somebody is, where they are heading and when they get to that turn. */
export function whereabouts(march: Moving, now: number) {
  const route = routeOf(march);
  const lasts = Math.max(1, march.arrive - march.depart);
  const share = Math.min(1, Math.max(0, (now - march.depart) / lasts)) * WHOLE;
  let n = 3;
  while (n < route.length - 3 && route[n + 2] <= share) {
    n += 3;
  }
  const [ax, ay, a, bx = ax, by = ay, b = WHOLE] = route.slice(n - 3, n + 3);
  const part = Math.min(1, Math.max(0, (share - a) / Math.max(1, b - a)));
  return {
    next: [bx, by] as [number, number],
    /** How many numbers of the route were left behind. */
    passed: n,
    until: march.depart + (b / WHOLE) * lasts,
    x: ax + (bx - ax) * part,
    y: ay + (by - ay) * part,
  };
}

/** The part of a route already walked, turned around, and what it takes. Going
 * back they do not stop where they had waited. */
export function backwards(march: Moving, now: number) {
  const { passed, x, y } = whereabouts(march, now);
  const route = routeOf(march);
  const lasts = Math.max(1, march.arrive - march.depart);
  const gone = Math.max(0, ((now - march.depart) / lasts) * WHOLE);
  const turns: [x: number, y: number, far: number][] = [[x, y, 0]];
  let [a, b, until] = [x, y, gone];
  let walked = 0;
  for (let n = passed - 3; n >= 0; n -= 3) {
    const [c, d, share] = route.slice(n, n + 3);
    if (!(a === c && b === d)) {
      walked += Math.max(0, until - share);
      turns.push([c, d, walked]);
    }
    [a, b, until] = [c, d, share];
  }
  return {
    lasts: Math.round((walked / WHOLE) * lasts),
    route: turns.flatMap(([c, d, far]) => [
      c,
      d,
      Math.round((far / (walked || 1)) * WHOLE),
    ]) as Route,
  };
}

/** How close a way gets to a point, and at which share of it. */
export function closest(route: Route, x: number, y: number) {
  let least = Math.hypot(route[0] - x, route[1] - y);
  let share = route[2];
  for (let n = 3; n < route.length; n += 3) {
    const [ax, ay, a, bx, by, b] = route.slice(n - 3, n + 3);
    const [dx, dy] = [bx - ax, by - ay];
    const long = dx * dx + dy * dy;
    const t = long
      ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / long))
      : 0;
    const far = Math.hypot(ax + dx * t - x, ay + dy * t - y);
    if (far < least) {
      least = far;
      share = a + (b - a) * t;
    }
  }
  return { least, share };
}

/** There and back, by the same way. */
export const roundTrip = (route: Route): Route => {
  const back: Route = [];
  for (let n = route.length - 6; n >= 0; n -= 3) {
    back.push(route[n], route[n + 1], WHOLE - Math.round(route[n + 2] / 2));
  }
  return [
    ...route.map((v, n) => (n % 3 === 2 ? Math.round(v / 2) : v)),
    ...back,
  ];
};

/** What is left of a route after staying for a while where they are. `stays` is
 * how much of the time from now on, from 0 to 1, they stay. */
export function resting(march: Moving, now: number, stays: number): Route {
  const { passed, x, y } = whereabouts(march, now);
  const lasts = Math.max(1, march.arrive - march.depart);
  const gone = Math.min(WHOLE - 1, ((now - march.depart) / lasts) * WHOLE);
  const later = (share: number) =>
    Math.round(
      WHOLE *
        (stays + (1 - stays) * Math.max(0, (share - gone) / (WHOLE - gone)))
    );
  const rest = routeOf(march).slice(passed);
  return [
    ...[x, y, 0],
    ...[x, y, later(0)],
    ...rest.map((v, n) => (n % 3 === 2 ? later(v) : v)),
  ];
}

/** The way of somebody who changes their mind halfway: what they had walked and
 * then the rest, with the shares of the time counted again. */
export function onwards(
  march: Moving,
  now: number,
  rest: Route,
  lasts: number
) {
  const { passed } = whereabouts(march, now);
  const route = routeOf(march);
  const before = Math.max(1, march.arrive - march.depart);
  const walked = now - march.depart;
  const all = Math.max(1, walked + lasts);
  const so = Math.max(1, (walked / before) * WHOLE);
  const bend = (walked / all) * WHOLE;
  const past = route
    .slice(0, passed)
    .map((v, n) => (n % 3 === 2 ? Math.round((v / so) * bend) : v));
  const next = rest.map((v, n) =>
    n % 3 === 2 ? Math.round(bend + (v / WHOLE) * (WHOLE - bend)) : v
  );
  return {
    arrive: Math.round(march.depart + all),
    /** Turns a share of the old way into one of the new. */
    recast: (share: number) => (share / so) * bend,
    route: [...past, ...next],
  };
}

/** Every step of a route from one cell to the next, with the share of the time
 * at which they take it and how much of it that is. */
export function* paces(route: Route) {
  for (let n = 3; n < route.length; n += 3) {
    const [ax, ay, a, bx, by, b] = route.slice(n - 3, n + 3);
    const many = Math.max(
      1,
      Math.round(Math.max(...[bx - ax, by - ay].map(Math.abs)))
    );
    const cell = (k: number): Spot => [
      Math.round(ax + ((bx - ax) * k) / many),
      Math.round(ay + ((by - ay) * k) / many),
    ];
    for (let k = 0; k < many; k++) {
      const lasts = (b - a) / many;
      yield { from: cell(k), lasts, share: a + lasts * k, to: cell(k + 1) };
    }
  }
}

/** A pass that a route goes through: 1 ford, 2 canoes, 3 bridge, 4 mountain. */
export interface Crossing {
  kind: number;
  /** From 0 to 10.000, when they get there. */
  share: number;
  x: number;
  y: number;
}

/** Where a route crosses the big rivers and the Andes, in order. */
export function crossings(route: Route): Crossing[] {
  const list: Crossing[] = [];
  for (const { from, share, to } of paces(route)) {
    if (!rule(601, ...from, ...to)) {
      continue;
    }
    const [x, y] = rule(600, ...from) ? from : to;
    const kind = rule(600, x, y);
    const last = list.at(-1);
    // Warriors and those who left before there were passes have none.
    if (kind && !(last?.x === x && last.y === y)) {
      list.push({ kind, share, x, y });
    }
  }
  return list;
}

/** The passes that each route goes through and when, by column and row. Routes
 * are never changed, only replaced, so it is found out once. */
const fords = new WeakMap<Route, Map<string, { from: Spot; share: number }>>();
function fordAt(route: Route, x: number, y: number) {
  let all = fords.get(route);
  if (!all) {
    all = new Map();
    for (const { from, share, to } of paces(route)) {
      const isWet = rule(601, ...from, ...to) > 0;
      for (const spot of isWet ? [from, to] : [to]) {
        const key = spot.join();
        // A bridge over a stream is crossed by whoever goes over it.
        const isPass = rule(isWet ? 600 : 615, ...spot) > 0;
        if (isPass && !all.has(key) && String(from) !== String(to)) {
          all.set(key, { from, share });
        }
      }
    }
    fords.set(route, all);
  }
  return all.get(`${x},${y}`);
}
/** At which share of a route somebody crosses by a pass, or -1. To go by next to
 * it, or to stop on its bank, is not to cross it. */
export const crossingAt = (route: Route, x: number, y: number) =>
  fordAt(route, x, y)?.share ?? -1;
/** The last cell before they cross. */
export const bankOf = (route: Route, x: number, y: number) =>
  fordAt(route, x, y)?.from;

/** How much of the time, from 0 to 1, a route goes off the roads, up to some
 * point of it. */
export function wild(route: Route, until = WHOLE) {
  let out = 0;
  for (const { from, lasts, share, to } of paces(route)) {
    // Whoever waits at a gate does not get lost.
    if (from[0] === to[0] && from[1] === to[1]) {
      continue;
    }
    const walked = Math.min(lasts, Math.max(0, until - share));
    out += (walked * (2 - rule(58, ...from) - rule(58, ...to))) / 2;
  }
  return out / WHOLE;
}

/** The places to go by that are still ahead. */
export function ahead(march: Moving, via: Spot[], now: number): Spot[] {
  const lasts = Math.max(1, march.arrive - march.depart);
  const gone = ((now - march.depart) / lasts) * WHOLE;
  let n = 0;
  while (n < via.length && closest(routeOf(march), ...via[n]).share <= gone) {
    n++;
  }
  return via.slice(n);
}
