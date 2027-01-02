// The rivers that hold people back and the places where they can be crossed.
// Run it after tools/caminos.mjs:
//   node tools/pasos.mjs [folder for a picture and the list of doubts]
//
// It reads docs/celdas.json (how big the river of each cell is), the lines that
// the map draws and the roads, and writes reglas/rios.blood and src/pasos.js.
// A river runs through the cells, so each of its cells belongs to one of the
// banks and what is closed is the step between two of them.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { read } from "../src/lineas.js";
import { lines as roads, stops as postas } from "../src/postas.js";
import { HISTORY, RAISED, RIVERS, RIDGE } from "./pasos-historia.mjs";

const COLS = 228,
  ROWS = 248,
  WEST = -74.6,
  NORTH = -14.2,
  DLON = 0.125,
  DLAT = 0.11,
  ALL = COLS * ROWS;
/** Cells from one pass to the next, by size of the river. */
const EVERY = [0, 0, 10, 15, 20];
/** A pass with a name moves up to this far to find its river, and one that moves
 * more than NEAR is written down to be looked at. */
const SNAP = 5,
  NEAR = 2;
const [FORD, CANOE, BRIDGE, PASS] = [1, 2, 3, 4];

const X = (i) => i % COLS,
  Y = (i) => Math.floor(i / COLS),
  at = (x, y) => y * COLS + x,
  inside = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS,
  cellOf = ([lon, lat]) =>
    at(Math.floor((lon - WEST) / DLON), Math.floor((NORTH - lat) / DLAT)),
  place = (i) => [WEST + (X(i) + 0.5) * DLON, NORTH - (Y(i) + 0.5) * DLAT],
  apart = (a, b) => Math.max(Math.abs(X(a) - X(b)), Math.abs(Y(a) - Y(b)));
const STEPS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [-1, -1],
  [-1, 1],
  [1, -1],
];
const beside = Array.from({ length: ALL }, (_, i) =>
  STEPS.flatMap(([a, b]) =>
    inside(X(i) + a, Y(i) + b) ? [at(X(i) + a, Y(i) + b)] : [],
  ),
);
const around = (i) => beside[i];

// What there is -------------------------------------------------------------
const source = readFileSync("../reglas/country.blood", "utf8");
const list = (name) =>
  source
    .match(new RegExp(`${name}: \\[u8; \\d+\\] = \\[([^\\]]*)\\]`))[1]
    .match(/\d+(?=u8)/g)
    .map(Number);
const country = list("COUNTRY"),
  cityX = list("CITY_X"),
  cities = cityX.map((x, n) => at(x, list("CITY_Y")[n]));
const names = readFileSync("../servidor/src/mundo.ts", "utf8")
  .match(/CITY_NAMES = \[([^\]]*)\]/)[1]
  .match(/"[^"]+"/g)
  .map((n) => n.slice(1, -1));
const land = (i) => country[i] % 32 > 0,
  isRoad = (i) => country[i] >= 128,
  lived = (i) => land(i) && country[i] % 32 < 24;
const {
  agua,
  pasos: saddles,
  rio,
} = JSON.parse(readFileSync("../docs/celdas.json", "utf8"));
const bytes = readFileSync("public/caudillos/mapa/lineas-2/medio.bin");
const drawn = read(
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
).rivers.filter((r) => r.size >= 2);

/** Cells that a line of the map goes through. */
const threaded = new Uint8Array(ALL);
for (const { list: l } of drawn)
  for (let n = 2; n < l.length; n += 2)
    for (let t = 0; t <= 1; t += 0.05) {
      const x = Math.floor(l[n - 2] + (l[n] - l[n - 2]) * t),
        y = Math.floor(l[n - 1] + (l[n + 1] - l[n - 1]) * t);
      if (inside(x, y)) threaded[at(x, y)] = 1;
    }

