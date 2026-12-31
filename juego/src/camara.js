// How the camera moves. Every gesture sets a goal or a speed, and `step` takes
// the world there a little in each picture: what is dragged stays under the
// finger, what is thrown slows down, and the wheel zooms towards the pointer.
const { exp, hypot, max, min } = Math;
const FLAT = 38 / hypot(38, 41);
const FRICTION = 4.2, // of a throw, per second
  ANSWER = 9, // of the keys and the edges
  APPROACH = 13; // of the wheel
/** Of the trips the game makes on its own. */
export const GLIDE = 5.5;
const still = () =>
  typeof matchMedia === "function" &&
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The least zoom of a battle. A town is seen from further, and says so. */
export const LEAST = 0.62;

/** How far from the middle the camera goes, across and down. In a town the more
 * it sees at once the less it travels, so that the drawn country, `wilds`, never
 * ends on the screen. In a battle there is no such country. */
export const reach = (ex, ez, wilds) =>
  wilds
    ? [max(12, min(37, wilds[0] - 2 - ex)), max(12, min(29, wilds[1] - 2 - ez))]
    : [37, 29];

export class Rig {
  /** `touched` hears when a person takes the camera. */
  constructor({ least = LEAST, most = 2.1, touched = () => {} } = {}) {
    Object.assign(this, { least, most, touched });
    this.fingers = new Map();
    this.stop();
  }
  attach(world) {
    this.world = world;
    return this;
  }
  /** Forgets every movement, for example after a jump. */
  stop() {
    this.vx = this.vz = 0; // speed, in units of the world per second
    this.wish = [0, 0]; // of the keys and the edges, from -1 to 1
    this.held = null; // the point of the ground under the finger
    this.goal = null;
    this.zoom = null;
    this.trail = [];
    this.pair = null;
  }
  /** Is anything moving, or about to? */
  get busy() {
    return !!(
      this.held ||
      this.pair ||
      this.goal ||
      this.zoom ||
      this.wish[0] ||
      this.wish[1] ||
      this.vx ||
      this.vz
    );
  }

  // A pointer that drags --------------------------------------------------------
  grab(x, y) {
    this.vx = this.vz = 0;
    this.goal = this.zoom = null;
    this.held = this.world.point(x, y);
    this.hand = [x, y];
    this.trail = [[performance.now(), x, y]];
    this.touched();
  }
  drag(x, y) {
    if (!this.held) return;
    this.hand = [x, y];
    const now = performance.now();
    this.trail.push([now, x, y]);
    while (this.trail.length > 2 && now - this.trail[0][0] > 90)
      this.trail.shift();
  }
  /** Lets go. A quick hand leaves the ground sliding. */
  drop() {
    if (!this.held) return;
    this.settle();
    this.held = null;
    const now = performance.now(),
      { trail, world } = this,
      [t0, x0, y0] = trail[0],
      [t1, x1, y1] = trail.at(-1),
      dt = (t1 - t0) / 1000;
    this.trail = [];
    // Resting the hand before lifting it means stopping there.
    if (dt < 0.012 || now - t1 > 70 || still()) return;
    const vx = -(x1 - x0) / dt / world.unit,
      vz = -(y1 - y0) / dt / world.unit / FLAT,
      quick = hypot(vx, vz * FLAT) * world.unit;
    if (quick < 90) return;
    const k = min(1, 2600 / quick);
    this.vx = vx * k;
    this.vz = vz * k;
  }
  /** Puts what was grabbed back under the hand. */
  settle() {
    const { world } = this,
      [x, z] = world.point(...this.hand);
    world.x += this.held[0] - x;
    world.z += this.held[1] - z;
    world.focus();
  }

  // Two fingers -------------------------------------------------------------------
  /** Returns true while two fingers hold the picture. */
  down(e) {
    if (e.pointerType !== "touch") return false;
    this.fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (this.fingers.size !== 2) return !!this.pair;
    this.stop();
    const [cx, cy, far] = this.span();
    this.pair = { at: this.world.point(cx, cy), far, zoom: this.world.zoom };
    this.touched();
    return true;
  }
  move(e) {
    if (this.fingers.has(e.pointerId))
      this.fingers.set(e.pointerId, [e.clientX, e.clientY]);
    return !!this.pair;
  }
  /** Returns true if the lifted finger was part of a pinch. */
  up(e) {
    this.fingers.delete(e.pointerId);
    if (!this.pair) return false;
    if (!this.fingers.size) this.pair = null;
    return true;
  }
  span() {
    const [[a, b], [c, d]] = [...this.fingers.values()];
    return [(a + c) / 2, (b + d) / 2, max(20, hypot(a - c, b - d))];
  }

