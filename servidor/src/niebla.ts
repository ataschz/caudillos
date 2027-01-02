import { looks } from "../../reglas/tamanos.js";
import { closest, type Route } from "./camino";
import type { Fee } from "./peaje";

// The fog. Nobody is told about what they have not seen, so nothing here can be
// read by looking at what the server answers.

/** Whatever stands on a cell: id, column, row, city, faction, name, player,
 * size, protected. The browsers read it as it is. */
export type Place = [
  id: number,
  x: number,
  y: number,
  city: number,
  faction: number,
  name: string,
  user: string,
  size: number,
  sheltered: number,
];
/** A mangrullo or an outpost of somebody: id, kind, column, row, faction, name
 * and player. Of an outpost, also what it asks from whoever is looking, and 1 if
 * it is closed to those who have no deal. */
export type Watch = [
  id: number,
  kind: number,
  x: number,
  y: number,
  faction: number,
  name: string,
  user: string,
  fee?: Fee,
  shut?: number,
];
export interface Seen<T> {
  at: number;
  what: T;
}
/** Things seen at some moment, by cell. */
export interface Sightings {
  /** Where each camp of the nations was, and when. */
  camps?: Record<string, { at: number; x: number; y: number }>;
  /** Which missions of the Church were found. They never move. */
  missions?: number[];
  posts: Record<string, Seen<Watch>>;
  towns: Record<string, Seen<Place>>;
}
/** What a column saw and nobody at home knows yet. */
export interface News extends Sightings {
  /** Whose news a chasqui carries: where they were going, and if it was home. */
  from?: { back: boolean; x: number; y: number };
  /** Cells that turned out to be empty. */
  gone: string[];
  /** When it gets home, if a chasqui carries it. */
  heard?: number;
  left: number;
  route?: Route;
  /** The march that keeps it, if nobody could carry it. */
  with?: number;
}
/** What a caudillo remembers of the places out of sight: each one as it was
 * when somebody went by, whatever happened later. */
export interface Memory extends Sightings {
  news: News[];
}
/** Eyes: a column, a row and how many cells around are seen from there. */
export type Eye = [x: number, y: number, far: number];

/** One place that turned out not to be as a caudillo remembered it. */
export interface Finding {
  /** The city it is, or 0. */
  city?: number;
  faction?: number;
  how: "achico" | "crecio" | "falta" | "mudado" | "nuevo" | "otro";
  /** The camp or the mission, or which kind of post it is. */
  id?: number;
  name?: string;
  user?: string;
  what: "mision" | "puesto" | "pueblo" | "toldos";
  x: number;
  y: number;
}

const MOST = 500;
/** What is told first when there is too much of it. */
const FIRST: Finding["how"][] = ["otro", "nuevo", "falta"];
/** Where the size of a place is. */
const SIZE = 7;
export const nothingKnown = (): Memory => ({ news: [], posts: {}, towns: {} });
export const cellOf = (x: number, y: number) => `${x},${y}`;
export const sees = (eyes: Eye[], x: number, y: number) =>
  eyes.some(([a, b, far]) => Math.hypot(a - x, b - y) <= far);

/** How much of a way was walked, from 0 to 10.000, when it went by a place, or
 * -1 if it never got close enough. Most places are discarded at once. */
export function beside(route: Route, far: number) {
  const [xs, ys]: number[][] = [[], []];
  for (let n = 0; n < route.length; n += 3) {
    xs.push(route[n]);
    ys.push(route[n + 1]);
  }
  const [west, east] = [Math.min(...xs) - far, Math.max(...xs) + far];
  const [north, south] = [Math.min(...ys) - far, Math.max(...ys) + far];
  return (x: number, y: number) => {
    if (x < west || x > east || y < north || y > south) {
      return -1;
    }
    const { least, share } = closest(route, x, y);
    return least <= far ? share : -1;
  };
}

/** Keeps the latest news of each place, and forgets the oldest of too many. */
export function learn<T>(
  known: Record<string, Seen<T>>,
  cell: string,
  { at, what }: Seen<T>
) {
  const before = known[cell];
  if (before && at - before.at < 60_000) {
    // Older than what was known, or the same a moment later.
    const same = JSON.stringify(before.what) === JSON.stringify(what);
    if (same || at < before.at) {
      return false;
    }
  }
  known[cell] = { at, what };
  const cells = Object.keys(known);
  if (cells.length > MOST) {
    const [oldest] = cells.sort((a, b) => known[a].at - known[b].at);
    delete known[oldest];
  }
  return true;
}

function learnCamps(mind: Memory, camps: Sightings["camps"] = {}) {
  for (const [id, seen] of Object.entries(camps)) {
    if (!((mind.camps?.[id]?.at ?? 0) >= seen.at)) {
      mind.camps = { ...mind.camps, [id]: seen };
    }
  }
}

export function learnMissions(mind: Memory, missions: number[] = []) {
  if (missions.some((id) => !mind.missions?.includes(id))) {
    mind.missions = [...new Set([...(mind.missions ?? []), ...missions])];
    return true;
  }
  return false;
}

/** Whatever has already got home becomes what is known. */
export function hear(mind: Memory, now: number) {
  const due = mind.news.filter(
    (n) => (n.heard ?? Number.POSITIVE_INFINITY) <= now
  );
  if (!due.length) {
    return false;
  }
  mind.news = mind.news.filter((n) => !due.includes(n));
  for (const { camps, gone, left, missions, posts, towns } of due) {
    learnCamps(mind, camps);
    learnMissions(mind, missions);
    for (const cell of gone) {
      for (const known of [mind.posts, mind.towns]) {
        if (known[cell]?.at < left) {
          delete known[cell];
        }
      }
    }
    for (const [cell, seen] of Object.entries(towns)) {
      learn(mind.towns, cell, seen);
    }
    for (const [cell, seen] of Object.entries(posts)) {
      learn(mind.posts, cell, seen);
    }
  }
  return true;
}

