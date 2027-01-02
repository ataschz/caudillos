// The last touch on a figure, over its GLB: fuller shapes that read from far away, a light that falls from the
// head to the feet and a texture with more colour. Bones, clips and triangles stay as they were.
//   node estampa.mjs <in.glb> <out.glb>      only once: it refuses a figure that already has it
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import sharp from 'sharp';
const [from, to] = process.argv.slice(2), who = basename(from, '.glb'), file = readFileSync(from), jl = file.readUInt32LE(12), doc = JSON.parse(file.subarray(20, 20 + jl)), bin = file.subarray(28 + jl);
if (doc.asset.extras?.estampa) throw new Error(who + ' already has it');
doc.asset.extras = { ...doc.asset.extras, estampa: 1 };
const HORSE = who === 'caballo', FIGHTS = ['lancero', 'fusilero', 'jinete', 'coracero', 'colorado', 'veterano', 'montonero', 'litoral', 'caudillo', 'lanza'].includes(who), WOMAN = who === 'mujer', LANCE = ['lancero', 'montonero', 'litoral', 'lanza'].includes(who);
const HEAD = FIGHTS ? 1.27 : 1.2, HAND = FIGHTS ? 1.6 : 1.35, ARM = FIGHTS ? 1.3 : WOMAN ? 1.1 : 1.2, WIDE = FIGHTS ? 1.13 : WOMAN ? 1.04 : 1.08;

const N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, T = { 5126: Float32Array, 5121: Uint8Array, 5123: Uint16Array }, views = doc.bufferViews.map(v => Buffer.from(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)));
const read = i => { const a = doc.accessors[i], C = T[a.componentType], o = a.byteOffset || 0; return new C(Uint8Array.from(views[a.bufferView].subarray(o, o + a.count * N[a.type] * C.BYTES_PER_ELEMENT)).buffer); };
const write = (i, d) => Buffer.from(d.buffer).copy(views[doc.accessors[i].bufferView], doc.accessors[i].byteOffset || 0);
const nodes = doc.nodes, up = nodes.map(() => -1); nodes.forEach((n, i) => n.children?.forEach(c => up[c] = i));
const rest = i => i < 0 ? [0, 0, 0] : rest(up[i]).map((v, k) => v + (nodes[i].translation?.[k] || 0)), joints = doc.skins[0].joints, name = joints.map(j => nodes[j].name), of = n => rest(joints[name.indexOf(n)]);
const clamp = x => Math.min(1, Math.max(0, x)), grow = (p, c, s) => p.map((v, k) => c[k] + (v - c[k]) * s[k]);
/** Thicker around the line from c to d. */
const thick = (p, c, d, s) => { const u = d.map((v, k) => v - c[k]), l = Math.hypot(...u), t = p.reduce((q, v, k) => q + (v - c[k]) * u[k] / l, 0); return p.map((v, k) => { const m = c[k] + u[k] / l * t; return m + (v - m) * s; }); };
const limb = (p, a, b, s) => thick(p, of(a), of(b), s);
function shape(n, p, tool) {
  const side = n.at(-1);
  if (HORSE) return p;
  if (n === 'head' || n.startsWith('gorro')) return grow(p, of('head'), [HEAD, HEAD, HEAD]);
  if (n === 'neck') return grow(p, of('neck'), [1.18, 1.05, 1.18]);
  if (/^hand/.test(n)) return grow(p, of(n), [HAND, HAND * .92, HAND]);
  if (/^fore/.test(n)) return limb(p, n, 'hand' + side, ARM);
  if (/^arm[LR]$/.test(n)) return limb(p, n, 'fore' + side, ARM);
  if (/^(pon|chest|clav)/.test(n)) return [p[0] * WIDE, p[1], p[2] * WIDE];
  if (/^(spine|hips|fal|sot|pol)/.test(n)) return [p[0] * (WIDE + 1) / 2, p[1], p[2] * (WIDE + 1) / 2];
  if (/^thigh/.test(n)) return limb(p, n, 'shin' + side, 1.1);
  if (/^shin/.test(n)) return limb(p, n, 'foot' + side, 1.14);
  if (/^(foot|toe)/.test(n)) return grow(p, of('foot' + side), [1.28, 1, 1]);
  if (n === 'arma' && WOMAN) return grow(p, of('handR'), [1.12, 1.12, 1.12]);
  if (tool[n]) { const { c, d, middle } = tool[n]; if (n !== 'arma') return grow(p, middle, [1.3, 1.3, 1.3]); const t = p.reduce((s, v, k) => s + (v - c[k]) * (d[k] - c[k]), 0) / d.reduce((s, v, k) => s + (v - c[k]) ** 2, 0); return thick(p, c, d, LANCE && t > .86 ? 2.3 : ['jinete', 'coracero', 'colorado', 'caudillo'].includes(who) ? 1.5 : 1.35); }
  return p;
}
for (const m of doc.meshes) {
  const A = m.primitives[0].attributes, P = read(A.POSITION), Q = read(A.NORMAL), W = read(A.WEIGHTS_0), J = read(A.JOINTS_0), K = read(A.COLOR_0), n = P.length / 3, at = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], tool = {};
  for (const t of ['arma', 'zapapico', 'hacha']) {
    const pts = []; for (let i = 0; i < n; i++) if (name[J[i * 4]] === t && W[i * 4] > 200) pts.push(at(i)); if (!pts.length) continue;
    const mean = l => [0, 1, 2].map(k => l.reduce((s, p) => s + p[k], 0) / l.length); pts.sort((a, b) => a[2] - b[2]); tool[t] = { c: mean(pts.slice(0, 6)), d: pts.at(-1), middle: mean(pts) };
  }
  let feet = 9, top = -9; const main = i => { let b = 0; for (let k = 1; k < 4; k++) if (W[i * 4 + k] > W[i * 4 + b]) b = k; return name[J[i * 4 + b]]; }, body = i => !/^(arma|zapapico|hacha|ban)/.test(main(i));
  for (let i = 0; i < n; i++) if (body(i)) { feet = Math.min(feet, P[i * 3 + 1]); top = Math.max(top, P[i * 3 + 1]); }
  const lo = [9, 9, 9], hi = [-9, -9, -9];
  for (let i = 0; i < n; i++) {
    const p = at(i), o = [0, 0, 0], b = main(i), h = (p[1] - feet) / (top - feet); let w = 0;
    for (let k = 0; k < 4; k++) { const g = W[i * 4 + k]; if (!g) continue; w += g; shape(name[J[i * 4 + k]], p, tool).forEach((v, r) => o[r] += v * g); }
    if (body(i)) { const g = HORSE ? .72 + .28 * clamp(h * 1.5) : /^(head|gorro)/.test(b) ? 1 : /^pon/.test(b) ? .42 + .58 * clamp((h - .44) / .31) : .5 + .5 * clamp(h / .75); K[i * 4 + 2] = Math.min(255, K[i * 4 + 2] * g * (.8 + .2 * Math.max(0, Q[i * 3 + 1])) * 1.08); }
    for (let r = 0; r < 3; r++) { const v = P[i * 3 + r] = o[r] / w; lo[r] = Math.min(lo[r], v); hi[r] = Math.max(hi[r], v); }
  }
  write(A.POSITION, P); write(A.COLOR_0, K); const a = doc.accessors[A.POSITION]; if (a.min) { a.min = [...new Float32Array(lo)]; a.max = [...new Float32Array(hi)]; }
}

