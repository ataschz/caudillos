// Contact sheet: node ver.mjs <file.glb> <out.png> [clip=walk] [n=8|all|0,3,6] [dirs=0,45] [h=100] [zoom=1] [lod=0] [view=juego] [tint=c8862a] [mode=] [cols=]
import sharp from 'sharp';
import { load, pose, skin, draw } from './raster.mjs';
const [file, out, ...rest] = process.argv.slice(2), o = Object.fromEntries(rest.map(s => s.split('='))), g = await load(file), clip = o.clip, c = g.clips[clip], F = c ? Math.round(c.duration * 30) + 1 : 1;
const frames = !c ? [0] : o.n === 'all' ? [...Array(F).keys()] : /,|^0$/.test(o.n || '') ? o.n.split(',').map(Number) : Array.from({ length: +(o.n || 8) }, (_, i) => Math.round(i * (F - 1) / Math.max(1, +(o.n || 8) - (g.loop ? 0 : 1))));
const dirs = (o.dirs || '0').split(',').map(Number), px = +(o.h || 100), zoom = +(o.zoom || 1), scale = px * zoom / 1.7, tall = +(o.alto || 2.3), wide = +(o.ancho || 1.7), cw = Math.round(wide * scale), ch = Math.round(tall * scale), mesh = g.meshes[+(o.lod || 0)], view = o.view || 'juego', cy = +(o.cy ?? (view === 'juego' ? .55 : .9)), cx = +(o.cx || 0);
const hex = h => [0, 2, 4].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2), tint = hex(o.tint || 'd08a2e'), coat = hex(o.coat || 'd8d0c0'), cells = [];
for (const d of dirs) for (const f of frames) { const s = skin(g, mesh, pose(g, clip, f / 30), d * Math.PI / 180); cells.push(draw([{ g, mesh, ...s, tint, coat }], { w: cw, h: ch, scale, cx, cy, view, ss: zoom > 2 ? 2 : 4, mode: o.mode })); }
const cols = +(o.cols || (dirs.length > 1 && frames.length === 1 ? dirs.length : frames.length)), rows = Math.ceil(cells.length / cols);
await sharp({ create: { width: cols * cw, height: rows * ch, channels: 3, background: '#000' } }).composite(cells.map((b, i) => ({ input: b, raw: { width: cw, height: ch, channels: 3 }, left: i % cols * cw, top: Math.floor(i / cols) * ch }))).png().toFile(out);
console.log(out, cols * cw, 'x', rows * ch, mesh.idx.length / 3, 'triangles');
