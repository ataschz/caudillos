// The plan of a settlement: streets, plaza, lots and the works out in the
// country. Only for looks. reglas/batalla.blood holds the places of the ten
// buildings and tests/plano.test.js checks that both agree. What is in each
// number is in reglas/lugares.js: whatever is added there needs its site here.
import { lotAt, OUTER, PLACES, workAt, ZONES } from "../../reglas/lugares.js";
import { STALLS } from "../../reglas/negocios.js";
import { stageOf } from "../../reglas/tamanos.js";
import { land, shore } from "./shore.js";

/** How much the streets are turned, in radians. They were at 0.3 until the
 * town was put straight with its ditch. The renders of the buildings have the
 * same turn: see art/blender/README.md. */
export const TURN = Number(
  import.meta.env?.VITE_GIRO ?? globalThis.process?.env?.VITE_GIRO ?? 0,
);
/** With the streets straight the north of the town goes further, so the establo
 * comes a little closer and the ditch gives way: see src/zanja.js. */
export const STRAIGHT = TURN < 0.2;
const NEAR = STRAIGHT ? 1.4 : 0;
/** And to the south the smithy would touch the stakes. */
export const UP = STRAIGHT ? 1.1 : 0;
const COS = Math.cos(TURN),
  SIN = Math.sin(TURN);
/** From the askew grid of streets to the field. The comandancia is (0, 0). */
export const spot = (u, v) => [COS * u + SIN * v - 13, -SIN * u + COS * v + 14];
/** And back, from the field to that grid. */
export const plot = (x, z) => [
  COS * (x + 13) - SIN * (z - 14),
  SIN * (x + 13) + COS * (z - 14),
];

/** Where the craft of the land stands, in the grid of the streets. */
export const WORKSHOP = [-18.6, 16.2];
// Where each place is, in the order of the world. Those that belong to nobody
// yet are null, and nobody sees them.
export const SITES = [
  [-13, 14],
  [-27.9, -20.8],
  [-12.9, -19.2],
  // The mill of a mine does not stand at the gate, nor behind the stakes.
  [-13.9, STRAIGHT ? -8.8 : -8],
  [-27, -7.8],
  spot(5.7, -4.5),
  spot(-6.4, -4.4),
  spot(-12.1, -0.5),
  spot(4.9, 2.7),
  spot(0.6, 11.4),
  // Six more out in the country. What each one is depends on the land. All of
  // them stand like the black squares of a board, so that none hides another.
  [-20.4, -14],
  [-20.4, -27.6],
  [-9.4, -27.8],
  [-34.9, -27.6],
  [-35, -14],
  [-34.9, -2],
  // The posta, below the plaza and the last houses, with room for its horses.
  spot(-6.9, 14.4),
  // The smithy, below the market, away from the straw of the roofs.
  spot(1.9, 16.3 - UP),
  // The hospital, between the posta and the smithy, with nothing before it.
  spot(-2, 15.2),
  // The park of artillery, on the other side of the barracks.
  spot(-17.7, 5.4),
  // The outskirts, to the east: a wood, a plain and a hill. Armies come from
  // that side, but a battle knows nothing about these works, nor draws them.
  [10.6, -27.6],
  [22.8, -27.6],
  [10.6, -10.6],
  [16.7, -19.2],
  [22.8, -10.6],
  [35, -27.6],
  [28.9, -19.2],
  [35, -10.6],
  // The shops, where nothing taller hides them: behind the barracks, the
  // comandancia and the galpón, and on the way to the country.
  spot(-12.2, -4.8),
  spot(-0.9, -9.2),
  // Not so near the river, which would not leave room for it.
  spot(STRAIGHT ? 5.7 : 6.4, -9.2),
  spot(-12.2, -9.5),
  // The establo, by the way to the country.
  spot(-6.9, -16 + NEAR),
  // The ditch and the palisade go around it all. One asks about them by the
  // gate of the way to the country.
  [-17.4, -2.1],
  // The craft of the land, where carts come in from the country.
  spot(...WORKSHOP),
  // Three more shops, for a great mercado: on both sides of the comandancia and
  // past the mercado.
  spot(-6.5, -0.1),
  spot(5.4, -0.8),
  spot(5.4, 11.6),
];
/** Where something of the town goes with the streets as they are now, from
 * where the rules put it, which is where it was with the old turn. A battle
 * still finds it there; only the town in peace is drawn turned. */
