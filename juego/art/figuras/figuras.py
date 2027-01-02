# Who wears what. Each entry dresses a Body and names its movements.
from ropa import *
T = 'macrodetails/'
def shape(sex='male', old=0, lean=.4, fat=0, muscle=0, **extra):
    s = {}
    for age, a in (('young', 1 - old), ('old', old)):
        if not a: continue
        s[f'{T}caucasian-{sex}-{age}'] = a; s[f'{T}proportions/{sex}-{age}-averagemuscle-averageweight-idealproportions'] = .5 * a; s[f'{T}universal-{sex}-{age}-averagemuscle-averageweight'] = a * (1 - lean - fat - muscle); s[f'{T}universal-{sex}-{age}-averagemuscle-minweight'] = a * lean; s[f'{T}universal-{sex}-{age}-averagemuscle-maxweight'] = a * fat; s[f'{T}universal-{sex}-{age}-maxmuscle-averageweight'] = a * muscle
    s.update({k.replace('__', '/').replace('_', '-'): v for k, v in extra.items() if v}); return s

def lancero(D):
    head(D, 'c08a62', beard=.5); beard(D, '2b1c12', 90, .012, .009); hair_long(D, '2b1c12', 130, .05, .014); gorro_manga(D); neckerchief(D, 'e2dccd')
    poncho(D, W=1.02, L=1.22); torso(D, 'a5a29d', tris=60, y1=1.16, ease=.003, tint=1); band(D, .945, 1.03, .014, 'b9b5ad', tint=1, tris=60); sleeves(D, tris=90, start=.12, snug=.52, ease=.013); hands(D)
    chiripa(D); calzoncillo(D); boots(D, '8a6a48', toes='a97a58'); lance(D)

def fusilero(D):
    head(D, 'c08a64', beard=.35); beard(D, '2a1b12', 46, .004, .008, 'tache'); hair_long(D, '2a1b12', 70, -.02, .006, .05); hat(D, 'morrion', '262120', 'c9c7c3', 1, 190)
    coat(D, 'cfcdc8', '3b3836', 1, tris=300, buttons='d2ab52', trim='ddd6c6', sleeve_tris=130); J = D.J; hip = J('hips')[1]
    legs = trousers(D, 'cfc8b8', tris=300, bottom=.062, ease=.026, grow=.08)
    skirt(D, lambda c: mix(cloth(c, 'cfcdc8', 'denim_fabric', .12, .5, dirt=.1), cloth(c, 'e2dccd', 'denim_fabric', .12, .4, dirt=.1), ss(.035, .025, np.abs(np.abs(c.a) - np.pi) * .16) * 0 + ss(.9, .93, c.u)), hip + .035, hip - .2, .165, .15, tris=90, arc=(75, 285), n=34, m=9, ripple=.02, folds=4, grow0=.022, chains=2, name='faldon', tint=1, stiff=.1, frames=16, over=[legs])
    strap(D, J('chest') + [0, .03, 0], (.72, .69, 0), .046, 'ece7da', tris=54); strap(D, J('chest') + [0, .03, 0], (-.72, .69, 0), .046, 'ece7da', tris=54, lift=.011); strap(D, (0, hip + .075, 0), (0, 1, 0), .045, 'ece7da', tris=50, lift=.01)
    box(D, J('hips') + [-.14, -.05, -.1], (.1, .1, .055), 'hips', lambda c: leather(c, '2a211d', dirt=0), rot([0, 1, 0], .7), tris=20, name='cartuchera', k=4); bz = surf(D, .06, J('chest')[1] + .1, True) - .075; box(D, [0, J('chest')[1] + .09, bz], (.27, .26, .1), 'chest', lambda c: mix(leather(c, '6d4a30', dirt=0), leather(c, '2a1d15', dirt=0), ss(.01, .007, np.abs(np.abs(c.p[:, 0]) - .07))), tris=40, name='mochila')
    r = [[[x, J('chest')[1] + .255 + .047 * k * np.cos(a), bz + .012 + .047 * k * np.sin(a)] for a in np.arange(8) * np.pi / 4] for x, k in ((-.16, .1), (-.16, 1), (-.05, 1), (.05, 1), (.16, 1), (.16, .1))]; q = tube(r, 'manta', tris=40, tint=0, density=.6, bone='chest'); q.paint = lambda c: mix(cloth(c, '8f8a80', 'wool_boucle', .2, .8, dirt=0), hexa('3a2a1e'), ss(.012, .009, np.abs(np.abs(c.p[:, 0]) - .09))); D.add(q)
    epaulettes(D, 'e0d9c8', 40, .82); shoes(D, '2b221d', 70); hands(D, 'b98560'); musket(D)
