// Goes for a historic city once there are soldiers enough for its garrison.
import { DAY, clock, rule } from "../mundo.mjs";
import { far, sum } from "../jugadores.mjs";

export default {
  id: "ciudades",
  what: "Junta tropa y va por una ciudad histórica",
  ops: ["marchar"],
  chance: { medio: 0.15, fuerte: 0.4 },
  async visit(p) {
    const [t] = p.towns;
    if (p.fighting() || p.memo.city > clock.now - 2 * DAY) return;
    const mine = p.spare(t, 0.2);
    if (sum(mine) < 30) return;
    const goal = (await p.map()).towns
      .filter((place) => place[3] && place[4] !== p.leader.faction)
      .map((place) => ({
        place,
        d: far(t, place),
        foe: p.power([2, 3, 4].map((k) => rule(25, place[3], k))),
      }))
      .filter(({ d, foe }) => d < 45 && p.power(mine) > 1.5 * foe)
      .sort((a, b) => a.d - b.d)[0];
    if (!goal) return;
    p.memo.city = clock.now;
    await p.march(t, "ataque", mine, goal.place[1], goal.place[2]);
  },
};