export const moved = (x, z) => {
  const [c, s] = [Math.cos(0.3), Math.sin(0.3)];
  return spot(c * (x + 13) - s * (z - 14), s * (x + 13) + c * (z - 14));
};
// The houses and the watchtowers of reglas/batalla.blood, one for every two
// levels, in the grid of the streets: where the town in peace shows them.
// tests/vista.test.js checks that both agree.
export const HOMES = [
  [-6.4, -4.4],
  [-0.6, -4.7],
  [-6.4, -9.2],
  [-6.4, 11.2],
  [-12.19, 11],
];
export const LOOKOUTS = [
  [4.9, 2.7],
  [-9.4, -7],
  [-2.9, 10.8],
  [-20.6, 2.6],
  [2.1, -9.29],
];
const POSTA = 16;
/** The place of the smithy, which came after it. */
export const FORGE = 17;
/** And the one of the hospital. */
export const HOSPITAL = 18;
/** The place of the park of artillery. */
export const PARK = 19;
/** The establo, where the town ends and the way to the country begins. */
export const STABLE = 32;
/** The ditch and the palisade: see src/zanja.js. */
export const MOAT = 33;
/** The craft of the land: see src/generos.js. */
export const CRAFT = 34;
/** The numbers of the places that there are. */
export const PLACED = SITES.flatMap((at, n) => (at ? [n] : []));
export const FIRST_LAND = [0, 1, 2, 3, 4, 4, 1, 1, 0, 4, 0, 2, 3, 2];
/** What is built in a place, with the numbers of the works. */
export const workOf = (n, land = FIRST_LAND) => workAt(n, land);
/** Works that give some good, all of them out in the country. */
const YIELDING = new Set([1, 2, 3, 4, 10]);
export const FIELDS = PLACED.filter((n) => {
  const p = PLACES[n];
  return p && ("lot" in p || YIELDING.has(p.work));
});
/** Those to the east, which open as the comandancia grows. */
export const EAST = OUTER;
/** Number of the zone of the outskirts where a place is, or -1. */
export const zoneOf = (n) => ZONES.findIndex((z) => z.includes(lotAt(n)));
/** What the camera has to fit to see the country of each side: x, z, x, z. */
export const COUNTRY = [
  [-39.5, -33.5, -5, 0.5],
  [6, -33.5, 39.5, -5],
];
/** Where the animals go when the houses arrive. Nobody builds there. */
export const COMMONS = [
  [36.2, -5.8, 2.6],
  [-35, 27.4, 3],
];

export const stages = [
  "Asentamiento",
  "Pueblo",
  "Villa",
  "Ciudad",
  "Metrópoli",
];
const total = (levels) => levels.reduce((a, b) => a + b, 0);
/** The outer works bring goods, not rank. */
export const stage = (levels) => stageOf(total(levels.slice(0, 10)));

// Streets as [u1, v1, u2, v2, half width, first stage].
const STREETS = [
  [-9.4, 2.5, 4.6, 2.5, 0.75, 0],
  [-3.6, -11.6, -3.6, 8.6, 0.65, 0],
  [-15, 2.5, -9.4, 2.5, 0.65, 1],
  [-9.4, 8.6, 4.4, 8.6, 0.7, 1],
  [-9.4, -11.6, -9.4, 13, 0.6, 1],
  [-9.4, -2.6, 3.4, -2.6, 0.55, 1],
  [-9.4, -7, 7.4, -7, 0.6, 2],
  [-15, -2.6, -9.4, -2.6, 0.55, 2],
  [-15, -11.6, -15, 13, 0.6, 2],
  [-20.4, 2.5, -15, 2.5, 0.6, 2],
  [-15, 8.6, -9.4, 8.6, 0.6, 2],
  [-9.4, 13.4, 3.4, 13.4, 0.6, 2],
  [-20.4, -7, -9.4, -7, 0.6, 3],
  [-20.4, -11.8, 7, -11.8, 0.6, 3],
  [-25.6, 2.5, -20.4, 2.5, 0.55, 3],
  [-20.4, -11.6, -20.4, 9, 0.6, 3],
  [-20.4, 8.2, -15, 8.2, 0.55, 3],
  [-25.4, 7.8, -20.4, 7.8, 0.5, 4],
];
// The road to the country grows like a tree: each stretch leaves from another
// one, or from the edge of town, and only those that lead to a work are open.
const GATE = spot(-3.6, -11.6);
// The way to the outskirts goes where water and stone let it: by the bridge, by
// the pass of the sierra or around the lagoon.
const EASTWARD = [
  {
    bank: ["east", [-4.4, -14], 0.6],
    ford: ["bank", [5, -14], 0.6],
  },
  {
    bank: ["east", [-4.4, -13.6], 0.6],
    ford: ["bank", [5, -15.4], 0.6],
  },
  {
    bank: ["east", [-7, -16.2], 0.6],
    ford: ["bank", [6.4, -16.2], 0.6],
  },
  {
    bank: ["fork", [-12.4, -3.2], 0.6],
    turn: ["bank", [0.4, -3], 0.6],
    bow: ["turn", [4.8, -7.4], 0.6],
    ford: ["bow", [5.6, -14.6], 0.6],
  },
];
const TRUNK = {
  gate: [null, GATE],
  // With the streets straight, the way goes through the ditch before it bends.
  ...(STRAIGHT && { mouth: ["gate", [GATE[0], -4.4], 0.7] }),
  fork: [STRAIGHT ? "mouth" : "gate", [-20.6, -4.4], 0.75],
  cross: ["fork", [-20.5, -8.4], 0.75],
  // Around the work in the middle, to both sides.
  left: ["cross", [-24, -10.7], 0.6],
  west: ["left", [-27.6, -14.2], 0.6],
  corner: ["cross", [-16.4, -10.7], 0.6],
  east: ["corner", [-13, -13.4], 0.6],
  south: ["west", [-24.2, -17.6], 0.55],
  low: ["south", [-20.4, -20.8], 0.55],
  bend: ["low", [-16.6, -23.6], 0.5],
  hill: ["west", [-31.4, -17.6], 0.5],
  ridge: ["hill", [-34.6, -21.2], 0.5],
  pass: ["fork", [-27.4, -2.6], 0.5],
  // One end for each place.
  1: ["west", [-27.4, -18.6], 0.5],
  2: ["east", [-12.9, -16.9], 0.5],
  3: ["fork", [-15.6, -6.2], 0.5],
  4: ["pass", [-27, -4.8], 0.5],
  10: ["cross", [-20.2, -11.8], 0.5],
  11: ["low", [-20.2, -25.4], 0.5],
  12: ["bend", [-11, -26], 0.5],
  13: ["ridge", [-34.4, -25.2], 0.5],
  14: ["west", [-33.6, -12.6], 0.5],
  15: ["pass", [-33.8, -1.2], 0.5],
  // Along the outskirts, between the rows.
  first: ["ford", [9.8, -15.4], 0.6],
  second: ["first", [13.8, -14.6], 0.6],
  third: ["second", [19.8, -14.6], 0.6],
  fourth: ["third", [25.8, -14.6], 0.55],
  fifth: ["fourth", [32, -14.6], 0.5],
  gap: ["third", [22.8, -18.4], 0.5],
  end: ["fifth", [35, -18.4], 0.5],
  20: ["first", [10.6, -25.2], 0.5],
  21: ["gap", [22.8, -25.2], 0.5],
  22: ["second", [12.2, -10.4], 0.5],
  23: ["third", [18, -16.9], 0.5],
  24: ["third", [21.2, -10.4], 0.5],
  25: ["end", [35, -25.2], 0.5],
  26: ["fourth", [28.6, -17.2], 0.5],
  27: ["fifth", [33.4, -10.4], 0.5],
};
const ROADS = EASTWARD.map((way) => ({ ...TRUNK, ...way }));
/** Every street and every road there may be, for whoever looks for a lot. */
export const streetway = () => STREETS;
export const roadway = (map = 1) =>
  Object.values(ROADS[map])
    .filter(([from]) => from)
    .map(([from, to, w]) => [...ROADS[map][from][1], ...to, w]);