/** The shortest way between two cells of a map of costs. */
function trace(from, to, cost) {
  const best = new Float64Array(ALL).fill(Infinity),
    back = new Int32Array(ALL).fill(-1),
    open = [[0, from]];
  best[from] = 0;
  while (open.length) {
    let k = 0;
    for (let n = 1; n < open.length; n++) if (open[n][0] < open[k][0]) k = n;
    const [d, i] = open.splice(k, 1)[0];
    if (i === to) break;
    if (d > best[i]) continue;
    for (const j of around(i)) {
      const c = d + cost(j) * Math.hypot(X(i) - X(j), Y(i) - Y(j));
      if (c < best[j]) {
        best[j] = c;
        back[j] = i;
        open.push([c, j]);
      }
    }
  }
  const way = [to];
  while (way[0] !== from) way.unshift(back[way[0]]);
  return way;
}
/** A river along some places that it goes by. */
const follow = (places, cost) =>
  places
    .slice(1)
    .flatMap((p, n) => trace(cellOf(places[n]), cellOf(p), cost).slice(n && 1));

// Rivers --------------------------------------------------------------------
const size = Uint8Array.from(rio, (v) => (v > 1 ? v : 0));
const wetness = (i) => (rio[i] > 0 || threaded[i] ? 1 : 7);
for (const places of RAISED)
  for (const i of follow(places, wetness)) size[i] = Math.max(size[i], 2);
const named = new Int16Array(ALL).fill(-1);
RIVERS.forEach(([, ...places], n) => {
  const way = follow(places, (i) => (size[i] ? 1 : wetness(i) * 3));
  for (const i of way) if (size[i] && named[i] < 0) named[i] = n;
});
const stem = named.slice();
// What nobody named takes the name of the river it touches.
for (let turn = 0; turn < 3; turn++)
  for (const [i, n] of [...named].entries())
    if (size[i] && n < 0) {
      const near = around(i).find((j) => named[j] >= 0);
      if (near !== undefined) named[i] = named[near];
    }

// Banks ---------------------------------------------------------------------
const river = (i) => size[i] > 0;
/** Cells on dry land next to one, without going between two of the river. */
const ashore = (i) =>
  around(i).filter((j) => {
    if (river(j) || !(land(j) || isRoad(j))) return false;
    const corner = X(i) !== X(j) && Y(i) !== Y(j);
    return !(corner && river(at(X(i), Y(j))) && river(at(X(j), Y(i))));
  });
/** Whether two cells of dry land are on the same bank, looking so far. */
function together(a, b, far = 4) {
  if (a === b) return true;
  const seen = new Set([a]),
    next = [a];
  for (const i of next)
    for (const j of ashore(i)) {
      if (j === b) return true;
      if (seen.has(j) || apart(a, j) > far) continue;
      seen.add(j);
      next.push(j);
    }
  return false;
}
/** How many times the line between two cells goes over a river of the map. */
function over(a, b) {
  const [ax, ay, bx, by] = [X(a) + 0.5, Y(a) + 0.5, X(b) + 0.5, Y(b) + 0.5];
  let times = 0;
  for (const { box, list: l, size: wide } of drawn) {
    if (wide < 3 && !(size[a] === 2 && rio[a] < 2)) continue;
    if (
      box[0] > Math.max(ax, bx) ||
      box[2] < Math.min(ax, bx) ||
      box[1] > Math.max(ay, by) ||
      box[3] < Math.min(ay, by)
    )
      continue;
    for (let n = 2; n < l.length; n += 2) {
      const [px, py, qx, qy] = [l[n - 2], l[n - 1], l[n], l[n + 1]];
      const side = (x, y, u, v, s, t) => (u - x) * (t - y) - (v - y) * (s - x);
      if (
        side(ax, ay, bx, by, px, py) > 0 !== side(ax, ay, bx, by, qx, qy) > 0 &&
        side(px, py, qx, qy, ax, ay) > 0 !== side(px, py, qx, qy, bx, by) > 0
      )
        times++;
    }
  }
  return times;
}
/** The cell of dry land where the bank of each cell of a river is. */
const root = new Int32Array(ALL).fill(-1);
for (let i = 0; i < ALL; i++) if (!river(i)) root[i] = i;

