# Movements of each figure: python -I mover.py <work> <captures> <figure> [clip,clip]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import json
import numpy as np
from rig import *
W, CMU, NAME = sys.argv[1:4]; ONLY = sys.argv[4].split(',') if len(sys.argv) > 4 else None; s = Rig(f'{W}/{NAME}.npz'); take = lambda n: f'{CMU}/{n}.bvh'

def lift_head(G, a=11, k=.5):
    """Raises the gaze (the camera looks from above) and steadies the head."""
    h = ID['head']; G[:, h] = blend(np.tile(rx(-np.radians(a)), (len(G), 1, 1)), rx(-np.radians(a)) @ G[:, h], np.full(len(G), k)); G[:, ID['neck']] = blend(G[:, ID['chest']], G[:, h], np.full(len(G), .5))
def lean(g, a, twist=1.):
    """Throws the trunk forward from the waist and opens the turn of the shoulders against the hips."""
    G = g['G']; hip = np.arctan2(G[:, 0, 0, 2], G[:, 0, 2, 2])
    for b, k in (('spine1', .3), ('spine2', .65), ('chest', 1), ('neck', .8), ('head', .35), ('clavL', 1), ('clavR', 1)):
        i = ID[b]; y = np.arctan2(G[:, i, 0, 2], G[:, i, 2, 2]) - hip; G[:, i] = np.stack([ry((twist - 1) * k * u) @ rx(np.radians(a * k)) for u in np.unwrap(y)]) @ G[:, i]
    return g
def bound(g, up):
    """The spring of a run: the body rises between one step and the next, and the feet that are in the air with it."""
    F = len(g['G']); low = s.fk(g['G'], g['hips']); low = np.minimum(low[:, ID['toeL'], 1], low[:, ID['toeR'], 1]); air = soften(ss(.0, .06, low - low.min()), 1, True); g['hips'][:, 1] += up * air; return g
def carry(g, grip, aim, two=0, along=.4, sway=1., pole=(-.7, -.6, -.6), swing=None):
    """Puts the weapon in the hands of a gait. The left arm keeps the swing of the capture when free."""
    G, hips = g['G'], g['hips']; F = len(G); lift_head(G); P = s.fk(G, hips); W_ = np.zeros((F, 3, 3)); t = np.arange(F) / F * 2 * np.pi
    for f in range(F):
        ch = G[f, ID['chest']]; y, p = np.radians(np.array(aim) + sway * np.array([2.5 * np.sin(t[f] + .6), 1.8 * np.sin(2 * t[f] + .8)])); ax = np.array([np.sin(y) * np.cos(p), np.sin(p), np.cos(y) * np.cos(p)]); c0 = P[f, ID['chest']]; gr = np.array(grip) + [0, c0[1] - s.J[ID['chest']][1], 0] + (ch @ np.array([-.2, .1, .1]) - np.array([-.2, .1, .1])) * .8 + sway * np.array([0, .008 * np.sin(2 * t[f] + 1.2), .018 * np.sin(t[f] + .4)])
        R = s.hand(G, f, P[f], 'R', gr, ax, ch @ np.array(pole)); W_[f] = between(R @ s.tip['axisR'], ax) @ R
        if two: s.hand(G, f, P[f], 'L', gr + ax * along, ax, ch @ np.array([.8, -.6, -.3]))
    s.W = W_; return G, hips
def idle(path, a, F, chan, still=.5):
    """Standing loop: the trunk and head of a capture over planted feet, closed with a long cross-fade."""
    t = Take(take(path), s.J, s.tips); x = 24; g, h = t.G[a:a + F + x], t.hips[a:a + F + x]; m = _mean_yaw(g[:, 0]); g = ry(-m) @ g; h = h @ ry(-m).T; w = ss(0, 1, np.arange(x) / x); g2 = g[:F].copy(); g2[:x] = blend(g[F:F + x], g[:x], np.repeat(w[:, None], 22, 1)); h2 = h[:F].copy(); h2[:x] = h[F:F + x] * (1 - w[:, None]) + h[:x] * w[:, None]; h2 = soften(h2, 3, True); g2 = mat(soften(np.stack([_c(quat(g2[:, j])) for j in range(22)], 1), 2, True)); h2 = h2 - h2.mean(0); h2 = h2 * np.minimum(1, np.array([.05, .012, .026]) / np.maximum(np.abs(h2).max(0), 1e-6)) + [0, s.hy - .014, 0]
    k = ID['head']; z = g2[:, k, :, 2]; look = soften(np.unwrap(np.arctan2(z[:, 0], z[:, 2])), 6, True); look = np.clip((look - np.median(look)) * 1.35, -.8, .8); nod = soften(np.arcsin(np.clip(-z[:, 1], -1, 1)), 4, True); nod = np.clip(nod - np.median(nod), -.1, .13) - .14
    for j in range(22): mn = mat(_c(quat(g2[:, j])).mean(0)); I = np.tile(np.eye(3), (F, 1, 1)); g2[:, j] = blend(I, mn.T @ g2[:, j], np.full(F, min(1, still * (1.6 if j < 4 else 1.3)))) if j != k else np.stack([ry(a) @ rx(b) for a, b in zip(look, nod)])
    ph = np.arange(F) / F * 2 * np.pi * max(1, round(F / 100)); br = np.sin(ph)
    for f in range(F): g2[f, ID['chest']] = g2[f, ID['chest']] @ rx(-.034 * br[f]); g2[f, ID['spine2']] = g2[f, ID['spine2']] @ rx(-.01 * br[f])
    c = curve([(0, chan), (1, {})], F); c['clavL'][:, 0] += 2.6 * br; c['clavR'][:, 0] += 2.6 * br; return act(s, c, (g2, h2))
def _c(q):
    q = q.copy()
    for f in range(1, len(q)):
        if q[f] @ q[f - 1] < 0: q[f] *= -1
    return q
def _mean_yaw(R): z = R[..., :, 2].reshape(-1, 3).mean(0); return np.arctan2(z[0], z[2])
def play(keys, seconds): return act(s, curve(keys, int(round(seconds * 30)) + 1))
def stance(keys, seconds, **k):
    """Waiting for the next blow: knees bent, the weight going from one foot to the other and the weapon looking for a gap."""
    return s.clip(*act(s, cycle(keys, seconds)), True, wind=.3, **k)
def once(gh, **k): return s.clip(*gh, False, **k)
def loop(gh, g=None, **k):
    if g is None: return s.clip(*gh, True, **k)
    n = len(gh[0]); return s.clip(*gh, True, extras={'stride': round(g['stride'], 4)}, speed=g['stride'] / (n / 30), **k)

