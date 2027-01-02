// What a work would look like before it is paid for. Only a picture: it makes a
// copy of the town with another level, and nothing of it goes to the server.
import { stallAt, STALLS } from "../../reglas/negocios.js";
import {
  face,
  FIELDS,
  HOMES,
  LOOKOUTS,
  millOf,
  MOAT,
  pieces,
  sawsOf,
  SITES,
  spot,
  stage,
  workOf,
} from "./plano.js";

const [HOME, STORE, HOUSES, BARRACKS, TOWER, MARKET] = [0, 5, 6, 7, 8, 9],
  SAWMILL = 2,
  MINE = 3;
/** The town as it would be. `doing` are the places with works going on, which
 * stop being so where this one is already done. */
export const later = (t, { site, level, trade }, doing = []) => ({
  town: {
    ...t,
    levels: t.levels.with(site, level),
    shops:
      trade && STALLS.includes(site)
        ? STALLS.map((_, n) => t.shops?.[n] ?? 0).with(stallAt(site), trade)
        : t.shops,
  },
  doing: doing.filter((n) => n !== site),
});

/** Everything that stands in a town because of its levels, each thing by its
 * name and place. `rank` is how big the town is taken to be. */
function standing({ levels, land, shops }, { map, chapel, craft }, rank) {
  const list = pieces(map, levels, land, chapel, shops, rank, craft),
    put = (name, [x, z]) => list.push({ name, x, z });
  put(face(5, levels[HOUSES], rank) ?? "comandancia", SITES[HOME]);
  if (levels[STORE]) put("galpon", SITES[STORE]);
  if (levels[BARRACKS])
    put(face(7, levels[HOUSES], rank) ?? "cuartel", SITES[BARRACKS]);
  if (levels[MARKET]) put("pulperia", SITES[MARKET]);
  for (const at of HOMES.slice(0, Math.ceil(levels[HOUSES] / 2)))
    put(face(6, levels[HOUSES], rank), spot(...at));
  for (const at of LOOKOUTS.slice(0, Math.ceil(levels[TOWER] / 2)))
    put("mangrullo", spot(...at));
  for (const n of FIELDS)
    if (workOf(n, land) === MINE && millOf(n, levels[n]))
      put("tahona", millOf(n, levels[n]));
    else if (levels[n] && workOf(n, land) === SAWMILL)
      for (const { at, high } of sawsOf(n, levels[n]))
        put(high ? "caballete" : "burro", at);
  // Every level of these works looks different: see src/zanja.js.
  if (levels[MOAT])
    for (const at of [
      [-36.4, 20],
      [-20, 34.6],
      [-16.6, -3.3],
      [-2, 15.7],
    ])
      put("zanja" + levels[MOAT], at);
  return new Map(
    list.map((p) => [[p.name, p.x.toFixed(1), p.z.toFixed(1)].join(), p]),
  );
}
/** What would be seen that is not there now: the places where something shows
 * up, and the size of the town if it becomes another. Null if nothing does. */
export function news(before, after, where) {
  const [was, rank] = [stage(before.levels), stage(after.levels)],
    now = standing(before, where, was),
    then = standing(after, where, was),
    spots = [...then].flatMap(([key, p]) => (now.has(key) ? [] : [[p.x, p.z]]));
  if (!spots.length && rank === was) return null;
  return { spots, grown: rank === was ? null : rank };
}
/** Those things that show up by the place itself. The ditch is everywhere. */
export const risen = ({ spots }, site) =>
  site === MOAT
    ? []
    : spots.filter(
        ([x, z]) => Math.hypot(x - SITES[site][0], z - SITES[site][1]) < 9,
      );
/** What the camera has to fit to see it: x, z, x, z. */
export function around(seen, site) {
  const near = risen(seen, site),
    // A town that becomes a villa changes from side to side.
    all = near.length ? near : seen.spots;
  if (!all.length) return [-30, 0, -2, 28];
  const [xs, zs] = [0, 1].map((k) => all.map((p) => p[k]));
  return [
    Math.min(...xs) - 5,
    Math.min(...zs) - 6,
    Math.max(...xs) + 5,
    Math.max(...zs) + 4,
  ];
}
