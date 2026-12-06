# Genera la balanza de la portada (albogred) en Blender: geometría procedural detallada a partir de una balanza
# de plata real (pie cuadrilobulado con gallones, nudo de hojas, columna acanalada, capitel, horquilla con eje,
# cruz con volutas, cadenas de eslabones y platos con borde enrollado) y las pesas «SUS PROBLEMAS» (hierro
# fundido) y «NUESTRAS SOLUCIONES» (latón). Hornea la oclusión ambiental y la curvatura en el color de vértice
# (R = oclusión, G = curvatura, B = letras) y exporta un GLB. Coordenadas como en Three.js: Y arriba, Z hacia la cámara.
#   python gen.py [--preview] [--views=full,hub,base,weights,sol,tip] [--nobake]   (mejor con make.sh; ver README.md)
import bpy, bmesh, math, os, sys, time
import numpy as np
from mathutils import Vector

T0 = time.time()
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out'); os.makedirs(OUT, exist_ok=True)
FONT = os.path.join(HERE, 'fonts', 'Cinzel-Bold.ttf')
PREVIEW = '--preview' in sys.argv
NOBAKE = '--nobake' in sys.argv
bpy.ops.wm.read_factory_settings(use_empty=True)
SC = bpy.context.scene
TAU = 2 * np.pi

ARM, PIVOT_Y, DROP, PAN_R = 2.05, 4.05, 2.25, 0.86
HANG_Y = 0.07            # punto de cuelgue respecto al eje de la cruz
PAN_Y = -DROP            # fondo del plato respecto al punto de cuelgue


def log(*a):
    print(f'[{time.time() - T0:6.1f}s]', *a, flush=True)


# ---------------------------------------------------------------- utilidades de malla
def to_bl(v):
    v = np.asarray(v, float)
    return np.stack([v[..., 0], -v[..., 2], v[..., 1]], -1)


def from_bl(v):
    v = np.asarray(v, float)
    return np.stack([v[..., 0], v[..., 2], -v[..., 1]], -1)


def smoothstep(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def chaikin(P, it=3, closed=False):
    P = np.asarray(P, float)
    for _ in range(it):
        if closed:
            Q, R = P, np.roll(P, -1, 0)
            M = np.empty((2 * len(Q), P.shape[1])); M[0::2] = .75 * Q + .25 * R; M[1::2] = .25 * Q + .75 * R; P = M
        else:
            Q, R = P[:-1], P[1:]
            M = np.empty((2 * len(Q), P.shape[1])); M[0::2] = .75 * Q + .25 * R; M[1::2] = .25 * Q + .75 * R
            P = np.vstack([P[:1], M, P[-1:]])
    return P


def resample(P, step):
    P = np.asarray(P, float)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    n = max(2, int(np.ceil(d[-1] / step)) + 1)
    s = np.linspace(0, d[-1], n)
    return np.stack([np.interp(s, d, P[:, k]) for k in range(P.shape[1])], 1)


def profile(pts, it=3, step=None):
    P = chaikin(pts, it)
    return resample(P, step) if step else P


def faces_from_grid(idx, wrap_u=True, wrap_v=False):
    V, U = idx.shape
    nu = np.r_[1:U, 0] if wrap_u else np.arange(1, U)
    cu = np.arange(U) if wrap_u else np.arange(U - 1)
    rows = np.arange(V - 1)
    a = idx[rows][:, cu]; b = idx[rows][:, nu]
    c = idx[rows + 1][:, nu]; d = idx[rows + 1][:, cu]
    q = np.stack([a, b, c, d], -1).reshape(-1, 4)
    if wrap_v:
        q2 = np.stack([idx[-1][cu], idx[-1][nu], idx[0][nu], idx[0][cu]], -1)
        q = np.vstack([q, q2])
    return q


def lathe(prof, U=128, mod=None, phase=0.0):
    """Revolución alrededor de Y. prof: (V,2) [r, y] de abajo arriba; θ=0 mira a +Z, θ=π/2 a +X."""
    prof = np.asarray(prof, float); V = len(prof)
    th = np.arange(U) / U * TAU + phase
    R = np.repeat(prof[:, :1], U, 1); Y = np.repeat(prof[:, 1:2], U, 1); TH = np.repeat(th[None], V, 0)
    if mod is not None:
        R, Y = mod(TH, R, Y)
    v = np.stack([R * np.sin(TH), Y, R * np.cos(TH)], -1).reshape(-1, 3)
    idx = np.arange(V * U).reshape(V, U)
    return v, faces_from_grid(idx)


def frames(P, up=(0, 0, 1)):
    P = np.asarray(P, float)
    T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    N = np.zeros_like(P)
    n = np.cross(up, T[0])
    if np.linalg.norm(n) < 1e-6: n = np.cross((1, 0, 0), T[0])
    N[0] = n / np.linalg.norm(n)
    for i in range(1, len(P)):
        n = N[i - 1] - np.dot(N[i - 1], T[i]) * T[i]
        N[i] = n / np.linalg.norm(n)
    return T, N, np.cross(T, N)


def sweep(P, prof, scale=1.0, up=(0, 0, 1), caps=True, closed=False, twist=None):
    """Barrido de un perfil cerrado prof (M,2) a lo largo de P (N,3). scale: escalar, (N,) o (N,2)."""
    P = np.asarray(P, float); prof = np.asarray(prof, float); Np, M = len(P), len(prof)
    T, N, B = frames(P, up)
    s = np.asarray(scale, float)
    if s.ndim == 0: s = np.full((Np, 2), float(s))
    elif s.ndim == 1: s = np.stack([s, s], 1)
    px = np.repeat(prof[None, :, 0], Np, 0); py = np.repeat(prof[None, :, 1], Np, 0)
    if twist is not None:
        tw = np.asarray(twist, float)[:, None]
        px, py = px * np.cos(tw) - py * np.sin(tw), px * np.sin(tw) + py * np.cos(tw)
    v = P[:, None, :] + (s[:, None, 0:1] * px[..., None]) * N[:, None, :] + (s[:, None, 1:2] * py[..., None]) * B[:, None, :]
    v = v.reshape(-1, 3)
    idx = np.arange(Np * M).reshape(Np, M)
    f = faces_from_grid(idx, wrap_u=True, wrap_v=closed).tolist()
    if caps and not closed:
        c0 = len(v); c1 = c0 + 1
        v = np.vstack([v, P[0], P[-1]])
        for j in range(M):
            k = (j + 1) % M
            f.append([c0, idx[0, k], idx[0, j]])
            f.append([c1, idx[-1, j], idx[-1, k]])
    return v, f


def circle(n, rx=1.0, ry=None):
    a = np.arange(n) / n * TAU
    return np.stack([rx * np.cos(a), (ry if ry is not None else rx) * np.sin(a)], 1)


def superellipse(n, rx, ry, p=2.6):
    a = np.arange(n) / n * TAU
    c, s = np.cos(a), np.sin(a)
    return np.stack([rx * np.sign(c) * np.abs(c) ** (2 / p), ry * np.sign(s) * np.abs(s) ** (2 / p)], 1)


def sphere(c, r, lat=10, lon=16, sy=1.0):
    ph = np.linspace(0, np.pi, lat + 1)
    prof = np.stack([np.sin(ph) * r, -np.cos(ph) * r * sy], 1)
    v, f = lathe(prof, lon)
    return v + np.asarray(c, float), f


def torus(R, r, U=48, V=12):
    """Toro en el plano XY (eje Z)."""
    u = np.arange(U) / U * TAU; w = np.arange(V) / V * TAU
    uu, ww = np.meshgrid(u, w, indexing='ij')
    v = np.stack([(R + r * np.cos(ww)) * np.cos(uu), (R + r * np.cos(ww)) * np.sin(uu), r * np.sin(ww)], -1).reshape(-1, 3)
    idx = np.arange(U * V).reshape(U, V)
    return v, faces_from_grid(idx, True, True)


def rot(axis, ang):
    axis = np.asarray(axis, float); axis = axis / np.linalg.norm(axis)
    x, y, z = axis; c, s = math.cos(ang), math.sin(ang); C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s],
                     [y * x * C + z * s, c + y * y * C, y * z * C - x * s],
                     [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])


