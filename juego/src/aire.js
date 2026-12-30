import air from "../art/aire.json" with { type: "json" };
import { gust } from "./viento.js";
import { noise } from "./terrain.js";
// Everything that floats: gunpowder, dust, chimneys, embers, seeds and birds.
// It has no picture of its own: each speck is one more instance of the sprites.
const { aire } = air;
const BIRDS = [
  // way they fly over the ground, and row of the sheet
  [1, 0, 0],
  [0.878, -0.479, 1],
  [0.878, 0.479, 2],
  [-1, 0, 3],
];
/** The shadow of a bird: how wide and how deep, its colour and how dark. */
const SPOT = [0.27, 0.13, [0.05, 0.06, 0.03], 0.44];
const between = (rand, a, b) => a + (b - a) * rand();
export const DUST = [0.72, 0.6, 0.45];

export class Air {
  constructor(world) {
    this.world = world;
    this.load();
  }
  load() {
    this.flock = null;
    this.quiet = 6; // seconds until somebody flies by
    this.motes = [];
  }
  /** Bare earth raises dust. Grass hardly does, and water nothing. */
  dusty(x, z) {
    const { splat, size, span } = this.world.soil;
    const col = Math.floor((x / span[0] + 0.5) * size[0]),
      row = Math.floor((z / span[1] + 0.5) * size[1]),
      i = (row * size[0] + col) * 4;
    if (!(splat[i + 3] > 130)) return 0;
    return 0.25 + 0.75 * Math.min(1, splat[i] / 150) + splat[i + 1] / 900;
  }

  // What the things of the world let out ------------------------------------
  /** Steps of a horse, a cart or a column on the march. */
  dust(x, z, size, alpha) {
    const { world } = this,
      r = world.rand,
      dry = this.dusty(x, z) * (world.game.dry ? 1.5 : 1 - (world.wet ?? 0));
    if (dry < 0.05) return;
    world.puff(x + (r() - 0.5) * 0.2, 0.06, z + (r() - 0.5) * 0.14, {
      vx: (r() - 0.5) * 0.3,
      vy: 0.1 + r() * 0.12,
      size,
      grow: size * (2.6 + r()),
      life: 1.1 + r() * 0.9,
      color: DUST,
      alpha: alpha * dry,
    });
  }
  /** A pick against the rock: dust of its colour, and splinters that fall. */
  chips({ x, z, angle, scale, rock }) {
    const { world } = this,
      r = world.rand,
      [ux, uz] = [Math.sin(angle), Math.cos(angle)],
      far = 1.2 * scale;
    for (let i = 0; i < 9; i++) {
      const bit = i > 2, // the first three are dust
        s = bit ? 0.5 + r() * 0.7 : 0.15;
      const off = bit ? 0 : (r() - 0.5) * 0.3;
      world.puff(x + ux * far + off, 0.58 * scale, z + uz * far - off / 3, {
        vx: -ux * s + (r() - 0.5) * (bit ? 1.1 : 0.2),
        vz: -uz * s + (r() - 0.5) * (bit ? 1.1 : 0.2),
        vy: bit ? 0.7 + r() * 0.7 : 0.16,
        ...(bit ? { fall: 4.2 } : { drag: 1.4 }),
        size: bit ? 0.04 + r() * 0.03 : 0.07,
        grow: bit ? 0 : 0.16 + r() * 0.14,
        life: bit ? 0.42 + r() * 0.12 : 0.9 + r() * 0.5,
        color: bit ? rock.map((c) => c * 0.72) : rock,
        alpha: bit ? 1 : 0.4,
      });
    }
  }
  /** A shot: flame, a jet along the barrel and a cloud that stays behind. */
  shot(x, y, z, ux, uz, k) {
    const { world } = this,
      r = world.rand,
      busy = world.fx.length,
      big = k === 3.5 ? 2.1 : k === 8 ? 1.3 : k === 3 ? 1 : 0.85;
    const color = [0.93, 0.915, 0.88];
    for (let i = 0; i < 2; i++)
      world.fx.push({
        type: "flash",
        x: x + ux * i * 0.2,
        z: z + uz * i * 0.2,
        y: y + world.level(x, z),
        t: 0,
        life: 0.1 - i * 0.02,
        size: (0.5 - i * 0.16) * big,
      });
    for (let i = busy > 200 ? 3 : 5; i--;) {
      const s = 0.5 + i * 0.85;
      world.puff(x + ux * i * 0.1, y, z + uz * i * 0.1, {
        vx: ux * s + (r() - 0.5) * 0.3,
        vz: uz * s + (r() - 0.5) * 0.3,
        vy: 0.1 + r() * 0.16,
        drag: 2.6,
        size: (0.13 + i * 0.03) * big,
        grow: (0.5 + r() * 0.35) * big,
        life: 1.1 + r() * 0.9,
        color,
        alpha: 0.42,
      });
    }
    if (busy < 260)
      world.puff(x + ux * 0.5, y + 0.05, z + uz * 0.5, {
        vx: ux * 0.5,
        vz: uz * 0.5,
        vy: 0.12,
        drag: 1.2,
        size: 0.3 * big,
        grow: (0.95 + r() * 0.5) * big,
        life: 3.4 + r() * 2.4,
        color,
        alpha: 0.2,
      });
    if (busy < 300)
      for (let i = 0; i < 3; i++)
        this.ember(x, y, z, ux * 3 + r() - 0.5, r() * 0.8, uz * 3, 0.22);
  }
  ember(x, y, z, vx = 0.1, vy = 0.8, vz = 0, life = 1.6) {
    const { world } = this,
      r = world.rand;
    if (world.fx.length > 420) return;
    world.fx.push({
      type: "ember",
      x: x + (r() - 0.5) * 0.25,
      y: y + world.level(x, z),
      z: z + (r() - 0.5) * 0.2,
      vx,
      vy: vy * (0.7 + r() * 0.6),
      vz,
      t: 0,
      life: life * (0.6 + r() * 0.7),
      seed: r() * 6.28,
    });
  }

