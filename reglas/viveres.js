import { intercept } from "./alcance.js";

// Same search as wheels, confined to roads after the first step.
export const SUPPLY_CART = 3;

export function column(m) {
  return (
    ["ataque", "refuerzo", "persecucion", "cruce"].includes(m.kind) &&
    m.troops.some((n, i) => i !== 3 && n > 0)
  );
}

// Inverse of the pack rule. Gun teams are busy pulling the guns.
export function roomFor(
  rule,
  troops,
  { each, mules = 0, dried = false },
  left,
) {
  const free = Math.max(0, mules - (troops[4] ?? 0) * rule(313));
  const carried =
    each * rule(292) + free * rule(295) * (dried ? rule(639, 3) : 1);
  return Math.max(0, Math.floor((carried - left) / (dried ? rule(639, 4) : 1)));
}

/**
 * @template T
 * @param {number[]} route
 * @param {number} now
 * @param {number} arrive
 * @param {(x:number,y:number)=>number} road
 * @param {(x:number,y:number,until:number)=>{ms:number,way:T}|undefined} ride
 */
export function catchUp(route, now, arrive, road, ride) {
  let onRoad = true;
  return intercept(route, now, arrive, (x, y, until) => {
    if (!onRoad || !road(x, y)) {
      onRoad = false;
      return;
    }
    return ride(x, y, until);
  });
}
