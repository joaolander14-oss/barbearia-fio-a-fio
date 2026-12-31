# Converte o ICT-FaceKit (USC ICT, licença MIT) no arquivo de rostos do jogo.
#   python gerar_rostos.py <pasta FaceXModel>
import sys, json, struct, numpy as np
from scipy.optimize import least_squares
P = sys.argv[1]
def obj(nome):
    V, F = [], []
    for l in open(f'{P}/{nome}.obj'):
        if l.startswith('v '): V.append(l.split()[1:4])
        elif l.startswith('f '): F.append([int(a.split('/')[0]) - 1 for a in l.split()[1:]])
    return np.array(V, 'f8'), F
N, F = obj('generic_neutral_mesh')
NM = 100
modos = np.array([obj(f'identity{i:03d}')[0] - N for i in range(NM)])
NB = 64   # rostos base do jogo

LM = [1225,1888,1052,367,1719,1722,2199,1447,966,3661,4390,3927,3924,2608,3272,4088,3443,268,493,1914,2044,1401,3615,4240,4114,2734,2509,978,4527,4942,4857,1140,2075,1147,4269,3360,1507,1542,1537,1528,1518,1511,3742,3751,3756,3721,3725,3732,5708,5695,2081,0,4275,6200,6213,6346,6461,5518,5957,5841,5702,5711,5533,6216,6207,6470,5517,5966]

# partes usadas: rosto+cabeça+pescoço, boca por dentro, cavidade dos olhos, cílios
partes = [(0, 11144, 0), (11144, 13226, 1), (13226, 14034, 2), (25304, 26384, 3)]
tri, parte_de_tri = [], []
for a, b, p in partes:
    for f in F[a:b]:
        for k in range(1, len(f) - 1): tri.append((f[0], f[k], f[k + 1])); parte_de_tri.append(p)
tri = np.array(tri); parte_de_tri = np.array(parte_de_tri)

