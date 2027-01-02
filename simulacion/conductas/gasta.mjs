// Spends all that is left over on whatever the game has to spend it on: as many
// soldiers and guns as the town feeds and pays, and all that the great cities
// sell. Nobody plays like this: it is for dedicado.mjs, to tell what is lost
// because there is nothing to buy from what is lost for not buying.
import { rule } from "../mundo.mjs";
import { far, FIVE, sums, WORKS } from "../jugadores.mjs";

const [GOLD, HIDES] = [2, 4];
const WARES = [6, 4, 0, 2, 1, 3, 5];

export default {
  id: "gasta",
  what: "Gasta todo lo que le sobra en tropa, cañones y géneros",
  ops: ["comerciar"],
  chance: {},
  async visit(p) {
    for (const { id } of p.towns) {
      await enlist(p, id);
      // Until the parks are full, or there are no men for more.
      if (p.town(id).levels[WORKS.PARK])
        for (let n = 0; n < 5; n++)
          if (!(await p.order("piezas", { town: id, count: 1 }))) break;
      if (p.now.metropolis && p.town(id).levels[WORKS.SHOP]) await shop(p, id);
    }
  },
};

/** Soldiers, while there are men, food and wages for them. */
async function enlist(p, id) {
  for (let n = 0; n < 5; n++) {
    const t = p.town(id),
      { limit, used } = p.now.tropa,
      s = sums(t);
    const kind = [4, 3, 2].find(
      (k) =>
        t.levels[WORKS.BARRACKS] >= rule(10, k) &&
        (k !== 4 || t.herd.horses > 0),
    );
    if (!kind || s.net[0] < 50 || s.net[GOLD] < 50) return;
    const prices = FIVE.map((r) => rule(8, kind, r, p.leader.faction));
    const count = Math.floor(
      Math.min(
        50,
        (limit ?? Number.POSITIVE_INFINITY) - used,
        t.folk[7],
        kind === 4 ? t.herd.horses : 50,
        ...prices.map((v, r) => (v ? t.res[r] / v : 50)),
      ),
    );
    if (count < 1) return;
    if (!(await p.order("entrenar", { town: id, what: kind, count }))) return;
  }
}

/** All that each great city sells them today, as far as their carts go. */
async function shop(p, id) {
  const cities = (await p.map()).towns.filter(
    (c) => c[3] && rule(640, c[3]) === 1,
  );
  const { chapter } = p.now.metropolis;
  const here = p.town(id);
  for (const ware of WARES)
    for (const [, , , city] of cities.sort(
      (a, b) => far(here, a) - far(here, b),
    )) {
      const price = rule(646, city, ware, chapter, 0);
      if (!(price > 0)) continue;
      const left =
        p.now.metropolis.lonja.find(
          (l) => l.city === city && l.ware === ware && !l.buys,
        )?.left ?? rule(648, city, ware, chapter, 0);
      for (const pay of [GOLD, HIDES]) {
        const t = p.town(id),
          each = price / rule(647, city, ware, chapter, pay);
        if (!Number.isFinite(each) || each <= 0) continue;
        const count = Math.floor(
          Math.min(left, t.carts, t.carts / each, (t.res[pay] * 0.9) / each),
        );
        // A cart for a handful is not worth the trip.
        if (count < Math.max(1, left / 2)) continue;
        const order = { town: id, city, ware, count, paga: pay };
        if (await p.order("comerciar", order)) break;
      }
    }
}
