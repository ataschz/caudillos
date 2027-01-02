// What a figure does with its body: follows the rules without jerks, turns,
// and chooses which clip to play and when. No drawing here, only decisions.
import { clamp } from "./game.js";

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const chance = (n) => {
  const x = Math.sin(n * 91.7 + 3.1) * 43758.5453;
  return x - Math.floor(x);
};

// The blow lands and the shot leaves at these seconds of their clips.
export const HIT = 0.35,
  SHOT = 0.1,
  PICK = 0.43;
const AIM = 0.42; // pointing before the shot
const FADE = 0.15;
const SOFT = { walk: 0.18, run: 0.24, guard: 0.28, graze: 0.6, lie: 0.9 };
const OTHER = 0.4; // how many blows are of the second kind
const LOOP = new Set([
  "idle",
  "walk",
  "run",
  "guard",
  "brace",
  "charge",
  "work",
  "pick",
  "chop",
  "saw",
  "above",
  "below",
  "graze",
  "lie",
]);
// Who has no clip of a kind does the closest thing.
const INSTEAD = {
  run: "walk",
  guard: "idle",
  attack: "work",
  attack2: "attack",
  shoot: "attack",
  reload: "idle",
  graze: "idle",
  lie: "graze",
  cheer: "idle",
  pick: "work",
  chop: "work",
  saw: "work",
  above: "work",
  below: "work",
  work: "idle",
  walk: "idle",
};
export function clipFor(clips, name) {
  while (name && !clips[name]) name = INSTEAD[name];
  return name;
}

/** Moves what is seen towards where the rules say. They advance twenty times a
 * second and push people around in a crowd. This follows a steady march with
 * no delay, rounds off starts and stops, and ignores small shoves at rest. */
export function glide(o, x, z, dt, heading, going, quick = 13) {
  if (o.px === undefined || Math.hypot(x - o.px, z - o.pz) > 1.6) {
    Object.assign(o, { px: x, pz: z, vx: 0, vz: 0, tx: x, tz: z });
    o.spin = o.lean = o.pitch = o.pace = o.moved = 0;
    o.angle ??= heading;
    o.held = !going;
  }
  o.moved = 0;
  if (!(dt > 0)) return;
  // Where the target goes, evened out over a few pictures.
  const near = 1 - Math.exp(-dt * 24);
  o.gx = (o.gx ?? 0) + ((x - o.tx) / dt - (o.gx ?? 0)) * near;
  o.gz = (o.gz ?? 0) + ((z - o.tz) / dt - (o.gz ?? 0)) * near;
  o.tx = x;
  o.tz = z;
  const off = Math.hypot(x - o.px, z - o.pz);
  if (going || off > 0.12) o.held = false;
  else if (off < 0.02 || (o.pace < 0.25 && off < 0.05)) o.held = true;
  const k = going ? quick : 5.5 + Math.min(4.5, off * 14),
    steps = Math.ceil(dt / 0.012),
    h = dt / steps,
    ox = o.px,
    oz = o.pz,
    was = o.pace;
  for (let n = 0; n < steps; n++) {
    // The target is where it will be at this part of the picture.
    const u = (steps - 1 - n) * h,
      ax = o.held ? 0 : k * k * (x - o.gx * u - o.px),
      az = o.held ? 0 : k * k * (z - o.gz * u - o.pz),
      gx = going ? o.gx : 0,
      gz = going ? o.gz : 0;
    o.vx += (ax + 2 * k * (gx - o.vx)) * h;
    o.vz += (az + 2 * k * (gz - o.vz)) * h;
    o.px += o.vx * h;
    o.pz += o.vz * h;
  }
  const dx = o.px - ox,
    dz = o.pz - oz;
  o.moved = Math.hypot(dx, dz);
  o.pace += (o.moved / dt - o.pace) * (1 - Math.exp(-dt * 16));
  if (dx * Math.sin(o.angle) + dz * Math.cos(o.angle) < -0.3 * o.moved)
    o.moved *= -1;
  // Turning has weight too: heavier animals take longer.
  const t = Math.min(12, quick);
  for (let n = 0; n < steps; n++) {
    o.spin += (t * t * wrap(heading - o.angle) - 2 * t * o.spin) * h;
    o.spin = clamp(o.spin, -t * 0.8, t * 0.8);
    o.angle += o.spin * h;
  }
  const soft = 1 - Math.exp(-dt * 7);
  o.lean += (clamp(o.spin * o.pace * 0.04, -0.24, 0.24) - o.lean) * soft;
  o.pitch += (clamp(((o.pace - was) / dt) * 0.018, -0.1, 0.1) - o.pitch) * soft;
}

