import {
  type Armoury,
  JERKY,
  noWares,
  outfitting as outfit,
  VICES,
  WARES,
  type Wares,
  waresSlots,
} from "../../reglas/generos.js";
import type { Army } from "./artilleria";
import { rule } from "./motor";

// The wares of each region in a town: what there is, what is spent and who is
// dressed with them. The sums are in reglas/generos.blood, and `live` makes them
// with everything else. Whoever needs to charge or to give any does it here,
// with the town up to date, and stores it after. For the other pieces this is
// told in docs/generos-interfaz.md.

/** What a town keeps of them, in its column `wares`. */
export interface Depot {
  /** The Saladero dries the meat instead of selling it. */
  dry?: number;
  /** The craft of the land is closed. */
  shut?: number;
  stock: Wares;
}
interface Keeper {
  wares: Depot;
}

export const DEPOT = `wares TEXT NOT NULL DEFAULT '${JSON.stringify({ stock: noWares() })}'`;
/** Whoever came after all of this began, and when: the others were here. And
 * what the way from a place to each port costs, which takes long to work out. */
export const ARRIVALS = `CREATE TABLE IF NOT EXISTS llegada (owner TEXT PRIMARY KEY, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS puerto (place TEXT PRIMARY KEY, survey INTEGER NOT NULL, near TEXT NOT NULL);`;

const STORE = 5;
const FOOT = 3;
/** The number of each thing that rule 639 tells. */
const [, , , DRIED, FILLING, UNASKED, SEIZED] = [0, 1, 2, 3, 4, 5, 6];
const told = (which: number) => rule(639, which);
/** Days in which nobody is asked for any of this. */
export const unasked = () => told(UNASKED);

const total = (list: number[]) => list.reduce((a, b) => a + b, 0);
const plus = (a: Wares, b: Wares, times = 1): Wares =>
  a.map((n, k) => n + times * (b[k] ?? 0));
/** Whether there is anything in a load. */
export const some = (wares: Wares | undefined): wares is Wares =>
  wares?.some((n) => n > 0) ?? false;
/** The same, without writing down a list of zeros. */
export const unlessNone = (wares: Wares | undefined) =>
  some(wares) ? wares : undefined;

/** Two loads that travel in the same carts, or nothing. */
export const loaded = (a: Wares = noWares(), b: Wares = noWares()) =>
  unlessNone(plus(a, b));

/** Whole units of one of them. */
export const wareOf = ({ wares }: Keeper, which: number) =>
  Math.floor(wares.stock[which] ?? 0);
export const holds = (town: Keeper, price: Wares) =>
  price.every((n, k) => town.wares.stock[k] >= n);
/** Takes them out, or tells what is missing and takes nothing. */
export function charge(town: Keeper, price: Wares) {
  const lacking = price.findIndex((n, k) => n > town.wares.stock[k]);
  if (lacking >= 0) {
    const n = Math.ceil(price[lacking] - wareOf(town, lacking));
    return `Te faltan ${n} de ${WARES[lacking].name}.`;
  }
  town.wares = { ...town.wares, stock: plus(town.wares.stock, price, -1) };
}
/** Puts them in, even if the store is full: they were already somebody's. */
export function credit(town: Keeper, load: Wares | undefined) {
  if (some(load)) {
    town.wares = { ...town.wares, stock: plus(town.wares.stock, load) };
  }
}
/** Puts in what fits. */
export function stowWares(town: Keeper & { levels: number[] }, load: Wares) {
  const cap = rule(4, town.levels[STORE]);
  const stock = town.wares.stock.map((n, k) =>
    Math.max(n, Math.min(cap, n + (load[k] ?? 0)))
  );
  town.wares = { ...town.wares, stock };
}

/** Different vices that are not missing in a town, from 0 to 3, for its loyalty.
 * It reads nothing but the town. What `live` leaves is the same, hour by hour. */
export const vicesOf = ({ wares, x, y }: Keeper & { x: number; y: number }) =>
  vicesIn(wares.stock, rule(632, rule(13, x, y) % 32) > 0);
/** And in any load, as that of a camp. */
export const vicesIn = (wares: Wares, chew = true) =>
  Math.min(
    3,
    wares.slice(0, VICES).filter((n, k) => n > 0 && (chew || k < VICES - 1))
      .length
  );
/** What there is to eat, with the dried meat as the food that it replaces. */
export const larder = ({ res, wares }: Keeper & { res: number[] }) =>
  res[0] + wares.stock[JERKY] * told(FILLING);
/** Dried meat that feeds as much as some food. */
export const asJerky = (food: number) => Math.ceil(food / told(FILLING));
export const jerkyBack = (food: number) => Math.floor(food / told(FILLING));
export const driedFrom = () => told(DRIED);

/** What `live` reads of a town, and what it leaves. */
export const slotsOf = (town: Parameters<typeof waresSlots>[1]) =>
  waresSlots(rule, town);

/** What it takes to dress and arm somebody in a town today. */
export const outfitting = (
  { wares }: Keeper,
  needs: { cloth?: number; imports?: number; owned?: number; price: number },
  armoury: Armoury
) => outfit(rule, wares, needs, armoury);

/** Firearms that go with a rifleman or with a gun. */
export const arms = (kind: number) => rule(636, kind);
const armsOf = (rifles: number, guns: number) =>
  rifles * arms(3) + guns * arms(3.5);
/** What a smithy mends of the arms of those who fell, and what whoever beat them
 * takes. */
export const mended = (rifles: number, smithy: number) =>
  Math.floor(armsOf(rifles, 0) * rule(638, smithy));
export const seized = (rifles: number, guns: number) =>
  Math.floor(armsOf(Math.max(0, rifles), Math.max(0, guns)) * told(SEIZED));

/** Soldiers on foot or on horseback among some troops, who wear clothes. */
export const clad = (troops: Army | number[]) => total(troops.slice(0, FOOT));

/** What whoever plunders a town finds of each, once what is hidden is taken out.
 * As much is hidden as of any good, for what it is worth. */
export const exposed = ({ wares }: Keeper, hidden: number): Wares =>
  wares.stock.map((n, k) =>
    Math.max(0, Math.floor(n - hidden / Math.max(1, rule(633, k))))
  );