// A road along a river stays on its bank, and one that gets to the other side
// does it at one cell.
const crossings = [];
for (const [x0, y0, steps] of roads) {
  const way = [at(x0, y0)];
  for (const s of steps)
    way.push(way.at(-1) + (s % 3) - 1 + (Math.floor(s / 3) - 1) * COLS);
  for (let n = 0; n < way.length; n++) {
    if (!river(way[n])) {
      // Between two cells of the river, corner to corner.
      if (n && !river(way[n - 1]) && !ashore(way[n - 1]).includes(way[n]))
        crossings.push(at(X(way[n - 1]), Y(way[n])));
      continue;
    }
    let m = n;
    while (m + 1 < way.length && river(way[m + 1])) m++;
    const run = way.slice(n, m + 1),
      [from, to] = [way[n - 1], way[m + 1]];
    const ends = [from, to].filter((i) => i !== undefined);
    if (ends.length < 2 || together(from, to, run.length + 5)) {
      for (const i of run) if (root[i] < 0 && ends.length) root[i] = ends[0];
    } else {
      const middle =
        run.find((i) => crossings.includes(i)) ??
        run[Math.floor(run.length / 2)];
      const k = run.indexOf(middle);
      run.forEach((i, j) => {
        if (root[i] < 0) root[i] = j < k ? from : j > k ? to : -1;
      });
      if (!crossings.includes(middle)) crossings.push(middle);
    }
    n = m;
  }
}
// Towns of the history are on one bank too, the one that the map draws.
const held = (i) =>
  ashore(i).sort((a, b) => over(i, a) - over(i, b) || a - b)[0];
const parent = new Int32Array(ALL).fill(-1);
for (let i = 0; i < ALL; i++)
  if (river(i) && root[i] < 0) root[i] = held(i) ?? -1;
for (let some = true; some;) {
  some = false;
  for (let i = 0; i < ALL; i++) {
    if (root[i] >= 0) continue;
    const near = around(i).find((j) => root[j] >= 0);
    if (near === undefined) continue;
    root[i] = root[near];
    parent[i] = near;
    some = true;
  }
}

// What is closed ------------------------------------------------------------
/** West of the ridge of the Andes. */
const crest = (y) => {
  const n = RIDGE.findIndex(([, b]) => b >= y);
  if (n < 1) return RIDGE[Math.max(0, n < 0 ? RIDGE.length - 1 : 0)][0];
  const [[a, b], [c, d]] = [RIDGE[n - 1], RIDGE[n]];
  return a + ((c - a) * (y - b)) / (d - b);
};
const west = (i) => {
  const p = country[i] % 32;
  return (p >= 21 && p <= 23) || (p === 31 && Y(i) > 200 && X(i) < crest(Y(i)));
};
/** 0 open, 1 a river, 2 the ridge. */
const memo = new Int8Array(ALL * 4).fill(-1);
function closed(a, b) {
  if (a > b) return closed(b, a);
  // To the east, or one of the three below.
  const key = a * 4 + (b - a === 1 ? 0 : b - a - COLS + 2);
  if (memo[key] < 0) memo[key] = land(a) && land(b) ? judge(a, b) : 0;
  return memo[key];
}
function judge(a, b) {
  if (west(a) !== west(b)) return 2;
  if (!(river(a) || river(b)))
    return ashore(a).includes(b) || together(a, b) ? 0 : 1;
  if (parent[a] === b || parent[b] === a) return 0;
  if (root[a] < 0 || root[b] < 0) return 0;
  return together(root[a], root[b]) ? 0 : 1;
}

// Passes --------------------------------------------------------------------
const passes = new Map(),
  doubts = [];