  // What passes by --------------------------------------------------------------
  step(dt) {
    const { world } = this,
      r = world.rand;
    if (!dt) return;
    this.quiet -= dt;
    // Nobody flies under the rain, neither birds nor insects.
    const pours = world.rain > 0.15;
    if (!this.flock && this.quiet < 0 && !pours) {
      const [dx, dz, row] = BIRDS[Math.floor(r() * BIRDS.length)],
        side = [-dz, dx],
        off = (r() - 0.5) * world.ey,
        far = world.ex + 5,
        y = between(r, 1.3, 1.9); // low, so that each one is near its shadow
      const many = 2 + Math.floor(r() * 6);
      this.flock = {
        dx,
        dz,
        row,
        y,
        gone: 0,
        way: far * 2 + 12,
        birds: Array.from({ length: many }, (_, n) => {
          // A loose wedge, never drawn with a ruler.
          const back = Math.ceil(n / 2) * between(r, 0.8, 1.3),
            wide = (n % 2 ? 1 : -1) * Math.ceil(n / 2) * between(r, 0.6, 1.1);
          return {
            x: world.x - dx * (far + back) + side[0] * (wide + off),
            z: world.z - dz * (far + back) + side[1] * (wide + off) + y * 1.1,
            y: y + (r() - 0.5) * 0.7,
            beat: r(),
            pace: between(r, 0.92, 1.08),
          };
        }),
      };
    }
    if (this.flock) {
      const f = this.flock,
        v = 5.2 * dt;
      f.gone += v;
      for (const b of f.birds) {
        b.x += f.dx * v * b.pace;
        b.z += f.dz * v * b.pace;
        // They beat for a while and then glide.
        const glide = Math.sin(world.life * 0.7 + b.beat * 20) > 0.45;
        b.beat = glide ? Math.round(b.beat * 6) / 6 : b.beat + dt * 2.6;
      }
      if (f.gone > f.way) {
        this.flock = null;
        this.quiet = between(r, 22, 55);
      }
    }
    // Seeds and small insects, lit from behind.
    const wanted = world.fine && !pours ? 16 : 0;
    while (this.motes.length < wanted)
      this.motes.push({
        x: world.x + (r() * 2 - 1) * world.ex,
        z: world.z + ((r() * 2 - 1) * world.ey) / 0.68 + 1,
        y: between(r, 0.3, 2.2),
        t: 0,
        life: between(r, 5, 11),
        fly: r() < 0.35,
        seed: r() * 6.28,
      });
    for (let i = this.motes.length; i--;) {
      const m = this.motes[i];
      m.t += dt;
      const c = world.life,
        wind = gust(m.x, m.z, c);
      m.x += dt * (m.fly ? Math.sin(c * 2.1 + m.seed) * 0.7 : 0.2 + wind);
      m.z += dt * Math.sin(c * (m.fly ? 1.7 : 0.6) + m.seed * 3) * 0.3;
      m.y += dt * Math.sin(c * (m.fly ? 3.1 : 0.9) + m.seed) * 0.22;
      if (m.t > m.life || Math.abs(m.x - world.x) > world.ex + 1)
        this.motes.splice(i, 1);
    }
  }
  /** Shadows of the birds: a flat and soft spot, which nobody takes for another
   * bird. They go over whatever stands below, as a roof is also in the sun. */
  shadows() {
    for (const b of this.flock?.birds ?? []) {
      const x = b.x + 0.76 * b.y,
        z = b.z - 0.51 * b.y;
      this.world.disc(x, this.world.level(x, z), z, ...SPOT, 3);
    }
  }
  bird(b) {
    const n = ((Math.floor(b.beat * 6) % 6) + 6) % 6;
    return aire[`ave${this.flock.row}_${n}`];
  }
  show() {
    const { world } = this;
    for (const m of this.motes) {
      const u = m.t / m.life,
        blink = 0.65 + 0.35 * Math.sin(world.life * 3 + m.seed * 5);
      world.disc(
        m.x,
        m.y,
        m.z,
        0.055,
        0.055,
        [1, 0.9, 0.62],
        Math.min(1, u * 6, (1 - u) * 6) * 0.62 * blink,
        4,
      );
    }
    this.shadows();
    for (const b of this.flock?.birds ?? [])
      world.sprite(this.bird(b), b.x, b.y, b.z, 1, [1.05, 1, 0.94]);
  }
}
/** The wind also carries smoke, a little more the higher it is. */
export function carry(f, dt, clock) {
  const wind =
    (0.16 + 0.5 * gust(f.x, f.z, clock)) * Math.min(1, 0.4 + f.y / 3);
  const hold = Math.min(1, dt * (f.drag ?? 0.9));
  f.vx += (wind - f.vx) * hold;
  f.vz += ((noise(f.x * 0.7, f.y + clock * 0.2) - 0.5) * 0.3 - f.vz) * hold;
  f.vy *= 1 - dt * 0.25;
  f.vy -= (f.fall ?? 0) * dt;
}