LANCE = dict(grip=(-.3, .94, .2), aim=(20, 87), left=(.27, .87, .05), poleL=(.8, -.4, -.7), footR=(-.13, -.05, -18, 0, 0), footL=(.12, .05, 14, 0, 0))
def lancero():
    yield 'idle', lambda: loop(idle('137_28', 60, 108, LANCE))
    def walk(): g = lean(s.gait(take('02_01'), 34, 1.24, calm=1.15), 6, 1.6); return loop(carry(g, (-.27, 1.03, .23), (-30, 82), sway=2.6), g, wind=.3)
    yield 'walk', walk
    def run(): g = bound(lean(s.gait(take('35_17'), 20, 2.0, calm=1., crouch=.04), 15, 1.5), .035); return loop(carry(g, (-.21, .95, .05), (6, 14), 1, .4, sway=3.4, pole=(-.45, -.8, -.45)), g, wind=.35)
    yield 'run', run
    guard = dict(hips=(0, -.045, -.02), turn=(-28, 2, 0), spine=(-6, 5, 0), head=(0, 2, 0), footL=(.1, .24, 4, 0, 0), footR=(-.13, -.24, -48, 0, 0), grip=(-.2, .97, .05), aim=(6, 21), two=1, along=.4, clavR=(0, -4), poleR=(-.45, -.8, -.45))
    def waiting(): return stance([(0, guard), (.4, dict(guard, hips=(-.02, -.08, -.06), turn=(-34, 2, 1), spine=(-9, 4, 0), grip=(-.21, .96, -.0), aim=(9, 23))), (.85, dict(guard, hips=(.015, -.06, .04), turn=(-22, 4, -1), spine=(-1, 7, 0), head=(-3, 2, 0), grip=(-.18, 1.0, .1), aim=(2, 17))), (1.25, dict(guard, hips=(0, -.075, .0), grip=(-.2, .95, .03), aim=(-2, 20)))], 1.6)
    yield 'guard', waiting
    def brace():
        # One knee down and the butt against the ground: a hedge for the horses.
        b = dict(guard, hips=(-.01, -.45, -.0), turn=(-32, 4, 0), spine=(-6, 14, 0), head=(6, -4, 0), grip=(-.24, .66, -.02), aim=(4, 40), two=1, along=.44, footL=(.1, .34, 4, 0, 0), footR=(-.13, -.24, -44, 0, 62))
        return stance([(0, b), (.5, dict(b, hips=(-.01, -.46, -.02), spine=(-7, 17, 0), head=(12, -4, 0), grip=(-.24, .645, -.03), aim=(6, 41))), (1.1, dict(b, hips=(-.005, -.445, .015), spine=(-5, 12, 0), head=(-4, -4, 0), aim=(1, 38)))], 1.6)
    yield 'brace', brace
    def attack():
        # The whole body goes back over the rear leg, and the lance leaves with the hips, not with the arms.
        wind = dict(guard, hips=(-.03, -.22, -.21), turn=(-60, -2, 3), spine=(-28, 4, 3), head=(24, 6, 0), grip=(-.27, .98, -.3), aim=(9, 5), along=.52, footL=(.1, .17, 4, .09, -16), clavR=(5, -20), clavL=(2, 12))
        hit = dict(guard, hips=(.02, -.31, .4), turn=(20, 24, 0), spine=(32, 30, 0), head=(-20, -20, 0), grip=(-.06, .96, .74), aim=(2, 4), along=.2, footL=(.1, .78, 3, 0, 0), footR=(-.13, -.16, -34, 0, 48), clavR=(5, 26), clavL=(0, -8))
        push = dict(hit, hips=(.02, -.345, .45), spine=(35, 33, 0), grip=(-.06, .93, .79)); tug = dict(guard, hips=(-.02, -.18, .1), turn=(-26, 2, 3), spine=(-16, 0, 3), footL=(.1, .5, 4, .05, -8), grip=(-.25, 1.06, -.12), aim=(5, 11), along=.46, clavR=(8, -12))
        return once(play([(0, guard), (.2, wind), (.255, dict(wind, hips=(-.02, -.23, -.17))), (.35, hit), (.43, push), (.62, dict(push, hips=(.02, -.335, .44))), (.82, tug), (1.12, guard)], 1.12), wind=.2)
    yield 'attack', attack
    def attack2():
        # Over the shoulder and down, behind the guard of the other.
        up = dict(guard, hips=(-.02, -.05, -.12), turn=(-50, -3, 0), spine=(-20, -8, -3), head=(14, 8, 0), grip=(-.3, 1.52, -.1), aim=(10, -8), along=.48, footL=(.1, .2, 4, .07, -10), clavR=(20, -8), clavL=(14, 6), poleR=(-1, -.1, -.4), poleL=(.8, -.3, .1))
        hit = dict(up, hips=(.01, -.29, .36), turn=(10, 16, 0), spine=(22, 26, 2), head=(-10, -4, 0), grip=(-.12, 1.2, .58), aim=(2, -27), along=.24, footL=(.1, .72, 3, 0, 0), footR=(-.13, -.18, -36, 0, 46), clavR=(8, 20), clavL=(2, 0))
        push = dict(hit, hips=(.01, -.32, .39), spine=(23, 29, 2), grip=(-.12, 1.14, .61), aim=(2, -29)); tug = dict(guard, hips=(-.01, -.12, .05), turn=(-24, 4, 0), spine=(-12, 0, 0), grip=(-.27, 1.32, -.02), aim=(6, -4), along=.44, footL=(.1, .46, 4, 0, -4), clavR=(12, -4))
        return once(play([(0, guard), (.21, up), (.35, hit), (.43, push), (.6, dict(push, hips=(.01, -.31, .38))), (.82, tug), (1.12, guard)], 1.12), wind=.2)
    yield 'attack2', attack2
    def hurt():
        # Knocked back onto the rear leg: the chest goes first, the head later, and a step to find the ground again.
        r = dict(guard, hips=(-.05, -.13, -.17), turn=(-50, -8, 6), spine=(-24, -14, 7), head=(-10, 10, 8), grip=(-.29, 1.04, -.12), aim=(-4, 18), footL=(.1, .2, 6, .05, -12), clavL=(10, -10), clavR=(8, -6))
        return once(play([(0, guard), (.08, r), (.19, dict(r, hips=(-.04, -.2, -.13), spine=(-16, 16, 4), head=(-4, 22, 4), footL=(.1, .22, 5, 0, 0))), (.35, guard)], .35), wind=.15)
    yield 'hurt', hurt
    def cheer(): up = dict(LANCE, grip=(-.3, 1.62, .12), aim=(0, 86), hips=(0, .0, 0), spine=(0, -8, 0), head=(0, -14, 0), clavR=(16, 0), poleR=(-1, -.2, -.1), left=(.36, 1.12, .24)); lo = dict(up, grip=(-.31, 1.36, .16), hips=(0, -.045, 0), spine=(0, 2, 0), head=(0, -4, 0), clavR=(6, 0), left=(.34, 1.0, .26)); return once(play([(0, LANCE), (.28, lo), (.5, up), (.74, lo), (.96, up), (1.5, LANCE)], 1.5))
    yield 'cheer', cheer
    def die():
        # The blow doubles the body over, a knee gives way, and only then does the weight carry the trunk down.
        blow = dict(guard, hips=(-.02, -.12, -.13), turn=(-40, 6, 3), spine=(-14, 26, 4), head=(-8, 6, 6), grip=(-.25, 1.0, -.08), aim=(4, 14), clavL=(8, 8), clavR=(8, 6))
        sink = dict(blow, hips=(-.02, -.26, -.03), turn=(-36, 10, -2), spine=(-10, 30, -3), head=(-4, 26, -6), two=0, left=(-.02, .86, .2), grip=(-.33, .88, .14), aim=(14, 50), footR=(-.13, -.24, -46, 0, 30))
        knee = dict(sink, hips=(-.02, -.45, .07), turn=(-34, 6, -3), spine=(-8, 22, -4), head=(-2, 34, -8), left=(0, .62, .26), grip=(-.34, .92, .27), aim=(10, 80), footR=(-.13, -.24, -44, 0, 62))
        sag = dict(knee, hips=(-.03, -.48, .06), turn=(-34, 10, -4), spine=(-8, 34, -6), head=(0, 44, -8), left=(.01, .55, .27), grip=(-.34, .9, .28), aim=(12, 78))
        reel = dict(knee, hips=(-.06, -.46, .08), turn=(-38, 2, 6), spine=(-12, 12, 8), head=(-10, 18, 16), left=(.0, .62, .27), grip=(-.4, .9, .3), aim=(2, 76))
        tip = dict(reel, hips=(-.14, -.52, .14), turn=(-44, 26, 10), spine=(-14, 22, 10), head=(-16, 30, 16), left=(-.1, .5, .42), grip=(-.36, .6, .42), aim=(30, 48), loose=.6, right=(-.52, .5, .42), footL=(.16, .2, 8, 0, 14))
        down = dict(tip, hips=(-.34, -.785, .3), turn=(-50, 84, 14), spine=(-6, 4, 12), head=(-66, 78, 10), left=(-.38, .05, 1.0), right=(-1.12, .05, .62), loose=1, grip=(.02, .03, .62), aim=(38, 0), footR=(.27, -.35, -50, 0, 104), footL=(.42, -.19, -46, 0, 104), poleL=(.8, .2, .2), poleR=(-.8, .2, .2), clavL=(6, 0), clavR=(6, 0))
        hop = dict(down, hips=(-.35, -.765, .31), turn=(-50, 82, 12), spine=(-6, -2, 10))
        return once(crumple([(0, guard), (.08, blow), (.23, sink), (.37, knee), (.46, sag), (.64, reel), (.8, tip), (1.0, down), (1.07, hop), (1.18, down), (1.6, down)], 1.6), wind=.1, settle=10)
    yield 'die', die
