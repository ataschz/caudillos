// Asks those of the same faction for help, and gives it. In the game a request
// is shown in the chat of the faction: here it is a list that they share.
import { clock } from "../mundo.mjs";
import { FIVE, sum } from "../jugadores.mjs";

const SOLDIERS = 5;
export default {
  id: "socorre",
  what: "Pide ayuda a su facción cuando lo atacan o le falta algo, y ayuda",
  ops: ["pedir", "apoyar"],
  chance: { liviano: 0.2, medio: 0.35, fuerte: 0.4 },
  async visit(p) {
    const [t] = p.towns;
    const board = (p.world.board ??= new Map());
    const open = p.now.apoyo?.open ?? [];
    const ask = async (what, n) => {
      if (open.some((r) => (r.what === SOLDIERS) === (what === SOLDIERS)))
        return;
      if (!(await p.order("pedir", { town: t.id, what, n: Math.floor(n) })))
        return;
      for (const r of p.now.apoyo?.open ?? [])
        board.set(r.id, { ...r, faction: p.leader.faction, owner: p.id });
    };
    if (p.now.threats.length) await ask(SOLDIERS, 20);
    else {
      const short = FIVE.slice(0, 4).find((r) => t.res[r] < 80);
      if (short !== undefined && t.levels[0] > 2) await ask(short, 150);
    }
    if (p.now.shield > clock.now) return;
    for (const [id, r] of board) {
      if (r.until < clock.now) board.delete(id);
      else if (r.faction === p.leader.faction && r.owner !== p.id && !r.met) {
        const troops = p.spare(t, 0.5);
        const gift =
          r.what === SOLDIERS
            ? sum(troops) >= 10 && {
                troops: cut(troops, Math.min(r.asked - r.sent, 15)),
              }
            : t.res[r.what] > 800 &&
              t.carts > 150 && { n: Math.min(r.asked - r.sent, 150) };
        if (!gift) continue;
        r.met = true;
        await p.order("apoyar", { town: t.id, pedido: id, ...gift });
        return;
      }
    }
  },
};
const cut = (troops, n) =>
  troops.map((have) => {
    const some = Math.min(have, n);
    n -= some;
    return some;
  });
