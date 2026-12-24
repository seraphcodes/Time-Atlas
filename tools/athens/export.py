"""Pack all meshes: positions 16 bit, normals 8 bit, role, limb and shade 8 bit,
split into byte planes and deflated.  Read by src/athens/world/meshes.js."""
import sys, json, zlib, numpy as np
import people, statues
def pack(items, path):
    idx, blob = {}, []; off = 0
    for name, m in items:
        # order triangles and vertices along each other so they compress well
        f = m['f'].astype(np.int64); order = np.full(len(m['p']), -1, np.int64); k = 0
        for i in f.reshape(-1):
            if order[i] < 0: order[i] = k; k += 1
        used = order >= 0; inv = np.empty(k, np.int64); inv[order[used]] = np.nonzero(used)[0]; f = order[f]
        p = m['p'][inv]; lo, hi = p.min(0), p.max(0); sc = (hi - lo) / 65535 + 1e-9; q = np.round((p - lo) / sc).astype(np.uint16); n = np.round(m['n'][inv] * 127).astype(np.int8)
        tag = np.stack([m['role'][inv], m['limb'][inv], np.round(m['ao'][inv] * 255).astype(np.uint8)], 1).astype(np.uint8)
        dq = np.diff(q.astype(np.int32), axis=0, prepend=0).astype(np.uint16); fi = f.reshape(-1); df = np.diff(fi, prepend=0).astype(np.int32).astype(np.uint16)
        planes = [dq[:, c].tobytes() for c in range(3)]; planes = [np.frombuffer(b, np.uint8).reshape(-1, 2).T.tobytes() for b in planes]
        raw = b''.join(planes) + b''.join(np.diff(n[:, c].astype(np.int16), prepend=0).astype(np.uint8).tobytes() for c in range(3)) + b''.join(tag[:, c].tobytes() for c in range(3)) + np.frombuffer(df.tobytes(), np.uint8).reshape(-1, 2).T.tobytes()
        blob.append(raw); idx[name] = dict(o=off, v=len(p), i=len(fi), lo=[round(float(x), 5) for x in lo], sc=[float('%.6g' % x) for x in sc]); off += len(raw)
    data = zlib.compress(b''.join(blob), 9); open(path + '.bin', 'wb').write(data); json.dump(idx, open(path + '.json', 'w'), separators=(',', ':')); print(path, len(data), off, sum(v['v'] for v in idx.values()))
if __name__ == '__main__':
    O = sys.argv[1]; P = []
    for k in people.KINDS: a, b = people.build(k); P += [(k, a), (k + '~', b)]
    for k in ('horse', 'donkey', 'ox', 'goat', 'dog'):
        m = statues.STATUES[k](); P.append((k, m))
        P.append((k + '~', statues.multi([(pr, res * 1.6, max(60, n // 7)) for pr, res, n in statues.beast(k)])))
    pack(P, O + '/people'); S = [k for k in statues.STATUES if k not in ('horse', 'donkey', 'ox', 'goat', 'dog')]; Q = [(k, statues.STATUES[k]()) for k in S]
    # simple versions for statues seen from further away
    full = statues.multi; statues.multi = lambda g: full([(pr, res * 1.7, max(50, int(n * .17))) for pr, res, n in g]); Q += [(k + '~', statues.STATUES[k]()) for k in S]; pack(Q, O + '/statues')
