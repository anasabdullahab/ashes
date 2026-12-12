"""Builds Kai (GLB): mesh made here, skeleton + clips from Quaternius UAL 1/2 (CC0).
usage: python build_kai.py UAL1.glb UAL2.glb face.png out.glb      (axes: y up, +z front, +x = Kai's left)"""
import sys, struct, json
import numpy as np

CLIPS1 = ['Idle_Loop', 'Walk_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop', 'Crouch_Idle_Loop', 'Crouch_Fwd_Loop', 'Jump_Start', 'Jump_Loop',
          'Jump_Land', 'Roll', 'Push_Loop', 'Punch_Jab', 'Punch_Cross', 'Hit_Chest', 'Hit_Head', 'Interact', 'PickUp_Table', 'Death01']
CLIPS2 = ['Slide_Start', 'Slide_Loop', 'Slide_Exit', 'ClimbUp_1m', 'Hit_Knockback', 'LayToIdle', 'NinjaJump_Start',
          'NinjaJump_Idle_Loop', 'NinjaJump_Land', 'Melee_Hook', 'Idle_FoldArms_Loop', 'Yes']
SHOULDER = .034  # each shoulder moved in by this much


def load(f):
    b = open(f, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    return json.loads(b[20:20 + n]), b[28 + n:]


A, Abin = load(sys.argv[1])
B, Bbin = load(sys.argv[2])
CT = {5126: '<f4', 5123: '<u2', 5125: '<u4', 5121: 'u1'}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def acc(j, bn, i):
    a = j['accessors'][i]
    v = j['bufferViews'][a['bufferView']]
    o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    c = NC[a['type']]
    return np.frombuffer(bn, CT[a['componentType']], a['count'] * c, o).reshape(-1, c)


def lin(h):
    c = np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


COL = {k: lin(v) for k, v in dict(skin='f3c6aa', pants='62605f', cuff='8d8983', jacket='7b5737', jackd='5c3f28', rib='382e2b',
                                  shirt='bdbaae', scarf='efab30', scarfd='cf8b1f', hair='1b1c28', sandal='3b302c', white='ffffff').items()}


def ss(v, a, b):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---------- skin weights ----------
def chain(v, names, bounds):  # v rising along names; bounds = (centre, halfwidth)
    w = {names[0]: 1.0}
    for n, (c, h) in zip(names[1:], bounds):
        t = float(ss(v, c - h, c + h))
        w = {k: x * (1 - t) for k, x in w.items()}
        w[n] = t
    return w


def side(p):
    return 'l' if p[0] > 0 else 'r'


def w_torso(p):
    w = chain(p[1], ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01'], [(1.04, .05), (1.17, .05), (1.31, .05), (1.50, .04)])
    t = float(ss(abs(p[0]), .10, .19) * ss(p[1], 1.30, 1.40)) * .6
    w = {k: x * (1 - t) for k, x in w.items()}
    w['clavicle_' + side(p)] = t
    return w


def w_arm(p):
    s = side(p)
    return chain(abs(p[0]), ['clavicle_' + s, 'upperarm_' + s, 'lowerarm_' + s, 'hand_' + s], [(.135, .05), (.432, .06), (.705, .015)])


def w_leg(s, p):
    w = chain(-p[1], ['pelvis', 'thigh_' + s, 'calf_' + s, 'foot_' + s], [(-.91, .06), (-.53, .07), (-.105, .03)])
    t = float(ss(p[2], .08, .14)) * w['foot_' + s]
    w['foot_' + s] -= t
    w['ball_' + s] = t
    return w


def w_foot(p):
    s = side(p)
    t = float(ss(p[2], .08, .14))
    return {'foot_' + s: 1 - t, 'ball_' + s: t}


def w_hand(p):
    return {'hand_' + side(p): 1.0}


def w_head(p):
    return {'Head': 1.0}


def w_tail(p):
    return chain(-p[1], ['spine_03', 'scarf_1', 'scarf_2', 'scarf_3'], [(-1.43, .02), (-1.31, .04), (-1.21, .04)])


# ---------- mesh helpers ----------
OUT = dict(P=[], N=[], C=[], U=[], J=[], W=[])
IDX = []
JN = {}
WHITE = (.03, .03)
X, Y, Z = np.eye(3)


def emit(V, F, col, wf, uv=None, inside=None):
    """col: name or fn(face index, centroid) -> name; inside: a point inside the shape per vertex (fixes winding)"""
    V = np.asarray(V, float)
    T = []
    fc = []
    for i, f in enumerate(F):
        n = col if isinstance(col, str) else col(i, V[list(f)].mean(0))
        for k in range(1, len(f) - 1):
            T.append((f[0], f[k], f[k + 1]))
            fc.append(n)
    T = np.array(T)

    def fn():
        return np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    n = fn()
    if inside is not None and np.sum(n * (V[T].mean(1) - inside[T].mean(1))) < 0:
        T = T[:, ::-1]
        n = fn()
    N = np.zeros_like(V)
    for k in range(3):
        np.add.at(N, T[:, k], n)
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    seen = {}
    for t, c, tn in zip(T, fc, n):
        if np.linalg.norm(tn) < 1e-9:
            continue
        for v in t:
            key = (v, c)
            if key not in seen:
                seen[key] = len(OUT['P'])
                p = V[v]
                OUT['P'].append(p)
                OUT['N'].append(N[v])
                OUT['U'].append(uv(p) if uv and c == 'face' else WHITE)
                OUT['C'].append(COL['white' if c == 'face' else c])
                w = sorted(((x, k) for k, x in wf(p).items() if x > 1e-3), reverse=True)[:4]
                s = sum(x for x, _ in w)
                w = [(x / s, JN[k]) for x, k in w] + [(0, 0)] * (4 - len(w))
                OUT['W'].append([x for x, _ in w])
                OUT['J'].append([k for _, k in w])
            IDX.append(seen[key])


def loft(R, col, wf, caps=(1, 1), uv=None, xf=None):
    R = np.asarray(R, float)
    if xf:
        R = xf(R)
    n, m, _ = R.shape
    V = list(R.reshape(-1, 3))
    ctr = list(np.repeat(R.mean(1), m, axis=0))
    F = [(i * m + k, i * m + (k + 1) % m, (i + 1) * m + (k + 1) % m, (i + 1) * m + k) for i in range(n - 1) for k in range(m)]
    for end, c in ((0, caps[0]), (n - 1, caps[1])):
        if c:
            j = len(V)
            V.append(R[end].mean(0))
            ctr.append(R[1 if end == 0 else n - 2].mean(0))
            for k in range(m):
                f = (end * m + k, end * m + (k + 1) % m, j)
                F.append(f[::-1] if end == 0 else f)
    emit(V, F, col, wf, uv, np.array(ctr))


def ell(c, u, v, ru, rv, m=14):
    a = np.arange(m) / m * 2 * np.pi
    return np.array(c) + np.outer(np.cos(a) * ru, u) + np.outer(np.sin(a) * rv, v)


def vloft(rows, col, wf, m=14, **k):  # rows: cx, y, cz, rx, rz
    loft([ell((cx, y, cz), X, Z, rx, rz, m) for cx, y, cz, rx, rz in rows], col, wf, **k)


def tube(path, rad, col, wf, m=7, flat=1.0, wide=None, **k):
    path = np.array(path, float)
    R = []
    for i, p in enumerate(path):
        t = path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]
        t /= np.linalg.norm(t)
        w = np.array(wide if wide is not None else (X if abs(t[0]) < .8 else Z), float)
        w -= t * w.dot(t)
        w /= np.linalg.norm(w)
        R.append(ell(p, w, np.cross(t, w), rad[i], rad[i] * flat, m))
    loft(R, col, wf, **k)


def bez(a, b, c, n):
    t = np.linspace(0, 1, n)[:, None]
    return (1 - t) ** 2 * np.array(a) + 2 * t * (1 - t) * np.array(b) + t * t * np.array(c)


# ---------- body ----------
def limbs(s):
    wl = lambda p: w_leg('l' if s > 0 else 'r', p)  # cuffs may cross the middle, so the side is explicit
    # trousers with a torn knee
    rows = [(.935, .080, .092), (.90, .092, .100), (.82, .091, .098), (.70, .081, .088), (.62, .073, .081), (.575, .072, .081),
            (.535, .069, .077), (.49, .073, .078), (.43, .074, .080), (.36, .080, .085), (.32, .080, .085)]

    def pc(i, c):
        return 'skin' if .535 < c[1] < .575 and c[2] > .052 and abs(abs(c[0]) - .088) < .05 else 'pants'
    vloft([(s * .088, y, -.03 * ss(.6 - y, 0, .5), rx, rz) for y, rx, rz in rows], pc, wl, 16)
    cuff = ((.375, .076), (.378, .084), (.365, .087), (.30, .089), (.288, .086), (.288, .076), (.31, .06))
    vloft([(s * .088, y, -.02, r, r * 1.04) for y, r in cuff], 'cuff', wl, 16, caps=(0, 0))
    shin = ((.36, -.018, .05, .055), (.27, -.03, .05, .058), (.18, -.036, .040, .046), (.11, -.038, .035, .044), (.07, -.036, .036, .048))
    vloft([(s * .089, y, cz, rx, rz) for y, cz, rx, rz in shin], 'skin', wl, 12)
    # foot + sandal
    foot = ((-.095, .016, .018), (-.085, .030, .032), (-.055, .037, .042), (-.015, .039, .047), (.03, .041, .038), (.08, .046, .027),
            (.125, .047, .020), (.16, .041, .016), (.18, .026, .011))
    loft([ell((s * .089, .024 + ry, fz), X, Y, rx, ry, 12) for fz, rx, ry in foot], 'skin', w_foot)

    def sole(y, k):
        a = np.arange(18) / 18 * 2 * np.pi
        sx = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** .75
        sz = np.sin(a)
        return np.c_[s * .089 + sx * (.047 + .006 * sz) * k, np.full(18, y), .043 + sz * .155 * k]
    loft([sole(.0, .97), sole(.004, 1), sole(.024, 1), sole(.027, .97)], 'sandal', w_foot)
    for q in (1, -1):
        tube([(s * .089, .058, .135), (s * .089 + q * .028, .068, .09), (s * .089 + q * .050, .045, .04), (s * .089 + q * .050, .02, .02)],
             [.009, .011, .011, .010], 'sandal', w_foot, 6)
    # sleeve + rib cuff (yellow badge on the left arm)
    S = [(.07, .062, 1.39, -.03), (.11, .084, 1.405, -.04), (.15, .087, 1.418, -.052), (.19, .082, 1.43, -.062), (.235, .078, 1.438, -.065),
         (.28, .074, 1.441, -.066), (.33, .073, 1.441, -.067), (.38, .071, 1.441, -.068), (.41, .075, 1.441, -.069), (.432, .069, 1.441, -.07),
         (.455, .075, 1.441, -.069), (.50, .073, 1.441, -.069), (.55, .077, 1.438, -.068), (.60, .082, 1.434, -.067), (.635, .083, 1.433, -.066),
         (.655, .070, 1.437, -.066), (.658, .045, 1.44, -.066)]

    def sc(i, c):
        return 'scarf' if s > 0 and .235 < c[0] < .33 and c[1] > 1.46 and c[2] > -.055 else 'jacket'
    loft([ell((s * x, y, zz), Y, Z, r, r * .94, 14) for x, r, y, zz in S], sc, w_arm)
    rib = ((.645, .045), (.652, .052), (.668, .049), (.682, .052), (.698, .049), (.705, .034))
    loft([ell((s * x, 1.44, -.066), Y, Z, r, r, 12) for x, r in rib], 'rib', w_arm)
    # relaxed hand, rigid on the hand bone
    palm = ((.69, .026, .030, 1.44), (.72, .023, .036, 1.44), (.755, .021, .043, 1.438), (.785, .018, .043, 1.434), (.80, .012, .038, 1.431))
    loft([ell((s * x, y, -.064), Y, Z, ry, rz, 10) for x, ry, rz, y in palm], 'skin', w_hand)
    for fz, L in ((-.034, .82), (-.012, 1.0), (.011, 1.05), (.033, .95)):
        p = np.array([.788, 1.433, -.064 + fz])
        path = [p.copy()]
        for ang, l in ((-18, .036), (-48, .030), (-72, .024)):
            a = np.radians(ang)
            p = p + np.array([np.cos(a), np.sin(a), 0]) * l * L
            path.append(p.copy())
        tube([(s * a, b, c) for a, b, c in path], [.0125, .012, .0105, .007], 'skin', w_hand, 6)
    tube([(s * .72, 1.43, -.035), (s * .752, 1.418, -.012), (s * .785, 1.402, 0), (s * .805, 1.388, .003)], [.014, .0135, .012, .008], 'skin', w_hand, 6)


def torso():
    vloft([(0, y, -.008, rx, rz) for y, rx, rz in ((.85, .10, .075), (.875, .15, .100), (.93, .162, .108), (1.0, .145, .10), (1.04, .13, .09))], 'pants', w_torso, 18)
    vloft([(0, y, -.008, rx, rz) for y, rx, rz in ((.915, .158, .106), (.925, .163, .113), (1.0, .152, .107), (1.1, .140, .102), (1.2, .138, .103),
                                                  (1.3, .140, .105), (1.39, .125, .095), (1.45, .085, .075))], 'shirt', w_torso, 18, caps=(0, 1))
    # jacket: open-front shell
    JK = np.array([(.965, .158, .112), (.975, .166, .120), (.995, .163, .118), (1.015, .168, .122), (1.03, .190, .140), (1.06, .195, .143),
                   (1.12, .187, .138), (1.20, .178, .133), (1.28, .176, .132), (1.35, .175, .128), (1.40, .158, .118), (1.44, .125, .104),
                   (1.475, .10, .094), (1.50, .10, .098)])
    M, TH = 26, .014

    def arc(y, rx, rz, d):
        a = np.linspace(np.radians(25), np.radians(335), M)
        return np.c_[np.sin(a) * (rx - d), np.full(M, y), -.012 + np.cos(a) * (rz - d)]
    V = np.vstack([np.vstack([arc(*r, 0), arc(*r, TH)[::-1]]) for r in JK])
    mid = np.vstack([np.vstack([arc(*r, TH / 2), arc(*r, TH / 2)[::-1]]) for r in JK])
    m = 2 * M
    F = [(i * m + k, i * m + (k + 1) % m, (i + 1) * m + (k + 1) % m, (i + 1) * m + k) for i in range(len(JK) - 1) for k in range(m)]
    n_side = len(F)
    F += [(k, m - 1 - k, m - 2 - k, k + 1) for k in range(M - 1)]

    def jc(i, c):
        ring, k = divmod(i, m)
        return 'rib' if i >= n_side or ring < 3 or k in (M - 1, m - 1) else 'jacket'
    emit(V, F, jc, w_torso, None, mid)

    def patch(az, y, w, h, col, lift=.008):
        g = []
        for t in (-.5, 0, .5):
            for u in (-.5, .5):
                yy = y + u * h
                rx, rz = (np.interp(yy, JK[:, 0], JK[:, i]) for i in (1, 2))
                a = np.radians(az) + t * w / .15
                g.append((np.sin(a) * (rx + lift), yy, -.012 + np.cos(a) * (rz + lift)))
        emit(g, [(0, 2, 3, 1), (2, 4, 5, 3)], col, w_torso, None, np.array(g) * [0, 1, 0])
    patch(50, 1.265, .085, .085, 'jackd')
    patch(50, 1.30, .085, .026, 'shirt', .011)
    for az in (48, -48):
        patch(az, 1.09, .018, .075, 'jackd')
    vloft([(0, y, z, r, r) for y, z, r in ((1.40, -.01, .06), (1.47, -.008, .052), (1.56, .0, .05))], 'skin', w_torso, 10)


def scarf():
    def torus(y, rx, rz, tr, tilt):
        M, n = 20, 9
        R = []
        for k in range(M):
            a = k / M * 2 * np.pi
            d = np.array([np.sin(a), 0, np.cos(a)])
            bump = 1 + .08 * np.sin(3 * a + y * 40)
            R.append(ell((np.sin(a) * rx, y - tilt * np.cos(a), -.006 + np.cos(a) * rz), d, Y, tr * .85 * bump, tr * bump, n))
        R = np.array(R)
        F = [(i * n + k, i * n + (k + 1) % n, ((i + 1) % M) * n + (k + 1) % n, ((i + 1) % M) * n + k) for i in range(M) for k in range(n)]
        emit(R.reshape(-1, 3), F, 'scarf', lambda p: {'spine_03': .6, 'neck_01': .4}, None, np.repeat(R.mean(1), n, axis=0))
    torus(1.445, .125, .118, .046, .022)
    torus(1.492, .105, .104, .038, .012)
    tube([(-.055, 1.445, .135), (-.066, 1.40, .152), (-.072, 1.33, .152), (-.074, 1.25, .155), (-.076, 1.17, .162), (-.078, 1.13, .165)],
         [.036, .044, .045, .045, .046, .047], 'scarf', w_tail, 10, flat=.32, wide=X)
    for k in range(5):
        x = -.112 + k * .017
        tube([(x, 1.135, .165), (x - .002, 1.085, .168)], [.0075, .005], 'scarfd', w_tail, 5)


def head():
    HS, O = 1.08, np.array([0, 1.512, 0])

    def xf(R):
        return (np.asarray(R, float) - O) * HS + O
    rows = np.array([(1.508, .015, .082, .012), (1.518, .040, .064, .036), (1.545, .071, .040, .067), (1.575, .093, .020, .092), (1.61, .108, .008, .109),
                     (1.65, .116, .003, .118), (1.69, .118, 0, .121), (1.73, .113, -.002, .118), (1.765, .097, -.004, .102), (1.79, .064, -.005, .07), (1.802, .02, -.005, .02)])
    R = []
    for t in np.linspace(0, len(rows) - 1, 23):
        y, rx, cz, rz = [np.interp(t, np.arange(len(rows)), rows[:, i]) for i in range(4)]
        R.append(ell((0, y, cz), X, Z, rx, rz, 24))
    X0, Y0, S = .13 * HS, 1.505, .262 * HS
    loft(R, lambda i, c: 'face' if c[2] > .03 and 1.515 < c[1] < 1.78 and abs(c[0]) < .12 else 'skin', w_head,
         uv=lambda p: ((p[0] + X0) / (2 * X0), 1 - (p[1] - Y0) / S), xf=xf)
    emit(xf([(-.011, 1.600, .116), (.011, 1.600, .116), (0, 1.632, .116), (0, 1.606, .126)]), [(0, 1, 3), (1, 2, 3), (2, 0, 3)], 'skin', w_head, None,
         np.tile(xf([0, 1.6, .05]), (4, 1)))
    for s in (1, -1):
        loft([ell((s * x, 1.635, -.005), Y, Z, ry, rz, 8) for x, ry, rz in ((.105, .030, .018), (.122, .036, .022), (.130, .026, .015))], 'skin', w_head, xf=xf)
    # hair cap
    M = 24
    R = []
    c0 = np.array([0, 1.69, -.012])
    for j in range(9):
        r = []
        for k in range(M):
            a = k / M * 2 * np.pi
            low = np.interp(np.cos(a), [-1, -.3, .25, .6, 1], [2.15, 2.0, 1.62, 1.16, 1.10])
            th = .06 + (low - .06) * j / 8
            r.append(c0 + np.array([np.sin(a) * np.sin(th) * .133, np.cos(th) * .140, np.cos(a) * np.sin(th) * .142]))
        R.append(r)
    loft(R, 'hair', w_head, caps=(1, 0), xf=xf)
    mid = xf(np.array([0, 1.69, -.01]))

    def spike(a, b, c, w, flat=.45):
        P = xf(bez(a, b, c, 5))
        wide = np.cross(P[-1] - P[0], P[1] - mid)
        if np.linalg.norm(wide) < 1e-5:
            wide = X
        tube(P, np.array([.95, 1, .8, .48, .02]) * w, 'hair', w_head, 6, flat=flat, wide=wide, caps=(1, 0))
    # fringe
    for bx, tx, ty, w in ((-.092, -.112, 1.640, .030), (-.055, -.070, 1.662, .030), (-.018, -.028, 1.648, .028), (.016, .022, 1.628, .030), (.052, .056, 1.664, .030), (.090, .112, 1.642, .030)):
        spike((bx * .8, 1.775, .085), (bx * 1.05, 1.740, .134), (tx, ty, .128 + .01 * (abs(tx) < .06)), w)
    for s in (1, -1):
        spike((s * .105, 1.73, .055), (s * .145, 1.67, .075), (s * .122, 1.572, .072), .027)
        spike((s * .085, 1.765, .06), (s * .128, 1.71, .10), (s * .116, 1.612, .098), .032)
        spike((s * .112, 1.72, .02), (s * .152, 1.66, .02), (s * .150, 1.560, .012), .034)
        spike((s * .112, 1.70, -.04), (s * .16, 1.65, -.05), (s * .176, 1.575, -.06), .038)
        spike((s * .10, 1.75, 0), (s * .16, 1.735, 0), (s * .212, 1.755, -.01), .034)
        spike((s * .11, 1.71, -.02), (s * .165, 1.69, -.03), (s * .205, 1.665, -.03), .036)
    # crown: broad, swept locks
    for a, b, c, w in (
            ((-.05, 1.77, .05), (-.07, 1.845, .075), (-.14, 1.858, .06), .052), ((.0, 1.78, .06), (-.01, 1.855, .085), (-.075, 1.885, .07), .052),
            ((.05, 1.77, .05), (.06, 1.85, .075), (.035, 1.905, .06), .050), ((.07, 1.76, .04), (.12, 1.82, .05), (.15, 1.852, .03), .050),
            ((-.08, 1.76, 0), (-.14, 1.81, 0), (-.195, 1.825, -.02), .052), ((-.04, 1.78, -.01), (-.07, 1.87, -.01), (-.13, 1.905, -.04), .054),
            ((.02, 1.78, 0), (.03, 1.88, -.01), (.0, 1.925, -.05), .054), ((.06, 1.77, -.01), (.10, 1.85, -.02), (.115, 1.895, -.06), .054),
            ((.09, 1.75, -.03), (.15, 1.79, -.04), (.20, 1.80, -.07), .050), ((0, 1.77, -.06), (0, 1.86, -.11), (-.03, 1.87, -.17), .056),
            ((.06, 1.75, -.07), (.09, 1.81, -.13), (.11, 1.815, -.19), .054), ((-.06, 1.75, -.07), (-.09, 1.81, -.13), (-.12, 1.81, -.18), .054),
            ((.03, 1.72, -.10), (.04, 1.76, -.18), (.05, 1.735, -.235), .054), ((-.04, 1.72, -.10), (-.05, 1.75, -.18), (-.06, 1.72, -.235), .054),
            ((.09, 1.72, -.07), (.15, 1.72, -.14), (.18, 1.69, -.18), .050), ((-.09, 1.72, -.07), (-.15, 1.72, -.14), (-.18, 1.685, -.18), .050)):
        spike(a, b, c, w, .55)
    # back of the head
    for x in (-.085, -.03, .03, .085):
        spike((x, 1.69, -.12), (x * 1.15, 1.66, -.19), (x * 1.5, 1.60, -.205), .040)
    for x in (-.095, -.05, 0, .05, .095):
        spike((x, 1.64, -.09), (x * 1.1, 1.58, -.145), (x * 1.2, 1.515, -.125), .036)


# ---------- skeleton ----------
names = [A['nodes'][i]['name'] for i in A['skins'][0]['joints']]
keep = [n for n in names if not n.startswith(('index', 'middle', 'ring', 'pinky', 'thumb', 'ball_leaf'))]
byname = {n.get('name'): n for n in A['nodes']}
idx = {n: i for i, n in enumerate(keep)}


def q2m(n):
    x, y, z, w = n.get('rotation', [0, 0, 0, 1])
    M = np.eye(4)
    M[:3, :3] = [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                 [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]
    M[:3, :3] *= np.array(n.get('scale', [1, 1, 1]))
    M[:3, 3] = n.get('translation', [0, 0, 0])
    return M


nodes = []
for n in keep:
    s = byname[n]
    nodes.append({k: s[k] for k in ('name', 'translation', 'rotation', 'scale') if k in s})
    ch = [idx[A['nodes'][c]['name']] for c in s.get('children', []) if A['nodes'][c].get('name') in idx]
    if ch:
        nodes[-1]['children'] = ch
par = {c: i for i, n in enumerate(nodes) for c in n.get('children', [])}
arm = {k: v for k, v in byname['Armature'].items() if k in ('name', 'translation', 'rotation', 'scale')}


def world(i):
    return (world(par[i]) if i in par else q2m(arm)) @ q2m(nodes[i])


for s, sg in (('l', 1), ('r', -1)):
    u = idx['upperarm_' + s]
    W = world(u)
    W[0, 3] -= sg * SHOULDER
    nodes[u]['translation'] = [float(v) for v in (np.linalg.inv(world(par[u])) @ W)[:3, 3]]


def m2q(R):
    K = np.array([[R[0, 0] - R[1, 1] - R[2, 2], 0, 0, 0], [R[0, 1] + R[1, 0], R[1, 1] - R[0, 0] - R[2, 2], 0, 0],
                  [R[0, 2] + R[2, 0], R[1, 2] + R[2, 1], R[2, 2] - R[0, 0] - R[1, 1], 0],
                  [R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1], R[0, 0] + R[1, 1] + R[2, 2]]]) / 3
    return [float(v) for v in np.linalg.eigh(K)[1][:, 3]]


prev = 'spine_03'
for n, pos in (('scarf_1', (-.066, 1.42, .15)), ('scarf_2', (-.073, 1.31, .153)), ('scarf_3', (-.075, 1.21, .158))):  # rest axes = world axes
    p = idx[prev]
    W = np.eye(4)
    W[:3, 3] = pos
    L = np.linalg.inv(world(p)) @ W
    idx[n] = len(nodes)
    nodes.append({'name': n, 'translation': [float(v) for v in L[:3, 3]], 'rotation': m2q(L[:3, :3])})
    nodes[p].setdefault('children', []).append(idx[n])
    par[idx[n]] = p
    prev = n
JN.update(idx)
nj = len(nodes)

for s in (1, -1):
    limbs(s)
torso()
scarf()
head()

# ---------- write GLB ----------
bn = bytearray()
views = []
accs = []


def pad():
    while len(bn) % 4:
        bn.append(0)


def add(arr, typ, ct, mm=False, target=None):
    d = np.asarray(arr, CT[ct])
    pad()
    v = {'buffer': 0, 'byteOffset': len(bn), 'byteLength': d.nbytes}
    if target:
        v['target'] = target
    views.append(v)
    bn.extend(d.tobytes())
    a = {'bufferView': len(views) - 1, 'componentType': ct, 'count': len(d), 'type': typ}
    if mm:
        f = d.reshape(len(d), -1)
        a['min'] = [float(x) for x in f.min(0)]
        a['max'] = [float(x) for x in f.max(0)]
    accs.append(a)
    return len(accs) - 1


VB = 34962
at = {'POSITION': add(OUT['P'], 'VEC3', 5126, True, VB), 'NORMAL': add(OUT['N'], 'VEC3', 5126, target=VB), 'TEXCOORD_0': add(OUT['U'], 'VEC2', 5126, target=VB),
      'COLOR_0': add(OUT['C'], 'VEC3', 5126, target=VB), 'JOINTS_0': add(OUT['J'], 'VEC4', 5121, target=VB), 'WEIGHTS_0': add(OUT['W'], 'VEC4', 5126, target=VB)}
ind = add(np.array(IDX), 'SCALAR', 5125, target=34963)
ibm = add(np.array([np.linalg.inv(world(i)).T.reshape(16) for i in range(nj)]), 'MAT4', 5126)
anims = []
cache = {}
for j, b, cl in ((A, Abin, CLIPS1), (B, Bbin, CLIPS2)):
    for a in j['animations']:
        if a['name'] not in cl:
            continue
        ch = []
        sm = []
        for c in a['channels']:
            n = j['nodes'][c['target']['node']].get('name')
            path = c['target']['path']
            if n not in idx or path == 'scale' or (path == 'translation' and n not in ('root', 'pelvis')):
                continue
            s = a['samplers'][c['sampler']]
            t = acc(j, b, s['input'])
            v = acc(j, b, s['output'])
            if len(v) == len(t) and len(v) > 1 and np.ptp(v, axis=0).max() < 1e-5:
                t, v = t[:1], v[:1]
            k = t.tobytes()
            if k not in cache:
                cache[k] = add(t.reshape(-1), 'SCALAR', 5126, True)
            sm.append({'input': cache[k], 'output': add(v, 'VEC4' if path == 'rotation' else 'VEC3', 5126), 'interpolation': s.get('interpolation', 'LINEAR')})
            ch.append({'sampler': len(sm) - 1, 'target': {'node': idx[n], 'path': path}})
        anims.append({'name': a['name'], 'channels': ch, 'samplers': sm})
pad()
png = open(sys.argv[3], 'rb').read()
views.append({'buffer': 0, 'byteOffset': len(bn), 'byteLength': len(png)})
bn.extend(png)
pad()
nodes.append({'name': 'Kai', 'mesh': 0, 'skin': 0})
arm['children'] = [idx['root'], nj]
nodes.append(arm)
G = {'asset': {'version': '2.0', 'generator': 'build_kai.py'}, 'scene': 0, 'scenes': [{'nodes': [nj + 1]}], 'nodes': nodes,
     'meshes': [{'name': 'Kai', 'primitives': [{'attributes': at, 'indices': ind, 'material': 0}]}],
     'materials': [{'name': 'Kai', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 1}}],
     'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987}], 'images': [{'bufferView': len(views) - 1, 'mimeType': 'image/png'}],
     'skins': [{'joints': list(range(nj)), 'inverseBindMatrices': ibm, 'skeleton': idx['root']}], 'animations': anims, 'accessors': accs, 'bufferViews': views,
     'buffers': [{'byteLength': len(bn)}]}
js = json.dumps(G, separators=(',', ':')).encode()
js += b' ' * (-len(js) % 4)
with open(sys.argv[4], 'wb') as f:
    f.write(struct.pack('<III', 0x46546c67, 2, 28 + len(js) + len(bn)) + struct.pack('<II', len(js), 0x4e4f534a) + js + struct.pack('<II', len(bn), 0x4e4942) + bytes(bn))
print('verts', len(OUT['P']), 'tris', len(IDX) // 3, 'joints', nj, 'clips', [a['name'] for a in anims], 'KB', (28 + len(js) + len(bn)) // 1024)