def peon(D):
    head(D, 'b07c58', beard=.45); beard(D, '20150e', 50, .004, .008, 'tache'); hair_long(D, '20150e', 90, .02, .012); hat(D, 'paja', 'cfa964', 'c9c7c3', 1, 190, brim=.085, height=.095); neckerchief(D, 'd2d0cb', 1, 60)
    coat_free_shirt(D, end=.36); band(D, D.J('hips')[1] + .03, D.J('hips')[1] + .125, .022, 'cbc9c4', tint=1, tris=70); knife(D); forearms(D, 'b07c58'); hands(D, 'b07c58')
    chiripa(D, 'cfcdc8', '3a3430', tint=1, tris=330, top=D.J('hips')[1] + .09); calzoncillo(D, 'e6dfd0', fringe=False, tris=130, y1=.17, r1=.082, dirt=.3); boots(D, '8a6a48', toes='a87350'); hoe(D)
def coat_free_shirt(D, end=0., coat=1, color='d8d5cd', tris=190, ease=.02):
    n0 = len(D.pieces); torso(D, color, ease=ease, tris=tris, density=.8, dirt=.2, dirt_top=1.1); sleeves(D, color, ease=.024, tris=95, end=end, grow=.12)
    for p in D.pieces[n0:]: p.coat = coat
def forearms(D, tone):
    J = D.J
    for S in 'LR':
        a, h = J('fore' + S), J('hand' + S); d = unit(h - a); L = np.linalg.norm(h - a); v, f, w, uv, u = cut_skin(D, lambda c, g: (D.w(g, 'arm' + S, 'fore' + S, 'hand' + S) > .5) & ((c - a) @ d > -.03) & ((c - a) @ d < L + .015)); D.add(Piece('brazo' + S, v, f, cyl_uv(v, f, a, h, (-SIDE[S], 0, 0)), w=w, tris=50, density=.7, tint=0, paint=lambda q: hexa(tone) * ((.85 + .3 * noise(q.p, 40, 3, 4)) * (.5 + .5 * q.ao))[:, None]))
def knife(D):
    """Facón across the back, tucked in the sash."""
    J = D.J; c = J('hips') + [0, .085, 0]; c[2] = surf(D, 0, c[1], True) - .04; d = unit(np.array([.9, .42, -.06])); e = np.cross(d, [0, 0, 1.]); p = tube([[c + d * t + (e * np.cos(k) * w + np.array([0, 0, 1.]) * np.sin(k) * .009) for k in np.arange(6) * np.pi / 3] for t, w in ((-.2, .003), (-.18, .016), (.06, .02), (.065, .034), (.075, .034), (.08, .012), (.17, .015), (.175, .004))], 'facon', tris=44, tint=0, density=.8, bone='hips'); p.paint = lambda q: mix(leather(q, '4a3020', dirt=0), metal(q, 'd6d9dc'), ss(.06, .064, (q.p - c) @ d)); D.add(p)
def jinete(D):
    head(D, 'b57f5a', beard=.6); beard(D, '261810', 90, .012, .009); hair_long(D, '261810', 110, .045, .014); hat(D, 'fieltro', '3a2f29', 'c9c7c3', 1, 190, brim=.07, height=.1); neckerchief(D, 'e2dccd', 0, 60)
    poncho(D, W=1.0, L=1.12, tris=720); torso(D, 'a5a29d', tris=60, y1=1.16, ease=.003, tint=1); band(D, .945, 1.03, .014, 'b9b5ad', tint=1, tris=60); sleeves(D, tris=90, start=.12, snug=.52, ease=.013); hands(D)
    chiripa(D, '4a3230', 'c8b48c', apron=False, tris=340); calzoncillo(D, tris=100, y0=D.J('shinL')[1] - .07, y1=.2, r1=.088); boots(D, '4a3426', top=.33, tris=150, cuff='2e211a'); spurs(D); sabre(D)
