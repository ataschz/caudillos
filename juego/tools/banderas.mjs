// What is behind the flag of each building, so that the wind can move the cloth
// without leaving the painted one, or a smear, in its place.
//
//   node tools/banderas.mjs        writes art/banderas.webp
//
// The drawings are not touched: a small piece of each one goes to a sheet of its
// own, with the flag filled in from the roof, the wall or the shadow around it.
// Whoever draws a building again, or moves it in its sheet, runs this again:
// camara.test.js tells when it is needed.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { BACK, BACKS, FLAGS } from "../src/viento.js";

const at = (file) => fileURLToPath(new URL(`../${file}`, import.meta.url)),
  raw = async (file) =>
    sharp(readFileSync(at(file)))
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
const SHEETS = [
  ["art/atlas.json", "campo", "art/campo.webp", "art/divisas.webp"],
  [
    "art/pueblo.json",
    "pueblo",
    "public/caudillos/caserio.webp",
    "public/caudillos/ropas.webp",
  ],
];
const [WIDE, HIGH, COLS] = BACK,
  R = 4, // half of the piece that is copied each time
  AROUND = 60, // how far from the flag it looks for one
  // How much it prefers what is near, and those that ask for more.
  NEAR = 3,
  NEARER = {
    mangrullo: 40,
    pulperia: 120,
    pulperia2: 40,
    posta2: 40,
    parque: 12,
  },
  // How far into the air is what the cloth hides: a merlon ends there, or the
  // roof of a chimney. In pixels of the piece.
  AIR = {
    estancia: (x, y) => 39 - y,
    posta2: (x, y) => Math.max(38 - y, (69 - x) * 0.8 - (y - 38) * 0.6),
  },
  // That roof is so small that each row goes on as it is seen on its right.
  ROWS = new Set(["posta2"]);

/** Fills `hole` with pieces of what surrounds it, the clearest edges first.
 * `px` are the colours, already multiplied; `banned` is never copied, and
 * `pole` tells nothing about what is behind it. */
function fill(px, w, h, hole, banned, pole, near) {
  const sure = Float32Array.from(hole, (x) => (x ? 0 : 1)),
    open = Uint8Array.from(hole),
    blank = (p) => open[p] || pole[p],
    whole = new Uint8Array(w * h),
    steps = [];
  for (let y = R; y < h - R; y++)
    next: for (let x = R; x < w - R; x++) {
      for (let j = -R; j <= R; j++)
        for (let i = -R; i <= R; i++)
          if (banned[(y + j) * w + x + i]) continue next;
      whole[y * w + x] = 1;
    }
  // Nearest first: what is near is more likely to be the same.
  for (let y = -AROUND; y <= AROUND; y++)
    for (let x = -AROUND; x <= AROUND; x++)
      steps.push([Math.hypot(x, y), x, y]);
  steps.sort((a, b) => a[0] - b[0]);
  const light = (p) =>
    px[p * 4] + px[p * 4 + 1] + px[p * 4 + 2] + px[p * 4 + 3];
  for (;;) {
    let best = -1,
      most = -1;
    for (let y = R; y < h - R; y++)
      for (let x = R; x < w - R; x++) {
        const p = y * w + x;
        if (!open[p]) continue;
        const [l, r, u, d] = [
          open[p - 1],
          open[p + 1],
          open[p - w],
          open[p + w],
        ];
        if (l && r && u && d) continue;
        let trust = 0,
          edge = 0;
        for (let j = -R; j <= R; j++)
          for (let i = -R; i <= R; i++) {
            const q = p + j * w + i;
            if (blank(q)) continue;
            trust += sure[q];
            // A line that arrives at the hole goes on into it.
            if ([q + 1, q - 1, q + w, q - w].some(blank)) continue;
            const gx = light(q + 1) - light(q - 1),
              gy = light(q + w) - light(q - w);
            edge = Math.max(edge, Math.abs(-gy * (l - r) + gx * (u - d)));
          }
        const worth = (trust / (2 * R + 1) ** 2) * (edge / 2000 + 0.02);
        if (worth > most) [most, best] = [worth, p];
      }
    if (best < 0) return;
    const known = [];
    let trust = 0;
    for (let j = -R; j <= R; j++)
      for (let i = -R; i <= R; i++)
        if (!blank(best + j * w + i)) {
          known.push(j * w + i);
          trust += sure[best + j * w + i];
        }
    let from = 0,
      least = Infinity;
    const [bx, by] = [best % w, Math.floor(best / w)];
    for (const [far, x, y] of steps) {
      let off = known.length * near * far;
      if (off >= least) break;
      if (bx + x < 0 || bx + x >= w || by + y < 0 || by + y >= h) continue;
      const s = best + y * w + x;
      if (!whole[s]) continue;
      for (const k of known) {
        for (let c = 0; c < 4; c++)
          off += (px[(s + k) * 4 + c] - px[(best + k) * 4 + c]) ** 2;
        if (off >= least) break;
      }
      if (off < least) [least, from] = [off, s];
    }
    for (let j = -R; j <= R; j++)
      for (let i = -R; i <= R; i++) {
        const k = j * w + i;
        if (!open[best + k]) continue;
        for (let c = 0; c < 4; c++)
          px[(best + k) * 4 + c] = px[(from + k) * 4 + c];
        open[best + k] = 0;
        sure[best + k] = trust / (2 * R + 1) ** 2;
      }
  }
}

