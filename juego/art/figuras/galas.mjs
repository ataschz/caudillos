// What each level of the smithy, and the pride of a faction, adds to a figure: node galas.mjs <figures dir>
// For every figure of GALAS it writes gala-<figure>.glb, meshes that hang from the same bones. Each piece says when it is
// worn: { kind: 'armas' | 'ropa', min, max, own }, where own is for the troop of the faction (1), the others (0) or both.
// The pieces are laid over the published figure, so this goes after estampa.mjs, and again whenever its mesh changes.
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { load } from './raster.mjs';
const DIR = process.argv[2];
// Name: colour, dyed with the faction, metal.
const DYES = { bando: ['d8d5cf', 1, 0], marfil: ['ebe5d6', 0, 0], oro: ['d6a02c', 0, 1], acero: ['a3aeb8', 0, 1], plata: ['ccd5dd', 0, 1], rojo: ['b3221f', 0, 0], suela: ['4a3022', 0, 0], cuero: ['8a5a34', 0, 0], negro: ['211c1b', 0, 0], blanco: ['f3efe6', 0, 0] }, KEYS = Object.keys(DYES);
const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, mix = (a, b, t) => a + (b - a) * t, line = (a, b, n) => Array.from({ length: n }, (_, i) => mix(a, b, i / (n - 1)));

