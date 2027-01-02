// How the accounts of cuentas.mjs are read, without opening the world.
/** What is told apart for each good, next to the rest: made, and lost. */
export const [MADE, LOST] = ["hace ", "pierde "];
/** If it is one of the parts of the whole, and not something told apart. */
export const isPart = (k) =>
  !["produce", "horas", "lleno", "obra parada, horas"].includes(k) &&
  !k.startsWith(MADE) &&
  !k.startsWith(LOST);