def lanza(D):
    """Rider of the plains nations: loose hair under a woven headband, poncho, chiripa, colt boots and a long cane lance.
    What documents and museums describe, with nothing ceremonial. The wool takes the colour the game gives it."""
    head(D, 'a9744f', brow='1a110c'); hair_long(D, '17100c', 170, .16, .013); vincha(D)
    poncho(D, W=1.0, L=1.14, tris=720, tint=0, base='d2cfc9', stripe='2c2a2b', light='e9e2d2', guard=((.05, .02), (.11, .02))); D.pieces[-1].coat = 1
    torso(D, 'cfc4ae', tris=60, y1=1.16, ease=.003); band(D, .945, 1.03, .014, '7a3328', tris=60); sleeves(D, 'd8cfba', tris=90, start=.12, snug=.52, ease=.013); hands(D, 'a9744f')
    chiripa(D, '5a4334', 'cdbb94', apron=False, tris=340); boots(D, 'a98560', top=.36, tris=150, toes='a9744f'); tacuara(D)
def vincha(D):
    ey = D.eye['L'][1]; p = tube(np.array([ring(D, ey + y, g, tilt=-.12) * [1.13, 1, 1] for y, g in ((.036, .014), (.038, .03), (.062, .03), (.064, .014))]), 'vincha', tris=70, tint=0, density=.9, bone='head')
    p.paint = lambda c: mix(cloth(c, 'a03a2c', 'wool_boucle', .2, .6, dirt=0), hexa('e6dcc6'), ss(.004, .002, np.abs(np.mod(np.arctan2(c.p[:, 0], c.p[:, 2]) * .09, .024) - .012))); D.add(p)
def tacuara(D, low=-1.05, high=2.05):
    """Colihue or tacuara cane, longer than any army lance, with a plain iron point tied on."""
    o, M = grip_frame(D); D.bone('arma', 'handR', o, o + M[:, 2] * high, frame=M)
    p = tube(stick(o, M, [(low, .011), (low + .02, .0165), (0, .0165), (high * .5, .0155), (high, .012)], 6), 'cana', tris=70, tint=0, density=.35, bone='arma'); p.paint = lambda c: mix(wood(c, 'b5924f'), hexa('5b4322'), ss(.93, .98, np.abs(np.sin(((c.p - o) @ M[:, 2]) * 11)))); D.add(p)
    p = tube(stick(o, M, [(high - .16, .014), (high - .15, .021), (high - .02, .021), (high - .01, .013)], 6), 'atadura', tris=30, tint=0, density=.6, bone='arma'); p.paint = lambda c: leather(c, '6b4a30', dirt=0); D.add(p)
    p = tube(stick(o, M, [(high - .02, .01), (high + .03, .026, 0, .3), (high + .1, .024, 0, .28), (high + .24, .002, 0, .3)], 6), 'punta', tris=50, tint=0, density=.8, bone='arma'); p.paint = lambda c: metal(c, '9a9c9e'); D.add(p)
def spurs(D):
    for S in 'LR':
        c = D.J('foot' + S) + [0, .0, -.075]; p = tube([[c + [np.cos(a) * r, np.sin(a) * r, z] for a in np.arange(8) * np.pi / 4] for r, z in ((.003, -.03), (.024, -.024), (.024, -.018), (.006, -.012), (.006, .02))], 'espuela' + S, tris=24, tint=0, density=.8, bone='foot' + S); p.paint = lambda q: metal(q, '8a8272'); D.add(p)
