// What the harness shares: a pool of workers, what each soldier costs, the same
// fight in every ground and from both sides, and how often somebody wins it.
import { readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import { Worker } from "node:worker_threads";
import { ARM, setupOf } from "./armar.js";

export const ENGINE =
  process.env.MOTOR ??
  fileURLToPath(new URL("../../../reglas/engine.wasm", import.meta.url));
const { rule: ask } = new WebAssembly.Instance(
  new WebAssembly.Module(readFileSync(ENGINE)),
).exports;
export const rule = (op, a = 0, b = 0, c = 0, d = 0, e = 0) =>
  ask(op, a, b, c, d, e);

/** Runs every battle of a list and gives back how each one ended. */
export async function playAll(list, engine = ENGINE) {
  const many = Math.min(list.length, Math.max(1, availableParallelism() - 2));
  const out = new Array(list.length);
  let next = 0;
  await Promise.all(
    Array.from(
      { length: many },
      () =>
        new Promise((done, fail) => {
          const worker = new Worker(new URL("./batalla.mjs", import.meta.url), {
            workerData: { engine },
          });
          const give = () => {
            if (next === list.length) {
              worker.terminate();
              done();
              return;
            }
            const id = next++;
            worker.postMessage({ id, ...list[id] });
          };
          worker.on("message", ({ id, ...result }) => {
            out[id] = result;
            give();
          });
          worker.on("error", fail);
          give();
        }),
    ),
  );
  return out;
}

const SETUP = 9001;
let desk;
/** The same list with nobody leading: the rules decide it on paper. Luck goes in
 * each one as three rolls from 0 to 1, or falls in the middle. */
export function reckonAll(list) {
  if (!desk) {
    const { memory, reckon } = new WebAssembly.Instance(
      new WebAssembly.Module(readFileSync(ENGINE)),
    ).exports;
    const at = memory.grow(2) * 65536;
    desk = { at, aux: new Float64Array(memory.buffer, at, 9600), reckon };
  }
  const { at, aux, reckon } = desk;
  return list.map(({ setup, luck = [0.5, 0.5, 0.5] }) => {
    aux.fill(0);
    aux.set(setup, SETUP);
    const won = reckon(at, aux.length, ...luck) === 1;
    const left = [0, 1].map((side) => {
      const kinds = {},
        troops = [0, 1, 2].map((k) => aux[SETUP + 25 + side * 4 + k]);
      ARM.forEach((arm, n) => {
        const many = aux[SETUP + 77 + side * ARM.length + n];
        if (many) kinds[n + 1] = many;
        troops[arm] -= many;
      });
      return { kinds, troops };
    });
    return { left, won };
  });
}

/** What the battles of the world add to their ground since there are units. */
const UNITS = 1280;
/** Every field: the four maps, without woods and with them. */
export const PLAIN = [0, 1, 2, 3].map(
  (map) => rule(220, map) + UNITS - (map === 1 ? 40 : 0),
);
export const WOODED = PLAIN.map((ground) => ground + 40);
export const GROUNDS = [...PLAIN, ...WOODED];

/** An army of so much money. `mix` gives what part of it goes to each arm of the
 * line, as [lancers, riflemen, riders], and to each kind, as { number: part }. */
export function recruits(
  money,
  { mix = [0, 0, 0], kinds = {}, ...rest },
  costs,
) {
  const buy = (part, each) => Math.round((money * part) / each);
  return {
    ...rest,
    troops: mix.map((part, k) => buy(part, costs.line[k])),
    kinds: Object.fromEntries(
      Object.entries(kinds).map(([v, part]) => [
        v,
        buy(part, costs.kinds[v - 1]),
      ]),
    ),
  };
}
/** Recruits for a campaign, with what there was left over from the last time and
 * never for more money than that: with rounding, one faction spent a tenth more
 * than another. Each part has its due, and who is owed the most comes first. */
export function enlist(
  money,
  { mix = [0, 0, 0], kinds = {} },
  costs,
  { owed = {}, purse = 0 } = {},
) {
  const parts = [
    ...mix.map((part, k) => [`arm${k}`, part, costs.line[k]]),
    ...Object.entries(kinds).map(([v, part]) => [v, part, costs.kinds[v - 1]]),
  ].filter(([, part]) => part > 0);
  const due = {},
    many = {};
  for (const [who, part] of parts) {
    due[who] = (owed[who] ?? 0) + money * part;
    many[who] = 0;
  }
  let left = purse + money;
  for (;;) {
    const [next] = parts
      .filter(([, , each]) => each <= left)
      .sort(([a, , x], [b, , y]) => due[b] / y - due[a] / x);
    if (!next) break;
    const [who, , each] = next;
    many[who]++;
    due[who] -= each;
    left -= each;
  }
  return {
    troops: mix.map((_, k) => many[`arm${k}`] ?? 0),
    kinds: Object.fromEntries(Object.keys(kinds).map((v) => [v, many[v] ?? 0])),
    change: { owed: due, purse: left },
  };
}
export { ARM, setupOf };

/** Whether nobody leads them: with the word `papel` everything is measured so. */
let paper = process.argv.includes("papel");
export const onPaper = (yes) => (paper = yes);
export const isPaper = () => paper;
export const fightOnce = async (list) =>
  paper ? reckonAll(list) : playAll(list);
