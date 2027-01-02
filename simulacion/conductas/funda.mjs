// Sends an expedition to found another town as soon as they may.
import { rule } from "../mundo.mjs";

export default {
  id: "funda",
  what: "Funda otro pueblo cuando puede pagarlo",
  ops: ["marchar"],
  chance: { medio: 0.35, fuerte: 0.5 },
  async visit(p) {
    const [t] = p.towns;
    const { limit, planned } = p.now.reach;
    if (planned >= limit || t.levels[0] < 5 || p.rnd() > 0.3) return;
    const known = new Set((await p.map()).towns.map(([, x, y]) => `${x},${y}`));
    const [cols, rows] = [rule(23, 0), rule(23, 1)];
    for (let tries = 0; tries < 40; tries++) {
      const angle = p.rnd() * 2 * Math.PI,
        d = 4 + p.rnd() * 10;
      const x = Math.round(t.x + Math.cos(angle) * d),
        y = Math.round(t.y + Math.sin(angle) * d);
      if (x < 1 || y < 1 || x >= cols - 1 || y >= rows - 1 || !rule(24, x, y))
        continue;
      const near = [-1, 0, 1].some((a) =>
        [-1, 0, 1].some((b) => known.has(`${x + a},${y + b}`)),
      );
      if (near) continue;
      await p.order("marchar", {
        town: t.id,
        kind: "fundar",
        x,
        y,
        name: "Otro pueblo",
      });
      return;
    }
  },
};