const reach = (places, map) => {
  const open = new Set(),
    roads = ROADS[map];
  for (let at of places)
    for (; roads[at][0] && !open.has(String(at)); at = roads[at][0])
      open.add(String(at));
  return [...open].map((at) => {
    const [from, to, w] = roads[at];
    return [...roads[from][1], ...to, w];
  });
};
// Bare ground around the men of each kind of work: places and radius.
const YARDS = {
  1: [
    [0.9, 0.2, 1.5],
    [-1.4, 2.6, 1.2], // the ploughed land
  ],
  2: [[0, 0.4, 3]],
  3: [[0, 0.8, 3]],
  4: [[0, 0.8, 3]],
  10: [[0.8, 0.4, 1.9]],
};
const segment = (x, y, a, b, c, d) => {
  const dx = c - a,
    dy = d - b,
    t = Math.max(
      0,
      Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1)),
    );
  const u = x - a - dx * t,
    v = y - b - dy * t;
  return Math.sqrt(u * u + v * v); // three times as fast as hypot
};
const box = (x, y, w, h) =>
  Math.hypot(Math.max(Math.abs(x) - w, 0), Math.max(Math.abs(y) - h, 0)) +
  Math.min(Math.max(Math.abs(x) - w, Math.abs(y) - h), 0);

// Ground is asked about thousands of times, so each patch of the field knows
// which shapes come close to it. Beyond that, it is only "far".
const PATCH = 2,
  FAR = 3;
/** Distance to trodden ground: below zero inside a street, a yard or a work.
 * `more` are the streets of the neighbours, from src/barrio.js, and `map` tells
 * the way that the roads take to the east. */
