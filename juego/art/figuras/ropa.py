# Wardrobe: each function returns high resolution pieces fitted on a Body.
import numpy as np
from cuerpo import unit, rot, between
from malla import *
from pintura import *

class Dress:
    """A body, its layers and the extra bones of cloth and weapon."""
    def __init__(s, B):
        s.B = B; f = B.m['f']; s.fn = B.m['names'][B.m['g']]; s.f = f; s.pieces = []; s.bones = []; s.chains = []
        s.J = lambda n: B.j[B.names.index(n)]; s.tip = B.tip
        cube = lambda n: B.v[np.unique(f[s.fn == n])].mean(0); s.eye = {S: cube(f'joint-{S.lower()}-eye') for S in 'LR'}; s.mouth = cube('joint-mouth')
        s.tree = None; s.skin = compact(B.v, f[s.fn == 'body'], B.w); t = f[s.fn == 'helper-tights']; s.tights = compact(B.v, t, B.w)
        v, q, w = s.skin; s.stree = bvh(v, q); s.stri = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); s.stree = bvh(v, s.stri)
    def w(s, W, *names): return sum(W[:, s.B.names.index(n)] for n in names)
    def body_weights(s, v, f, n=6):
        """Weights of the nearest skin, softened along the cloth. Hands never pull on cloth."""
        w = sample(s.stree, s.skin[0], s.stri, v, s.skin[2])[0]
        for S in 'LR': a, b = s.B.names.index('hand' + S), s.B.names.index('fore' + S); w[:, b] += w[:, a]; w[:, a] = 0
        return smooth(w, f, n)
    def add(s, p): s.pieces.append(p); return p
    def bone(s, name, parent, pos, tip, **k): s.bones.append(dict(name=name, parent=parent, pos=np.asarray(pos, float), tip=np.asarray(tip, float), **k)); return name
    def shell(s, keep, ease, sub=1, rough=2):
        """Copy of the clothing shell where keep(centres, weights) holds, pushed out by ease(v)."""
        v, f, w = s.tights; c = v[f].mean(1); k = keep(c, w[f].mean(1)); v, f, w = compact(v, f[k], w); n = normals(v, f)
        for _ in range(sub): v, f, w, n = subdivide(v, f, w, n)
        b = np.isin(np.arange(len(v)), border(f)); v = smooth(v, f, rough, .5, ~b); n = unit(smooth(n, f, 3)); e = ease(v); return v + n * (e[:, None] if np.ndim(e) else e), f, w

SIDE = {'L': 1, 'R': -1}
def limb_uv(D, v, f, W):
    """Cylindrical charts for torso, arms and legs, seams hidden at the back and inside."""
    J = D.J; g = W[f].mean(1); names = D.B.names; col = lambda *n: g[:, [names.index(x) for x in n]].sum(1); x = v[f].mean(1)
    parts = [('t', col('hips', 'spine1', 'spine2', 'chest', 'neck', 'clavL', 'clavR') + 1e-6, J('hips'), J('neck'), (0, 0, -1))]
    for S in 'LR': parts += [('a' + S, col('arm' + S, 'fore' + S, 'hand' + S), J('arm' + S), J('hand' + S), (-SIDE[S], 0, -.3)), ('l' + S, col('thigh' + S, 'shin' + S, 'foot' + S, 'toe' + S) , J('thigh' + S), J('foot' + S), (-SIDE[S], 0, -.4))]
    k = np.argmax(np.stack([p[1] for p in parts]), 0); k = np.where((k == 0) | (k % 2 == 1), k, k); uv = np.zeros((*f.shape, 2))
    for i, p in enumerate(parts):
        m = k == i
        if m.any(): uv[m] = cyl_uv(v, f[m], p[2], p[3], p[4])
    return uv, k

# ------------------------------------------------------------ skin
def skin_mask(D, p, name):
    im = bpy.data.images.load(f'{SRC}/textures/mpfb_{name}.jpg'); w, h = im.size; a = np.empty(w * h * im.channels, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, -1)[:, :, 0]; bpy.data.images.remove(im)
    return a[np.clip((p[:, 1] * h).astype(int), 0, h - 1), np.clip((p[:, 0] * w).astype(int), 0, w - 1)]
SRC = None
def cut_skin(D, keep):
    """Part of the skin with its MakeHuman UV (per corner) and vertex UV."""
    B = D.B; m = D.fn == 'body'; f = D.f[m]; ft = B.m['ft'][m]; c = B.v[f].mean(1); k = keep(c, B.w[f].mean(1)); f, ft = f[k], ft[k]; vt = B.m['vt']; one = np.zeros((len(B.v), 2)); one[f.reshape(-1)] = vt[ft.reshape(-1)]
    v, g, w, u = compact(B.v, f, B.w, one); return v, g, w, vt[ft], u
def head(D, tone='b98560', brow='21150e', beard=0, tris=430, age=0, lips='a35f4c', density=2.4):
    J = D.J; ey = D.eye['L'][1]; v, f, w, uv, u = cut_skin(D, lambda c, g: D.w(g, 'head') + D.w(g, 'neck') > .45)
    n = normals(v, f); c = v[f].mean(1); o = occlusion(bvh(v, f), c, unit(np.cross(v[f[:, 2]] - v[f[:, 0]], v[f[:, 3]] - v[f[:, 1]])), 24, .06); near_eye = np.min([np.linalg.norm(c - D.eye[S], axis=1) for S in 'LR'], 0) < .022
    k = (o > .16) | near_eye; v, f, w, u = compact(v, f[k], w, u); uv = uv[k]
    ev, ef, eu = [], [], []; base = len(v)
    for S in 'LR':
        a, b = compact(D.B.v, D.f[D.fn == f'helper-{S.lower()}-eye']); front = a[b].mean(1)[:, 2] > D.eye[S][2] + .002; a, b = compact(a, b[front]); ef.append(b + base); base += len(a); ev.append(a)
    v = np.concatenate([v, *ev]); f2 = np.concatenate([f, *ef]); ne = len(f2) - len(f); one = np.zeros((len(v), 2)); one[:len(u)] = u; w2 = np.zeros((len(v), w.shape[1])); w2[:len(w)] = w; w2[len(w):, D.B.names.index('head')] = 1
    top, chin = v[:, 1].max(), D.mouth[1] - .045; lo, hi = uv.reshape(-1, 2).min(0), uv.reshape(-1, 2).max(0); m = (uv - lo) * (.34 / (hi - lo).max()); em = np.zeros((ne, 4, 2)); 
    pe = v[f2[len(f):]]; em[..., 0] = pe[..., 0] + (.0 if True else 0); em[..., 1] = pe[..., 1]; em -= em.reshape(-1, 2).min(0)
    lip, lid, ear = [skin_mask(D, one, x) for x in ('lips', 'eyelids', 'ears')]
    for a in (lip, lid, ear): a[len(u):] = 0
    is_eye = np.zeros(len(v)); is_eye[len(u):] = 1
    def paint(q):
        p = q.p; ex = np.min([np.hypot(p[:, 0] - D.eye[S][0], (p[:, 1] - ey) * 1.25) for S in 'LR'], 0); front = ss(.02, .06, p[:, 2] - J('head')[2]); my = D.mouth[1]; ax = np.abs(p[:, 0])
        c = np.tile(hexa(tone), (len(p), 1)) * (.86 + .28 * noise(p, 45, 3, 2))[:, None] * (1 - .55 * (1 - q.ao))[:, None] * (1 + .5 * np.clip(q.cav, -.5, .3))[:, None]
        red = np.exp(-(((ax - .042) / .024) ** 2 + ((p[:, 1] - my - .035) / .02) ** 2)) * front + np.exp(-((ax / .016) ** 2 + ((p[:, 1] - my - .035) / .014) ** 2)) * front + .5 * q.ear
        c = mix(c, hexa('a8553f'), np.clip(red, 0, 1) * .42); c = mix(c, hexa(lips), q.lip * .75)
        sun = ss(ey - .01, ey - .035, p[:, 1]); c = mix(c, c * [1.06, 1.0, .94], sun)
        c = mix(c, hexa('4a2f22'), np.clip(np.exp(-(ex / .0165) ** 2) * front * .55, 0, 1))  # sockets
        bx = np.min([np.abs(p[:, 0] - D.eye[S][0]) for S in 'LR'], 0); by = p[:, 1] - ey - .0215 + 2.2 * np.maximum(0, bx - .006) ** 1.6; c = mix(c, hexa(brow), ss(.0062, .003, np.abs(by)) * ss(.024, .017, bx) * front * .92)
        if beard: j = ss(my + .024, my + .006, p[:, 1]) * ss(J('head')[2] - .01, J('head')[2] + .02, p[:, 2]) * ss(my - .1, my - .06, p[:, 1]); c = mix(c, hexa(brow) * 1.5, j * beard * (1 - q.lip) * (.7 + .5 * noise(p, 220, 2, 3)))
        if age: c = mix(c, c * .62, np.clip(-q.cav * 2.2, 0, 1) * age)
        iris = np.min([np.hypot(p[:, 0] - D.eye[S][0], p[:, 1] - ey) for S in 'LR'], 0); e = mix(np.tile(hexa('d8cfc0'), (len(p), 1)), hexa('1d120b'), ss(.0082, .0062, iris)); return mix(c, e * (.55 + .45 * q.ao)[:, None], np.round(q.is_eye))
    return D.add(Piece('head', v, f2, np.concatenate([m, em]), np.r_[np.zeros(len(f), int), np.ones(ne, int)], w=w2, attrs=dict(lip=lip, lid=lid, ear=ear, is_eye=is_eye), paint=paint, tris=tris, density=density, tint=0))
def hands(D, tone='b07a55', tris=(150, 150), sides='RL'):
    for S, t in zip(sides, tris):
        v, f, w, uv, u = cut_skin(D, lambda c, g: (D.w(g, 'hand' + S) > .32)); lo, hi = uv.reshape(-1, 2).min(0), uv.reshape(-1, 2).max(0); m = (uv - lo) * (.2 / (hi - lo).max())
        def paint(q): return hexa(tone) * ((.84 + .3 * noise(q.p, 60, 3, 4)) * (1 - .75 * (1 - q.ao)) * (1 + .7 * np.clip(q.cav, -.5, .3)))[:, None]
        D.add(Piece('hand' + S, v, f, m, w=w, paint=paint, tris=t, density=1.1, tint=0))