def xf(v, M=None, t=(0, 0, 0)):
    v = np.asarray(v, float)
    if M is not None: v = v @ np.asarray(M).T
    return v + np.asarray(t, float)


class Part:
    def __init__(self):
        self.V, self.F, self.M, self.n = [], [], [], 0

    def add(self, v, f, weld=True, mask=0.0):
        v = np.asarray(v, float).reshape(-1, 3)
        f = [list(x) for x in (f.tolist() if isinstance(f, np.ndarray) else f)]
        if weld:
            key = np.round(v / 1e-6).astype(np.int64)
            _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
            inv = inv.reshape(-1)
            v = v[first]
            g = []
            for face in f:
                out = []
                for i in face:
                    j = int(inv[i])
                    if not out or out[-1] != j: out.append(j)
                if len(out) > 1 and out[0] == out[-1]: out.pop()
                if len(out) >= 3 and len(set(out)) == len(out): g.append(out)
            f = g
        self.V.append(v)
        self.M.append(np.full(len(v), float(mask)))
        self.F.extend([[i + self.n for i in face] for face in f])
        self.n += len(v)
        return self

    def build(self, name, mat, origin=(0, 0, 0)):
        V = np.vstack(self.V) - np.asarray(origin, float)
        me = bpy.data.meshes.new(name)
        me.from_pydata(to_bl(V).tolist(), [], self.F)
        me.update()
        bm = bmesh.new(); bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me); bm.free()
        me.shade_smooth()
        mk = np.concatenate(self.M) if self.M else np.zeros(len(me.vertices))
        if len(mk) == len(me.vertices):
            at = me.attributes.new('mask', 'FLOAT', 'POINT'); at.data.foreach_set('value', mk)
        ob = bpy.data.objects.new(name, me)
        SC.collection.objects.link(ob)
        ob.location = Vector(to_bl(np.asarray(origin, float)).tolist())
        me.materials.append(mat)
        log(f'{name}: {len(me.vertices)} vértices, {len(me.polygons)} caras')
        return ob


def text_mesh(s, size, depth, bevel=0.0018, spacing=1.0, line=1.0):
    cu = bpy.data.curves.new('txt', 'FONT')
    cu.body = s; cu.font = bpy.data.fonts.load(FONT); cu.size = size
    cu.extrude = depth / 2; cu.bevel_depth = 0; cu.bevel_resolution = 0; cu.resolution_u = 5
    cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.space_character = spacing; cu.space_line = line
    ob = bpy.data.objects.new('txt', cu); SC.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    v = np.array([x.co[:] for x in me.vertices]); f = [list(p.vertices) for p in me.polygons]
    v[:, 0] -= (v[:, 0].min() + v[:, 0].max()) / 2; v[:, 1] -= (v[:, 1].min() + v[:, 1].max()) / 2
    bpy.data.objects.remove(ob); bpy.data.curves.remove(cu); bpy.data.meshes.remove(me)
    return v, f   # coordenadas del texto: X a lo largo, Y arriba, Z grosor (−depth/2…depth/2)


