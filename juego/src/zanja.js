import { luck } from "./barrio.js";
import { STRAIGHT } from "./plano.js";
import { land } from "./shore.js";
// The ditch and the palisade of a settlement, as they are seen: in the town, in
// peace, and in the battle, where they are rules. Those are in
// reglas/zanja.blood, which also says where the ring goes.

/** What the rules call a stretch of stakes. */
export const STAKES = 17;
/** Between two stakes. They stand shoulder to shoulder, as the real ones did:
 * each one is a little wider than this. */
export const STEP = 0.235;
/** How many kinds of stake there are in the sheet. */
const KINDS = 6;
const [BRINK, BANK] = [0.6, 2.1];
/** How long the bank takes to die away where the ditch stops. */
export const ROUND = 1.1;
/** The middle of the ditch, from the line of the stakes. */
export const MIDDLE = (BRINK + BANK) / 2;

/** What each level looks like, in the town and in the battle. The rules do not
 * know about it. In paces: how wide and how deep the ditch is and how high the
 * bank that was made with its earth, which is where the stakes stand. The widest
 * is near the 2.6 m by 1.75 of the ones of the frontier. Then how tall the
 * stakes are, how much they differ from each other, how many rails hold them
 * together, and how thick the posts of the gates are and how many beams they
 * carry. */
const LOOKS = [
  [1.0, 0.34, 0.1],
  [1.25, 0.58, 0.24],
  [1.5, 0.84, 0.38],
  [1.5, 0.86, 0.4, 0.8, 0.36, 0, 0.8, 0],
  [1.53, 0.9, 0.43, 0.87, 0.28, 0, 0.86, 1],
  [1.56, 0.94, 0.46, 0.93, 0.21, 1, 0.92, 1],
  [1.6, 0.98, 0.49, 0.99, 0.15, 1, 1, 2],
  [1.64, 1.03, 0.52, 1.06, 0.1, 2, 1.08, 2],
  [1.68, 1.08, 0.56, 1.13, 0.06, 2, 1.16, 3],
  [1.72, 1.14, 0.6, 1.2, 0.03, 2, 1.25, 4],
].map(([wide, deep, bank, tall, uneven, rails, post, beams]) => ({
  ...{ wide, deep, bank },
  ...{ tall, uneven, rails, post, beams },
}));
export const lookAt = (level) =>
  LOOKS[Math.max(1, Math.min(LOOKS.length, level)) - 1];

let rings;
/** The sides of the ring, seen from the comandancia: from one place to another
 * and whether they have stakes or are a gate. `rule` is the one of the engine. */
export function ring(rule) {
  return (rings ??= Array.from({ length: rule(374) }, (_, n) => {
    const [ax, az, bx, bz, parts] = [0, 1, 2, 3, 4].map((k) => rule(373, n, k));
    return { a: [ax, az], b: [bx, bz], gate: !parts };
  }));
}
/** The ring on a field of battle, where the town looks the other way. */
export const inBattle = (rule) => {
  const place = ([x, z]) => [13 - x, -14 - z];
  return ring(rule).map((side) => ({
    ...side,
    a: place(side.a),
    b: place(side.b),
  }));
};
// In peace there are more houses than in a battle, which is fought for the
// heart of the town, so the works go around the whole old part of it. Those who
// came later live outside. From the front, on the left, and back to it.
const NORTH = STRAIGHT ? -3 : -1.95;
const AROUND = [
  [-20, 33.2],
  [-33.2, 33.2],
  [-35, 31],
  [-35, 8.2],
  // Around the work of that corner, with its cattle and those who tend it.
  [-33.4, 6.2],
  [-28.2, 3],
  [-26.8, 0.6],
  [-26.8, NORTH + 1.4],
  [-26, NORTH],
  [-5.6, NORTH],
  [-3.4, 0.4],
  [-3.4, 31],
  [-5.2, 33.2],
  [-20, 33.2],
];
const AT_HOME = AROUND.slice(1).map((b, n) => ({ a: AROUND[n], b }));
/** How far something is from the ground that the works of a town take: below
 * zero, in the way. It goes from inside of the stakes to the end of the ditch. */
export function inTheWay(x, z) {
  let best = 99;
  for (const { a, b } of AT_HOME) {
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]],
      long = Math.hypot(dx, dz),
      out = [dz / long, -dx / long];
    const s = ((x - a[0]) * dx + (z - a[1]) * dz) / long,
      d = (x - a[0]) * out[0] + (z - a[1]) * out[1];
    best = Math.min(
      best,
      Math.hypot(
        Math.max(-s, s - long, 0),
        Math.max(-0.3 - d, d - BANK - 0.1, 0),
      ) || Math.max(-0.3 - d, d - BANK - 0.1),
    );
  }
  return best;
}

