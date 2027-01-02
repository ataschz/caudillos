// Buys what their land does not make in the great cities, and sells there what
// it does. A city only sells enough for a small town: the rest comes from deals
// with whoever makes it.
import { clock, HOUR, rule } from "../mundo.mjs";
import { far, sum } from "../jugadores.mjs";

const [CLOTH, IMPORTS, GOLD, FIRST, DEALER] = [4, 6, 2, 7, 3];
/** As far as they send their carts, in leagues, and for how many days they buy. */
const [REACH, DAYS] = [90, 6];

/** The city where something goes best: the nearest ones first count double. */
function market(p, t, cities, ware, buying) {
  const { chapter } = p.now.metropolis;
  return cities
    .map((c) => ({
      city: c[3],
      left:
        p.now.metropolis.lonja.find(
          (l) => l.city === c[3] && l.ware === ware && l.buys !== buying,
        )?.left ?? rule(648, c[3], ware, chapter, Number(!buying)),
      price: rule(buying ? 646 : 645, c[3], ware, chapter, 0),
      way: far(t, c),
    }))
    .filter((c) => c.price > 0 && c.left >= 1 && c.way < REACH)
    .sort((a, b) =>
      buying
        ? a.price * (1 + a.way / 60) - b.price * (1 + b.way / 60)
        : b.price / (1 + b.way / 60) - a.price / (1 + a.way / 60),
    )[0];
}

export default {
  id: "generos",
  what: "Compra vicios, tejidos y efectos en las metrópolis, y vende lo de su tierra",
  ops: ["comerciar", "ofrecer", "aceptar"],
  chance: { liviano: 0.3, medio: 0.55, fuerte: 0.7 },
  async visit(p) {
    if (!p.now.metropolis || !p.towns[0].region) return;
    const cities = (await p.map()).towns.filter(
      (c) => c[3] && rule(640, c[3]) === 1,
    );
    for (const { id } of p.towns) {
      let t = p.town(id);
      if (!t.levels[9] || t.region.spare > 24) continue;
      const sent = ((p.memo.wares ??= {})[id] ??= {});
      const due = (ware) => !(sent[ware] > clock.now - 20 * HOUR);
      const own = rule(630, p.landOf(t)) - 1;
      const people = t.people + t.mouths,
        soldiers = sum(t.troops.slice(0, 3)) + (t.clad ?? 0);
      // What a great work waits for, if there is one.
      const great = p.memo.great?.[id] ?? {};
      const uses = (ware) => {
        if (ware < CLOTH) return (people * 24 * DAYS) / rule(639, 0);
        if (ware === CLOTH) return (soldiers * 24 * DAYS) / rule(639, 1) + 10;
        return ware === IMPORTS && t.region.far > 0.2 ? 30 : 0;
      };
      const needs = (ware) => uses(ware) + (great[ware] ?? 0);
      const sell = async (ware) => {
        const rest = Math.min(t.wares.stock[ware] - 2 * needs(ware), t.carts);
        const to = rest > 20 && due(ware) && market(p, t, cities, ware, false);
        if (!to) return;
        sent[ware] = clock.now;
        const count = Math.floor(Math.min(rest, to.left));
        await p.order("comerciar", { town: id, city: to.city, ware, count });
        t = p.town(id);
      };
      if (own >= 0) await sell(own);
      // And what the cities do not take, to whoever wants it.
      const most = own === CLOTH ? 150 : 1500;
      const over = Math.min(t.wares.stock[own] - 2 * needs(own), t.carts, most);
      if (
        over > 20 * (own === CLOTH ? 1 : 10) &&
        t.levels[9] >= DEALER &&
        !p.now.offers.some((o) => o.mine && o.give >= FIRST)
      ) {
        const given = Math.floor(over),
          asked = Math.ceil(given * rule(633, own) * (1.2 + p.rnd() * 0.6));
        const offer = { give: FIRST + own, given, ask: GOLD, asked, to: 0 };
        await p.order("ofrecer", { town: id, ...offer });
        t = p.town(id);
      }
      // Three different vices are all that count.
      const wanted = [CLOTH, IMPORTS];
      const vices = [0, 1, 2, 3].filter((w) => w < 3 || rule(632, p.landOf(t)));
      const has = vices.filter((w) => w === own || t.wares.stock[w] > 0);
      for (const ware of [...has, ...vices.filter((w) => !has.includes(w))])
        if (wanted.length < 5) wanted.unshift(ware);
      // For a great work they go to more than one city.
      const asked = Object.keys(great).map(Number);
      for (const ware of [...new Set([...asked, ...wanted])]) {
        if (ware === own || !due(ware)) continue;
        const lacks = needs(ware) - t.wares.stock[ware];
        if (lacks < 1 || (!great[ware] && lacks < needs(ware) / 2)) continue;
        const offer = p.now.offers
          .filter(
            (o) =>
              !o.mine &&
              o.give === FIRST + ware &&
              o.ask === GOLD &&
              o.takers.includes(id) &&
              o.asked <= Math.min(t.res[GOLD] * 0.6, t.carts) &&
              o.given <= 3 * lacks,
          )
          .sort((a, b) => a.asked / a.given - b.asked / b.given)[0];
        if (offer) {
          sent[ware] = clock.now;
          await p.order("aceptar", { town: id, offer: offer.id });
          t = p.town(id);
          continue;
        }
        for (let trips = great[ware] ? 3 : 1; trips > 0; trips--) {
          const from = market(p, t, cities, ware, true);
          const short = needs(ware) - t.wares.stock[ware];
          // What is gone in a few hours is not worth the gold.
          if (!from || from.left < uses(ware) / DAYS / 2) break;
          const count = Math.floor(
            Math.min(
              short,
              from.left,
              t.carts,
              (t.res[GOLD] * 0.4) / from.price,
              t.carts / from.price,
            ),
          );
          if (count < 1) break;
          sent[ware] = clock.now;
          const order = { town: id, city: from.city, ware, count, paga: GOLD };
          if (!(await p.order("comerciar", order))) break;
          t = p.town(id);
        }
      }
    }
  },
};
