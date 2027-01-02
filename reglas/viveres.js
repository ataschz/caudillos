import { intercept } from "./alcance.js";

// Same search as wheels, confined to roads between the endpoints.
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

// A neighbouring road has to be on the same side of the river.
export function access(rule, x, y) {
  if (rule(58, x, y)) return true;
  for (let a = x - 1; a <= x + 1; a++)
    for (let b = y - 1; b <= y + 1; b++)
      if (rule(58, a, b) && rule(609, x, y, a, b)) return true;
  return false;
}

/**
 * @template T
 * @param {number[]} route
 * @param {number} now
 * @param {number} arrive
 * @param {Function} rule
 * @param {{x:number,y:number}} from
 * @param {number} ms
 * @param {(x:number,y:number)=>{ms:number,way:T}|undefined} ride
 */
export function catchUp(route, now, arrive, rule, from, ms, ride) {
  if (!access(rule, from.x, from.y)) return;
  return intercept(route, now, arrive, (x, y, until) => {
    if (Math.hypot(x - from.x, y - from.y) * ms * 0.5 > until - now) return;
    if (access(rule, x, y)) return ride(x, y);
  });
}
