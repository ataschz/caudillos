// What a battle is laid out from. Both the measures and the photos use it, so it
// imports nothing.
const [CREED, MUSTERED, SORTS] = [53, 55, 11];
export const [CALLED, GUNS, ENCLOSED] = [33, 40, 46];
/** Which arm each of the kinds belongs to, 0 a lancer, 1 a rifleman, 2 a rider. */
export const ARM = [0, 1, 2, 2, 2, 0, 1, 1, 0, 2, 2];

/** The setup that deploy and reckon read. `troops` are the common soldiers of the
 * line by arm and `kinds` the others, by their number from 1. */
export function setupOf({ ground, sides, town = 0, moat = 0 }) {
  const setup = new Array(MUSTERED + 2 * SORTS).fill(0);
  setup[0] = ground;
  sides.forEach((side, n) => {
    const at = 1 + n * 6;
    setup[at] = side.faction ?? 2;
    setup[at + 1] = 0;
    setup[at + 2] = 0;
    const arms = [...(side.troops ?? [0, 0, 0])];
    for (const [v, many] of Object.entries(side.kinds ?? {})) {
      arms[ARM[v - 1]] += many;
      setup[MUSTERED + n * SORTS + Number(v) - 1] = many;
    }
    arms.forEach((many, k) => {
      setup[at + 3 + k] = many;
    });
    setup[CREED + n] = side.creed ?? 0;
    setup[GUNS + n] = side.guns ?? 0;
  });
  if (town) {
    setup[13] = 1;
    for (let b = 0; b < 10; b++) setup[14 + b] = town;
    setup[ENCLOSED] = moat;
  }
  setup[CALLED] = sides[1].neighbours ?? 0;
  return setup;
}
