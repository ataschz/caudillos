// What war costs: where all that they make goes, for those who besiege and for
// the others who play as much. See cuentas.mjs.
import { account } from "../cuentas.mjs";
import { CLASSES } from "../jugadores.mjs";

export default {
  id: "guerra",
  what: "A dónde va lo que producen los que sitian y los demás",
  day({ people, players }) {
    const out = {};
    for (const [id, p] of players) {
      if (p.gone) continue;
      // Everybody's accounts begin the first night that they are seen.
      const { book } = p;
      if (book) p.book = {};
      else account(p);
      const has = people.get(id);
      if (!book?.horas || !has || !(p.kind in CLASSES)) continue;
      const side = Object.keys(p.memo.besieged ?? {}).length
        ? "sitia"
        : "resto";
      const into = (out[`${p.kind}|${side}`] ??= {
        n: 0,
        tropa: 0,
        cuentas: {},
      });
      into.n++;
      into.tropa += has.troops;
      for (const [k, v] of Object.entries(book))
        into.cuentas[k] = (into.cuentas[k] ?? 0) + v;
    }
    return out;
  },
};
