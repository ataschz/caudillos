// Keeps in each of their other towns the soldiers that it asks for: one for
// every six neighbours and fifteen at least. Half of those who may have more
// than one do it, drawn by lot, so the two halves can be compared.
import { clock, rule } from "../mundo.mjs";
import { FIVE, sum, WORKS } from "../jugadores.mjs";

const LANCER = 2;

export default {
  id: "cuida",
  what: "Deja guarnición en los otros pueblos que tiene",
  ops: ["marchar"],
  chance: { liviano: 0.5, medio: 0.5, fuerte: 0.5 },
  async visit(p) {
    const [first, ...more] = p.towns;
    p.memo.keeps = {};
    const sent = (p.memo.sent ??= {});
    for (const { id } of more) {
      const t = p.town(id);
      const need = rule(560, Math.floor(t.people));
      // Nobody takes them from there for something else: see `spare`.
      p.memo.keeps[id] = need;
      const training = t.jobs.filter((j) => j.kind === "tropa").length;
      const missing = need - sum(t.troops.slice(0, 3));
      if (missing <= 0 || training || sent[id] > clock.now) continue;
      const prices = FIVE.map((r) => rule(8, LANCER, r, p.leader.faction));
      const count = Math.floor(
        Math.min(
          missing,
          50,
          t.levels[WORKS.BARRACKS] ? t.folk[7] : 0,
          ...prices.map((v, r) => (v ? t.res[r] / v : 50)),
        ),
      );
      if (
        count > 0 &&
        (await p.order("entrenar", { count, town: id, what: LANCER })) &&
        count === missing
      )
        continue;
      let left = missing - Math.max(0, count);
      const troops = p.spare(p.town(first.id), 0.2).map((n) => {
        const some = Math.min(n, left);
        left -= some;
        return some;
      });
      if (
        sum(troops) &&
        (await p.order("marchar", {
          hero: false,
          kind: "refuerzo",
          play: false,
          town: first.id,
          troops,
          x: t.x,
          y: t.y,
        }))
      )
        // Until these are there, no more.
        sent[id] = Math.max(
          ...p.now.marches
            .filter((m) => m.kind === "refuerzo")
            .map((m) => m.arrive ?? m.end ?? 0),
          clock.now + 3_600_000,
        );
    }
  },
};
