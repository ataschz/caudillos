// The neighbourhood that grows by itself: lots and streets for the people of a
// settlement. The whole of it is laid out once for each place, in the order in
// which it fills, and what is shown is only how far it got. That way a new
// house never moves the others. It is all scenery and the rules know nothing.
import { STALLS } from "../../reglas/negocios.js";
import {
  ANNEX,
  COMMONS,
  FIELDS,
  HOMES,
  LOOKOUTS,
  PEN,
  plot,
  roadway,
  SITES,
  spot,
  STALL,
  STRAIGHT,
  streetway,
  UP,
  WORKSHOP,
} from "./plano.js";
import { land, shore } from "./shore.js";

/** People under each roof, and the most houses there will ever be. */
export const ROOF = 6.5;
export const MOST = 121;
/** Neighbours in sight at once, for each of the graphics. */
const SEEN = [116, 60, 38];

/** What the numbers of a place look like: houses that stand, those with
 * somebody inside, and who is out in the street. A place that loses its people
 * keeps the houses for a while, but empty. */
export function census(
  { people, mouths = 0, room = 0, folk = [] },
  saving = 0,
) {
  const all = Math.max(0, people + mouths),
    roofs = (n) => Math.min(MOST, Math.ceil(n / ROOF));
  const lived = roofs(all),
    share = (from, to) =>
      folk.slice(from, to).reduce((a, b) => a + b, 0) / Math.max(1, people);
  const out = Math.min(
      SEEN[saving],
      Math.round(2.6 * Math.max(0, people) ** 0.58),
    ),
    kids = folk.length ? share(0, 4) : 0.39,
    old = folk.length ? share(8, 10) : 0.06,
    grown = folk.length ? folk[4] + folk[6] + folk[8] : 1;
  return {
    built: Math.max(lived, roofs(room * 0.6)),
    lived,
    // In steps, or every newborn would send everybody somewhere else.
    out: out < 12 ? out : Math.round(out / 4) * 4,
    kids: Math.min(0.34, Math.round(kids * 8) / 10),
    old: Math.round(old * 10) / 10,
    women: folk.length
      ? Math.round(
          (10 * grown) / Math.max(1, grown + folk[5] + folk[7] + folk[9]),
        ) / 10
      : 0.5,
  };
}

/** A number from 0 to 1 that is always the same for the same things. */
export const luck = (...n) => {
  let h = 2166136261;
  for (const v of n) h = Math.imul(h ^ Math.round(v * 64), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};
const segment = (x, y, [a, b, c, d]) => {
  const dx = c - a,
    dy = d - b,
    t = Math.max(
      0,
      Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1)),
    );
  return Math.hypot(x - a - dx * t, y - b - dy * t);
};

// The first lots, around the plaza, chosen by hand.
const FIRST = [
  [6.4, 5.2],
  [2.8, -9.3],
  [-17.6, 9.3],
  [-17.7, 0.2],
  [-17.7, -4.6],
  [-17.8, -9.4],
  [2.4, -13.8],
  [STRAIGHT ? -11.8 : -9.4, -13.8],
  [-23, 0.6],
  [-23, 5.4],
  [-15.2, -13.8],
  [-23, -4.4],
];
// The streets that there may be, across and down, in the grid of the town.
const U = [-33.6, -27, -20.4, -15, -9.4, -3.6, 9.2, 15.8, 22.4, 29, 35.6, 42.2],
  V = [-24.4, -18.2, -11.8, -7, -2.6, 2.5, 8.6, 13.4, 19.2, 25, 30.8];
