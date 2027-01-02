// Attacks the towns of other caudillos that look weaker, to sack them.
import { DAY, clock } from "../mundo.mjs";
import { far, sum } from "../jugadores.mjs";

export default {
  id: "saquea",
  what: "Ataca pueblos ajenos que parecen más débiles",
  ops: ["marchar"],
  chance: { liviano: 0.1, medio: 0.25, fuerte: 0.45 },
  async visit(p) {
    const [t] = p.towns;
    if (p.rnd() > 0.25 || p.fighting()) return;
    const mine = p.spare(t, 0.25);
    if (sum(mine) < 12) return;
    const hit = (p.memo.sacked ??= {});
    const prey = (await p.map()).towns
      .filter(
        ([id, , , city, faction, , user, , sheltered]) =>
          !city &&
          user &&
          !sheltered &&
          faction !== p.leader.faction &&
          !(hit[id] > clock.now - 3 * DAY),
      )
      .map((place) => ({ place, d: far(t, place) }))
      // What they see of a town is how big it is. They guess the rest.
      .filter(({ place, d }) => d < 30 && place[7] * 0.28 < p.power(mine))
      .sort((a, b) => a.d - b.d)[0];
    if (!prey) return;
    const [id, x, y] = prey.place;
    hit[id] = clock.now;
    await p.march(t, "ataque", mine, x, y);
  },
};
