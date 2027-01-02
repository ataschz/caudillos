// The life of a settlement at peace: neighbours, animals, carts, soldiers and
// the crews of each work. It is all scenery. Nothing here changes the rules.
import { INN, PUB, STALLS } from "../../reglas/negocios.js";
import atlas from "../art/atlas.json" with { type: "json" };
import extra from "../art/pueblo.json" with { type: "json" };
import { census, grow, luck } from "./barrio.js";
import { random } from "./game.js";
import {
  beside,
  COMMONS,
  face,
  FIELDS,
  FORGE,
  HOSPITAL,
  FIRST_LAND,
  millOf,
  MOAT,
  paths,
  PEN,
  sawsOf,
  pieces,
  PLACED,
  SITES,
  spot,
  STALL,
  UP,
  STABLE,
  stage,
  workOf,
} from "./plano.js";
import { bridge, land } from "./shore.js";
import { digging, inTheWay, works } from "./zanja.js";

const WIDE = 78,
  DEEP = 62,
  X0 = -39,
  Z0 = -31;
const SKIN = [1, 1, 1];
// Cloth of the time: ponchos, shawls and skirts of wool, linen and indigo.
const CLOTH = [
  [0.78, 0.2, 0.15],
  [0.25, 0.33, 0.52],
  [0.62, 0.46, 0.28],
  [0.88, 0.8, 0.66],
  [0.34, 0.42, 0.26],
  [0.5, 0.24, 0.28],
  [0.38, 0.3, 0.25],
  [0.86, 0.6, 0.24],
  [0.3, 0.3, 0.33],
  [0.7, 0.66, 0.62],
];
const HIDES = {
  vaca: [
    [0.62, 0.3, 0.17],
    [0.86, 0.78, 0.68],
    [0.24, 0.19, 0.17],
    [0.7, 0.44, 0.25],
    [0.45, 0.25, 0.16],
  ],
  caballo: [
    [0.78, 0.42, 0.22],
    [0.46, 0.27, 0.17],
    [0.26, 0.21, 0.19],
    [1, 0.8, 0.5],
    [0.85, 0.82, 0.78],
  ],
  perro: [
    [0.72, 0.5, 0.3],
    [0.28, 0.23, 0.2],
    [0.9, 0.84, 0.74],
    [0.5, 0.36, 0.25],
  ],
  gallina: [
    [0.68, 0.32, 0.16],
    [1, 0.96, 0.9],
    [0.32, 0.26, 0.24],
    [0.8, 0.52, 0.28],
  ],
  nandu: [[0.62, 0.55, 0.48]],
  oveja: [SKIN],
};
// Ground covered by one whole walking cycle, and usual speed.
const STRIDE = {
  peon: 1.12,
  vecino: 1.12,
  paisano: 1.12,
  mujer: 1,
  cura: 1,
  vaca: 1.1,
  oveja: 0.6,
  perro: 0.7,
  gallina: 0.22,
  nandu: 1.2,
  caballo: 1.7,
  carro: 1.2,
  arado: 1.2,
  lancero: 1.12,
  fusilero: 1.12,
  jinete: 2.4,
};
const PACE = {
  vaca: 0.45,
  oveja: 0.4,
  perro: 1.5,
  gallina: 0.35,
  nandu: 1.1,
  caballo: 0.8,
  carro: 0.62,
  cura: 0.75,
  jinete: 1.7,
};
const TROOP = { idle: 0, walk: 1, act: 9 };
/** Mules, and how many animals of an establo are seen at most. */
const MULE = [
    [0.24, 0.19, 0.17],
    [0.32, 0.25, 0.21],
  ],
  HEADS = 7;
/** Size of people, animals and carts next to the buildings: a grown person
 * goes through a door. They cover less ground too, but not by as much. */
export const BODY = 0.6;
// The high saw: where its log points, how high it is to stand on, and how far
// back on the ground something at a height is seen.
const ALONG = [0.969, 0.247],
  LOG = 1.27,
  RISE = 41 / 38,
  STROKE = 1.6;
const GAIT = 0.74;
// What each kind of work sounds like, and where its carts load.
const NOISE = { 1: "campo", 2: "sierra", 3: "pico", 4: "cincel", 10: "campo" };
const LOADING = {
  1: [1.2, 1.9],
  2: [0.3, 3.6],
  3: [2.2, 2],
  4: [-0.4, 1.6],
  10: [1, 2.9],
};
// The ore mill is smaller than its picture, like everything in the country.
const MILL = 0.75;
// What flies off the rock of a mine and of a quarry.
const ORE = [0.78, 0.6, 0.38],
  STONE = [0.74, 0.72, 0.68],
  WOOD = [0.8, 0.62, 0.38],
  SAWDUST = [0.86, 0.68, 0.42];

// Open country beyond the houses, for the animals that lose their place.
const MEADOWS = COMMONS.map(([x, z]) => [x, z]);

// A heap of [cost, cell], the cheapest first.
function push(heap, item) {
  let n = heap.length;
  while (n) {
    const up = (n - 1) >> 1;
    if (heap[up][0] <= item[0]) break;
    heap[n] = heap[up];
    n = up;
  }
  heap[n] = item;
}
function pull(heap) {
  const top = heap[0],
    item = heap.pop();
  for (let n = 0; heap.length;) {
    let next = 2 * n + 1;
    if (next + 1 < heap.length && heap[next + 1][0] < heap[next][0]) next++;
    if (next >= heap.length || heap[next][0] >= item[0]) {
      heap[n] = item;
      break;
    }
    heap[n] = heap[next];
    n = next;
  }
  return top;
}

/** Seconds that a new house takes to go up, when somebody is looking. */
const RAISE = 5.5;
/** Chimneys of the shops and of the furnace of a mine: across, up and down from their feet. */
const FLUES = {
  fonda: [1.5, 2.6, -0.9],
  tahona2: [1.3, 2.9, -0.9],
  fundicion: [0, 2.4, -0.1],
  calera: [0, 2.2, 0],
  graseria: [0, 2.1, -0.55],
};
/** From how much rain on do people look for a roof. */
const SOAKED = 0.25;
/** What a step costs among the stakes or in the ditch. */
const WORKS = 12;
const HOUSE = /casa|teja|azotea|altos|rancho|toldo|posta/;