def head_patch(D, mask, lift, name, color, tris, sub=1, tint=0, density=1.3, down=None):
    """Hair or beard: a patch of the head pushed out by lift(v), closed against the skin at its rim."""
    v, f, w, uv, u = cut_skin(D, lambda c, g: (D.w(g, 'head') + D.w(g, 'neck') > .3) & mask(c)); v, f, w = islands(v, f, w); n = unit(smooth(normals(v, f), f, 6))
    for _ in range(sub): v, f, w, n = subdivide(v, f, w, n)
    b = np.isin(np.arange(len(v)), border(f)); d = np.where(b, -.004, 1.); d = smooth(d, f, 3); l = lift(v) * np.clip(d, -1, 1); v2 = smooth(v, f, 6, .5, ~b) + n * l[:, None]
    if down is not None: v2 = v2 + down(v) * np.clip(d, 0, 1)[:, None]
    c = v2.mean(0); return D.add(Piece(name, v2, f, cyl_uv(v2, f, c, c + [0, 1, 0], (0, 0, -1)), w=w, paint=lambda q: hair(q, color), tris=tris, density=density, tint=tint))
def hair_long(D, color='24170f', tris=150, length=.1, vol=.016, front=.06):
    J = D.J; ey = D.eye['L'][1]; hz = J('head')[2]
    m = lambda c: ((c[:, 1] > ey - .004) & (c[:, 2] < hz + front + (c[:, 1] - ey) * -.1)) & ((c[:, 1] > ey + .05) | (np.abs(c[:, 0]) > .05) | (c[:, 2] < hz)) | ((c[:, 1] > J('neck')[1] + .02) & (c[:, 2] < hz - .008))
    return head_patch(D, m, lambda v: vol + .012 * ss(ey, ey - .06, v[:, 1]) + .008 * noise(v * [1, .35, 1], 70, 2, 1), 'hair', color, tris, down=lambda v: np.stack([v[:, 0] * .15, -length * ss(ey - .01, J('neck')[1] + .02, v[:, 1]), -.012 * ss(ey, ey - .08, v[:, 1])], 1))
def beard(D, color='24170f', tris=110, length=.02, vol=.012, kind='full'):
    J = D.J; m = D.mouth; hz = J('head')[2]
    def mask(c):
        ax = np.abs(c[:, 0]); lip = (np.hypot(ax / .024, (c[:, 1] - m[1]) / .011) < 1); tache = (c[:, 1] < m[1] + .017) & (c[:, 1] > m[1] + .003) & (ax < .031)
        full = (c[:, 1] < m[1] - .004 + 1.1 * np.maximum(0, ax - .036)) & (c[:, 1] > m[1] - .075)
        side = (ax > .056) & (c[:, 1] < D.eye['L'][1] - .008) & (c[:, 1] > m[1] - .05) & (c[:, 2] > hz + .004) & (c[:, 2] < hz + .04)
        base = c[:, 2] > hz + .012; return base & ~lip & {'full': tache | full | side, 'tache': tache, 'patilla': tache | side | (full & (ax > .034))}[kind]
    return head_patch(D, mask, lambda v: vol * (.75 + .6 * noise(v * [1, .4, 1], 90, 2, 2)) * np.where(v[:, 1] > m[1], .55, 1), 'beard', color, tris, down=lambda v: np.stack([0 * v[:, 0], -length * ss(m[1], m[1] - .05, v[:, 1]), length * .35 * ss(m[1], m[1] - .04, v[:, 1])], 1))

# ------------------------------------------------------------ headgear: rings around the skull
def ring(D, y, grow, n=28, tilt=0):
    """Outline of the head at height y, widened by grow."""
    v = D.skin[0]; w = D.w(D.skin[2], 'head') > .5; k = w & (np.abs(v[:, 1] - y) < .012); p = v[k][:, [0, 2]]; c = np.array([0, (p[:, 1].min() + p[:, 1].max()) / 2]); a = np.arange(n) * 2 * np.pi / n; d = np.stack([np.sin(a), np.cos(a)], 1)
    rx = np.percentile(np.abs(p[:, 0]), 97) * .93; rz = (p[:, 1].max() - p[:, 1].min()) / 2 * .97; r = 1 / np.sqrt((d[:, 0] / (rx + grow)) ** 2 + (d[:, 1] / (rz + grow)) ** 2); return np.stack([d[:, 0] * r, np.full(n, y) + tilt * d[:, 1] * r, c[1] + d[:, 1] * r], 1)
def rigid(D, p, bone): p.bone = bone; return D.add(p)
def gorro_manga(D, tris=190, color='cfcdc8', tint=1, trim='2a2624'):
    """Long sleeve cap: a dark band, a tinted cone that falls to the left shoulder, and a tassel."""
    ey = D.eye['L'][1]; top = D.skin[0][:, 1].max(); rows = [ring(D, ey + .034, .011, tilt=-.12), ring(D, ey + .036, .019, tilt=-.12), ring(D, ey + .055, .02, tilt=-.12), ring(D, ey + .075, .018, tilt=-.1)]
    y0 = ey + .075; r0 = ring(D, y0, .019, tilt=-.1); c0 = r0.mean(0); path = [(0, .035, -.004, .97), (.004, .068, -.01, .84), (.016, .092, -.018, .66), (.042, .103, -.03, .52), (.078, .094, -.042, .43), (.108, .062, -.054, .38), (.124, .018, -.062, .34), (.131, -.034, -.066, .29), (.134, -.085, -.068, .22), (.135, -.13, -.068, .12)]
    pts = [c0] + [c0 + np.array(p[:3]) for p in path]; prev = np.array([0, 1., 0])
    M = np.eye(3)
    for i, p in enumerate(path):
        t = unit(pts[min(i + 2, len(pts) - 1)] - pts[i]); M = between(prev, t) @ M; prev = t; a = np.arange(28) * 2 * np.pi / 28; q = (r0 - c0) * p[3]; q[:, 1] *= .2; wob = 1 + .07 * np.sin(a * 3 + i * .9) * ss(1, 5, float(i)); rows.append(pts[i + 1] + (q * wob[:, None]) @ M.T)
    P = np.array(rows); t = tube(P, 'gorro', tint=tint, tris=tris, density=1.1); band = np.concatenate([np.zeros(2 * 28), np.ones(28 * 10 * 3)])[:0]
    yy = np.repeat(np.arange(len(P)), 28); t.attrs = dict(row=yy.astype(float)); b1 = pts[4]; b2 = pts[7]; tip = pts[-1]
    D.bone('gorro1', 'head', b1, b2, chain='gorro', stiff=.35); D.bone('gorro2', 'gorro1', b2, tip, chain='gorro', stiff=.15)
    x = np.stack([1 - ss(4.5, 7, yy), ss(4.5, 7, yy) * (1 - ss(8, 10.5, yy)), ss(8, 10.5, yy)], 1); t.bw = ('head', 'gorro1', 'gorro2'), x
    def paint(q):
        c = cloth(q, color, 'denim_fabric', .12, .5, dirt=0); return mix(c, cloth(q, trim, 'wool_boucle', .2, .6, dirt=0), ss(3.1, 2.9, q.row))
    t.paint = paint; D.add(t); a = np.arange(6) * np.pi / 3; tas = [[tip + [np.sin(k) * r, y, np.cos(k) * r] for k in a] for r, y in ((.006, .012), (.017, -.004), (.02, -.05), (.004, -.058))]
    p = tube(tas, 'borla', tint=0, tris=30, density=.8); p.bone = 'gorro2'; p.paint = lambda q: cloth(q, 'd9cfb8', 'wool_boucle', .1, .8, dirt=0); D.add(p)
def neckerchief(D, color='d8d2c4', tint=0, tris=70, r=.0155):
    J = D.J; c = J('neck') + [0, .002, .0]; v = D.skin[0]; k = np.abs(v[:, 1] - c[1]) < .02; k &= np.abs(v[:, 0]) < .1; z = v[k][:, 2]; rx = np.abs(v[k][:, 0]).max() * .9; rz = (z.max() - z.min()) / 2; c[2] = (z.max() + z.min()) / 2; n = 20; m = 7; rows = []
    for j in range(m):
        b = j * 2 * np.pi / (m - 1); a = np.arange(n) * 2 * np.pi / n; rr = r * (1 + .25 * np.sin(a * 5)) * (1 + .5 * np.cos(a) ** 8 * (np.cos(a) > 0)); o = .004 + rr * np.cos(b); rows.append(np.stack([np.sin(a) * (rx + o), c[1] + rr * 1.1 * np.sin(b) + -.022 * np.cos(a), c[2] + np.cos(a) * (rz + o)], 1))
    p = tube(rows[::-1], 'panuelo', tint=tint, tris=tris, density=1); p.near = True; p.paint = lambda q: cloth(q, color, 'denim_fabric', .15, .3, dirt=0); return D.add(p)

# ------------------------------------------------------------ garments
def mannequin(D, low=.93):
    """Skin plus a filler that closes the gap between arms and trunk, so blankets hang in clean folds."""
    v, f, w = D.tights; v = v + normals(v, f) * .012; b = D.skin; k = (v[:, 1] > low) & (v[:, 1] < D.J('neck')[1] - .02)
    me = bpy.data.meshes.new('h'); me.from_pydata([tuple(x) for x in v[k]], [], []); import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.triangulate(bm, faces=bm.faces); bm.verts.index_update(); hv = np.array([x.co for x in bm.verts]); hf = np.array([[y.index for y in x.verts] for x in bm.faces]); bm.free()
    c = hv.mean(0); hv = (hv - c) * [1, 1, .9] + c; return [(v, f), (hv, hf)]
