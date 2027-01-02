// The numbers that obras.mjs changes. It has to be read before mundo.mjs.
export const PRICE = 720;
const [TIME, LIMITS] = [723, 725];
/** What a store holds at most of each good. A price over it cannot be paid. */
export const MOST = 37_000;

/** How much dearer one is for somebody who has so many going on. */
export const dearer = (going) => (going && globalThis.__obras?.second) || 1;

/** What begins to count before the server is opened. */
export function change({ haste = 1, hourly = 1, second = 0, short = 1 }) {
  const ways = { haste, hourly, now: 1, second, short };
  globalThis.__obras = ways;
  globalThis.__regla = (op, v, a) => {
    if (op === PRICE && v > 0)
      return Math.min(MOST, Math.round(v * ways.short * ways.now));
    if (op === TIME) return v / ways.short;
    return op === LIMITS && a === 1 && ways.second ? 2 : v;
  };
  return ways;
}