/** Banks that a pass on a cell would join. */
const joins = (i, kind) => around(i).filter((j) => closed(i, j) === kind);
function add(i, kind, name, river, more = {}) {
  if (kind !== BRIDGE && joins(i, kind === PASS ? 1 : 2).length)
    throw new Error(`${place(i)} is both on a river and on the ridge`);
  passes.set(i, { kind, name, river, ...more });
}
const nearest = (i, far, fits) => {
  let best = -1,
    least = Infinity;
  for (let y = Y(i) - far; y <= Y(i) + far; y++)
    for (let x = X(i) - far; x <= X(i) + far; x++) {
      if (!inside(x, y) || !fits(at(x, y))) continue;
      const d = Math.hypot(x - X(i), y - Y(i));
      if (d < least) [best, least] = [at(x, y), d];
    }
  return { best, least };
};
for (const { kind, name, on, sure = true, where } of HISTORY) {
  const from = cellOf(where);
  if (kind === BRIDGE || on === "el Plata") {
    // Over a stream that anybody crosses, or where there is only the road: a
    // name and a drawing on it.
    const { best } = nearest(
      from,
      2,
      (i) => isRoad(i) && !passes.has(i) && land(i) === (kind === BRIDGE),
    );
    if (best >= 0) add(best, kind, name, on);
    continue;
  }
  const type = kind === PASS ? 2 : 1;
  const fits = (i) =>
    !passes.has(i) &&
    land(i) &&
    joins(i, type).length > 0 &&
    (type === 2 || (river(i) && RIVERS[named[i]]?.[0] === on));
  // The road that already goes over there is where they crossed.
  const road = nearest(
    from,
    3,
    (i) => fits(i) && (type === 2 ? isRoad(i) : crossings.includes(i)),
  );
  const any = nearest(from, SNAP, fits);
  // Unless it is already another one, or the river is much closer elsewhere.
  const { best, least } =
    road.best >= 0 && road.least < any.least + 2.5 ? road : any;
  if (best < 0) {
    const other = nearest(from, 3, (i) => passes.has(i));
    doubts.push([
      name,
      other.best >= 0
        ? `queda en el mismo lugar que ${passes.get(other.best).name}`
        : "no hay cerca un río que frene: es un arroyo y se cruza por cualquier lado",
    ]);
    continue;
  }
  add(best, kind, name, on, { old: true });
  if (!sure || least > NEAR)
    doubts.push([
      name,
      `${sure ? "" : "la investigación ya lo daba por dudoso; "}quedó a ${Math.round(least * 12)} km de donde decía`,
    ]);
}
const kindFor = (i) => (size[i] > 2 ? CANOE : FORD);
/** Every step of every road, as pairs of cells. */
const strides = roads.flatMap(([x0, y0, steps]) => {
  let i = at(x0, y0);
  return [...steps].map((s) => {
    const from = i;
    i += (s % 3) - 1 + (Math.floor(s / 3) - 1) * COLS;
    return [from, i];
  });
});
// A road that still stops somewhere gets a pass there.
const mend = () => {
  for (const [i, j] of strides) {
    const turn = around(i).some((k) => passes.has(k) && around(k).includes(j));
    if (!closed(i, j) || opens(i, j) || turn) continue;
    const ridge = closed(i, j) === 2;
    const k = ridge || river(i) ? i : river(j) ? j : at(X(i), Y(j));
    add(k, ridge ? PASS : kindFor(k), "", "");
  }
};
for (const i of crossings)
  if (![...passes.keys()].some((j) => j === i) && joins(i, 1).length)
    add(i, kindFor(i), "", "");
mend();

/** Water between an island and the mainland. */
const shallow = new Set(),
  islands = [];
