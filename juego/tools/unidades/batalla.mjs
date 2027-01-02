// A battle between two lieutenants, played out in the engine of the game without
// drawing anything. Whoever calls it says who comes and where, and gets back who
// won and who is left. It runs in a worker: see medir.mjs.
import { readFileSync } from "node:fs";
import { parentPort, workerData } from "node:worker_threads";

const SETUP = 9001;
const [CREED, MUSTERED, SORTS] = [53, 55, 11];
const [CALLED, GUNS, ENCLOSED] = [33, 40, 46];
/** Which arm each of the kinds belongs to, 0 a lancer, 1 a rifleman, 2 a rider. */
export const ARM = [0, 1, 2, 2, 2, 0, 1, 1, 0, 2, 2];

/** The setup that deploy and reckon read. `troops` are the common soldiers of the
 * line by arm and `kinds` the others, by their number from 1. */
export function setupOf({ ground, sides, town = 0, moat = 0 }) {
  const setup = new Array(MUSTERED + 2 * SORTS).fill(0);
  setup[0] = ground;
  sides.forEach((side, n) => {
    const at = 1 + n * 6;
    setup[at] = side.faction ?? 2;
    setup[at + 1] = 0;
    setup[at + 2] = 0;
    const arms = [...(side.troops ?? [0, 0, 0])];
    for (const [v, many] of Object.entries(side.kinds ?? {})) {
      arms[ARM[v - 1]] += many;
      setup[MUSTERED + n * SORTS + Number(v) - 1] = many;
    }
    arms.forEach((many, k) => {
      setup[at + 3 + k] = many;
    });
    setup[CREED + n] = side.creed ?? 0;
    setup[GUNS + n] = side.guns ?? 0;
  });
  if (town) {
    setup[13] = 1;
    for (let b = 0; b < 10; b++) setup[14 + b] = town;
    setup[ENCLOSED] = moat;
  }
  setup[CALLED] = sides[1].neighbours ?? 0;
  return setup;
}

const bodies = (setup) =>
  [3, 4, 5, 6, 9, 10, 11, 12, CALLED, GUNS, GUNS + 1].reduce(
    (n, slot) => n + (setup[slot] || 0),
    0,
  );

/** Plays it to the end. The rules are those of the given engine. */
export function play(module, setup) {
  const engine = new WebAssembly.Instance(module).exports;
  const more = engine.rule(26, bodies(setup), 0, 0, 0, 0);
  const world = more ? 11498 + 36 * more : 8192,
    aux = more ? 15848 + 25 * more : 9600;
  const pages = (bytes) => engine.memory.grow(Math.ceil(bytes / 65536)) * 65536;
  const ptr = pages((world + aux) * 8),
    desk = ptr + world * 8;
  new Float64Array(engine.memory.buffer, desk, aux).set(setup, SETUP);
  engine.deploy(ptr, world, desk, aux);
  const slots = Math.min(248, Math.max(24, bodies(setup)));
  const size = 20480 * (3 + slots) + 2 + 2 * slots,
    ways = pages(size * 2);
  let w = new Float64Array(engine.memory.buffer, ptr, world);
  let steps = 0;
  while (!w[2] && steps < 9700) {
    engine.advance(ptr, world, desk, aux, ways, size, 0.05);
    steps++;
  }
  const left = [0, 1].map(() => ({
    kinds: {},
    neighbours: 0,
    troops: [0, 0, 0],
  }));
  for (let i = 32; i < w[0]; i += 24) {
    if (!(w[i] >= 2 && w[i] <= 4) || w[i] === 3.5) continue;
    const side = left[w[i + 1]],
      mark = w[i + 11];
    if (mark === -1) side.neighbours++;
    else if (mark <= -11)
      side.kinds[-mark - 10] = (side.kinds[-mark - 10] ?? 0) + 1;
    else side.troops[w[i] - 2]++;
  }
  return { left, seconds: w[1], won: w[2] === 1 };
}

if (parentPort) {
  const engines = new Map();
  const module = (path) => {
    if (!engines.has(path))
      engines.set(path, new WebAssembly.Module(readFileSync(path)));
    return engines.get(path);
  };
  parentPort.on("message", ({ id, setup, engine }) => {
    parentPort.postMessage({
      id,
      ...play(module(engine ?? workerData.engine), setup),
    });
  });
}