const image = doc.images[0].bufferView, open = () => sharp(views[image]).removeAlpha(), { data, info } = await open().raw().toBuffer({ resolveWithObject: true }), soft = await open().blur(5).raw().toBuffer(), fine = await open().median(3).raw().toBuffer(), light = (d, i) => .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2];
for (let i = 0; i < data.length; i += 3) { const l = light(fine, i), edge = (l - light(soft, i)) * .45; for (let k = 0; k < 3; k++) { const c = (l + (fine[i + k] + edge - l) * 1.18) / 255; data[i + k] = 255 * clamp((c + .045 * Math.sin((c - .5) * Math.PI)) * 1.04); } }
views[image] = await sharp(data, { raw: info }).webp({ quality: 82 }).toBuffer();

let size = 0; const pad = (b, fill = 0) => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4, fill)]), parts = views.map((b, i) => { doc.bufferViews[i].byteOffset = size; doc.bufferViews[i].byteLength = b.length; const p = pad(b); size += p.length; return p; }); doc.buffers[0].byteLength = size;
const text = pad(Buffer.from(JSON.stringify(doc)), 32), head = Buffer.alloc(20), chunk = Buffer.alloc(8); [0x46546c67, 2, 28 + text.length + size, text.length, 0x4e4f534a].forEach((v, i) => head.writeUInt32LE(v, i * 4)); chunk.writeUInt32LE(size, 0); chunk.writeUInt32LE(0x004e4942, 4);
writeFileSync(to, Buffer.concat([head, text, chunk, ...parts])); console.log(who, file.length, '->', 28 + text.length + size);
