// Run from servidor. Only totals leave memory.
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { pathfinder } from "../../juego/src/caminos.js";
import { intercept } from "../../reglas/alcance.js";
import { rules } from "../tests/past.mjs";

const rule = await rules(),
  way = pathfinder(
    await WebAssembly.compile(readFileSync("../reglas/engine.wasm"))
  );
const {
  at,
  tables: { town, player, march },
} = JSON.parse(gunzipSync(readFileSync(process.argv[2])));
const parse = (v) => (typeof v === "string" ? JSON.parse(v) : v);
const people = new Map(player.map((p) => [p.id, parse(p.leader).faction]));
const towns = town
  .filter((t) => people.has(t.owner))
  .map((t) => {
    const troops = parse(t.troops),
      far = rule(53, 0, parse(t.levels)[8] || 0);
    const pace = Math.min(
      ...troops
        .slice(0, 3)
        .map((count, k) =>
          count
            ? rule(12, k + 2, people.get(t.owner), 0) * 1000
            : Number.POSITIVE_INFINITY
        )
    );
    return { ...t, far, pace };
  });
const active = march.filter(
  (m) => m.depart <= at && at < m.arrive && people.has(m.owner)
);
const wagons = active.filter((m) =>
  ["comercio", "venta", "abasto"].includes(m.kind)
);
const totals = {
  viajes: active.length,
  carretas: wagons.length,
  sinEscolta: wagons.filter((m) => !parse(m.troops).some(Boolean)).length,
  visibles: 0,
  alcanzables: 0,
  chasquis: 0,
  visiblesAhora: 0,
  alcanzablesAhora: 0,
};
for (const m of active) {
  const route = parse(m.trip)?.route ?? [m.fx, m.fy, 0, m.x, m.y, 10_000];
  const rider = m.kind === "chasqui";
  if (rider) {
    totals.chasquis++;
  }
  let seen = false,
    caught = false,
    here = false,
    can = false;
  for (const { x, y, owner, far, pace } of towns) {
    if (owner === m.owner) {
      continue;
    }
    for (let i = 3; i < route.length; i += 3) {
      const [a, b, t, c, d, u] = route.slice(i - 3, i + 3);
      const dx = c - a,
        dy = d - b;
      const f = Math.max(
        0,
        Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))
      );
      if (Math.hypot(a + f * dx - x, b + f * dy - y) > far) {
        continue;
      }
      seen = true;
      const start = m.depart + (t / 10_000) * (m.arrive - m.depart),
        end = m.depart + (u / 10_000) * (m.arrive - m.depart);
      const q = (at - start) / (end - start);
      const visible =
        q >= 0 && q < 1 && Math.hypot(a + q * dx - x, b + q * dy - y) <= far;
      here ||= visible;
      if (rider || !Number.isFinite(pace)) {
        continue;
      }
      function reaches(k) {
        const now = start + k * (end - start);
        const rest = [
          a + k * dx,
          b + k * dy,
          0,
          ...route
            .slice(i)
            .map((n, j) =>
              j % 3 === 2
                ? ((m.depart + (n / 10_000) * (m.arrive - m.depart) - now) *
                    10_000) /
                  (m.arrive - now)
                : n
            ),
        ];
        return !!intercept(rest, now, m.arrive, (col, row, until) => {
          if (now + Math.hypot(col - x, row - y) * 0.5 * pace > until) {
            return;
          }
          const { cost } = way([x, y], [col, row]);
          if (cost >= 0) {
            return { ms: cost * pace };
          }
        });
      }
      if (visible) {
        can ||= reaches(q);
      }
      let lo = 0,
        hi = f;
      for (let j = 0; j < 20; j++) {
        const h = (lo + hi) / 2;
        if (Math.hypot(a + h * dx - x, b + h * dy - y) <= far) {
          hi = h;
        } else {
          lo = h;
        }
      }
      caught ||= reaches(hi);
    }
  }
  totals.visibles += +seen;
  totals.alcanzables += +caught;
  totals.visiblesAhora += +here;
  totals.alcanzablesAhora += +can;
}
console.log(totals);