def wrap_text(v, R, y0, front=0.0, sink=0.003):
    """Envuelve un texto plano alrededor de un cilindro de radio R (eje Y), centrado en el ángulo `front`."""
    v = np.asarray(v, float)
    depth = v[:, 2].max() - v[:, 2].min()
    rad = R - sink + (v[:, 2] - v[:, 2].min()) / max(depth, 1e-9) * (depth + sink)
    phi = front + v[:, 0] / R
    return np.stack([rad * np.sin(phi), v[:, 1] + y0, rad * np.cos(phi)], 1)


def material(name, rgb, metal, rough):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*rgb, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    return m


M_SILVER = material('silver', (0.92, 0.92, 0.93), 1.0, 0.16)
M_IRON = material('iron', (0.035, 0.034, 0.033), 0.55, 0.6)
M_BRASS = material('brass', (0.95, 0.72, 0.38), 1.0, 0.2)


# ================================================================ PIE + COLUMNA (fijo)
def lobes4(TH):
    return (0.5 + 0.5 * np.cos(4 * (TH - np.pi / 4))) ** 4          # cuatro lóbulos a 45°


def base_part():
    p = Part()
    FOOT_Y = 0.045
    # Pie cuadrilobulado: zócalo, escalón y cúpula en cimacio con gallones
    pts = [[0, FOOT_Y], [0.98, FOOT_Y], [1.04, FOOT_Y + 0.008], [1.065, FOOT_Y + 0.04], [1.06, FOOT_Y + 0.075],
           [1.0, FOOT_Y + 0.095], [0.95, FOOT_Y + 0.1], [0.93, FOOT_Y + 0.125], [0.905, FOOT_Y + 0.16],
           [0.86, FOOT_Y + 0.175], [0.8, FOOT_Y + 0.19], [0.7, FOOT_Y + 0.235], [0.58, FOOT_Y + 0.3],
           [0.48, FOOT_Y + 0.37], [0.4, FOOT_Y + 0.44], [0.345, FOOT_Y + 0.5], [0.33, FOOT_Y + 0.545],
           [0.36, FOOT_Y + 0.57], [0.375, FOOT_Y + 0.605], [0.35, FOOT_Y + 0.635], [0.27, FOOT_Y + 0.65],
           [0.24, FOOT_Y + 0.68], [0, FOOT_Y + 0.68]]
    prof = profile(pts, 3, 0.017)

    def mod(TH, R, Y):
        lob = lobes4(TH)
        foot = 1 - smoothstep(FOOT_Y + 0.12, FOOT_Y + 0.42, Y)
        R2 = R * (1 + 0.24 * lob * foot)
        band = smoothstep(FOOT_Y + 0.2, FOOT_Y + 0.26, Y) * (1 - smoothstep(FOOT_Y + 0.46, FOOT_Y + 0.53, Y))
        gad = (0.5 + 0.5 * np.cos(28 * TH)) ** 1.6 - 0.35
        R2 = R2 + 0.022 * band * gad
        return R2, Y
    p.add(*lathe(prof, 192, mod))
    # Cuentas en el borde del zócalo, siguiendo los lóbulos
    n = 84
    th = np.arange(n) / n * TAU
    rr = 0.975 * (1 + 0.24 * lobes4(th) * (1 - smoothstep(FOOT_Y + 0.12, FOOT_Y + 0.42, FOOT_Y + 0.1)))
    for t_, r_ in zip(th, rr):
        p.add(*sphere((r_ * np.sin(t_), FOOT_Y + 0.112, r_ * np.cos(t_)), 0.021, 5, 8))
    # Cuentas del collarín
    for k in range(40):
        a = k / 40 * TAU
        p.add(*sphere((0.37 * np.sin(a), FOOT_Y + 0.605, 0.37 * np.cos(a)), 0.016, 5, 8))
    # Patas de bollo bajo los lóbulos
    for k in range(4):
        a = np.pi / 4 + k * np.pi / 2
        p.add(*sphere((1.13 * np.sin(a), FOOT_Y * 0.5 + 0.004, 1.13 * np.cos(a)), 0.085, 10, 18, sy=0.32))

    # Nudo en forma de jarrón con hojas de acanto
    Y0 = FOOT_Y + 0.68
    pts = [[0, Y0 - 0.01], [0.23, Y0 - 0.01], [0.245, Y0 + 0.02], [0.2, Y0 + 0.05], [0.17, Y0 + 0.07], [0.2, Y0 + 0.12],
           [0.26, Y0 + 0.21], [0.285, Y0 + 0.29], [0.27, Y0 + 0.36], [0.22, Y0 + 0.42], [0.16, Y0 + 0.46],
           [0.13, Y0 + 0.49], [0.155, Y0 + 0.51], [0.16, Y0 + 0.545], [0.125, Y0 + 0.565], [0, Y0 + 0.565]]
    prof = profile(pts, 3, 0.011)

    def leaves(TH, R, Y):
        out = np.zeros_like(R)
        for row, (n, ph, y1, y2, w0, amp) in enumerate([(8, 0.0, Y0 + 0.08, Y0 + 0.43, 0.28, 0.026), (8, np.pi / 8, Y0 + 0.07, Y0 + 0.3, 0.2, 0.018)]):
            d = np.angle(np.exp(1j * (TH * n - ph * n))) / n               # distancia angular al eje de la hoja
            t = np.clip((Y - y1) / (y2 - y1), 0, 1)
            inside = (Y > y1) & (Y < y2)
            w = w0 * np.sin(np.pi * np.clip(t * 0.92 + 0.08, 0, 1)) ** 0.7 * (1 - 0.85 * t) * (1 + 0.18 * np.sin(Y * 260))
            w = np.maximum(w, 1e-4)
            x = np.clip(np.abs(d) / w, 0, 1)
            leaf = (1 - x * x) * inside * smoothstep(0, 0.05, t) * (1 - smoothstep(0.93, 1.0, t))
            vein = np.exp(-(d / 0.018) ** 2) * inside * (1 - t)
            curl = smoothstep(0.75, 1.0, t) * 0.6
            out = np.maximum(out, amp * leaf * (1 + curl) - 0.008 * vein * leaf)
        return R + out, Y
    p.add(*lathe(prof, 192, leaves))

    # Columna acanalada (con un poco de éntasis) y anillos
    Y1, Y2 = Y0 + 0.555, 3.6
    pts = [[0, Y1], [0.115, Y1], [0.125, Y1 + 0.02], [0.115, Y1 + 0.045], [0.098, Y1 + 0.055],
           [0.094, Y1 + 0.09], [0.095, Y1 + 0.16], [0.096, (Y1 + Y2) / 2], [0.092, Y2 - 0.16], [0.09, Y2 - 0.09],
           [0.094, Y2 - 0.055], [0.11, Y2 - 0.045], [0.12, Y2 - 0.02], [0.11, Y2], [0, Y2]]
    prof = profile(pts, 3)
    prof = np.vstack([resample(prof[prof[:, 1] < Y1 + 0.2], 0.008), resample(prof[(prof[:, 1] >= Y1 + 0.2) & (prof[:, 1] <= Y2 - 0.2)], 0.12), resample(prof[prof[:, 1] > Y2 - 0.2], 0.008)])

    def flutes(TH, R, Y):
        f = smoothstep(Y1 + 0.085, Y1 + 0.13, Y) * (1 - smoothstep(Y2 - 0.13, Y2 - 0.085, Y))
        g = np.clip(np.cos(16 * TH), 0, 1) ** 0.7
        return R - 0.011 * f * g, Y
    p.add(*lathe(prof, 160, flutes))

    # Capitel: campana con hojitas y ábaco
    pts = [[0, Y2 - 0.005], [0.105, Y2 - 0.005], [0.1, Y2 + 0.03], [0.11, Y2 + 0.08], [0.14, Y2 + 0.14], [0.17, Y2 + 0.18],
           [0.185, Y2 + 0.2], [0.18, Y2 + 0.225], [0.15, Y2 + 0.235], [0.14, Y2 + 0.255], [0, Y2 + 0.255]]
    prof = profile(pts, 3, 0.006)

    def capleaves(TH, R, Y):
        d = np.angle(np.exp(1j * TH * 8)) / 8
        t = np.clip((Y - Y2 - 0.02) / 0.17, 0, 1)
        w = 0.3 * (1 - 0.7 * t) + 0.02
        leaf = (1 - np.clip(np.abs(d) / w, 0, 1) ** 2) * (t > 0) * (t < 1) * np.sin(np.pi * t) ** 0.5
        return R + 0.014 * leaf, Y
    p.add(*lathe(prof, 128, capleaves))

    # Horquilla: dos mejillas delante y detrás de la cruz, con el eje y sus tuercas
    YT = Y2 + 0.25
    for s in (-1, 1):
        outline = [[-0.075, YT - 0.02], [0.075, YT - 0.02]]
        for a in np.linspace(0, np.pi, 17):
            outline.append([0.075 * np.cos(a), PIVOT_Y + 0.075 * np.sin(a)])
        outline = np.array(outline)
        sh = chaikin(np.vstack([outline, outline[:1]]), 2, closed=False)[:-1]
        # Losa con cantos redondeados: anillos de contorno encogidos hacia dentro
        layers = []
        for z, k in [(-1, 0.012), (-0.7, 0.003), (0.7, 0.003), (1, 0.012)]:
            c = sh.mean(0)
            layers.append(np.column_stack([c + (sh - c) * (1 - k / 0.075), np.full(len(sh), z)]))
        thick = 0.017
        zc = s * (0.084 + thick)
        V = []
        for L in layers:
            V.append(np.column_stack([L[:, 0], L[:, 1], zc + L[:, 2] * thick]))
        V = np.vstack(V)
        M = len(sh)
        idx = np.arange(len(V)).reshape(4, M)
        f = faces_from_grid(idx).tolist()
        c0 = len(V); c1 = c0 + 1
        cen = sh.mean(0)
        V = np.vstack([V, [cen[0], cen[1], zc - thick], [cen[0], cen[1], zc + thick]])
        for j in range(M):
            k = (j + 1) % M
            f.append([c0, idx[0, k], idx[0, j]]); f.append([c1, idx[3, j], idx[3, k]])
        p.add(V, f)
        # Tuerca abombada del eje
        nut = profile([[0, 0], [0.045, 0], [0.047, 0.01], [0.04, 0.022], [0.022, 0.032], [0, 0.035]], 2)
        v, f = lathe(nut, 48)
        v = xf(v, rot((1, 0, 0), s * np.pi / 2), (0, PIVOT_Y, s * (0.084 + 2 * thick)))
        p.add(v, f)
    # Eje
    v, f = lathe([[0, -0.13], [0.018, -0.13], [0.018, 0.13], [0, 0.13]], 24)
    p.add(xf(v, rot((1, 0, 0), np.pi / 2), (0, PIVOT_Y, 0)), f)
    return p