/** Cells of each bank that are joined once every pass is open, or all but one. */
function parts(shut = -1) {
  const mark = new Int32Array(ALL).fill(-1),
    all = [];
  const sea = (i) => !land(i) && !isRoad(i) && !shallow.has(i);
  for (let s = 0; s < ALL; s++) {
    if (mark[s] >= 0 || !land(s)) continue;
    const queue = [s];
    mark[s] = all.length;
    for (const i of queue)
      for (const j of around(i)) {
        if (mark[j] >= 0 || sea(j)) continue;
        if (closed(i, j) && !opens(i, j, shut)) continue;
        mark[j] = all.length;
        queue.push(j);
      }
    all.push(queue);
  }
  return { all, mark };
}
function opens(i, j, shut) {
  const kind = closed(i, j);
  return [i, j].some((k) => {
    if (k === shut) return false;
    const p = passes.get(k);
    return p && (p.kind === PASS ? kind === 2 : kind === 1);
  });
}
/** How good a cell is: narrow, near people, and away from the open water. */
const worth = new Float64Array(ALL);
{
  const far = new Float64Array(ALL).fill(Infinity),
    queue = [...cities, ...postas.map(([x, y]) => at(x, y))];
  for (const i of queue) far[i] = 0;
  for (const i of queue)
    for (const j of around(i))
      if (far[j] === Infinity) {
        far[j] = far[i] + 1;
        queue.push(j);
      }
  for (let i = 0; i < ALL; i++)
    worth[i] =
      -Math.min(12, far[i]) * 0.5 -
      agua[i] * 0.06 -
      size[i] +
      (lived(i) ? 4 : 0) +
      (isRoad(i) ? 2 : 0) +
      ((i * 7919) % 97) * 0.001;
}
// Nobody may be left alone: every piece of land gets a way out, and another one
// for when somebody closes the first, far enough to be out of its sight.
function escape(shut) {
  const { all, mark } = parts(shut);
  if (all.length < 2) return false;
  const few = all.reduce((a, b) => (a.length <= b.length ? a : b));
  const id = mark[few[0]];
  const edge = few
    .flatMap((i) =>
      around(i)
        .filter((j) => closed(i, j))
        .map((j) => [i, j]),
    )
    .filter(([, j]) => land(j) && mark[j] !== id)
    .filter((e) => shut === undefined || !e.includes(shut))
    .map((e) => [
      e,
      worth[e[0]] +
        worth[e[1]] +
        (shut === undefined
          ? 0
          : 9 * Math.min(5, ...e.map((i) => apart(i, shut)))),
    ])
    .sort((a, b) => b[1] - a[1])
    .map(([e]) => e);
  if (!edge.length && shut !== undefined) return false;
  if (!edge.length) {
    // An island: somebody always rows over to the closest shore.
    const way = [few[0]].flatMap((i) => {
      const { best } = nearest(
        i,
        40,
        (j) => land(j) && mark[j] >= 0 && mark[j] !== id,
      );
      return trace(i, best, (j) => (land(j) ? 1 : 1.5));
    });
    for (const i of way) if (!land(i)) shallow.add(i);
    islands.push(few.length);
    return true;
  }
  const [a, b] = edge[0];
  const i = river(a) ? a : b;
  add(i, closed(a, b) === 2 ? PASS : kindFor(i), "", "", {
    needed: few.length,
  });
  return true;
}
while (escape());
/** Cells of the same river up to so far. */
function along(i, far) {
  const seen = new Map([[i, 0]]),
    queue = [i];
  for (const a of queue) {
    if (seen.get(a) >= far) continue;
    for (const b of around(a))
      if (river(b) && !seen.has(b)) {
        seen.set(b, seen.get(a) + 1);
        queue.push(b);
      }
  }
  return seen;
}
const order = Array.from({ length: ALL }, (_, i) => i)
  .filter((i) => river(i) && land(i) && !passes.has(i) && joins(i, 1).length)
  .sort((a, b) => worth[b] - worth[a]);
for (const i of order) {
  const least = Math.round(EVERY[size[i]] * 0.72);
  // Those of a river that ends in this one count for less.
  const near = [...along(i, least - 1)].some(
    ([j, far]) =>
      passes.has(j) &&
      (stem[j] === stem[i] || stem[i] < 0 || far < Math.min(6, least)),
  );
  if (near) continue;
  add(i, kindFor(i), "", "");
}