// Straight, the corners of the field are nearer and its sides further.
if (STRAIGHT) {
  U.push(48.8);
  V.splice(0, 2, -23.2, -17.5);
}
// Where the other bank or the other side of the sierra can be reached.
const PASS = {
  0: [
    [-4.9, 14],
    [4.9, 14],
  ],
  2: [
    [-7, 6],
    [7, 6],
  ],
};
// Room that each building keeps, so that no house covers it.
const KEEP = [2.6, 0, 0, 0, 0, 2, 1.7, 2.4, 1.1, 2];
// And what else takes its place in the town as it rises: u, v and radius.
const TAKEN = [
  [-6.6, 5.8, 3], // the church
  [...ANNEX, 1.6],
  [-2.4, 9.6, 1.1],
  [-1.7, 5.5, 2.9], // the plaza
  [2.3, 5.5, 2.9],
  [3.4, 9.6, 1.1],
  [-13.4, 5, 2.2], // the yard of the barracks
  [-10.8, 5, 2.2],
  [-6.9, 14.8, 2.4], // the posta and its horses
  [-10, 14.9, 1],
  [...STALL, 2],
  [-15, 15.1, 1],
  [-0.4, -5, 1.2],
  [...PEN, 2.1], // the establo
  [PEN[0] - 2.8, PEN[1] - 0.8, 1.2],
  [1.9, 16.3 - UP, 2], // the smithy
  [-2, 15.2, 2], // the hospital
  [-17.7, 5.4, 2.1], // the park of artillery
  [...WORKSHOP, 1.8], // the craft of the land
  ...STALLS.map((n) => [...plot(...SITES[n]), 1.6]), // the shops
  ...HOMES.map((at) => [...at, 1.6]),
  ...LOOKOUTS.map((at) => [...at, 1.1]),
];
/** Beyond the old town the streets were made by walking: with the rest so
 * straight, there they wave a little, and the lots with them. */
const wave = (u, v) => {
  if (!STRAIGHT || u < 10) return [u, v];
  const k = Math.min(1, (u - 10) / 6);
  return [
    u + 0.35 * k * Math.sin(v * 0.3),
    v + 0.55 * k * Math.sin(u * 0.26 + v * 0.1),
  ];
};
// And no two houses are quite in line.
const [ASIDE, AHEAD] = STRAIGHT ? [0.5, 0.45] : [0.3, 0.2];
/** Whether a street may go through here. */
function open(map, x, z) {
  if (Math.abs(x) > 37.4 || z > 29.4) return false;
  // The country begins there.
  if (z < (x < -4 ? -1.5 : -10)) return false;
  return land(map, x, z, 0.95);
}

