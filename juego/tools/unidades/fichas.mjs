// Whatever the card of a unit promises, fought: whom it beats and whom it loses
// to, each side with the same money and the prices of the land where that unit is
// recruited. What is added far from a port is not in them: it changes how many
// soldiers somebody can pay, and not whom each one is good against. `node tools/unidades/nivelar.mjs contras
// guardar` measures it and keeps it, and unidades-cruces.test.mjs looks at it.
import { PROVINCES, listed, markOf } from "./cruces.mjs";
import {
  GROUNDS,
  PLAIN,
  WOODED,
  enlist,
  fightOnce,
  rule,
  setupOf,
} from "./medir.mjs";

const only = (v) => ({ kinds: { [v]: 1 } });
const LINE = {
  lancers: { mix: [1, 0, 0] },
  rifles: { mix: [0, 1, 0] },
  riders: { mix: [0, 0, 1] },
};
/** Common soldiers of the arm of each one. */
const ARMS = Object.values(LINE);
const field = { grounds: PLAIN },
  woods = { grounds: WOODED },
  // A town with a ditch of level 4. Who attacks it and who is inside are not the
  // same thing, so they are never counted together.
  storm = { grounds: PLAIN, more: { town: 4, moat: 4 }, turns: [false] };
const closed = { ...LINE.rifles, closed: true },
  raid = { ...LINE.riders, creed: 9 };
/** At least so many of every hundred for who wins, and for who stands its ground. */
export const ENOUGH = {
  "le gana": [60, 100],
  aguanta: [40, 100],
  "pierde con": [0, 40],
};
/** What each one says: the unit, what happens, against whom and where, and the
 * words of its card that say so. */
export const CLAIMS = [
  [1, "le gana", "jinetes", LINE.riders, field, "Frena a los jinetes"],
  [
    1,
    "pierde con",
    "lanceros",
    LINE.lancers,
    field,
    "los lanceros y los fusileros de línea",
  ],
  [
    1,
    "pierde con",
    "fusileros",
    LINE.rifles,
    field,
    "los lanceros y los fusileros de línea",
  ],
  [
    2,
    "pierde con",
    "lanceros",
    LINE.lancers,
    field,
    "cualquier tropa de línea",
  ],
  [
    2,
    "pierde con",
    "fusileros",
    LINE.rifles,
    field,
    "cualquier tropa de línea",
  ],
  [2, "pierde con", "jinetes", LINE.riders, field, "cualquier tropa de línea"],
  [3, "le gana", "fusileros sueltos", LINE.rifles, field, "fusileros sueltos"],
  [
    3,
    "pierde con",
    "lanceros",
    LINE.lancers,
    field,
    "los lanceros y los jinetes",
  ],
  [
    3,
    "pierde con",
    "jinetes",
    LINE.riders,
    field,
    "los lanceros y los jinetes",
  ],
  [4, "le gana", "malón", raid, field, "malones"],
  [4, "le gana", "montoneros", only(5), field, "montoneros"],
  [4, "le gana", "gauchos", only(11), field, "gauchos"],
  [4, "le gana", "milicia a caballo", only(3), field, "milicia a caballo"],
  [4, "pierde con", "lanceros", LINE.lancers, field, "los lanceros"],
  [4, "pierde con", "fusileros en fila cerrada", closed, field, "fila cerrada"],
  [5, "le gana", "fusileros sueltos", LINE.rifles, field, "fusileros sueltos"],
  [5, "pierde con", "lanceros", LINE.lancers, field, "los lanceros"],
  [5, "pierde con", "fusileros en fila cerrada", closed, field, "fila cerrada"],
  [
    5,
    "pierde con",
    "fusileros detrás de una zanja",
    LINE.rifles,
    storm,
    "zanja",
  ],
  [6, "le gana", "jinetes en el monte", LINE.riders, woods, "monte"],
  [6, "pierde con", "fusileros", LINE.rifles, field, "los fusileros"],
  [7, "le gana", "montoneros", only(5), field, "montoneros"],
  [7, "le gana", "gauchos", only(11), field, "gauchos"],
  [7, "le gana", "milicia a caballo", only(3), field, "milicia a caballo"],
  [7, "pierde con", "jinetes", LINE.riders, field, "jinetes de línea"],
  [7, "pierde con", "fusileros en fila cerrada", closed, field, "fila cerrada"],
  [
    8,
    "aguanta",
    "jinetes",
    LINE.riders,
    field,
    "Aguanta de frente a los jinetes",
  ],
  [8, "pierde con", "montoneros", only(5), field, "montoneros"],
  [8, "pierde con", "granaderos a caballo", only(10), field, "granaderos"],
  [9, "le gana", "jinetes", LINE.riders, field, "los jinetes"],
  [9, "le gana", "milicia con lanza", only(1), field, "la milicia"],
  [9, "le gana", "milicia con fusil", only(2), field, "la milicia"],
  [9, "pierde con", "fusileros", LINE.rifles, field, "los fusileros"],
  [
    10,
    "le gana",
    "fusileros sueltos",
    LINE.rifles,
    field,
    "fusileros que no cerraron",
  ],
  [10, "pierde con", "lanceros", LINE.lancers, field, "los lanceros"],
  [
    10,
    "pierde con",
    "fusileros en fila cerrada",
    closed,
    field,
    "fila cerrada",
  ],
  [11, "le gana", "fusileros en el monte", LINE.rifles, woods, "En el monte"],
  [11, "aguanta", "jinetes en el monte", LINE.riders, woods, "En el monte"],
  [11, "pierde con", "lanceros", LINE.lancers, field, "los lanceros"],
  [
    11,
    "pierde con",
    "jinetes a campo abierto",
    LINE.riders,
    field,
    "jinetes de línea",
  ],
].map(([unit, what, who, foe, where, says]) => ({
  foe,
  says,
  unit,
  what,
  where,
  who,
}));