export class Life {
  /** `crowd` comes from `census`. `before` is the life of the same place a
   * moment ago, and `still` says that nothing should move on its own. */
  constructor(o) {
    const { map, levels, troops, hero, civ, tint, solid, busy, id } = o,
      crowd = o.crowd ?? census({ people: 24 });
    this.id = id;
    this.crowd = crowd;
    this.lots = o.lots ?? FIRST_LAND; // the land of the settlement
    this.map = map;
    this.levels = levels;
    this.shops = o.shops ?? [];
    this.stage = stage(levels);
    this.rand = random(id * 7919 + 13);
    this.tint = tint;
    this.civ = civ;
    this.clock = 0;
    this.rain = o.rain ?? 0;
    this.agents = [];
    this.busy = busy;
    // The works of a town go through what was in their way.
    const taken = (p) => levels[MOAT] > 0 && inTheWay(p.x, p.z) < p.r * 0.9;
    const hood = grow(map, id, crowd, this.stage, taken);
    this.houses = hood.houses;
    this.pieces = [
      ...pieces(
        ...[map, levels, this.lots, o.chapel, o.shops],
        ...[this.stage, o.craft],
      ).filter(
        // Whoever builds clears the ground first.
        (p) =>
          (!busy.includes(p.wild) ||
            Math.hypot(p.x - SITES[p.wild][0], p.z - SITES[p.wild][1]) > 2.9) &&
          !(p.r <= 1 && taken(p)),
      ),
      ...hood.houses,
      ...hood.things.filter((p) => !taken(p)),
    ];
    // A house that was not there a moment ago goes up in front of whoever looks.
    this.reach = hood.houses.length;
    const old = o.before?.reach ?? this.reach;
    this.rising = o.still || this.reach - old > 6 ? [] : hood.houses.slice(old);
    for (const p of this.rising) p.age = 0;
    this.sources = [];
    this.saws = [];
    this.mills = [];
    // Open ground without trees: free sites, the yard and where animals graze.
    this.clearings = PLACED.map((n) => [
      ...SITES[n],
      FIELDS.includes(n) ? 3.6 : 2.6,
    ]);
    this.clearings.push([...spot(-11.5, 4.6), 3.6]);
    if (levels[16]) this.clearings.push([...spot(-9.4, 17.4), 4]);
    // Nor in front of the smithy, where they would hide it.
    if (levels[FORGE]) this.clearings.push([...spot(2.6, 19.4 - UP), 4.2]);
    this.drove = o.herd;
    this.path = paths(levels, 1, this.lots, hood.streets, map);
    /** What the ground is painted from. It is only painted again when `key`
     * changes, and that takes a moment. */
    this.plan = {
      key: [
        ...[map, this.stage, hood.key, levels[7] > 0, levels[16] > 0],
        levels[STABLE] > 0,
        levels[MOAT] > 0,
        levels[FORGE] > 0,
        levels[HOSPITAL] > 0,
        ...STALLS.map((n) => levels[n] > 0),
        ...FIELDS.map((n) => (levels[n] ? workOf(n, this.lots) : 0)),
      ].join(),
      path: this.path,
    };
    this.solid = [...solid, ...this.pieces];
    /** The ditch and the palisade, where streets and houses leave room. */
    this.fort = o.rule
      ? works({
          rule: o.rule,
          level: levels[MOAT] ?? 0,
          map,
          path: this.path,
          solid: this.solid,
        })
      : null;
    this.pave();
    this.settle();
    this.works();
    this.garrison(troops, hero);
    for (const n of busy) this.scaffold(n);
    if (o.chapel === 1) {
      const heap = this.pieces.find((p) => p.name === "obra");
      if (heap) this.builders(heap, 0.62);
    }
    for (const p of this.rising) this.mount(p);
    // The day is well under way when somebody looks.
    this.eager = true;
    for (let n = o.before ? 6 : 60; n > 0; n--) this.step(0.25);
    this.eager = false;
    for (const p of this.rising) p.age = 0;
    if (o.before) this.welcome(o.before.agents);
  }
  pick(list) {
    return list[Math.floor(this.rand() * list.length)];
  }
  around([x, z], r) {
    const a = this.rand() * 6.283,
      d = Math.sqrt(this.rand()) * r;
    return [x + Math.sin(a) * d, z + Math.cos(a) * d];
  }