/** One body with a skeleton: a pile of clips where each new one covers the
 * others little by little. */
export class Actor {
  constructor(clips, seed = 0) {
    this.clips = clips;
    this.seed = seed;
    this.rate = 0.94 + chance(seed) * 0.12; // nobody moves in unison
    this.layers = [];
  }
  get top() {
    return this.layers[this.layers.length - 1];
  }
  get playing() {
    return this.top?.name;
  }
  play(name, { t, fade, rate = 1, again = false } = {}) {
    const real = clipFor(this.clips, name);
    if (!real) return null;
    const { top } = this;
    if (top?.name === name && !again) return top;
    const clip = this.clips[real],
      loop = LOOP.has(name) || real === "idle";
    const layer = {
      name,
      clip,
      loop,
      rate,
      t: t ?? (loop ? chance(this.seed + 5) * clip.duration : 0),
      w: top ? 0 : 1,
      fade: fade ?? SOFT[name] ?? SOFT[top?.name] ?? FADE,
    };
    // The same clip in two names must not start over.
    if (top?.clip === clip && !again) {
      layer.t = top.t;
      if (loop) {
        top.name = name;
        return top;
      }
    }
    this.layers.push(layer);
    if (this.layers.length > 4) this.layers.shift();
    return layer;
  }
  /** Lets time go by. Steps are driven by the ground covered. */
  tick(dt, phase) {
    let covered = 0;
    this.layers.forEach((l, n) => {
      l.w = Math.min(1, l.w + dt / Math.max(0.001, l.fade));
      if (l.w === 1) covered = n;
      if (STEPS.has(l.clip.name)) l.t = phase * l.clip.duration;
      else if (!l.held) l.t += dt * l.rate * this.rate;
      l.held = false;
    });
    if (covered) this.layers.splice(0, covered);
  }
  /** The next blow. Two in a row may be different, and so may two neighbours. */
  blow() {
    this.blows = (this.blows ?? 0) + 1;
    return this.clips.attack2 && chance(this.seed + this.blows * 7.3) < OTHER
      ? "attack2"
      : "attack";
  }
  /** Is a clip that plays once still going? */
  busy(left = 0) {
    const { top } = this;
    return !!top && !top.loop && top.t < top.clip.duration - left;
  }
}

/** Clips that go with the ground covered. */
const STEPS = new Set(["walk", "run", "charge"]);

/** Walk or run, by how quick the steps would have to be. */
export function gait(actor, pace, scale = 1) {
  const { walk, run } = actor.clips;
  if (!walk) return "idle";
  if (!run) return "walk";
  const steps = pace / ((walk.stride || 1.12) * scale);
  return steps > (/run|charge/.test(actor.playing) ? 1.45 : 1.75)
    ? "run"
    : "walk";
}

/** Chooses the clip of a body from what is happening to it.
 * now: { pace, scale, work, tool, saw, beat, rest, due, struck, engaged, ranged, wary, hurt,
 *        cheer, dead, mounted, charge, brace, near, rush, dt }
 * due is how long until the next blow, or undefined when none is coming. wary says
 * that there was a fight a moment ago, so nobody shoulders the weapon yet. */
