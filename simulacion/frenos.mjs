// Ways of making it cost more to have many towns, tried here over the real
// server, for temporada.mjs --freno X. The rules have one of them since then:
// «cosecha», in reglas/lealtad.blood. Here it is taken out first, so that each way
// is compared with a game that has none. Without --freno the one of the rules is
// played.
//
//   nada    none at all, with the same sums at the same hours
//   lealtad a town too many gives in proportion to its loyalty, and rises by
//           itself after two days under 30 without its garrison
//   cosecha the same, but what its fields give to eat is not touched
//   subleva it only rises: it gives the same as today
//   guardia without its garrison its loyalty falls as if it had an open siege
//   peso    the fall of loyalty, in all of them, is half faster for each town
//           from the third on
//   junto   each town too many weighs the same on all of them, and they give in
//           proportion to their loyalty: see below
//
// The first town of a caudillo is never touched, nor the old cities.
import { clock, HOUR, rule } from "./mundo.mjs";
import { sum } from "./jugadores.mjs";

const WAYS = {
  cosecha: { eats: true, gives: true, rises: true },
  guardia: { guard: true },
  junto: { gives: true, rises: true, weighs: true },
  lealtad: { gives: true, rises: true },
  nada: {},
  peso: { faster: true },
  subleva: { rises: true },
};
const SPREAD = 12;
const [LOW, PATIENCE, SLIPS] = [30, 48 * HOUR, 0.5];
/** Where `slotsOf` of lealtad.ts puts what a siege does. */
const [REAL, GRIP, BOTTOM, FLOOR] = [7, 9, 10, 11];

export function brake(w, name) {
  const way = WAYS[name];
  if (!way) throw new Error(`Los frenos son: ${Object.keys(WAYS).join(", ")}`);
  const { mundo } = w;
  mundo.spareOf = () => undefined;
  /** How many towns their caudillo has, or 0 for the first one and for those
   * that do not count. */
  const many = (town) => {
    if (!town?.owner || town.city || mundo.place(town) < 2) return 0;
    return mundo.holdings.get(String(town.owner)).length;
  };
  const isGuarded = (town) =>
    sum(town.troops.slice(0, 3)) >= rule(560, Math.floor(town.people));
  const pace = (n) => 1 + 0.5 * Math.max(0, n - 2);

  const { heart, causes } = mundo;
  mundo.heart = (town, list, at) => {
    const slots = heart.call(mundo, town, list, at);
    const n = many(town),
      { siege, value } = town.mood;
    if (!n) return slots;
    if (way.guard && !siege && value !== undefined && !isGuarded(town)) {
      slots[GRIP] = SLIPS * slots[REAL];
      slots[BOTTOM] = slots[FLOOR] = 0;
    }
    if (way.faster && siege) {
      slots[GRIP] *= pace(n);
      slots[FLOOR] = Math.max(
        0,
        siege.from - (siege.from - slots[FLOOR]) * pace(n),
      );
    }
    return slots;
  };
  if (way.weighs)
    mundo.causes = (town, ...rest) => {
      const n = many(town);
      const list = causes.call(mundo, town, ...rest);
      // Today the second one is ten points under the first, the third twenty
      // and so on up to forty, and those from before do not notice. Here all of
      // them are as far down as the last one, and there is no end to it.
      return n
        ? list.map(([cause, v]) => [cause, cause === SPREAD ? 10 - 10 * n : v])
        : list;
    };
  const parts = new Map();
  if (way.gives) {
    const { sieges } = mundo;
    const { share } = sieges;
    sieges.share = (id) =>
      share(id) * (sieges.isLifted ? 1 : (parts.get(id) ?? 1));
  }
  if (way.eats) {
    const { tilled } = mundo;
    mundo.tilled = (town, player) => {
      const found = tilled.call(mundo, town, player);
      const part = mundo.sieges.isLifted ? 1 : (parts.get(town.id) ?? 1);
      if (part === 1) return found;
      const gives = [...found.gives];
      gives[0] = Math.floor(gives[0] / part);
      return { ...found, gives, meat: Math.floor(found.meat / part) };
    };
  }

  const since = new Map();
  /** Those that rose by themselves, and what was pulling them down. */
  const risen = new Map();
  /** Each hour: what they give for the next one, and who had enough. */
  function tick() {
    const now = clock.now;
    const towns = w.all(
      "SELECT id, owner FROM town WHERE city=0 AND owner IN (SELECT owner FROM town WHERE city=0 AND owner IS NOT NULL GROUP BY owner HAVING count(*)>1)",
    );
    const last = new Map(parts);
    parts.clear();
    for (const { id } of towns) {
      const town = mundo.town(id);
      const n = many(town);
      if (!n || mundo.loyalSince(town, now) === undefined) continue;
      // The hour that ended goes with what it had then.
      if (last.has(id)) parts.set(id, last.get(id));
      mundo.settle(town, now);
      const { siege, value } = town.mood;
      if (value === undefined) continue;
      if (way.faster && !siege && n > 2) {
        const { aim } = mundo.grow({ ...town }, now).loyalty;
        if (aim < value) {
          town.mood = {
            ...town.mood,
            value: Math.max(aim, value - pace(n) + 1),
          };
          mundo.store(town);
        }
      }
      if (way.gives)
        parts.set(id, Math.max(0.01, value / 100 / rule(501, value)));
      if (!way.rises) continue;
      if (siege || value >= LOW || isGuarded(town) || mundo.fighting(id))
        since.delete(id);
      else if (!since.has(id)) since.set(id, now);
      else if (now - since.get(id) >= PATIENCE) {
        const { aim, causes } = mundo.grow({ ...town }, now).loyalty;
        risen.set(id, {
          causas: causes.filter(([, points]) => points < 0),
          cuantos: n,
          gente: Math.floor(town.people),
          meta: aim,
          tropa: sum(town.troops.slice(0, 3)),
        });
        since.delete(id);
        parts.delete(id);
        mundo.sieges.conquest.free(town, "", now);
      }
    }
    mundo.refresh(now);
  }
  let next = (Math.floor(clock.now / HOUR) + 1) * HOUR;
  const { until } = w;
  w.until = async (t) => {
    for (; next <= t; next += HOUR) {
      await until(next);
      tick();
    }
    await until(t);
  };
  w.risen = risen;
}