RADIUS = dict(hips=.1, chest=.12, head=.09, spine1=.1, neck=.07, handL=.03, handR=.03, foreL=.045, foreR=.045, shinL=.06, shinR=.06, footL=.045, footR=.045)
def fall(start, hit, a=20, b=62, speed=1.12, seconds=1.9, yaw=0, side=1, take_='90_18', k=7):
    """Struck, the body gives way: a keyed recoil runs into a captured collapse, and the weapon drops on its own."""
    F = int(seconds * 30) + 1; G, H = act(s, curve([(0, start), (.13, hit), (.34, dict(hit, hips=np.array(hit['hips']) + [0, -.05 if not s.mounted else 0, -.05]))], 14)); W0 = s.W; s.W = s.Wp = None; t = Take(take(take_), s.J, s.tips); q = ry(np.radians(yaw) - _mean_yaw(t.G[a:a + 4, 0])); g, h = q @ t.G, t.hips @ q.T
    x = a + np.minimum(np.arange(F - 5) * speed, b - a); g, h = resample(g, x), resample(h, x); h = h - h[0] * [1, 0, 1] + H[5] * [1, 0, 1]; out, hp = np.zeros((F, 22, 3, 3)), np.zeros((F, 3)); w = ss(5, 5 + k, np.arange(F)); n = min(14, F)
    for f in range(F): j = min(f, 13); i = max(f - 5, 0); out[f] = blend(G[j], g[i], np.full(22, w[f])); hp[f] = H[j] * (1 - w[f]) + h[i] * w[f]
    out = mat(soften(np.stack([_c(quat(out[:, j])) for j in range(22)], 1), 1)); P = s.fk(out, hp); up = np.max([RADIUS[b] - P[:, ID[b], 1] for b in RADIUS], 0); hp[:, 1] += np.maximum(soften(up, 2), 0) if (up > 0).any() else 0; late = P[:, 0, 1] < .5; hp[late, 1] -= np.clip(P[late, 0, 1] - np.maximum(up[late], 0) * 0 - .115, 0, 0)
    P = s.fk(out, hp)  # arms go limp: hands and elbows end on the ground
    for S, q in (('L', 1), ('R', -1)):
        for f in range(F):
            k2 = ss(.75, .25, P[f, 0, 1]) * ss(12, 26, f)
            if k2 > 0: hd = P[f, ID['hand' + S]]; sh = P[f, ID['arm' + S]]; e = P[f, ID['fore' + S]]; tg = np.array([hd[0], .045, hd[2]]); d = tg - sh; d[1] = 0; tg = sh * [1, 0, 1] + unit(d) * max(np.linalg.norm(d), .3) + [0, .045, 0]; keep = out[f, ID['hand' + S]]; s.reach(out, f, sh, 'arm' + S, 'fore' + S, 'hand' + S, hd * (1 - k2) + tg * k2, unit(e - (sh + hd) / 2) * (1 - k2) + k2 * np.array([0, .12, 0]) + k2 * unit(np.cross([0, 1, 0], d)) * .9 * q); out[f, ID['hand' + S]] = blend(keep[None], out[f, ID['fore' + S]][None], np.array([k2]))[0]
    if s.arma is not None:
        rel = 9; P = s.fk(out, hp); hand = out[:, ID['handR']]; off = s.pos[s.names.index('arma')] - s.J[ID['handR']]; Wp = P[:, ID['handR']] + np.einsum('fij,j->fi', hand, off); W_ = np.zeros((F, 3, 3)); loc = hand[rel].T @ (blend(W0[5][None], W0[13][None], np.array([.5]))[0]) if W0 is not None else np.eye(3)
        for f in range(F): W_[f] = W0[min(f, 13)] if f <= rel else W_[f - 1]
        ax0 = W_[rel] @ s.tip['axisR']; p0 = Wp[rel]; v0 = (Wp[rel] - Wp[rel - 2]) * 15; end = unit(np.array([side * .75, 0, .75])); T = np.sqrt(2 * max(p0[1] - .03, .01) / 9.81) * 1.15
        for f in range(rel + 1, F):
            tm = (f - rel) / 30; u = min(tm / T, 1); yb = .025 + (abs(np.sin(np.clip((tm - T) / .22, 0, 1) * np.pi)) * .035 if tm > T else 0); Wp[f] = [p0[0] + v0[0] * .5 * min(tm, T), max(p0[1] - (p0[1] - .025) * u * u, yb) if u < 1 else yb, p0[2] + v0[2] * .5 * min(tm, T)]; a2 = unit(ax0 * (1 - u ** 1.4) + end * u ** 1.4 + 1e-6); W_[f] = between(ax0, a2) @ W_[rel]
        s.W, s.Wp = W_, Wp
    return out, hp
def crumple(keys, seconds):
    """A keyed fall: the knees give way, one reaches the ground and the trunk follows it. Nothing goes through the ground."""
    F = int(seconds * 30) + 1; G, H = act(s, curve(keys, F)); P = s.fk(G, H); trunk = [b for b in RADIUS if not b.startswith(('shin', 'foot'))]
    H[:, 1] += np.maximum(np.max([RADIUS[b] - P[:, ID[b], 1] for b in trunk], 0), 0); P = s.fk(G, H)
    # Lying down, a knee that would go under the ground stretches the leg instead of holding up the whole body.
    for S in 'LR':
        A, B, C = 'thigh' + S, 'shin' + S, 'foot' + S; L = np.linalg.norm(s.d(A, B)) + np.linalg.norm(s.d(B, C)); w = ss(.5, .22, P[:, 0, 1])
        for f in range(F):
            low = RADIUS['shinL'] - P[f, ID[B], 1]
            if w[f] <= 0 or low <= 0: continue
            r, a = P[f, ID[A]], P[f, ID[C]]; d = (a - r) * [1, 0, 1]; n = np.linalg.norm(d); y = max(a[1], .07); full = np.sqrt(max((L * .998) ** 2 - (r[1] - y) ** 2, 0)); lo, hi = n, full; pole = P[f, ID[B]] - (r + a) / 2; keep = [G[f, ID[b + S]].copy() for b in ('foot', 'toe')]
            for _ in range(12):
                m = (lo + hi) / 2; k, _e = s.reach(G, f, r, A, B, C, r * [1, 0, 1] + unit(d) * m + [0, y, 0], pole)
                if k[1] < RADIUS['shinL']: lo = m
                else: hi = m
            s.reach(G, f, r, A, B, C, r * [1, 0, 1] + unit(d) * (n + (hi - n) * w[f]) + [0, y, 0], pole); G[f, ID[C]], G[f, ID['toe' + S]] = keep
    P = s.fk(G, H); lift = np.maximum(np.max([RADIUS[b] * .7 - P[:, ID[b], 1] for b in RADIUS], 0), 0); H[:, 1] += lift; return G, H