def caudillo(D):
    J = D.J; hip = J('hips')[1]; head(D, 'c4906a', brow='2a1d14', beard=.3, age=.3); beard(D, '2e2017', 70, .004, .012, 'patilla'); hair_long(D, '2e2017', 80, .012, .013, .05); bicorne(D)
    coat(D, 'cfcdc8', 'b3272a', 1, tris=340, buttons='e0b64e', rows=2, trim='dcb04a', collar=False, sleeve_tris=140); neck_band(D, 'b3272a', 0, .055); [setattr(p, 'cuffs', 1) for p in D.pieces[:0]]
    legs = trousers(D, 'e6e0d2', tris=250, bottom=.43, ease=.008, grow=.03)
    skirt(D, lambda c: mix(cloth(c, 'cfcdc8', 'denim_fabric', .12, .5, dirt=.05), hexa('dcb04a') * (.8 + .25 * (np.sin(c.uv[:, 0] * 500) > 0))[:, None], np.maximum(ss(.93, .95, c.u), ss(.13, .1, np.abs(c.a - np.radians(75))) * 0)), hip + .035, hip - .36, .2, .2, tris=170, arc=(68, 292), n=40, m=14, ripple=.03, folds=5, grow0=.022, chains=3, name='faldon', tint=1, stiff=.08, frames=22, over=[legs])
    band(D, hip + .035, hip + .115, .028, 'c22c2c', tris=80); epaulettes(D, 'e0b64e', 70, 1.12); boots(D, '241d1a', top=.5, tris=190, ease=.016, cuff='4a3022'); spurs(D); hands(D, 'e2ddd0'); sabre(D, 'e0b64e'); scabbard(D)
def coracero(D):
    """Cuirassier of Lavalle, the mounted regulars of the Unitarios: helmet, steel over the coat, white breeches and tall boots."""
    J = D.J; hip = J('hips')[1]; head(D, 'bd8862', beard=.35); beard(D, '261810', 50, .006, .01, 'tache'); hair_long(D, '261810', 60, -.02, .006, .05); helmet(D)
    coat(D, 'cfcdc8', 'b3272a', 1, tris=230, ease=.012, buttons=None, trim='ddd6c6', collar=False, sleeve_tris=150); neck_band(D, 'b3272a', 0, .05); cuirass(D)
    legs = trousers(D, 'e8e3d6', tris=230, bottom=.43, ease=.008, grow=.03)
    skirt(D, lambda c: mix(cloth(c, 'cfcdc8', 'denim_fabric', .12, .5, dirt=.05), cloth(c, 'b3272a', 'denim_fabric', .12, .5, dirt=.05), ss(.9, .92, c.u)), hip + .07, hip - .2, .19, .18, tris=120, arc=(68, 292), n=36, m=10, ripple=.03, folds=5, grow0=.03, chains=2, name='faldon', tint=1, stiff=.08, frames=18, over=[legs])
    band(D, hip + .03, hip + .085, .03, 'ece7da', tris=60); epaulettes(D, 'ded8c8', 56, 1.3); boots(D, '1f1a18', top=.5, tris=190, ease=.016); spurs(D); hands(D, 'e2ddd0'); sabre(D, 'c9a042'); scabbard(D, 'a9adb0', 'c9a042')
def veterano(D):
    """Veteran of Paz: grenadier's fur cap, coat with red facings and gold, white breeches in black gaiters."""
    J = D.J; hip = J('hips')[1]; head(D, 'bd8862', beard=.4, age=.3); beard(D, '3a2a1e', 70, .012, .011); hair_long(D, '3a2a1e', 60, -.02, .006, .05); bearskin(D)
    coat(D, 'cfcdc8', 'b3272a', 1, tris=250, lapel='b3272a', buttons='e0b64e', rows=2, trim='dcb04a', collar=False, sleeve_tris=130); neck_band(D, 'b3272a', 0, .05)
    legs = trousers(D, 'e8e3d6', tris=260, bottom=.4, ease=.014, grow=.03); boots(D, '1f1a18', top=.44, tris=150, ease=.012)
    skirt(D, lambda c: mix(cloth(c, 'cfcdc8', 'denim_fabric', .12, .5, dirt=.05), cloth(c, 'b3272a', 'denim_fabric', .12, .5, dirt=.05), ss(.86, .89, c.u)), hip + .035, hip - .3, .175, .16, tris=110, arc=(75, 285), n=34, m=10, ripple=.02, folds=4, grow0=.024, chains=2, name='faldon', tint=1, stiff=.1, frames=16, over=[legs])
    strap(D, J('chest') + [0, .03, 0], (.72, .69, 0), .055, 'f1ede2', tris=50); strap(D, J('chest') + [0, .03, 0], (-.72, .69, 0), .055, 'f1ede2', tris=50, lift=.011); strap(D, (0, hip + .075, 0), (0, 1, 0), .05, 'f1ede2', tris=46, lift=.01)
    bz = surf(D, .06, J('chest')[1] + .1, True) - .07; box(D, [0, J('chest')[1] + .09, bz], (.27, .25, .1), 'chest', lambda c: mix(leather(c, '4a3022', dirt=0), leather(c, '1d1512', dirt=0), ss(.01, .007, np.abs(np.abs(c.p[:, 0]) - .07))), tris=36, name='mochila')
    epaulettes(D, 'e0b64e', 60, 1.25); hands(D, 'e2ddd0'); musket(D)
