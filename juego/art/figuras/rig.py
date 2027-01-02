# Movement engine: gait loops from motion capture, planted feet, arms that reach a weapon, keyed poses and spring cloth.
# G: global rotations (F, 22, 3, 3). The rest pose is world aligned, so G is the rotation since rest.
import json
import numpy as np
from cuerpo import rot, unit, between
from mocap import NAMES, ID, PAR, Take
M = np.diag([-1., 1, 1]); MIRROR = [ID[n[:-1] + {'L': 'R', 'R': 'L'}[n[-1]]] if n[-1] in 'LR' else i for i, n in enumerate(NAMES)]
def ry(a): return rot([0, 1, 0], a)
def rx(a): return rot([1, 0, 0], a)
def rz(a): return rot([0, 0, 1], a)
def quat(R):
    """Rotation matrices to xyzw quaternions."""
    R = np.asarray(R); m = R.reshape(-1, 3, 3); t = np.stack([1 + m[:, 0, 0] - m[:, 1, 1] - m[:, 2, 2], 1 - m[:, 0, 0] + m[:, 1, 1] - m[:, 2, 2], 1 - m[:, 0, 0] - m[:, 1, 1] + m[:, 2, 2], 1 + m[:, 0, 0] + m[:, 1, 1] + m[:, 2, 2]], 1); k = t.argmax(1); q = np.zeros((len(m), 4)); a, b, c = m[:, 2, 1] - m[:, 1, 2], m[:, 0, 2] - m[:, 2, 0], m[:, 1, 0] - m[:, 0, 1]; xy, xz, yz = m[:, 0, 1] + m[:, 1, 0], m[:, 0, 2] + m[:, 2, 0], m[:, 1, 2] + m[:, 2, 1]
    for i, r in enumerate((np.stack([t[:, 0], xy, xz, a], 1), np.stack([xy, t[:, 1], yz, b], 1), np.stack([xz, yz, t[:, 2], c], 1), np.stack([a, b, c, t[:, 3]], 1))): q[k == i] = r[k == i]
    return (q / np.linalg.norm(q, axis=1, keepdims=True)).reshape(*R.shape[:-2], 4)
def mat(q):
    q = q / np.linalg.norm(q, axis=-1, keepdims=True); x, y, z, w = np.moveaxis(q, -1, 0); return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1), np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1), np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], -2)
def blend(A, B, t):
    """Shortest rotation blend; t broadcasts over the leading axes."""
    a, b = quat(A), quat(B); b = np.where((a * b).sum(-1, keepdims=True) < 0, -b, b); t = np.asarray(t, float)[..., None]; return mat(a * (1 - t) + b * t)