def raw(n, a=0, b=None): t = Take(take(n), s.J, s.tips, a, b); h = t.hips * [1, 1, 1]; h = h - [h[0, 0], 0, h[0, 2]]; q = ry(-_mean_yaw(t.G[:1, 0])); low = s.fk(t.G, h)[:, :, 1].min(); return once((q @ t.G, h @ q.T - [0, low - .03, 0]))
MUSKET = dict(grip=(-.27, .93, .13), aim=(-10, 87), slide=.575, left=(.25, .86, .04), poleL=(.8, -.4, -.7), poleR=(-.6, -.5, -.7), footR=(-.12, -.03, -20, 0, 0), footL=(.11, .04, 16, 0, 0))
AIM = dict(hips=(-.01, -.045, .0), turn=(-48, 0, 0), spine=(-8, 5, 0), head=(-5, 8, -12), footL=(.09, .2, -6, 0, 0), footR=(-.13, -.17, -66, 0, 0), grip=(-.085, 1.335, .16), aim=(1.5, 0), two=1, along=.37, clavR=(7, 4), clavL=(4, 6), poleR=(-1, -.25, -.1), poleL=(.35, -1, .1), top=1)
def fusilero():
    yield 'idle', lambda: loop(idle('111_28', 40, 114, MUSKET))
    def walk(): g = lean(s.gait(take('35_01'), 34, 1.26, calm=1.1), 2, 1.3); return loop(carry(g, (-.2, .99, .2), (183, 66), pole=(-.6, -.8, -.5), sway=1.3), g, wind=.3)
    yield 'walk', walk
    def run(): g = lean(s.gait(take('02_03'), 22, 2.0, calm=1., crouch=.04), 15, 1.4); g = bound(g, .03); return loop(carry(g, (-.17, .98, .22), (58, 38), 1, .36, sway=3., pole=(-.6, -.7, -.5)), g, wind=.3)
    yield 'run', run
    def shoot():
        kick = dict(AIM, hips=(-.02, -.07, -.08), turn=(-62, -8, 1), spine=(-22, -9, 2), head=(-8, -6, -8), grip=(-.115, 1.4, .02), aim=(-2, 15), clavR=(14, -16), clavL=(8, 0), footL=(.09, .2, -6, .02, -8)); back = dict(kick, hips=(-.015, -.075, -.05), spine=(-14, 0, 1), head=(-6, 4, -10), grip=(-.095, 1.35, .09), aim=(1, 6), footL=(.09, .2, -6, 0, 0)); return once(play([(0, AIM), (.095, dict(AIM, spine=(-8, 5.5, 0))), (.155, kick), (.27, back), (.38, dict(AIM, hips=(-.01, -.055, .015), spine=(-7, 7, 0), grip=(-.085, 1.325, .165), aim=(1.5, -2))), (.6, AIM)], .6))
    yield 'shoot', shoot
    def reload():
        # butt to the ground in front of the left foot, cartridge, bite, pour, ram twice, back to the shoulder
        stand = dict(AIM, hips=(0, -.03, -.01), turn=(-34, 2, 0), spine=(-4, 6, 0), head=(12, 16, 0), clavR=(0, 0), clavL=(2, 8), poleL=(.8, -.6, -.2), poleR=(-.9, -.6, -.4), grip=(.05, .365, .27), aim=(-20, 82), along=.62, top=0, loose=1); b = lambda **k: dict(stand, **k); mz = np.array([.0, 1.27, .3])
        return once(play([(0, AIM), (.16, dict(AIM, grip=(-.12, 1.18, .2), aim=(0, 24), top=.6, along=.45, head=(0, 8, -4))), (.36, b(grip=(.0, .62, .25), aim=(-12, 66), loose=.75, right=(-.2, 1.0, .05), along=.55)), (.5, b(right=(-.2, .92, -.1), head=(-6, 14, 0))), (.62, b(right=(-.21, .9, -.13), head=(-8, 14, 0), spine=(-8, 6, 0))), (.84, b(right=(-.04, 1.47, .14), head=(4, 4, 6))), (.92, b(right=(-.05, 1.46, .15), head=(-4, 2, 8))), (1.1, b(right=mz + [-.02, .03, 0])), (1.22, b(right=mz + [-.02, .05, .0], spine=(-2, 10, 0))), (1.4, b(right=mz + [-.02, .22, .02], spine=(-8, -2, 0), head=(6, -2, 0), clavR=(10, 0))), (1.54, b(right=mz + [-.01, .0, 0], spine=(2, 13, 0), hips=(0, -.06, -.01))), (1.68, b(right=mz + [-.02, .2, .02], spine=(-7, 0, 0), head=(6, 0, 0), clavR=(10, 0))), (1.82, b(right=mz + [-.01, -.02, 0], spine=(2, 14, 0), hips=(0, -.065, -.01))), (2.0, b(right=(-.08, .95, .22), grip=(-.02, .6, .25), aim=(-12, 62), loose=.6, along=.55)), (2.12, b(loose=0, grip=(-.1, 1.0, .2), right=(-.1, 1.0, .2), aim=(-4, 38), along=.45, top=.7)), (2.4, AIM)], 2.4))
    yield 'reload', reload
    guard = dict(hips=(0, -.045, -.02), turn=(-34, 2, 0), spine=(-6, 5, 0), head=(0, 2, 0), footL=(.1, .22, 4, 0, 0), footR=(-.13, -.22, -52, 0, 0), grip=(-.19, 1.04, .02), aim=(8, 20), two=1, along=.38, clavR=(0, -4), poleR=(-.5, -.8, -.4), top=.7)
    low = dict(AIM, hips=(0, -.06, -.01), turn=(-40, 3, 0), spine=(-6, 8, 0), head=(2, 2, 0), grip=(-.16, 1.12, .1), aim=(10, 22), clavR=(2, 0), clavL=(2, 2))
    def waiting(): return stance([(0, low), (.5, dict(low, hips=(-.02, -.085, -.03), spine=(-9, 6, 0), head=(16, 0, 0), grip=(-.17, 1.1, .08), aim=(14, 25))), (1.0, dict(low, hips=(.015, -.065, .02), turn=(-36, 5, 0), head=(-12, 3, 0), grip=(-.15, 1.13, .12), aim=(4, 20)))], 1.6)
    yield 'guard', waiting
    def attack():
        # Bayonet: the butt goes back to the hip, the whole body behind the point, and he pulls it out with a step.
        wind = dict(guard, hips=(-.03, -.2, -.2), turn=(-62, -2, 3), spine=(-26, 4, 3), head=(26, 6, 0), grip=(-.24, 1.02, -.26), aim=(10, 6), footL=(.1, .16, 4, .09, -16), clavR=(6, -18), clavL=(2, 10))
        hit = dict(guard, hips=(.02, -.3, .37), turn=(18, 22, 0), spine=(30, 28, 0), head=(-18, -18, 0), grip=(-.06, 1.04, .66), aim=(3, 4), along=.3, footL=(.1, .74, 3, 0, 0), footR=(-.13, -.16, -36, 0, 48), clavR=(4, 24), clavL=(0, -6))
        push = dict(hit, hips=(.02, -.33, .42), spine=(33, 31, 0), grip=(-.06, 1.01, .7)); tug = dict(guard, hips=(-.02, -.15, .08), turn=(-34, 0, 3), spine=(-16, -2, 3), footL=(.1, .46, 4, .05, -8), grip=(-.22, 1.12, -.08), aim=(5, 16), clavR=(8, -10))
        return once(play([(0, guard), (.2, wind), (.255, dict(wind, hips=(-.02, -.21, -.16))), (.35, hit), (.43, push), (.6, dict(push, hips=(.02, -.32, .41))), (.82, tug), (1.12, guard)], 1.12))
    yield 'attack', attack
    def hurt():
        r = dict(guard, hips=(-.05, -.12, -.17), turn=(-56, -8, 6), spine=(-26, -14, 7), head=(-12, 10, 8), grip=(-.27, 1.12, -.08), aim=(-6, 32), footL=(.1, .18, 6, .05, -12), clavL=(10, -10), clavR=(8, -6))
        return once(play([(0, guard), (.08, r), (.19, dict(r, hips=(-.04, -.18, -.13), spine=(-16, 16, 4), head=(-4, 22, 4), footL=(.1, .2, 5, 0, 0))), (.35, guard)], .35))
    yield 'hurt', hurt
    def die():
        # Shot in the chest: thrown back, a step that finds no ground, he sits down on his heels and lies on his back.
        blow = dict(guard, hips=(-.02, -.07, -.15), turn=(-48, -10, 5), spine=(-20, -18, 6), head=(-8, 8, 6), grip=(-.27, 1.1, -.08), aim=(-6, 38), clavL=(12, -10), clavR=(10, -8), footL=(.1, .2, 6, .04, -10))
        reel = dict(blow, hips=(.0, -.16, -.27), turn=(-34, -8, -4), spine=(-10, -4, -6), head=(-4, 22, -10), two=0, left=(.6, 1.22, -.05), grip=(-.38, .98, -.12), aim=(-26, 62), footL=(.13, .14, 10, 0, -14), footR=(-.15, -.34, -40, 0, 16))
        sink = dict(reel, hips=(.02, -.45, -.38), turn=(-24, -6, 2), spine=(-6, 22, 2), head=(0, 34, 6), left=(.42, .7, -.1), grip=(-.42, .7, -.12), aim=(-30, 52), footR=(-.16, -.3, -34, 0, 34))
        sit = dict(sink, hips=(.02, -.72, -.46), turn=(-16, -34, 4), spine=(-4, 12, 4), head=(2, 6, 10), left=(.5, .22, -.62), grip=(-.46, .3, -.2), aim=(-10, 26), loose=.7, right=(-.5, .3, -.5), footL=(.14, .26, 12, 0, -30), footR=(-.17, -.12, -28, 0, 0))
        down = dict(sit, hips=(.02, -.785, -.47), turn=(-12, -86, 6), spine=(-2, 2, 4), head=(-10, -78, 38), left=(.66, .05, -1.12), right=(-.62, .05, -.72), loose=1, grip=(-.44, .03, -.12), aim=(8, 0), footL=(.15, .33, 16, 0, -62), poleL=(.6, .2, -.2), poleR=(-.6, .2, -.2), clavL=(8, 0), clavR=(8, 0))
        hop = dict(down, hips=(.02, -.77, -.47), turn=(-12, -82, 6), head=(-10, -68, 34))
        return once(crumple([(0, guard), (.08, blow), (.26, reel), (.48, sink), (.68, sit), (.88, down), (.95, hop), (1.06, down), (1.5, down)], 1.5), settle=9)
    yield 'die', die
    def cheer():
        up = dict(MUSKET, slide=.12, grip=(-.27, 1.66, .1), aim=(12, 80), spine=(0, -8, 0), head=(0, -14, 0), clavR=(16, 0), poleR=(-1, -.2, -.1), left=(.34, 1.1, .24)); lo = dict(up, grip=(-.3, 1.38, .16), hips=(0, -.045, 0), spine=(0, 2, 0), head=(0, -4, 0), clavR=(6, 0), left=(.33, .98, .26)); return once(play([(0, MUSKET), (.3, lo), (.52, up), (.76, lo), (.98, up), (1.55, MUSKET)], 1.55))
    yield 'cheer', cheer