  // Keys, wheel and trips -----------------------------------------------------------
  push(dx, dz) {
    if (dx || dz) {
      if (!this.wish[0] && !this.wish[1]) this.touched();
      this.goal = null;
    }
    this.wish = [dx, dz];
  }
  wheel(e) {
    // Lines and pages are what some mice count in, instead of pixels.
    const delta = e.deltaY * (e.deltaMode === 1 ? 30 : e.deltaMode ? 400 : 1);
    // A trackpad pinch arrives as a wheel with small steps.
    const step = max(-240, min(240, delta)) * (e.ctrlKey ? 0.008 : 0.0013);
    const from = this.zoom?.to ?? this.world.zoom;
    this.goal = null;
    this.zoom = {
      to: max(this.least, min(this.most, from * exp(-step))),
      hand: [e.clientX, e.clientY],
    };
    this.touched();
  }
  /** Travels to a place, or appears there. */
  go(x, z, zoom, now = still()) {
    this.stop();
    if (now) {
      Object.assign(this.world, { x, z, zoom: zoom ?? this.world.zoom });
      this.world.focus();
    } else this.goal = { x, z, zoom: zoom ?? this.world.zoom };
  }

  /** One picture. Returns whether the camera moved. */
  step(dt) {
    const { world } = this;
    if (!world || !dt || !this.busy) return false;
    dt = min(dt, 0.1);
    const near = (rate) => (still() ? 1 : 1 - exp(-dt * rate));
    if (this.pair) {
      if (this.fingers.size > 1) {
        const [cx, cy, far] = this.span(),
          { pair } = this;
        world.zoom = max(
          this.least,
          min(this.most, (pair.zoom * far) / pair.far),
        );
        world.focus();
        const [x, z] = world.point(cx, cy);
        world.x += pair.at[0] - x;
        world.z += pair.at[1] - z;
        world.focus();
      }
      return true;
    }
    if (this.goal) {
      const { goal } = this,
        k = near(GLIDE);
      world.zoom *= (goal.zoom / world.zoom) ** k;
      world.x += (goal.x - world.x) * k;
      world.z += (goal.z - world.z) * k;
      const [x, z] = [world.x, world.z];
      world.focus();
      // The edge of the map may keep it from arriving.
      const [ox, oz] = [
        x === world.x ? goal.x - x : 0,
        z === world.z ? goal.z - z : 0,
      ];
      if (
        hypot(ox, oz) * world.unit < 0.4 &&
        Math.abs(goal.zoom / world.zoom - 1) < 0.001
      )
        this.goal = null;
      return true;
    }
    if (this.zoom) {
      const { to, hand } = this.zoom,
        at = world.point(...hand);
      world.zoom *= (to / world.zoom) ** near(APPROACH);
      if (Math.abs(to / world.zoom - 1) < 0.0008) {
        world.zoom = to;
        this.zoom = null;
      }
      world.focus();
      const [x, z] = world.point(...hand);
      world.x += at[0] - x;
      world.z += at[1] - z;
      world.focus();
    }
    if (this.held) {
      this.settle();
      return true;
    }
    const [dx, dz] = this.wish;
    if (dx || dz) {
      const pace = 15 / world.zoom,
        k = near(ANSWER);
      this.vx += (dx * pace - this.vx) * k;
      this.vz += (dz * pace - this.vz) * k;
    } else {
      const slow = still() ? 0 : exp(-dt * FRICTION);
      this.vx *= slow;
      this.vz *= slow;
      if (hypot(this.vx, this.vz) * world.unit < 5) this.vx = this.vz = 0;
    }
    if (this.vx || this.vz) {
      const x = world.x + this.vx * dt,
        z = world.z + this.vz * dt;
      world.x = x;
      world.z = z;
      world.focus();
      // Against the border of the map it stops instead of pushing.
      if (world.x !== x) this.vx = 0;
      if (world.z !== z) this.vz = 0;
    }
    return true;
  }
}