const turn = ({ a, b }) => Math.atan2(b[1] - a[1], b[0] - a[0]);
/** The ditch, in pieces that the ground can be painted from: where the line of
 * the stakes goes, and how each end closes. An end is the tangent of half the
 * turn towards the next side, or null where the ditch stops. `left` and `right`
 * say how far that is. */
export function trench(sides, free) {
  const all = sides.flatMap((side) => {
    if (side.gate) return [null];
    const { a, b } = side,
      long = Math.hypot(b[0] - a[0], b[1] - a[1]),
      // Short ones, so that they follow the hills.
      count = Math.ceil(long / 1.6),
      at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
      out = [(b[1] - a[1]) / long, (a[0] - b[0]) / long];
    return Array.from({ length: count }, (_, k) => {
      const [x, z] = at((k + 0.5) / count);
      if (free && !free(x + out[0] * 1.35, z + out[1] * 1.35, 1)) return null;
      return { a: at(k / count), b: at((k + 1) / count), out };
    });
  });
  // The ring begins and ends in the middle of the ditch.
  const end = (from, to) =>
    from === undefined || to === undefined
      ? 0
      : from && to && Math.tan((turn(to) - turn(from)) / 2);
  const runs = [[]];
  all.forEach((piece, n) => {
    if (!piece) return runs.push([]);
    const [from, to] = [end(all[n - 1], piece), end(piece, all[n + 1])];
    runs.at(-1).push({ ...piece, from, to });
  });
  // How far each piece begins and ends from where the ditch stops. One that goes
  // on, around the ring, does not.
  for (const run of runs) {
    let [left, right] = [
      run[0]?.from === null ? 0 : Infinity,
      run.at(-1)?.to === null ? 0 : Infinity,
    ];
    const size = ({ a, b }) => Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (const p of run) left = (p.left = left) + size(p);
    for (const p of run.toReversed()) right = (p.right = right) + size(p);
  }
  // A hole by itself, between two streets, is no ditch.
  return runs.filter((run) => run.length > 1).flat();
}
/** The stakes between two places. At first each one is as tall as it came and
 * stands more or less in line. */
export function stakes(a, b, { tall, uneven }) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]),
    count = Math.max(1, Math.round(long / STEP));
  return Array.from({ length: count }, (_, k) => {
    const t = (k + 0.5) / count,
      dice = luck(a[0] + k * 0.31, a[1], b[0]),
      loose = 0.03 + 0.4 * uneven;
    return {
      x: a[0] + (b[0] - a[0]) * t + (dice - 0.5) * loose * 0.6,
      z: a[1] + (b[1] - a[1]) * t + (((dice * 13) % 1) - 0.5) * loose,
      name: "estaca" + (1 + (Math.floor(dice * 97) % KINDS)),
      scale: tall * (1 + uneven * (dice - 0.5)),
      tone: 0.82 + 0.3 * ((dice * 7) % 1),
    };
  });
}
/** The rails that hold the stakes of a straight row, in short poles that can be
 * sorted with whoever walks by: from x, height, z to x, height, z. They are seen
 * on the side of the camera. `up` is the ground under a place. */
export function rails(a, b, { tall, rails: many }, up) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]),
    count = Math.ceil(long / 3.6),
    turned = b[0] > a[0] ? 1 : -1,
    [ox, oz] = [
      ((a[1] - b[1]) / long) * 0.15 * turned,
      ((b[0] - a[0]) / long) * 0.15 * turned,
    ];
  const at = (t, h) => {
    const [x, z] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    return [x + ox, up(x, z) + h, z + oz];
  };
  return [1.18, 0.52].slice(0, many).flatMap((h) =>
    Array.from({ length: count }, (_, k) => {
      // Trunks, not boards: no two meet at quite the same height.
      const [p, q] = [k, k + 1].map(
        (n) => tall * h + 0.08 * (luck(n, a[0], b[1] + h) - 0.5),
      );
      return [at(k / count, p), at((k + 1) / count, q)];
    }),
  );
}
/** The beams of a gate, one under the other and the last ones as braces, in the
 * same way. `p` and `q` are the feet of its posts. */
