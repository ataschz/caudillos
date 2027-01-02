// Which figure plays each part, and what it is told about what goes on.
import { chance, chips, foresee, glide } from "./actuar.js";
import { inField, isMilitia, reformed } from "./unidades.js";

const TROOP = [
  null,
  { rider: "peon" },
  { rider: "lancero" },
  { rider: "fusilero" },
  { rider: "jinete", mount: "caballo" },
];
/** The troop in which each faction beats the rest, by faction. It has a figure
 * of its own, and is the one that the smithy makes the most of. */
const PRIDE = [
  { k: 4, rider: "coracero", coat: [0.4, 0.25, 0.17] },
  { k: 3, rider: "veterano" },
  { k: 4, rider: "colorado", coat: [0.62, 0.3, 0.16] },
  { k: 2, rider: "litoral" },
  { k: 2, rider: "montonero" },
];
/** What the rules write on a neighbour who took up arms. */
const LEVY = -1;
/** Troops that show what the smithy made. */
const DRESSED = new Set([2, 3, 4]);
/** Is this kind the pride of that faction? From 5 on, the same factions with
 * their second colour. */
const pride = (civ, k) => {
  const p = civ < 10 && PRIDE[civ % 5];
  return p && p.k === k ? p : null;
};
/** What a soldier wears: his faction, and the arms and clothing that the
 * smithies of his side made, or null for the plain figure. The rules keep those where a town game has its
 * goods, so they only mean this in a battle. */
export function gala(w, o, rule) {
  if (!DRESSED.has(o.k) || (o.warrior && !o.leader)) return null;
  // Neighbours who took up arms fight without any of it, as in `regular` of the rules.
  const kind = inField(w[o.i + 11]);
  if (w[o.i + 11] === LEVY || (rule && isMilitia(rule, kind))) return null;
  const at = o.team === 1 ? 16 : 4,
    level = (n) =>
      w[31] === -1 ? Math.max(0, Math.min(3, Math.floor(w[at + n]) || 0)) : 0;
  // A caudillo rides as the best of his men.
  // Nor do the militia and the units of each land look like the pride of a faction.
  const own = !!o.leader || (!o.saddled && !kind && !!pride(o.civ, o.k)),
    armas = level(0),
    ropa = level(1);
  return own || armas || ropa ? { own, armas, ropa } : null;
}
/** A lancer on horseback: all of them in the battles of the world, except for the
 * neighbours and for those of a battle from before. */
export const saddled = (w, i) =>
  w[i] === 2 && w[i + 11] !== LEVY && reformed(w);
const SPEAR = { long: 2.7, hold: 0.95, high: 1.3, side: 0.27 };
/** Where the lance of a rider goes, as two ends [x, y, z] and where its pennant
 * begins. He carries it upright and lowers it on whoever is in front. */
export function spear(o, w, dt) {
  const j = w[o.i + 7],
    near =
      j &&
      w[j] > 0 &&
      Math.hypot(w[o.i + 2] - w[j + 2], w[o.i + 3] - w[j + 3]) < 6.5,
    goal = near ? 1.45 : w[o.i + 18] === 1 ? 0.42 : 0.1;
  o.couch =
    (o.couch ?? goal) + (goal - (o.couch ?? goal)) * Math.min(1, dt * 5);
  const [s, c] = [Math.sin(o.angle), Math.cos(o.angle)],
    { long, hold, high, side } = SPEAR,
    at = (d) => [
      o.x - c * side + s * Math.sin(o.couch) * d,
      (o.y ?? 0) + high + Math.cos(o.couch) * d,
      o.z + s * side + c * Math.sin(o.couch) * d,
    ];
  return [at(-hold), at(long - hold - 0.42), at(long - hold)];
}
/** The kind of a field gun in the rules. */
export const CANNON = 3.5;
/** Soldiers on a battlefield are larger than life, to tell them apart from far
 * away. In the town, where they pass by the doors, nobody is. */
