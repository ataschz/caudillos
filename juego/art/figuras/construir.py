# Builds one figure in Blender: blender -b -t 1 -P construir.py -- <sources> <textures> <work> <figure>
# Leaves <work>/<figure>.npz (both meshes, bones, cloth chains) and <work>/<figure>.png (base colour).
import sys, os, time
A = sys.argv[sys.argv.index('--') + 1:]; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, json
import numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True)
import cuerpo, malla, pintura, ropa, figuras
from types import SimpleNamespace as NS
SRC, PH, OUT, NAME = A[:4]; SIZE = 512; malla.CACHE = OUT + '/telas'; pintura.PH = PH; ropa.SRC = SRC; t0 = time.time()
def log(*a): print(f'[{time.time() - t0:5.1f}]', *a, flush=True)
fig = figuras.FIGURES[NAME]; B = cuerpo.Body(SRC, fig['height'], fig['shape'], fig.get('pose')); D = ropa.Dress(B)
fig['dress'](D); log('dressed', len(D.pieces), 'pieces')
bones = [(b, p, B.j[i], B.tip[b]) for i, (b, p) in enumerate(cuerpo.BONES)] + [(b['name'], b['parent'], b['pos'], b['tip']) for b in D.bones]; names = [b[0] for b in bones]
# ---- high resolution: normals, cavities and weights
tris = []; verts = []; n0 = 0
for p in D.pieces:
    p.t = p.tris(); p.n = malla.normals(p.v, p.f); verts.append(p.v); tris.append(p.t + n0); n0 += len(p.v)
    W = np.zeros((len(p.v), len(names)))
    if getattr(p, 'bone', None): W[:, names.index(p.bone)] = 1
    elif hasattr(p, 'bw'):
        for i, b in enumerate(p.bw[0]): W[:, names.index(b)] = p.bw[1][:, i]
    else:
        w = p.w if hasattr(p, 'w') else D.body_weights(p.v, p.f)
        for i, b in enumerate(getattr(p, 'wnames', B.names)): W[:, names.index(b)] += w[:, i]
    p.W = W
every = malla.bvh(np.concatenate(verts), np.concatenate(tris))
for p in D.pieces:
    p.ao = .38 + .62 * malla.occlusion(every, p.v, p.n, 24, .07); a = malla.smooth(p.v, p.f, 6); L = np.median(np.linalg.norm(p.v[p.f[:, 0]] - p.v[p.f[:, 1]], axis=1)); p.cav = malla.smooth(np.clip(((p.v - a) * p.n).sum(1) / max(L, 1e-4), -1, 1), p.f, 1); p.tree = malla.bvh(p.v, p.t)
log('ao', {p.name: round(float(p.ao.mean()), 2) for p in D.pieces}); log('high', sum(len(p.t) for p in D.pieces), 'triangles')
# ---- low resolution
def low(p, target):
    v, t, uv, ch = malla.decimate(p, target); n, W = malla.sample(p.tree, p.v, p.t, v, p.n, p.W); return NS(v=v, t=t, uv=uv, ch=ch, n=cuerpo.unit(n), W=W, p=p)
def fit(limit, scale):
    want = [max(getattr(p, 'floor', 8), int(p.goal * scale)) for p in D.pieces]; return [low(p, w) for p, w in zip(D.pieces, want)]
goal = fig.get('tris', 3100); LOD0 = fit(3500, goal / sum(p.goal for p in D.pieces)); LOD1 = fit(900, 870 / sum(len(l.t) for l in LOD0)); s1 = sum(len(l.t) for l in LOD1)
if s1 > 895: LOD1 = fit(900, 870 / sum(len(l.t) for l in LOD0) * 850 / s1)
log('lods', sum(len(l.t) for l in LOD0), sum(len(l.t) for l in LOD1), {l.p.name: (len(l.t), len(m.t)) for l, m in zip(LOD0, LOD1)})
# ---- atlas: every chart keeps its real size times the density of the piece
boxes = []
for l in LOD0:
    for c in np.unique(np.r_[l.ch]):
        q = np.concatenate([l.uv[l.ch == c].reshape(-1, 2), *[m.uv[m.ch == c].reshape(-1, 2) for m in LOD1 if m.p is l.p]]); lo, hi = q.min(0), q.max(0); boxes.append((l.p, c, lo, np.maximum(hi - lo, .004), getattr(l.p, 'density', 1)))