class Bench {
  constructor(g) { this.g = g; this.names = g.joints.map(j => g.doc.nodes[j].name); this.pieces = []; }
  j(n) { const i = this.names.indexOf(n); if (i < 0) throw new Error('no bone ' + n); return i; }
  /** Triangles of the figure whose main bone passes the test. */
  part(test, lod = 0) {
    const m = this.g.meshes[lod], at = i => [0, 1, 2].map(k => m.POSITION[i * 3 + k]), out = [];
    const main = i => { let b = 0; for (let k = 1; k < 4; k++) if (m.WEIGHTS_0[i * 4 + k] > m.WEIGHTS_0[i * 4 + b]) b = k; return this.names[m.JOINTS_0[i * 4 + b]]; };
    for (let t = 0; t < m.idx.length; t += 3) { const v = [m.idx[t], m.idx[t + 1], m.idx[t + 2]]; if (v.every(i => test.test(main(i)))) out.push({ v, p: v.map(at), m }); }
    return out;
  }
  /** First thing that a ray meets, with the weights of that place. */
  hit(part, o, d) {
    let best = null, far = 9;
    for (const q of part) {
      const [a, b, c] = q.p, e = sub(b, a), f = sub(c, a), h = cross(d, f), det = dot(e, h); if (Math.abs(det) < 1e-10) continue;
      const s = sub(o, a), u = dot(s, h) / det; if (u < 0 || u > 1) continue; const k = cross(s, e), v = dot(d, k) / det; if (v < 0 || u + v > 1) continue;
      const t = dot(f, k) / det; if (t > 1e-4 && t < far) { far = t; best = [q, [1 - u - v, u, v]]; }
    }
    if (!best) return null; const [q, bary] = best, w = {};
    q.v.forEach((i, n) => { for (let k = 0; k < 4; k++) if (q.m.WEIGHTS_0[i * 4 + k]) { const j = q.m.JOINTS_0[i * 4 + k]; w[j] = (w[j] || 0) + q.m.WEIGHTS_0[i * 4 + k] * bary[n]; } });
    return { p: add(o, d, far), w };
  }
  /** Bridges what a ray did not meet, in a straight line between its neighbours. */
  fill(row, whole) {
    const n = row.length; if (!row.some(Boolean)) return row;
    return row.map((q, i) => { if (q) return q; const look = s => { for (let k = 1; k < n; k++) { const e = i + s * k; if (!whole && (e < 0 || e >= n)) return null; const h = row[(e + n * n) % n]; if (h) return [h, k]; } return null; }, a = look(-1), b = look(1); if (!a || !b) return null; const u = a[1] / (a[1] + b[1]); return { p: a[0].p.map((v, k) => mix(v, b[0].p[k], u)), w: u < .5 ? a[0].w : b[0].w }; });
  }
  /** A sheet of points [row][column] of { p, w }, coloured by dye(row, column) for each square. */
  sheet(rows, dye, closed = false) {
    const cols = rows[0].length, tris = [];
    for (let r = 0; r + 1 < rows.length; r++) for (let c = 0; c + (closed ? 0 : 1) < cols; c++) { const e = (c + 1) % cols, q = [rows[r][c], rows[r][e], rows[r + 1][e], rows[r + 1][c]], k = typeof dye === 'function' ? dye(r, c) : dye; if (!k || q.includes(null)) continue; tris.push([q[0], q[1], q[2], k], [q[0], q[2], q[3], k]); }
    return tris;
  }
  /** Rings around a line of points: [[point, radius, flat]...]. */
  tube(path, sides, w, dye) {
    const rows = path.map(([p, r, flat = 1], i) => { const d = unit(sub(path[Math.min(i + 1, path.length - 1)][0], path[Math.max(i - 1, 0)][0])), a = unit(cross(d, Math.abs(d[0]) < .9 ? [1, 0, 0] : [0, 0, 1])), b = cross(d, a); return Array.from({ length: sides }, (_, k) => { const t = k / sides * 2 * Math.PI; return { p: add(add(p, a, Math.cos(t) * r), b, Math.sin(t) * r * flat), w }; }); });
    return this.sheet(rows, dye, true);
  }
  /** Ribbon where a plane cuts a part, seen from a centre inside. */
  belt(part, centre, normal, width, lift, n, dye, arc = [0, 2 * Math.PI]) {
    const N = unit(normal), a = unit(cross(N, Math.abs(N[1]) < .8 ? [0, 1, 0] : [0, 0, 1])), b = cross(N, a), whole = arc[1] - arc[0] > 6.28, rows = [-1, 1].map(s => Array.from({ length: n }, (_, i) => { const t = mix(arc[0], arc[1], i / (whole ? n : n - 1)), d = add(a.map(v => v * Math.cos(t)), b, Math.sin(t)), h = this.hit(part, add(add(centre, d, 1.2), N, s * width / 2), d.map(v => -v)); return h && dot(sub(h.p, centre), d) > .03 ? { p: add(h.p, d, lift), w: h.w } : null; })).map((row, side) => {
      // Pulled tight: no strap goes into a hollow.
      row = this.fill(row, whole); if (row.includes(null)) return row; const o = add(centre, N, (side ? 1 : -1) * width / 2), far = row.map(q => Math.hypot(...sub(q.p, o))), way = row.map((q, i) => unit(sub(q.p, o)));
      for (let k = 0; k < 60; k++) for (let i = whole ? 0 : 1; i < n - (whole ? 0 : 1); i++) { const e = (i + n - 1) % n, f = (i + 1) % n, x = add(o, way[e], far[e]), y = add(o, way[f], far[f]), m = [0, 1, 2].map(v => (x[v] + y[v]) / 2); far[i] = Math.max(far[i], dot(sub(m, o), way[i])); }
      return row.map((q, i) => ({ p: add(o, way[i], far[i]), w: q.w }));
    });
    return this.sheet(rows, dye, whole);
  }
  /** The same triangles, thicker around the line from c along d. */
  swell(test, k, dye, keep = () => true) {
    return [0, 1].map(lod => { const part = this.part(test, lod), out = []; let c = [0, 0, 0], n = 0; for (const q of part) for (const p of q.p) { c = add(c, p); n++; } c = c.map(v => v / n); let d = [0, 0, 0]; for (const q of part) for (const p of q.p) { const e = sub(p, c); d = add(d, e, Math.sign(e[2]) || 1); } d = unit(d); let hi = -9, lo = 9; for (const q of part) for (const p of q.p) { const t = dot(sub(p, c), d); hi = Math.max(hi, t); lo = Math.min(lo, t); }
      for (const q of part) { const t = q.p.map(p => (dot(sub(p, c), d) - lo) / (hi - lo)); if (!keep((t[0] + t[1] + t[2]) / 3)) continue; out.push([...q.p.map((p, i) => { const f = add(c, d, dot(sub(p, c), d)), w = {}; for (let e = 0; e < 4; e++) if (q.m.WEIGHTS_0[q.v[i] * 4 + e]) w[q.m.JOINTS_0[q.v[i] * 4 + e]] = q.m.WEIGHTS_0[q.v[i] * 4 + e]; return { p: add(f, sub(p, f), k), w }; }), dye]); } return out; });
  }
  /** make(fine) gives the triangles of a level of detail. */
  wear(when, make) { const both = typeof make === 'function' ? [make(true), make(false)] : make; this.pieces.push({ min: 0, max: 3, own: -1, ...when, lods: both }); }
}
const bone = (b, ...list) => Object.fromEntries(list.length ? list.map(([n, w]) => [b.j(n), w]) : []);