export function paths(levels, side = 1, lots = FIRST_LAND, more = [], map = 1) {
  const s = stage(levels),
    fields = FIELDS.filter((n) => levels[n]),
    shapes = [];
  const line = (a, b, c, e, w) =>
    shapes.push((x, z) => segment(x, z, a, b, c, e) - w);
  const round = (a, b, r) =>
    shapes.push((x, z) => Math.hypot(x - a, z - b) - r);
  const yard = (a, b, w, h) =>
    shapes.push((x, z) => {
      const [u, v] = plot(x, z);
      return box(u - a, v - b, w, h);
    });
  round(...spot(0, 0), 2.4);
  yard(0.3, 5.5, 3.6, 2.4);
  if (levels[7]) yard(-12.1, 5, 2.6, 1.6);
  if (levels[POSTA]) yard(-10, 14.9, 5.6, 1.5);
  if (levels[STABLE]) yard(-7.2, -16.1 + NEAR, 2.9, 1.7);
  if (levels[FORGE]) yard(1.9, 16.6 - UP, 2.3, 1.7);
  if (levels[HOSPITAL]) yard(-2, 15.9, 2.1, 1.3);
  if (levels[PARK]) yard(-17.7, 5.7, 2.2, 1.9);
  if (levels[CRAFT]) yard(WORKSHOP[0], WORKSHOP[1] + 0.3, 1.9, 1.4);
  for (const n of STALLS)
    if (levels[n]) {
      const [u, v] = plot(...SITES[n]);
      yard(u, v + 0.5, 1.9, 1.5);
    }
  for (const [a, b, c, e, w, first] of STREETS)
    if (first <= s) line(...spot(a, b), ...spot(c, e), w);
  for (const road of reach(fields, map)) line(...road);
  for (const street of more) line(...street);
  for (const n of fields)
    for (const [u, v, r] of YARDS[workOf(n, lots)])
      round(...beside(n, u, v), r);
  const patches = new Map();
  const patch = (x, z) => {
    const [i, j] = [Math.floor(x / PATCH), Math.floor(z / PATCH)],
      key = i * 4096 + j;
    let near = patches.get(key);
    if (!near) {
      const [a, b] = [(i + 0.5) * PATCH, (j + 0.5) * PATCH];
      near = shapes.filter((d) => d(a, b) < FAR + PATCH);
      patches.set(key, near);
    }
    return near;
  };
  return (x, z) => {
    x *= side;
    z *= side;
    let d = FAR;
    for (const shape of patch(x, z)) d = Math.min(d, shape(x, z));
    return d * 1.05;
  };
}

