// Keeps chasquis and sends them to look at the towns around.
import { clock, DAY, rule } from "../mundo.mjs";
import { far } from "../jugadores.mjs";

export default {
  id: "espia",
  what: "Manda chasquis a mirar y a espiar",
  ops: ["chasquis", "chasqui"],
  chance: { liviano: 0.15, medio: 0.4, fuerte: 0.6 },
  async visit(p) {
    const [t] = p.towns;
    const room = rule(59, 0, t.levels[16]);
    if (!room) return;
    const more =
      room - t.riders - sumOf(t.jobs.filter((j) => j.kind === "chasqui"));
    if (more > 0 && t.riders < 3)
      await p.order("chasquis", { town: t.id, count: 1 });
    if (!p.now.riders) return;
    const seen = (p.memo.spied ??= {});
    const goal = (await p.map()).towns
      .filter(
        (o) =>
          !o[3] &&
          o[6] &&
          o[4] !== p.leader.faction &&
          !(seen[o[0]] > clock.now - 2 * DAY),
      )
      .filter((o) => far(t, o) < 40)
      .sort((a, b) => far(t, a) - far(t, b))[0];
    if (goal) {
      seen[goal[0]] = clock.now;
      await p.order("chasqui", {
        town: t.id,
        x: goal[1],
        y: goal[2],
        modo: "espiar",
        cuantos: 1,
      });
    } else if (p.rnd() < 0.4) {
      const angle = p.rnd() * 2 * Math.PI,
        d = 15 + p.rnd() * 25;
      const x = Math.round(t.x + Math.cos(angle) * d),
        y = Math.round(t.y + Math.sin(angle) * d);
      if (x >= 0 && y >= 0 && x < rule(23, 0) && y < rule(23, 1))
        await p.order("chasqui", { town: t.id, x, y });
    }
  },
};
const sumOf = (jobs) => jobs.reduce((n, j) => n + j.qty, 0);