def poncho(D, W=1.0, L=1.3, n=(42, 52), tris=820, hole=(.074, .098), stripe='2b2724', light=None, tint=1, base='cbc9c5', frames=48, guard=((.055, .03), (.105, .012)), colliders=None, stiff=.12, swing=1., bend=.6):
    N, M = n; nk = D.J('neck'); X, Z = np.meshgrid(np.linspace(-W / 2, W / 2, N), np.linspace(-L / 2, L / 2, M)); a = np.arctan2(X / hole[0], Z / hole[1]); r = np.hypot(X / hole[0], Z / hole[1])
    # pull the first rings of the grid onto a clean oval opening
    F = grid(N, M); fl = r.reshape(-1); F = F[(fl[F] >= .86).all(1)]; q = np.stack([X, Z], 2).reshape(-1, 2); e = np.zeros(len(q), bool); e[np.unique(F)] = True; bd = border(F); inn = np.array([i for i in bd if abs(q[i, 0]) < W / 2 - 1e-6 and abs(q[i, 1]) < L / 2 - 1e-6]); q[inn] /= np.maximum(fl[inn], 1e-6)[:, None]
    v = np.stack([q[:, 0], np.full(len(q), nk[1] + .034), q[:, 1] + nk[2] - .004], 1); v, f, q = compact(v, F, q); v2 = drape(v, f, colliders or mannequin(D), frames=frames, bend=bend, quality=5)
    b = np.isin(np.arange(len(v)), border(f)); v2 = smooth(v2, f, 1, .35, ~b); uv = q[f]; A = np.arctan2(q[:, 0] / W, q[:, 1] / L); t = np.maximum(np.abs(q[:, 0]) / (W / 2), np.abs(q[:, 1]) / (L / 2)); p = Piece('poncho', v2, f, uv + [W / 2, L / 2], tint=tint, tris=tris, density=1.)
    ch = [('F', 'L', .42), ('S', 'L', np.pi / 2), ('B', 'L', np.pi - .42), ('B', 'R', np.pi + .42), ('S', 'R', -np.pi / 2), ('F', 'R', -.42)]; bw = D.body_weights(v2, f, 10); names = list(D.B.names); cols = []; C = ss(.26, .6, t); S2 = ss(.55, .95, t); ang = []
    for a_, s_, th in ch:
        def at(tt): k = np.argmin(np.abs(t - tt) * 2 + np.abs(np.angle(np.exp(1j * (A - th))))); return v2[k]
        p1, p2, p3 = at(.36), at(.68), at(.99); nm = f'pon{a_}{s_}'; par = 'chest' if a_ != 'S' else 'arm' + s_; k = dict(chain=nm, swing=swing, cone=48 if a_ != 'S' else 100); D.bone(nm + '1', par, p1, p2, stiff=stiff, **k); D.bone(nm + '2', nm + '1', p2, p3, stiff=stiff * .4, **k); ang.append(np.exp(np.cos(np.angle(np.exp(1j * (A - th)))) * 5)); names += [nm + '1', nm + '2']
    ang = np.array(ang).T; ang = np.where(ang < np.sort(ang, 1)[:, -2:-1], 0, ang); ang /= ang.sum(1, keepdims=True); w = np.concatenate([bw * (1 - C)[:, None], np.stack([ang * (C * (1 - S2))[:, None], ang * (C * S2)[:, None]], 2).reshape(len(v2), -1)], 1); p.w = w; p.wnames = names; p.attrs = dict(sx=q[:, 0], sz=q[:, 1])
    def paint(c):
        c.sx, c.sz = c.uv[:, 0] - W / 2, c.uv[:, 1] - L / 2; d = np.minimum(W / 2 - np.abs(c.sx), L / 2 - np.abs(c.sz)); col = cloth(c, base, 'wool_boucle', .3, .7, dirt=.15, dirt_top=.9); dark = cloth(c, stripe, 'wool_boucle', .3, .7, dirt=.1, dirt_top=.9)
        for at_, wd in guard: col = mix(col, dark, ss(wd / 2 + .003, wd / 2 - .003, np.abs(d - at_)))
        if light: col = mix(col, cloth(c, light, 'wool_boucle', .3, .7, dirt=.1, dirt_top=.9), ss(.009, .004, np.abs(d - .08)))
        fr = ss(.016, .01, d); s = np.where(L / 2 - np.abs(c.sz) < W / 2 - np.abs(c.sx), c.sx, c.sz); col = mix(col, col * (.55 + .6 * (np.sin(s * 420) > -.1))[:, None], fr); nk_ = np.hypot(c.sx / hole[0], c.sz / hole[1]); return mix(col, dark, ss(1.32, 1.22, nk_))
    p.paint = paint; return D.add(p)
def chiripa(D, color='33343f', stripe='9a5238', tint=0, tris=330, top=None, bottom=.45, ease=.05, apron=True):
    """Blanket passed between the legs: baggy to the knee, low crotch, its end hanging in front."""
    J = D.J; hip = J('hips')[1]; top = top or hip + .075; arms = ['arm', 'fore', 'hand']; arms = [a + S for a in arms for S in 'LR']
    def e(v): return ease * (.3 + .7 * ss(top, hip - .08, v[:, 1])) + .022 * ss(hip - .1, bottom, v[:, 1]) + .012 * ss(.6, bottom, v[:, 1]) * np.sin(np.arctan2(v[:, 2], np.abs(v[:, 0]) - .1) * 5)
    v, f, w = D.shell(lambda c, g: (c[:, 1] < top) & (c[:, 1] > bottom - .02) & (D.w(g, *arms) < .2), e, 2, 3); mid = np.exp(-(v[:, 0] / .06) ** 2) * np.exp(-((v[:, 1] - (hip - .12)) / .08) ** 2); v[:, 1] -= .11 * mid; pin = np.where(v[:, 1] > top - .035, 1., 0.); pin = np.maximum(pin, .02)
    v = drape(v, f, [D.tights[:2]], pin, frames=34, grow=.13, bend=.5, stiff=10); uv, ch = limb_uv(D, v, f, w); p = Piece('chiripa', v, f, uv, ch, w=smooth(w, f, 10), tint=tint, tris=tris, density=.75)
    def paint(c, y=None):
        y = c.p[:, 1] - bottom if y is None else y; col = cloth(c, color, 'wool_boucle', .3, .7, dirt=.35, dirt_top=.6); s = cloth(c, stripe, 'wool_boucle', .3, .7, dirt=.3, dirt_top=.6)
        for a, wd in ((.03, .018), (.06, .007)): col = mix(col, s, ss(wd / 2 + .003, wd / 2 - .003, np.abs(y - a)))
        return col
    p.paint = paint; D.add(p)
    if apron:
        n, m = 17, 15; W, L = .30, .40; x = np.linspace(-1, 1, n); fr = D.tights[0]; zf = fr[(np.abs(fr[:, 0]) < .1) & (np.abs(fr[:, 1] - hip) < .05), 2].max(); rows = [[[a * W / 2 * (1 - .1 * u), top - .03 - u * L * (1 - .42 * a * a), zf + .062 - .05 * a * a + .012 * np.sin(a * 9) * u] for a in x] for u in np.linspace(0, 1, m)]
        q = tube(rows, 'delantal', closed=False, tint=tint, tris=70, density=.8); q.v = drape(q.v, q.f, [(v, f)], np.where(np.arange(len(q.v)) < n, 1., 0), frames=26, grow=.05, bend=.5); q.w = smooth(D.body_weights(q.v, q.f, 14), q.f, 10); e = np.minimum(1 - np.abs(np.tile(x, m)), np.repeat(1 - np.linspace(0, 1, m), n) * 1.3); q.attrs = dict(e=e); q.paint = lambda c: paint(c, c.e * W / 2); D.add(q)
def calzoncillo(D, color='d9d2c1', tris=130, y0=None, y1=.1, r0=.07, r1=.094, fringe=True, tint=0, coat=0, name='calzon', dirt=.55, scan_name='denim_fabric'):
    """Wide white drawers that show between the chiripá and the ankle, with a fringed hem."""
    J = D.J
    for S in 'LR':
        a, b = J('shin' + S), J('foot' + S); n = 30; rows = []; top = (y0 or a[1] + .02); N = 15
        for i in range(N):
            u = i / (N - 1); y = top + (y1 - top) * u; c = a + (b - a) * (a[1] - y) / (a[1] - b[1]); c = c + [0, 0, -.012 * np.sin(np.pi * u)]; t = np.arange(n) * 2 * np.pi / n; r = r0 + (r1 - r0) * u ** .8; r = r * (1 + .06 * u * np.sin(t * 7 + (S == 'L')) + .05 * u * np.sin(t * 4 + 1)); rows.append(np.stack([c[0] + np.sin(t) * r, np.full(n, y), c[2] + np.cos(t) * r], 1))
        P = np.array(rows); p = tube(P, name + S, tint=tint, coat=coat, tris=tris, density=.8); pin = np.where(np.arange(len(p.v)) < n, 1, .0); p.v = drape(p.v, p.f, [D.tights[:2]], pin, frames=26, grow=.03, bend=.3); w = np.zeros((len(p.v), len(D.B.names))); k = ss(a[1] - .03, a[1] + .05, p.v[:, 1]); w[:, D.B.names.index('thigh' + S)] = k; w[:, D.B.names.index('shin' + S)] = 1 - k; p.w = w; p.attrs = dict(h=np.repeat(np.arange(N) / (N - 1), n), t=np.tile(np.arange(n) / n, N))
        def paint(c, S=S):
            col = cloth(c, color, scan_name, .2, .3, dirt=dirt, dirt_top=.34)
            if fringe: col = mix(col, col * (.5 + .55 * (np.sin(c.uv[:, 0] * 330) > -.2))[:, None], ss(.84, .88, c.h)); col = mix(col, col * .72, ss(.012, .006, np.abs(c.h - .82))); col = mix(col, col * (.75 + .3 * (np.sin(c.uv[:, 0] * 160) * np.sin(c.h * 90) > 0))[:, None], ss(.66, .69, c.h) * ss(.82, .79, c.h))
            return col
        p.paint = paint; D.add(p)
def boots(D, color='6b4a30', top=.3, tris=140, ease=.007, toes=None, cuff=None, sole=True):
    J = D.J
    for S in 'LR':
        def keep(c, g): return (c[:, 1] < top) & (c[:, 0] * SIDE[S] > 0)
        v, f, w = D.shell(keep, lambda v: ease + .006 * ss(top - .12, top, v[:, 1]), 1, 2); v[:, 1] = np.maximum(v[:, 1], .0015); foot = v[f].mean(1)[:, 1] < .085; uv, _ = limb_uv(D, v, f, w); fn = unit(np.cross(v[f[:, 2]] - v[f[:, 0]], v[f[:, 3]] - v[f[:, 1]])); q = v[f]; flat = np.stack([q[..., 0], q[..., 2]], 2); wall = np.stack([q[..., 2], q[..., 1]], 2); up = foot & (fn[:, 1] > .45); dn = foot & (fn[:, 1] < -.45); a = foot & ~up & ~dn & (fn[:, 0] > 0); b = foot & ~up & ~dn & (fn[:, 0] <= 0); ch = np.select([up, dn, a, b], [1, 2, 3, 4], 0); uv[up | dn] = flat[up | dn]; uv[a | b] = wall[a | b]; p = Piece('bota' + S, v, f, uv, ch, w=smooth(w, f, 2), tint=0, tris=tris, density=.7); tz = J('toe' + S)[2]
        def paint(c, tz=tz):
            col = leather(c, color)
            if cuff: col = mix(col, leather(c, cuff), ss(top - .075, top - .07, c.p[:, 1]))
            if toes: col = mix(col, hexa(toes) * (.8 + .3 * noise(c.p, 60, 2, 2))[:, None], ss(tz + .012, tz + .02, c.p[:, 2]))
            return mix(col, hexa('1a1410'), ss(.012, .006, c.p[:, 1])) if sole else col
        p.paint = paint; D.add(p)
