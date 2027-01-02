// A battle on a small screen shows fewer men than there are: each figure stands
// for several of its kind. The rules still move every soldier. This only says
// who is painted, and leaves the numbers to the buttons.

/** Figures of both sides that a phone paints without trouble. */
export const CROWD = 90;
/** Nobody stands for more than this many. */
export const MOST = 6;

/** Nobody in sight is further than this from a figure of his kind, or he gets one
 * of his own: a few who come round the side must be seen. */
export const STRAY = 5;
const BACK = 3.5; // and loses it when he is this near again

/** How many soldiers each figure is, for a battle of so many. */
export const share = (all, crowd = CROWD) =>
  Math.min(MOST, Math.max(1, Math.ceil(all / crowd)));
/** How much bigger they are, to fill the place of the others. */
export const bulk = (ratio) => 1 + 0.32 * (1 - 1 / ratio);

export class Sample {
  constructor(ratio) {
    this.ratio = ratio;
    this.shown = new Map(); // of each kind: who, and where he was
  }
  /** `men` are { id, key, x, z }, everybody alive. The same key is the same kind
   * and side. Gives back the ids that are painted. */
  choose(men) {
    const kinds = new Map(),
      seen = new Set();
    for (const m of men) {
      if (!kinds.has(m.key)) kinds.set(m.key, []);
      kinds.get(m.key).push(m);
    }
    for (const key of this.shown.keys())
      if (!kinds.has(key)) this.shown.delete(key);
    for (const [key, list] of kinds) {
      const want = Math.ceil(list.length / this.ratio),
        was = this.shown.get(key),
        alive = new Map(list.map((m) => [m.id, m]));
      let now = [];
      const gaps = [];
      for (const [id, spot] of was ?? []) {
        const m = alive.get(id);
        m ? now.push(m) : gaps.push(spot);
      }
      // More of those nobody saw have fallen: the last ones leave with them, but
      // for whoever is still on his own.
      const over = now.slice(want);
      now = now.slice(0, want);
      const taken = new Set(now.map((m) => m.id)),
        free = list.filter((m) => !taken.has(m.id));
      while (now.length < want) {
        const gap = gaps.pop(),
          next = gap ? nearest(free, gap) : farthest(free, now);
        now.push(...free.splice(next, 1));
      }
      const lone = (m, d) => now.every((o) => far(m, o) > d * d);
      for (const m of over) if (lone(m, BACK)) now.push(m);
      for (const m of free) if (lone(m, STRAY)) now.push(m);
      this.shown.set(key, new Map(now.map((m) => [m.id, m])));
      for (const m of now) seen.add(m.id);
    }
    return seen;
  }
}
const far = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
function nearest(list, spot) {
  let best = 0;
  for (let n = 1; n < list.length; n++)
    if (far(list[n], spot) < far(list[best], spot)) best = n;
  return best;
}
/** Whoever is loneliest, so that they spread over the whole troop. */
function farthest(list, others) {
  if (!others.length) return 0;
  let best = 0,
    most = -1;
  for (let n = 0; n < list.length; n++) {
    let least = Infinity;
    for (const o of others) least = Math.min(least, far(list[n], o));
    if (least > most) [best, most] = [n, least];
  }
  return best;
}