def ss(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def resample(x, t):
    """Linear (rotations: spherical) sampling of frames at fractional times."""
    i = np.clip(np.floor(t).astype(int), 0, len(x) - 2); u = t - i
    if x.shape[-2:] == (3, 3) and x.ndim > 2: return blend(x[i], x[i + 1], u.reshape(-1, *[1] * (x.ndim - 3)))
    return x[i] * (1 - u.reshape(-1, *[1] * (x.ndim - 1))) + x[i + 1] * u.reshape(-1, *[1] * (x.ndim - 1))
def soften(x, n, loop=False, k=1):
    """Binomial smoothing along time."""
    for _ in range(n):
        p = np.concatenate([x[-1:], x, x[:1]]) if loop else np.concatenate([x[:1], x, x[-1:]]); x = .25 * p[:-2] + .5 * p[1:-1] + .25 * p[2:]
    return x

class Rig:
    def __init__(s, path):
        d = np.load(path); s.info = json.loads(str(d['info'])); s.names = s.info['names']; s.par = s.info['parents']; s.pos = d['pos']; s.tips = d['tips']; s.J = s.pos[:22]; s.off = np.array([s.J[i] - (s.J[PAR[i]] if PAR[i] >= 0 else 0) for i in range(22)]); s.tip = {k: np.array(v) for k, v in s.info['tip'].items()}; s.extra = s.info['extra']; s.arma = next((b for b in s.extra if b['name'] == 'arma'), None); z = s.tip['axisR']; k = s.tip['gripR'] - s.J[ID['handR']]; s.knuckle = unit(k - z * (k @ z))
        s.seat = s.info.get('seat', 0) or 0; s.mounted = s.seat > 0; s.g0 = -s.seat; s.heel = {S: np.array([s.J[ID['foot' + S]][0], s.g0, s.J[ID['foot' + S]][2] - .055]) for S in 'LR'}; s.ball = {S: s.J[ID['toe' + S]] * [1, 0, 1] + [0, s.g0, 0] for S in 'LR'}; s.hy = s.J[0][1]
    def d(s, a, b): return s.J[ID[b]] - s.J[ID[a]]
    def fk(s, G, hips):
        P = np.zeros((len(G), 22, 3)); P[:, 0] = hips
        for j in range(1, 22): P[:, j] = P[:, PAR[j]] + np.einsum('fij,j->fi', G[:, PAR[j]], s.off[j])
        return P
    # ---- limbs
    def reach(s, G, f, root, a, b, c, target, pole):
        """Bends a->b->c so that joint c lands on target; pole is where the elbow or knee points."""
        l1, l2 = np.linalg.norm(s.d(a, b)), np.linalg.norm(s.d(b, c)); v = target - root; L = np.linalg.norm(v); m = min(L, (l1 + l2) * .9985); m = max(m, abs(l1 - l2) * 1.02 + .01); u = v / max(L, 1e-9); x = (l1 * l1 - l2 * l2 + m * m) / (2 * m); h = np.sqrt(max(l1 * l1 - x * x, 0)); p = pole - u * (pole @ u); p = unit(p); k = root + u * x + p * h; e = root + u * m
        A, B = ID[a], ID[b]; G[f, A] = between(G[f, A] @ s.d(a, b), k - root) @ G[f, A]; G[f, B] = between(G[f, B] @ s.d(b, c), e - k) @ G[f, B]; return k, e
    def legs(s, G, hips, foot, ank, toe=None, lower=True):
        """foot[S]: rotations (F,3,3), ank[S]: ankle paths. Knees keep the plane they had."""
        F = len(G); L = np.linalg.norm(s.d('thighL', 'shinL')) + np.linalg.norm(s.d('shinL', 'footL')); hips = hips.copy()
        if lower:  # sink the hips where a leg would have to stretch
            drop = np.zeros(F)
            for S in 'LR':
                r = hips + np.einsum('fij,j->fi', G[:, 0], s.off[ID['thigh' + S]]); q = ank[S] - r; hor = np.hypot(q[:, 0], q[:, 2]); drop = np.maximum(drop, r[:, 1] - ank[S][:, 1] - np.sqrt(np.maximum((L * .997) ** 2 - hor ** 2, 1e-6)))
            hips[:, 1] -= drop
        P = s.fk(G, hips)
        for S in 'LR':
            for f in range(F):
                r = P[f, ID['thigh' + S]]; kn = P[f, ID['shin' + S]] - r; an = P[f, ID['foot' + S]] - r; pole = kn - unit(an) * (kn @ unit(an)); fw = foot[S][f] @ np.array([0, 0, 1.]); fw = fw + G[f, 0] @ np.array([0, 0, .8]); pole = unit(pole) * .35 * min(1, np.linalg.norm(pole) / .05) + unit(fw) if not s.mounted else G[f, 0] @ np.array([.75 if S == 'L' else -.75, .25, 1]); s.reach(G, f, r, 'thigh' + S, 'shin' + S, 'foot' + S, ank[S][f], pole)
            G[:, ID['foot' + S]] = foot[S]; G[:, ID['toe' + S]] = foot[S] if toe is None else toe[S]
        return G, hips
    def hand(s, G, f, P, S, grip, axis, pole, roll=0, wrist=1.):
        """Puts the closed fist on `grip`, the stick along `axis` (thumb side), and bends the arm behind it."""
        A, B, H = 'arm' + S, 'fore' + S, 'hand' + S; z0 = s.tip['axis' + S]; g0 = s.tip['grip' + S] - s.J[ID[H]]; f0 = unit(g0 - z0 * (g0 @ z0)); base = np.stack([f0, np.cross(z0, f0), z0], 1); axis = unit(axis); root = P[ID[A]]; el = root + np.array([0, -.25, 0]); Gc = G[f, ID['chest']]
        for _ in range(4):
            d = unit(grip - el); x = d - axis * (d @ axis); x = unit(x) if np.linalg.norm(x) > .05 else unit(np.cross(axis, [1, 0, 0])); x = rot(axis, roll) @ x; R = np.stack([x, np.cross(axis, x), axis], 1) @ base.T; w = grip - R @ g0; G[f, ID[A]] = Gc; G[f, ID[B]] = Gc; el, _ = s.reach(G, f, root, A, B, H, w, pole)
        fd = unit(G[f, ID[B]] @ s.d(B, H)); Q = R @ G[f, ID[B]].T; q = quat(Q[None])[0]; tw = 2 * np.arctan2(q[:3] @ fd, q[3]); tw = (tw + np.pi) % (2 * np.pi) - np.pi; G[f, ID[B]] = rot(fd, tw * .55) @ G[f, ID[B]]; G[f, ID[A]] = rot(unit(G[f, ID[A]] @ s.d(A, B)), tw * .12) @ G[f, ID[A]]; G[f, ID[H]] = R; return R
    def free(s, G, f, P, S, target, pole, relax=.6):
        """Empty hand to a point; the hand trails the forearm."""
        A, B, H = 'arm' + S, 'fore' + S, 'hand' + S; Gc = G[f, ID['chest']]; G[f, ID[A]] = Gc; G[f, ID[B]] = Gc; s.reach(G, f, P[ID[A]], A, B, H, target, pole); G[f, ID[H]] = G[f, ID[B]]
    # ---- gaits
    def gait(s, path, frames, stride=None, sym=True, calm=1., crouch=0., width=None):
        """One seamless stride: starts on the left heel strike, in place, feet locked while they carry weight."""
        t = Take(path, s.J, s.tips, step=1); h = t.hips; F = len(h); dr = h[-1] - h[0]; yaw = np.arctan2(dr[0], dr[2]); R = ry(-yaw); G = R @ t.G; h = h @ R.T; pos = {b: p @ R.T for b, p in t.pos.items()}
        fl = min(np.percentile(pos['toe' + S][:, 1], 3) for S in 'LR'); lf, rf = pos['footL'], pos['footR']; gap = soften(lf[:, 2] - rf[:, 2], 12); best = None; pk = [i for i in range(8, F - 8) if gap[i] == gap[i - 8:i + 9].max() and gap[i] > .1]
        for a in pk:  # most repeatable pair of left strikes
            for b in pk:
                if 60 < b - a < 170 and b + 8 < F:
                    e = np.linalg.norm(quat(G[a]) * np.sign((quat(G[a]) * quat(G[b])).sum(-1, keepdims=True)) - quat(G[b]))
                    if best is None or e < best[0]: best = (e, a, b)
        _, a, b = best; n = frames; T = np.linspace(a, b, n + 1); g = resample(G, T); H = resample(h, T); s_cap = H[-1, 2] - H[0, 2]; H = H - np.linspace(0, 1, n + 1)[:, None] * (H[-1] - H[0]); q = quat(g); fix = np.einsum('jab,jcb->jac', g[0], g[-1]); u = np.linspace(-.5, .5, n + 1); I = np.tile(np.eye(3), (22, 1, 1)); hf = blend(I, fix, np.full(22, 1.)); g = np.stack([(blend(I, fix, np.full(22, max(x, 0))) if x > 0 else blend(I, np.swapaxes(fix, 1, 2), np.full(22, -x))) @ g[i] for i, x in enumerate(u)])[:-1]; H = H[:-1]; H[:, [0]] -= H[:, [0]].mean()
        if sym and n % 2 == 0:
            m = np.roll(g, -(n // 2), 0)[:, MIRROR]; g = blend(g, M @ m @ M, np.full((n, 22), .5)); mh = np.roll(H, -(n // 2), 0); H = .5 * (H + mh * [-1, 1, 1])
        g = mat(soften(np.stack([_cont(quat(g)[:, j]) for j in range(22)], 1), 1, False)) if False else g
        for j in ('hips', 'spine1', 'spine2', 'chest', 'neck', 'head'):  # calm: how much of the sway survives
            k = ID[j]; mean = np.tile(_mean(g[:, k]), (n, 1, 1)); g[:, k] = blend(mean, g[:, k], np.full(n, calm))
        y0 = H[:, 1].mean(); H = np.stack([H[:, 0], H[:, 1] - fl - crouch, H[:, 2] - H[:, 2].mean()], 1); stride = stride or s_cap; P = s.fk(g, H); foot, ank, toe = {}, {}, {}; s.dbg = {}
        for S in 'LR':
            f0 = g[:, ID['foot' + S]]; fz = f0 @ np.array([0, 0, 1.]); pitch = np.arcsin(np.clip(fz[:, 1], -1, 1)); yw = np.arctan2(fz[:, 0], fz[:, 2]); A = P[:, ID['foot' + S]]; tm = np.arange(n) / n; travel = tm * stride; f_heel = lambda R, S=S: R @ (s.heel[S] - s.J[ID['foot' + S]]); 
            low = np.minimum(A[:, 1] + np.einsum('fij,j->fi', f0, s.ball[S] - s.J[ID['foot' + S]])[:, 1], A[:, 1] + np.einsum('fij,j->fi', f0, s.heel[S] - s.J[ID['foot' + S]])[:, 1]); start = 0 if S == 'L' else n // 2; o = lambda i: (start + i) % n; vz = np.gradient(np.concatenate([A[:, 2]] * 3))[n:2 * n]; on = [vz[o(i)] < 0 for i in range(n)]; last = max(i for i in range(int(n * .75)) if on[i]); st = last; s.dbg[S] = st / n
            idx = np.array([o(i) for i in range(n)]); y = np.angle(np.exp(1j * yw[idx]).mean()) * .7; p = pitch[idx].copy(); mid = st * .5; fa = ss(st * .02, st * .22, np.arange(n)); fb = ss(st * .62, st * .5, np.arange(n)); flat = fa * fb * (np.arange(n) <= st); p = p - np.interp(mid, np.arange(n), p) * (1 - ss(st, st + n * .2, np.arange(n)) * ss(n, n * .8, np.arange(n))); p = p * (1 - flat); p[:max(1, int(st * .5))] = np.maximum(p[:max(1, int(st * .5))], 0)
            Rf = np.stack([ry(y) @ rx(-x) for x in p]); Rt = np.stack([ry(y) @ rx(-max(x, 0) if i <= st else -x * min(1, .35 + (i - st) / (n * .18))) for i, x in enumerate(p)]); a0 = s.J[ID['foot' + S]]; mz = A[idx, 2] + np.arange(n) / n * stride; cx = (A[idx, 0][:st]).mean(); cx = cx if width is None else np.sign(a0[0]) * width; pz = np.mean(mz[int(st * .3):int(st * .6) + 1]); base = np.array([cx, 0, pz]); an = np.zeros((n, 3))
            for i in range(n):
                if i <= st:  # heel rocker, flat, then toe rocker: the contact point never moves in the world
                    c = s.heel[S] if p[i] > 0 else s.ball[S]; ground = base + ry(y) @ ((c - a0) * [1, 0, 1]); an[i] = ground - Rf[i] @ (c - a0)
                else: an[i] = [A[idx[i], 0], A[idx[i], 1], mz[i]]
            e0 = an[st] - np.array([A[idx[st], 0], A[idx[st], 1], mz[st]]); nxt = an[0] + [0, 0, stride]; j = np.array([A[idx[0], 0], A[idx[0], 1], A[idx[0], 2] + stride]); e1 = nxt - j
            for i in range(st + 1, n):
                x = (i - st) / (n - st); an[i] += e0 * (1 - ss(0, .7, x)) + e1 * ss(.3, 1, x); c = min((Rf[i] @ (q0 - a0))[1] for q0 in (s.heel[S], s.ball[S], s.ball[S] + [0, 0, .06])); an[i, 1] = max(an[i, 1], -c + .012 * np.sin(np.pi * x))
            an[:, 2] -= np.arange(n) / n * stride; fo, ak, to = np.zeros((n, 3, 3)), np.zeros((n, 3)), np.zeros((n, 3, 3)); fo[idx], to[idx] = Rf, Rt; an2 = an.copy(); an2[:, 2] = (an2[:, 2]); ak[idx] = an2; wrap = idx < start; ak[wrap, 2] += 0; foot[S], ank[S], toe[S] = fo, ak, to
            if S == 'R': ank[S][:, 2] += 0
        off = np.mean([ank[S][:, 2].mean() for S in 'LR']); 
        for S in 'LR': ank[S][:, 2] -= off
        g, H = s.legs(g, H, foot, ank, toe); H = soften(H, 1, True); g, H = s.legs(g, H, foot, ank, toe, lower=True); return dict(G=g, hips=H, stride=float(stride), loop=True, ank=ank, foot=foot)
    # ---- cloth: every chain is a string of points with inertia, drag, some memory of its shape, and the limbs as colliders
    def cloth(s, G, hips, loop, speed=0., wind=0., seed=1):
        F = len(G); P = s.fk(G, hips); nb = len(s.names); GG = np.zeros((F, nb, 3, 3)); GG[:, :22] = G; PP = np.zeros((F, nb, 3)); PP[:, :22] = P; todo = [i for i in range(22, nb)]
        caps = [(ID[a], ID[b], r) for a, b, r in [('thighL', 'shinL', .1), ('thighR', 'shinR', .1), ('shinL', 'footL', .075), ('shinR', 'footR', .075), ('armL', 'foreL', .105), ('armR', 'foreR', .105), ('foreL', 'handL', .08), ('foreR', 'handR', .08), ('hips', 'chest', .24), ('chest', 'neck', .24)]]
        CP = PP[:, :22]
        if s.mounted: CP = np.concatenate([CP, np.broadcast_to([[0, -.36, -.8], [0, -.36, .8]], (F, 2, 3))], 1); caps.append((22, 23, .33))
        chains = {}
        for i in todo:
            b = s.extra[i - 22]
            if 'chain' in b: chains.setdefault(b['chain'], []).append(i)
            else: GG[:, i] = s.weapon(G) if b['name'] == 'arma' else GG[:, s.par[i]]; PP[:, i] = PP[:, s.par[i]] + np.einsum('fij,j->fi', GG[:, s.par[i]], s.pos[i] - s.pos[s.par[i]]) if getattr(s, 'Wp', None) is None or b['name'] != 'arma' else s.Wp
        ch = list(chains.values())
        if not ch: return GG, PP
        C, N = len(ch), max(len(c) for c in ch) + 1; sub = 4; dt = 1 / 30 / sub; floor = s.g0 + .3 if s.mounted else .012; rng = np.random.default_rng(seed); ph = rng.uniform(0, 6.28, (C, 4)); ex = lambda c: s.extra[c[0] - 22]
        rest = np.zeros((C, N, 3)); live = np.zeros((C, N), bool)
        for i, c in enumerate(ch): q = [s.pos[k] for k in c] + [s.tips[c[-1]]]; rest[i, :len(q)] = q; rest[i, len(q):] = q[-1] - np.array([0, .01, 0]) * np.arange(1, N - len(q) + 1)[:, None]; live[i, :len(q)] = True
        ln = np.linalg.norm(np.diff(rest, axis=1), axis=2); flag = np.array([ex(c).get('flag', 0) for c in ch], bool); st = np.array([ex(c).get('stiff', .2) for c in ch])[:, None, None]; sw = np.array([ex(c).get('swing', 1.) for c in ch]); pr = np.array([s.par[c[0]] for c in ch]); ca, cb, cr = (np.array(x) for x in zip(*caps))
        def seg(p, a, b): d = b - a; t = np.clip(((p[:, :, None] - a) * d).sum(-1) / np.maximum((d * d).sum(-1), 1e-9), 0, 1); near = a + d * t[..., None]; return np.linalg.norm(p[:, :, None] - near, axis=-1), near
        JJ = np.concatenate([s.J, [[0, -.36, -.8], [0, -.36, .8]]]); lim = np.minimum(cr, np.maximum(.012, seg(rest, JJ[ca], JJ[cb])[0] - .004)); lim[flag] = 0
        if s.mounted: lim[:, :, -1] = np.where(flag[:, None], 0, .33)
        bell = np.array([c[0] and ex(c)['chain'][:3] in ('pol', 'sot') for c in ch], bool)
        if bell.any():  # a wide skirt has to enclose the legs: how far they reach towards each chain
            dirs = np.array([unit((s.tips[c[-1]] - s.J[0]) * [1, 0, 1]) for c in ch]); hz = PP[:, ID['hips']] * [1, 0, 1]; reach = lambda names, m: np.max([np.einsum('fj,cj->fc', PP[:, ID[n]] * [1, 0, 1] - hz, dirs) + m for n in names], 0) / .9
            need = np.zeros((F, C, N)); need[:, :, 2 if N > 2 else 1] = reach(('toeL', 'toeR', 'footL', 'footR'), .085); need[:, :, 1] = reach(('shinL', 'shinR'), .075); need[:, ~bell] = -9
        # The shoulders of a poncho hang: they take only part of the turn of the arm, or a raised arm lifts them like horns.
        HG = GG[:, pr].copy(); arm_ = [i for i, k in enumerate(pr) if k in (ID['armL'], ID['armR'])]
        for i in arm_: HG[:, i] = blend(GG[:, ID['chest']], GG[:, pr[i]], np.full(F, .35))
        goal = PP[:, pr][:, :, None] + np.einsum('fcij,cnj->fcni', HG, rest - s.pos[pr][:, None]); x = goal[0].copy(); v = np.zeros_like(x); out = np.zeros((F, C, N, 3)); w0 = 2 * np.pi / (F / 30) if loop else 2 * np.pi
        kk = np.arange(N)[None, :]; drag = (np.where(flag, 7., 6.)[:, None] * (.6 + .4 * kk) * sw[:, None])[..., None]; grav = np.zeros((C, 1, 3)); grav[:, 0, 1] = -9.81 * np.where(flag, .55, 1); hold = st * 900 + np.where(flag, 0, 38)[:, None, None]; share = np.where(flag, 1., .35)[:, None, None]; pre = int(np.ceil(150 / F)) * F if loop else 45; cone = np.cos(np.radians(np.array([min(ex(c).get('cone', 48), 55 if s.par[c[0]] in (ID['armL'], ID['armR']) else 32 if ex(c)['chain'][:3] == 'pon' else 180) for c in ch])))[:, None]; free = np.where(flag, True, False)[:, None]
        top_ = np.where(flag, 12., 5.)[:, None, None]  # wool does not whip
        for fr in range(-pre, F):
            f, g_ = (fr % F, (fr + 1) % F) if loop else (max(fr, 0), min(max(fr + 1, 0), F - 1)); tt = (fr % F if loop else fr) / 30
            if fr >= 0: out[f] = x
            for q in range(sub):
                u = (q + 1) / sub; tq = tt + u / 30; gust = 1 + .5 * np.sin(w0 * tq * 2 + ph[:, 0]) + .35 * np.sin(w0 * tq * 5 + ph[:, 1]); air = np.stack([-.75 * wind * gust + .35 * wind * np.sin(w0 * tq + ph[:, 2]) + np.where(flag, .55 * wind * np.sin(w0 * tq * 7 + ph[:, 3]), 0), .05 * wind * gust, -speed - .45 * wind * gust], 1)[:, None]
                old = x.copy(); gl = goal[f] * (1 - u) + goal[g_] * u; v = v + (grav - drag * (v - air * share) + (gl - x) * hold) * dt; x = x + v * dt; x[:, 0] = gl[:, 0]; pa = CP[f, ca] * (1 - u) + CP[g_, ca] * u; pb = CP[f, cb] * (1 - u) + CP[g_, cb] * u
                for it in range(2):
                    if bell.any():
                        nd = need[f] * (1 - u) + need[g_] * u; hc = hz[f] * (1 - u) + hz[g_] * u; out_ = np.maximum(nd - np.einsum('cnj,cj->cn', x - hc, dirs), 0); out_[:, 0] = 0; x = x + dirs[:, None] * out_[..., None] * .8
                    d, near = seg(x, pa, pb); push = np.maximum(lim - d, 0); push[:, 0] = 0; x = x + ((x[:, :, None] - near) / np.maximum(d, 1e-6)[..., None] * push[..., None]).sum(2) / np.maximum((push > 0).sum(2), 1)[..., None]; x[:, 1:, 1] = np.maximum(x[:, 1:, 1], floor)
                    for k in range(1, N): 
                        dd = x[:, k] - x[:, k - 1]; dd = dd / np.maximum(np.linalg.norm(dd, axis=1, keepdims=True), 1e-9); rd = gl[:, k] - gl[:, k - 1]; rd = rd / np.maximum(np.linalg.norm(rd, axis=1, keepdims=True), 1e-9); down = np.where(rd[:, 1:2] > -.5, rd * .5 + [0, -.7, 0], rd); down = down / np.linalg.norm(down, axis=1, keepdims=True); co = (dd * down).sum(1, keepdims=True); side = dd - down * co; side = side / np.maximum(np.linalg.norm(side, axis=1, keepdims=True), 1e-9)
                        dd = np.where((co < cone) & ~free, down * cone + side * np.sqrt(1 - cone ** 2), dd); x[:, k] = x[:, k - 1] + dd * ln[:, k - 1:k]
                v = np.clip((x - old) / dt, -top_, top_); v[:, 0] = 0
        cl = ~flag; out[:, cl] = soften(out[:, cl], 2, loop)  # heavy wool: no trembling from one frame to the next
        for i, c in enumerate(ch):
            for f in range(F):
                R = GG[f, pr[i]]
                for k, j in enumerate(c): R = between(R @ (rest[i, k + 1] - rest[i, k]), out[f, i, k + 1] - out[f, i, k]) @ R; GG[f, j] = R; PP[f, j] = out[f, i, k]
        return GG, PP
    def weapon(s, G):
        """Global rotation of the weapon bone: it follows the hand unless a pose has set its axis."""
        return s.W if getattr(s, 'W', None) is not None and len(s.W) == len(G) else G[:, ID['handR']].copy()
    def clip(s, G, hips, loop, extras=None, speed=0., wind=.6, settle=0):
        GG, PP = s.cloth(G, hips, loop, speed, wind); F = len(G); L = np.zeros((F, len(s.names), 4))
        for j in range(len(s.names)): L[:, j] = _cont(quat(GG[:, j] if s.par[j] < 0 else np.swapaxes(GG[:, s.par[j]], 1, 2) @ GG[:, j]))
        mv = hips.copy()
        if settle:  # everything eases into the last frame, cloth included
            w = ss(F - settle, F - 3, np.arange(F)); L = np.stack([_cont(L[:, j]) for j in range(L.shape[1])], 1); L = L + (L[-1:] - L) * w[:, None, None]; L /= np.linalg.norm(L, axis=2, keepdims=True)
        if loop: L = np.concatenate([L, L[:1]]); mv = np.concatenate([mv, mv[:1]])
        move = {0: mv}
        if getattr(s, 'Wp', None) is not None: i = s.names.index('arma'); h = s.par[i]; move[i] = np.einsum('fji,fj->fi', GG[:, h], PP[:, i] - PP[:, h]); move[i] = np.concatenate([move[i], move[i][:1]]) if loop else move[i]
        s.W = s.Wp = None; return dict(rot=L, move=move, extras=extras or {})
def _cont(q):
    q = q.copy()
    for f in range(1, len(q)):
        if q[f] @ q[f - 1] < 0: q[f] *= -1
    return q
def _mean(R): return mat(_cont(quat(R)).mean(0))

# ---- keyed poses
BASE = dict(hips=(0, 0, 0), turn=(0, 0, 0), spine=(0, 0, 0), head=(0, 0, 0), clavR=(0, 0), clavL=(0, 0), footL=(.115, .06, 12, 0, 0), footR=(-.115, -.06, -14, 0, 0), grip=(-.27, 1.0, .2), aim=(0, 88), along=.4, left=(.3, .84, .08), two=0., poleR=(-.7, -.6, -.6), poleL=(.7, -.6, -.6), rollR=0, rollL=0, slide=0., loose=0., right=(-.2, 1., .2), top=0., spin=0.)
def curve(keys, F, fps=30, ease=None):
    """Keys [(seconds, {channel: value})] to per-frame channels. Monotone cubic: no overshoot unless keyed."""
    ch = {}; t = np.array([k[0] for k in keys], float); keys = [(a, {k: v for k, v in d.items() if k != 'none'}) for a, d in keys]; cur = {k: np.atleast_1d(np.array(v, float)) for k, v in BASE.items()}; rows = {k: [] for k in cur}
    for _, d in keys:
        for k, v in d.items(): cur[k] = np.atleast_1d(np.array(v, float))
        for k in cur: rows[k].append(cur[k])
    x = np.arange(F) / fps
    for k, r in rows.items():
        y = np.array(r); h = np.diff(t)[:, None]; s = np.diff(y, axis=0) / h; m = np.zeros_like(y)
        if len(t) > 2: a, b = s[:-1], s[1:]; w1, w2 = 2 * h[1:] + h[:-1], h[1:] + 2 * h[:-1]; ok = a * b > 0; m[1:-1] = np.where(ok, (w1 + w2) / (w1 / np.where(ok, a, 1) + w2 / np.where(ok, b, 1)), 0)
        i = np.clip(np.searchsorted(t, x, 'right') - 1, 0, len(t) - 2); u = np.clip((x - t[i]) / (t[i + 1] - t[i]), 0, 1)[:, None]; H = h[i]; ch[k] = (2 * u ** 3 - 3 * u ** 2 + 1) * y[i] + (u ** 3 - 2 * u ** 2 + u) * H * m[i] + (-2 * u ** 3 + 3 * u ** 2) * y[i + 1] + (u ** 3 - u ** 2) * H * m[i + 1]
    return ch
def ypr(v): y, p, r = np.radians(v); return ry(y) @ rx(p) @ rz(r)
def act(s, c, base=None, feet=True, sway=None):
    """Solves keyed channels into G and hips. base: optional (G, hips) whose trunk is kept underneath."""
    F = len(c['hips']); G = np.zeros((F, 22, 3, 3)); hips = np.zeros((F, 3)); foot, ank, toe = {S: np.zeros((F, 3, 3)) for S in 'LR'}, {S: np.zeros((F, 3)) for S in 'LR'}, {S: np.zeros((F, 3, 3)) for S in 'LR'}; two = c['two'][:, 0]; W = np.zeros((F, 3, 3)); armed = s.arma is not None
    for f in range(F):
        H = ypr(c['turn'][f]); sp = c['spine'][f]; B = base[0][f] if base else None; hips[f] = np.array([0, s.hy, 0]) + c['hips'][f] + (base[1][f] - [0, s.hy, 0] if base else 0); g = G[f]; g[:] = np.eye(3)
        for b, k in (('hips', 0), ('spine1', .25), ('spine2', .55), ('chest', 1)): g[ID[b]] = H @ ypr(sp * k) @ (B[ID[b]] if base else np.eye(3))
        hd = ypr(c['head'][f]) @ (B[ID['head']] if base else np.eye(3)); g[ID['head']] = hd; g[ID['neck']] = blend(g[ID['chest']][None], hd[None], np.array([.5]))[0]
        for S, q in (('L', 1), ('R', -1)):
            up, fw = np.radians(c['clav' + S][f]); g[ID['clav' + S]] = g[ID['chest']] @ ry(-q * fw) @ rz(q * up); x, z, yaw, lift, pitch = c['foot' + S][f]; R = ry(np.radians(yaw)); a0 = s.J[ID['foot' + S]]; pt = np.radians(pitch); Rf = R @ rx(pt); pv = s.ball[S] if pt > 0 else s.heel[S]; ank[S][f] = np.array([x, lift, z]) + R @ ((pv - a0) * [1, 0, 1]) - Rf @ (pv - a0); foot[S][f] = Rf; toe[S][f] = R @ rx(min(pt, 0) if lift < .01 else pt * .6)
        for S in 'LR':
            for b in ('thigh', 'shin', 'foot', 'toe'): g[ID[b + S]] = H
    if feet: G, hips = s.legs(G, hips, foot, ank, toe, lower=not s.mounted)
    P = s.fk(G, hips); Wp = np.zeros((F, 3)); slide, loose = c['slide'][:, 0], c['loose'][:, 0]; go = s.tip['gripR'] - s.J[ID['handR']]
    for f in range(F):
        y, p = np.radians(c['aim'][f]); ax = np.array([np.sin(y) * np.cos(p), np.sin(p), np.cos(y) * np.cos(p)]); gr = c['grip'][f]; chest = G[f, ID['chest']]
        if armed:
            RH = s.hand(G, f, P[f], 'R', gr, ax, chest @ c['poleR'][f], np.radians(c['rollR'][f, 0])); W[f] = between(RH @ s.tip['axisR'], ax) @ RH; at = s.fk(G[f:f + 1], hips[f:f + 1])[0, ID['handR']] + RH @ go if loose[f] < .01 else gr; gr = Wp[f] = at - ax * slide[f]; t_ = c['top'][f, 0]
            if t_ > .01: xa = W[f] @ s.knuckle; want = np.array([-np.sin(p) * np.sin(y), np.cos(p), -np.sin(p) * np.cos(y)]); W[f] = between(xa, unit(xa * (1 - t_) + unit(want) * t_)) @ W[f]
            if c['spin'][f, 0]: W[f] = rot(ax, np.radians(c['spin'][f, 0])) @ W[f]  # the other side of the tool ahead
            if loose[f] > .01: s.free(G, f, P[f], 'R', at * (1 - loose[f]) + c['right'][f] * loose[f] - G[f, ID['foreR']] @ go * 0, chest @ c['poleR'][f])
        else: s.free(G, f, P[f], 'R', gr, chest @ c['poleR'][f])
        k = two[f]; fr = c['left'][f]
        if k > .5 and armed: s.hand(G, f, P[f], 'L', gr + ax * c['along'][f, 0] if k >= 1 else fr * (1 - k) + k * (gr + ax * c['along'][f, 0]), ax, chest @ c['poleL'][f], np.radians(c['rollL'][f, 0]))
        elif k > 0 and armed: s.free(G, f, P[f], 'L', fr * (1 - k) + k * (gr + ax * c['along'][f, 0]), chest @ c['poleL'][f])
        else: s.free(G, f, P[f], 'L', fr, chest @ c['poleL'][f])
    s.W = W if armed else None; s.Wp = Wp if armed and (np.abs(slide).max() > .001 or loose.max() > .001) else None; return G, hips

def cycle(keys, seconds, fps=30):
    """Periodic keys: solved over three turns so that the loop has no seam."""
    F = int(round(seconds * fps)); k = [(t + n * seconds, d) for n in range(3) for t, d in keys]; c = curve(k, 3 * F); return {a: v[F:2 * F] for a, v in c.items()}
