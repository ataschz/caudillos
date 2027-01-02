// Proposes pacts to the neighbours they know and takes those that are offered.
// Until the general revision the server does not know the order.
import { clock, DAY } from "../mundo.mjs";
import { far } from "../jugadores.mjs";

/** Three, as in the model on paper. */
const MANY = 3;
export default {
  id: "pacta",
  what: "Propone pactos a sus vecinos y acepta los que le ofrecen",
  ops: ["pactar"],
  chance: { liviano: 0.4, medio: 0.7, fuerte: 0.8 },
  async visit(p) {
    const [t] = p.towns;
    // Wherever the state tells it.
    const pacts = Object.values(p.now).find((part) => part?.recibidas);
    const have = pacts?.vigentes?.length ?? 0;
    for (const letter of pacts?.recibidas ?? [])
      if (have < MANY)
        await p.order("pactar", { town: t.id, que: "aceptar", id: letter.id });
    if (have + (pacts?.mandadas?.length ?? 0) >= MANY) return;
    const asked = (p.memo.pacts ??= {});
    const goal = (await p.map()).towns
      .filter((o) => !o[3] && o[6] && o[6] !== p.user)
      .filter((o) => !(asked[o[6]] > clock.now - 5 * DAY) && far(t, o) < 30)
      .sort((a, b) => far(t, a) - far(t, b))[0];
    if (!goal) return;
    asked[goal[6]] = clock.now;
    const offer = { town: t.id, que: "proponer", user: goal[6], parte: 0 };
    await p.order("pactar", offer);
  },
};