function layout(map, seed) {
  const nodes = [],
    edges = [],
    at = (i, j) => i * V.length + j;
  for (const u of U)
    for (const v of V) {
      const [x, z] = spot(...wave(u, v));
      nodes.push({ u, v, x, z, links: [], cost: Infinity });
    }
  const old = streetway();
  const join = (a, b, line, rough = false) => {
    const long = line
      .slice(1)
      .reduce(
        (n, [x, z], i) => n + Math.hypot(x - line[i][0], z - line[i][1]),
        0,
      );
    for (let i = 1; i < line.length; i++) {
      const [[a1, b1], [a2, b2]] = [line[i - 1], line[i]],
        steps = Math.ceil(Math.hypot(a2 - a1, b2 - b1) / 0.7);
      for (let k = 0; k <= steps; k++) {
        const x = a1 + ((a2 - a1) * k) / steps,
          z = b1 + ((b2 - b1) * k) / steps;
        if (rough ? !land(map, x, z, 0.4) : !open(map, x, z)) return;
        for (const [n, r] of KEEP.entries())
          if (r && Math.hypot(x - SITES[n][0], z - SITES[n][1]) < r + 0.3)
            return;
        // Nor through one of the first houses.
        const [u, v] = plot(x, z);
        if (FIRST.some(([p, q]) => Math.hypot(u - p, v - q) < 1.9)) return;
      }
    }
    const e = { id: edges.length, a, b, line, long, w: 0.52 };
    // The streets that were always there come first.
    const [u, v] = plot(...line[0]),
      [p, q] = plot(...line.at(-1));
    if (old.some((s) => segment((u + p) / 2, (v + q) / 2, s) < 0.3))
      e.long *= 0.7;
    edges.push(e);
    nodes[a].links.push([b, e]);
    nodes[b].links.push([a, e]);
  };
  const line = (a, b) => [
    [nodes[a].x, nodes[a].z],
    [nodes[b].x, nodes[b].z],
  ];
  U.forEach((_, i) =>
    V.forEach((_, j) => {
      if (j + 1 < V.length)
        join(at(i, j), at(i, j + 1), line(at(i, j), at(i, j + 1)));
      if (i + 1 < U.length)
        join(at(i, j), at(i + 1, j), line(at(i, j), at(i + 1, j)));
    }),
  );
  if (PASS[map]) {
    const near = PASS[map].map(([x, z], side) =>
      nodes
        .map((n, i) => [Math.hypot(n.x - x, n.z - z), i])
        .filter(
          ([d, i]) =>
            d < 9 &&
            open(map, nodes[i].x, nodes[i].z) &&
            nodes[i].x > 0 === !!side,
        )
        .sort((a, b) => a[0] - b[0])
        .slice(0, 3),
    );
    for (const [, a] of near[0])
      for (const [, b] of near[1])
        join(
          a,
          b,
          [[nodes[a].x, nodes[a].z], ...PASS[map], [nodes[b].x, nodes[b].z]],
          true,
        );
  }
  // How far everything is from the plaza, by the streets.
  const root = nodes[at(U.indexOf(-3.6), V.indexOf(2.5))],
    pending = new Set([root]);
  root.cost = 0;
  while (pending.size) {
    let n = null;
    for (const p of pending) if (!n || p.cost < n.cost) n = p;
    pending.delete(n);
    for (const [to, e] of n.links) {
      const cost = n.cost + e.long;
      if (cost >= nodes[to].cost - 1e-9) continue;
      Object.assign(nodes[to], { cost, from: n, by: e });
      pending.add(nodes[to]);
    }
  }

  const roads = roadway(map),
    lots = [];
  const fits = (u, v, r) => {
    const [x, z] = spot(u, v);
    if (Math.abs(x) > 37.6 || z > 28.6 || z < (x < -4 ? -0.4 : -9.4))
      return false;
    if (!land(map, x, z, r + 0.7) || shore(map, x, z) < r + 0.7) return false;
    if (old.some((s) => segment(u, v, s) < r * 0.8 + s[4])) return false;
    if (roads.some((s) => segment(x, z, s) < r + s[4] + 0.1)) return false;
    if (TAKEN.some(([a, b, c]) => Math.hypot(u - a, v - b) < c + r))
      return false;
    // The way to the other side stays open.
    if (PASS[map] && segment(x, z, PASS[map].flat()) < 2.4 + r) return false;
    if (
      nodes.some(
        ({ by }) =>
          by?.line.length > 2 &&
          by.line
            .slice(1)
            .some((p, i) => segment(x, z, [...by.line[i], ...p]) < r + by.w),
      )
    )
      return false;
    if (COMMONS.some(([a, b, c]) => Math.hypot(x - a, z - b) < c + r))
      return false;
    for (const n of FIELDS)
      if (Math.hypot(x - SITES[n][0], z - SITES[n][1]) < 5.4 + r) return false;
    for (const [n, k] of KEEP.entries()) {
      if (!k) continue;
      const [a, b] = plot(...SITES[n]);
      if (Math.hypot(u - a, v - b) < k + r + 0.2) return false;
      // Nothing right in front, or its roof would cover the door.
      if (Math.abs(u - a) < k + 0.4 && v > b && v - b < k + 2.6) return false;
    }
    return lots.every((l) => Math.hypot(l.u - u, l.v - v) > (r + l.r) * 0.78);
  };
  /** The street in front of a lot, or the nearest one that arrives there. */
  const street = (x, z) => {
    let best = null,
      least = 5;
    for (const e of edges) {
      const ends = [nodes[e.a], nodes[e.b]];
      if (Math.min(ends[0].cost, ends[1].cost) === Infinity) continue;
      if (e.line.length > 2) continue;
      const [[a, b], [c, d]] = e.line,
        far = segment(x, z + 0.8, [a, b, c, d]);
      if (far < least) {
        least = far;
        best = e;
      }
    }
    return best;
  };
  const claim = (u, v, r, first, more = { turn: lots.length }) => {
    const [x, z] = spot(u, v),
      e = street(x, z);
    if (!e) return;
    const [near] = [nodes[e.a], nodes[e.b]].sort((a, b) => a.cost - b.cost);
    // Every street on the way has to be open too.
    const way = [e.id];
    for (let n = near; n.by; n = n.from) way.push(n.by.id);
    const [[a, b], [c, d]] = e.line,
      t = Math.max(
        0,
        Math.min(
          1,
          ((x - a) * (c - a) + (z + 1.2 - b) * (d - b)) /
            ((c - a) ** 2 + (d - b) ** 2),
        ),
      );
    lots.push({
      ...{ u, v, x, z, r, way, ...more },
      door: [x, z + 0.7, a + (c - a) * t, b + (d - b) * t],
      far: Math.hypot(u + 0.4, v - 4),
      dice: luck(seed, u, v),
      order: first
        ? lots.length
        : 100 + near.cost + e.long / 2 + luck(seed, v, u, 3) * 7,
    });
  };
  for (const [u, v] of FIRST) claim(u, v, 1.35, true);
  for (let i = 0; i + 1 < U.length; i++)
    for (let j = 0; j + 1 < V.length; j++) {
      const [w, h] = [U[i + 1] - U[i] - 1.3, V[j + 1] - V[j] - 1.25],
        [cols, rows] = [Math.floor(w / 2.4), h < 4.3 ? 1 : 2],
        // A single row looks at its street and keeps an orchard behind.
        [deep, down] = rows > 1 ? [h / 2, 0.5] : [h, h / 2 - 0.7];
      for (let a = 0; a < cols; a++)
        for (let b = 0; b < rows; b++) {
          // Neighbours are never quite in line.
          const p =
              U[i] +
              0.65 +
              ((a + 0.5) * w) / cols +
              (luck(seed, i, j, a, b) - 0.5) * ASIDE,
            q =
              V[j] +
              down +
              (b + 0.5) * deep +
              (luck(seed, b, a, j, i) - 0.5) * AHEAD;
          const [u, v] = wave(p, q);
          if (!fits(u, v, 1.15)) continue;
          claim(u, v, 1.15, false, {
            turn: a + b * cols + Math.floor(luck(seed, i, j) * 12),
            back: rows < 2 && h > 3.2,
          });
        }
    }
  lots.sort((a, b) => a.order - b.order);
  // Some lots stay without a roof: an orchard, a pen, the oven.
  let houses = 0;
  for (const l of lots) {
    l.yard = l.order > 100 && l.far > 9 && luck(seed, l.u, l.v, 5) < 0.24;
    if (!l.yard) houses++;
    l.after = houses;
  }
  return { lots, edges, houses };
}
const kept = new Map();
/** All that a place could become. The last few are remembered. */
export function neighbourhood(map, seed) {
  const key = map + "," + seed;
  let made = kept.get(key);
  if (!made) {
    made = layout(map, seed);
    kept.set(key, made);
    if (kept.size > 6) kept.delete(kept.keys().next().value);
  }
  return made;
}

