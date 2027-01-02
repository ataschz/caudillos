// Raises the great works, levels 11 to 15, one at a time. What they ask for of
// other regions is told to the conduct of the géneros, which goes to buy it
// while the one before is still going on. Each one wants what suits them, see
// PROFILES, but begins with something else before waiting for days. Why there is
// none going on is left in `memo.why`, for dedicado.mjs.
import { masterOf, PLACES, rule, STALLS, workAt } from "../mundo.mjs";
import { sum } from "../jugadores.mjs";
import { dearer, MOST } from "../variante.mjs";

const [TOP, SHOP, GOODS, CRAFT] = [10, 30, [0, 1, 2, 3, 4], 22];
const [COCA, CLOTH, JERKY] = [3, 4, 5];
const CITIES = Array.from({ length: 40 }, (_, n) => n + 1).filter(
  (c) => rule(640, c) === 1,
);

/** What each one raises first, by building: the market, the lots and the posta;
 * the barracks, the smithy and the guns; the ditch, the store and the tower. */
export const PROFILES = {
  defensa: [21, 5, 8],
  economia: [9, 1, 11],
  guerra: [7, 12, 14],
};
const profileOf = (p) =>
  p.profile ?? { armas: "guerra", zanja: "defensa" }[p.taste] ?? "economia";
/** Gold for each unit, over what it is worth, if somebody always sells it. */
const DEAR = 1.5;

/** What the next one of a place asks for, or nothing if there is no other, or if
 * another lot has those of all of its kind. */
export function bill(t, place, busy = 0) {
  if (masterOf(t, place) >= 0) return;
  const work = STALLS.includes(place) ? SHOP : workAt(place, t.land);
  const level = TOP + 1 + (t.grand[place] ?? 0);
  if (level > TOP + rule(725, 0) || rule(720, work, level, 0) < 0) return;
  return {
    level,
    place,
    // Only in a trial of obras.mjs is the second one dearer.
    price: GOODS.map((r) =>
      busy
        ? Math.min(MOST, Math.round(rule(720, work, level, r) * dearer(busy)))
        : rule(720, work, level, r),
    ),
    wares: [0, 1].map((i) => [
      rule(721, work, level, i),
      rule(722, work, level, i),
    ]),
  };
}

/** As if there were always somebody to sell what is missing. It is the most that
 * great works can go, and it is only for `dedicado.mjs --abasto`. */
function supply(p, { id }, wares) {
  const town = p.world.mundo.town(id);
  const price = (w, n) =>
    Math.ceil(Math.max(0, n - town.wares.stock[w]) * rule(633, w) * DEAR);
  const gold = sum(wares.map(([w, n]) => price(w, n)));
  if (town.res[2] < gold) return;
  const stock = town.wares.stock.map((has, w) =>
    Math.max(has, ...wares.filter(([k]) => k === w).map(([, n]) => n)),
  );
  p.memo.spent = (p.memo.spent ?? 0) + gold;
  town.res = town.res.map((v, r) => (r === 2 ? v - gold : v));
  town.wares = { ...town.wares, stock };
  p.world.mundo.store(town);
}

export default {
  id: "mayores",
  what: "Hace obras mayores, de a una, con géneros que trae de afuera",
  ops: ["mayor"],
  chance: { liviano: 0.2, medio: 0.5, fuerte: 0.8 },
  async visit(p) {
    const great = (p.memo.great = {});
    p.memo.why = undefined;
    const why = (kind, what) => (p.memo.why = { kind, what });
    if (!p.towns[0].grand || !(rule(725, 1) >= 1)) return;
    const going = p.towns
      .flatMap((t) => t.jobs)
      .filter((j) => j.kind === "mayor");
    const most = going.length >= rule(725, 1);
    const t = p.towns.find((t) => t.levels[0] >= TOP);
    if (!t) return most ? undefined : why("comandancia");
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
    const mine = p.raises ?? PROFILES[profileOf(p)];
    // What is being raised counts as done: meanwhile they look for the next.
    const after = { ...t, grand: { ...t.grand } };
    for (const { what } of going)
      after.grand[what] = (after.grand[what] ?? 0) + 1;
    const levels = PLACES.flatMap((place, n) => {
      const work = place && !STALLS.includes(n) ? workAt(n, t.land) : -1;
      const rank = mine.indexOf(work);
      const b =
        place && t.levels[n] >= TOP ? bill(after, n, going.length) : undefined;
      if (!b || b.wares.some(([w]) => w === COCA && !rule(632, land)))
        return [];
      const begun = b.level > TOP + 1;
      const days = Math.max(
        ...b.wares.map(
          ([w, k]) => Math.max(0, k - t.wares.stock[w]) / daily(w),
        ),
      );
      // What they want the most is worth some days of waiting, and no more.
      const likes = (begun ? 2 : 0) + (rank < 0 ? 0 : 2 - rank / 2);
      return [{ ...b, days, score: (p.supplied ? 0 : days) - likes }];
    }).sort((a, b) => a.score - b.score);
    if (!levels.length) return most ? undefined : why("nada");
    // They look for what the next ones ask for, two at a time.
    const store = (next) => {
      const wares = (great[t.id] = {});
      for (const { wares: asked } of next)
        for (const [w, n] of asked) wares[w] = (wares[w] ?? 0) + n;
      return wares;
    };
    const wanted = store(levels.slice(0, 2));
    // On the plains the meat is dried only if somebody says so.
    const dries = own === JERKY && wanted[JERKY] > 0;
    if (dries !== Boolean(t.wares.dry) && own === JERKY)
      await p.order("oficio", { town: t.id, que: dries ? "tasajo" : "vender" });
    if (most) return;
    if (p.supplied) supply(p, t, levels[0].wares);
    const has = p.town(t.id).wares.stock;
    // The next one of the same building waits for the one before.
    const ready = levels.filter(
      (b) =>
        b.wares.every(([w, n]) => has[w] >= n) &&
        !going.some((j) => j.what === b.place),
    );
    if (!ready.length) {
      const [lacks] = levels.flatMap((b) =>
        b.wares.filter(([w, n]) => has[w] < n),
      );
      return lacks && why("genero", lacks[0]);
    }
    for (const next of ready.slice(0, 4)) {
      if (
        !p.can(p.town(t.id), next.price) &&
        !(await p.exchange(t.id, next.price))
      ) {
        const { res } = p.town(t.id);
        // The one that is farthest from what it asks for.
        why(
          "recurso",
          GOODS.map((r) => [next.price[r] - res[r], r]).sort(
            (a, b) => b[0] - a[0],
          )[0][1],
        );
        continue;
      }
      const order = { town: t.id, what: next.place, nivel: next.level };
      if (await p.order("mayor", order)) return (p.memo.why = undefined);
      why("rechazo", p.why);
    }
  },
};
