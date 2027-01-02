import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LEAST, reach, Rig } from "../src/camara.js";
import { WILDS } from "../src/terrain.js";
import { BACK, BACKS, FLAGS, gust, sway } from "../src/viento.js";
import { grain } from "../src/suelo.js";

const FLAT = 38 / Math.hypot(38, 41);
const field = () => ({
  x: 0,
  z: 0,
  zoom: 1,
  get unit() {
    return 40 * this.zoom;
  },
  focus() {
    this.x = Math.max(-37, Math.min(37, this.x));
    this.z = Math.max(-29, Math.min(29, this.z));
  },
  point(x, y) {
    return [
      this.x + (x - 720) / this.unit,
      this.z + (y - 405) / this.unit / FLAT,
    ];
  },
});
const run = (rig, seconds, hz = 60) => {
  for (let n = 0; n < seconds * hz; n++) rig.step(1 / hz);
};
const wheel = (deltaY, x = 1100, y = 200) => ({
  deltaY,
  deltaMode: 0,
  clientX: x,
  clientY: y,
});

test("La rueda acerca hacia el puntero, sin mover lo que hay debajo", () => {
  const w = field(),
    rig = new Rig().attach(w),
    before = w.point(1100, 200);
  rig.wheel(wheel(-120));
  rig.wheel(wheel(-120));
  let last = 1;
  for (let n = 0; n < 60; n++) {
    rig.step(1 / 60);
    assert(w.zoom >= last, "el acercamiento nunca retrocede");
    last = w.zoom;
    const now = w.point(1100, 200);
    assert(Math.hypot(now[0] - before[0], now[1] - before[1]) < 1e-6);
  }
  assert(Math.abs(w.zoom - Math.exp(240 * 0.0013)) < 1e-3);
  assert(!rig.busy);
  for (let n = 0; n < 40; n++) rig.wheel(wheel(-240));
  run(rig, 2);
  assert.equal(w.zoom, 2.1);
});

test("Lo que se arrastra queda bajo la mano y no se escapa al soltarlo quieto", () => {
  const w = field(),
    rig = new Rig().attach(w);
  rig.grab(700, 400);
  const held = w.point(700, 400);
  rig.drag(500, 300);
  rig.step(1 / 60);
  const now = w.point(500, 300);
  assert(Math.hypot(now[0] - held[0], now[1] - held[1]) < 1e-9);
  rig.trail.forEach((p) => (p[0] -= 500));
  rig.drop();
  const { x } = w;
  run(rig, 1);
  assert.equal(w.x, x);
  assert(!rig.busy);
});

test("Las teclas arrancan y frenan de a poco, igual a 60 que a 144 cuadros", () => {
  const ends = [60, 144].map((hz) => {
    const w = field(),
      rig = new Rig().attach(w);
    rig.push(1, 0);
    rig.step(1 / hz);
    assert(rig.vx > 0 && rig.vx < 5);
    run(rig, 1, hz);
    rig.push(0, 0);
    run(rig, 2, hz);
    assert(!rig.busy);
    return w.x;
  });
  assert(ends[0] > 13 && ends[0] < 19, String(ends[0]));
  assert(Math.abs(ends[0] - ends[1]) < 0.4, String(ends));
});

test("Los viajes llegan, también contra el borde del mapa", () => {
  for (const [x, z] of [
    [10, -5],
    [80, 5],
    [80, 80],
  ]) {
    const w = field(),
      rig = new Rig().attach(w);
    rig.go(x, z, 1.5, false);
    run(rig, 4);
    assert(!rig.busy);
    assert(Math.abs(w.x - Math.min(37, x)) < 0.05);
  }
});