# ================================================================ CRUZ (gira en el eje)
def beam_part():
    p = Part()
    # Disco central con roseta delante y detrás (torno sobre el eje Z)
    pts = [[0, -0.07], [0.05, -0.07], [0.075, -0.064], [0.13, -0.062], [0.152, -0.05], [0.16, 0], [0.152, 0.05],
           [0.13, 0.062], [0.075, 0.064], [0.05, 0.07], [0, 0.07]]
    prof = profile(pts, 3, 0.006)

    def rosette(TH, R, Y):
        face = np.sign(Y) * smoothstep(0.055, 0.062, np.abs(Y))
        pet = (0.5 + 0.5 * np.cos(12 * TH)) ** 2 * smoothstep(0.06, 0.08, R) * (1 - smoothstep(0.115, 0.14, R))
        boss = (1 - smoothstep(0.0, 0.05, R)) * 0.012
        return R, Y + face * (0.011 * pet + boss)
    v, f = lathe(prof, 144, rosette)
    p.add(xf(v, rot((1, 0, 0), np.pi / 2)), f)

    # Brazos: barrido acanalado que sube hacia las puntas y acaba en voluta, de la que cuelga el plato
    sec = superellipse(28, 1.0, 1.0, 2.4)
    ang = np.arange(28) / 28 * TAU
    rib = np.exp(-(np.angle(np.exp(1j * (ang - np.pi / 2))) / 0.32) ** 2) + np.exp(-(np.angle(np.exp(1j * (ang + np.pi / 2))) / 0.32) ** 2)
    sec = sec * (1 + 0.16 * rib - 0.05 * np.cos(2 * ang) ** 8)[:, None]   # nervio delante y detrás
    for s in (-1, 1):
        cx, cy, r0 = ARM, HANG_Y + 0.095, 0.095
        body = np.array([[0.06, 0.0], [0.3, -0.02], [0.62, -0.035], [0.95, -0.025], [1.25, 0.01], [1.52, 0.065],
                         [1.72, 0.12], [1.86, 0.16]])
        # Voluta: arranca por arriba del centro (cx, cy), da la vuelta por fuera y se enrolla hacia dentro
        a = np.linspace(np.pi * 0.86, -np.pi * 1.55, 70)
        rr = r0 * (1 - 0.5 * (np.pi * 0.86 - a) / (np.pi * 2.41))
        vol = np.stack([cx + rr * np.cos(a), cy + rr * np.sin(a)], 1)
        path2 = np.vstack([body, vol])
        path2 = chaikin(path2, 2)
        path2 = resample(path2, 0.018)
        t = np.linspace(0, 1, len(path2))
        L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path2, axis=0), axis=1))]
        L = L / L[-1]
        h = 0.078 - 0.032 * L - 0.014 * smoothstep(0.78, 1.0, L)    # semialto
        d = 0.05 - 0.016 * L - 0.01 * smoothstep(0.78, 1.0, L)      # semifondo
        ring = 0.32 * np.exp(-((L - 0.06) / 0.012) ** 2) + 0.26 * np.exp(-((L - 0.44) / 0.012) ** 2) + 0.2 * np.exp(-((L - 0.7) / 0.01) ** 2)
        h *= 1 + ring; d *= 1 + ring                                   # collarines
        P = np.column_stack([s * path2[:, 0], path2[:, 1], np.zeros(len(path2))])
        v, f = sweep(P, sec, np.stack([h, d], 1))
        p.add(v, f)
        p.add(*sphere((s * (cx + rr[-1] * np.cos(a[-1]) * 0.6), cy + rr[-1] * np.sin(a[-1]) * 0.6, 0), 0.026, 8, 14))
        # Voluta inferior junto al disco (C de adorno bajo el brazo)
        a = np.linspace(np.pi * 0.95, -np.pi * 1.2, 50)
        rr = 0.075 * (1 - 0.55 * (np.pi * 0.95 - a) / (np.pi * 2.15))
        c2 = np.array([0.36, -0.12])
        lead = np.array([[0.12, -0.07], [0.22, -0.085]])
        pathc = np.vstack([lead, np.stack([c2[0] + rr * np.cos(a), c2[1] + rr * np.sin(a)], 1)])
        pathc = resample(chaikin(pathc, 2), 0.015)
        Lc = np.linspace(0, 1, len(pathc))
        hh = 0.034 * (1 - 0.55 * Lc); dd = 0.028 * (1 - 0.45 * Lc)
        P = np.column_stack([s * pathc[:, 0], pathc[:, 1], np.zeros(len(pathc))])
        p.add(*sweep(P, circle(16), np.stack([hh, dd], 1)))
        # Voluta superior que abraza el remate
        a = np.linspace(-np.pi * 0.1, np.pi * 1.9, 50)
        rr = 0.06 * (1 - 0.5 * (a + np.pi * 0.1) / (np.pi * 2.0))
        c3 = np.array([0.23, 0.215])
        lead = np.array([[0.07, 0.13], [0.15, 0.15]])
        patht = np.vstack([lead, np.stack([c3[0] + rr * np.cos(-a + np.pi), c3[1] + rr * np.sin(-a + np.pi) * -1], 1)])
        patht = resample(chaikin(patht, 2), 0.014)
        Lt = np.linspace(0, 1, len(patht))
        P = np.column_stack([s * patht[:, 0], patht[:, 1], np.zeros(len(patht))])
        p.add(*sweep(P, circle(14), np.stack([0.029 * (1 - 0.5 * Lt), 0.025 * (1 - 0.4 * Lt)], 1)))

    # Remate (jarrón, bola y aguja) sobre el disco
    pts = [[0, 0.13], [0.052, 0.13], [0.062, 0.15], [0.05, 0.175], [0.036, 0.19], [0.045, 0.215], [0.07, 0.26],
           [0.08, 0.31], [0.068, 0.36], [0.04, 0.39], [0.034, 0.405], [0.046, 0.42], [0.046, 0.435], [0.03, 0.445],
           [0.05, 0.475], [0.054, 0.505], [0.04, 0.535], [0.022, 0.56], [0.012, 0.6], [0.005, 0.645], [0, 0.66]]
    prof = profile(pts, 3, 0.006)

    def flute(TH, R, Y):
        band = smoothstep(0.22, 0.25, Y) * (1 - smoothstep(0.33, 0.37, Y))
        return R - 0.006 * band * np.clip(np.cos(12 * TH), 0, 1) ** 0.7, Y
    p.add(*lathe(prof, 96, flute))
    return p


