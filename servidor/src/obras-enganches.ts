// Until the goods of each region arrive (servidor/src/generos.ts), this stands
// for the part of them that the great works need, with the same names and shapes
// as docs/generos-interfaz.md. When they do, this file goes away.

/** Names of the goods, by their number. */
export const WARES = [
  "tobacco",
  "liquor",
  "yerba",
  "coca",
  "cloth",
  "jerky",
  "imports",
] as const;
type Ware = (typeof WARES)[number];
const NAMES = [
  "tabaco",
  "aguardiente",
  "yerba",
  "coca",
  "tejidos",
  "tasajo",
  "efectos de ultramar",
];
export interface Wares {
  dry: number;
  free: number;
  shut: number;
  stock: number[];
}
export const WARED =
  'wares TEXT NOT NULL DEFAULT \'{"stock":[0,0,0,0,0,0,0],"free":0,"shut":0,"dry":0}\'';

interface Place {
  wares: Wares;
}
/** So much of some goods, in the order of the list. */
export const bill = (price: Partial<Record<Ware, number>>) =>
  WARES.map((name) => price[name] ?? 0);

/** Takes them, or says what is missing and takes nothing. */
export function charge({ wares }: Place, price: number[]) {
  const lack = price.flatMap((n, i) => {
    const short = Math.ceil(n - Math.floor(wares.stock[i]));
    return short > 0 ? [`${short} de ${NAMES[i]}`] : [];
  });
  if (lack.length) {
    return `Te falta ${lack.join(" y ")}.`;
  }
  wares.stock = wares.stock.map((n, i) => n - price[i]);
}
/** Gives them back, even if they do not fit in the store. */
export function credit({ wares }: Place, load: number[]) {
  wares.stock = wares.stock.map((n, i) => n + load[i]);
}