def pack(scale):
    R = []; o = sorted(range(len(boxes)), key=lambda i: -max(boxes[i][3]) * boxes[i][4]); sky = np.zeros(SIZE, int); pad = 3; out = {}
    for i in o:
        w, h = boxes[i][3] * boxes[i][4] * scale; best = None
        for turn in (0, 1):
            a, b = (w, h) if not turn else (h, w); a, b = int(np.ceil(a)) + pad * 2, int(np.ceil(b)) + pad * 2
            if a > SIZE: continue
            from numpy.lib.stride_tricks import sliding_window_view as sw
            y = sw(sky, a).max(1); x = int(np.argmin(y)); 
            if best is None or y[x] + b < best[0]: best = (y[x] + b, x, y[x], a, b, turn)
        if best is None or best[0] > SIZE: return None
        _, x, y, a, b, turn = best; sky[x:x + a] = y + b; out[i] = (x + pad, y + pad, turn)
    return out
lo, hi = 50, 3000
for _ in range(18):
    m = (lo + hi) / 2; lo, hi = (m, hi) if pack(m) else (lo, m)
place = pack(lo); atlas = {(id(boxes[i][0]), boxes[i][1]): (boxes[i][2], boxes[i][4] * lo, *place[i]) for i in place}; log(f'atlas {lo:.0f} px/m')
def to_px(l):
    out = np.zeros_like(l.uv)
    for c in np.unique(l.ch): o, s, x, y, turn = atlas[(id(l.p), c)]; k = l.ch == c; q = (l.uv[k] - o) * s; out[k] = (q[..., ::-1] if turn else q) + [x, y]
    return out
# ---- paint
img = np.zeros((SIZE, SIZE, 3)); done = np.zeros((SIZE, SIZE), bool)
for l in LOD0:
    px = to_px(l); P = l.v[l.t]; N = l.n[l.t]; I, C, U = [], [], []
    for i in range(len(l.t)):
        a, b, c = px[i]; x0, y0 = np.maximum(np.floor(px[i].min(0) - 1.5).astype(int), 0); x1, y1 = np.minimum(np.ceil(px[i].max(0) + 1.5).astype(int), SIZE - 1); X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(d) < 1e-9: continue
        u = ((b[0] - X - .5) * (c[1] - Y - .5) - (b[1] - Y - .5) * (c[0] - X - .5)) / d; v = ((c[0] - X - .5) * (a[1] - Y - .5) - (c[1] - Y - .5) * (a[0] - X - .5)) / d; w = 1 - u - v; e = 1.4 * max(np.linalg.norm(b - a), np.linalg.norm(c - b), np.linalg.norm(a - c)) / abs(d); k = (np.minimum(np.minimum(u, v), w) > -e)
        k2 = k & ~(done[Y, X] & (np.minimum(np.minimum(u, v), w) < 0))
        if not k2.any(): continue
        done[Y[k2], X[k2]] = True; B3 = np.clip(np.stack([u[k2], v[k2], w[k2]], 1), 0, 1); B3 /= B3.sum(1, keepdims=True); I.append(np.stack([Y[k2], X[k2]], 1)); C.append(B3 @ P[i]); U.append(B3 @ l.uv[i])
    if not I: continue
    I, C, U = map(np.concatenate, (I, C, U)); p = l.p; at = getattr(p, 'attrs', {}); ks = list(at); r = malla.sample(p.tree, p.v, p.t, C, p.v, p.n, p.ao, p.cav, *[at[k].astype(float) for k in ks]); q = NS(p=r[0], n=r[1], ao=r[2], cav=r[3], uv=U, **dict(zip(ks, r[4:]))); img[I[:, 0], I[:, 1]] = np.clip(p.paint(q), .012, 1)