for (const i of passes.keys()) while (escape(i));

// Names ---------------------------------------------------------------------
const ORDINAL =
  "Primer Segundo Tercer Cuarto Quinto Sexto Séptimo Octavo Noveno Décimo Undécimo Duodécimo Decimotercer Decimocuarto Decimoquinto Decimosexto Decimoséptimo Decimoctavo Decimonoveno Vigésimo".split(
    " ",
  );
/** The closest place with a name, for the rivers that have none here. */
const places = [
  ...cities.map((i, n) => [i, names[n]]),
  ...postas.map(([x, y, , name]) => [
    at(x, y),
    name.replace(/^Posta/, "la posta"),
  ]),
];
const close = (i) =>
  places.reduce((a, b) => (apart(a[0], i) <= apart(b[0], i) ? a : b))[1];
const unnamed = new Map();
for (const [i, p] of passes) {
  const of = named[i] >= 0 ? RIVERS[named[i]] : undefined;
  if (!p.river) p.river = of?.[0] ?? "";
  if (p.name) continue;
  // A posta at the water is known by its name.
  const house = postas.find(([x, y]) => at(x, y) === i)?.[3];
  if (house) {
    p.name = house.replace(/^Posta/, p.kind === FORD ? "Vado" : "Paso");
    continue;
  }
  const key = `${p.kind}:${p.river || `cerca de ${close(i)}`}`;
  unnamed.set(key, [...(unnamed.get(key) ?? []), i]);
}
for (const cells of unnamed.values()) {
  const { kind, river: on } = passes.get(cells[0]);
  const what = { [FORD]: "vado", [CANOE]: "paso", [PASS]: "portezuelo" }[kind];
  const n = RIVERS.findIndex(([name]) => name === on);
  // Counted from the source to the mouth.
  const way = n >= 0 ? RIVERS[n].slice(1).map(cellOf) : [];
  const share = (i) => {
    let best = 0,
      least = Infinity;
    for (let k = 1; k < way.length; k++) {
      const [a, b] = [way[k - 1], way[k]];
      const [dx, dy] = [X(b) - X(a), Y(b) - Y(a)];
      const t = Math.min(
        1,
        Math.max(
          0,
          ((X(i) - X(a)) * dx + (Y(i) - Y(a)) * dy) / (dx * dx + dy * dy || 1),
        ),
      );
      const d = Math.hypot(X(a) + dx * t - X(i), Y(a) + dy * t - Y(i));
      if (d < least) [best, least] = [k + t, d];
    }
    return best;
  };
  cells.sort((a, b) => share(a) - share(b) || a - b);
  cells.forEach((i, k) => {
    const p = passes.get(i);
    const first = what[0].toUpperCase() + what.slice(1);
    const tail = on
      ? ` ${on.replace(/^(el|la) /, (w) => (w === "el " ? "del " : "de la "))}`
      : ` cerca de ${close(i)}`;
    p.name =
      cells.length === 1
        ? first + tail
        : k < ORDINAL.length
          ? `${ORDINAL[k]} ${what}${tail}`
          : `${first} ${k + 1}${tail}`;
  });
}