test("Dos dedos acercan alrededor de su centro", () => {
  const w = field(),
    rig = new Rig().attach(w);
  const touch = (pointerId, clientX, clientY) => ({
    pointerType: "touch",
    pointerId,
    clientX,
    clientY,
  });
  assert(!rig.down(touch(1, 600, 400)));
  assert(rig.down(touch(2, 800, 400)));
  const held = w.point(700, 400);
  rig.move(touch(1, 500, 380));
  rig.move(touch(2, 820, 380));
  run(rig, 0.1);
  assert(Math.abs(w.zoom - 1.6) < 1e-9);
  const now = w.point(660, 380);
  assert(Math.hypot(now[0] - held[0], now[1] - held[1]) < 1e-9);
  assert(rig.up(touch(1)));
  assert(rig.up(touch(2)));
  assert(!rig.busy);
});

test("El viento queda entre cero y uno y solo mueve lo que es liviano", () => {
  for (let n = 0; n < 500; n++) {
    const g = gust(n * 3.7 - 40, n * 1.3 - 30, n * 0.9);
    assert(g >= 0 && g <= 1);
  }
  const f = [2, 0, 0, 100, 100, 50, 80];
  assert(sway("arbol1", f).how);
  assert.equal(sway("roca1", f), null);
});

test("Cada bandera ondea donde está pintada, y ninguna se queda quieta", async () => {
  const { default: sharp } = await import("sharp"),
    at = (file) => new URL(`../${file}`, import.meta.url),
    sheets = [
      ["art/atlas.json", "campo", "art/divisas.webp"],
      ["art/pueblo.json", "pueblo", "public/caudillos/ropas.webp"],
    ];
  const seen = [];
  for (const [table, part, cloth] of sheets) {
    const all = JSON.parse(readFileSync(at(table)))[part],
      { data, info } = await sharp(readFileSync(at(cloth)))
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
    for (const [name, [pole, low, top]] of Object.entries(FLAGS)) {
      if (!all[name]) continue;
      seen.push(name);
      const [, x, y, w, h] = all[name];
      let [inside, edge] = [0, 0];
      for (let v = 0; v < h / 2; v++)
        for (let u = 0; u < w / 2; u++) {
          const p =
            (Math.floor((y + 4096) / 2 + v) * info.width +
              Math.floor(x / 2 + u)) *
            3;
          if (data[p] < 130 || data[p + 1] > 110) continue;
          const [s, t] = [(2 * u) / w, 1 - (2 * v) / h];
          // The cloth, or what is left of it out of what the wind moves.
          if (
            s > pole - 0.1 &&
            s < pole + 0.2 &&
            t > low - 0.1 &&
            t < top + 0.1
          )
            s > pole - 0.01 && t > low && t < top ? inside++ : edge++;
        }
      assert.ok(
        inside > 80 && edge < inside * 0.05,
        `${name} ${inside} ${edge}`,
      );
    }
  }
  assert.deepEqual(seen.sort(), Object.keys(FLAGS).sort());
});