# ================================================================ PLATOS CON CADENAS (cuelgan de las puntas)
def chain_link(L=0.092, W=0.052, r=0.0115):
    a = W / 2 - r; b = L / 2 - r - a
    pts = []
    for t in np.linspace(0, np.pi, 7): pts.append([a * np.cos(t), b + a * np.sin(t)])
    for t in np.linspace(np.pi, 2 * np.pi, 7): pts.append([a * np.cos(t), -b + a * np.sin(t)])
    path = np.array(pts)
    P = np.column_stack([path[:, 0], path[:, 1], np.zeros(len(path))])
    v, f = sweep(P, circle(7), r, up=(0, 0, 1), caps=False, closed=True)
    return v, f, L - 2 * r


def chain(p, A, B, link):
    v0, f0, pitch = link
    A = np.asarray(A, float); B = np.asarray(B, float)
    d = B - A; dist = np.linalg.norm(d); d /= dist
    n = max(2, int(round(dist / pitch)))
    step = dist / n
    ex = np.cross(d, (0, 0, 1)); ex /= np.linalg.norm(ex); ez = np.cross(ex, d)
    for k in range(n):
        c = A + d * (k + 0.5) * step
        X, Z = (ex, ez) if k % 2 == 0 else (ez, -ex)
        M = np.column_stack([X, d * (step / pitch), Z])
        p.add(v0 @ M.T + c, f0, weld=False)