def montonero(D):
    """Follower of Facundo Quiroga: jaguar skin over the shoulders, wide hat with the red band, thick beard and colt boots."""
    head(D, 'b07c58', beard=.8); beard(D, '1c120d', 110, .035, .013); hair_long(D, '1c120d', 150, .1, .015); hat(D, 'fieltro', '1f1a19', 'b3221f', 0, 180, brim=.1, height=.115)
    torso(D, 'cfcdc8', ease=.012, tris=130, tint=1); sleeves(D, 'cfcdc8', tris=95, end=.1, grow=.12, tint=1); band(D, D.J('hips')[1] + .03, D.J('hips')[1] + .13, .026, 'b3221f', tris=70); knife(D); pelt(D); hands(D, 'b07c58')
    chiripa(D, 'cfcdc8', 'b3221f', tint=1, tris=300, top=D.J('hips')[1] + .09); calzoncillo(D, tris=110); boots(D, '8a6a48', toes='a97a58'); lance(D, tris=60)
def litoral(D):
    """Lancer of Estanislao Lopez: tall hat with a red plume, jacket faced in red, white breeches, boots and a long pennant."""
    J = D.J; hip = J('hips')[1]; head(D, 'bd8862', beard=.4); beard(D, '2b1c12', 60, .006, .011, 'patilla'); hair_long(D, '2b1c12', 80, .0, .01); hat(D, 'copa', '231d1c', 'cfcdc8', 1, 170); c = ring(D, D.eye['L'][1] + .05, .012).mean(0)
    plume(D, c + [.085, .03, .02], [(0, -.02, 0, .008), (.012, .05, 0, .024), (.016, .13, -.004, .034), (.012, .21, -.016, .035), (.0, .28, -.04, .024), (-.008, .3, -.055, .003)], 'b3221f', 54)
    coat(D, 'cfcdc8', 'b3272a', 1, tris=280, lapel='b3272a', buttons='e0b64e', rows=2, trim='ddd6c6', collar=False, sleeve_tris=130); neck_band(D, 'b3272a', 0, .05)
    legs = trousers(D, 'e8e3d6', tris=260, bottom=.36, ease=.02, grow=.05, stripe='b3272a'); band(D, hip + .02, hip + .12, .026, 'b3221f', tris=70); strap(D, J('chest') + [0, .03, 0], (.72, .69, 0), .05, 'f1ede2', tris=50)
    epaulettes(D, 'e0d9c8', 50, 1.1); boots(D, '241d1a', top=.42, tris=150, ease=.012, cuff='4a3022'); hands(D, 'b98560'); lance(D, pennant=(.56, .32))
def colorado(D):
    """Colorados del Monte: red cap, poncho and chiripa over white drawers, all that Rosas dressed them in."""
    head(D, 'b57f5a', beard=.6); beard(D, '20140d', 90, .008, .011, 'patilla'); hair_long(D, '20140d', 100, .03, .013); gorro_manga(D, color='c02a22', tint=0, trim='241c1a'); neckerchief(D, 'c02a22', 0, 60)
    poncho(D, W=1.0, L=1.12, tris=700, stripe='e8dcb8', guard=((.05, .035), (.11, .014))); torso(D, 'c02a22', tris=60, y1=1.16, ease=.003); band(D, .945, 1.03, .014, 'e2dccd', tris=60); sleeves(D, 'c02a22', tris=90, start=.12, snug=.52, ease=.013); hands(D)
    chiripa(D, 'a8241f', 'e2c98c', apron=False, tris=320); calzoncillo(D, 'efe9dc', tris=100, y0=D.J('shinL')[1] - .07, y1=.2, r1=.088, dirt=.2); boots(D, '2a201b', top=.36, tris=150, cuff='6b4a30'); spurs(D); sabre(D, 'c9a042')
