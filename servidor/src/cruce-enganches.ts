import {
  type Moving,
  onwards,
  type Route,
  routeOf,
  whereabouts,
} from "./camino";
import type { March, Player, Town } from "./mundo";
import { hostile } from "./pactos";
import { type Dates, isOpen } from "./revision";

hostile("cruce", "No se salen al cruce");

export interface Borders {
  barred: (foe: Player, player: Player, now: number) => string;
  confront: (
    player: Player,
    foe: Player,
    city: boolean,
    now: number,
    act: string
  ) => void;
  pact: (a: string, b: string) => boolean;
  peace: (now: number) => boolean;
}

export function borders(env: Dates, world: Borders) {
  return {
    open: (now: number) => isOpen(env, now) && !world.peace(now),
    forbidden: (a: Player, b: Player, now: number) => !!world.barred(b, a, now),
    challenge: (a: Player, b: Player, now: number) =>
      world.confront(a, b, false, now, "cruce"),
    pact: world.pact,
  };
}

export const position = whereabouts;
export const road = routeOf;
export function remaining(march: Moving, now: number): Route {
  const { x, y, passed } = position(march, now);
  const fraction =
    (now - march.depart) / Math.max(1, march.arrive - march.depart);
  return [
    x,
    y,
    0,
    ...road(march)
      .slice(passed)
      .map((v, n) =>
        n % 3 === 2 ? Math.round((v - 10_000 * fraction) / (1 - fraction)) : v
      ),
  ];
}

export function delay(march: March, now: number, added: number, halt = false) {
  const route = remaining(march, now);
  const lasts = march.arrive - now + added;
  if (halt) {
    for (let i = 2; i < route.length; i += 3) {
      route[i] = Math.round(
        (added * 10_000 + route[i] * (lasts - added)) / lasts
      );
    }
    route.unshift(route[0], route[1], 0);
  }
  const next = onwards(march, now, route, lasts);
  march.arrive = next.arrive;
  march.trip.route = next.route;
  if (march.trip.told) {
    march.trip.told = Math.round(next.recast(march.trip.told));
  }
}

// The goods branch adds this optional load to marches.
export const wares = (trip: March["trip"]) =>
  (trip as { wares?: number[] }).wares;

interface Rescue {
  parte?: { afuera: number; cerrado: boolean; lealtad: number; comida: number };
  what: string;
}
export function siegeMessage({ trip }: March) {
  const letter: Rescue | undefined = trip.carta;
  const report = letter?.parte;
  if (letter?.what !== "auxilio" || !report) {
    return;
  }
  return `Pide ayuda. Afuera hay ${report.afuera}. El cerco está ${report.cerrado ? "cerrado" : "abierto"}. Lealtad: ${Math.floor(report.lealtad)}. Comida: ${Math.floor(report.comida)}.`;
}

// Recovered trade goods are not part of the seller's delivery.
export function unloadSpoils(town: Town, load?: number[]) {
  const stock = (town as { wares?: { stock: number[] } }).wares?.stock;
  if (stock && load) {
    for (const [k, v] of load.entries()) {
      stock[k] += v;
    }
  }
}