// Works grow with their level: name, place around the centre, first level,
// size and, for what something better replaces, the last level. Ten of them share the country, so none goes beyond some four paces.
const WORKSHOPS = {
  1: [
    // A rancho and its crops, then water for them, then a farmhouse with tiles.
    ["granja", -1.9, -0.7, 1, 0.85],
    ["casa", 2.6, -2.3, 1, 0.85, 6],
    ["huerta", 3, 1, 2, 0.75],
    ["surcos", -1.4, 2.6, 3, 0.7],
    ["parva", 0.3, -2.6, 4, 0.7, 7],
    ["maiz", 1.1, -4.5, 5, 0.7, 7],
    ["noria", -4.6, 0.7, 6, 0.75, 9],
    ["casco", 2.6, -2.3, 7, 0.72],
    ["frutales", 1.4, 4.2, 7, 0.65],
    ["granero", -2.1, -3.9, 8, 0.75],
    ["cosecha", -2.6, 5, 9, 0.7, 9],
    ["molino", -4.6, -2.2, 10, 0.9],
  ],
  2: [
    ["arbol2", -3.6, -3, 1, 0.8],
    ["arbol1", -1.2, -3.9, 1, 0.75],
    ["arbol4", 1.4, -3.7, 1, 0.8, 6],
    ["arbol2", 3.7, -2.6, 1, 0.7, 6],
    // A camp of woodcutters, then a high saw under straw, then a tiled shed.
    ["troncos", -2.9, -0.4, 1, 0.45, 3],
    ["tocones", 1.9, -1.5, 1, 0.65, 4],
    ["lena", 3.2, -0.7, 2, 0.6],
    ["tablas", 2.9, 1.2, 3, 0.6, 8],
    ["troncos", -2.9, -0.4, 4, 0.75],
    ["cobertizo", 0.6, -2, 5, 0.7, 6],
    ["troncos", -2.8, 1.6, 6, 0.8],
    ["aserradero", 0.6, -2.2, 7, 0.72],
    ["tablones", 3, 1.5, 9, 0.62],
    ["carretada", -2.6, 3.7, 10, 0.62],
  ],
  3: [
    // An open cut with a shaft, then a mouth of timber, then the great mine.
    // The rest stays in front of it, away from what the neighbours have.
    ["cata", 0, -1.3, 1, 0.7, 3],
    ["torno", 2.9, 1.5, 2, 0.83, 9],
    ["mineral", -2.2, 1, 3, 0.8],
    ["bocamina", 0, -1.3, 4, 0.9, 6],
    ["cobertizo", -3.7, -0.9, 5, 0.65, 6],
    ["lavadero", 0.3, 3.75, 6, 0.8],
    ["cerro", 0, -1.2, 7, 1],
    ["mina", 0, -1.1, 7, 0.78],
    ["fundicion", 1.1, 2.4, 8, 0.83],
    ["barras", -2.2, 0, 9, 0.72],
    ["castillete", 2.9, 1.5, 10, 0.83],
  ],
  4: [
    // An outcrop, then a face with its ladder, then the great cut in benches.
    ["aflora", 0, -1.3, 1, 0.85, 3],
    ["bloques", -2.1, 1.4, 2, 0.8, 9],
    ["cabria", 2, 1.8, 3, 0.8, 8],
    ["frente", 0, -1.3, 4, 0.85, 6],
    ["rastra", 0.2, 3.5, 5, 0.75],
    ["cobertizo", 4.2, -0.4, 6, 0.65, 6],
    ["tajo", 0, -0.95, 7, 0.82],
    ["calera", -4.4, 0, 8, 0.75],
    ["grua", 2.5, 2, 9, 0.8],
    ["talladas", -3.2, 3.5, 10, 0.75],
  ],
  // The ranch: a pen, hides drying in the sun and cattle all around. Later, the
  // house of an estancia, a store for the hides and pots to boil the tallow.
  10: [
    ["corral", -1.8, -1.2, 1, 0.8],
    ["cueros", 2.4, 1.2, 1, 0.8],
    ["casa", 2.7, -2.5, 2, 0.8, 6],
    ["bebedero", 4.5, 3, 3, 0.75, 8],
    ["varal", -1.7, 2.2, 4, 0.8, 7],
    ["palenque", 0.5, -4.3, 5, 0.75, 7],
    ["yerra", 1.3, 3.9, 6, 0.8, 9],
    ["estancia", 2.7, -2.5, 7, 0.75],
    ["barraca", -1.7, -4.5, 8, 0.75],
    ["graseria", 5, 0.3, 9, 0.75],
    ["carretacueros", -3.4, 4.7, 10, 0.75],
  ],
};
// And what the land offers before anybody works it: good soil, a thick grove,
// a vein in the rock, boulders, or open pasture for the wild cattle.
const WILD = {
  1: [
    ["vega", -1.3, 1, 1],
    ["vega", 1.4, -1.2, 0.9],
    ["cortadera1", 3.3, 0.6, 0.6],
  ],
  2: [
    ["arbol2", -2.6, -1.8, 0.85],
    ["arbol1", -0.6, -2.7, 0.9],
    ["arbol4", 1.5, -2, 0.9],
    ["arbol6", 3, -0.7, 0.75],
    ["arbol1", -1.5, -0.1, 0.8],
    ["arbol2", 0.6, 0.3, 0.8],
    ["arbol5", -3.2, 0.6, 0.8],
    ["arbol4", -0.7, 1.9, 0.7],
    ["arbol5", 2.1, 1.7, 0.75],
    ["arbol3", 0.9, -3.6, 0.7],
    ["arbol5", 3.4, -2.3, 0.85],
    ["arbol6", -2.9, -3.4, 0.75],
    ["mata2", 1.4, 2.6, 0.9],
    ["mata1", -2.2, 2, 0.9],
  ],
  3: [
    ["filon", 0, -0.5, 1],
    ["roca2", 2.6, 1.2, 0.5],
    ["roca2", -2.7, 1.4, 0.4],
  ],
  4: [
    ["pedregal", 0, -0.3, 1],
    ["roca3", -2.8, 1.6, 0.9],
    ["roca3", 2.6, 1.8, 0.7],
  ],
  10: [
    ["cortadera1", -3, -1.6, 0.7],
    ["cortadera2", 2.9, -2, 0.6],
    ["seco1", 1.2, 2.8, 1],
    ["pasto1", -1.7, 2.4, 1.1],
    ["seco2", 3.2, 1, 1],
    ["pasto2", -0.4, -2.7, 1.1],
  ],
};
// How far each piece keeps people and grass away.
const GIRTH = {
  iglesia: 2.6,
  capilla: 1.7,
  bocamina: 1.9,
  cata: 1.9,
  torno: 0.7,
  lavadero: 1.1,
  cerro: 1.65,
  mina: 0.8,
  fundicion: 1,
  barras: 0.8,
  castillete: 1,
  frente: 2,
  aflora: 1.9,
  tajo: 1.7,
  rastra: 1.1,
  calera: 1,
  talladas: 1.1,
  grua: 1,
  casco: 1.5,
  estancia: 1.3,
  noria: 1,
  granero: 1.5,
  molino: 1.1,
  cosecha: 1.5,
  bebedero: 1,
  yerra: 1,
  barraca: 1.6,
  graseria: 1.2,
  carretacueros: 1.6,
  huerta: 1.9,
  surcos: 0,
  granja: 1.7,
  maiz: 1.8,
  corral: 2.9,
  farol: 0.2,
  ropa: 0.6,
  palenque: 0.9,
  fogon: 0.8,
  puesto1: 1,
  puesto2: 1,
  pozo: 0.8,
  piramide: 1.2,
  mineral: 0.6,
  bloques: 0.9,
  cabria: 0.8,
  troncos: 1,
  tablas: 1,
  tocones: 0.7,
  lena: 0.9,
  tablones: 1.3,
  carretada: 1.3,
  aserradero: 1.9,
  parva: 1,
  cueros: 1.3,
  varal: 0.9,
  filon: 2,
  pedregal: 2.1,
  vega: 1.8,
  cortadera1: 0.5,
  cortadera2: 0.5,
};
/** What each trade looks like, by its number. */
export const FRONTS = [
  "",
  "pulperia2",
  "fonda",
  "tahona2",
  "saladero",
  "curtiembre",
  "plateria",
  "almacen",
];
// Down the street from the church, where the sick are looked after.
export const ANNEX = [-17.8, 12.4];
/** Where the horses of the posta wait. */
export const STALL = [-12.4, 14.9];
// In front of it, where the bricks wait while it grows.
const HEAP = [-2.4, 9.6];
const slim = (name) => /^(arbol|pasto|seco)/.test(name);