def torso(D, color='d9d2c1', ease=.012, y0=None, y1=None, tris=160, tint=0, name='camisa', scan_name='denim_fabric', sub=1, density=.6, **k):
    J = D.J; y0 = y0 or J('hips')[1] - .02; y1 = y1 or J('neck')[1] + .02; v, f, w = D.shell(lambda c, g: (c[:, 1] > y0) & (c[:, 1] < y1) & (D.w(g, 'armL', 'armR', 'foreL', 'foreR') < .8), tuck(D, ease, y1), sub, 2); uv, _ = limb_uv(D, v, f, w); uv = cyl_uv(v, f, J('hips'), J('neck'), (0, 0, -1)); p = Piece(name, v, f, uv, w=w, tint=tint, tris=tris, density=density); p.paint = lambda c: cloth(c, color, scan_name, .2, .35, **k); return D.add(p)
def sleeves(D, color='d9d2c1', ease=.017, tris=110, tint=0, end=0, cuff=None, name='manga', scan_name='denim_fabric', grow=.1, cuff_tint=None, start=0, stiff=8, snug=0):
    J = D.J
    for S in 'LR':
        a, e, h = J('arm' + S), J('fore' + S), J('hand' + S); L = np.linalg.norm(e - a) + np.linalg.norm(h - e)
        def along(v): t1 = (v - a) @ unit(e - a); t2 = (v - e) @ unit(h - e); return np.where(t2 > 0, np.linalg.norm(e - a) + t2, t1) / L
        lim = .98 - end; v, f, w = D.shell(lambda c, g: (D.w(g, 'arm' + S, 'fore' + S, 'hand' + S) > .3) & (along(c) < lim) & (along(c) > start - .02 if start else True), lambda v: ease * (.05 + .95 * ss(-.05, .16, along(v))) * (1 - .55 * ss(lim - .16, lim - .03, along(v))) * (ss(snug - .06, snug + .1, along(v)) if snug else 1) - (.004 * ss(snug, snug - .1, along(v)) if snug else 0), 2, 3); t = along(v); pin = np.maximum(np.where((t < start + .06) | (t > lim - .06), 1., 0), .03); v = drape(v, f, [D.tights[:2]], pin, frames=26, grow=grow, bend=.3, stiff=stiff, gravity=.6)
        uv = cyl_uv(v, f, a, h, (-SIDE[S], 0, -.3)); p = Piece(name + S, v, f, uv, w=smooth(w, f, 6), tint=tint, tris=tris, density=.75, attrs=dict(al=t))
        def paint(c):
            col = cloth(c, color, scan_name, .2, .35, dirt=.12, dirt_top=1.1)
            if cuff: col = mix(col, cloth(c, cuff, scan_name, .2, .35, dirt=0), ss(lim - .13, lim - .12, c.al))
            return col
        p.paint = paint; D.add(p)
def band(D, y0, y1, ease, color, tris=60, tint=0, name='faja', paint=None, density=.8, bulge=.006):
    J = D.J; v, f, w = D.shell(lambda c, g: (c[:, 1] > y0 - .02) & (c[:, 1] < y1 + .02) & (D.w(g, 'armL', 'armR', 'foreL', 'foreR', 'handL', 'handR') < .4), lambda v: ease + bulge * np.sin(np.clip((v[:, 1] - y0) / (y1 - y0), 0, 1) * np.pi), 1, 2); v = hem(hem(v, f, y0 - .015, .025), f, y1 + .015, .025); p = Piece(name, v, f, cyl_uv(v, f, J('hips'), J('chest'), (0, 0, -1)), w=w, tint=tint, tris=tris, density=density)
    p.paint = paint or (lambda c: cloth(c, color, 'denim_fabric', .15, .5, dirt=.05) * (.82 + .2 * np.sin(c.p[:, 1] * 420 + 3 * noise(c.p, 12, 2, 2)))[:, None]); return D.add(p)

# ------------------------------------------------------------ weapons, modelled along the closed fist
def grip_frame(D, S='R'):
    """Origin and axes of the fist: z along the held stick (thumb side), y away from the palm's back."""
    z = D.tip['axis' + S]; o = D.tip['grip' + S] + D.tip['palm' + S] * .012; y = unit(np.cross(z, np.cross(D.tip['palm' + S], z))); return o, np.stack([np.cross(y, z), y, z], 1)
def stick(o, M, r, n=6):
    """Lathe along z of the grip frame; r: (z, radius[, x offset, flatten])."""
    a = np.arange(n) * 2 * np.pi / n; return np.array([[o + M @ np.array([np.cos(k) * q[1] * (q[3] if len(q) > 3 else 1) + (q[2] if len(q) > 2 else 0), np.sin(k) * q[1], q[0]]) for k in a] for q in r])
def lance(D, low=-.92, high=1.52, pennant=(.44, .27), tris=70):
    o, M = grip_frame(D); D.bone('arma', 'handR', o, o + M[:, 2] * high, frame=M); r = [(low, .012), (low + .02, .017), (0, .0165), (high * .5, .016), (high, .014)]
    p = tube(stick(o, M, r, 6), 'lanza', tris=tris, tint=0, density=.35, bone='arma'); p.paint = lambda c: mix(wood(c, 'a9824f'), hexa('5d4225'), ss(.9, .97, np.abs(np.sin(((c.p - o) @ M[:, 2]) * 13)))); D.add(p)
    blade = [(high - .06, .02), (high - .01, .021), (high + .015, .013), (high + .05, .036, 0, .3), (high + .12, .034, 0, .28), (high + .26, .002, 0, .3)]; p = tube(stick(o, M, blade, 6), 'moharra', tris=60, tint=0, density=.8, bone='arma'); p.paint = lambda c: metal(c, 'c3c6c9'); D.add(p)
    k = [[o + M @ np.array([.0045 * s, x * .085, high + .012 + .055 * abs(x) ** 1.7 + dz]) for s, dz in ((1, .012), (-1, .012), (-1, -.012), (1, -.012))] for x in np.linspace(-1, 1, 7)]; p = tube(k, 'medialuna', tris=40, tint=0, density=.8, bone='arma'); p.paint = lambda c: metal(c, 'aeb1b4'); D.add(p)
    w, h = pennant; nu, nv = 13, 9; u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv)); ln = w * (1 - .42 * u * 0); cut = u * (1 - .38 * (1 - np.abs(v * 2 - 1)) * (u > .0)); P = o + ((cut * w)[..., None] * M[:, 1] + (high - .09 - v * h * (1 - .12 * u))[..., None] * M[:, 2] + (.016 * np.sin(u * 6.5 + v * 1.5) * u)[..., None] * M[:, 0]); q = tube(P, 'banderola', closed=False, tint=1, tris=84, density=.9); d = -M[:, 1]; X = o + M[:, 2] * (high - .09 - h / 2)
    for i in range(3): D.bone(f'ban{i + 1}', 'arma' if i == 0 else f'ban{i}', X + M[:, 1] * w * i / 3, X + M[:, 1] * w * (i + 1) / 3, chain='ban', stiff=0, flag=1)
    uu = (cut).reshape(-1) * 3; q.bw = ('arma', 'ban1', 'ban2', 'ban3'), np.stack([1 - ss(0, .5, uu), ss(0, .5, uu) * (1 - ss(.7, 1.3, uu)), ss(.7, 1.3, uu) * (1 - ss(1.7, 2.3, uu)), ss(1.7, 2.3, uu)], 1); q.attrs = dict(u=u.reshape(-1), vv=v.reshape(-1)); q.paint = lambda c: mix(cloth(c, 'd6d4cf', 'denim_fabric', .2, .4, dirt=0), hexa('efe9da') * .98, ss(.05, .03, np.abs(c.vv - .5)) * 0); D.add(q)

# ------------------------------------------------------------ tailoring
def hem(v, f, y, tol=.03):
    """Levels the ragged border that a cut leaves."""
    b = np.array(sorted(border(f))); b = b[np.abs(v[b, 1] - y) < tol]; v = v.copy(); v[b, 1] = y; return v
def tuck(D, ease, y1=None, deep=.004):
    """Ease of a trunk piece whose rims at the armholes and the neck sink under the sleeves and the collar."""
    ax = np.abs(D.J('armL')[0]); return lambda v: (ease(v) if callable(ease) else ease) * (1 - ss(-.002, .03, np.abs(v[:, 0]) - ax)) * (1 if y1 is None else ss(0, .02, y1 - v[:, 1])) - deep * ss(.0, .03, np.abs(v[:, 0]) - ax) - (0 if y1 is None else deep * ss(.02, 0, y1 - v[:, 1]))
def surf(D, x, y, back=False):
    """Depth of the clothing shell in front or at the back at (x, y)."""
    if not hasattr(D, 'ttree'): v, f, _ = D.tights; D.ttree = bvh(v, np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]))
    q = -1 if back else 1; return D.ttree.ray_cast(Vector((x, y, .6 * q)), Vector((0, 0, -q)), 1.)[0][2]
def section(D, y, grow, ang, tol=.022):
    """Outline of the trunk at height y as seen from each angle (0 is the front, + is the left)."""
    v, f, w = D.tights; k = (np.abs(v[:, 1] - y) < tol) & (D.w(w, 'armL', 'armR', 'foreL', 'foreR', 'handL', 'handR') < .3); p = v[k][:, [0, 2]]; c = np.array([0, (p[:, 1].min() + p[:, 1].max()) / 2]); d = np.stack([np.sin(ang), np.cos(ang)], 1); rx, rz = np.abs(p[:, 0]).max(), (p[:, 1].max() - p[:, 1].min()) / 2
    r = 1 / (np.abs(d[:, 0] / (rx + grow)) ** 2.4 + np.abs(d[:, 1] / (rz + grow)) ** 2.4) ** (1 / 2.4); return np.stack([d[:, 0] * r, np.full(len(ang), y), c[1] + d[:, 1] * r], 1)
