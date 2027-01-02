// A battle between two lieutenants, played out in the engine of the game without
// drawing anything. Whoever calls it says who comes and where, and gets back who
// won and who is left. It runs in a worker: see medir.mjs.
import { readFileSync } from "node:fs";
import { parentPort, workerData } from "node:worker_threads";
import { CALLED, GUNS } from "./armar.js";

const SETUP = 9001;
const bodies = (setup) =>
  [3, 4, 5, 6, 9, 10, 11, 12, CALLED, GUNS, GUNS + 1].reduce(
    (n, slot) => n + (setup[slot] || 0),
    0,
  );

/** Somebody orders the common foot of a side to close ranks, and they stay so. */
function close(w, side) {
  for (let i = 32; i < w[0]; i += 24)
    if (w[i] === 3 && w[i + 1] === side && w[i + 11] === 0) w[i + 13] = 7;
}
/** A single instance fights them all: to ask for new memory each time took longer
 * than most battles. Everything it can touch begins empty, as if it were new. */
const desks = new Map();
function desk(module, bytes) {
  let kept = desks.get(module);
  if (!kept) {
    const engine = new WebAssembly.Instance(module).exports;
    const ptr = engine.memory.grow(1) * 65536;
    const first = new Uint8Array(engine.memory.buffer, 0, ptr).slice();
    kept = { engine, first, ptr };
    desks.set(module, kept);
  }
  const { engine, first, ptr } = kept,
    { memory } = engine;
  const lacking = ptr + bytes - memory.buffer.byteLength;
  if (lacking > 0) memory.grow(Math.ceil(lacking / 65536));
  new Uint8Array(memory.buffer, 0, ptr).set(first);
  new Uint8Array(memory.buffer, ptr, bytes).fill(0);
  return kept;
}
/** Plays it to the end. The rules are those of the given engine. `closed` is the
 * side that fights with its ranks closed, if any does. */
export function play(module, setup, closed = -1) {
  const more = desk(module, 0).engine.rule(26, bodies(setup), 0, 0, 0, 0);
  const world = more ? 11498 + 36 * more : 8192,
    aux = more ? 15848 + 25 * more : 9600;
  const slots = Math.min(248, Math.max(24, bodies(setup)));
  const size = 20480 * (3 + slots) + 2 + 2 * slots;
  const { engine, ptr } = desk(module, (world + aux + size * 2) * 8);
  const from = ptr + world * 8,
    ways = from + aux * 8;
  new Float64Array(engine.memory.buffer, from, aux).set(setup, SETUP);
  engine.deploy(ptr, world, from, aux);
  let w = new Float64Array(engine.memory.buffer, ptr, world);
  let steps = 0;
  while (!w[2] && steps < 9700) {
    if (closed >= 0) close(w, closed);
    engine.advance(ptr, world, from, aux, ways, size, 0.05);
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
  parentPort.on("message", ({ id, setup, closed, engine }) => {
    parentPort.postMessage({
      id,
      ...play(module(engine ?? workerData.engine), setup, closed),
    });
  });
}
