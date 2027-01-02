# Joins meshes, texture and movements: python -I armar.py <work> <figure> <out dir>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import json
import numpy as np
import glb
ORDER = 'idle walk run guard brace charge work pick chop saw above below attack attack2 shoot reload hurt die cheer'.split()
def moves(work, name, names):
    """The clips that mover.py left for a figure."""
    clips = {}
    for n in ORDER:
        path = f'{work}/{name}.{n}.clip.npz'
        if os.path.exists(path): c = np.load(path); m = json.loads(str(c['meta'])); clips[n] = dict(rot=c['rot'], move={int(k): c[f'move{k}'] for k in m['move']}, extras=m['extras'], hide=[names.index(b) for b in m.get('hide', [])])
    return clips
if __name__ == '__main__':
    W, NAME, OUT = sys.argv[1:4]; d = np.load(f'{W}/{NAME}.npz'); info = json.loads(str(d['info']))
    lods = [{k: d[f'm{i}_{k}'] for k in ('pos', 'nrm', 'uv', 'col', 'joints', 'weights', 'idx')} for i in (0, 1)]; clips = moves(W, NAME, info['names'])
    os.makedirs(OUT, exist_ok=True); glb.write(f'{OUT}/{NAME}.glb', NAME, lods, [(n, p, x) for n, p, x in zip(info['names'], info['parents'], d['pos'])], open(f'{W}/{NAME}.webp', 'rb').read(), clips)
    print(NAME, os.path.getsize(f'{OUT}/{NAME}.glb') // 1024, 'KB,', len(info['names']), 'bones,', {n: len(c['rot']) for n, c in clips.items()})
