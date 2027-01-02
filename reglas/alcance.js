// Preserve the original time of every turn. Rounding here can move a
// rendezvous across a cell boundary, even by several seconds.
/**
 * @param {number[]} route
 * @param {{x:number,y:number,passed:number}} point
 * @param {{depart:number,arrive:number}} march
 * @param {number} now
 */
export function remainingRoute(route, point, march, now) {
  const { x, y, passed } = point;
  const fraction =
    (now - march.depart) / Math.max(1, march.arrive - march.depart);
  return [
    x,
    y,
    0,
    ...route
      .slice(passed)
      .map((v, n) =>
        n % 3 === 2 ? (v - 10000 * fraction) / (1 - fraction) : v,
      ),
  ];
}

// Each leg may cover several cells. Visit their time intervals in order,
// including a short straight march with no turns. No monotonicity assumption:
// a faster column can pass a town and then get away again.
/**
 * @template T
 * @param {number[]} route
 * @param {number} now
 * @param {number} arrive
 * @param {(x:number,y:number,until:number)=>{ms:number,way:T}|undefined} ride
 */
export function intercept(route, now, arrive, ride) {
  const time = (share) => now + (share / 10000) * (arrive - now);
  for (let n = 3; n < route.length; n += 3) {
    const [x, y, a, u, v, b] = route.slice(n - 3, n + 3);
    const cuts = [0, 1];
    for (const [from, to] of [
      [x, u],
      [y, v],
    ]) {
      for (
        let edge = Math.floor(Math.min(from, to) + 0.5) + 0.5;
        edge < Math.max(from, to);
        edge++
      )
        cuts.push((edge - from) / (to - from));
    }
    cuts.sort((p, q) => p - q);
    for (let i = 1; i < cuts.length; i++) {
      if (cuts[i] <= cuts[i - 1]) continue;
      const t = (cuts[i] + cuts[i - 1]) / 2;
      const col = Math.round(x + (u - x) * t),
        row = Math.round(y + (v - y) * t);
      const end = Math.ceil(time(a + (b - a) * cuts[i])) - 1;
      if (end <= now) continue;
      const found = ride(col, row, end);
      if (!found) continue;
      const at = Math.max(
        now + Math.max(1000, Math.ceil(found.ms)),
        Math.floor(time(a + (b - a) * cuts[i - 1])) + 1,
      );
      if (at <= end && at < arrive)
        return { at, x: col, y: row, way: found.way };
    }
  }
}