def skirt(D, paint, y0, y1, rx, rz, tris=420, arc=None, n=56, m=18, ripple=.05, folds=9, grow0=.02, chains=6, name='falda', tint=0, coat=0, grow=.04, density=.8, stiff=.04, frames=34, cz=0., taper=.75, cone=70, slant=0., bend=.35, over=()):
    """Cloth hung from the waist: whole skirts, or the tails of a coat when arc = (from, to) is given."""
    closed = arc is None; A = np.linspace(-np.pi, np.pi, n, endpoint=False) if closed else np.linspace(*np.radians(arc), n); top = section(D, y0, grow0, A); rows = []; rng = np.random.default_rng(3); ph = rng.uniform(0, 6.28, 3)
    for u in np.linspace(0, 1, m):
        q = np.stack([np.sin(A) * rx, np.full(n, y1 + slant * np.abs(np.sin(A))), np.cos(A) * rz + top[:, 2].mean() + cz], 1); t = u ** taper; P = top * (1 - t) + q * t; P[:, 1] = y0 + (q[:, 1] - y0) * u; w = 1 + ripple * u ** .7 * (np.sin(A * folds + ph[0]) + .6 * np.sin(A * (folds * 2 - 3) + ph[1])); c = np.array([0, 0, P[:, 2].mean()]); P = (P - c) * np.stack([w, np.ones(n), w], 1) + c; rows.append(P)
    p = tube(rows, name, closed=closed, tint=tint, coat=coat, tris=tris, density=density); u = np.repeat(np.linspace(0, 1, m), n); a = np.tile(A, m); p.v = drape(p.v, p.f, [D.tights[:2], *[(q.v, q.f) for q in over]], np.where(u == 0, 1., 0.), frames=frames, grow=grow, bend=bend); th = np.linspace(-np.pi, np.pi, chains, endpoint=False) + np.pi / chains if closed else np.radians(np.linspace(arc[0], arc[1], chains * 2 + 1)[1::2]); names = ['hips']; W = []; C = ss(.03, .32, u); S2 = ss(.42, .85, u); E = []
    for i, t in enumerate(th):
        def at(x): return p.v[np.argmin(np.abs(u - x) * 3 + np.abs(np.angle(np.exp(1j * (a - t)))))]
        nm = f'{name[:3]}{i}'; a1, a2, a3 = at(.1), at(.55), at(1); D.bone(nm + 'a', 'hips', a1, a2, chain=nm, stiff=stiff, cone=cone); D.bone(nm + 'b', nm + 'a', a2, a3, chain=nm, stiff=stiff * .4, cone=cone); names += [nm + 'a', nm + 'b']; E.append(np.exp(np.cos(np.angle(np.exp(1j * (a - t)))) * (2.2 if chains > 3 else 1.2)))
    E = np.array(E).T
    if chains > 2: E = np.where(E < np.sort(E, 1)[:, -2:-1], 0, E)
    E /= E.sum(1, keepdims=True); p.bw = names, np.concatenate([(1 - C)[:, None], np.stack([E * (C * (1 - S2))[:, None], E * (C * S2)[:, None]], 2).reshape(len(u), -1)], 1); p.attrs = dict(u=u, a=a); p.paint = paint; return D.add(p)
def trousers(D, color, tris=330, ease=.012, bottom=.075, tint=0, coat=0, name='pantalon', dirt=.5, stripe=None, top=None, grow=.05, scan_name='denim_fabric'):
    J = D.J; arms = [a + S for a in ('arm', 'fore', 'hand') for S in 'LR']; hip = J('hips')[1]; top = top or hip + .09; v, f, w = D.shell(lambda c, g: (c[:, 1] < top) & (c[:, 1] > bottom) & (D.w(g, *arms) < .2), lambda v: ease * (.45 + 1.1 * ss(.75, .4, v[:, 1])), 1, 2); v = hem(v, f, bottom, .05); pin = np.where((v[:, 1] > top - .05) | (v[:, 1] < bottom + .03), 1., .06); v = drape(v, f, [D.tights[:2]], pin, frames=22, grow=grow, bend=.25, stiff=9); v = hem(v, f, bottom, .05); uv, ch = limb_uv(D, v, f, w); p = Piece(name, v, f, uv, ch, w=smooth(w, f, 4), tint=tint, coat=coat, tris=tris, density=.75)
    def paint(c):
        col = cloth(c, color, scan_name, .2, .35, dirt=dirt, dirt_top=.38)
        if stripe: side = np.abs(c.n[:, 0]); mid = J('thighL')[0] + (J('footL')[0] - J('thighL')[0]) * (hip - c.p[:, 1]) / hip; out = np.abs(c.p[:, 0]) > mid; col = mix(col, cloth(c, stripe, scan_name, .2, .35, dirt=dirt, dirt_top=.3), ss(.955, .975, side) * out)
        return col
    p.paint = paint; return D.add(p)
def coat(D, color='c9c7c3', cuff='3a3735', tint=1, tintG=0, y0=None, tris=300, ease=.02, lapel=None, buttons='c9a24a', rows=1, collar=True, sleeve_tris=120, vest=None, sash=None, trim=None, sub=1, cuffs=True):
    """Fitted coat: trunk, sleeves and standing collar."""
    J = D.J; hip = J('hips')[1]; y0 = y0 or hip + .02; nk = J('neck')[1]; k = 'coat' if tintG else 'x'; ex = dict(coat=1) if tintG else {}
    v, f, w = D.shell(lambda c, g: (c[:, 1] > y0) & (c[:, 1] < nk + .005) & (D.w(g, 'armL', 'armR', 'foreL', 'foreR', 'handL', 'handR') < .8), tuck(D, lambda v: ease * (.8 + .3 * ss(hip + .25, hip + .4, v[:, 1])), nk), sub, 2); v = hem(v, f, y0); p = Piece('casaca', v, f, cyl_uv(v, f, J('hips'), J('neck'), (0, 0, -1)), w=w, tint=tint, tris=tris, density=1., **ex)
    def paint(c):
        x, y, fr = c.p[:, 0], c.p[:, 1], ss(-.0, .03, c.p[:, 2]); col = cloth(c, color, 'denim_fabric', .12, .5, dirt=.08, dirt_top=1.); t = np.clip((y - y0) / (nk - y0), 0, 1)
        if vest: v_ = ss(.0, .004, .018 + .095 * ss(.2, 1, t) - np.abs(x)) * fr; col = mix(col, cloth(c, vest, 'denim_fabric', .12, .4, dirt=0), v_); sh = ss(.0, .004, .05 * ss(.72, 1.02, t) - np.abs(x)) * fr; col = mix(col, hexa('e6e0d2') * (.6 + .4 * c.ao)[:, None], sh); ed = np.abs(np.abs(x) - (.018 + .095 * ss(.2, 1, t))); col = mix(col, col * .45, ss(.007, .003, ed) * fr * ss(.02, .1, t))
        if lapel: col = mix(col, cloth(c, lapel, 'denim_fabric', .12, .4, dirt=0), ss(.0, .003, .035 + .05 * t - np.abs(x)) * fr * ss(.12, .16, t))
        if not vest: col = mix(col, col * .4, ss(.004, .0015, np.abs(x - .004)) * fr)
        for bx in ((0,) if rows == 1 else (-.045 - .02 * t, .045 + .02 * t)):
            if buttons: b = np.hypot(x - bx, (np.mod(y - y0, .047) - .0235)); col = mix(col, hexa(buttons) * (1.1 - 14 * b)[:, None], ss(.0105, .0085, b) * fr * ss(.03, .05, t))
        if trim: e = np.minimum(np.abs(np.abs(x) - (.035 + .05 * t)), 1); col = mix(col, hexa(trim) * (.75 + .4 * (np.sin(y * 500) > 0))[:, None], ss(.006, .004, e) * fr)
        return col
    p.paint = paint; D.add(p); D.coat = p; n0 = len(D.pieces)
    sleeves(D, color, ease=.014, tris=sleeve_tris, tint=tint, cuff=cuff if cuffs else None, name='mangaC', grow=.05)
    for q in D.pieces[n0:]: q.__dict__.update(ex)
    if collar: neck_band(D, cuff if collar is True else collar, tint)
    return p
def neck_band(D, color, tint=0, h=.05, grow=.012, tris=44, name='cuello', trim=None, y=None):
    J = D.J; y0 = y or J('neck')[1] - .012; v = D.skin[0]; rows = []; n = 22; A = np.arange(n) * 2 * np.pi / n
    for u, g in ((0, grow + .012), (.35, grow + .003), (1, grow), (1, grow - .007), (.6, grow - .008)):
        yy = y0 + h * u; k = (np.abs(v[:, 1] - yy) < .018) & (np.abs(v[:, 0]) < .085); z = v[k][:, 2]; rx = np.percentile(np.abs(v[k][:, 0]), 90); c = (z.min() + z.max()) / 2; rz = (z.max() - z.min()) / 2; rows.append(np.stack([np.sin(A) * (rx + g), yy - .018 * np.cos(A) * (1 - .3 * u), c + np.cos(A) * (rz + g)], 1))
    p = tube(rows[::-1], name, tint=tint, tris=tris, density=1.); p.paint = lambda c: cloth(c, color, 'denim_fabric', .12, .4, dirt=0); return D.add(p)
def strap(D, center, normal, width, color, lift=.007, name='correa', tris=60, tint=0, paint=None, weights=None, n=40, over=None):
    """Belt: the line where a tilted plane cuts the coat, as a ribbon."""
    v = [q for q in (over or [D.coat])]; V = np.concatenate([q.v for q in v]); T = []; k = 0
    for q in v: T.append(q.tris() + k); k += len(q.v)
    tree = bvh(V, np.concatenate(T)); N = unit(np.asarray(normal, float)); a = unit(np.cross(N, [0, 0, 1.]) if abs(N[2]) < .9 else np.cross(N, [1., 0, 0])); b = np.cross(N, a); P = []; O = []
    for t in np.arange(n) * 2 * np.pi / n:
        d = a * np.cos(t) + b * np.sin(t); h = None
        for r in (.6,): h = tree.ray_cast(Vector(np.asarray(center) + d * r), Vector(-d), r)[0]
        q = np.array(h) if h is not None else (P[-1] if P else np.asarray(center) + d * .15); P.append(q + d * lift); O.append(d)
    P = np.array(P); P = np.concatenate([P[-1:], P, P[:1]]); P = (.25 * P[:-2] + .5 * P[1:-1] + .25 * P[2:]); O = np.array(O); rows = [P + N * width / 2 - O * .006, P + N * width / 2 + O * .002, P - N * width / 2 + O * .002, P - N * width / 2 - O * .006]; p = tube(rows[::-1], name, tint=tint, tris=tris, density=.8); p.floor = 26; p.paint = paint or (lambda c: cloth(c, color, 'denim_fabric', .1, .3, dirt=.06, dirt_top=2)); return D.add(p)