export const TROOPER = 0.92;
const LEADER = { rider: "caudillo", mount: "caballo" };
const PEOPLE = new Set(
  "peon lancero fusilero vecino paisano mujer cura".split(" "),
);
const BEASTS = new Set("caballo vaca oveja perro gallina nandu".split(" "));
// Clothes that take no colour of a faction: linen, more or less washed.
const LINEN = [
  [1.04, 1.02, 0.98],
  [0.92, 0.88, 0.8],
  [0.8, 0.78, 0.74],
  [0.98, 0.92, 0.82],
];
// Oxen under a yoke, and what they pull. The numbers are where each one goes
// from the axle, across and ahead.
const TEAMS = {
  carro: ({ coat }) => ({
    cart: "carreta",
    shift: -0.8,
    crew: [
      { model: "buey", at: [0.4, 1.86], coat },
      { model: "buey", at: [-0.4, 1.86], coat: coat.map((c) => c * 0.86) },
    ],
  }),
  arado: ({ coat }) => ({
    cart: "arado",
    crew: [
      { model: "buey", at: [0.4, 1.56], coat },
      { model: "buey", at: [-0.4, 1.56], coat: coat.map((c) => c * 1.2) },
      {
        model: "paisano",
        at: [0, -0.98],
        coat: LINEN[1],
        team: [0.5, 0.36, 0.26],
      },
    ],
  }),
};
// A field gun, seen from the muzzle: two who serve it, one with the rammer, and
// the mules that brought it, behind and looking the other way.
const GUNNERS = [
  ["fusilero", 0.86, -0.5],
  ["peon", -0.84, 0.2],
  ["fusilero", -0.5, -1.7],
];
const MULES = [
  [0.4, -3.05, [0.5, 0.42, 0.36]],
  [-0.4, -3.05, [0.62, 0.54, 0.46]],
];
/** Wheels the team round: it pulls ahead, and leaves the gun in front. */
function battery(o, going, dt, dead) {
  const goal = going ? 1 : 0;
  o.wheel ??= goal;
  o.wheel += Math.max(-dt / 1.6, Math.min(dt / 1.1, goal - o.wheel));
  const about = Math.PI * o.wheel * o.wheel * (3 - 2 * o.wheel);
  return {
    cart: "canon",
    gun: true,
    about,
    crew: [
      ...GUNNERS.map(([model, ...at]) => ({
        model,
        at,
        angle: o.angle,
        coat: linen(o.seed + at[0]),
        dead,
      })),
      ...(dead
        ? []
        : MULES.map(([x, z, coat]) => ({
            model: "caballo",
            at: [x, z],
            angle: o.angle + about + Math.PI,
            coat,
          }))),
    ],
  };
}
const linen = (seed) => LINEN[Math.floor(Math.abs(seed) * 13) % LINEN.length];
// How nimble each one is: larger settles sooner.
const NIMBLE = {
  4: 9,
  jinete: 8,
  caballo: 6,
  vaca: 5,
  buey: 5,
  nandu: 9,
  carro: 4,
  arado: 4,
  [CANNON]: 4,
};

/** How far apart two who fight hand to hand are seen. The rules bring them chest
 * to chest, and then every lunge went through the other. */
const ARM = 2,
  HORSE = 0.35;

const rides = (w, i) => w[i] === 4 || saddled(w, i);

/** What a unit steps back from the one in front, only to be seen. */
export function room(o, w, i, dt) {
  const j = w[i + 7],
    foe = j && w[j] > 0 && w[j] <= 4 && w[j + 1] !== w[i + 1] && w[j + 1] !== 2;
  let bx = 0,
    bz = 0;
  if (foe && w[i] <= 4 && w[i] !== 3) {
    const dx = w[i + 2] - w[j + 2],
      dz = w[i + 3] - w[j + 3],
      far = Math.hypot(dx, dz) || 1,
      apart = ARM + (rides(w, i) + rides(w, j)) * HORSE,
      back = Math.min(0.6, Math.max(0, apart - far) / 2);
    bx = (dx / far) * back;
    bz = (dz / far) * back;
  }
  const soft = 1 - Math.exp(-dt * 6);
  o.bx = (o.bx ?? 0) + (bx - (o.bx ?? 0)) * soft;
  o.bz = (o.bz ?? 0) + (bz - (o.bz ?? 0)) * soft;
  return [o.bx, o.bz];
}