def pan_part(side):
    p = Part()
    # Arandela que abraza la voluta y anilla de la que salen las cadenas
    v, f = torus(0.05, 0.012, 40, 10)
    p.add(xf(v, rot((0, 1, 0), np.pi / 2), (0, -0.025, 0)), f)
    v, f = torus(0.042, 0.011, 40, 10)
    p.add(xf(v, None, (0, -0.118, 0)), f)
    top = np.array([0, -0.152, 0])
    # Plato: doble pared con borde enrollado, llano para que se vean las pesas
    pts = [[0, PAN_Y], [0.28, PAN_Y], [0.3, PAN_Y + 0.01], [0.33, PAN_Y + 0.012], [0.55, PAN_Y + 0.03],
           [0.7, PAN_Y + 0.062], [0.8, PAN_Y + 0.105], [0.85, PAN_Y + 0.14], [0.875, PAN_Y + 0.16], [0.89, PAN_Y + 0.178],
           [0.88, PAN_Y + 0.195], [0.856, PAN_Y + 0.19], [0.838, PAN_Y + 0.17], [0.79, PAN_Y + 0.125],
           [0.69, PAN_Y + 0.08], [0.54, PAN_Y + 0.052], [0.4, PAN_Y + 0.04], [0.2, PAN_Y + 0.034], [0, PAN_Y + 0.032]]
    prof = profile(pts, 3, 0.016)
    p.add(*lathe(prof, 160))
    # Orejetas en el borde y cadenas
    link = chain_link()
    for k, a in enumerate([np.pi, np.pi / 3, -np.pi / 3]):       # atrás, delante-derecha, delante-izquierda
        dx, dz = np.sin(a), np.cos(a)
        lug = np.array([dx * 0.905, PAN_Y + 0.222, dz * 0.905])
        v, f = torus(0.03, 0.009, 28, 8)
        M = rot((0, 1, 0), a + np.pi / 2)
        p.add(xf(v, M, lug), f)
        v, f = sphere((dx * 0.877, PAN_Y + 0.195, dz * 0.877), 0.022, 6, 10)
        p.add(v, f)
        chain(p, top + (np.array([dx, 0, dz]) * 0.02), lug + np.array([0, 0.022, 0]), link)
    return p