# ---------- alinhar com a cabeça do jogo ----------
R = .13
olho = [N[21451:23021].mean(0), N[23021:24591].mean(0)]
olho_c = (olho[0] + olho[1]) / 2
boca = (N[LM[62]] + N[LM[66]]) / 2
sobr = (N[LM[19]] + N[LM[24]]) / 2
def suave(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def cranio(d):   # raio da cabeça antiga (sem o rosto): o cabelo foi calibrado nele
    x, y, z = d.T
    return 1 + .025 * suave(.2, .9, y) * suave(.5, -.5, z) - .03 * np.exp(-((np.abs(x) - .85) / .2) ** 2 - ((y - .2) / .25) ** 2) * suave(-.2, .5, z) - .05 * suave(-.4, -.9, y) * suave(.1, -.7, z)
dirs = []
for y in (.99, .9, .75, .6, .45, .3, .15, 0):
    for az in range(-180, 180, 18):
        a = np.radians(az)
        if (abs(az) < 75 and y < .62) or (60 < abs(az) < 125 and y < .3): continue
        h = np.sqrt(1 - y * y); dirs.append((np.sin(a) * h, y, np.cos(a) * h))
dirs = np.array(dirs)
T = tri[parte_de_tri == 0]; A = N[T[:, 0]]; E1 = N[T[:, 1]] - A; E2 = N[T[:, 2]] - A
def raios(c, D):
    res = []
    s = c - A; q = np.cross(s, E1); tq = np.einsum('ij,ij->i', E2, q)
    for d in D:
        p = np.cross(d, E2); det = np.einsum('ij,ij->i', E1, p)
        inv = 1 / np.where(np.abs(det) < 1e-9, 1e-9, det)
        u = np.einsum('ij,ij->i', s, p) * inv; v = (q @ d) * inv; t = tq * inv
        ok = (u >= 0) & (v >= 0) & (u + v <= 1) & (t > 0)
        res.append(t[ok].max() if ok.any() else 0)
    return np.array(res)
def direcao(g): return g / np.linalg.norm(g)
def erro(q):
    s = np.array(q[:3]); c = np.array([0, q[3], q[4]])
    D = dirs / s; D /= np.linalg.norm(D, axis=1)[:, None]
    r = np.linalg.norm(raios(c, D)[:, None] * D * s, axis=1)
    o = direcao((olho[0] - c) * s); o2 = direcao((olho[1] - c) * s)
    return np.r_[(r / (R * cranio(dirs)) - 1) * 1.0,
                 12 * ((o[1] + o2[1]) / 2 - .105), 6 * (abs(np.arctan2(o[0], o[2])) - np.radians(19)),
                 12 * (direcao((boca - c) * s)[1] + .456), 5 * (direcao((sobr - c) * s)[1] - .28),
                 4 * (s / s.mean() - 1)]
q0 = [R / 9.5] * 3 + [olho_c[1] - 1.0, 0]
sol = least_squares(erro, q0, x_scale=[.002, .002, .002, 1, 1], diff_step=1e-4, max_nfev=40)
s = sol.x[:3]; c = np.array([0, sol.x[3], sol.x[4]])
print('escala', s.round(5), 'centro', c.round(2))
e = erro(sol.x); n = len(dirs)
print('cranio: erro médio', np.abs(e[:n]).mean().round(3), 'máx', np.abs(e[:n]).max().round(3))
for nome, p in (('olho', olho[0]), ('boca', boca), ('sobrancelha', sobr), ('ponta do nariz', N[LM[30]]), ('queixo', N[LM[8]])):
    d = direcao((p - c) * s); print(nome, d.round(3), 'az', np.degrees(np.arctan2(d[0], d[2])).round(1), 'r', np.linalg.norm((p - c) * s).round(4))

# ---------- salvar ----------
usados = np.unique(tri)
novo = -np.ones(len(N), int); novo[usados] = np.arange(len(usados))
tri2 = novo[tri]
base = ((N[usados] - c) * s).astype('<f4')
# rostos base: entre 4000 combinações das variações escaneadas, as 64 mais diferentes entre si
rng = np.random.default_rng(7)
W = np.clip(rng.standard_normal((4000, NM)) * np.where(np.arange(NM) < 12, 1.15, .8), -2.3, 2.3)
face = modos[:, :6706].reshape(NM, -1)
Df = (W @ face).astype('f4')
tam = np.linalg.norm(Df, axis=1)
cand = np.flatnonzero(tam < np.percentile(tam, 93))
esc_ = [cand[np.argmin(tam[cand])]]
dist = np.linalg.norm(Df[cand] - Df[esc_[0]], axis=1)
while len(esc_) < NB:
    i = cand[dist.argmax()]; esc_.append(i)
    dist = np.minimum(dist, np.linalg.norm(Df[cand] - Df[i], axis=1))
md = np.array([np.tensordot(W[i], modos[:, usados], 1) for i in esc_]) * s
# ordena do mais delicado (mandíbula estreita, testa lisa) ao mais pesado
def marca(d):
    P_ = base + d
    g = lambda k: P_[novo[LM[k]]]
    return (g(12)[0] - g(4)[0]) + 1.5 * ((g(19)[2] + g(24)[2]) / 2 - g(27)[2]) + .5 * (g(27)[1] - g(8)[1])
md = md[np.argsort([marca(d) for d in md])]
d0 = [np.linalg.norm(md[i] - md[j], axis=1).mean() for i in range(NB) for j in range(i)]
print('rostos base', NB, 'diferença média mínima (mm)', round(min(d0) * 1000, 2))
esc = (np.abs(md).max(axis=(1, 2)) / 32000).astype('<f4')
mq = np.round(md / esc[:, None, None]).astype('<i2')
parte_v = np.zeros(len(usados), 'u1')
for p in range(4): parte_v[tri2[parte_de_tri == p].ravel()] = p
uv = None
cab = dict(nv=len(usados), nt=len(tri2), nm=NB,
           lm=[int(novo[i]) for i in LM],
           olhos=[((o - c) * s).round(6).tolist() for o in olho],
           raioOlho=float(np.linalg.norm(N[21451:22221] - olho[0], axis=1).mean() * s.mean()))
assert min(cab['lm']) >= 0
j = json.dumps(cab).encode(); j += b' ' * (-len(j) % 4)
blob = struct.pack('<I', len(j)) + j + base.tobytes() + tri2.astype('<u2').tobytes()
blob += b'\0' * (-len(blob) % 4) + esc.tobytes() + mq.tobytes() + parte_v.tobytes()
open('../modelos/rosto.bin', 'wb').write(blob)
print('vértices', len(usados), 'triângulos', len(tri2), 'bytes', len(blob), 'raio do olho', round(cab['raioOlho'], 4))
