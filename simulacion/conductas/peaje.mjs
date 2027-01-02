// Puts an outpost on a road and charges whoever goes by.
import { clock, DAY, rule } from "../mundo.mjs";
import { sum } from "../jugadores.mjs";

const KIND = 2;
export default {
  id: "peaje",
  what: "Levanta un puesto sobre un camino y cobra peaje",
  ops: ["levantar", "reglas", "recaudar", "abastecer"],
  chance: { medio: 0.2, fuerte: 0.3 },
  async visit(p) {
    const [t] = p.towns;
    const fee = [rule(60, 0), rule(60, 1)];
    for (const post of p.now.posts.filter(
      (o) => o.kind === KIND && sum(o.troops),
    )) {
      if (post.rules && post.rules.resto?.[0] !== fee[0])
        await p.order("reglas", { post: post.id, faccion: [0, 0], resto: fee });
      if (sum(post.chest ?? []) > 300)
        await p.order("recaudar", { town: t.id, post: post.id });
      if (post.until < clock.now + DAY)
        await p.order("abastecer", {
          town: t.id,
          post: post.id,
          food: Math.min(rule(55, KIND, 3), Math.floor(t.res[0] / 3)),
        });
    }
    const [have, most] = p.now.limits.puesto;
    if (have >= most || p.memo.post > clock.now - DAY) return;
    const troops = p.spare(t, 0.4),
      least = rule(55, KIND, 0);
    if (sum(troops) < least * 1.5) return;
    p.memo.post = clock.now;
    let left = least;
    const band = troops.map((n) => {
      const some = Math.min(n, left);
      left -= some;
      return some;
    });
    const days = sum(band.map((n, i) => n * rule(7, i + 2))) * 24;
    const food = Math.floor(
      Math.min(rule(55, KIND, 3), days * 4, t.carts, t.res[0] / 2),
    );
    if (food <= days) return;
    // On a road, away from where people live and from other posts.
    const { posts, towns } = await p.map();
    const apart = (list, x, y, least) =>
      list.every(
        (o) => Math.max(Math.abs(o[1] - x), Math.abs(o[2] - y)) >= least,
      );
    const fits = (x, y) =>
      x >= 0 &&
      y >= 0 &&
      x < rule(23, 0) &&
      y < rule(23, 1) &&
      rule(58, x, y) &&
      apart(towns, x, y, Math.max(rule(60, 3), rule(60, 4))) &&
      apart(posts, x, y, rule(60, 2));
    for (let r = rule(60, 4), tries = 0; r < 25 && tries < 4; r++)
      for (let n = 0; n < 12 && tries < 4; n++) {
        const angle = ((n + p.rnd()) * Math.PI) / 6;
        const x = Math.round(t.x + Math.cos(angle) * r),
          y = Math.round(t.y + Math.sin(angle) * r);
        if (!fits(x, y)) continue;
        tries++;
        const sent = {
          town: t.id,
          kind: "puesto",
          x,
          y,
          troops: band,
          food,
          name: "Puesto",
        };
        if (await p.order("levantar", sent)) return;
      }
  },
};