test("Detrás de cada bandera está el mismo edificio, sin la bandera pintada", async () => {
  const { default: sharp } = await import("sharp"),
    open = async (file) =>
      sharp(readFileSync(new URL(`../${file}`, import.meta.url)))
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true }),
    names = Object.keys(FLAGS),
    [wide, high, cols] = BACK,
    behind = await open("art/banderas.webp");
  assert.deepEqual(
    [behind.info.width, behind.info.height],
    [wide * cols, high * Math.ceil(names.length / cols)],
  );
  for (const [table, part, art, dyed] of [
    ["art/atlas.json", "campo", "art/campo.webp", "art/divisas.webp"],
    [
      "art/pueblo.json",
      "pueblo",
      "public/caudillos/caserio.webp",
      "public/caudillos/ropas.webp",
    ],
  ]) {
    const all = JSON.parse(
        readFileSync(new URL(`../${table}`, import.meta.url)),
      )[part],
      [paint, cloth] = await Promise.all([open(art), open(dyed)]);
    // Where a flag is comes from the size of these sheets.
    assert.deepEqual([paint.info.width, paint.info.height], [4096, 2048]);
    for (const [n, name] of names.entries()) {
      if (!all[name]) continue;
      const [, X, Y, w, h] = all[name],
        [left, top] = BACKS(name, all[name]),
        // How far the wind takes it, and what is never drawn of the piece.
        far = Math.ceil(0.026 * h) + 3;
      const red = (x, y) => {
        const [u, v] = [left + x, top + y];
        if (u < 0 || v < 0 || u >= w || v >= h) return false;
        const p =
          (((Y + v + 4096) >> 1) * cloth.info.width + ((X + u) >> 1)) * 4;
        return cloth.data[p] > 60 && cloth.data[p + 1] < 90;
      };
      let [same, wrong, white, hidden] = [0, 0, 0, 0];
      for (let y = 0; y < high; y++)
        for (let x = 0; x < wide; x++) {
          if (red(x, y)) {
            assert.ok(
              x > 3 && x < wide - 3 && y >= far && y < high - far,
              `${name}: la tela se sale de su pedazo`,
            );
          }
          const [u, v] = [left + x, top + y],
            p =
              ((Math.floor(n / cols) * high + y) * wide * cols +
                (n % cols) * wide +
                x) *
              4,
            q = ((Y + v) * paint.info.width + X + u) * 4,
            inside = u >= 0 && v >= 0 && u < w && v < h;
          // As the graphics card has them: colour by how solid it is.
          const off = (c) =>
            Math.abs(
              (behind.data[p + c] * behind.data[p + 3]) / 255 -
                (inside ? (paint.data[q + c] * paint.data[q + 3]) / 255 : 0),
            );
          const apart = Math.max(off(0), off(1), off(2));
          let near = false;
          for (let j = -4; j <= 4 && !near; j++)
            for (let i = -4; i <= 4 && !near; i++) near = red(x + i, y + j);
          if (!near) apart > 40 ? wrong++ : same++;
          else if (red(x, y) && red(x - 3, y) && red(x + 3, y)) {
            hidden++;
            if (apart < 12) white++;
          }
        }
      assert.ok(
        same > 1500 && wrong < same * 0.01,
        `${name} se volvió a dibujar: corré tools/banderas.mjs (${wrong} de ${same})`,
      );
      assert.ok(
        hidden > 300 && white < hidden * 0.1,
        `${name} todavía tiene la bandera pintada atrás: ${white} de ${hidden}`,
      );
    }
  }
});

test("El grano del suelo se repite sin costura", () => {
  const n = 128,
    data = grain(n);
  // Neighbours across the border differ as little as anywhere else.
  const step = (a, b, k) => Math.abs(data[a * 4 + k] - data[b * 4 + k]);
  for (const k of [0, 1, 2, 3]) {
    let inside = 0,
      border = 0;
    for (let y = 0; y < n; y++) {
      inside = Math.max(inside, step(y * n + 63, y * n + 64, k));
      border = Math.max(border, step(y * n + n - 1, y * n, k));
    }
    assert(border <= inside * 2 + 12, `canal ${k}: ${border} y ${inside}`);
  }
});
test("Un pueblo se ve de más lejos sin llegar al vacío, y una batalla igual que antes", () => {
  // Half of what fits on each screen, as src/world.js counts it.
  const half = (w, h, zoom) => {
    const tall = Math.max(20, (28 * h) / w) / zoom / 2;
    return [(tall * w) / h, tall / FLAT];
  };
  for (const [w, h] of [
    [390, 844],
    [844, 390],
    [1280, 800],
    [2560, 1080],
  ]) {
    const [ex, ez] = half(w, h, 0.46),
      [x, z] = reach(ex, ez, WILDS);
    assert(x + ex <= WILDS[0] && z + ez <= WILDS[1], `${w}×${h}`);
    // Everything that can be built is still within reach.
    assert(x + ex > 39 && z + ez > 31, `${w}×${h}`);
    assert.deepEqual(reach(...half(w, h, LEAST)), [37, 29]);
  }
  assert.equal(new Rig().least, 0.62);
});