export function beams(p, q, { post, beams: many }) {
  const at = (t, h) =>
    [0, 1, 2].map((k) => p[k] + (q[k] - p[k]) * t + (k === 1 ? h * post : 0));
  return [
    [at(0, 2.16), at(1, 2.16)],
    [at(0, 1.96), at(1, 1.96)],
    [at(0, 1.45), at(0.2, 1.96)],
    [at(1, 1.45), at(0.8, 1.96)],
  ].slice(0, many > 2 ? 4 : many);
}
/** What is left where a stretch fell: stumps, and stakes on the ground. */
export function rubble(a, b) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]),
    count = Math.max(2, Math.round(long / 0.62));
  return Array.from({ length: count }, (_, k) => {
    const dice = luck(k, a[0], b[1]),
      t = (k + 0.2 + dice * 0.6) / count,
      off = (((dice * 31) % 1) - 0.5) * 1.5;
    return {
      x: a[0] + (b[0] - a[0]) * t + ((b[1] - a[1]) / long) * off,
      z: a[1] + (b[1] - a[1]) * t - ((b[0] - a[0]) / long) * off,
      name: "caida" + (1 + (Math.floor(dice * 53) % 3)),
      scale: 0.9 + 0.2 * dice,
      tone: 0.8 + 0.25 * ((dice * 7) % 1),
    };
  });
}
/** The gates: their two posts, that hold a beam. */
export const gates = (sides) =>
  sides.filter((side) => side.gate).map(({ a, b }) => [a, b]);

/** How far a place is from the middle of the ditch. */
export function digging(pieces) {
  const lines = pieces.map(({ a, b, out }) =>
    [a, b].map(([x, z]) => [x + out[0] * 1.2, z + out[1] * 1.2]),
  );
  return (x, z) => {
    let best = 99;
    for (const [[a, b], [c, d]] of lines) {
      if (Math.abs(a - x) > 5 || Math.abs(b - z) > 5) continue;
      const [dx, dz] = [c - a, d - b],
        t = ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz),
        k = Math.max(0, Math.min(1, t));
      best = Math.min(best, Math.hypot(x - a - dx * k, z - b - dz * k));
    }
    return best;
  };
}
const ease = (a, b, v) => {
  const k = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
/** How high the bank of the stakes is there: it ends where the ditch does. The
 * same slopes are in zanja-luz.js. */
export function mound(pieces, { bank, wide }) {
  return (x, z) => {
    for (const { a, b, out, left, right } of pieces) {
      if (Math.abs(a[0] - x) > 3 || Math.abs(a[1] - z) > 3) continue;
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]),
        d = (x - a[0]) * out[0] + (z - a[1]) * out[1],
        s = ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / long;
      if (Math.abs(d) > 1 || s < -0.05 || s > long + 0.05) continue;
      const end = Math.min(left + s, right + long - s),
        inside = ease(-0.25 - 0.75 * bank, -0.02, d),
        outside = ease(0.2, MIDDLE - 0.44 * wide, d);
      return bank * ease(0, ROUND, end) * inside * (1 - outside);
    }
    return 0;
  };
}
/** How deep the ground is there, for whoever goes down: 0 out of the ditch. He
 * is seen in front of its near wall, so he does not go all the way. */
export function depth(pieces, { deep }) {
  const DEEP = Math.min(0.5, deep * 0.6);
  return (x, z) => {
    for (const { a, b, out, from, to } of pieces) {
      if (Math.abs(a[0] - x) > 4 || Math.abs(a[1] - z) > 4) continue;
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]),
        d = (x - a[0]) * out[0] + (z - a[1]) * out[1],
        s = ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / long;
      if (d < BRINK - 0.1 || d > BANK + 0.1) continue;
      if (s < -(from ?? 0) * d || s > long + (to ?? 0) * d) continue;
      const wall = Math.min(d - BRINK + 0.1, BANK + 0.1 - d) / 0.5,
        end = Math.min(
          from === null ? 1 : 9,
          to === null ? 1 : 9,
          (from === null ? s : 9) / 0.5,
          (to === null ? long - s : 9) / 0.5,
        );
      return DEEP * Math.min(1, wall, Math.max(0, end));
    }
    return 0;
  };
}

const less = (part) => Math.round((1 - part) * 100);
/** What the works do at a level, in a line. */
export const worksAt = (rule, level) =>
  !level
    ? "Sin zanja"
    : level < rule(370)
      ? `La zanja frena un ${less(rule(372, 0, level))} % a pie y un ${less(rule(372, 1, level))} % a caballo`
      : `El palo a pique tapa un ${less(rule(376, level))} % de los tiros y cada tramo aguanta ${rule(371, level)}`;
/** What one sees that each level adds: see LOOKS. */
const ADDS = [
  "Cava la zanja y con la tierra levanta un terraplén.",
  "Zanja más ancha y más honda, y un terraplén más alto.",
  "La zanja y el terraplén llegan a su tamaño completo.",
  "Llegan los palos: un cerco de estacas sobre el terraplén.",
  "Palos más altos y un travesaño en cada portón.",
  "Palos más parejos, sujetos con una vara.",
  "Palos más altos y dos travesaños en cada portón.",
  "Palos más altos, sujetos con dos varas.",
  "Portones más grandes y reforzados, y palos más altos.",
  "Los palos más altos y parejos, y los portones más grandes.",
];
/** What the next level adds, in a line. Until there are stakes, when they come. */
export const worksNext = (rule, next) =>
  ADDS[next - 1] +
  (next < rule(370) ? ` Los palos llegan en el nivel ${rule(370)}.` : "");