/** Where the animals of the establo are, in the grid of the streets. */
export const PEN = [-6.4, -15.9 + NEAR];
/** Where the church stands, across the plaza. */
export const CHURCH = spot(-6.6, 5.8);
/** Everything that stands in the settlement besides the ten buildings and the
 * houses of the neighbours, which are in src/barrio.js. With a `chapel` (see
 * src/misiones.js) the church is there earlier and grows. `craft` is the trade
 * of the craft of the land, where it is a Saladero. */
export function pieces(
  map,
  levels,
  lots = FIRST_LAND,
  chapel = 0,
  shops = [],
  s = stage(levels),
  craft = 0,
) {
  const list = [];
  // `wild` is the place a piece belongs to while nobody works there, and null
  // for the works themselves.
  const add = (name, [x, z], scale = 1, girth = GIRTH[name] ?? 1.3, wild) => {
    // Nobody walks behind the works, so those may lean on the border.
    if (
      wild === undefined
        ? land(map, x, z, girth * scale * 0.8)
        : shore(map, x, z) > girth * scale * 0.8 && Math.abs(x) < 38.6
    ) {
      // The loose ones stand close together: people brush past them.
      const r = girth * scale * (LOOSE.has(name) ? 0.85 : 1);
      list.push({ name, x, z, scale, r, wild: wild ?? null });
    }
  };
  const at = (u, v) => spot(u, v);
  if (s === 0) {
    add("fogon", at(-0.4, 5.4));
    for (const [n, lot] of [
      [-6.8, 5.6],
      [4.4, 9.2],
      [-6.2, -4.2],
      [-0.4, -5],
    ].entries())
      if (
        n < 2 + Math.floor(total(levels) / 3) &&
        (n < 2 || !levels[6]) &&
        (n || !chapel)
      )
        add("toldo", at(...lot), 1, 1.2);
    add("palenque", at(3.7, 1.4), 0.9);
  } else {
    add("pozo", at(3.2, 6.6), 0.9);
    add("palenque", at(3.4, 9.6), 0.9);
    add("puesto1", at(-1.8, 6.9), 0.9);
    if (s > 1) add("puesto2", at(0.5, 7.3), 0.9);
    if (s > 2) add("piramide", at(0.3, 4.6), 0.85);
    if (s < 2 && !chapel) add("toldo", at(-6.8, 5.6), 1, 1.2);
  }
  // The plot that was given to the Church: first a heap of bricks, then a
  // chapel where there was none, or a bigger church with room for the sick.
  const grown = s + (chapel > 1 ? (s < 2 ? 2 - s : 1) : 0);
  if (grown > 1)
    add(
      grown > 2 ? "iglesia" : "capilla",
      at(-6.6, grown > 2 ? 6 : 5.6),
      chapel > 1 && s > 2 ? 1.12 : 1,
    );
  if (chapel === 1) add("obra", at(...(s < 2 ? [-6.6, 5.6] : HEAP)), 0.8, 1.3);
  if (chapel > 1 && s > 1) add("teja", at(...ANNEX), 0.86, 1.35);

  if (levels[POSTA]) {
    add(levels[POSTA] > 5 ? "posta2" : "posta", at(-6.9, 14.8), 0.8);
    add("palenque", at(-10, 14.9), 0.8);
    if (levels[POSTA] > 1) add("corral", at(...STALL), 0.5);
    if (levels[POSTA] > 4) add("parva", at(-15, 15.1), 0.5);
  }
  if (levels[STABLE]) {
    add("corral", at(...PEN), 0.66);
    add("cobertizo", at(-9.2, -16.7 + NEAR), 0.5);
    if (levels[STABLE] > 4) add("parva", at(-8.9, -18.3 + NEAR), 0.45);
  }
  if (levels[FORGE]) {
    add("herreria", at(1.9, 16.3 - UP), 0.78 + 0.012 * levels[FORGE], 1.9);
    if (levels[FORGE] > 4) add("troncos", at(4.5, 16.4 - UP), 0.5, 0.8);
  }
  if (levels[HOSPITAL])
    add("hospital", at(-2, 15.1), 0.72 + 0.012 * levels[HOSPITAL], 2.1);
  if (levels[PARK])
    add("parque", at(-17.7, 5.2), 0.8 + 0.012 * levels[PARK], 2);
  // A shed to begin with, and a store once there is something to keep.
  if (levels[CRAFT])
    add(
      FRONTS[craft] || (levels[CRAFT] > 4 ? "barraca" : "cobertizo"),
      at(...WORKSHOP),
      craft ? 0.64 + 0.012 * levels[CRAFT] : 0.5 + 0.008 * levels[CRAFT],
      craft ? 1.75 : 1.9,
      // It stands by the edge, like the works of the country.
      null,
    );
  for (const [i, n] of STALLS.entries()) {
    const face = FRONTS[Math.abs(shops[i] ?? 0)];
    if (levels[n] && face) add(face, SITES[n], 0.72 + 0.012 * levels[n], 1.75);
  }
  if (s > 2)
    for (const [u, v] of [
      [-4.4, 1.7],
      [4.2, 3.6],
      [-4.4, 7.9],
      [4, 8],
      [-10.2, 1.7],
      [-10.2, 7.9],
      [-2.8, -1.9],
      [-15.7, 1.7],
      [-2.8, -6.3],
    ])
      add("farol", at(u, v), 0.95);
  const spots = settle(map, lots);
  for (const n of FIELDS) {
    const kind = workOf(n, lots),
      wild = !levels[n],
      grown = WORKSHOPS[kind].filter(
        ([, , , first, , last = 99]) => levels[n] >= first && levels[n] <= last,
      );
    for (const [name, u, v, scale] of wild
      ? WILD[kind]
      : grown.map(([name, u, v, , scale]) => [name, u, v, scale]))
      add(
        name,
        wild
          ? beside(n, u, v)
          : (spots.get(n + name) ??
              within(map, n, u, v, (GIRTH[name] ?? 1.3) * scale * 0.8)),
        scale,
        slim(name) ? 0.8 : undefined,
        wild ? n : null,
      );
  }
  return list;
}
/** A point near the centre of a work out in the country. Those keep the turn
 * they always had, which is the one of their furrows, saws and mines. */
