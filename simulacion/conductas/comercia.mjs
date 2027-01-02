// Changes what is left over for what is missing with others, and sells to the
// cities.
import { clock, DAY, rule } from "../mundo.mjs";
import { FIVE, far, sum } from "../jugadores.mjs";

const DEALER = 3;
export default {
  id: "comercia",
  what: "Ofrece y toma tratos, y vende en las ciudades",
  ops: ["ofrecer", "aceptar", "comerciar"],
  chance: { liviano: 0.25, medio: 0.4, fuerte: 0.4 },
  async visit(p) {
    const [t] = p.towns;
    if (t.levels[9] < DEALER) return;
    const cap = rule(4, t.levels[5]);
    const order = [...FIVE].sort((a, b) => t.res[a] - t.res[b]);
    const lacks = order[0],
      extra = order[4];
    // A deal of somebody else is worth it when it gives what is missing.
    const good = p.now.offers
      .filter(
        (o) => !o.mine && o.takers.includes(t.id) && o.give < 5 && o.ask < 5,
      )
      .filter(
        (o) => t.res[o.ask] > o.asked * 1.5 && t.res[o.give] < t.res[o.ask],
      )
      .sort((a, b) => b.given / b.asked - a.given / a.asked)[0];
    if (good && good.given / good.asked >= 0.8 && t.carts >= good.asked) {
      if (await p.order("aceptar", { town: t.id, offer: good.id }))
        p.deal(good.give, good.given, good.ask, good.asked);
      return;
    }
    const surplus = Math.min(t.res[extra] - cap * 0.5, t.carts);
    if (surplus < 120) return;
    if (!p.now.offers.some((o) => o.mine) && p.rnd() < 0.5) {
      const given = Math.floor(Math.min(surplus, cap * 0.2) / 10) * 10;
      const asked = Math.max(
        10,
        Math.round((given * (0.7 + 0.3 * p.rnd())) / 10) * 10,
      );
      await p.order("ofrecer", {
        town: t.id,
        give: extra,
        given,
        ask: lacks,
        asked,
        to: 0,
      });
    } else if (!(p.memo.sold > clock.now - DAY / 2)) {
      const city = (await p.map()).towns
        .filter((c) => c[3] && rule(201, c[3], extra))
        .sort((a, b) => far(t, a) - far(t, b))[0];
      if (!city || far(t, city) > 50) return;
      p.memo.sold = clock.now;
      const amount = Math.floor(Math.min(surplus, sum(t.res) * 0.2));
      await p.order("comerciar", {
        town: t.id,
        city: city[3],
        give: extra,
        amount,
      });
    }
  },
};