/** And how that is fought, for its window. */
export const worksPanel = (rule, level) =>
  `<p>En la batalla rodea la comandancia y deja tres portones. Los tuyos pasan sin trabarse. Quien ataca entra por un portón o se mete en la zanja, y los jinetes son los que más la sufren.${
    level < rule(370)
      ? ""
      : " Para entrar por otro lado hay que abrir una brecha. El cañón la abre rápido y a mano lleva su tiempo."
  }</p>${
    level
      ? `<p>Rinde más con fusileros detrás. Si nadie dirige la batalla y son la mitad de tu tropa, la defensa rinde cerca de un ${Math.round(100 * rule(377, level))} % más.</p>`
      : ""
  }`;

/** All that a town in peace shows of its works. `path` says how far a street is,
 * which is where the gates are, and `solid` what already stands there: the
 * stakes end against a wall, and against the water. */
export function works({ rule, level, map, path, solid }) {
  if (!level) return null;
  // A street that goes along the stakes, and not through them, stays inside.
  const across = (x, z, [dx, dz], far) =>
    path(x, z) <= 0.1 &&
    path(x + dx * far, z + dz * far) <= 0.1 &&
    path(x - dx * far, z - dz * far) <= 0.1;
  // The field of the rules ends a little before the town does.
  const free = (x, z, r) =>
    land(map, x, Math.min(z, 30), r * 0.7) &&
    !solid.some((p) => Math.hypot(p.x - x, p.z - z) < p.r * 0.8 + r * 0.6);
  const ditch = trench(AT_HOME, (x, z, r) => path(x, z) > 0.1 && free(x, z, r)),
    posts = [],
    held = [],
    doors = [];
  if (level < rule(370)) return { ditch, posts, rails: held, gates: doors };
  const look = lookAt(level),
    up = mound(ditch, look),
    line = AT_HOME.flatMap(({ a, b }, side) => {
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]),
        out = [(b[1] - a[1]) / long, (a[0] - b[0]) / long];
      // The sides that go away from the camera are seen on edge. There the
      // stakes stand in two rows, so that they look like a wall.
      const apart = Math.abs(out[0]) > 0.9 ? 0.17 : 0;
      return stakes(a, b, look).map((o, k) => {
        const p = { ...o, x: o.x + (k % 2 ? apart : -apart), line: o.x };
        const street = across(p.x, p.z, out, 0.8);
        const open = !street && free(p.x, p.z, 0.25);
        return { ...p, side, street, open, y: up(p.x, p.z) };
      });
    });
  let last = null;
  for (let k = 0, n; k < line.length; k = n) {
    for (n = k + 1; n < line.length && line[n].open === line[k].open; n++);
    // A few loose stakes between two gaps are no wall.
    if (!line[k].open || n - k < 4) continue;
    const row = line.slice(k, n),
      [p, q] = [last, row[0]].map((o) => o && [o.x, o.z]);
    const gap = p ? Math.hypot(p[0] - q[0], p[1] - q[1]) : 0;
    // Where a street goes through, and it is not too wide for a beam. One stake
    // less is no way in: its two posts would stand on each other.
    if (
      gap > 0.7 &&
      gap < 5 &&
      line.slice(line.indexOf(last) + 1, k).some((o) => o.street)
    )
      doors.push([p, q]);
    last = row.at(-1);
    // The first one of each straight row carries the shade of all of it.
    for (let i = 0, j; i < row.length; i = j) {
      for (j = i + 1; j < row.length && row[j].side === row[i].side; j++);
      const part = row.slice(i, j),
        [first, end] = [part[0], part.at(-1)],
        ends = [first, end].map((o) => [o.line, o.z]),
        { a, b } = AT_HOME[first.side],
        // Half a step more, to where the next row begins.
        k = STEP / 2 / Math.hypot(b[0] - a[0], b[1] - a[1]),
        [dx, dz] = [(b[0] - a[0]) * k, (b[1] - a[1]) * k];
      first.shade = [
        [first.line - dx, first.z - dz],
        [end.line + dx, end.z + dz],
        part.reduce((sum, o) => sum + o.y, 0) / part.length,
      ];
      if (i < j - 1) held.push(...rails(...ends, look, up));
    }
    posts.push(...row);
  }
  return { ditch, posts, rails: held, gates: doors };
}