# ================================================================ PESAS
def iron_weight(R, H, words=None):
    p = Part()
    pts = [[0, 0], [R - 0.03, 0], [R - 0.006, 0.006], [R, 0.025], [R - 0.004, H * 0.35], [R - 0.009, H - 0.035],
           [R - 0.018, H - 0.008], [R - 0.04, H], [R - 0.055, H - 0.004], [R - 0.062, H - 0.012], [R * 0.3, H - 0.014],
           [0, H - 0.014]]
    prof = profile(pts, 3, 0.008)
    rng = np.random.default_rng(int(R * 1000))
    noise = rng.normal(0, 1, (8, 8))

    def cast(TH, R_, Y):
        # pequeñas irregularidades de fundición
        side = (R_ > R * 0.6).astype(float)
        bead = np.exp(-((Y - 0.06) / 0.008) ** 2) * side * 0.006
        return R_ + bead, Y
    p.add(*lathe(prof, 128, cast))
    t = None
    if words:
        v, f = text_mesh(words, 0.088, 0.012, 0.0016, 1.06, 0.9)
        t = Part().add(wrap_text(v, R - 0.006, H * 0.56, 0.0), f, weld=False, mask=1.0)
    return p, t


def brass_weight(R=0.35, words=None):
    p = Part()
    H = 0.5
    pts = [[0, 0], [R - 0.025, 0], [R - 0.004, 0.006], [R, 0.025], [R + 0.004, 0.05], [R - 0.004, 0.065],
           [R - 0.012, 0.08], [R - 0.008, 0.12], [R, H * 0.55], [R - 0.006, H - 0.05], [R - 0.03, H - 0.01],
           [R - 0.09, H + 0.012], [0.16, H + 0.03], [0.12, H + 0.06], [0.105, H + 0.085], [0.13, H + 0.1],
           [0.15, H + 0.15], [0.145, H + 0.2], [0.11, H + 0.235], [0.06, H + 0.255], [0.04, H + 0.27],
           [0.05, H + 0.285], [0.03, H + 0.305], [0, H + 0.31]]
    prof = profile(pts, 3, 0.009)
    p.add(*lathe(prof, 128))
    t = None
    if words:
        v, f = text_mesh(words, 0.082, 0.011, 0.0015, 1.06, 0.92)
        t = Part().add(wrap_text(v, R - 0.003, 0.285, 0.0), f, weld=False, mask=1.0)
    return p, t


# ================================================================ montaje
log('modelando…')
base = base_part().build('base', M_SILVER)
bp = beam_part(); bp.V = [np.vstack(bp.V) + np.array([0, PIVOT_Y, 0])]
beam = bp.build('beam', M_SILVER, (0, PIVOT_Y, 0))
pans = []
for side, name in ((-1, 'panL'), (1, 'panR')):
    pp = pan_part(side)
    V = np.vstack(pp.V)
    hang = np.array([side * ARM, PIVOT_Y + HANG_Y, 0])
    pp.V = [V + hang]
    pans.append(pp.build(name, M_SILVER, hang))
# Las letras se hacen aparte para hornear: así no ensucian de oclusión el cuerpo de la pesa (luego se unen)
weights, texts = [], {}
for name, (body, txt), mat in [('w_prob1', iron_weight(0.4, 0.34, 'SUS\nPROBLEMAS'), M_IRON),
                               ('w_prob2', iron_weight(0.32, 0.26), M_IRON),
                               ('w_prob3', iron_weight(0.25, 0.2), M_IRON),
                               ('w_sol', brass_weight(0.4, 'NUESTRAS\nSOLUCIONES'), M_BRASS)]:
    ob = body.build(name, mat); weights.append(ob)
    if txt: texts[ob] = txt.build(name + '_txt', mat)
# Pesas colocadas en los platos (solo para la vista previa; en la web las mueve el código)
floorY = PIVOT_Y + HANG_Y + PAN_Y + 0.032
stack = 0
for w, h in zip(weights[:3], (0.34, 0.26, 0.2)):
    w.location = Vector(to_bl(np.array([-ARM, floorY + stack, 0])).tolist()); stack += h - 0.014
weights[3].location = Vector(to_bl(np.array([ARM, floorY, 0])).tolist())
for w, t in texts.items(): t.location = w.location.copy()

# ---------------------------------------------------------------- horneado de oclusión y curvatura
def curvature(me):
    n = len(me.vertices)
    co = np.empty(n * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    nor = np.empty(n * 3); me.vertices.foreach_get('normal', nor); nor = nor.reshape(-1, 3)
    e = np.empty(len(me.edges) * 2, np.int64); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2)
    d = co[e[:, 1]] - co[e[:, 0]]; dn = nor[e[:, 1]] - nor[e[:, 0]]
    k = (d * dn).sum(1) / np.maximum((d * d).sum(1), 1e-12)
    acc = np.zeros(n); cnt = np.zeros(n)
    np.add.at(acc, e[:, 0], k); np.add.at(acc, e[:, 1], k); np.add.at(cnt, e[:, 0], 1); np.add.at(cnt, e[:, 1], 1)
    k = acc / np.maximum(cnt, 1)
    for _ in range(2):   # suavizado
        acc = np.zeros(n); np.add.at(acc, e[:, 0], k[e[:, 1]]); np.add.at(acc, e[:, 1], k[e[:, 0]])
        k = 0.5 * k + 0.5 * acc / np.maximum(cnt, 1)
    return 0.5 + 0.5 * np.tanh(k * 0.035)


def set_colors(ob, ao):
    me = ob.data
    curv = curvature(me)
    col = np.ones((len(me.vertices), 4), np.float32)
    col[:, 0] = ao; col[:, 1] = curv; col[:, 2] = 0
    if 'mask' in me.attributes:
        mk = np.empty(len(me.vertices)); me.attributes['mask'].data.foreach_get('value', mk); col[:, 2] = mk
    for a in list(me.color_attributes): me.color_attributes.remove(a)
    ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    ca.data.foreach_set('color', col.ravel())
    me.color_attributes.active_color = ca
    me.attributes.default_color_name = 'Col'