def vecino(D):
    J = D.J; hip = J('hips')[1]; head(D, 'c9986f', brow='33241a', beard=.2); beard(D, '3a281b', 56, .002, .01, 'patilla'); hair_long(D, '3a281b', 80, -.025, .008, .05); hat(D, 'copa', '241f1f', '3a3432', 0, 170); neckerchief(D, 'cfcdc8', 1, 60, .015)
    coat(D, 'cfccc6', 'b4b0a8', 0, 1, tris=330, vest='c9a86a', buttons=None, collar=False, sleeve_tris=140, y0=hip + .03, cuffs=False); legs = trousers(D, '8d8474', tris=300, bottom=.062, ease=.024, grow=.08, dirt=.35); skirt(D, lambda c: cloth(c, 'c8c5bf', 'denim_fabric', .12, .5, dirt=.15), hip + .05, hip - .44, .21, .19, tris=230, arc=(48, 312), n=44, m=16, ripple=.03, folds=5, grow0=.024, chains=4, name='faldon', coat=1, stiff=.08, frames=24, bend=.6, over=[legs]); vest(D); lapels(D)
    shoes(D, '231c19', 70); hands(D, 'c08d66')
def vest(D, color='c9a86a', shirt='e8e2d4'):
    """Waistcoat and shirt front: a panel of their own, so the tint of the coat leaves them alone."""
    J = D.J; tree = bvh(D.coat.v, D.coat.tris()); y0, y1 = J('hips')[1] + .035, J('neck')[1] - .004; rows = []
    for t in np.linspace(0, 1, 10):
        a = .02 + .075 * ss(.05, 1, t); y = y0 + (y1 - y0) * t; q = []
        for x in np.linspace(-a, a, 7): h = tree.ray_cast(Vector((x, y, .6)), Vector((0, 0, -1)), 1.)[0]; q.append([x, y, (h[2] if h else 0) + .004])
        rows.append(q)
    p = tube(rows, 'chaleco', closed=False, tint=0, tris=44, density=1.); p.paint = lambda c: mix(mix(cloth(c, color, 'denim_fabric', .12, .4, dirt=0), hexa('6a4f28'), ss(.006, .004, np.hypot(c.p[:, 0], np.mod(c.p[:, 1] - y0, .05) - .025))), hexa(shirt) * (.6 + .4 * c.ao)[:, None], ss(0, .004, .05 * ss(.68, 1., (c.p[:, 1] - y0) / (y1 - y0)) - np.abs(c.p[:, 0]))); return D.add(p)
def lapels(D, color='b9b5ad', coat=1):
    J = D.J; tree = bvh(D.coat.v, D.coat.tris()); rows = []; y0, y1 = J('hips')[1] + .2, J('neck')[1] - .005
    for s in (1, -1):
        r = []
        for t in np.linspace(0, 1, 9):
            y = y0 + (y1 - y0) * t; a = .022 + .06 * t; w = .012 + .05 * np.sin(np.pi * min(t * 1.05, 1)) ** .8; q = []
            for x in (a, a + w * .5, a + w): h = tree.ray_cast(Vector((s * x, y, .6)), Vector((0, 0, -1)), 1.)[0]; q.append([s * x, y, (h[2] if h else 0) + .009])
            r.append(q if s > 0 else q[::-1])
        p = tube(r, 'solapa', closed=False, tint=0, coat=coat, tris=26, density=.8); p.paint = lambda c: cloth(c, color, 'denim_fabric', .1, .4, dirt=0); D.add(p)