// Next to one another in a block, so that two neighbours are never the same.
const HUTS = ["rancho1", "casa", "rancho2", "rancho3"],
  TILED = ["teja", "azotea3", "teja2"],
  FINE = ["azotea1", "altos", "azotea2", "azotea4"];
// How far from the plaza the flat roofs and the tiles arrive at each stage.
const FLATS = [0, 0, 8, 13, 18],
  TILES = [0, 7, 14, 20, 27];
/** Two more counters, away from the market. */
const TAVERNS = [31, 83];
const kind = (lot, n, stage) => {
  if (TAVERNS.includes(n)) return "pulperia";
  const far = lot.far + (lot.dice - 0.5) * 7,
    pick = (list) => list[lot.turn % list.length];
  return pick(far < FLATS[stage] ? FINE : far < TILES[stage] ? TILED : HUTS);
};
// What there is in the lots without a house: name, place, size and radius.
const YARDS = [
  [["huerta", 0, 0, 0.58, 1.2]],
  [
    ["parral", 0, -0.2, 0.84, 1.1],
    ["cerco", 0, 0.95, 0.8, 0.3],
  ],
  [
    ["horno", -0.3, -0.2, 0.9, 0.7],
    ["tapial", 0, 0.9, 0.86, 0.3],
  ],
  [
    ["aljibe", -0.5, 0.3, 0.85, 0.6],
    ["ropa", 0.3, -0.7, 0.75, 0.6],
  ],
  [
    ["arbol3", 0, -0.3, 0.42, 0.7],
    ["tapial", 0, 0.9, 0.86, 0.3],
  ],
  [
    ["carreta", 0, 0.2, 0.7, 1],
    ["troncos", 0.4, -0.8, 0.5, 0.6],
  ],
  [["corral", 0, 0, 0.4, 1.15]],
  [
    ["arbol2", -0.5, -0.2, 0.5, 0.5],
    ["horno", 0.6, 0.3, 0.8, 0.6],
  ],
  [["frutales", 0, 0, 0.5, 1]],
];

