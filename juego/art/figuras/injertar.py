# Puts new movements in a published figure and leaves its meshes and its texture as they are:
# python -I injertar.py <work> <figure.glb> <output.glb>, after mover.py. Clips without a new version stay.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import json, struct
import numpy as np
import glb
from armar import ORDER, moves
W, FROM, TO = sys.argv[1:4]; NAME = os.path.basename(FROM)[:-4]
b = open(FROM, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; doc = json.loads(b[20:20 + n]); raw = b[28 + n:]
DT = {5126: '<f4', 5121: 'u1', 5123: '<u2', 5122: '<i2'}; WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def read(i):
    a = doc['accessors'][i]; v = doc['bufferViews'][a['bufferView']]; w = WIDE[a['type']]; x = np.frombuffer(raw, DT[a['componentType']], a['count'] * w, v.get('byteOffset', 0) + a.get('byteOffset', 0)).astype(float)
    if a.get('normalized'): x = x / {5121: 255, 5123: 65535, 5122: 32767}[a['componentType']]
    return x if w == 1 else x.reshape(-1, w)
KEYS = dict(pos='POSITION', nrm='NORMAL', uv='TEXCOORD_0', col='COLOR_0', joints='JOINTS_0', weights='WEIGHTS_0'); lods = []
for m in doc['meshes']: p = m['primitives'][0]; lods.append({**{k: read(p['attributes'][a]) for k, a in KEYS.items()}, 'idx': read(p['indices'])})
J = doc['skins'][0]['joints']; assert J == list(range(len(J))); up = [-1] * len(J)
for i in J:
    for c in doc['nodes'][i].get('children', []): up[c] = i
P = -read(doc['skins'][0]['inverseBindMatrices'])[:, 12:15]; names = [doc['nodes'][i]['name'] for i in J]; clips = {}
for a in doc['animations']:  # what was there, back to one value per picture
    F = max(round(float(read(s['input'])[-1]) * 30) + 1 for s in a['samplers']); rot = np.tile([0., 0, 0, 1], (F, len(J), 1)); move, hide = {}, []
    for c in a['channels']:
        s = a['samplers'][c['sampler']]; t, v, j, path = read(s['input']) * 30, read(s['output']), c['target']['node'], c['target']['path']; full = np.stack([np.interp(np.arange(F), t, v[:, k]) for k in range(v.shape[1])], 1)
        if path == 'rotation': rot[:, j] = full / np.linalg.norm(full, axis=1, keepdims=True)
        elif path == 'translation': move[j] = full
        else: hide.append(j)
    clips[a['name']] = dict(rot=rot, move=move, extras=a.get('extras', {}), hide=hide)
fresh = moves(W, NAME, names); clips.update(fresh); im = doc['images'][0]; v = doc['bufferViews'][im['bufferView']]
glb.write(TO, NAME, lods, list(zip(names, up, P)), raw[v['byteOffset']:v['byteOffset'] + v['byteLength']], {n: clips[n] for n in ORDER if n in clips}, im['mimeType'])
print(NAME, os.path.getsize(FROM) // 1024, '->', os.path.getsize(TO) // 1024, 'KB,', ' '.join(fresh))