def box(D, c, size, bone, paint, R=None, tris=60, name='caja', round_=.25, tint=0, density=.7, k=6):
    """Rounded box fixed to a bone."""
    g = np.linspace(-1, 1, k); V, F = [], []; n = 0
    for ax in range(3):
        for s in (-1, 1): a, b = np.meshgrid(g, g); q = np.zeros((k * k, 3)); q[:, ax] = s; q[:, (ax + 1) % 3] = a.reshape(-1); q[:, (ax + 2) % 3] = b.reshape(-1); f = grid(k, k); V.append(q); F.append((f if s > 0 else f[:, ::-1]) + n); n += k * k
    V = np.concatenate(V); F = np.concatenate(F); key, inv = np.unique(np.round(V, 4), axis=0, return_inverse=True); F = inv.reshape(-1)[F]; q = key; L = np.linalg.norm(q, axis=1, keepdims=True); m = np.abs(q).max(1, keepdims=True); q = q * (1 - round_) + q / L * m * round_ * 1.15; P = q * np.asarray(size) / 2; uv = np.zeros((*F.shape, 2)); fn = np.cross(key[F[:, 1]] - key[F[:, 0]], key[F[:, 2]] - key[F[:, 0]]); d = np.abs(fn).argmax(1); ch = d * 2 + (np.take_along_axis(fn, d[:, None], 1)[:, 0] > 0)
    for i in range(3): kf = d == i; uv[kf] = P[F[kf]][..., [(i + 1) % 3, (i + 2) % 3]]
    p = Piece(name, np.asarray(c) + (P @ R.T if R is not None else P), F, uv, ch, tris=tris, tint=tint, density=density, bone=bone); p.paint = paint; return D.add(p)
def epaulettes(D, gold='caa03c', tris=60, size=1.):
    J = D.J
    for S in 'LR':
        c = J('arm' + S) + [SIDE[S] * .004, .078, -.004]; rows = []; A = np.arange(16) * 2 * np.pi / 16
        for r, y, rz in ((.004, .012, .004), (.04, .011, .038), (.058, .004, .052), (.06, -.006, .054), (.064, -.045, .058), (.058, -.047, .052)): rows.append(np.stack([np.sin(A) * r * size, y * size - np.sin(A) * SIDE[S] * .24 * r - .0 * A, np.cos(A) * rz * size], 1) + c)
        p = tube(rows, 'charretera' + S, tris=tris, tint=0, density=1.); w = np.zeros((len(p.v), len(D.B.names))); w[:, D.B.names.index('arm' + S)] = .55; w[:, D.B.names.index('clav' + S)] = .45; p.w = w; p.paint = lambda q, c=c: hexa(gold) * ((.75 + .35 * (np.sin(np.arctan2(q.p[:, 0] - c[0], q.p[:, 2] - c[2]) * 26) > -.2) * (q.p[:, 1] < c[1] - .008) + .25 * (q.p[:, 1] >= c[1] - .008)) * (.6 + .4 * q.ao))[:, None]; D.add(p)

def helmet(D, brass='c9a042', mane='a3231f', tris=(170, 60, 90)):
    """Cuirassier's helmet: steel bowl, brass comb and visor, and horsehair that falls down the back."""
    ey = D.eye['L'][1]; n = 26; base = ring(D, ey + .046, .014, n, -.1); c = base.mean(0); X = base - c; A = np.arange(n) * 2 * np.pi / n; vis = np.maximum(np.cos(A), 0) ** 3; back = np.maximum(-np.cos(A), 0) ** 2; R = []
    def add(scale, dy, extra=0., drop=0.): d = X * [1, 0, 1]; L = np.linalg.norm(d, axis=1, keepdims=True); R.append(c + X * [scale, 1, scale] + d / L * np.reshape(np.broadcast_to(extra, (n,)), (n, 1)) + np.stack([0 * A, dy - drop + 0 * A, 0 * A], 1))
    add(.96, -.006); add(1, -.008, .055 * vis + .03 * back, .018 * vis + .03 * back); add(1, .0, .057 * vis + .032 * back, .018 * vis + .03 * back); add(1.02, .006); add(1.03, .03); add(1.02, .036); add(1., .06); add(.9, .1); add(.68, .134); add(.35, .15); add(.03, .154)
    p = tube(np.array(R), 'casco', tint=0, tris=tris[0], density=1.1, bone='head'); p.metal = 1; p.floor = 80; h = lambda q: q.p[:, 1] - c[1] + .1 * (q.p[:, 2] - c[2])
    p.paint = lambda q: mix(metal(q, '8d97a1'), metal(q, brass), np.maximum(ss(.037, .033, h(q)), 0)); D.add(p)
    s = np.linspace(-1, 1, 11); top = lambda t: .146 * np.sqrt(np.maximum(1 - (t * .93) ** 2, 0)) + .008; z = lambda t: c[2] + t * .118 - .012; comb = [[[w, c[1] + top(t) + a + .012, z(t)] for w, a in ((-.012, -.02), (-.01, .03 + .012 * t), (.01, .03 + .012 * t), (.012, -.02))] for t in s]
    p = tube(comb, 'cimera', tint=0, tris=tris[1], density=1., bone='head'); p.metal = 1; p.paint = lambda q: metal(q, brass); D.add(p)
    path = [(.13, .17, .018), (.09, .205, .03), (.02, .222, .034), (-.06, .212, .036), (-.125, .165, .038), (-.16, .09, .042), (-.17, .0, .046), (-.168, -.09, .044), (-.158, -.16, .02)]; e = np.arange(8) * np.pi / 4; rows = []
    for i, (pz, py, r) in enumerate(path):
        a, b = path[max(i - 1, 0)], path[min(i + 1, len(path) - 1)]; d = unit(np.array([0, b[1] - a[1], b[0] - a[0]])); u = np.cross(d, [1., 0, 0]); rows.append([[np.cos(k) * r * .8, c[1] + py + np.sin(k) * r * u[1], c[2] + pz + np.sin(k) * r * u[2]] for k in e])
    p = tube(rows, 'crines', tint=0, tris=tris[2], density=.9, bone='head'); p.paint = lambda q: hexa(mane) * ((.7 + .6 * noise(q.p * [3, .3, .6], 60, 2, 2)) * (.55 + .45 * q.ao))[:, None]; D.add(p)
def cuirass(D, color='8d97a1', brass='c9a042', tris=230):
    """Breast and back plates over the coat, edged in brass, with straps of scales on the shoulders."""
    J = D.J; hip = J('hips')[1]; y0, y1 = hip + .085, J('neck')[1] - .03; ax = np.abs(J('armL')[0])
    e = lambda v: .054 + .02 * ss(hip + .1, hip + .3, v[:, 1]) * ss(-.02, .1, v[:, 2]) + .012 * ss(y0 + .05, y0, v[:, 1]) - .004 * ss(.0, .035, np.abs(v[:, 0]) - ax + .03)
    v, f, w = D.shell(lambda c, g: (c[:, 1] > y0) & (c[:, 1] < y1) & (D.w(g, 'armL', 'armR', 'foreL', 'foreR') < .22), e, 2, 5); v = hem(v, f, y0); p = Piece('coraza', v, f, cyl_uv(v, f, J('hips'), J('neck'), (0, 0, -1)), w=smooth(w, f, 10), tint=0, tris=tris, density=1.); p.metal = 1
    def paint(c):
        col = metal(c, color) * (.9 + .25 * ss(.09, .0, np.abs(c.p[:, 0])) * ss(0, .05, c.p[:, 2]))[:, None]; col = mix(col, col * .55, ss(.006, .002, np.abs(c.p[:, 0])) * ss(0, .05, c.p[:, 2]) * .6); return mix(col, metal(c, brass), ss(y0 + .032, y0 + .028, c.p[:, 1]))
    p.paint = paint; return D.add(p)
# ------------------------------------------------------------ hats
def plume(D, o, path, color, tris=50, tint=0, name='penacho'):
    """Feathers along a path of (x, y, z, radius) from o."""
    a = np.arange(8) * np.pi / 4; p = tube([[o + [np.sin(k) * r + x, y, np.cos(k) * r + z] for k in a] for x, y, z, r in path], name, tint=tint, tris=tris, density=.8, bone='head'); p.paint = lambda q: cloth(q, color, 'wool_boucle', .08, 1.2, dirt=0) * (.75 + .45 * noise(q.p * [1, .3, 1], 90, 2, 2))[:, None]; return D.add(p)
def bearskin(D, fur='1d1715', brass='c9a042', tris=(190, 40)):
    """Grenadier's tall fur cap with a brass plate, white cords and a red plume at the side."""
    ey = D.eye['L'][1]; n = 26; base = ring(D, ey + .044, .016, n, -.1); c = base.mean(0); X = (base - c) * [1, 0, 1]; tilt = base - c - X; rows = [c + X * s + tilt * k + [0, y, z] for s, y, z, k in ((.95, -.006, 0, 1), (1.05, -.004, 0, 1), (1.13, .03, 0, .9), (1.19, .09, -.002, .6), (1.2, .15, -.008, .3), (1.1, .205, -.014, .1), (.85, .245, -.018, 0), (.45, .262, -.02, 0), (.03, .266, -.02, 0))]
    p = tube(rows, 'morrion_pelo', tint=0, tris=tris[0], density=1.1, bone='head'); p.floor = 80; p.paint = lambda q: hexa(fur) * ((.55 + 1.1 * noise(q.p * [2.2, .5, 2.2], 70, 3, 2)) * (.6 + .4 * q.ao))[:, None]; D.add(p)
    front = lambda x, y: c[2] + X[:, 2].max() * (1.1 + .1 * min(max(y, 0) / .09, 1)) * np.sqrt(max(1 - (x / (X[:, 0].max() * 1.2)) ** 2, .1)) + .012; q = tube([[[x * w, c[1] + y, front(x * w, y)] for x in np.linspace(-1, 1, 7)] for y, w in ((-.0, .06), (.03, .066), (.07, .058), (.105, .035), (.125, .006))][::-1], 'chapa', closed=False, tint=0, tris=tris[1], density=1., bone='head'); q.metal = 1; q.paint = lambda z: metal(z, brass); D.add(q)
    plume(D, c + [X[:, 0].max() * 1.12, .06, 0], [(0, -.02, 0, .006), (.012, .03, 0, .022), (.02, .1, 0, .03), (.016, .17, -.004, .03), (.006, .225, -.01, .018), (0, .24, -.014, .003)], 'b3221f', 46)