/** Whether some news are worth a ride: a place that nobody knew, that is not
 * there any more, or that changed in something that matters. How much a town
 * grew can wait, and so can whatever is in sight from home or is already on its
 * way with another chasqui. `far` is how much a camp has to move. */
export function worthTelling(
  mind: Memory,
  { camps = {}, gone, missions = [], posts, towns }: Omit<News, "left">,
  eyes: Eye[],
  far: number
) {
  const known: Memory = {
    ...mind,
    news: mind.news.filter((n) => n.route).map((n) => ({ ...n, heard: 0 })),
    posts: { ...mind.posts },
    towns: { ...mind.towns },
  };
  hear(known, 0);
  const hidden = (cell: string) => {
    const [x, y] = cell.split(",").map(Number);
    return !sees(eyes, x, y);
  };
  const differs = <T extends Place | Watch>(
    before: Record<string, Seen<T>>,
    after: Record<string, Seen<T>>,
    gist: (what: T) => unknown
  ) =>
    Object.entries(after).some(([cell, { at, what }]) => {
      const last = before[cell];
      return (
        hidden(cell) &&
        !(
          last &&
          (last.at >= at ||
            JSON.stringify(gist(last.what)) === JSON.stringify(gist(what)))
        )
      );
    });
  return (
    differs(known.towns, towns, (what) => what.filter((_, n) => n !== SIZE)) ||
    differs(known.posts, posts, (what) => what) ||
    gone.some(
      (cell) => hidden(cell) && (known.posts[cell] || known.towns[cell])
    ) ||
    missions.some((id) => !known.missions?.includes(id)) ||
    Object.entries(camps).some(([id, { x, y }]) => {
      const last = known.camps?.[id];
      return !(
        sees(eyes, x, y) ||
        (last && Math.hypot(last.x - x, last.y - y) <= far)
      );
    })
  );
}

const pueblo = (
  { what: [, x, y, city, faction, name, user, size] }: Seen<Place>,
  before: Seen<Place> | undefined
): Finding | undefined => {
  const found = { city, faction, name, user, what: "pueblo" as const, x, y };
  if (!before) {
    return { ...found, how: "nuevo" };
  }
  if (before.what[6] !== user) {
    return { ...found, how: "otro" };
  }
  // Only what can be told by looking at the map.
  const grown = looks(size) - looks(before.what[SIZE]);
  return grown ? { ...found, how: grown > 0 ? "crecio" : "achico" } : undefined;
};
const puesto = (
  { what: [, id, x, y, faction, name, user] }: Seen<Watch>,
  before: Seen<Watch> | undefined
): Finding | undefined =>
  before && before.what[1] === id && before.what[6] === user
    ? undefined
    : {
        faction,
        how: before ? "otro" : "nuevo",
        id,
        name,
        user,
        what: "puesto",
        x,
        y,
      };

interface Mission {
  id: number;
  x: number;
  y: number;
}
/** What some news change in what a caudillo knows, place by place. It has to be
 * asked before they are heard. Whatever is in sight from home is no news, and
 * `far` is how much a camp has to move. `missions` are all there are. */
export function findings(
  mind: Memory,
  news: News[],
  eyes: Eye[],
  { far, missions }: { far: number; missions: Mission[] }
): Finding[] {
  if (!news.length) {
    return [];
  }
  const after: Memory = {
    ...mind,
    news: news.map((n) => ({ ...n, heard: 0 })),
    posts: { ...mind.posts },
    towns: { ...mind.towns },
  };
  hear(after, 0);
  const cells = new Set(
    news.flatMap((n) => [
      ...Object.keys(n.towns),
      ...Object.keys(n.posts),
      ...n.gone,
    ])
  );
  const places = [...cells].flatMap((cell): Finding[] => {
    const [x, y] = cell.split(",").map(Number);
    if (sees(eyes, x, y)) {
      return [];
    }
    const [town, post] = [after.towns[cell], after.posts[cell]];
    if (town || post) {
      const found = town
        ? pueblo(town, mind.towns[cell])
        : puesto(post, mind.posts[cell]);
      return found ? [found] : [];
    }
    const [old, left] = [mind.towns[cell]?.what, mind.posts[cell]?.what];
    if (old) {
      return [{ how: "falta", name: old[5], what: "pueblo", x, y }];
    }
    return left
      ? [{ how: "falta", id: left[1], name: left[5], what: "puesto", x, y }]
      : [];
  });
  const camps = Object.entries(after.camps ?? {}).flatMap(
    ([id, camp]): Finding[] => {
      const last = mind.camps?.[id];
      const moved = last && Math.hypot(last.x - camp.x, last.y - camp.y) > far;
      const [x, y] = [Math.round(camp.x), Math.round(camp.y)];
      return sees(eyes, camp.x, camp.y) || (last && !moved)
        ? []
        : [{ how: last ? "mudado" : "nuevo", id: +id, what: "toldos", x, y }];
    }
  );
  const chapels = missions
    .filter(
      ({ id, x, y }) =>
        after.missions?.includes(id) &&
        !(mind.missions?.includes(id) || sees(eyes, x, y))
    )
    .map(
      ({ id, x, y }): Finding => ({ how: "nuevo", id, what: "mision", x, y })
    );
  const rank = ({ how }: Finding) => (FIRST.indexOf(how) + 4) % 4;
  return [...places, ...chapels, ...camps].sort((a, b) => rank(a) - rank(b));
}