/** Where each one is recruited, or Buenos Aires for the militia, that is of
 * everywhere. */
export const landsOf = (unit) => {
  const own = Object.keys(PROVINCES)
    .map(Number)
    .filter((p) => rule(672, p) === unit + 19);
  return own.length ? own : [1];
};
/** From a skirmish to an army of a hundred. */
const PURSES = [3000, 7000, 16_500];
/** How often each side of some fights wins them, with the same money and the
 * prices of a land. */
export async function bouts(list) {
  const fights = list.flatMap(({ a, b, lands, where }, at) =>
    lands.flatMap((land) =>
      (where.grounds ?? GROUNDS).flatMap((ground) =>
        PURSES.flatMap((money) =>
          (where.turns ?? [false, true]).map((turned) => {
            const sides = (turned ? [b, a] : [a, b]).map((side) => ({
              ...side,
              ...enlist(money, side, listed(land)),
            }));
            return {
              at,
              closed: sides.findIndex((s) => s.closed),
              setup: setupOf({ ground, sides, ...where.more }),
              turned,
            };
          }),
        ),
      ),
    ),
  );
  const out = await fightOnce(fights);
  return list.map((_, at) => {
    const mine = fights.flatMap((f, n) =>
      f.at === at ? [out[n].won !== f.turned] : [],
    );
    return Math.round((100 * mine.filter(Boolean).length) / mine.length);
  });
}
/** How often each one does what its card says, and the common one of its arm. */
export async function claims() {
  const got = await bouts(
    CLAIMS.flatMap(({ foe, unit, where }) =>
      [only(unit), ARMS[rule(670, unit + 19) - 2]].map((a) => ({
        a,
        b: foe,
        lands: landsOf(unit),
        where,
      })),
    ),
  );
  return CLAIMS.map((_, n) => got.slice(2 * n, 2 * n + 2));
}
export const KEPT = new URL("./fichas.json", import.meta.url);
/** As that of the crosses, with this one besides. */
export const cardsMark = () => markOf(["./fichas.mjs"]);