// The horse -----------------------------------------------------------------
function caballo(b) {
  const trunk = b.part(/^(cuerpo|pelvis|pecho|escapula|femur|humero|tibia|radio|cola1)/), neck = b.part(/^(pecho|cuello|cuerpo|escapula|humero|radio)/), head = b.part(/^(cabeza|mandibula|cuello3)/), still = h => { const w = {}; for (const [j, v] of Object.entries(h.w)) { const n = b.names[j], k = /^(femur|tibia|cola)/.test(n) ? 'pelvis' : /^(escapula|humero|radio)/.test(n) ? 'pecho' : n; w[b.j(k)] = (w[b.j(k)] || 0) + v; } return w; };
  /** Saddlecloth: from the withers to the rump, down to low(z). edge is the width of its border. */
  const cloth = (from, to, low, edge, dyes, lift) => fine => {
    if (!fine) lift += .022; const nz = fine ? 10 : 5, zs = [from, from + edge, ...line(from + edge, to - edge, nz - 2).slice(1, -1), to - edge, to], over = fine ? [0, .3, .6, .9, 1.15] : [0, .55, 1.1], down = fine ? [.12, .3, .5, .75, 1] : [.3, 1];
    const rows = zs.map(z => {
      const bottom = low((z - from) / (to - from)), side = s => {
        const pts = over.map(a => { const h = b.hit(trunk, [s * Math.sin(a) * .9, 1.05 + Math.cos(a) * .9, z], [-s * Math.sin(a), -Math.cos(a), 0]); return h && { p: add(h.p, [s * Math.sin(a), Math.cos(a), 0], lift), w: still(h) }; }), last = pts.at(-1); if (!last) return [...pts, ...down.map(() => null), null];
        let x = Math.abs(last.p[0]); for (const u of down) { const y = mix(last.p[1], bottom + edge, u), h = b.hit(trunk, [s * .9, y, z], [-s, 0, 0]); x = Math.max(x, h ? Math.abs(h.p[0]) + lift : 0); pts.push({ p: [s * x, y, z], w: h ? still(h) : last.w }); }
        return [...pts, { p: [s * x, bottom, z], w: pts.at(-1).w }];
      }, l = side(1), r = side(-1); return b.fill([...l.slice(1).reverse(), ...r]);
    });
    const last = rows.length - 2, wide = rows[0].length - 2; return b.sheet(rows, (r, c) => dyes[r === 0 || r === last || c === 0 || c === wide ? 1 : 0]);
  };
  const plain = u => .92 - .06 * Math.sin(u * Math.PI), pointed = u => u > .55 ? .93 - .03 : .9 - .2 * (1 - Math.abs(u - .2) / .35 > 0 ? 1 - Math.abs(u - .2) / .35 : 0), long = u => .74 - .1 * Math.max(0, 1 - Math.abs(u - .2) / .35), rich = u => u > .55 ? .88 : .88 - .24 * Math.max(0, 1 - Math.abs(u - .2) / .35);
  b.wear({ kind: 'ropa', own: 0, min: 1, max: 1 }, cloth(-.5, .26, plain, .085, ['bando', 'marfil'], .026)); b.wear({ kind: 'ropa', own: 0, min: 2, max: 2 }, cloth(-.58, .27, pointed, .12, ['bando', 'oro'], .026)); b.wear({ kind: 'ropa', own: 0, min: 3 }, cloth(-.62, .28, long, .14, ['bando', 'oro'], .034));
  b.wear({ kind: 'ropa', own: 1, max: 0 }, cloth(-.56, .27, plain, .05, ['bando', 'blanco'], .034)); b.wear({ kind: 'ropa', own: 1, min: 1, max: 1 }, cloth(-.6, .27, pointed, .1, ['bando', 'blanco'], .026)); b.wear({ kind: 'ropa', own: 1, min: 2, max: 2 }, cloth(-.64, .28, rich, .12, ['bando', 'oro'], .026)); b.wear({ kind: 'ropa', own: 1, min: 3 }, cloth(-.64, .28, long, .16, ['bando', 'oro'], .034));
  const breast = (dye, w) => fine => b.belt(neck, [0, 1, .26], [0, 1, -.12], w, .02, fine ? 13 : 7, dye, [-Math.PI, 0]), stud = (dye, r, at) => fine => { const h = b.hit(neck, [0, at, 1.4], [0, 0, -1]); return b.tube([[add(h.p, [0, 0, .006]), r], [add(h.p, [0, 0, .03]), r * .7], [add(h.p, [0, 0, .034]), .004]], fine ? 8 : 5, h.w, dye); };
  const bridle = (dye, w) => fine => { const n = fine ? 12 : 6; return [...b.belt(head, [0, 1.33, 1.0], [0, -.62, .78], w, .012, n, dye), ...b.belt(head, [0, 1.42, .9], [0, -.35, .94], w, .012, n, dye)]; };
  for (const [own, min, max, dye, w] of [[0, 2, 2, 'oro', .05], [0, 3, 3, 'oro', .085], [1, 1, 1, 'blanco', .06], [1, 2, 2, 'oro', .075], [1, 3, 3, 'oro', .11]]) { b.wear({ kind: 'ropa', own, min, max }, breast(dye, w)); b.wear({ kind: 'ropa', own, min, max }, stud(dye === 'blanco' ? 'oro' : dye, own ? .07 : .055, 1.0)); b.wear({ kind: 'ropa', own, min, max }, bridle(dye, Math.min(.07, w * .75))); }
  const top = [[0, 1.6, .86], [0, 1.78, .88], [0, 1.95, .85], [0, 2.05, .75], [0, 2.02, .64]], R = [.02, .07, .09, .075, .015]; b.wear({ kind: 'ropa', own: 1, min: 3 }, fine => [...b.tube(top.map((p, i) => [p, R[i]]), fine ? 7 : 4, bone(b, ['cabeza', 1]), 'rojo'), ...b.tube([[[0, 1.55, .87], .035], [[0, 1.62, .87], .03]], fine ? 7 : 4, bone(b, ['cabeza', 1]), 'oro')]);
}