def paisano(D):
    head(D, 'b27c56', brow='4a4038', beard=.6, age=.6); beard(D, '5a4c40', 80, .014, .009); hair_long(D, '55483c', 90, .025, .013); hat(D, 'paja', 'c9a262', '3a2a20', 0, 190, brim=.09, height=.09)
    poncho(D, W=1.06, L=1.3, tris=760, light='efe9dc', guard=((.05, .022), (.11, .022))); torso(D, 'a5a29d', tris=60, y1=1.16, ease=.003, tint=1); sleeves(D, 'd8d5cd', tris=90, start=.12, snug=.52, ease=.013); [setattr(p, 'coat', 1) for p in D.pieces[-2:]]; hands(D, 'b27c56')
    chiripa(D, '55483a', '8d7a56', tris=300); calzoncillo(D, 'e6dfd0', dirt=.3); boots(D, '7a5a3c', toes='b27c56')
def mujer(D):
    J = D.J; hip = J('hips')[1]; head(D, 'c4936e', brow='2a1a12', lips='b0564a', density=2.4); hair_long(D, '24160f', 130, -.03, .013, .105); bun(D, '24160f')
    n0 = len(D.pieces); torso(D, 'e2dccd', ease=.003, y1=J('neck')[1] - .02, tris=100, density=.8, dirt=0); sleeves(D, 'e2dccd', ease=.02, tris=95, grow=.12, start=.12, snug=.46); band(D, hip + .06, hip + .15, .016, '5a3a34', tris=60)
    skirt(D, lambda c: mix(mix(cloth(c, 'd6d3cc', 'denim_fabric', .2, .5, dirt=.5, dirt_top=.32), cloth(c, 'a39f97', 'denim_fabric', .2, .5, dirt=.5, dirt_top=.3), ss(.012, .008, np.abs(c.u - .86)) + ss(.007, .004, np.abs(c.u - .9))), hexa('e8e2d5') * .9, 0 * c.u), hip + .1, .045, .36, .37, tris=600, n=64, m=20, ripple=.11, folds=11, grow0=.016, chains=6, name='pollera', coat=1, frames=36, taper=.62)
    shawl(D, W=.94, L=.98, tris=440); stockings(D, '4a3c34'); shoes(D, '3a2a22', 50); hands(D, 'b98863'); basket(D)
def stockings(D, color):  # only the ankles: a whole shin would poke through the long skirt at full stride
    J = D.J; v, f, w = D.shell(lambda c, g: (c[:, 1] < .2) & (c[:, 1] > .08), lambda v: .004, 0, 1); uv, ch = limb_uv(D, v, f, w); p = Piece('medias', v, f, uv, ch, w=w, tris=32, tint=0, density=.4); p.paint = lambda c: cloth(c, color, 'denim_fabric', .1, .3, dirt=.3, dirt_top=.2); return D.add(p)
def bun(D, color):
    c = D.J('head') + [0, .075, -.115]; box(D, c, (.085, .08, .07), 'head', lambda q: hair(q, color), tris=30, name='rodete', round_=1., k=5)
def cura(D):
    J = D.J; hip = J('hips')[1]; head(D, 'c9987a', brow='6a6058', beard=.15, age=.7); hair_long(D, '8d857a', 80, -.03, .006, .045); hat(D, 'teja', '1f1c1e', None, tris=180)
    coat(D, '2b282c', '2b282c', 0, tris=260, buttons='4a4448', collar=False, sleeve_tris=140, y0=hip + .06, ease=.018); neck_band(D, 'efeae0', 0, .036, .01, 36)
    skirt(D, lambda c: mix(cloth(c, '2b282c', 'denim_fabric', .15, .5, dirt=.45, dirt_top=.3), hexa('4a4448'), ss(.012, .009, np.hypot(c.a * .2, np.mod(c.u * .95, .055) - .0275)) * (np.abs(c.a) < .5)), hip + .09, .05, .27, .29, tris=540, n=56, m=20, ripple=.05, folds=7, grow0=.022, chains=6, name='sotana', frames=34, taper=.7)
    band(D, hip + .07, hip + .135, .03, '4a2a3a', tris=60); cross(D); stockings(D, '26211f'); shoes(D, '1d1817', 50); hands(D, 'c08f70')