export const beside = (n, u, v) => [
  SITES[n][0] + Math.cos(0.3) * u + Math.sin(0.3) * v,
  SITES[n][1] - Math.sin(0.3) * u + Math.cos(0.3) * v,
];
/** Where a mine has the mill for its ore, once there is one. */
export const millOf = (n, level) => (level > 2 ? beside(n, -2.3, 3) : null);
/** Where a sawmill has its saws. From the fourth level the log is up high. */
export const sawsOf = (n, level) =>
  [[0, 0.2], ...(level > 7 ? [[-0.3, 3.1]] : [])].map(([u, v]) => ({
    at: beside(n, u, v),
    high: level > 3,
  }));
/** What a sawmill or a mine gains does not get lost at the edge of the map or in
 * the water: it goes a little closer. */
const within = (map, n, u, v, room) => {
  const steps = [1, 0.9, 0.8, 0.7];
  for (const [a, b] of [
    ...steps.map((near) => [near, 1]),
    ...steps.map((near) => [near, near]),
  ]) {
    const [x, z] = beside(n, u * a, v * b),
      at = [Math.max(-38.3, Math.min(38.3, x)), z];
    if (shore(map, ...at) > room) return at;
  }
  return beside(n, u, v);
};
// Where the men of a farm, a quarry and a ranch work, which stays clear.
const POSTS = {
  1: [
    [-2.2, 2.6, 0.9], // the ploughed land
    [-0.6, 2.6, 0.9],
    [1.5, 1.5],
    [-3.2, 2.9],
    [-0.2, 0.9],
    [1.4, -0.4],
    [2.3, -0.5],
  ],
  2: [
    [0, 0.2, 1.2], // the saws
    [-0.3, 3.1, 1.2],
  ],
  3: [
    [-2.3, 3, 1.4], // the mill
    [0.5, 1.6],
    [-1.4, 1.4],
  ],
  4: [
    [-0.75, -0.95],
    [0.1, -0.9],
    [2.2, 0.05],
    [-0.4, 0.6],
    [0.2, 2.3],
  ],
  10: [
    [1.5, 2.4],
    [0.6, -0.3],
    [1.1, 1.2],
    [-1.4, 4.5, 1.3], // the cattle outside
  ],
};
// These have nobody tied to them, so each one looks for room.
const LOOSE = new Set(
  (
    "noria maiz parva cobertizo frutales granero cosecha molino rastra calera grua talladas " +
    "bebedero yerra barraca graseria carretacueros"
  ).split(" "),
);
// How far behind them the tall ones hide the others.
const TALL = {
  tajo: 3,
  cerro: 3.4,
  molino: 2.8,
  grua: 2.2,
  estancia: 2.4,
  casco: 1.8,
  granero: 1.8,
  barraca: 1.8,
  aserradero: 1.8,
  calera: 1.6,
  graseria: 1.4,
  frutales: 1.8,
};
/** How much of what stands at `b` cannot be seen because of `a`. */
const hides = (a, ax, az, b, bx, bz) => {
  const tall = TALL[a.name] ?? 0,
    behind = az - bz;
  if (behind <= 0 || behind >= tall) return 0;
  return (
    Math.max(0, (a.r + b.r) * 0.8 - Math.abs(ax - bx)) * (1 - behind / tall)
  );
};
// The places to try: where the piece belongs and, from there, further and further.
const AROUND = [{ u: 0, v: 0, step: 0 }];
for (let r = 0.5; r < 8; r += 0.5)
  for (let k = 0; k < 16; k++) {
    const u = r * Math.cos((k * Math.PI) / 8),
      v = r * Math.sin((k * Math.PI) / 8);
    AROUND.push({ u, v, step: Math.hypot(u, v) });
  }