const rows = Math.ceil(Object.keys(FLAGS).length / COLS),
  sheet = Buffer.alloc(WIDE * COLS * HIGH * rows * 4);
for (const [table, part, art, cloth] of SHEETS) {
  const all = JSON.parse(readFileSync(at(table)))[part],
    paint = await raw(art),
    mask = await raw(cloth);
  for (const [n, name] of Object.keys(FLAGS).entries()) {
    if (!all[name]) continue;
    const [, X, Y, w, h] = all[name],
      [left, top] = BACKS(name, all[name]),
      [pole] = FLAGS[name];
    // A bigger piece, to have where to copy from.
    const W = WIDE + AROUND * 2,
      H = HIGH + AROUND * 2,
      px = new Float32Array(W * H * 4),
      red = new Float32Array(W * H),
      outside = new Uint8Array(W * H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const [u, v] = [left - AROUND + x, top - AROUND + y],
          p = y * W + x;
        outside[p] = u < 0 || v < -R || u >= w || v >= h ? 1 : 0;
        if (u < 0 || v < 0 || u >= w || v >= h) continue;
        const q = ((Y + v) * paint.info.width + X + u) * 4,
          a = paint.data[q + 3] / 255;
        for (let c = 0; c < 3; c++) px[p * 4 + c] = paint.data[q + c] * a;
        px[p * 4 + 3] = a * 255;
        const m =
          (((Y + v + 4096) >> 1) * mask.info.width + ((X + u) >> 1)) * 4;
        red[p] = mask.data[m] > 60 && mask.data[m + 1] < 90 ? 1 : 0;
      }
    // The cloth and the paint that its edge left around it, but not its pole.
    const hole = new Uint8Array(W * H),
      banned = Uint8Array.from(outside),
      staff = new Uint8Array(W * H),
      air = new Float32Array(W * H),
      stick = pole * w - left + AROUND;
    for (let y = 3; y < H - 3; y++)
      for (let x = 3; x < W - 3; x++) {
        const p = y * W + x;
        let near = false;
        for (let j = -3; j <= 3; j++)
          for (let i = -3; i <= 3; i++) near ||= red[p + j * W + i];
        if (near && x >= stick - 0.5) {
          air[p] = Math.max(
            0,
            Math.min(1, AIR[name]?.(x - AROUND, y - AROUND) ?? 0),
          );
          if (air[p] === 1) px.fill(0, p * 4, p * 4 + 4);
          else hole[p] = 1;
        } else if (Math.abs(x - stick + 2) < 4) staff[p] = 1;
        if (near || staff[p]) banned[p] = 1;
      }
    if (ROWS.has(name))
      for (let p = W * H - 1; p >= 0; p--) {
        if (!hole[p]) continue;
        px.copyWithin(p * 4, p * 4 + 4, p * 4 + 8);
        hole[p] = 0;
      }
    fill(px, W, H, hole, banned, staff, NEARER[name] ?? NEAR);
    for (const [p, a] of air.entries())
      if (a) for (let c = 0; c < 4; c++) px[p * 4 + c] *= 1 - a;
    for (let y = 0; y < HIGH; y++)
      for (let x = 0; x < WIDE; x++) {
        const p = ((y + AROUND) * W + x + AROUND) * 4,
          q =
            ((Math.floor(n / COLS) * HIGH + y) * WIDE * COLS +
              (n % COLS) * WIDE +
              x) *
            4,
          a = px[p + 3] / 255;
        for (let c = 0; c < 3; c++)
          sheet[q + c] = a ? Math.min(255, Math.round(px[p + c] / a)) : 0;
        sheet[q + 3] = Math.round(px[p + 3]);
      }
  }
}
const file = at("art/banderas.webp"),
  { size } = await sharp(sheet, {
    raw: { width: WIDE * COLS, height: HIGH * rows, channels: 4 },
  })
    .webp({ quality: 92, alphaQuality: 100, effort: 6 })
    .toFile(file);
console.log(`${file}: ${(size / 1000).toFixed(0)} kB`);