// And behind a house: name, size and radius.
const BACKS = [
  ["arbol3", 0.34, 0.4],
  ["horno", 0.8, 0.5],
  ["huerta", 0.36, 0.7],
  ["arbol2", 0.42, 0.4],
  [],
  ["parral", 0.7, 0.8],
  ["arbol5", 0.42, 0.4],
];

/** How far the neighbourhood got: its houses, what is around them and the
 * streets that arrive there, as [x, z, x, z, half width] of the field. Nobody
 * builds where `taken` says so. */
export function grow(map, seed, crowd, stage, taken) {
  const { lots, edges, houses: all } = neighbourhood(map, seed),
    // Where water or stone leave less room, the last lots hold more people.
    fit = (n) =>
      Math.min(
        all,
        Math.round(n < 40 ? n : 40 + ((n - 40) * (all - 40)) / (MOST - 40)),
      ),
    [built, lived] = [fit(crowd.built), fit(crowd.lived)],
    open = new Set(),
    houses = [],
    things = [],
    trails = [];
  let roofs = 0;
  for (const l of lots) {
    if (taken?.(l)) continue;
    if (!l.yard) roofs++;
    if (roofs > built) break;
    for (const id of l.way) open.add(id);
    trails.push([...l.door, l.yard ? 0.2 : 0.34]);
    if (l.yard) {
      const list = YARDS[Math.floor(l.dice * YARDS.length)];
      for (const [name, du, dv, scale, r] of list) {
        const [x, z] = spot(l.u + du, l.v + dv);
        things.push({ name, x, z, scale, r, lot: l.after });
      }
      continue;
    }
    const n = houses.length,
      empty = n >= lived,
      name = kind(l, n, stage);
    houses.push({
      ...{ name, x: l.x, z: l.z, lot: l.after, home: true, empty },
      scale: l.r > 1.2 ? 1 : 0.9,
      // Neighbours squeeze between two walls.
      r: l.r * (l.r > 1.2 ? 1 : 0.82),
    });
    // Washing in the sun, or weeds at the door of whoever left.
    const beside = (name, du, dv, scale, r) => {
      const [x, z] = spot(l.u + du, l.v + dv);
      if (land(map, x, z, r))
        things.push({ name, x, z, scale, r, lot: l.after });
    };
    if (l.back) {
      const [name, scale, r] = BACKS[Math.floor(l.dice * 97) % BACKS.length];
      if (name) beside(name, (l.dice - 0.5) * 0.8, -1.95, scale, r);
    }
    if (empty) {
      beside("cortadera1", -0.7, 1.1, 0.45, 0.2);
      beside("mata3", 0.8, 1.15, 0.6, 0.2);
    } else if (l.order < 100 && n % 3 === 1)
      beside("ropa", 1.9, -1.6, 0.8, 0.5);
  }
  const streets = [...open].flatMap((id) => {
    const { line, w } = edges[id];
    return line.slice(1).map((p, i) => [...line[i], ...p, w]);
  });
  return {
    houses,
    things,
    streets: [...streets, ...trails],
    key: [open.size, trails.length].join("/"),
  };
}