log('painted', f'{done.mean():.0%} of the texture')
for _ in range(12):  # bleed colour into the gaps so mipmaps stay clean
    s = np.zeros_like(img); n = np.zeros((SIZE, SIZE))
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): g = np.roll(done, (dy, dx), (0, 1)); s += np.roll(img, (dy, dx), (0, 1)) * g[..., None]; n += g
    k = ~done & (n > 0); img[k] = s[k] / n[k][:, None]; done |= k
img[~done] = img[done].mean(0)
im = bpy.data.images.new('t', SIZE, SIZE); a = np.ones((SIZE, SIZE, 4), np.float32); a[..., :3] = img[::-1]; im.pixels.foreach_set(a.reshape(-1)); im.filepath_raw = f'{OUT}/{NAME}.png'; im.file_format = 'PNG'; im.save(); im.file_format = 'WEBP'; im.save(filepath=f'{OUT}/{NAME}.webp', quality=fig.get('quality', 80))
seat = float(B.j[0][1] - .105) if fig.get('mounted') else 0.  # riders are measured from the saddle
# ---- final buffers: split only at the borders of the charts
def bake(L, tree=every):
    out = {k: [] for k in ('pos', 'nrm', 'uv', 'col', 'joints', 'weights', 'idx')}; n0 = 0
    for l in L:
        px = to_px(l) / SIZE; key = np.concatenate([l.t.reshape(-1, 1), np.round(px.reshape(-1, 2) * 8192).astype(int)], 1); u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); vi = u[:, 0]; W = l.W[vi]; o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w[w < .02] = 0; w /= w.sum(1, keepdims=True); hv = malla.sample(l.p.tree, l.p.v, l.p.t, l.v, l.p.v)[0]; ao = (.25 + .75 * malla.occlusion(tree, hv, l.n, 40, .4, .012))[vi]  # from the detailed surface, not from under it
        out['pos'].append(l.v[vi] - [0, seat, 0]); out['nrm'].append(l.n[vi]); out['uv'].append(px.reshape(-1, 2)[first]); out['col'].append(np.stack([np.full(len(vi), float(l.p.tint)), np.full(len(vi), float(getattr(l.p, 'coat', 0))), ao, np.full(len(vi), 1 - float(getattr(l.p, 'metal', 0)))], 1)); out['joints'].append(np.where(w > 0, o, 0)); out['weights'].append(w); out['idx'].append(inv.reshape(-1, 3) + n0); n0 += len(vi)
    return {k: np.concatenate(v) for k, v in out.items()}
save = {}
for i, L in enumerate((LOD0, LOD1)):
    for k, v in bake(L).items(): save[f'm{i}_{k}'] = v
log('vertices', len(save['m0_pos']), len(save['m1_pos']))
info = dict(names=names, parents=[names.index(b[1]) if b[1] else -1 for b in bones], tip={k: list(map(float, v)) for k, v in B.tip.items()}, extra=[{k: (np.asarray(v).tolist() if k in ('pos', 'tip', 'frame') else v) for k, v in b.items()} for b in D.bones], height=fig['height'], seat=seat); lift = np.array([0, seat, 0]); info['tip'].update({k: (np.array(info['tip'][k]) - lift).tolist() for k in info['tip'] if k[:4] not in ('axis', 'palm')})
for b in info['extra']: b['pos'], b['tip'] = (np.array(b['pos']) - lift).tolist(), (np.array(b['tip']) - lift).tolist()
np.savez(f'{OUT}/{NAME}.npz', pos=np.array([b[2] for b in bones]) - lift, tips=np.array([b[3] for b in bones]) - lift, info=json.dumps(info), **save); log('done')