HOE = dict(grip=(-.27, .97, .16), aim=(-15, 86), slide=.55, left=(.25, .85, .03), poleL=(.8, -.4, -.7), footR=(-.12, -.05, -22, 0, 0), footL=(.12, .05, 16, 0, 0))
def peon():
    yield 'idle', lambda: loop(idle('77_02', 30, 108, HOE, still=.55))
    def walk(): g = lean(s.gait(take('07_01'), 34, 1.2, calm=1.2), 4, 1.35); return loop(carry(g, (-.17, 1.1, .24), (190, 33), pole=(-.6, -.9, -.3), sway=1.9), g, wind=.4)
    yield 'walk', walk
    def run(): g = lean(s.gait(take('35_17'), 22, 1.95, calm=1.05, crouch=.035), 14, 1.5); g = bound(g, .03); return loop(carry(g, (-.3, .9, .1), (8, 2), pole=(-.6, -.6, -.7), sway=3.6), g, wind=.3)
    yield 'run', run
    def work():
        b = dict(footL=(.12, .24, 8, 0, 0), footR=(-.14, -.16, -36, 0, 0), two=1, along=-.3, clavR=(0, 6), clavL=(0, 6), poleR=(-.8, -.6, -.2), poleL=(.8, -.7, -.1), top=.6)
        up = dict(b, hips=(-.03, -.03, -.05), turn=(-24, 0, 0), spine=(-14, -8, -4), head=(8, 10, 0), grip=(-.16, 1.5, .1), aim=(188, 62), clavR=(14, 4), clavL=(12, 8)); mid = dict(b, hips=(-.01, -.06, .02), turn=(-18, 8, 0), spine=(-4, 16, 0), head=(4, 14, 0), grip=(-.12, 1.32, .42), aim=(4, 38)); hit = dict(b, hips=(.02, -.13, .02), turn=(-10, 20, 0), spine=(4, 30, 0), head=(4, 26, 0), grip=(-.07, .72, .56), aim=(2, -52), clavR=(-2, 12), clavL=(-2, 12), footR=(-.14, -.16, -34, 0, 10)); drag = dict(hit, hips=(.0, -.12, -.04), turn=(-14, 17, 0), spine=(0, 26, 0), grip=(-.1, .75, .4), aim=(2, -49)); lift = dict(b, hips=(-.02, -.07, -.05), turn=(-20, 8, 0), spine=(-6, 13, 0), head=(6, 16, 0), grip=(-.16, 1.05, .36), aim=(6, 8))
        return loop(act(s, cycle([(0, up), (.24, mid), (.42, hit), (.52, dict(hit, grip=(-.07, .71, .545))), (.76, drag), (1.0, lift)], 1.3333)))
    yield 'work', work
    def pick():
        # Against a wall of rock: the right hand slides up the handle to lift and down to strike.
        b = dict(footL=(.13, .22, 10, 0, 0), footR=(-.15, -.2, -40, 0, 0), two=1, along=-.3, clavR=(0, 6), clavL=(0, 6), poleR=(-.8, -.6, -.2), poleL=(.8, -.7, -.1), top=.6, spin=180)
        up = dict(b, hips=(-.04, -.03, -.08), turn=(-34, -2, 0), spine=(-16, -12, -5), head=(10, 6, 0), grip=(-.2, 1.5, .08), aim=(24, 122), slide=.3, clavR=(14, 4), clavL=(12, 8))
        high = dict(up, hips=(-.03, -.02, -.05), spine=(-19, -15, -5), grip=(-.19, 1.56, .06), aim=(25, 131))
        mid = dict(b, hips=(.0, -.05, .03), turn=(-16, 8, 0), spine=(-2, 10, 0), head=(6, 8, 0), grip=(-.13, 1.4, .4), aim=(14, 52), slide=.1)
        hit = dict(b, hips=(.03, -.11, .07), turn=(-2, 14, 0), spine=(10, 20, 2), head=(4, 14, 0), grip=(-.05, .98, .47), aim=(5, -13), clavR=(-2, 14), clavL=(-2, 12), footR=(-.15, -.2, -36, 0, 14))
        jolt = dict(hit, hips=(.025, -.105, .05), spine=(9, 17, 2), head=(4, 10, 0), grip=(-.055, 1.01, .445), aim=(5, -9))
        pry = dict(hit, hips=(.01, -.13, -.03), turn=(-8, 10, 0), spine=(4, 16, 0), grip=(-.07, .9, .4), aim=(6, -4), footR=(-.15, -.2, -38, 0, 4))
        lift = dict(b, hips=(-.03, -.07, -.06), turn=(-22, 4, 0), spine=(-8, 8, -2), head=(8, 10, 0), grip=(-.17, 1.12, .34), aim=(14, 38), slide=.3)
        return loop(act(s, cycle([(0, up), (.16, high), (.33, mid), (.43, hit), (.5, jolt), (.6, hit), (.86, pry), (1.2, lift)], 1.6)))
    yield 'pick', pick
    def chop():
        # Felling: the axe goes back over the right shoulder and comes across and down, low on the trunk.
        b = dict(footL=(.17, .2, 22, 0, 0), footR=(-.17, -.14, -42, 0, 0), two=1, along=-.3, clavR=(0, 6), clavL=(0, 6), poleR=(-.8, -.6, -.2), poleL=(.8, -.7, -.1), top=.6, spin=60)
        up = dict(b, hips=(-.06, -.04, -.05), turn=(-44, 0, 0), spine=(-34, -6, -4), head=(34, 8, 0), grip=(-.3, 1.36, .06), aim=(-118, 48), slide=.3, clavR=(12, 0), clavL=(8, 12))
        high = dict(up, spine=(-38, -8, -5), head=(38, 8, 0), grip=(-.31, 1.41, .03), aim=(-126, 52))
        mid = dict(b, hips=(.0, -.07, .02), turn=(-22, 6, 0), spine=(-10, 12, 0), head=(14, 12, 0), grip=(-.2, 1.2, .38), aim=(-62, 22), slide=.1)
        hit = dict(b, hips=(.03, -.13, .05), turn=(-4, 12, 0), spine=(8, 24, 2), head=(0, 14, 0), grip=(-.06, .86, .47), aim=(-7, -12), clavR=(-2, 14), clavL=(-2, 12), footR=(-.17, -.14, -38, 0, 10))
        jolt = dict(hit, hips=(.025, -.125, .04), spine=(7, 22, 2), grip=(-.065, .87, .46), aim=(-9, -11))
        free = dict(hit, hips=(.0, -.12, -.03), turn=(-12, 10, 0), spine=(0, 18, 0), grip=(-.12, .89, .4), aim=(-16, -8))
        lift = dict(b, hips=(-.04, -.07, -.05), turn=(-28, 4, 0), spine=(-16, 8, -2), head=(20, 10, 0), grip=(-.24, 1.05, .28), aim=(-58, 14), slide=.3)
        return loop(act(s, cycle([(0, up), (.14, high), (.32, mid), (.43, hit), (.5, jolt), (.72, hit), (.92, free), (1.24, lift)], 1.6)))
    yield 'chop', chop
    # Two men and one long saw. The blade is a picture that the game moves, so the hands go up and down, or to and fro, like a pendulum: 23 cm each way.
    def pull(far, near, n=12):
        mix = lambda u: {k: tuple(np.array(far[k]) * u + np.array(near[k]) * (1 - u)) if isinstance(far[k], tuple) else far[k] for k in far}
        g = loop(act(s, cycle([(1.6 * i / n, mix(.5 + .5 * np.cos(2 * np.pi * i / n))) for i in range(n)], 1.6))); g['hide'] = ['arma']; return g
    def saw():  # face to face, a peg in both hands
        b = dict(footL=(.13, .2, 10, 0, 0), footR=(-.15, -.2, -40, 0, 0), aim=(0, 88), two=1, along=.13, poleR=(-.8, -.6, -.4), poleL=(.8, -.6, -.4))
        return pull(dict(b, hips=(.0, -.09, .09), turn=(-6, 12, 0), spine=(4, 24, 0), head=(2, 8, 0), grip=(-.01, .88, .59), clavR=(0, 14), clavL=(0, 14)), dict(b, hips=(.0, -.1, -.1), turn=(-14, 2, 0), spine=(-6, 4, 0), head=(8, 10, 0), grip=(-.01, .88, .13), clavR=(2, -6), clavL=(2, -6)))
    yield 'saw', saw
    def above():  # standing on the log
        b = dict(footL=(.09, .1, 10, 0, 0), footR=(-.09, -.22, -24, 0, 0), aim=(90, 0), two=0., loose=1., poleR=(-.9, -.3, -.3), poleL=(.9, -.3, -.3))
        return pull(dict(b, hips=(.0, -.03, -.03), turn=(0, 4, 0), spine=(0, 12, 0), head=(0, 22, 0), right=(-.14, 1.035, .3), left=(.14, 1.035, .28), clavR=(6, 4), clavL=(6, 4)), dict(b, hips=(.0, -.15, -.13), turn=(0, 20, 0), spine=(0, 34, 0), head=(0, 34, 0), right=(-.14, .565, .3), left=(.14, .565, .28), clavR=(-4, 8), clavL=(-4, 8)))
    yield 'above', above
    def below():  # under it, looking up
        b = dict(footL=(.12, .18, 10, 0, 0), footR=(-.14, -.2, -34, 0, 0), aim=(90, 0), two=0., loose=1., poleR=(-.9, -.6, .1), poleL=(.9, -.6, .1))
        return pull(dict(b, hips=(.0, -.02, .02), turn=(0, -2, 0), spine=(0, -4, 0), head=(0, -20, 0), right=(-.14, 1.485, .3), left=(.14, 1.485, .28), clavR=(16, 4), clavL=(16, 4)), dict(b, hips=(.0, -.13, -.04), turn=(0, 6, 0), spine=(0, 12, 0), head=(0, -8, 0), right=(-.14, 1.015, .3), left=(.14, 1.015, .28), clavR=(0, 4), clavL=(0, 4)))
    yield 'below', below
    def hurt(): r = dict(HOE, hips=(-.03, -.05, -.08), turn=(-14, -6, 5), spine=(-16, -14, 6), head=(-14, -16, 8), grip=(-.33, 1.0, .1), aim=(-30, 78), left=(.3, 1.12, .2), clavL=(8, 4)); return once(play([(0, HOE), (.1, r), (.2, dict(r, hips=(-.02, -.06, -.06), spine=(-8, 10, 4), head=(-6, 12, 4))), (.35, HOE)], .35))
    yield 'hurt', hurt
    def die():
        # No soldier: he drops the hoe, both hands to the belly, both knees, and over on the left side.
        blow = dict(HOE, hips=(.0, -.1, -.12), turn=(6, 8, -3), spine=(8, 26, -4), head=(6, 10, -6), left=(.04, 1.0, .24), grip=(-.26, .96, .12), aim=(-24, 74), clavL=(8, 6), clavR=(6, 6))
        sink = dict(blow, hips=(.0, -.27, -.02), turn=(8, 12, 2), spine=(8, 32, 3), head=(4, 30, 6), left=(.02, .84, .22), loose=.8, right=(-.02, .9, .24), grip=(-.42, .7, .2), aim=(-36, 50), footR=(-.12, -.12, -18, 0, 34), footL=(.12, -.02, 14, 0, 26))
        knee = dict(sink, hips=(.0, -.42, .1), turn=(10, 4, 3), spine=(8, 26, 4), head=(4, 40, 8), left=(.03, .64, .3), right=(-.05, .68, .3), loose=1, grip=(-.6, .2, .3), aim=(-50, 14), footR=(-.12, -.26, -14, 0, 68), footL=(.12, -.24, 14, 0, 68))
        sag = dict(knee, hips=(.01, -.5, .02), turn=(10, 12, 4), spine=(8, 36, 6), head=(6, 48, 10), grip=(-.62, .03, .32), aim=(-54, 0), left=(.03, .54, .28), right=(-.05, .57, .28))
        reel = dict(sag, hips=(.05, -.46, .08), turn=(18, 0, -6), spine=(12, 14, -8), head=(12, 22, -16), left=(.1, .6, .3))
        tip = dict(reel, hips=(.16, -.54, .16), turn=(34, 30, -12), spine=(12, 20, -10), head=(18, 34, -16), left=(.4, .36, .5), right=(.0, .5, .45))
        down = dict(tip, hips=(.32, -.785, .3), turn=(46, 86, -5), spine=(6, 4, -4), head=(70, 80, -6), left=(1.08, .05, .62), right=(.34, .05, 1.0), footR=(-.42, -.24, 46, 0, 104), footL=(-.25, -.4, 48, 0, 104), poleL=(.8, .2, -.7), poleR=(-.8, .2, -.7))
        return once(crumple([(0, HOE), (.09, blow), (.27, sink), (.42, knee), (.54, sag), (.76, reel), (.92, tip), (1.12, down), (1.19, dict(down, hips=(.33, -.765, .31), turn=(46, 83, -5))), (1.3, down), (1.7, down)], 1.7), wind=.1, settle=10)
    yield 'die', die