// The riders ----------------------------------------------------------------
const blade = (b, own, sizes) => { for (const [min, k, dye, hilt] of sizes) { b.wear({ kind: 'armas', own, min, max: min === 3 ? 3 : min }, b.swell(/^arma$/, k, dye, t => t > .28)); b.wear({ kind: 'armas', own, min, max: min }, b.swell(/^arma$/, 1.12 + min * .1, hilt, t => t <= .28)); } };
const plume = (b, at, tall, r, dye) => fine => b.tube([[at, r * .4], [add(at, [0, tall * .3, -.004]), r], [add(at, [0, tall * .7, -.012]), r * 1.1], [add(at, [0, tall * .93, -.035]), r * .8], [add(at, [0, tall, -.05]), .006]], fine ? 7 : 4, bone(b, ['head', 1]), dye);
/** Fringed shoulder pieces. */
const shoulders = (b, size, dye, drop) => fine => ['L', 'R'].flatMap(S => { const s = S === 'L' ? 1 : -1, c = add(b.at('arm' + S), [s * .012, .075, 0]), n = fine ? 9 : 5, w = bone(b, ['arm' + S, .5], ['clav' + S, .5]), ring = (r, y) => Array.from({ length: n }, (_, k) => { const t = k / n * 2 * Math.PI; return { p: add(c, [Math.sin(t) * r * size, y - s * Math.sin(t) * r * size * .35, Math.cos(t) * r * size]), w }; }); return b.sheet([ring(.004, .026), ring(.05, .018), ring(.07, -.004), ring(.076, -drop)], dye, true); });
const sash = (b, trunk, dye, width, lift, tilt = 1) => fine => b.belt(trunk, [0, .4 + b.up, .02], [.62 * tilt, .78, 0], width, lift, fine ? 22 : 11, dye);
/** Cape that hangs from the shoulders over the back, down to low. from starts it lower, under a skin. */
const cape = (b, dye, edge, low = -.02, from = .6) => fine => { const n = fine ? 9 : 5, m = fine ? 7 : 4, w = bone(b, ['chest', 1]), end = bone(b, ['chest', .55], ['spine1', .45]); return b.sheet(line(0, 1, m).map(v => line(-1, 1, n).map(u => ({ p: [u * mix(.17, .4, v ** .8), b.up + mix(from, low, v) - .03 * u * u * (1 - v), mix(from < .5 ? -.23 : -.13, -.5, v ** .9) + .07 * u * u + .018 * Math.cos(u * 9) * v], w: v < .3 ? w : end }))), (r, c) => c === 0 || c === n - 2 || r === m - 2 ? edge : dye); };
/** Flag on a staff strapped to the back, turned so that it is seen from any side. */
const flag = (b, tall, long, high, dyes, tails) => fine => {
  const w = bone(b, ['chest', 1]), foot = [-.13, .12 + b.up, -.23], tip = [-.16, tall + b.up, -.3], n = fine ? 9 : 4, m = 4, way = [-.5, 0, -.866], out = [-.866, 0, .5];
  const rows = line(0, 1, m + 1).map(v => line(0, 1, n).map(u => { const y = tip[1] - .03 - v * high, far = long * (tails ? 1 - .3 * (1 - Math.abs(v * 2 - 1)) * u : 1), h = tails ? 0 : (v - .5) * u * high * .9; return { p: add(add([tip[0], y - h * 1 - u * u * .05, tip[2]], way, u * far), out, Math.sin(u * 7 + v) * .04 * u), w }; }));
  return [...b.tube([[foot, .014], [tip, .012]], fine ? 5 : 3, w, 'suela'), ...b.tube([[tip, .012], [add(tip, [0, .03, 0]), .026, .5], [add(tip, [0, .12, 0]), .003]], fine ? 6 : 3, w, dyes[2]), ...b.sheet(rows, r => r === 0 || r === m - 1 ? dyes[1] : dyes[0])];
};
/** Banner that flies under the pennant of a lance, on its bones. */
const banner = (b, long, high, dyes) => fine => {
  const X = b.at('ban1'), out = unit(sub(b.at('ban2'), X)), tip = b.at('arma'), rest = sub(X, tip), up = unit(sub(rest, out.map(v => v * dot(rest, out)))), n = fine ? 9 : 5, m = fine ? 6 : 4, turn = cross(out, up), joint = ['arma', 'ban1', 'ban2', 'ban3'];
  return b.sheet(line(0, 1, m).map(v => line(0, 1, n).map(u => { const k = Math.min(2.999, u * 3), i = Math.floor(k), far = u * (1 - .28 * (1 - Math.abs(v * 2 - 1)) * u); return { p: add(add(add(X, out, far * long), up, -.2 - v * high), turn, Math.sin(u * 6 + v) * .03 * u), w: bone(b, [joint[i], 1 - (k - i)], [joint[i + 1], k - i]) }; })), (r, c) => r === 0 || r === m - 2 || c === n - 2 ? dyes[1] : dyes[0]);
};
/** Horsehair tied under the point of a lance. */
const tuft = (b, r, dye) => fine => { const o = b.at('arma'), X = b.at('ban1'), out = unit(sub(b.at('ban2'), X)), rest = sub(X, o), up = unit(sub(rest, out.map(v => v * dot(rest, out)))), c = add(o, up, dot(rest, up)); return b.tube([[add(c, up, .2), .02], [add(c, up, .16), r], [add(c, up, .06), r * 1.25], [add(c, up, .01), .02]], fine ? 7 : 4, bone(b, ['arma', 1]), dye); };
const plumes = (b, at, dye, sizes) => sizes.forEach(([tall, r], i) => b.wear({ kind: 'ropa', min: i + 1, max: i + 1 }, plume(b, at, tall, r, dye)));
const torso = b => b.part(/^(chest|spine|hips|pon|clav|fal)/);
/** Sabre, carbine and flag. */
function mounted(b, flagged) {
  blade(b, -1, [[1, 1.6, 'plata', 'acero'], [2, 2, 'plata', 'oro'], [3, 2.4, 'plata', 'oro']]);
  b.wear({ kind: 'armas', min: 2 }, fine => { const w = bone(b, ['chest', 1]), a = [.2, .06, -.24], c = [-.2, .78, -.2], at = t => a.map((v, i) => mix(v, c[i], t)); return [...b.tube([[at(0), .034, .5], [at(.28), .026, .7], [at(.5), .019]], fine ? 6 : 4, w, 'suela'), ...b.tube([[at(.46), .015], [at(1), .012]], fine ? 6 : 3, w, 'acero')]; });
  b.wear({ kind: 'armas', min: 3 }, flagged);
}
/** What the clothing of level 2 and 3 adds to anybody. */
function dress(b, size, ...tail) { b.wear({ kind: 'ropa', min: b.up ? 1 : 2 }, sash(b, torso(b), 'blanco', .1, .034)); b.wear({ kind: 'ropa', min: 2 }, shoulders(b, size, 'oro', .07)); if (tail.length) b.wear({ kind: 'ropa', min: 3 }, cape(b, ...tail)); }
function lances(b, own, edge = 'oro') {
  for (const [min, k, dye] of [[1, 1.3, 'plata'], [2, 1.55, 'oro'], [3, 1.8, 'oro']]) b.wear({ kind: 'armas', min, max: min }, b.swell(/^arma$/, k, dye, t => t > .9));
  b.wear({ kind: 'armas', min: 1, max: 1 }, tuft(b, .04, 'blanco')); b.wear({ kind: 'armas', min: 2 }, tuft(b, .055, 'rojo')); b.wear({ kind: 'armas', min: 3 }, own ? banner(b, .78, .42, ['bando', edge]) : banner(b, .58, .32, ['bando', 'blanco']));
}
/** A block of the given size around c. */
const crate = (c, [x, y, z], w, dye) => { const v = [-1, 1].flatMap(i => [-1, 1].flatMap(j => [-1, 1].map(k => ({ p: [c[0] + i * x / 2, c[1] + j * y / 2, c[2] + k * z / 2], w })))); return [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]].flatMap(([a, d, e, f]) => [[v[a], v[d], v[e], dye], [v[a], v[e], v[f], dye]]); };
/** The knapsack, fuller with every level: first the blanket, then a tall pack with the tent, the pot and the canteen. */
function pack(b, rich) {
  const w = bone(b, ['chest', 1]), y = b.up, trim = rich ? 'oro' : 'blanco';
  const roll = (fine, at, half, r, dye, tie) => { const x = [-1, -1, -.62, -.62, -.5, -.5, .5, .5, .62, .62, 1, 1], k = [.05, 1, 1, 1.12, 1.12, 1, 1, 1.12, 1.12, 1, 1, .05]; return fine ? b.sheet(x.map((u, i) => Array.from({ length: 9 }, (_, n) => { const q = n / 9 * 2 * Math.PI; return { p: [at[0] + u * half, at[1] + Math.cos(q) * r * k[i], at[2] + Math.sin(q) * r * k[i]], w }; })), i => i === 2 || i === 3 || i === 7 || i === 8 ? tie : dye, true) : b.tube([[add(at, [-half, 0, 0]), .01], [add(at, [-half, 0, 0]), r], [add(at, [half, 0, 0]), r], [add(at, [half, 0, 0]), .01]].map(([p, q], i) => [add(p, [i * 1e-3, 0, 0]), q]), 5, w, dye); };
  b.wear({ kind: 'ropa', min: 1, max: 1 }, fine => roll(fine, [0, .64 + y, -.24], .24, .062, 'marfil', 'suela'));
  b.wear({ kind: 'ropa', min: 2, max: 2 }, fine => [...roll(fine, [0, .67 + y, -.25], .29, .08, 'bando', trim), ...roll(fine, [0, .2 + y, -.25], .23, .058, 'marfil', 'suela'), ...crate([0, .42 + y, -.23], [.32, .32, .15], w, 'suela')]);
  b.wear({ kind: 'ropa', min: 3 }, fine => [
    ...crate([0, .46 + y, -.27], [.36, .44, .22], w, 'suela'), ...[-.1, .1].flatMap(x => crate([x, .46 + y, -.275], [.04, .45, .235], w, trim)), ...crate([0, .38 + y, -.39], [.22, .2, .07], w, 'cuero'),
    ...roll(fine, [0, .77 + y, -.27], .34, .1, 'bando', trim), ...roll(fine, [0, .17 + y, -.28], .27, .07, 'marfil', 'suela'),
    ...b.tube([[[.25, .3 + y, -.27], .01], [[.25, .301 + y, -.27], .066], [[.25, .42 + y, -.27], .074], [[.25, .43 + y, -.27], .08], [[.25, .445 + y, -.27], .02]], fine ? 8 : 5, w, 'acero'), ...b.tube([[[-.2, .36 + y, -.27], .01], [[-.205, .36 + y, -.27], .075], [[-.265, .36 + y, -.27], .075], [[-.27, .36 + y, -.27], .01]], fine ? 8 : 5, w, trim === 'oro' ? 'oro' : 'cuero')]);
}
function rifles(b, rich) {
  for (const [min, k] of [[1, 2], [2, 2.4], [3, 2.9]]) b.wear({ kind: 'armas', min, max: min }, b.swell(/^arma$/, k, 'plata', t => t > .78));
  b.wear({ kind: 'armas', min: 2 }, b.swell(/^arma$/, 1.3, 'oro', t => t > .5 && t < .72)); pack(b, rich);
}
const hat = (b, x, y, z = 0) => add(b.at('head'), [x, y, z]);
function jinete(b) { mounted(b, flag(b, 1.42, .46, .26, ['bando', 'bando', 'oro'])); plumes(b, hat(b, .09, .216), 'blanco', [[.28, .042], [.36, .052], [.46, .062]]); dress(b, 1.7, 'bando', 'oro'); }
function colorado(b) { mounted(b, flag(b, 1.62, .62, .4, ['bando', 'oro', 'oro'], true)); plumes(b, hat(b, -.09, .17, .02), 'blanco', [[.32, .045], [.42, .056], [.54, .068]]); dress(b, 1.75, 'bando', 'oro'); }
function caudillo(b) { blade(b, -1, [[1, 1.7, 'plata', 'oro'], [2, 2.1, 'plata', 'oro'], [3, 2.6, 'plata', 'oro']]); b.wear({ kind: 'armas', min: 3 }, flag(b, 1.72, .7, .46, ['bando', 'oro', 'oro'], true)); plumes(b, hat(b, .02, .3), 'blanco', [[.3, .045], [.4, .056], [.5, .068]]); dress(b, 1.6, 'bando', 'oro'); }
function lancero(b) { lances(b, false); plumes(b, hat(b, -.09, .17, .02), 'blanco', [[.32, .05], [.4, .058], [.5, .066]]); dress(b, 1.6, 'bando', 'oro', -.35); }
function montonero(b) { lances(b, true); plumes(b, hat(b, .1, .2), 'rojo', [[.28, .042], [.38, .054], [.5, .066]]); b.wear({ kind: 'ropa', min: 1, max: 1 }, sash(b, torso(b), 'blanco', .11, .034)); b.wear({ kind: 'ropa', min: 2 }, sash(b, torso(b), 'oro', .13, .034)); b.wear({ kind: 'ropa', min: 2 }, shoulders(b, 1.9, 'oro', .08)); b.wear({ kind: 'ropa', min: 3 }, cape(b, 'rojo', 'oro', -.45, .3)); }
function litoral(b) { lances(b, true, 'blanco'); plumes(b, hat(b, -.1, .2), 'blanco', [[.34, .052], [.44, .06], [.54, .068]]); dress(b, 1.75, 'bando', 'blanco', -.45); }
function fusilero(b) { rifles(b, false); plumes(b, hat(b, 0, .42, .06), 'blanco', [[.3, .05], [.38, .058], [.48, .066]]); dress(b, 1.5); }
function veterano(b) { rifles(b, true); plumes(b, hat(b, -.13, .16), 'blanco', [[.34, .044], [.44, .055], [.56, .066]]); dress(b, 1.7); }
function coracero(b) {
  const trunk = b.part(/^(chest|spine|hips|clav|fal)/); blade(b, -1, [[1, 1.7, 'plata', 'oro'], [2, 2.1, 'plata', 'oro'], [3, 2.6, 'plata', 'oro']]);
  const sun = (r, rays) => fine => { const n = fine ? rays * 2 : rays, out = [], mid = b.hit(trunk, [0, .43, 1], [0, 0, -1]), ring = Array.from({ length: n }, (_, k) => { const t = k / n * 2 * Math.PI, q = r * (fine && k % 2 ? .58 : 1), h = b.hit(trunk, [Math.sin(t) * q, .43 + Math.cos(t) * q, 1], [0, 0, -1]); return h && { p: add(h.p, [0, 0, .014]), w: h.w }; }), c = { p: add(mid.p, [0, 0, .032]), w: mid.w }; ring.forEach((p, k) => p && ring[(k + 1) % n] && out.push([c, ring[(k + 1) % n], p, 'oro'])); return out; };
  b.wear({ kind: 'armas', min: 2 }, sun(.13, 9)); b.wear({ kind: 'armas', min: 3 }, fine => [...b.belt(trunk, [0, .24, .02], [0, 1, 0], .05, .014, fine ? 20 : 10, 'oro'), ...b.belt(trunk, [0, .565, .02], [0, 1, -.12], .045, .012, fine ? 20 : 10, 'oro')]);
  b.wear({ kind: 'armas', min: 3 }, flag(b, 1.62, .62, .4, ['bando', 'oro', 'oro'], true));
  for (const [min, tall, r] of [[1, .32, .045], [2, .42, .056], [3, .54, .068]]) b.wear({ kind: 'ropa', min, max: min }, plume(b, [.11, .93 + b.up, .03], tall, r, 'blanco'));
  b.wear({ kind: 'ropa', min: 1 }, sash(b, trunk, 'blanco', .1, .034)); b.wear({ kind: 'ropa', min: 2 }, shoulders(b, 1.75, 'oro', .062)); b.wear({ kind: 'ropa', min: 3 }, cape(b, 'bando', 'oro'));
}
const GALAS = { caballo, jinete, coracero, colorado, caudillo, lancero, montonero, litoral, fusilero, veterano };