def pelt(D, tris=430):
    """Jaguar skin over the shoulders, the coat of the Tiger of the Plains and of those who followed him."""
    p = shawl(D, W=.98, L=.92, tint=0, tris=tris); p.name = 'piel'
    def paint(q):
        u = q.p * [1, 1, 1.]; ang = np.arctan2(u[:, 0], u[:, 2]) * .2; g = np.stack([ang, u[:, 1]], 1) / .05; cell = np.floor(g); best = np.full(len(g), 9.)
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                k = cell + [i, j]; h = np.modf(np.abs(np.sin(k @ np.array([[12.9898, 39.35], [78.233, 11.13]])) * 43758.5453))[0]; best = np.minimum(best, np.linalg.norm(k + .25 + h * .5 - g, axis=1))
        col = hexa('d09a4e') * ((.8 + .4 * noise(q.p, 40, 3, 3)) * (.55 + .45 * q.ao))[:, None]; return mix(col, hexa('241611'), ss(.12, .06, np.abs(best - .3)))
    p.paint = paint; return p
def hat(D, kind='fieltro', color='2b2523', band_color='c9c7c3', band_tint=1, tris=170, brim=.075, height=.1, tilt=-.1):
    """Round hats from rings: fieltro, paja, copa, teja and morrion (shako)."""
    ey = D.eye['L'][1]; n = 30; A = np.arange(n) * 2 * np.pi / n; y0 = ey + .05; g = .012; base = ring(D, y0, g, n, tilt); c = base.mean(0); X = base - c; roll = np.zeros(n); sx = np.abs(np.sin(A)); sz = np.cos(A); R = []
    def add(scale, dy, extra=0., lift=0., drop=0.): d = X * [1, 0, 1]; L = np.linalg.norm(d, axis=1, keepdims=True); R.append(c + X * [scale, 1, scale] + d / L * np.reshape(np.broadcast_to(extra, (n,)), (n, 1)) + np.stack([0 * A, dy + lift - drop + 0 * A, 0 * A], 1))
    if kind in ('fieltro', 'paja'):
        up = .035 * sx ** 2 if kind == 'fieltro' else .012 * np.sin(3 * A + 1); dn = .012 * np.maximum(sz, 0) + .008; b = brim * (1 + .12 * np.abs(sz)); add(.98, -.006); add(1, -.002, b * .5, up * .3, dn * .4); add(1, .0, b, up, dn); add(1, .007, b, up, dn); add(1, .008, b * .5, up * .3, dn * .4); add(1., .012); add(1., .02); add(.98, .045); add(.94, height * .72); add(.84, height); add(.5, height * 1.06 - (.02 if kind == 'fieltro' else -.01)); add(.03, height * 1.0 - (.022 if kind == 'fieltro' else -.012))
    elif kind == 'copa': up = .018 * sx ** 2; add(.98, -.004); add(1, 0, .035, up, .004); add(1, .007, .037, up, .004); add(1, .008, .004); add(1., .014); add(.985, .05); add(.98, .11); add(1.02, .165); add(1.0, .17); add(.04, .168)
    elif kind == 'teja': up = .065 * sx ** 3; add(.98, -.004); add(1, 0, .06, up * .4); add(1, .002, .105 * (1 - .35 * sx) + .02 * np.abs(sz), up); add(1, .009, .105 * (1 - .35 * sx) + .02 * np.abs(sz), up); add(1, .01, .05, up * .35); add(1., .012); add(.98, .04); add(.86, .066); add(.45, .078); add(.03, .08)
    else: vis = np.maximum(sz, 0) ** 3; add(.96, -.004); add(1, -.008, .055 * vis, 0, .02 * vis); add(1, -.002, .057 * vis, 0, .02 * vis); add(1.0, .002); add(1.0, .035); add(1.02, .08); add(1.08, .15); add(1.12, .185); add(1.1, .19); add(.9, .182); add(.03, .184)
    P = np.array(R); p = tube(P, 'sombrero', tint=0, tris=tris, density=1.1, bone='head'); p.floor = 76
    def paint(q):
        y = q.p[:, 1] - tilt * (q.p[:, 2] - c[2]) - c[1]; r = np.hypot(q.p[:, 0], q.p[:, 2] - c[2])
        if kind == 'paja': t = np.arctan2(q.p[:, 0], q.p[:, 2] - c[2]); col = hexa(color) * ((.8 + .09 * np.sin(r * 330 + 120 * y) + .22 * noise(np.stack([np.cos(t) * 3, np.sin(t) * 3, (r + y) * 60], 1), 4, 2, 1)) * (.6 + .4 * q.ao))[:, None]
        elif kind == 'copa': col = hexa(color) * ((.8 + .5 * noise(q.p * [1, .1, 1], 60, 2, 3)) * (.55 + .45 * q.ao))[:, None]
        else: col = hexa(color) * ((.8 + .4 * noise(q.p, 26, 3, 3)) * (.55 + .45 * q.ao) * (1 + np.clip(q.cav, -.3, .4)))[:, None]
        if kind == 'morrion': col = mix(col, hexa('c99f3e') * (.8 + .4 * noise(q.p, 80, 2, 1))[:, None], ss(.031, .027, np.hypot(q.p[:, 0], (y - .1) * .85)) * (q.p[:, 2] > c[2])); col = mix(col, hexa('ddd7c8'), ss(.166, .17, y) * ss(.75, .55, q.n[:, 1])); col = mix(col, hexa('15110f'), ss(.0, -.004, y))
        return col
    p.paint = paint; D.add(p)
    if band_color:
        i = {'fieltro': 5, 'paja': 5, 'copa': 3, 'teja': 5, 'morrion': 3}[kind]; h = .032 if kind != 'morrion' else .04; r = [P[i] * 0 + c + (P[i] - c) * [1.02, 1, 1.02] + [0, .0, 0], c + (P[i] - c) * [1.045, 1, 1.045] + [0, .003, 0], c + (P[i] - c) * [1.045, 1, 1.045] + [0, h, 0], c + (P[i] - c) * [.99, 1, .99] + [0, h + .002, 0]]; b = tube(r, 'cinta', tint=band_tint, tris=44, density=.9, bone='head'); b.paint = lambda q: cloth(q, band_color, 'denim_fabric', .1, .4, dirt=0); D.add(b)
    if kind == 'morrion':
        o = c + [0, .19, X[:, 2].max() * 1.02]; a = np.arange(8) * np.pi / 4; q = tube([[o + [np.sin(k) * r, y, np.cos(k) * r - .004] for k in a] for r, y in ((.008, -.02), (.02, -.005), (.026, .025), (.022, .06), (.004, .085))], 'pompon', tint=1, tris=40, density=.8, bone='head'); q.paint = lambda z: cloth(z, 'd6d4cf', 'wool_boucle', .1, .9, dirt=0); D.add(q)
        jaw = D.mouth[1] - .055; r = [[[np.sin(t) * (.078 + .001 * s), y0 - .002 - (y0 - jaw) * np.sin(np.pi * k / 12) ** .7, c[2] + .012 + .0 + z] for z in (-.006, .008)] for k, t in ((k, -np.pi / 2 + np.pi * k / 12) for k in range(13)) for s in (0,)]; q = tube(np.array(r), 'barbijo', closed=False, tint=0, tris=30, density=.8, bone='head'); q.v[:, 2] += .055 * np.repeat(np.sin(np.pi * np.arange(13) / 12), 2); q.paint = lambda z: np.tile(hexa('b9923c'), (len(z.p), 1)) * .8; D.add(q)
def bicorne(D, color='1f1b1b', trim='caa03c', tris=170, plume=True):
    """Cocked hat worn across the head, with gold lace and a tinted plume."""
    ey = D.eye['L'][1]; base = ring(D, ey + .05, .012, 24, -.1); c = base.mean(0); rx, rz = np.abs(base[:, 0]).max(), (base[:, 2].max() - base[:, 2].min()) / 2; rows = []; X = np.linspace(-1, 1, 19); W = .215
    for x in X:
        ax = abs(x); h = .03 + .135 * np.cos(ax * np.pi / 2) ** .75; t = rz * 1.06 * np.sqrt(max(1 - (ax * W / (rx * 1.55)) ** 2, .0)) + .012 * (1 - ax) + .006; drop = -.02 - .03 * ax ** 2; sec = [(-t, drop), (-t * 1.12, drop + .02), (-t * .8, h * .6), (-t * .3, h * .97), (0, h), (t * .3, h * .97), (t * .8, h * .6), (t * 1.12, drop + .02), (t, drop), (t * .8, drop + .012), (0, drop + .03), (-t * .8, drop + .012)]; rows.append([[x * W, c[1] + b - .1 * a, c[2] + a] for a, b in sec])
    p = tube(rows, 'bicornio', tint=0, tris=tris, density=1.1, bone='head')
    def paint(q):
        ax = np.abs(q.p[:, 0]) / W; y = q.p[:, 1] - c[1] + .1 * (q.p[:, 2] - c[2]); h = .03 + .135 * np.cos(np.clip(ax, 0, 1) * np.pi / 2) ** .75; col = hexa(color) * ((.8 + .5 * noise(q.p, 30, 3, 2)) * (.6 + .4 * q.ao))[:, None]; return mix(mix(col, hexa(trim) * (.8 + .3 * (np.sin(q.p[:, 0] * 420) > 0))[:, None], ss(.024, .018, h - y)), hexa(trim), ss(.016, .013, np.hypot(q.p[:, 0] - .05, y - .06)) * (q.p[:, 2] > c[2]))
    p.paint = paint; D.add(p)
    if plume:
        a = np.arange(8) * np.pi / 4; o = c + [.0, .13, .0]; q = tube([[o + [np.sin(k) * r + .03 * (y / .15) ** 2, y, np.cos(k) * r - .02 * (y / .15) ** 2] for k in a] for r, y in ((.008, -.03), (.024, .02), (.034, .07), (.032, .12), (.02, .155), (.003, .165))], 'penacho', tint=1, tris=50, density=.8, bone='head'); q.paint = lambda z: cloth(z, 'dad8d3', 'wool_boucle', .08, 1.2, dirt=0) * (.75 + .45 * noise(z.p * [1, .3, 1], 90, 2, 2))[:, None]; D.add(q)

# ------------------------------------------------------------ tools and arms
def loft(o, M, secs, k=8):
    """Closed tube along the grip axis: (z, centre x, half height, half width). +x of the fist is the upper side when aiming."""
    a = np.arange(k) * 2 * np.pi / k + np.pi / k; sq = lambda t: np.sign(t) * np.abs(t) ** .7; return np.array([[o + M @ np.array([cx + sq(np.cos(t)) * h, sq(np.sin(t)) * w, z]) for t in a] for z, cx, h, w in secs])