def cross(D):
    c = D.J('chest') + [0, .06, .0]; tree = bvh(D.coat.v, D.coat.tris()); h = tree.ray_cast(Vector((0, c[1], .6)), Vector((0, 0, -1)), 1.)[0]; c[2] = h[2] + .012
    for s in ((.02, .11, .012), (.07, .02, .012)): box(D, c + [0, .02 if s[0] > .05 else 0, 0], s, 'chest', lambda q: metal(q, 'e0b64e'), tris=12, name='cruz', k=2, round_=0)

FIGURES = {
    'lancero': dict(dress=lancero, height=1.68, shape=shape(lean=.35, nose__nose_hump_incr=.5, nose__nose_scale_depth_incr=.3, cheek__l_cheek_bones_incr=.5, cheek__r_cheek_bones_incr=.5), pose=dict(curlR=.86, curlL=.7)),
    'fusilero': dict(dress=fusilero, tris=3300, height=1.68, shape=shape(lean=.3, muscle=.2, chin__chin_width_incr=.3), pose=dict(curlR=.82, curlL=.7)),
    'peon': dict(dress=peon, tris=3000, height=1.66, shape=shape(lean=.25, muscle=.35, nose__nose_scale_vert_incr=.3, head__head_square=0) , pose=dict(curlR=.84, curlL=.84)),
    'jinete': dict(dress=jinete, mounted=True, tris=2900, height=1.68, shape=shape(lean=.45, cheek__l_cheek_bones_incr=.6, cheek__r_cheek_bones_incr=.6), pose=dict(curlR=.88, curlL=.85)),
    'lanza': dict(dress=lanza, mounted=True, tris=2900, height=1.68, shape=shape(lean=.2, muscle=.25, cheek__l_cheek_bones_incr=.45, cheek__r_cheek_bones_incr=.45, head__head_square=0), pose=dict(curlR=.88, curlL=.85)),
    'caudillo': dict(dress=caudillo, mounted=True, tris=3300, height=1.72, shape=shape(old=.25, lean=.0, muscle=.35, chin__chin_prominent_incr=.4, nose__nose_hump_incr=.6, nose__nose_scale_depth_incr=.3), pose=dict(curlR=.88, curlL=.85)),
    'coracero': dict(dress=coracero, mounted=True, tris=3400, height=1.7, shape=shape(lean=.15, muscle=.35, chin__chin_width_incr=.3), pose=dict(curlR=.88, curlL=.85)),
    'veterano': dict(dress=veterano, tris=3400, height=1.74, shape=shape(old=.25, lean=.1, muscle=.4, chin__chin_width_incr=.3), pose=dict(curlR=.82, curlL=.7)),
    'montonero': dict(dress=montonero, tris=3400, height=1.72, shape=shape(lean=.1, muscle=.45, nose__nose_hump_incr=.5, cheek__l_cheek_bones_incr=.5, cheek__r_cheek_bones_incr=.5), pose=dict(curlR=.86, curlL=.7)),
    'litoral': dict(dress=litoral, tris=3300, height=1.72, shape=shape(lean=.2, muscle=.3), pose=dict(curlR=.86, curlL=.7)),
    'colorado': dict(dress=colorado, mounted=True, tris=3200, height=1.7, shape=shape(lean=.2, muscle=.3, cheek__l_cheek_bones_incr=.4, cheek__r_cheek_bones_incr=.4), pose=dict(curlR=.88, curlL=.85)),
    'vecino': dict(dress=vecino, tris=2700, height=1.7, shape=shape(lean=.0, fat=.25, old=.2, head__head_oval=.5), pose=dict(curlR=.35, curlL=.35)),
    'paisano': dict(dress=paisano, tris=2700, height=1.65, shape=shape(old=.55, lean=.4, nose__nose_scale_depth_incr=.4), pose=dict(curlR=.35, curlL=.35)),
    'mujer': dict(dress=mujer, tris=2700, height=1.58, shape=shape('female', lean=.2, head__head_oval=.4), pose=dict(curlR=.85, curlL=.35)),
    'cura': dict(dress=cura, tris=2600, height=1.67, shape=shape(old=.5, lean=0, fat=.45, head__head_round=0, head__head_fat_incr=.3), pose=dict(curlR=.45, curlL=.45, elbow=20)),
}