  // Where one can walk -------------------------------------------------------
  pave() {
    this.cost = new Float32Array(WIDE * DEEP);
    for (let j = 0; j < DEEP; j++)
      for (let i = 0; i < WIDE; i++) {
        const x = X0 + i + 0.5,
          z = Z0 + j + 0.5;
        if (
          land(this.map, x, z, 0.9) ||
          // The planks of the bridge, and nobody by the rail.
          (this.map === 0 &&
            bridge(z + Math.sign(z * z - 196) * Math.sign(z) * 0.5) &&
            land(0, x, z))
        )
          this.cost[j * WIDE + i] = this.ground(x, z) ? 1 : 2.4;
      }
    for (const p of this.solid) {
      const far = p.r + 0.15;
      for (let z = Math.ceil(p.z - far - 0.5) + 0.5; z < p.z + far; z++)
        for (let x = Math.ceil(p.x - far - 0.5) + 0.5; x < p.x + far; x++) {
          const c = this.cell(x, z);
          if (c >= 0 && Math.hypot(p.x - x, p.z - z) < far) this.cost[c] = 0;
        }
    }
    // They go around the stakes and the ditch whenever there is another way.
    const hole = digging(this.fort?.ditch ?? []);
    if (this.fort)
      for (let j = 0; j < DEEP; j++)
        for (let i = 0; i < WIDE; i++) {
          const [x, z] = [X0 + i + 0.5, Z0 + j + 0.5],
            c = j * WIDE + i;
          if (
            this.cost[c] &&
            inTheWay(x, z) < 0.2 &&
            (this.cost[c] > 1 || hole(x, z) < 1.1)
          )
            this.cost[c] = WORKS;
        }
    for (const { x, z } of this.fort?.posts ?? [])
      for (const side of [-0.5, 0, 0.5]) {
        const c = this.cell(x + side, z);
        if (c >= 0 && this.cost[c]) this.cost[c] = WORKS;
      }
    // A gap between houses that leads nowhere is no place to go.
    const open = [this.free(...spot(-3.6, 2.5))],
      seen = new Uint8Array(WIDE * DEEP);
    for (seen[open[0]] = 1; open.length;) {
      const c = open.pop(),
        i = c % WIDE;
      for (const n of [
        c - WIDE,
        c + WIDE,
        i ? c - 1 : -1,
        i < WIDE - 1 ? c + 1 : -1,
      ])
        if (this.cost[n] && !seen[n]) {
          seen[n] = 1;
          open.push(n);
        }
    }
    for (let c = 0; c < seen.length; c++) if (!seen[c]) this.cost[c] = 0;
  }
  ground(x, z) {
    return this.path(x, z) < 0.35;
  }
  cell(x, z) {
    const i = Math.floor(x - X0),
      j = Math.floor(z - Z0);
    if (i < 0 || j < 0 || i >= WIDE || j >= DEEP) return -1;
    return j * WIDE + i;
  }
  centre(c) {
    return [X0 + (c % WIDE) + 0.5, Z0 + Math.floor(c / WIDE) + 0.5];
  }
  /** The nearest free cell to a place somebody wants to reach. */
  free(x, z) {
    let best = -1,
      d = 1e9;
    for (let dz = -3; dz <= 3; dz++)
      for (let dx = -3; dx <= 3; dx++) {
        const c = this.cell(x + dx, z + dz);
        if (c < 0 || !this.cost[c]) continue;
        const e = Math.hypot(
          X0 + (c % WIDE) + 0.5 - x,
          Z0 + Math.floor(c / WIDE) + 0.5 - z,
        );
        if (e < d) {
          d = e;
          best = c;
        }
      }
    return best;
  }
  route(from, to) {
    const a = this.free(...from),
      b = this.free(...to);
    if (a < 0 || b < 0) return [];
    const best = new Float32Array(WIDE * DEEP).fill(1e9),
      back = new Int32Array(WIDE * DEEP).fill(-1),
      done = new Uint8Array(WIDE * DEEP),
      open = [[0, a]],
      bx = b % WIDE,
      bz = Math.floor(b / WIDE);
    best[a] = 0;
    while (open.length) {
      const c = pull(open)[1];
      if (c === b) break;
      if (done[c]) continue;
      done[c] = 1;
      const ci = c % WIDE,
        cj = Math.floor(c / WIDE);
      for (let dj = -1; dj <= 1; dj++)
        for (let di = -1; di <= 1; di++) {
          const i = ci + di,
            j = cj + dj;
          if ((!di && !dj) || i < 0 || j < 0 || i >= WIDE || j >= DEEP)
            continue;
          const n = j * WIDE + i,
            step = this.cost[n];
          if (!step) continue;
          if (
            di &&
            dj &&
            (!this.cost[cj * WIDE + i] || !this.cost[j * WIDE + ci])
          )
            continue;
          const g = best[c] + step * (di && dj ? 1.414 : 1);
          if (g < best[n]) {
            best[n] = g;
            back[n] = c;
            push(open, [g + Math.hypot(i - bx, j - bz), n]);
          }
        }
    }
    if (back[b] < 0) return [];
    const path = [];
    for (let c = b; c >= 0; c = back[c])
      path.push([X0 + (c % WIDE) + 0.5, Z0 + Math.floor(c / WIDE) + 0.5]);
    path.reverse();
    // Straighten: look ahead as far as the way stays clear and as good.
    // Whoever is at a door first steps back into the street, not to cut across
    // the corner of that house.
    const out = [];
    let i = 0;
    while (i < path.length - 1) {
      let j = Math.min(path.length - 1, i + 9);
      while (j > i + 1 && !this.clear(path[i], path[j])) j--;
      out.push(path[j]);
      i = j;
    }
    if (this.cell(...from) !== a || (out.length && !this.clear(from, out[0])))
      out.unshift(path[0]);
    return out;
  }
  clear(a, b) {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2),
      worst = Math.max(
        this.cost[this.cell(...a)] || 9,
        this.cost[this.cell(...b)] || 9,
      );
    for (let k = 1; k < n; k++) {
      const c =
        this.cost[
          this.cell(
            a[0] + ((b[0] - a[0]) * k) / n,
            a[1] + ((b[1] - a[1]) * k) / n,
          )
        ];
      if (!c || c > worst) return false;
    }
    // A cell may be free and still have the corner of a house in it.
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]],
      long = dx * dx + dz * dz || 1;
    for (const p of this.solid) {
      const t = ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / long,
        k = Math.max(0, Math.min(1, t));
      if (Math.hypot(p.x - a[0] - dx * k, p.z - a[1] - dz * k) < p.r * 0.7)
        return false;
    }
    return true;
  }

  // Who lives here -----------------------------------------------------------
  add(kind, [x, z], o = {}) {
    const agent = {
      kind,
      x,
      z,
      angle: this.rand() * 6.283,
      step: this.rand(),
      state: "idle",
      wait: this.rand() * 5,
      way: [],
      speed: PACE[kind] ?? 0.95,
      scale: 1,
      team: this.pick(CLOTH),
      coat: this.pick(HIDES[kind] ?? CLOTH),
      seed: this.rand(),
      ...o,
    };
    if (!o.speed) agent.speed *= 0.88 + this.rand() * 0.24;
    agent.speed *= GAIT;
    agent.scale *= BODY;
    this.agents.push(agent);
    return agent;
  }
  settle() {
    const { stage: s, levels } = this,
      sum = levels.slice(0, 10).reduce((a, b) => a + b, 0);
    // Doors and corners people go to, some more than others.
    const homes = this.pieces.filter((p) => HOUSE.test(p.name) && !p.empty),
      door = (p) => [p.x + 0.3, p.z + (p.home ? 1.5 : 1.9)];
    const plaza = (this.plaza = spot(-0.4, 4.6));
    this.yard = [SITES[7][0], SITES[7][1]];
    this.errands = [
      ...[plaza, plaza, spot(1.6, 5.6), spot(-2.6, 3.4), spot(0.2, 2.6)],
    ];
    for (const n of [5, 6, 7, 9])
      if (levels[n]) this.errands.push([SITES[n][0] + 0.6, SITES[n][1] + 2.3]);
    // Water, bread and prayers for some, the counter and the horses for others.
    const wells = [],
      bars = [];
    for (const p of this.pieces) {
      const at = [p.x + 0.4, p.z + (/ig|ca/.test(p.name) ? 3 : 1.5)];
      if (/puesto|pozo|iglesia|capilla/.test(p.name)) this.errands.push(at, at);
      if (/pozo|aljibe|horno|puesto|iglesia|capilla/.test(p.name))
        wells.push(at);
      if (/pulperia|palenque|fogon|carreta/.test(p.name)) bars.push(at);
    }
    if (levels[9]) this.errands.push([SITES[9][0], SITES[9][1] + 2.6]);
    // Nobody goes to a shop that is closed.
    for (const [i, n] of STALLS.entries()) {
      const trade = this.shops[i] ?? 0;
      if (!levels[n] || trade <= 0) continue;
      const at = [SITES[n][0] + 0.4, SITES[n][1] + 2.1];
      this.errands.push(at, at);
      if (levels[n] > 4) this.errands.push(at);
      (trade === PUB || trade === INN ? bars : wells).push(at);
    }
    const doors = homes.map(door),
      own = (n) => homes[Math.floor(luck(this.id, n, 1) * homes.length)],
      { out, kids, old, women } = this.crowd;
    const children = Math.round(out * kids),
      groups = [];
    for (let n = 0; n < out; n++) {
      const home = homes.length ? own(n) : null,
        from = home && this.rand() < 0.6 ? door(home) : this.pick(this.errands);
      if (n < children) {
        // Most children play in the street, close to some door.
        if (n % 5 < 4 && children > 2) {
          if (n % 5 === 0) {
            const c = this.free(...(n ? (this.pick(doors) ?? plaza) : plaza));
            groups.push(c < 0 ? plaza : this.centre(c));
          }
          this.add(this.pick(["paisano", "vecino", "mujer"]), groups.at(-1), {
            ...{
              go: "play",
              child: true,
              centre: groups.at(-1),
              restless: 1.2,
            },
            scale: 0.56 + this.rand() * 0.18,
            speed: 1.5,
          });
          continue;
        }
        this.add(this.pick(["paisano", "vecino", "mujer"]), from, {
          ...{ go: "errand", child: true, home, doors, restless: 1.5 },
          scale: 0.6 + this.rand() * 0.16,
          speed: 1.4,
        });
        continue;
      }
      const woman = luck(this.id, n, 2) < women,
        aged = luck(this.id, n, 3) < old / Math.max(0.1, 1 - kids);
      this.add(
        woman ? "mujer" : this.rand() < 0.5 || s < 1 ? "paisano" : "vecino",
        from,
        {
          ...{ go: "errand", home, doors, haunts: woman ? wells : bars },
          scale: (aged ? 0.93 : 0.96) + this.rand() * 0.08,
          speed: aged ? 0.5 : 0.75 + this.rand() * 0.35,
          restless: aged ? 14 : 7,
        },
      );
    }
    const church = this.pieces.find((p) => /iglesia|capilla/.test(p.name));
    if (church) {
      this.church = [church.x, church.z];
      this.add("cura", [church.x + 1, church.z + 3], {
        go: "errand",
        restless: 12,
      });
    }
    // Animals: many at the beginning, then they move to the outskirts.
    const herd = (kind, n, centre, r, o) => {
      if (r > 2) this.clearings.push([...centre, r]);
      for (let k = 0; k < n; k++) {
        const at = Array.from({ length: 9 }, () => this.around(centre, r)).find(
          (p) => this.dry(p),
        );
        if (at) this.add(kind, at, { go: "roam", centre, r, ...o });
      }
    };
    const yard = homes.length ? homes : [{ x: -16, z: 18 }];
    for (const p of yard.filter((_, n) => n < 7 || n % 6 === 0).slice(0, 14))
      herd("gallina", s < 2 ? 3 : 2, [p.x + 1.4, p.z + 2.4], 1.7);
    herd("perro", 2 + s, plaza, 9, { restless: 4 });
    const [horses, cows, sheep, birds] = [
      [spot(-9.6, -6.6), spot(-12.6, 7.4), spot(5.4, -7.6), spot(-17, 0)],
      [spot(-15, -8), spot(-18.5, 7), spot(7.5, -9), [-29.6, 1.4]],
    ][s] ?? [spot(-20.5, -8.5), spot(-24.5, 3), [-29.6, 1]];
    // Where houses arrive, the animals go on to open ground.
    const open = (centre, r) =>
      [centre, ...MEADOWS].find(
        ([x, z]) =>
          land(this.map, x, z, r) &&
          this.houses.every((p) => Math.hypot(p.x - x, p.z - z) > r + 1.2),
      ) ?? MEADOWS[0];
    const wide = s ? 4.4 : 3.2;
    herd("caballo", 3, open(horses, 3), s ? 4.4 : 3);
    herd("vaca", s < 1 ? 5 : 3, open(cows, wide), wide);
    herd("oveja", s < 1 ? 6 : 7, open(sheep, 3), 3);
    // And the pens between the houses have some of their own.
    for (const p of this.pieces)
      if (p.lot && p.name === "corral")
        for (let k = 0; k < 3; k++)
          this.add(
            p.lot % 2 ? "oveja" : "caballo",
            this.around([p.x, p.z], 0.6),
            {
              ...{ go: "roam", centre: [p.x, p.z], r: 0.7, free: true },
              restless: 14,
            },
          );
    if (birds) herd("nandu", 4 - s, birds, s ? 2.8 : 4);
    // Fresh horses in the corral of the posta, and a chasqui who leaves at a
    // gallop and comes back.
    const post = levels[16] ?? 0;
    if (post > 1)
      for (let k = 0; k < (post > 3 ? 3 : 2); k++)
        this.add("caballo", this.around(spot(...STALL), 0.7), {
          go: "roam",
          centre: spot(...STALL),
          r: 0.8,
          free: true,
          restless: 12,
        });
    // The smith at his anvil.
    if (levels[17])
      this.add("peon", spot(1.6, 17.5 - UP), {
        go: "work",
        angle: Math.PI / 2,
        state: "act",
        rate: 0.9,
      });
    if (post)
      this.add("jinete", spot(-8.6, 14.2), {
        go: "mail",
        leg: 1,
        round: [
          [-8.6, 14.2],
          [-13.8, 8.6],
          [-20.4, 2.5],
          [-11, 2.5],
        ].map(([u, v]) => spot(u, v)),
        team: this.tint,
        coat: [0.85, 0.82, 0.78],
        speed: 3.4,
        restless: 14,
      });
    this.corral();
    // Wild cattle and horses graze where a ranch could stand.
    const worked = FIELDS.filter((n) => levels[n]),
      free = FIELDS.filter(
        (n) =>
          !levels[n] && !this.busy.includes(n) && workOf(n, this.lots) === 10,
      );
    for (const n of free) {
      herd("vaca", free.length > 4 ? 2 : 4, beside(n, 0, 0.8), 2.9);
      herd("caballo", free.length > 4 ? 1 : 2, beside(n, 0.4, -0.6), 2.9);
    }
    // Carts between the works and the store.
    if (worked.length)
      for (let n = 0; n < 1 + (sum > 14) + (sum > 40) + (sum > 70); n++)
        this.add("carro", spot(-3.6, -8 + n * 5), {
          go: "haul",
          leg: n,
          stops: worked,
          team: SKIN,
          coat: HIDES.vaca[n % 5],
        });
  }
  /** The herd in the establo: some of each kind, more of what there is more of.
   * The mules are dark and the mares have their foals. */
  corral() {
    if (!this.levels[STABLE] || !this.drove) return;
    const { horses, mares, mules } = this.drove,
      all = horses + mares + mules,
      shown = Math.min(HEADS, Math.ceil(all / 3)),
      centre = spot(...PEN);
    const beast = (coat, scale, r = 1) =>
      this.add("caballo", this.around(centre, r), {
        ...{ go: "roam", centre, r, free: true, restless: 12 },
        coat,
        scale,
      });
    for (const [n, coats, size] of [
      [mares, HIDES.caballo, 1],
      [horses, HIDES.caballo, 1],
      [mules, MULE, 0.9],
    ])
      for (let k = Math.round((shown * n) / Math.max(1, all)); k > 0; k--)
        beast(this.pick(coats), size);
    if (mares && shown > 2) beast(this.pick(HIDES.caballo), 0.6);
  }
  works() {
    const open = FIELDS.filter((n) => this.levels[n]),
      kinds = open.map((n) => workOf(n, this.lots));
    for (const [i, n] of open.entries()) {
      const kind = kinds[i],
        level = this.levels[n];
      this.sources.push({
        kind: NOISE[kind],
        x: SITES[n][0],
        z: SITES[n][1],
        // Several works of a kind are not several times as loud.
        gain:
          (0.5 + level / 20) /
          Math.sqrt(kinds.filter((k) => NOISE[k] === NOISE[kind]).length),
      });
      // With the country full, each work shows fewer hands.
      this.few = open.length > 6;
      this[{ 1: "farm", 2: "wood", 3: "mine", 4: "quarry", 10: "ranch" }[kind]](
        n,
        level,
      );
    }
  }
  /** Somebody who works at (u, v) facing (tu, tv), both from the centre. With
   * a colour of `rock` in front, it comes off in chips under the pick, or under
   * the axe when it is a tree. */
  crew(n, u, v, tu, tv, extra, rock) {
    const [x, z] = beside(n, u, v),
      [a, b] = beside(n, tu, tv);
    // The first of each work is always there.
    if (extra && this.few && this.rand() > 0.35) return;
    if (land(this.map, x, z, 0.3))
      this.add("peon", [x, z], {
        go: "work",
        angle: Math.atan2(a - x, b - z),
        state: "act",
        rate: 0.8 + this.rand() * 0.25,
        rock,
        tool: rock && (rock === WOOD ? "chop" : "pick"),
      });
  }
  farm(n, level) {
    this.crew(n, 1.5, 1.5, 2.4, 1.1);
    if (level > 2) this.crew(n, -3.2, 2.9, -2.4, 2.9, true);
    if (level > 4) this.crew(n, -0.2, 0.9, -1, 0.2, true);
    if (level > 2)
      this.add("arado", beside(n, -1.4, 2.3), {
        go: "plough",
        field: n,
        lane: 0,
        coat: HIDES.vaca[4],
        speed: 0.5,
      });
    if (!this.few || n % 2)
      this.add("mujer", beside(n, 1.4, -0.4), {
        go: "roam",
        centre: beside(n, 1.4, -0.2),
        r: 1,
      });
    for (let k = 0; k < (this.few ? 1 : 3); k++)
      this.add("gallina", this.around(beside(n, 2.3, -0.5), 0.8), {
        go: "roam",
        centre: beside(n, 2.3, -0.5),
        r: 0.9,
        free: true,
      });
  }
  wood(n, level) {
    for (const { at, high } of sawsOf(n, level)) this.saw(at, high);
    this.crew(n, -3, -2.6, -3.6, -3, false, WOOD);
    if (level > 3 && level < 7) this.crew(n, 3.1, -2.1, 3.7, -2.6, true, WOOD);
    if (level > 6) this.crew(n, -1.9, -3.4, -1.2, -3.9, true, WOOD);
  }
  /** Two men and a blade: face to face over a log on the ground, or one on top
   * of a high log and the other under it. */
  saw([x, z], high) {
    const man = (saw, dx, dz, angle, more) =>
      this.add("peon", [x + dx, z + dz], {
        ...{ go: "hold", state: "act", saw, angle, ...more },
      });
    const [ux, uz] = ALONG,
      way = Math.atan2(ux, uz);
    this.saws.push({
      ...{ x, z, high },
      men: high
        ? [
            man("above", ux * -0.37, uz * -0.37, way, {
              ...{ y: LOG, depth: z + 0.03 },
            }),
            man("below", ux * -0.37, uz * -0.37, way, {
              ...{ depth: z - 0.03, rock: SAWDUST },
            }),
          ]
        : [
            man("saw", -0.71, 0.13, Math.PI / 2, { rock: SAWDUST }),
            man("saw", 0.71, 0.13, -Math.PI / 2, { late: 0.5 }),
          ],
    });
  }
  mine(n, level) {
    // Close to the rock and half sideways, so that the pick is seen to land.
    // The rocks of the open cut are smaller than those of the mouth of timber.
    if (level > 3) this.crew(n, -1.2, -0.75, -2, -1.4, false, ORE);
    else this.crew(n, -0.9, -0.85, -1.7, -1.5, false, ORE);
    if (level > 3) this.crew(n, 1.95, -0.6, 1.1, -1.1, true, ORE);
    else if (level > 1) this.crew(n, 1.58, -0.7, 0.73, -1.2, true, ORE);
    if (level > 3) this.crew(n, -1.6, 0.8, -2.2, 1, true);
    const mill = millOf(n, level);
    if (mill) {
      const [x, z] = mill;
      this.pieces.push({ name: "tahona", x, z, scale: MILL, r: 2.6 * MILL });
      this.mills.push(
        this.add("caballo", [x, z], {
          go: "tread",
          mill: [x, z],
          turn: this.rand() * 6.28,
          scale: 0.82,
          coat: [0.5, 0.36, 0.26],
        }),
      );
    }
    // Those who carry: out of the mouth, to the trough and to the furnace. The
    // trucks of the great mine reach further out, and nobody walks over them.
    const carry = (a, b) =>
      this.add("peon", beside(n, ...a), {
        go: "carry",
        a: beside(n, ...a),
        b: beside(n, ...b),
      });
    if (!this.few || n % 2) carry([0.5, level > 6 ? 1.6 : 0.4], [-1.4, 1.4]);
    if (level > 5 && !this.few) carry([-0.3, 1.7], [-0.1, 2.9]);
    if (level > 7 && !this.few) carry([1.8, 0], [1.6, 1.4]);
  }
  quarry(n, level) {
    this.crew(n, -0.75, -0.95, -1.5, -1.6, false, STONE);
    if (level > 1) this.crew(n, 0.1, -0.9, 0.85, -1.5, true, STONE);
    if (level > 4) this.crew(n, -1, 2, -1.8, 1.6, true, STONE);
    if (level > 6) this.crew(n, 2.2, 0.05, 1.7, -0.75, true, STONE);
    if (!this.few || n % 2)
      this.add("peon", beside(n, -0.8, 0.9), {
        go: "carry",
        a: beside(n, -0.4, 0.6),
        b: beside(n, 0.2, 2.3),
      });
  }
  ranch(n, level) {
    const pen = beside(n, -1.8, -1.2),
      grass = beside(n, -1.4, 4.5),
      many = this.few ? 0.4 : 1;
    for (let k = 0; k < Math.round((2 + level / 3) * many); k++)
      this.add("vaca", this.around(pen, 1.2), {
        go: "roam",
        centre: pen,
        r: 1.2,
        free: true,
      });
    for (let k = 0; k < Math.round((1 + level / 4) * many); k++)
      this.add("vaca", this.around(grass, 1.6), {
        go: "roam",
        centre: grass,
        r: 1.9,
        free: true,
      });
    if (level > 4 && !this.few)
      this.add("caballo", beside(n, 0.9, -3.4), {
        go: "roam",
        centre: beside(n, 0.7, -3.3),
        r: 0.6,
        free: true,
      });
    // Riders go round the herd, in the clothes of any neighbour.
    for (let k = 0; k < (this.few ? n % 2 : level > 5 ? 2 : 1); k++)
      this.add("jinete", beside(n, 0.6, 0.9 + k), {
        go: "herd",
        leg: k * 2,
        round: [
          [0.7, 0.9],
          [-0.6, 4.5],
          [-3.8, 2.4],
          [-4.4, -1.6],
          [-3.6, 2],
          [2.6, 4.6],
        ].map(([u, v]) => beside(n, u, v)),
        coat: this.pick(HIDES.caballo),
        speed: 1.2,
        restless: 5,
      });
    // Somebody scrapes the hides and somebody else brings them.
    this.crew(n, 1.5, 2.4, 1.7, 1.6);
    if (level > 2 && !this.few)
      this.add("peon", beside(n, 0.7, 0.4), {
        go: "carry",
        a: beside(n, 0.6, -0.3),
        b: beside(n, 1.1, 1.2),
      });
  }
  /** Men at work on whatever is being built. */
  scaffold(n) {
    const [x, z] = SITES[n];
    if (!this.levels[n]) this.pieces.push({ name: "obra", x, z, scale: 0.9 });
    // Next to the walls of a house, or to the heap of a work that starts.
    this.builders({ x, z }, this.levels[n] && !FIELDS.includes(n) ? 1 : 0.62);
  }
  /** Two hands around a house that goes up. They leave when it is done. */
  mount(p) {
    for (const [dx, angle] of [
      [-0.9, 2.5],
      [0.8, 3.7],
    ])
      this.add("peon", [p.x + dx, p.z + 1.15], {
        ...{ go: "work", angle, state: "act", rate: 1, until: p },
      });
  }
  builders({ x, z }, near) {
    for (const [dx, dz, angle] of [
      [-1.9, 1.7, 2.4],
      [1.5, 2.2, 3.6],
      [-0.4, 2.7, 3.1],
    ])
      this.add("peon", [x + dx * near, z + dz * near], {
        go: "work",
        angle,
        state: "act",
        rate: 0.9 + this.rand() * 0.2,
      });
    this.sources.push({ kind: "obra", x, z, gain: 0.8 });
  }
  garrison(troops, hero) {
    const kinds = ["lancero", "fusilero", "jinete"],
      shown = troops.map((n, i) => Math.min(n, [10, 10, 5][i]));
    const barracks = this.levels[7] > 0;
    // The company drills up and down its yard.
    this.squad = { t: 0, x: 0 };
    let place = 0;
    for (const k of [0, 1])
      for (let n = 0; n < shown[k]; n++, place++)
        this.add(kinds[k], spot(-12.1, 5), {
          go: "drill",
          col: place % 5,
          row: Math.floor(place / 5),
          home: barracks ? [-12.1, 4.4] : [-9.4, 4.4],
          team: this.tint,
        });
    for (let n = 0; n < shown[2]; n++)
      this.add("jinete", spot(-14 - n, 2.5), {
        go: "patrol",
        team: this.tint,
        coat: this.pick(HIDES.caballo),
        restless: 9,
      });
    if (hero)
      this.add("jinete", spot(2.6, 3), {
        go: "roam",
        centre: spot(1.6, 3.6),
        r: 1.6,
        restless: 16,
        team: this.tint,
        coat: [1.22, 1.2, 1.16],
        scale: 1.1,
        angle: 0.4,
      });
  }

  /** Whoever was already here goes on from where they were. */
  welcome(before) {
    const left = [...before];
    for (const a of this.agents) {
      const n = left.findIndex(
        (b) => b.kind === a.kind && b.go === a.go && b.child === a.child,
      );
      if (n < 0) continue;
      // A better saw has its men somewhere else.
      if (a.saw) {
        const { team, coat } = left.splice(n, 1)[0];
        Object.assign(a, { team, coat });
        continue;
      }
      const { x, z, angle, step, team, coat, inside, wait } = left.splice(
        n,
        1,
      )[0];
      // Whoever was indoors comes out of the house that is theirs now.
      if (inside && a.home)
        Object.assign(a, {
          ...{ x: a.home.x, z: a.home.z + 0.75, inside, wait, way: [] },
        });
      else if (!inside && this.cost[this.cell(x, z)])
        Object.assign(a, { x, z, angle, step, inside: false, way: [] });
      Object.assign(a, { team, coat });
    }
  }

  // A moment of the day -------------------------------------------------------
  /** How hard it rains from now on. When it begins, whoever is outdoors stops
   * what they were at. */
  pour(rain) {
    const begins = rain > SOAKED && this.rain <= SOAKED;
    this.rain = rain;
    if (!begins) return;
    for (const a of this.agents)
      if (/errand|play/.test(a.go) && !a.inside)
        Object.assign(a, { way: [], wait: this.rand() * 5, look: undefined });
  }
  step(dt) {
    this.clock += dt;
    this.plans = this.eager ? 8 : 2;
    for (const a of this.agents) this[a.go](a, dt);
    if (!this.rising.length) return;
    for (const p of this.rising) p.age += dt;
    this.rising = this.rising.filter((p) => p.age < RAISE);
    this.agents = this.agents.filter((a) => !a.until || a.until.age < RAISE);
  }
  walk(a, dt, target) {
    const dx = target[0] - a.x,
      dz = target[1] - a.z,
      d = Math.hypot(dx, dz),
      hurry = /errand|play/.test(a.go) ? 1 + 0.5 * this.rain : 1,
      stride = a.speed * hurry * dt;
    if (d < Math.max(0.08, stride)) return true;
    const want = Math.atan2(dx, dz),
      turn = Math.atan2(Math.sin(want - a.angle), Math.cos(want - a.angle));
    const pulled = a.kind === "carro" || a.kind === "arado";
    a.angle += turn * Math.min(1, dt * (pulled ? 1.6 : 7));
    // Carts swing round their corners. Everybody else goes straight there.
    const wide = pulled && d > 1.4;
    a.x += (wide ? Math.sin(a.angle) : dx / d) * stride;
    a.z += (wide ? Math.cos(a.angle) : dz / d) * stride;
    a.step = (a.step + stride / a.scale / STRIDE[a.kind]) % 1;
    a.state = "walk";
    return false;
  }
  follow(a, dt) {
    if (!a.way.length) return true;
    if (this.walk(a, dt, a.way[0])) a.way.shift();
    return !a.way.length;
  }
  rest(a, dt, how = "idle") {
    if (a.state === "walk") a.state = how;
    a.wait -= dt;
    return a.wait > 0;
  }
  head(a, to) {
    // A few new errands per moment, so that no frame does all the thinking.
    if (this.plans-- <= 0) return;
    a.way = this.route([a.x, a.z], to);
    a.wait = 1 + this.rand() * (a.restless ?? 7);
  }
  errand(a, dt) {
    if (a.way.length) {
      if (this.follow(a, dt)) this.arrive(a);
      return;
    }
    if (this.rest(a, dt)) {
      if (a.look !== undefined) this.turn(a, a.look, dt);
      return;
    }
    if (this.plans <= 0) return;
    const { home } = a,
      q = this.rand(),
      leaves = a.inside;
    a.inside = false;
    a.look = undefined;
    a.bound = home && q < (this.rain > SOAKED ? 0.8 : 0.3);
    this.head(a, a.bound ? [home.x + 0.3, home.z + 1.5] : this.where(a, q));
    if (leaves && a.way.length) a.way.unshift([home.x + 0.2, home.z + 1.5]);
    // The last step is through the door.
    if (a.bound && a.way.length) a.way.push([home.x, home.z + 0.75]);
  }
  /** Somewhere to go: mostly what is near, and sometimes the plaza. */
  where(a, q) {
    const list =
      q < 0.55 && a.haunts?.length
        ? a.haunts
        : q < 0.78 && a.doors?.length
          ? a.doors
          : this.errands;
    let to = this.pick(list);
    if (list !== this.errands)
      for (let n = 0; n < 3; n++) {
        const other = this.pick(list);
        if (
          Math.hypot(other[0] - a.x, other[1] - a.z) <
          Math.hypot(to[0] - a.x, to[1] - a.z)
        )
          to = other;
      }
    return this.around(to, 1.1);
  }
  /** At home one goes in for a while. Elsewhere there is somebody to talk to. */
  arrive(a) {
    if (a.bound) {
      a.inside = true;
      // With this rain nobody is in a hurry to go out again.
      a.wait = (6 + this.rand() * 16) * (this.rain > SOAKED ? 2.5 : 1);
      return;
    }
    const b = this.agents.find(
      (b) =>
        b !== a &&
        b.go === "errand" &&
        !b.inside &&
        !b.way.length &&
        Math.hypot(b.x - a.x, b.z - a.z) < 1.5,
    );
    if (!b) return;
    a.look = Math.atan2(b.x - a.x, b.z - a.z);
    b.look ??= a.look + Math.PI;
    a.wait += 3;
    b.wait = Math.max(b.wait, 3 + this.rand() * 3);
  }
  turn(a, to, dt) {
    a.angle +=
      Math.atan2(Math.sin(to - a.angle), Math.cos(to - a.angle)) *
      Math.min(1, dt * 5);
  }
  /** Children run around one another and stop only to catch their breath. */
  play(a, dt) {
    if (a.way.length) {
      if (this.follow(a, dt) && a.bound) a.inside = true;
      return;
    }
    if (this.rest(a, dt)) return;
    if (this.rain > SOAKED || a.inside) return this.shelter(a);
    const to = this.around(a.centre, 2);
    // A cell may be open and still have the corner of a house.
    const walled = this.houses.some(
      (h) => Math.hypot(h.x - to[0], h.z - to[1]) < h.r,
    );
    if (!walled && this.cost[this.cell(...to)] && this.clear([a.x, a.z], to))
      a.way = [to];
    a.wait = this.rand() ** 3 * 4;
  }
  /** To the nearest door until it stops, and then out again. */
  shelter(a) {
    a.wait = 2 + this.rand() * 4;
    if (a.inside) {
      if (this.rain > SOAKED) return;
      Object.assign(a, { inside: false, bound: false, way: [a.centre] });
      return;
    }
    const far = (p) => Math.hypot(p.x - a.x, p.z - a.z),
      homes = this.pieces.filter((p) => HOUSE.test(p.name) && !p.empty);
    if (!homes.length || this.plans <= 0) return;
    const p = homes.reduce((b, q) => (far(q) < far(b) ? q : b));
    this.head(a, [p.x + 0.3, p.z + 1.5]);
    a.bound = a.way.length > 0;
    if (a.bound) a.way.push([p.x, p.z + 0.75]);
  }
  patrol(a, dt) {
    if (a.way.length) return void this.follow(a, dt);
    if (this.rest(a, dt)) return;
    const n = this.rand();
    this.head(
      a,
      n < 0.4
        ? spot(-20 + this.rand() * 22, 2.5)
        : n < 0.7
          ? [-21.4, -14 + this.rand() * 10]
          : spot(-3.6, -11 + this.rand() * 18),
    );
  }
  /** Whether an animal would stand there: nothing in the way, and no ditch. */
  dry(at) {
    const cost = this.cost[this.cell(...at)];
    return cost > 0 && cost < WORKS;
  }
  roam(a, dt) {
    if (a.way.length) return void this.follow(a, dt);
    if (this.rest(a, dt, a.next)) return;
    const to = this.around(a.centre, a.r);
    if (a.free ? this.cost[this.cell(...to)] === WORKS : !this.dry(to)) return;
    // Big animals keep their distance.
    if (
      STRIDE[a.kind] > 1 &&
      this.agents.some(
        (b) =>
          b !== a &&
          b.kind === a.kind &&
          Math.hypot(
            (b.way[0]?.[0] ?? b.x) - to[0],
            (b.way[0]?.[1] ?? b.z) - to[1],
          ) < 1.5,
      )
    )
      return;
    if (!a.free && !this.clear([a.x, a.z], to)) {
      if (Math.hypot(to[0] - a.x, to[1] - a.z) > 2) return;
    }
    a.way = [to];
    const q = this.rand();
    a.next = extra.vida[a.kind]?.pasta
      ? a.kind === "vaca" && q > 0.7
        ? "echada"
        : q < 0.62
          ? "pasta"
          : "idle"
      : "idle";
    a.wait = (a.kind === "gallina" ? 0.6 : 3) + this.rand() * (a.restless ?? 9);
  }
  haul(a, dt) {
    if (a.way.length) return void this.follow(a, dt);
    if (this.rest(a, dt)) return;
    const field = a.stops[Math.floor(a.leg / 2) % a.stops.length];
    this.head(
      a,
      a.leg % 2
        ? spot(2.4 - (a.leg % 3), -2.7)
        : beside(field, ...LOADING[workOf(field, this.lots)]),
    );
    if (a.way.length) a.leg++;
    a.wait = 6 + this.rand() * 5;
  }
  carry(a, dt) {
    if (a.way.length) return void this.follow(a, dt);
    if (this.rest(a, dt)) return;
    a.way = [(a.there = !a.there) ? a.b : a.a];
    a.wait = 1.2 + this.rand() * 2;
  }
  tread(a, dt) {
    a.turn = (a.turn + dt * 0.42) % 6.2832;
    const reach = 2.05 * MILL;
    a.x = a.mill[0] + Math.cos(a.turn) * reach;
    a.z = a.mill[1] + Math.sin(a.turn) * reach;
    a.angle = Math.atan2(-Math.sin(a.turn), Math.cos(a.turn));
    a.step = (a.step + (dt * 0.42 * reach) / a.scale / STRIDE.caballo) % 1;
    a.state = "walk";
  }
  plough(a, dt) {
    const lane = 1.8 + (a.lane % 4) * 0.5,
      east = a.lane % 2 === 0;
    if (this.walk(a, dt, beside(a.field, east ? 0.1 : -2.9, lane))) a.lane++;
  }
  herd(a, dt) {
    if (a.way.length) return void this.follow(a, dt);
    if (this.rest(a, dt)) return;
    this.head(a, a.round[a.leg % a.round.length]);
    if (a.way.length) a.leg++;
  }
  mail(a, dt) {
    this.herd(a, dt);
  }
  work(a, dt) {
    a.step = (a.step + dt * a.rate) % 1;
  }
  /** Those at a saw only keep its time, see show. */
  hold() {}
  drill(a, dt) {
    // Fourteen seconds at rest, then across the yard and back.
    const t = (this.clock * 0.6) % 26,
      out = Math.max(0, Math.min(1, (t - 9) / 4)),
      home = Math.max(0, Math.min(1, (t - 21) / 4)),
      s = (out - home) * 2.4 - 1.2;
    const to = spot(
      a.home[0] + s + (a.row * 0.68 - 0.6) * -1,
      a.home[1] - 0.8 + a.col * 0.5,
    );
    a.speed = 0.85;
    if (this.walk(a, dt, to)) {
      a.state = "idle";
      const face = 0.3,
        turn = Math.atan2(Math.sin(face - a.angle), Math.cos(face - a.angle));
      a.angle += turn * Math.min(1, dt * 5);
    }
  }

  face(k) {
    return face(k, this.levels[6], this.stage);
  }
  /** Chimneys, the campfire and the dust of the carts. */
  smoke(world, dt) {
    this.puffs = (this.puffs ?? 0) - dt;
    if (this.puffs > 0 || !dt) return;
    // When it rains every hearth is lit.
    this.puffs = 0.22 - 0.09 * this.rain;
    const homes = this.pieces.filter(
      (p) =>
        /azotea|casa|teja|rancho|horno|fogon|posta/.test(p.name) &&
        !p.empty &&
        p.age === undefined,
    );
    if (homes.length > 40) this.puffs = 0.13;
    for (const p of this.rising)
      world.air.dust(
        p.x + (this.rand() - 0.5) * 2,
        p.z + 0.4 + this.rand() * 0.7,
        0.2,
        0.42,
      );
    const p = homes[Math.floor(this.rand() * homes.length)],
      fire = this.pieces.find((q) => q.name === "fogon");
    const rise = (x, y, z, size, alpha, life, color) =>
      world.puff(x, y, z, {
        vx: 0.12 + this.rand() * 0.14,
        vy: 0.5,
        size,
        grow: size * 3.6,
        life,
        color,
        alpha,
      });
    if (p)
      rise(
        p.x + 0.5,
        /fogon|horno/.test(p.name) ? 0.5 : p.home ? 1.6 : 1.9,
        p.z - 0.3,
        0.12,
        0.34 + 0.12 * this.rain,
        4,
        [0.86, 0.85, 0.83],
      );
    // The forge burns under its chimney, and its coals in front.
    const forge = this.pieces.find(
      (q) => q.name === "herreria" && q.age === undefined,
    );
    if (forge) {
      const [x, z] = [forge.x, forge.z];
      rise(x + 0.5, 2.5, z - 0.95, 0.14, 0.4, 4, [0.5, 0.48, 0.46]);
      if (this.rand() < 0.4) world.air.ember(x + 1.45, 0.6, z + 0.6);
    }
    // The chimneys of the shops, while somebody works there.
    for (const q of this.pieces) {
      const top = FLUES[q.name];
      if (top && q.age === undefined && this.rand() < 0.5)
        rise(
          q.x + top[0] * q.scale,
          top[1] * q.scale,
          q.z + top[2] * q.scale,
          ...[0.12, 0.36, 4],
          [0.8, 0.78, 0.75],
        );
    }
    if (fire) {
      rise(fire.x, 0.5, fire.z, 0.12, 0.34, 3.6, [0.72, 0.7, 0.68]);
    }
    // The rain puts out the campfire, that only smokes.
    if (fire && this.rain < 0.4) {
      world.air.ember(fire.x, 0.3, fire.z);
      world.fx.push({
        type: "flash",
        x: fire.x + (this.rand() - 0.5) * 0.16,
        y: 0.2,
        z: fire.z,
        t: 0,
        life: 0.34,
      });
    }
    // Carts and riders leave a trail; the rest only on bare ground.
    for (const a of this.agents) {
      if (a.state !== "walk") continue;
      const big = a.kind === "carro" ? 1.4 : a.kind === "jinete" ? 0.6 : 0;
      if (big)
        world.air.dust(
          a.x - Math.sin(a.angle) * big,
          a.z - Math.cos(a.angle) * big,
          a.kind === "carro" ? 0.16 : 0.13,
          0.3,
        );
    }
  }

  // What the eye sees ---------------------------------------------------------
  frame(a) {
    const dir =
      a.kind === "arado"
        ? Math.sin(a.angle) > 0
          ? 5
          : 13
        : ((Math.round((a.angle / Math.PI) * 8) % 16) + 16) % 16;
    const set = extra.vida[a.kind];
    if (!set) {
      const n =
        a.state === "walk"
          ? TROOP.walk + (Math.floor(a.step * 8) % 8)
          : a.state === "act"
            ? TROOP.act + (Math.floor(a.step * 6) % 6)
            : TROOP.idle;
      return atlas.tropa[a.kind][n][dir];
    }
    const list = set[a.state] ?? set.idle ?? set.walk;
    return list[
      a.state === "walk" ? Math.floor(a.step * list.length) % list.length : 0
    ][dir];
  }
  /** Calls back with every sprite, whether flat on the ground, and its depth. */
  show(put, flat, pole, body = () => null) {
    for (const p of this.pieces) {
      const f = extra.pueblo[p.name] ?? atlas.campo[p.name];
      if (p.name === "surcos") flat(f, p);
      else if (p.name === "corral") {
        put(extra.pueblo.corral_a, p.x, p.z, p.scale, p.z - 2.6 * p.scale);
        put(extra.pueblo.corral_b, p.x, p.z, p.scale, p.z + 1.4 * p.scale);
      } else {
        const cloth = (n) =>
          CLOTH[Math.floor(luck(p.x, p.z, n) * CLOTH.length)];
        p.team ??= /^(posta|herreria|parque|estancia)/.test(p.name)
          ? this.tint
          : p.name === "parral"
            ? SKIN // leaves have no cloth to dye
            : cloth(1);
        p.coat ??= cloth(2);
        const low = /granja|huerta|maiz/.test(p.name) ? 1.3 * p.scale : 0,
          up = p.age === undefined ? 1 : (p.age - 1.4) / (RAISE - 2);
        if (up < 1) put(atlas.campo.obra, p.x, p.z, 0.75, p.z - 0.02);
        if (up > 0)
          put(
            ...[f, p.x, p.z, p.scale, p.z - low, p.team, p.coat, p.name],
            Math.min(1, up),
          );
      }
    }
    for (const [n, { x, z, high, men }] of this.saws.entries()) {
      const beat = this.clock / STROKE + n * 0.37,
        pull = Math.cos(beat * Math.PI * 2) * 0.14;
      for (const a of men) a.beat = (beat + (a.late ?? 0)) % 1;
      if (!men.map(body).every(Boolean)) {
        const f = Math.floor(this.clock * 7 + n * 2) % 6;
        // Without figures, two men are part of the picture.
        const cloth = CLOTH[(n + 1) % CLOTH.length];
        put(extra.pueblo["sierra" + f], x, z, 0.66, z, cloth);
      } else if (high) {
        const [ux, uz] = ALONG,
          up = (1.25 + pull) * RISE;
        put(extra.pueblo.caballete, x, z, 0.66, z);
        put(
          extra.pueblo.hoja,
          ...[x - ux * 0.185, z - uz * 0.185 - up, 0.66, z - 0.02],
        );
      } else {
        put(extra.pueblo.burro, x, z, 0.66, z);
        put(
          extra.pueblo.trozadora,
          ...[x + pull, z + 0.13 - 0.475 * RISE, 0.66, z + 0.14],
        );
      }
    }
    for (const { mill, turn } of this.mills) {
      const [x, z] = mill,
        [sx, sz] = [Math.cos(turn), Math.sin(turn)];
      put(
        extra.pueblo[
          "muela" + (((Math.round((-turn / Math.PI) * 8) % 16) + 16) % 16)
        ],
        x + sx * 0.55 * MILL,
        z + sz * 0.55 * MILL,
        MILL,
        z + 0.02 + sz * 0.5,
      );
      pole(
        z + 0.03 + Math.max(0, sz) * 1.6,
        [x, 1.2 * MILL, z],
        [x + sx * 2.05 * MILL, 0.5, z + sz * 2.05 * MILL],
        0.045,
        [0.24, 0.16, 0.1],
      );
    }
    for (const a of this.agents)
      if (!a.saw && !a.inside && !body(a))
        put(this.frame(a), a.x, a.z, a.scale, a.z, a.team, a.coat);
  }
}