ground = None
if not NOBAKE:
    SC.render.engine = 'CYCLES'
    SC.cycles.device = 'CPU'
    SC.cycles.samples = 128
    SC.world = bpy.data.worlds.new('w')
    SC.world.light_settings.distance = 0.45
    SC.render.bake.target = 'VERTEX_COLORS'
    gm = bpy.data.meshes.new('ground')
    gm.from_pydata(to_bl(np.array([[-4, 0, -4], [4, 0, -4], [4, 0, 4], [-4, 0, 4]])).tolist(), [], [[0, 1, 2, 3]])
    ground = bpy.data.objects.new('ground', gm); SC.collection.objects.link(ground)
    groups = [([base, beam] + pans, [ground, base, beam] + pans)]
    for w in weights:
        groups.append(([w], [w]))                                  # cuerpo, sin sus letras
        if w in texts: groups.append(([texts[w]], [w, texts[w]]))  # letras, con el cuerpo
    for targets, visible in groups:
        for ob in SC.collection.objects: ob.hide_render = ob not in visible
        for ob in targets:
            me = ob.data
            ca = me.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = ca
            bpy.ops.object.select_all(action='DESELECT')
            ob.select_set(True); bpy.context.view_layer.objects.active = ob
            bpy.ops.object.bake(type='AO')
            ao = np.empty(len(me.vertices) * 4, np.float32); ca.data.foreach_get('color', ao)
            set_colors(ob, ao.reshape(-1, 4)[:, 0])
            log('horneado', ob.name, 'oclusión media', float(ao.reshape(-1, 4)[:, 0].mean()))
    for ob in SC.collection.objects: ob.hide_render = False
    bpy.data.objects.remove(ground)
else:
    for ob in [base, beam] + pans + weights + list(texts.values()):
        set_colors(ob, np.ones(len(ob.data.vertices)))
for w, t in texts.items():   # une las letras a su pesa
    bpy.ops.object.select_all(action='DESELECT')
    t.select_set(True); w.select_set(True); bpy.context.view_layer.objects.active = w
    bpy.ops.object.join()

# ---------------------------------------------------------------- exportación
# Cada pieza se exporta con su origen en su propio eje (la cruz en el suyo, cada plato en su punto de cuelgue y cada
# pesa en el centro de su base), sin desplazamiento: el código las coloca. Así la compresión puede guardar su propia
# transformación en el nodo sin mezclarla con la posición.
saved = {ob.name: ob.location.copy() for ob in [base, beam] + pans + weights}
for ob in [base, beam] + pans + weights: ob.location = (0, 0, 0)
bpy.ops.object.select_all(action='DESELECT')
for ob in [base, beam] + pans + weights: ob.select_set(True)
out = os.path.join(OUT, 'balanza-raw.glb')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True, export_apply=True,
                          export_normals=True, export_texcoords=False, export_vertex_color='ACTIVE',
                          export_materials='EXPORT')
log('exportado', out, os.path.getsize(out) // 1024, 'KB')
for ob in [base, beam] + pans + weights: ob.location = saved[ob.name]

if PREVIEW:
    SC.render.engine = 'CYCLES'; SC.cycles.samples = 48; SC.cycles.use_denoising = False
    SC.render.resolution_x = 900; SC.render.resolution_y = 1000
    w = bpy.data.worlds.new('pw'); SC.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.05, 0.05, 0.06, 1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0
    for name, loc, energy, size in [('key', (4, -5, 7), 2200, 3), ('fill', (-6, -3, 4), 900, 4), ('rim', (0, 6, 6), 1200, 3), ('top', (0, 0, 9), 900, 5)]:
        ld = bpy.data.lights.new(name, 'AREA'); ld.energy = energy; ld.size = size
        lo = bpy.data.objects.new(name, ld); SC.collection.objects.link(lo); lo.location = loc
        d = Vector((0, 0, 2.4)) - lo.location; lo.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    cam = bpy.data.cameras.new('cam'); cam.lens = 60
    co = bpy.data.objects.new('cam', cam); SC.collection.objects.link(co); SC.camera = co
    views = [('full', (2.6, -12.5, 3.6), (0, 0, 2.45), 60, 900, 1000),
             ('hub', (0.5, -3.2, 4.4), (0, 0, 4.15), 60, 700, 500),
             ('base', (1.2, -3.6, 1.6), (0, 0, 0.6), 50, 700, 600),
             ('weights', (-1.2, -3.4, 2.4), (-2.05, 0, 2.2), 60, 600, 600),
             ('sol', (2.6, -3.0, 2.4), (2.05, 0, 2.2), 60, 600, 600),
             ('tip', (2.6, -1.4, 4.35), (2.05, 0, 4.2), 60, 600, 500)]
    only = [a.split('=')[1] for a in sys.argv if a.startswith('--views=')]
    only = only[0].split(',') if only else None
    for name, loc, look, lens, rx, ry in views:
        if only and name not in only: continue
        cam.lens = lens; SC.render.resolution_x = rx; SC.render.resolution_y = ry
        co.location = loc
        d = Vector(look) - co.location; co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        SC.render.filepath = os.path.join(OUT, f'pv-{name}.png')
        bpy.ops.render.render(write_still=True)
        log('vista previa', SC.render.filepath)
