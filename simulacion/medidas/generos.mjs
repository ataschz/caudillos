// The wares of each region in the towns of those who play: who makes them, who
// has some, and what it costs not to. Only once the general revision began.
import { rule } from "../mundo.mjs";
import { sum } from "../jugadores.mjs";

const CRAFT = 34;
export default {
  id: "generos",
  what: "Oficios, vicios y ropa en los pueblos de los que juegan",
  begin() {},
  day({ players }) {
    // As they were the last time that somebody of them came in.
    const towns = [...players.values()]
      .filter((p) => !p.gone)
      .flatMap((p) => p.now?.towns ?? [])
      .filter((t) => !t.city && t.region);
    if (!towns.length) return null;
    const many = (test) => towns.filter(test).length;
    const armed = towns.filter((t) => sum(t.troops.slice(0, 3)) > 0);
    return {
      pueblos: towns.length,
      conOficio: many((t) => t.levels[CRAFT] > 0),
      niveles: sum(towns.map((t) => t.levels[CRAFT])),
      daPorHora: Math.round(
        sum(
          towns.map((t) => {
            const ware = rule(630, rule(13, t.x, t.y) % 32) - 1;
            return ware < 0 || !t.levels[CRAFT]
              ? 0
              : Math.max(0, rule(631, t.levels[CRAFT], ware));
          }),
        ),
      ),
      vicios: [0, 1, 2, 3].map((n) => many((t) => t.region.vices === n)),
      guardado: [0, 1, 2, 3, 4, 5, 6].map((w) =>
        Math.round(sum(towns.map((t) => t.wares.stock[w]))),
      ),
      conTropa: armed.length,
      sinRopa: armed.filter((t) => t.region.naked > 0.5).length,
      oroDeMas: Math.round(sum(towns.map((t) => t.region.disgrace))),
      recargo: sum(towns.map((t) => t.region.far)) / towns.length,
    };
  },
};