def musket(D, tris=(110, 60, 30)):
    o, M = grip_frame(D); D.bone('arma', 'handR', o, o + M[:, 2], frame=M); s = [(-.345, -.075, .002, .002), (-.343, -.075, .062, .024), (-.24, -.052, .05, .024), (-.12, -.016, .03, .02), (-.03, .0, .021, .019), (.05, .008, .027, .023), (.16, .01, .026, .022), (.3, .012, .021, .02), (.7, .014, .017, .016), (.705, .014, .003, .003)]
    p = tube(loft(o, M, s), 'culata', tris=tris[0], tint=0, density=.75, bone='arma'); p.paint = lambda c: mix(wood(c, '7a4a28'), hexa('c49a45'), ss(-.33, -.335, (c.p - o) @ M[:, 2])); D.add(p)
    b = [(.04, .03, .004, .004), (.042, .03, .017, .017), (.3, .03, .015, .015), (.86, .029, .0125, .0125), (.862, .029, .003, .003)]; p = tube(loft(o, M, b, 6), 'canon', tris=tris[1], tint=0, density=.6, bone='arma'); p.paint = lambda c: mix(metal(c, 'a9adb2'), hexa('c49a45'), sum(ss(.012, .009, np.abs((c.p - o) @ M[:, 2] - z)) for z in (.3, .52, .72))); D.add(p)
    b = [(.8, .029, .003, .003), (.802, .029, .017, .017), (.87, .03, .017, .017), (.9, .05, .012, .009), (.95, .052, .014, .008), (1.24, .05, .002, .002)]; p = tube(loft(o, M, b, 5), 'bayoneta', tris=tris[2], tint=0, density=.6, bone='arma'); p.paint = lambda c: metal(c, 'd2d5d8'); D.add(p)
    box(D, o + M @ np.array([.035, -.02, .09]), (.035, .016, .085), 'arma', lambda c: metal(c, '8d9094'), R=M, tris=16, name='llave', k=3); q = [(.0, -.02, .003, .003), (.02, -.032, .006, .006), (.06, -.035, .006, .006), (.085, -.018, .003, .003)]; p = tube(loft(o, M, q, 4), 'guardamonte', tris=16, tint=0, density=.6, bone='arma'); p.paint = lambda c: metal(c, 'c49a45'); D.add(p)
def sabre(D, gold='c49a45', length=.8, tris=(50, 60)):
    o, M = grip_frame(D); D.bone('arma', 'handR', o, o + M[:, 2] * length, frame=M); u = np.linspace(0, 1, 8); bl = [(.05 + length * t, -.012 + .1 * t - .0 - .17 * t * t + .06 * t ** 3, .021 * (1 - .15 * t) if t < .99 else .002, .0055 if t < .99 else .001) for t in u]; p = tube(loft(o, M, bl, 4), 'hoja', tris=tris[0], tint=0, density=.8, bone='arma'); p.paint = lambda c: metal(c, 'd0d4d8'); D.add(p)
    h = [(-.075, -.0, .004, .004), (-.07, 0, .017, .016), (-.03, 0, .014, .013), (.035, 0, .014, .014), (.04, .004, .045, .024), (.052, .004, .043, .022), (.054, .0, .01, .008)]; p = tube(loft(o, M, h, 8), 'puno', tris=tris[1], tint=0, density=.8, bone='arma'); p.paint = lambda c: mix(hexa('241a14') * (.9 + .3 * (np.sin(((c.p - o) @ M[:, 2]) * 700) > 0))[:, None], metal(c, gold), np.maximum(ss(.034, .038, (c.p - o) @ M[:, 2]), ss(-.055, -.06, (c.p - o) @ M[:, 2]))); D.add(p)
    k = [(np.array([.04 + .022 * np.sin(np.pi * t), 0, .045 - .115 * t])) for t in np.linspace(0, 1, 6)]; p = tube([[o + M @ (q + np.array([a, b, 0])) for a, b in ((.005, 0), (0, .006), (-.005, 0), (0, -.006))] for q in k], 'aro', tris=36, tint=0, density=.6, bone='arma'); p.paint = lambda c: metal(c, gold); D.add(p)
def scabbard(D, color='2a2422', tip='c49a45'):
    J = D.J; a = J('hips') + [.175, .03, -.02]; d = unit(np.array([.1, -.8, -.42])); A = np.arange(6) * np.pi / 3; e1 = unit(np.cross(d, [1, 0, 0])); e2 = np.cross(d, e1); L = np.linspace(0, .68, 7); p = tube([[a + d * t + [.0, 0, -.16 * (t / .68) ** 2] + (e1 * np.cos(k) * .02 + e2 * np.sin(k) * .011) * (1 if 0 < i < 6 else .4) for k in A] for i, t in enumerate(L)], 'vaina', tris=36, tint=0, density=.5); w = np.zeros((len(p.v), len(D.B.names))); w[:, D.B.names.index('hips')] = .75; w[:, D.B.names.index('thighL')] = .25; p.w = w; p.paint = lambda c: mix(hexa(color) * (.8 + .5 * noise(c.p, 30, 2, 2))[:, None], metal(c, tip), np.clip(ss(.55, .56, (c.p - a) @ d) + ss(.06, .05, (c.p - a) @ d), 0, 1)); D.add(p)
def hoe(D, tris=(40, 60, 36)):
    """One handle and two heads, each on a bone of its own, so that a clip hides the one it does not use:
    a mattock (the blade of a hoe on one side and a pick on the other) and a felling axe."""
    o, M = grip_frame(D); D.bone('arma', 'handR', o, o + M[:, 2] * .8, frame=M); top = o + M[:, 2] * .8; D.bone('zapapico', 'arma', top, top + M[:, 2] * .1, frame=M); D.bone('hacha', 'arma', top, top + M[:, 2] * .1, frame=M); p = tube(stick(o, M, [(-.42, .013), (-.4, .018), (0, .0165), (.5, .017), (.84, .02), (.85, .006)], 6), 'mango', tris=tris[0], tint=0, density=.45, bone='arma'); p.paint = lambda c: wood(c, '9a6d40'); D.add(p)
    b = [[o + M @ np.array([x, w * s, .8 + z + dz]) for s, dz in ((1, .012), (-1, .012), (-1, -.01), (1, -.01))] for x, w, z in ((.03, .02, .0), (-.03, .028, .0), (-.035, .075, -.005), (-.12, .085, -.035), (-.2, .095, -.085), (-.203, .09, -.09))]; p = tube(b, 'azada', tris=tris[1], tint=0, density=.9, bone='zapapico'); p.paint = lambda c: mix(metal(c, '6f6a66'), metal(c, 'c9ccd0'), ss(-.165, -.185, (c.p - o) @ M[:, 0])); D.add(p)
    b = [[o + M @ np.array([x, w * s, .8 + z + dz * h]) for s, dz in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for x, w, z, h in ((.0, .024, .0, .02), (.05, .024, .0, .02), (.13, .019, -.012, .017), (.22, .013, -.042, .012), (.29, .003, -.08, .003))]; p = tube(b, 'pico', tris=tris[2], tint=0, density=.9, bone='zapapico'); p.paint = lambda c: mix(metal(c, '6f6a66'), metal(c, 'c9ccd0'), ss(.19, .23, (c.p - o) @ M[:, 0])); D.add(p)
    b = [[o + M @ np.array([x, w * s, .79 + z + t * q]) for s, q in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for x, w, z, t in ((.062, .02, .0, .034), (.06, .024, .0, .036), (.0, .027, .0, .036), (-.045, .021, .0, .034), (-.1, .013, -.006, .05), (-.16, .008, -.014, .085), (-.19, .002, -.016, .1))]; p = tube(b, 'hacha', tris=48, tint=0, density=1., bone='hacha'); p.paint = lambda c: mix(metal(c, '5d5a58'), metal(c, 'd9dce0'), ss(-.135, -.155, (c.p - o) @ M[:, 0])); D.add(p)
def basket(D, tris=(90, 60)):
    """Hangs from the hand: +x of the fist points down."""
    o, M = grip_frame(D); D.bone('arma', 'handR', o, o + M[:, 0] * .3, frame=M); A = np.arange(18) * 2 * np.pi / 18; T = lambda x, r, q=1.25: [o + M @ np.array([x, np.sin(a) * r, np.cos(a) * r * q]) for a in A]
    p = tube([T(.36, .004), T(.36, .085), T(.3, .115), T(.215, .128), T(.205, .13), T(.205, .118), T(.24, .112), T(.25, .004)], 'canasta', tris=tris[0], tint=0, density=.8, bone='arma'); p.paint = lambda c: hexa('a57a45') * ((.62 + .35 * (np.sin(np.arctan2((c.p - o) @ M[:, 1], (c.p - o) @ M[:, 2]) * 20) * np.sin(((c.p - o) @ M[:, 0]) * 260) > 0) + .2 * noise(c.p, 60, 2, 1)) * (.5 + .5 * c.ao))[:, None]; D.add(p)
    h = [[o + M @ (np.array([.21 - .215 * np.sin(np.pi * t), 0, .15 * np.cos(np.pi * t)]) + np.array([a, b, 0])) for a, b in ((.008, 0), (0, .009), (-.008, 0), (0, -.009))] for t in np.linspace(0, 1, 9)]; p = tube(h, 'asa', tris=36, tint=0, density=.5, bone='arma'); p.paint = lambda c: wood(c, 'a57a45'); D.add(p)
    rng = np.random.default_rng(4)
    for i, (x, z, r, col) in enumerate(((-.05, -.05, .05, 'c9893e'), (.045, -.02, .055, 'd9b777'), (-.01, .07, .05, 'b8502e'), (.05, .08, .04, '7f8f3c'))): box(D, o + M @ np.array([.225, x, z]), (r * 1.5, r * 1.8, r * 1.9), 'arma', lambda c, col=col: hexa(col) * ((.8 + .4 * noise(c.p, 40, 2, 3)) * (.5 + .5 * c.ao))[:, None], tris=16, name=f'fruta{i}', round_=1., k=4)
def shoes(D, color='2a211c', tris=70, top=.115): boots(D, color, top=top, tris=tris, ease=.008)
def shawl(D, W=.92, L=.86, tint=1, color='cdcbc6', stripe='4a4038', tris=330):
    """Rebozo over the shoulders, falling in a point at the back."""
    n0 = len(D.bones); p = poncho(D, W=W, L=L, n=(34, 34), hole=(.078, .1), tint=tint, base=color, stripe=stripe, guard=((.03, .012),), tris=tris, frames=40, bend=.4); return p