# ---- riders: the origin is the saddle, the horse brings its own rise and fall
def seat_(**k): return dict(dict(hips=(0, 0, 0), turn=(0, -5, 0), spine=(0, 0, 0), head=(0, -7, 0), footL=(.31, .17, 14, -.70, -9), footR=(-.31, .17, -14, -.70, -9), left=(.05, .24, .3), poleL=(.7, -.8, -.3), poleR=(-.7, -.7, -.5), grip=(-.25, .22, .24), aim=(16, 118)), **k)
def ride(chan, F, two=0., rock=1., bob=0., lean=0., phase=0., arm=1.):
    """Seated loop in step with the horse: t = 0 is the support of its left front hoof."""
    c = curve([(0, chan), (1, {})], F); t = np.arange(F) / F * 2 * np.pi + phase; n = 2 if two else 1; a = n * t
    c['hips'][:, 1] += bob * (.5 - .5 * np.cos(a)); c['hips'][:, 2] += .012 * rock * np.sin(a); c['hips'][:, 0] += .012 * rock * np.sin(t) * (two or .3); c['turn'][:, 1] += 3.6 * rock * np.sin(a + .5) + lean * .4; c['turn'][:, 0] += 2.6 * rock * np.sin(t) * (two or .3); c['turn'][:, 2] += 2. * rock * np.cos(t) * (two or .3); c['spine'][:, 1] += -4.4 * rock * np.sin(a + .1) + lean * .6; c['spine'][:, 0] -= 4 * rock * np.sin(t - .35) * (two or .3); c['spine'][:, 2] -= 2.6 * rock * np.cos(t - .2) * (two or .3); c['head'][:, 1] += 1.6 * rock * np.sin(a - .8)
    c['left'][:, 2] += .025 * rock * np.sin(a - .4); c['left'][:, 1] += .012 * rock * np.sin(a - 1.); c['grip'][:, 1] += arm * .02 * rock * np.sin(a - .9); c['grip'][:, 2] += arm * .016 * rock * np.sin(a - .5); c['aim'][:, 1] += arm * 3 * rock * np.sin(a - 1.4)
    for S in 'LR': c['foot' + S][:, 1] += .012 * rock * np.sin(a + 2.6); c['foot' + S][:, 4] += 2.5 * rock * np.sin(a + .6)
    return act(s, c)