/** Is an enemy horse coming at this one, who stands and waits? */
export function rushed(w, i, all) {
  return all.some((j) => {
    if (!rides(w, j) || w[j + 18] !== 1) return false;
    if (w[j + 1] === w[i + 1] || w[j + 1] === 2) return false;
    const dx = w[i + 2] - w[j + 2],
      dz = w[i + 3] - w[j + 3],
      far = Math.hypot(dx, dz);
    // It has to come this way, not go by.
    return far > 1.4 && far < 7 && dx * w[j + 16] + dz * w[j + 17] > 0.7 * far;
  });
}

/** What there is to see of the one in front: the rider who charges, and the
 * rifle with somebody upon it. */
export function facing(w, i) {
  const j = w[i + 7];
  if (!j || !(w[j] > 0) || w[j + 1] === w[i + 1] || w[j + 1] === 2) return {};
  const far = Math.hypot(w[i + 2] - w[j + 2], w[i + 3] - w[j + 3]),
    man = w[j] <= 4;
  return {
    charge: rides(w, i) && far < 9,
    near: w[i] === 3 && man && far < 1.6,
  };
}

/** Takes a unit to where the rules put it, without jerks. */
export function march(o, x, z, w, i, dt) {
  const [bx, bz] = room(o, w, i, dt);
  glide(
    o,
    x + bx,
    z + bz,
    dt,
    Math.atan2(w[i + 16], w[i + 17]) || 0,
    w[i + 18] === 1,
    NIMBLE[o.saddled ? 4 : o.k] ?? 13,
  );
}

/** A unit of a battle, alive. */
export function soldier(figures, o, game, dt, lag, tint) {
  const { w } = game,
    { i, k } = o;
  o.gala ??= gala(w, o, game.rule);
  const state = w[i + 18],
    cooldown = w[i + 10],
    { due, engaged } = foresee(w, i, lag);
  // Below zero it only counts how long he has gone without a blow.
  const struck =
      o.cooldown !== undefined && cooldown > Math.max(0, o.cooldown) + 0.3,
    // Wounds of a crowd come all the time. Only some of them show.
    hurt = w[i + 4] < (o.life ?? 0) - 3 && (o.ached ?? 9) > 0.9;
  o.cooldown = cooldown;
  o.life = w[i + 4];
  o.ached = hurt ? 0 : (o.ached ?? 9) + dt;
  // Relief, once nobody is left in front.
  o.fought = engaged ? 0 : (o.fought ?? 99) + dt;
  const cheer =
    (w[2] > 0 && w[2] - 1 === o.team) ||
    (o.fought > 0.7 && o.fought < 2.4 && o.seed < 0.5 && !w[i + 7]);
  // A look around now and then is enough.
  if (
    k === 2 &&
    !o.warrior &&
    !o.saddled &&
    (o.looked = (o.looked ?? o.seed) - dt) <= 0
  ) {
    o.looked = 0.2;
    o.brace = state === 0 && rushed(w, i, game.shown());
  }
  const gun = k === CANNON,
    who = gun
      ? { ...uniform(o, tint), ...battery(o, state === 1, dt) }
      : dressed(o, tint);
  return figures.add(o, who, {
    dt,
    moved: o.moved,
    pace: o.pace,
    ranged: k === 3,
    work: state === 2,
    due,
    engaged,
    wary: o.fought < 1.4,
    // Bringing up the team also makes a gun wait.
    struck: struck && (!gun || state === 3),
    hurt,
    cheer,
    brace: o.brace && state === 0 && !engaged,
    ...facing(w, i),
  });
}
/** One that fell. */
export function fallen(figures, o, dt, tint, alpha) {
  if (o.fall === undefined) {
    o.fall = (o.seed * 7) % 1;
    o.spin = o.lean = o.pitch = 0;
    // The blow turns each one a different way. A gun stays where it was.
    o.twist = o.k === CANNON ? 0 : (chance(o.seed * 41) - 0.5) * 1.9;
    o.down = 0;
  }
  if (o.down < 0.7) {
    const eased = (t) => t * t * (3 - 2 * t),
      was = eased(o.down / 0.7);
    o.down = Math.min(0.7, o.down + dt);
    o.angle += o.twist * (eased(o.down / 0.7) - was);
  }
  const who =
    o.k === CANNON
      ? { ...uniform(o, tint), ...battery(o, false, 0, true) }
      : dressed(o, tint);
  return figures.add(o, who, { dt, dead: true, pace: 0 }, alpha);
}
const dressed = (o, tint) =>
  o.warrior && !o.leader ? warrior(o, tint) : uniform(o, tint);
