# Writes one figure as glTF 2.0 binary. Bones rest world aligned: a node holds only an offset.
import json, struct
import numpy as np

def write(path, name, lods, bones, image, clips, mime='image/webp'):
    """lods: dicts pos nrm uv col joints weights idx. bones: [(name, parent index, world position)].
    clips: {name: dict(rot=(F, J, 4), move={joint: (F, 3)}, extras={}, hide=[joint])}, 30 frames per second."""
    blob = bytearray(); views = []; acc = []
    def view(raw, target=None):
        while len(blob) % 4: blob.append(0)
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(raw), **({'target': target} if target else {})}); blob.extend(raw); return len(views) - 1
    CT = {'f4': 5126, 'u1': 5121, 'u2': 5123, 'i2': 5122}; KIND = {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4', 16: 'MAT4'}
    def put(a, dt, target=None, norm=False, bounds=False, into=None):
        a = np.ascontiguousarray(a, dtype='<' + dt if dt != 'u1' else dt); n = 1 if a.ndim == 1 else a.shape[1]
        if into is None: at = {'bufferView': view(a.tobytes(), target)}
        else: at = {'bufferView': into, 'byteOffset': views[into]['byteLength']}; blob.extend(a.tobytes()); views[into]['byteLength'] += a.nbytes  # tracks of a clip share one view
        d = {**at, 'componentType': CT[dt], 'count': len(a), 'type': KIND[n]}
        if norm: d['normalized'] = True
        if bounds: q = a.reshape(len(a), -1); d['min'] = [float(x) for x in q.min(0)]; d['max'] = [float(x) for x in q.max(0)]
        acc.append(d); return len(acc) - 1
    P = np.array([b[2] for b in bones]); nb = len(bones); nodes = []
    for i, (n, p, w) in enumerate(bones):
        d = {'name': n, 'translation': [round(float(x), 5) for x in (w - P[p] if p >= 0 else w)]}
        ch = [k for k, b in enumerate(bones) if b[1] == i]
        if ch: d['children'] = ch
        nodes.append(d)
    ibm = np.tile(np.eye(4), (nb, 1, 1)); ibm[:, 3, :3] = -P  # column major
    meshes = []
    for i, m in enumerate(lods):
        w = np.floor(m['weights'] * 255 + .5).astype(int); w[np.arange(len(w)), w.argmax(1)] += 255 - w.sum(1)
        at = {'POSITION': put(m['pos'], 'f4', 34962, bounds=True), 'NORMAL': put(m['nrm'], 'f4', 34962), 'TEXCOORD_0': put(np.round(np.clip(m['uv'], 0, 1) * 65535), 'u2', 34962, True),
              'COLOR_0': put(np.round(np.clip(m['col'], 0, 1) * 255), 'u1', 34962, True), 'JOINTS_0': put(m['joints'], 'u1', 34962), 'WEIGHTS_0': put(w, 'u1', 34962, True)}
        meshes.append({'name': f'{name}_{i}', 'primitives': [{'attributes': at, 'indices': put(m['idx'].reshape(-1), 'u2', 34963), 'material': 0, 'mode': 4}]})
        nodes.append({'name': f'{name}_{i}', 'mesh': i, 'skin': 0})
    roots = [i for i, b in enumerate(bones) if b[1] < 0]
    skin = {'joints': list(range(nb)), 'inverseBindMatrices': put(ibm.reshape(nb, 16), 'f4'), 'skeleton': roots[0]}
    times = {}; anims = []
    def thin(a, turn, soft):
        """Every how many pictures a track needs a key: the reader fills in the rest in a straight line. Cloth forgives more."""
        F = len(a); x = np.arange(F)
        for step in (6, 4, 3, 2):
            if (F - 1) % step: continue
            g = np.stack([np.interp(x, x[::step], a[::step, k]) for k in range(a.shape[1])], 1)
            if turn: g /= np.linalg.norm(g, axis=1, keepdims=True); off = 2 * np.arccos(np.clip(np.abs((g * a).sum(1) / np.linalg.norm(a, axis=1)), 0, 1)).max() < (.026 if soft else .006)  # a degree and a half, or a third
            else: off = np.linalg.norm(g - a, axis=1).max() < .0015
            if off: return step
        return 1
    def clock(F, step):
        if (F, step) not in times: times[F, step] = put(np.arange(0, F, step) / 30, 'f4', bounds=True)
        return times[F, step]
    for cn, c in clips.items():
        F = len(c['rot'])
        ch = []; sm = []; todo = [(j, 'translation', a, a, 'f4', False) for j, a in c.get('move', {}).items()]
        todo += [(j, 'scale', np.zeros((F, 3)), np.zeros((F, 3)), 'f4', False) for j in c.get('hide', [])]  # what the hands leave aside
        for j in range(nb):
            q = c['rot'][:, j].copy()
            for f in range(1, F):
                if q[f] @ q[f - 1] < 0: q[f] *= -1
            if np.abs(q - [0, 0, 0, 1]).max() > 1e-4: todo.append((j, 'rotation', q, np.round(np.clip(q, -1, 1) * 32767), 'i2', True))
        steps = [thin(q, turn, bones[j][0][-1:].isdigit() and bones[j][0][:5] != 'spine') for j, _, q, _, _, turn in todo]; clocks = [clock(F, k) for k in steps]; box = {}  # the clocks go first: a shared view only grows at the end
        for (node, what, _, a, dt, norm), k, at in zip(todo, steps, clocks):
            if dt not in box: box[dt] = view(b'')
            sm.append({'input': at, 'output': put(a[::k], dt, None, norm, into=box[dt])}); ch.append({'sampler': len(sm) - 1, 'target': {'node': node, 'path': what}})
        anims.append({'name': cn, 'channels': ch, 'samplers': sm, **({'extras': c['extras']} if c.get('extras') else {})})
    img = view(image)
    doc = {'asset': {'version': '2.0', 'generator': 'caudillos figuras'}, 'scene': 0, 'scenes': [{'nodes': roots + list(range(nb, nb + len(lods)))}], 'nodes': nodes, 'meshes': meshes, 'skins': [skin], 'animations': anims,
           'materials': [{'name': name, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .9}, 'doubleSided': True}],
           'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}], 'images': [{'bufferView': img, 'mimeType': mime}],
           'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': 0}]}
    if not anims: del doc['animations']
    while len(blob) % 4: blob.append(0)
    doc['buffers'][0]['byteLength'] = len(blob)
    js = json.dumps(doc, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(blob))); f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js); f.write(struct.pack('<II', len(blob), 0x004E4942)); f.write(blob)
