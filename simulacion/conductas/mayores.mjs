// Raises the great works, levels 11 to 15, one at a time. What they ask for of
// other regions is told to the conduct of the géneros, which goes to buy it.
import { PLACES, rule, STALLS, workAt } from "../mundo.mjs";
import { sum } from "../jugadores.mjs";

const [TOP, SHOP, GOODS, CRAFT] = [10, 30, [0, 1, 2, 3, 4], 22];
const [COCA, CLOTH, JERKY] = [3, 4, 5];
const CITIES = Array.from({ length: 40 }, (_, n) => n + 1).filter(
  (c) => rule(640, c) === 1,
);

/** What the next one of a place asks for, or nothing if there is no other. */
export function bill(t, place) {
  const work = STALLS.includes(place) ? SHOP : workAt(place, t.land);
  const level = TOP + 1 + (t.grand[place] ?? 0);
  if (level > TOP + rule(725, 0) || rule(720, work, level, 0) < 0) return;
  return {
    level,
    place,
    price: GOODS.map((r) => rule(720, work, level, r)),
    wares: [0, 1].map((i) => [
      rule(721, work, level, i),
      rule(722, work, level, i),
    ]),
  };
}

export default {
  id: "mayores",
  what: "Hace obras mayores, de a una, con géneros que trae de afuera",
  ops: ["mayor", "oficio"],
  chance: { liviano: 0.2, medio: 0.5, fuerte: 0.8 },
  async visit(p) {
    const great = (p.memo.great = {});
    if (!p.towns[0].grand || !(rule(725, 1) >= 1)) return;
    if (p.towns.some((t) => t.jobs.some((j) => j.kind === "mayor"))) return;
    const t = p.towns.find((t) => t.levels[0] >= TOP);
    if (!t) return;
    const land = p.landOf(t),
      own = rule(630, land) - 1;
    const { chapter } = p.now.metropolis ?? {};
    const mouths = ((t.people + t.mouths) * 24) / rule(639, 0);
    /** What they get of each in a day: all that the great cities sell, less what
     * their own people smoke and drink meanwhile, since none of it can be put
     * aside. */
    const daily = (ware) => {
      if (ware === own)
        return 24 * (rule(631, t.levels[CRAFT] || 1, ware) || 0);
      const sold = CITIES.map((c) =>
        rule(646, c, ware, chapter, 0) > 0 ? rule(648, c, ware, chapter, 0) : 0,
      );
      return Math.max(sum(sold) - (ware < CLOTH ? mouths : 0), 5);
    };
    const lacks = ({ wares }) =>
      Math.max(
        ...wares.map(
          ([ware, n]) => Math.max(0, n - t.wares.stock[ware]) / daily(ware),
        ),
      );
    const next = PLACES.flatMap((place, n) =>
      place && t.levels[n] >= TOP ? [bill(t, n)] : [],
    )
      .filter(
        (b) => b && !b.wares.some(([w]) => w === COCA && !rule(632, land)),
      )
      // One that is begun goes first: a town is known for what it finishes.
      .sort(
        (a, b) =>
          Number(b.level > TOP + 1) - Number(a.level > TOP + 1) ||
          lacks(a) - lacks(b),
      )[0];
    if (!next) return;
    great[t.id] = Object.fromEntries(next.wares);
    // On the plains the meat is dried only if somebody says so.
    const dries = own === JERKY && next.wares.some(([ware]) => ware === JERKY);
    if (dries !== Boolean(t.wares.dry) && own === JERKY)
      await p.order("oficio", { town: t.id, que: dries ? "tasajo" : "vender" });
    if (next.wares.some(([ware, n]) => t.wares.stock[ware] < n)) return;
    if (!p.can(t, next.price) && !(await p.exchange(t.id, next.price))) return;
    await p.order("mayor", { town: t.id, what: next.place, nivel: next.level });
  },
};