def rider(kind):
    carry_ = seat_() if kind == 'jinete' else seat_(grip=(-.27, .2, .22), aim=(10, 112), spine=(0, -2, 0), turn=(0, -6, 0), head=(0, -8, 0)); gal = dict(carry_, grip=(-.29, .3, .2), aim=(20, 132)) if kind == 'jinete' else dict(carry_, grip=(-.29, .3, .22), aim=(16, 124))
    yield 'idle', lambda: loop(idle('40_10' if kind == 'jinete' else '113_21', 60, 108, carry_, still=.42))
    yield 'walk', lambda: s.clip(*ride(carry_, 33, two=1., rock=1.25), True, extras={'stride': 1.34}, speed=1.2, wind=.3)
    yield 'run', lambda: s.clip(*ride(gal, 19, rock=2.2, bob=.065, lean=17, phase=-.6), True, extras={'stride': 2.85}, speed=4.2, wind=.2)
    # The charge: up on the stirrups, over the neck of the horse, the point ahead. The caudillo shows the way with the sabre on high.
    go = dict(gal, hips=(0, .09, .05), spine=(-14, 6, 0), turn=(-10, 0, 0), head=(14, -14, 0), grip=(-.2, .74, .52), aim=(-3, 5), poleR=(-1, -.2, -.3), clavR=(6, 16), left=(.06, .3, .36)) if kind == 'jinete' else dict(gal, hips=(0, .1, .02), spine=(-10, 2, 0), head=(8, -10, 0), grip=(-.36, 1.02, .36), aim=(-6, 38), poleR=(-1, .1, -.2), clavR=(20, 4), left=(.06, .3, .36))
    yield 'charge', lambda: s.clip(*ride(go, 19, rock=2.3, bob=.075, lean=24, phase=-.6, arm=.9), True, extras={'stride': 2.85}, speed=4.6, wind=.2)
    r = dict(carry_, grip=(-.3, .42, .2), aim=(20, 130))
    def waiting(): return stance([(0, r), (.45, dict(r, turn=(-8, -3, 2), spine=(-8, -2, 2), head=(8, 4, 0), grip=(-.34, .55, .12), aim=(4, 126))), (.95, dict(r, turn=(4, 0, -2), spine=(6, 6, -2), head=(-6, 2, 0), grip=(-.33, .47, .27), aim=(-6, 112))), (1.3, dict(r, grip=(-.3, .44, .22), aim=(26, 124)))], 1.6)
    yield 'guard', waiting
    def attack():
        up = dict(r, hips=(-.02, .13, -.04), turn=(-32, -6, 6), spine=(-40, -16, 9), head=(14, 10, 0), grip=(-.36, 1.12, -.2), aim=(-14, 156), clavR=(22, -14), clavL=(4, 8), poleR=(-1, .1, -.3), left=(.08, .3, .34)); hit = dict(r, hips=(-.07, .07, .09), turn=(20, 16, -15), spine=(32, 28, -22), head=(-20, 4, -2), grip=(-.5, .16, .64), aim=(-24, -24), clavR=(4, 20), poleR=(-1, .1, -.4), left=(.12, .22, .2)); thru = dict(hit, hips=(-.07, .02, .06), turn=(22, 18, -16), spine=(35, 31, -23), grip=(-.46, -.04, .18), aim=(10, -124), clavR=(-2, 0)); return once(play([(0, r), (.21, up), (.35, hit), (.49, thru), (.6, dict(thru, spine=(33, 29, -22))), (.84, dict(r, grip=(-.44, .3, .06), aim=(14, -190), spine=(6, 10, -6))), (1.05, dict(r, aim=(20, -230)))], 1.05))
    yield 'attack', attack
    def attack2():
        # Backhand: from over the left shoulder, across the neck of the horse and out.
        up = dict(r, hips=(.02, .1, -.03), turn=(32, -4, -5), spine=(42, -6, -6), head=(-22, 6, 0), grip=(.06, .86, .2), aim=(110, 128), clavR=(16, 20), poleR=(-.7, -.2, .5), left=(.16, .2, .22)); mid = dict(up, hips=(-.01, .06, .04), turn=(4, 8, -4), spine=(4, 12, -6), grip=(-.16, .8, .52), aim=(40, 38)); hit = dict(r, hips=(-.07, .06, .06), turn=(-16, 12, -12), spine=(-20, 18, -18), head=(10, 2, -2), grip=(-.6, .42, .42), aim=(-50, -8), clavR=(8, -4), poleR=(-.8, -.4, -.6)); thru = dict(hit, turn=(-24, 4, -6), spine=(-30, 6, -8), grip=(-.6, .42, .02), aim=(-112, 4), clavR=(8, -18)); return once(play([(0, r), (.2, up), (.29, mid), (.36, hit), (.5, thru), (.6, dict(thru, spine=(-29, 7, -8))), (.82, dict(r, grip=(-.42, .5, .08), aim=(-30, 96), turn=(-8, -4, 0), spine=(-8, 0, 0))), (1.05, r)], 1.05))
    yield 'attack2', attack2
    def hurt(): q = dict(r, hips=(-.03, .02, -.06), turn=(-12, -16, 10), spine=(-28, -20, 14), head=(-12, 8, 12), grip=(-.42, .58, .02), left=(.18, .44, .3), clavL=(14, -10), clavR=(12, -8)); return once(play([(0, r), (.09, q), (.2, dict(q, spine=(-10, 20, 7), head=(-4, 26, 5))), (.35, r)], .35))
    yield 'hurt', hurt
    yield 'die', lambda: once(fall(r, dict(r, hips=(-.02, .02, -.04), turn=(-10, -14, 10), spine=(-16, -20, 14), head=(-10, -18, 12), grip=(-.42, .5, .1), left=(.2, .4, .2), clavL=(8, -6)), a=38, b=62, speed=.95, yaw=-62, side=-1, seconds=1.1, k=15), wind=.12, settle=9)
    def cheer(): up = dict(r, hips=(0, .05, .0), turn=(0, 0, 0), spine=(-4, -8, 0), head=(-4, -12, 0), grip=(-.3, 1.0, .08), aim=(10, 74), clavR=(18, 0), poleR=(-1, -.1, -.1)); lo = dict(up, hips=(0, .0, 0), grip=(-.34, .7, .16), aim=(-6, 58), spine=(-2, 2, 0), head=(-2, -2, 0), clavR=(6, 0)); return once(play([(0, carry_), (.3, lo), (.52, up), (.76, lo), (.98, up), (1.6, carry_)], 1.6))
    yield 'cheer', cheer