const ROADSIDE = 3,
  HIDDEN = 0.8,
  ABROAD = 4;
const settled = new Map();
/** Where the loose pieces of all the works go: off the roads, the water, the men
 * and whatever the neighbours have or will have. It depends on the land and not
 * on the levels, so that nothing moves when a work grows. */
function settle(map, lots) {
  const key = `${map}:${lots}`;
  if (settled.has(key)) return settled.get(key);
  const spots = new Map(),
    placed = [],
    loose = [],
    roads = roadway(map);
  for (const n of FIELDS) {
    const kind = workOf(n, lots);
    for (const [u, v, r = 0.4] of [[0, 0.3, 0.8], ...(POSTS[kind] ?? [])]) {
      const [x, z] = beside(n, u, v);
      placed.push({ x, z, r, first: 0, last: 99, n });
    }
    for (const row of WORKSHOPS[kind]) {
      const [name, u, v, first, scale, last = 99] = row,
        r = (GIRTH[name] || 1.7) * scale,
        [x, z] = within(map, n, u, v, r * 0.8);
      (LOOSE.has(name) ? loose : placed).push({
        name,
        u,
        v,
        x,
        z,
        r,
        first,
        last,
        n,
      });
    }
  }
  loose.sort((a, b) => b.r - a.r);
  // Whoever comes last takes what is left, so all of them choose again.
  for (const p of [...loose, ...loose]) {
    const home = beside(p.n, p.u, p.v),
      // Each neighbour, with how many steps it takes to have it in the way.
      near = placed.flatMap((o) => {
        const far = Math.hypot(o.x - home[0], o.z - home[1]);
        if (
          o === p ||
          far >= 14 ||
          (o.n === p.n && (o.first > p.last || p.first > o.last))
        )
          return [];
        const tall = Math.max(TALL[p.name] ?? 0, TALL[o.name] ?? 0);
        return [{ o, far: far - p.r - o.r - tall }];
      });
    // How far each road is from there: most are never in the way.
    const ways = roads.map((road) => ({
      road,
      far: segment(...home, ...road),
    }));
    // Halfway to each neighbour, and the way that leads there.
    const [sx, sz] = SITES[p.n],
      borders = FIELDS.filter((n) => n !== p.n).flatMap((n) => {
        const [c, d] = [SITES[n][0] - sx, SITES[n][1] - sz],
          far = Math.hypot(c, d);
        return far < 16 ? [{ x: sx + c / 2, z: sz + d / 2, c, d, far }] : [];
      });
    // From here on it goes round thousands of times: nothing is made anew.
    const room = p.r * 0.8 + 0.1,
      clear = p.r + 1.3;
    let best = Infinity;
    for (const spot of AROUND) {
      const step = spot.step,
        u = p.u + spot.u,
        v = p.v + spot.v;
      if (step && Math.max(Math.abs(u), Math.abs(v)) > 5.7) continue;
      const x = sx + COS * u + SIN * v,
        z = sz - SIN * u + COS * v;
      // Never in the water, out of the map or in the middle of a road.
      if (Math.abs(x) > 38.3 || shore(map, x, z) < room) continue;
      // The further from home, the more it takes to move there.
      let over = 0.02 * step;
      if (over > best) break;
      // A corner over another one is not seen; more than that costs dearly.
      for (const { road, far } of ways) {
        if (far - step >= clear) continue;
        const d = clear - segment(x, z, road[0], road[1], road[2], road[3]);
        if (d > 0) over += ROADSIDE * d * d;
      }
      // Each work keeps to its own ground, with a strip of grass in between.
      for (const b of borders) {
        const d = p.r + 0.4 + ((x - b.x) * b.c + (z - b.z) * b.d) / b.far;
        if (d > 0) over += ABROAD * d * d;
      }
      for (const { o, far } of near) {
        if (over >= best) break;
        if (far >= step) continue;
        const a = o.x - x,
          b = o.z - z,
          d = p.r + o.r - 0.35 - Math.sqrt(a * a + b * b);
        if (d > 0) over += d * d;
        over +=
          HIDDEN * (hides(p, x, z, o, o.x, o.z) + hides(o, o.x, o.z, p, x, z));
      }
      if (over < best) {
        best = over;
        p.x = x;
        p.z = z;
      }
    }
    if (!spots.has(p.n + p.name)) placed.push(p);
    spots.set(p.n + p.name, [p.x, p.z]);
  }
  if (settled.size > 40) settled.clear();
  settled.set(key, spots);
  return spots;
}
/** How a building looks at a given level. */
export function face(k, level, s) {
  if (k === 6)
    return s < 2 || level < 3
      ? "casa"
      : s < 3 || level < 6
        ? "teja"
        : "azotea1";
  if (k === 5 && s > 2) return "cabildo";
  if (k === 7 && s > 2) return "cuartel"; // tiles instead of straw
}