// What is written -----------------------------------------------------------
// Four of the eight steps, as the others are the same ones from the next cell.
const HALF = [
  [1, 0, 1],
  [-1, 1, 2],
  [0, 1, 4],
  [1, 1, 8],
];
const table = Array.from({ length: ALL }, (_, i) => {
  let v = (passes.get(i)?.kind ?? 0) * 32 + (shallow.has(i) ? 16 : 0);
  for (const [a, b, bit] of HALF) {
    if (!inside(X(i) + a, Y(i) + b)) continue;
    const j = at(X(i) + a, Y(i) + b);
    if (closed(i, j)) v += bit;
  }
  return v;
});
const rows = Array.from(
  { length: ROWS },
  (_, r) =>
    "    " +
    table
      .slice(r * COLS, r * COLS + COLS)
      .map((v) => v + "u8")
      .join(","),
).join(",\n");
writeFileSync(
  "../reglas/rios.blood",
  `/// Where rivers and the ridge of the Andes hold people back, one byte per cell.
/// Low four bits: the step to the east, southwest, south or southeast goes over
/// one. The next one is water that reaches an island, and the last three a pass on
/// the cell: 1 ford, 2 canoes, 3 bridge, 4 mountain pass. Written by tools/pasos.mjs. Do not edit by hand.
namespace dominios

const PASSES: u64 = ${passes.size}
const RIVERS: [u8; ${ALL}] = [
${rows}
]
`,
);
const sorted = [...passes].sort(([a], [b]) => a - b);
writeFileSync(
  "src/pasos.js",
  `// Where the rivers and the Andes are crossed, written by tools/pasos.mjs. Do not
// edit by hand.
/** Column, row, kind (1 ford, 2 canoes, 3 bridge, 4 mountain pass), name and
 * river. */
export const passes = [
${sorted.map(([i, { kind, name, river: on }]) => "  " + JSON.stringify([X(i), Y(i), kind, name, on])).join(",\n")},
];
`,
);
const count = (fits) => sorted.filter(([i, p]) => fits(p, i)).length;
console.log(
  `${passes.size} pasos: ${[2, 3, 4].map((s) => `${count((p, i) => size[i] === s && p.kind < 3)} en ríos de clase ${s}`).join(", ")}, ${count((p, i) => !(size[i] > 1) && p.kind < 3)} en la celda de al lado, ${count((p) => p.kind === BRIDGE)} puentes y ${count((p) => p.kind === PASS)} de montaña. ${count((p) => p.old)} con nombre de la historia, ${count((p) => p.needed)} para que nadie quede encerrado, ${crossings.length} cruces de caminos. ${parts().all.length} parte(s) de tierra, ${islands.length} isla(s).`,
);
const folder = process.argv[2];
if (folder) {
  mkdirSync(folder, { recursive: true });
  writeFileSync(
    `${folder}/dudosos.txt`,
    doubts.map((d) => d.join(": ")).join("\n"),
  );
  const K = 12;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${COLS * K} ${ROWS * K}"><rect width="100%" height="100%" fill="#9aa"/>`;
  for (let i = 0; i < ALL; i++) {
    if (land(i))
      svg += `<rect x="${X(i) * K}" y="${Y(i) * K}" width="${K}" height="${K}" fill="${["#fff", "", "#cdf", "#9bf", "#69f"][size[i]] || "#fff"}"/>`;
    if (isRoad(i))
      svg += `<rect x="${X(i) * K + 4}" y="${Y(i) * K + 4}" width="4" height="4" fill="#a40"/>`;
  }
  for (let i = 0; i < ALL; i++)
    for (const [a, b] of HALF.filter(([a, b]) => !(a && b))) {
      if (!inside(X(i) + a, Y(i) + b) || !closed(i, at(X(i) + a, Y(i) + b)))
        continue;
      const [x, y] = [(X(i) + a) * K, (Y(i) + b) * K];
      svg += `<path stroke="${closed(i, at(X(i) + a, Y(i) + b)) === 2 ? "#a0a" : "#024"}" stroke-width="3" d="M${x} ${y}${a ? `v${K}` : `h${K}`}"/>`;
    }
  for (const [i, p] of passes)
    svg += `<circle cx="${(X(i) + 0.5) * K}" cy="${(Y(i) + 0.5) * K}" r="6" fill="${p.old ? "#d00" : p.needed ? "#fa0" : "#0a0"}"/>${p.old ? `<text x="${X(i) * K + 14}" y="${Y(i) * K + 10}" font-size="12">${p.name}</text>` : ""}`;
  writeFileSync(`${folder}/pasos.svg`, svg + "</svg>");
}