def lanza():
    """Upright at rest and at a walk, couched along the horse at a gallop, driven forward in a charge."""
    up = seat_(grip=(-.33, .2, .2), aim=(-20, 82), poleR=(-1, -.6, -.4)); low = seat_(grip=(-.34, .3, .02), aim=(-3, 7), poleR=(-.6, -.5, -1), spine=(-6, 4, 0))
    yield 'idle', lambda: loop(idle('40_10', 60, 108, up, still=.42))
    yield 'walk', lambda: s.clip(*ride(up, 33, two=1., rock=1.25, arm=.8), True, extras={'stride': 1.34}, speed=1.2, wind=.3)
    yield 'run', lambda: s.clip(*ride(low, 19, rock=2.1, bob=.065, lean=17, phase=-.6, arm=.8), True, extras={'stride': 2.85}, speed=4.2, wind=.2)
    def waiting(): return stance([(0, low), (.45, dict(low, turn=(-6, -4, 1), spine=(-12, 0, 0), head=(8, 0, 0), grip=(-.36, .4, -.08), aim=(4, 12))), (1.0, dict(low, turn=(3, 0, 0), spine=(2, 8, 0), head=(-4, 0, 0), grip=(-.32, .36, .12), aim=(-6, 4)))], 1.6)
    yield 'guard', waiting
    def attack():
        wind = dict(low, hips=(-.02, .08, -.07), turn=(-34, -6, 5), spine=(-38, -12, 5), head=(26, 4, 0), grip=(-.4, .58, -.36), aim=(-2, -5), clavR=(10, -20), poleR=(-.8, .3, -1)); hit = dict(low, hips=(-.02, .08, .13), turn=(20, 18, -7), spine=(30, 32, -9), head=(-18, -14, 0), grip=(-.24, .42, .72), aim=(-2, -12), clavR=(4, 22)); return once(play([(0, low), (.21, wind), (.35, hit), (.44, dict(hit, spine=(32, 35, -9), grip=(-.24, .39, .75))), (.6, dict(hit, spine=(31, 33, -9), grip=(-.24, .4, .73))), (.82, dict(low, spine=(-14, 0, 2), grip=(-.37, .44, -.12))), (1.05, low)], 1.05))
    yield 'attack', attack
    def attack2():
        # Overhand, the lance above the shoulder and down on those who go on foot.
        up_ = dict(low, hips=(-.01, .12, -.05), turn=(-28, -8, 4), spine=(-32, -16, 6), head=(14, 6, 0), grip=(-.36, 1.02, -.08), aim=(-6, -10), clavR=(22, -10), poleR=(-1, .1, -.4)); hit = dict(up_, hips=(-.05, .06, .1), turn=(18, 18, -12), spine=(27, 34, -19), head=(-14, -2, 0), grip=(-.4, .66, .52), aim=(-12, -36), clavR=(8, 20)); return once(play([(0, low), (.21, up_), (.35, hit), (.45, dict(hit, spine=(29, 38, -20), grip=(-.4, .58, .56), aim=(-12, -38))), (.6, dict(hit, spine=(28, 36, -19), grip=(-.4, .6, .55), aim=(-12, -38))), (.82, dict(low, grip=(-.37, .62, -.02), aim=(-4, 4), spine=(-10, -2, 0))), (1.05, low)], 1.05))
    yield 'attack2', attack2
    def hurt(): q = dict(low, hips=(-.03, .02, -.06), turn=(-12, -16, 10), spine=(-28, -20, 14), head=(-12, 8, 12), grip=(-.4, .5, -.12), aim=(-14, 28), left=(.18, .44, .3), clavL=(14, -10), clavR=(12, -8)); return once(play([(0, low), (.09, q), (.2, dict(q, spine=(-10, 20, 7), head=(-4, 26, 5))), (.35, low)], .35))
    yield 'hurt', hurt
    yield 'die', lambda: once(fall(low, dict(low, hips=(-.02, .02, -.04), turn=(-10, -14, 10), spine=(-16, -20, 14), head=(-10, -18, 12), grip=(-.42, .46, .0), aim=(-14, 26), left=(.2, .4, .2), clavL=(8, -6)), a=38, b=62, speed=.95, yaw=-62, side=-1, seconds=1.1, k=15), wind=.12, settle=9)
    def cheer(): hi = dict(up, hips=(0, .05, .0), turn=(0, 0, 0), spine=(-4, -8, 0), head=(-4, -12, 0), grip=(-.32, .92, .08), aim=(-6, 84), clavR=(18, 0), poleR=(-1, -.1, -.1)); lo = dict(hi, hips=(0, .0, 0), grip=(-.35, .62, .14), spine=(-2, 2, 0), head=(-2, -2, 0), clavR=(6, 0)); return once(play([(0, up), (.3, lo), (.52, hi), (.76, lo), (.98, hi), (1.6, up)], 1.6))
    yield 'cheer', cheer
def jinete(): yield from rider('jinete')
def coracero(): yield from rider('jinete')
def colorado(): yield from rider('jinete')
def veterano(): yield from fusilero()
def montonero(): yield from lancero()
def litoral(): yield from lancero()
def caudillo(): yield from rider('caudillo')

# ---- townspeople
def hands_at(g, right=None, left=None, sway=1., poleR=(-.8, -.7, -.3), poleL=(.8, -.7, -.3)):
    """Free hands led to points of the chest while the legs walk."""
    G, hips = g['G'], g['hips']; F = len(G); P = s.fk(G, hips); t = np.arange(F) / F * 2 * np.pi
    for f in range(F):
        ch = G[f, ID['chest']]; c0 = P[f, ID['chest']]; r0 = s.J[ID['chest']]
        for S, p, pole in (('R', right, poleR), ('L', left, poleL)):
            if p is not None: s.free(G, f, P[f], S, c0 + ch @ (np.array(p) - r0) + sway * np.array([0, .006 * np.sin(2 * t[f] - .6), .006 * np.sin(t[f])]), ch @ np.array(pole))
    return G, hips
def swing(g, k=1., out=0.):
    """Natural arms: the swing of the capture, damped by k and opened by `out` degrees to clear the clothes."""
    G, hips = g['G'], g['hips']; lift_head(G)
    for S, q in (('L', 1), ('R', -1)):
        for b in ('arm', 'fore', 'hand'):
            i = ID[b + S]; rel = np.swapaxes(G[:, ID['chest']], 1, 2) @ G[:, i]; m = _c(quat(rel)).mean(0); G[:, i] = G[:, ID['chest']] @ rz(np.radians(q * out * (1 if b == 'arm' else .5))) @ blend(np.tile(mat(m), (len(G), 1, 1)), rel, np.full(len(G), k))
    return G, hips
STAND = dict(grip=(-.25, .85, .06), left=(.25, .85, .06), poleL=(.8, -.4, -.7), poleR=(-.8, -.4, -.7), footR=(-.11, -.04, -18, 0, 0), footL=(.11, .05, 14, 0, 0))
def civil(cap, a, F, chan, wcap, n, stride, arms, calm=.95, still=.6):
    yield 'idle', lambda: loop(idle(cap, a, F, chan, still=still))
    def walk(): g = lean(s.gait(take(wcap), n, stride, calm=calm * 1.2), 2, 1.35); return loop(arms(g), g, wind=.3)
    yield 'walk', walk
def vecino(): yield from civil('40_11', 60, 108, dict(STAND, left=(.17, .98, .13), poleL=(1, -.3, -.6), grip=(-.27, .87, .05)), '08_01', 34, 1.28, lambda g: swing(g, .95, 5))
def paisano(): yield from civil('137_28', 160, 108, dict(STAND, grip=(-.27, .86, .08), left=(.27, .86, .08)), '07_02', 36, 1.14, lambda g: swing(g, .95, 6), still=.42)
def cura(): yield from civil('113_21', 30, 108, dict(STAND, grip=(-.035, 1.02, .235), left=(.035, 1.0, .24), poleL=(1, -.4, -.3), poleR=(-1, -.4, -.3), footR=(-.09, -.02, -14, 0, 0), footL=(.09, .03, 12, 0, 0)), '35_01', 36, .94, lambda g: (lift_head(g['G'], 2), hands_at(g, (-.035, 1.02, .235), (.035, 1.0, .24)))[1], still=.45)
def mujer(): BASKET = dict(STAND, grip=(-.36, .79, .06), aim=(0, 0), left=(.2, .9, .12), poleR=(-.8, .1, -.6), footR=(-.08, -.02, -10, 0, 0), footL=(.08, .03, 10, 0, 0)); yield from civil('111_28', 160, 108, BASKET, '07_02', 32, .96, lambda g: carry(swing(g, .95, 5) and g, (-.37, .8, .05), (0, 0), sway=1.5, pole=(-.8, .1, -.6)), still=.5)

if __name__ == '__main__':
    for n, make in (globals()[NAME]() if not ONLY or '_' not in ONLY[0] else [('die', lambda: raw(ONLY[0], *map(int, ONLY[1:])))]):
        if ONLY and '_' not in ONLY[0] and n not in ONLY: continue
        c = make()
        if 'hacha' in s.names: c.setdefault('hide', ['zapapico' if n == 'chop' else 'hacha'])
        np.savez(f'{W}/{NAME}.{n}.clip.npz', rot=c['rot'], meta=json.dumps(dict(move=list(c['move']), extras=c['extras'], hide=c.get('hide', []))), **{f'move{k}': v for k, v in c['move'].items()}); print(NAME, n, len(c['rot']), c['extras'], flush=True)