const uniform = (o, tint) => ({
  ...(o.leader ? LEADER : TROOP[o.saddled ? 4 : o.k]),
  ...(!o.leader && o.gala?.own && { rider: pride(o.civ, o.k).rider }),
  gala: o.gala,
  team: tint,
  coat: o.leader
    ? [1.22, 1.2, 1.16]
    : o.gala?.own
      ? (pride(o.civ, o.k).coat ?? o.coat)
      : o.coat,
  cloth: linen(o.seed),
  scale: TROOPER * (o.leader ? 1.06 : (o.bulk ?? 1)),
});

// The warriors of a nation ---------------------------------------------------

// Ponchos of undyed wool and indigo.
const WOOL = [
  [0.34, 0.4, 0.58],
  [0.96, 0.9, 0.78],
  [0.5, 0.38, 0.3],
  [0.42, 0.4, 0.4],
  [0.66, 0.34, 0.26],
];
/** Everybody on horseback, with a long lance. */
const warrior = (o, tint) => ({
  rider: "lanza",
  mount: "caballo",
  team: tint,
  coat: o.coat,
  cloth: WOOL[Math.floor(o.seed * 31) % WOOL.length],
  scale: TROOPER,
});

/** Somebody of a settlement: a neighbour, a soldier or an animal. */
export function neighbour(figures, a, dt) {
  const { kind } = a,
    leader = kind === "jinete" && a.go === "roam",
    who =
      kind === "jinete"
        ? leader
          ? LEADER
          : TROOP[4]
        : TEAMS[kind]
          ? TEAMS[kind](a)
          : PEOPLE.has(kind)
            ? { rider: kind }
            : BEASTS.has(kind)
              ? { mount: kind }
              : null;
  if (!who) return null;
  const o = (a.eye ??= { seed: a.seed, angle: a.angle });
  o.y = a.y ?? 0;
  glide(o, a.x, a.z, dt, a.angle, a.state === "walk", NIMBLE[kind] ?? 11);
  const troop = kind === "lancero" || kind === "fusilero" || kind === "jinete";
  const item = figures.add(
    o,
    {
      ...who,
      team: a.team,
      coat: a.coat,
      cloth: troop ? linen(a.seed) : a.coat,
      scale: a.scale,
    },
    {
      dt,
      moved: o.moved,
      pace: o.pace,
      work: a.state === "act",
      tool: a.tool,
      saw: a.saw,
      beat: a.beat,
      rest: { pasta: "graze", echada: "lie" }[a.state],
    },
  );
  // Out of sight there is no body, only a `true`: no chips fly there.
  a.chips = !!(item && item !== true && a.rock && chips(o.body.rider));
  return item;
}
