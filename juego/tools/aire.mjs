// Packs reeds, flowers, birds and smoke (see art/blender/aire.py) in one sheet.
//   node tools/aire.mjs <renders directory>/aire
// With a second word it keeps the sheet that there is and adds what is new, as
// was done with the palisade (art/blender/zanja.py):
//   node tools/aire.mjs <renders directory>/zanja suma
import sharp from "sharp";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const [, , dir, more] = process.argv,
  W = 1024,
  H = 512,
  PAD = 3;
const list = [];
for (const file of readdirSync(dir).filter((f) => f.endsWith(".png"))) {
  const name = file.slice(0, -4),
    smoke = name.startsWith("humo");
  const { data, info } = await sharp(`${dir}/${file}`)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  // The faintest shade around a piece would show the edge of its square.
  if (more)
    for (let i = 3; i < data.length; i += 4)
      if (data[i] < 28) data[i] = Math.max(0, (data[i] - 14) * 2);
  let [l, t, r, b] = [info.width, info.height, -1, -1];
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++)
      if (smoke || data[(y * info.width + x) * 4 + 3] > 9) {
        l = Math.min(l, x);
        r = Math.max(r, x);
        t = Math.min(t, y);
        b = Math.max(b, y);
      }
  // `dense` is how many times finer than the sheet it was rendered.
  const [ax, ay, dense = 1] = JSON.parse(readFileSync(`${dir}/${name}.json`));
  list.push({ name, data, stride: info.width, l, t, ax, ay, dense });
  Object.assign(list.at(-1), { w: r - l + 1, h: b - t + 1 });
}
list.sort((a, b) => b.h - a.h || (a.name < b.name ? -1 : 1));
const kept = more
    ? JSON.parse(readFileSync("art/aire.json")).aire
    : /** @type {Record<string, number[]>} */ ({}),
  sheet = more
    ? await sharp("art/aire.webp").ensureAlpha().raw().toBuffer()
    : Buffer.alloc(W * H * 4),
  aire = Object.fromEntries(
    Object.entries(kept).filter(([name]) => !list.some((s) => s.name === name)),
  );
let x = PAD,
  y = Math.max(0, ...Object.values(aire).map((s) => s[2] + s[4])) + PAD,
  row = 0;
// What was there of those that are done again.
sheet.fill(0, y * W * 4);
for (const s of list) {
  if (x + s.w + PAD > W) {
    x = PAD;
    y += row + PAD;
    row = 0;
  }
  if (y + s.h + PAD > H) throw Error("No entra " + s.name);
  for (let j = 0; j < s.h; j++) {
    const from = ((s.t + j) * s.stride + s.l) * 4;
    s.data.copy(sheet, ((y + j) * W + x) * 4, from, from + s.w * 4);
  }
  aire[s.name] = [6, x, y, s.w, s.h, s.ax - s.l, +(s.ay - s.t).toFixed(1)];
  if (s.dense !== 1) aire[s.name].push(s.dense);
  x += s.w + PAD;
  row = Math.max(row, s.h);
}
await sharp(sheet, { raw: { width: W, height: H, channels: 4 } })
  .webp({ quality: more ? 88 : 82, alphaQuality: more ? 92 : 85, effort: 6 })
  .toFile("art/aire.webp");
writeFileSync("art/aire.json", JSON.stringify({ size: [W, H], ppu: 60, aire }));
console.log(list.length, "sprites, down to", y + row);