/** Same skeleton as the figure, two meshes and a strip of colours. */
async function write(b, name) {
  const { doc } = b.g, chunks = [], views = [], acc = []; let size = 0;
  const view = (buf, target) => { const pad = Buffer.alloc((4 - buf.length % 4) % 4); views.push({ buffer: 0, byteOffset: size, byteLength: buf.length, ...(target && { target }) }); chunks.push(buf, pad); size += buf.length + pad.length; return views.length - 1; };
  const put = (data, componentType, type, count, extra = {}, target = 34962) => { acc.push({ bufferView: view(Buffer.from(data.buffer, data.byteOffset, data.byteLength), target), componentType, type, count, ...extra }); return acc.length - 1; };
  const rank = p => [p.kind, p.own, p.min, p.max].join(), pieces = b.pieces.sort((x, y) => rank(x) < rank(y) ? -1 : rank(x) > rank(y) ? 1 : 0), meshes = [], tally = [];
  for (const lod of [0, 1]) {
    const seen = new Map(), V = { p: [], n: [], u: [], c: [], j: [], w: [] }, index = [], ranges = [];
    for (const piece of pieces) {
      const tris = piece.lods[lod], smooth = new Map(), id = p => p.map(v => Math.round(v * 5e3)).join(); seen.clear();
      for (const [x, y, z] of tris) { const n = cross(sub(y.p, x.p), sub(z.p, x.p)); for (const q of [x, y, z]) smooth.set(id(q.p), add(smooth.get(id(q.p)) || [0, 0, 0], n)); }
      const from = index.length;
      for (const t of tris) for (const q of t.slice(0, 3)) { const k = id(q.p) + t[3]; if (!seen.has(k)) { seen.set(k, V.p.length / 3); const d = KEYS.indexOf(t[3]), n = unit(smooth.get(id(q.p))), top = Object.entries(q.w).sort((r, s) => s[1] - r[1]).slice(0, 4), sum = top.reduce((r, s) => r + s[1], 0), w = top.map(s => Math.round(s[1] / sum * 255)); w[0] += 255 - w.reduce((r, s) => r + s, 0); V.p.push(...q.p); V.n.push(...n); V.u.push((d + .5) / KEYS.length * 65535, 32767); V.c.push(DYES[t[3]][1] * 255, 0, 235, DYES[t[3]][2] ? 0 : 255); for (let e = 0; e < 4; e++) { V.j.push(top[e] ? +top[e][0] : 0); V.w.push(w[e] || 0); } } index.push(seen.get(k)); }
      const last = ranges.at(-1), when = { kind: piece.kind, own: piece.own, min: piece.min, max: piece.max }; if (last && rank(last) === rank(piece)) last.count += index.length - from; else ranges.push({ ...when, from, count: index.length - from });
    }
    const n = V.p.length / 3, P = new Float32Array(V.p), box = f => [0, 1, 2].map(k => { let m = P[k]; for (let i = k; i < P.length; i += 3) m = f(m, P[i]); return m; }), norm = { normalized: true };
    meshes.push({ name: `gala-${name}_${lod}`, extras: { galas: ranges }, primitives: [{ attributes: { POSITION: put(P, 5126, 'VEC3', n, { min: box(Math.min), max: box(Math.max) }), NORMAL: put(new Float32Array(V.n), 5126, 'VEC3', n), TEXCOORD_0: put(new Uint16Array(V.u), 5123, 'VEC2', n, norm), COLOR_0: put(new Uint8Array(V.c), 5121, 'VEC4', n, norm), JOINTS_0: put(new Uint8Array(V.j), 5121, 'VEC4', n), WEIGHTS_0: put(new Uint8Array(V.w), 5121, 'VEC4', n, norm) }, indices: put(new Uint16Array(index), 5123, 'SCALAR', index.length, {}, 34963), material: 0, mode: 4 }] }); tally.push(index.length / 3);
  }
  const strip = Buffer.alloc(KEYS.length * 8 * 8 * 3); KEYS.forEach((k, d) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) Buffer.from(DYES[k][0], 'hex').copy(strip, (y * KEYS.length * 8 + d * 8 + x) * 3); });
  const image = view(await sharp(strip, { raw: { width: KEYS.length * 8, height: 8, channels: 3 } }).webp({ lossless: true }).toBuffer()), ibm = put(new Float32Array(b.g.ibm), 5126, 'MAT4', b.g.joints.length, {}, null);
  const bones = doc.nodes.filter(n => n.mesh === undefined), nodes = [...bones, ...meshes.map((m, i) => ({ name: m.name, mesh: i, skin: 0 }))], out = { asset: { version: '2.0', generator: 'caudillos galas' }, scene: 0, scenes: [{ nodes: [0, bones.length, bones.length + 1] }], nodes, meshes, skins: [{ ...doc.skins[0], inverseBindMatrices: ibm }], materials: [{ name: 'gala', pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0 }, doubleSided: true }], textures: [{ source: 0 }], images: [{ bufferView: image, mimeType: 'image/webp' }], accessors: acc, bufferViews: views, buffers: [{ byteLength: size }] };
  let text = Buffer.from(JSON.stringify(out)); text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)]); const head = Buffer.alloc(20), tail = Buffer.alloc(8); [0x46546c67, 2, 28 + text.length + size, text.length, 0x4e4f534a].forEach((v, i) => head.writeUInt32LE(v, i * 4)); tail.writeUInt32LE(size, 0); tail.writeUInt32LE(0x004e4942, 4);
  writeFileSync(`${DIR}/gala-${name}.glb`, Buffer.concat([head, text, tail, ...chunks])); console.log(`gala-${name}`, Math.round((28 + text.length + size) / 1024), 'KB,', tally.join('/'), 'triangles in all');
}
for (const [name, clothe] of Object.entries(GALAS)) {
  const g = await load(`${DIR}/${name}.glb`), b = new Bench(g); b.at = n => { let i = g.joints[b.j(n)], p = [0, 0, 0]; for (; i >= 0; i = g.parent[i]) p = add(p, g.doc.nodes[i].translation || [0, 0, 0]); return p; };
  b.up = b.names.includes('chest') ? b.at('chest')[1] - .31 : 0; clothe(b); await write(b, name);
}