export function direct(actor, now) {
  if (now.saw) {
    // Two bodies on one blade: the saw keeps the time of both.
    const own = actor.play(now.saw);
    if (own) {
      own.t = now.beat * own.clip.duration;
      own.held = true;
    }
    return;
  }
  if (now.dead)
    // Not everybody falls at the same speed.
    return void actor.play("die", {
      fade: 0.1,
      rate: (0.88 + chance(actor.seed + 9) * 0.3) * (now.rush ?? 1),
    });
  const { top } = actor,
    lead = now.ranged ? SHOT : HIT,
    strike = () => (now.ranged ? "shoot" : actor.blow()),
    striking =
      (now.ranged
        ? top?.name === "shoot"
        : top?.name === "attack" || top?.name === "attack2") && actor.busy();
  const walking =
    !now.mounted && now.pace > (/walk|run/.test(actor.playing) ? 0.16 : 0.34);
  // The rules just struck. If nobody saw it coming, catch up with the blow.
  if (now.struck) {
    actor.jabbed = false;
    if (striking && !top.landed) {
      top.landed = true;
      if (Math.abs(top.t - lead) > 0.12) top.t = lead;
    } else {
      const late = actor.play(strike(), {
        t: lead - 0.06,
        fade: 0.07,
        again: true,
      });
      if (late) late.landed = true;
    }
    return;
  }
  if (now.due !== undefined && !walking) {
    if (striking && !top.landed && top.t < lead + 0.06) {
      // Until it lands the clip keeps the time of the rules.
      top.t = Math.max(0, lead - now.due);
      top.held = true;
      return;
    }
    if (now.due <= (now.ranged ? AIM : HIT)) {
      const blow = actor.play(strike(), {
        t: Math.max(0, lead - now.due),
        fade: now.ranged ? 0.2 : 0.12,
        again: true,
      });
      if (blow) blow.held = true;
      return;
    }
  }
  if (now.hurt && !walking && !(striking && actor.busy(0.25)))
    return void actor.play("hurt", { fade: 0.06, again: true });
  // A shooter does not wait for the end of the recoil to load again.
  const spent = striking && now.ranged && now.engaged && top.t > 0.45;
  if (actor.busy(0.12) && !walking && !spent) return;
  if (walking)
    return void actor.play(gait(actor, now.pace, now.scale), { t: 0 });
  if (now.work) return void actor.play(now.tool ?? "work");
  // Somebody is upon him: he keeps him off with the bayonet, and loads later.
  if (now.near && now.engaged && now.due > AIM + 1.5 && !actor.jabbed) {
    actor.jabbed = true;
    return void actor.play("attack", { fade: 0.14, again: true });
  }
  if (now.ranged && now.engaged && now.due > AIM + 0.3) {
    if (top?.name === "reload") return;
    // Loading takes whatever is left until the next shot.
    const clip = actor.clips.reload;
    if (clip)
      return void actor.play("reload", {
        rate: clamp(clip.duration / (now.due - AIM), 0.6, 2.4),
      });
  }
  if (now.cheer) return void actor.play("cheer");
  if (now.mounted && now.pace > 0.34) {
    const go = gait(actor, now.pace, now.scale);
    return void actor.play(
      now.charge && go === "run" && actor.clips.charge ? "charge" : go,
      { t: 0 },
    );
  }
  if (now.brace && actor.clips.brace)
    return void actor.play("brace", { fade: 0.2 });
  actor.play(now.rest ?? (now.engaged || now.wary ? "guard" : "idle"), {
    fade: /walk|run/.test(actor.playing) ? 0.22 : undefined,
  });
}

/** A field gun: rolls behind its team and jumps back with every shot. */
export function serve(actor, now) {
  if (now.dead) return;
  if (now.struck)
    return void actor.play("shoot", { t: 0.1, fade: 0.04, again: true });
  if (now.pace > (actor.playing === "walk" ? 0.12 : 0.3))
    return void actor.play("walk", { t: 0 });
  if (!actor.busy()) actor.play("idle");
}

/** Did the pick or the axe of this body land since the last time, or its saw go
 * through the wood? */
export function chips(actor) {
  const { top } = actor;
  const at = { pick: PICK, chop: PICK, saw: 0.4, below: 0.4 }[top?.clip.name];
  if (!at) return false;
  const t = top.t % top.clip.duration,
    before = actor.swung ?? t;
  actor.swung = t;
  return before < at && t >= at;
}

/** Seconds until a unit strikes, read from the state of the rules. */
export function foresee(w, i, lag = 0) {
  const j = w[i + 7];
  if (!j || !w[j] || w[j + 1] === w[i + 1] || w[j + 1] === 2) return {};
  const ranged = w[i] === 3,
    reach = (ranged ? 6 : w[i + 6] + 0.47) + w[j + 6],
    gap = Math.hypot(w[i + 2] - w[j + 2], w[i + 3] - w[j + 3]) - reach,
    ready = Math.max(0, w[i + 10]) + lag;
  if (gap <= 0) return { engaged: true, due: ready };
  // The last step before reaching somebody.
  const pace = Math.hypot(w[i + 14], w[i + 15]);
  if (pace > 0.5 && gap / pace < 0.14)
    return { engaged: true, due: Math.max(ready, gap / pace) };
  return {};
}
