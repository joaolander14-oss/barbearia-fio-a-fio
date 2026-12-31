// Cabeças realistas: malha do ICT-FaceKit (USC ICT, licença MIT; ver modelos/), com as variações
// de rostos escaneados misturadas ao acaso. Cada cliente ganha a sua, e o cabelo nasce nela.
import * as THREE from 'three';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const R = .13;

// ---------- arquivo gerado por ferramentas/gerar_rostos.py ----------
const buf = await (await fetch(new URL('../modelos/rosto.bin', import.meta.url))).arrayBuffer();
const tamCab = new DataView(buf).getUint32(0, true);
const CAB = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, tamCab)));
const { nv, nt, nm, lm } = CAB;
let off = 4 + tamCab;
const ler = (Tipo, n) => { const a = new Tipo(buf, off, n); off += a.byteLength; return a; };
const BASE = ler(Float32Array, nv * 3), TRI = ler(Uint16Array, nt * 3);
off = (off + 3) & ~3;
const ESC = ler(Float32Array, nm), MODOS = ler(Int16Array, nm * nv * 3), PARTE = ler(Uint8Array, nv);
// partes: 0 pele, 1 boca por dentro, 2 cavidade do olho, 3 cílios

// triângulos que ficam (o pescoço é cortado dentro da gola) e a costura da textura, atrás
const U = new Float32Array(nv), Vv = new Float32Array(nv);
for (let i = 0; i < nv; i++) {
  const x = BASE[i * 3], y = BASE[i * 3 + 1], z = BASE[i * 3 + 2], d = Math.hypot(x, y, z);
  U[i] = .25 + Math.atan2(x, z) / (Math.PI * 2); Vv[i] = 1 - Math.acos(clamp(y / d, -1, 1)) / Math.PI;
}
const origem = Array.from({ length: nv }, (_, i) => i), uvs = [];
for (let i = 0; i < nv; i++) uvs.push(U[i], Vv[i]);
const dobrados = new Map(), pele = [], cilios = [];
for (let t = 0; t < nt; t++) {
  const v = [TRI[t * 3], TRI[t * 3 + 1], TRI[t * 3 + 2]];
  if (v.every(i => BASE[i * 3 + 1] < -.188)) continue;
  if (Math.max(U[v[0]], U[v[1]], U[v[2]]) - Math.min(U[v[0]], U[v[1]], U[v[2]]) > .5) {
    for (let k = 0; k < 3; k++) if (U[v[k]] < .25) {
      const i = v[k];
      if (!dobrados.has(i)) { dobrados.set(i, origem.length); origem.push(i); uvs.push(U[i] + 1, Vv[i]); }
      v[k] = dobrados.get(i);
    }
  }
  (PARTE[TRI[t * 3]] === 3 ? cilios : pele).push(...v);
}
const NT = origem.length, UV = new Float32Array(uvs), INDICE = [...pele, ...cilios];

// ---------- tabela de raio por direção (usada por cabelo, colisões e marcações) ----------
const NA = 256, NY = 160;
function fazTabela(p) {
  const tab = new Float32Array(NA * NY);
  const q = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let t = 0; t < nt; t++) {
    if (PARTE[TRI[t * 3]] !== 0 || [0, 1, 2].some(k => p[TRI[t * 3 + k] * 3 + 1] < -.13)) continue;
    for (let k = 0; k < 3; k++) {
      const i = TRI[t * 3 + k] * 3, x = p[i], y = p[i + 1], z = p[i + 2], d = Math.hypot(x, y, z);
      q[k][0] = (Math.atan2(x, z) / Math.PI + 1) * .5 * NA; q[k][1] = (y / d + 1) * .5 * (NY - 1); q[k][2] = Math.min(1.42, d / R);
    }
    const [a, b, c] = q;
    if (Math.max(a[0], b[0], c[0]) - Math.min(a[0], b[0], c[0]) > NA / 2) for (const v of q) if (v[0] < NA / 2) v[0] += NA;
    const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(den) < 1e-9) continue;
    for (let j = Math.ceil(Math.min(a[1], b[1], c[1])); j <= Math.max(a[1], b[1], c[1]); j++)
      for (let i = Math.ceil(Math.min(a[0], b[0], c[0])); i <= Math.max(a[0], b[0], c[0]); i++) {
        const l1 = ((b[1] - c[1]) * (i - c[0]) + (c[0] - b[0]) * (j - c[1])) / den, l2 = ((c[1] - a[1]) * (i - c[0]) + (a[0] - c[0]) * (j - c[1])) / den, l3 = 1 - l1 - l2;
        if (l1 < -.02 || l2 < -.02 || l3 < -.02) continue;
        const r = l1 * a[2] + l2 * b[2] + l3 * c[2], o = j * NA + (i % NA);
        if (r > tab[o]) tab[o] = r;
      }
  }
  // tapa os buracos (embaixo do pescoço e no cocuruto) com os vizinhos
  for (let vez = 0, falta = 1; falta && vez < 90; vez++) {
    falta = 0;
    const novo = [];
    for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) {
      const o = j * NA + i;
      if (tab[o]) continue;
      let s = 0, n = 0;
      for (const v of [j * NA + (i + 1) % NA, j * NA + (i + NA - 1) % NA, j < NY - 1 ? o + NA : o, j > 0 ? o - NA : o]) if (tab[v]) { s += tab[v]; n++; }
      if (n) novo.push(o, s / n); else falta++;
    }
    for (let k = 0; k < novo.length; k += 2) tab[novo[k]] = novo[k + 1];
    if (novo.length) falta = 1;
  }
  return tab;
}
const PADRAO = fazTabela(BASE);
export function raio(x, y, z, tab = PADRAO) {
  const u = (Math.atan2(x, z) / Math.PI + 1) * .5 * NA, v = (clamp(y, -1, 1) + 1) * .5 * (NY - 1);
  const i = (u | 0) % NA, i2 = (i + 1) % NA, j = Math.min(NY - 2, v | 0), fu = u - (u | 0), fv = v - j, p = j * NA;
  return (tab[p + i] * (1 - fu) + tab[p + i2] * fu) * (1 - fv) + (tab[p + NA + i] * (1 - fu) + tab[p + NA + i2] * fu) * fv;
}
// ponto da pele numa direção
export function naPele(n, r0, fora = 0, tab) {
  const m = Math.hypot(n[0], n[1], n[2]), x = n[0] / m, y = n[1] / m, z = n[2] / m, r = r0 * raio(x, y, z, tab) + fora;
  return new THREE.Vector3(x * r, y * r, z * r);
}

// ---------- o rosto de cada um ----------
// nm rostos base, ordenados do mais delicado ao mais pesado; um segundo rosto entra de leve para variar
export const ROSTOS = nm;
export function sorteiaRosto(delicado) {
  const de = delicado === undefined ? 0 : delicado ? 0 : Math.round(nm * .3), ate = delicado ? Math.round(nm * .6) : nm;
  const um = () => de + Math.floor(Math.random() * (ate - de));
  return { a: um(), b: um(), t: Math.random() * .22 };
}

const mistura = (a, b, t) => a + (b - a) * t;
const ponto = (p, k) => new THREE.Vector3(p[lm[k] * 3], p[lm[k] * 3 + 1], p[lm[k] * 3 + 2]);
// empurrão localizado, para marcar sexo e idade
function infla(p, centro, raioB, fn) {
  const v = new THREE.Vector3();
  for (let i = 0; i < nv; i++) {
    v.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
    const q = v.distanceToSquared(centro) / (raioB * raioB);
    if (q > 5) continue;
    fn(v, Math.exp(-q)); p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z;
  }
}
function posicoes(pf) {
  const p = Float32Array.from(BASE), { a, b, t } = pf.rosto;
  for (const [m, q] of [[a, 1 - t], [b, t]]) { const k = q * ESC[m]; for (let i = 0, o = m * nv * 3; i < nv * 3; i++) p[i] += MODOS[o + i] * k; }
  const ponta = ponto(p, 30), queixo = ponto(p, 8);
  if (pf.mulher || pf.menino) {
    infla(p, ponta, .022, (v, k) => { v.z -= (pf.menino ? .006 : .0035) * k; v.x *= 1 - .12 * k; });
    for (const s of [19, 24]) infla(p, ponto(p, s), .022, (v, k) => { v.z -= .0028 * k; });
    for (const s of [4, 12]) infla(p, ponto(p, s), .035, (v, k) => { v.x *= 1 - .07 * k; });
    infla(p, queixo, .028, (v, k) => { v.z -= .002 * k; if (pf.menino) v.y += .006 * k; });
    if (pf.mulher) for (const s of [51, 57]) infla(p, ponto(p, s), .012, (v, k) => { v.z += .0022 * k; });
  }
  if (/Seu|Professor|Dona/.test(pf.nome)) {
    for (const s of [5, 11]) infla(p, ponto(p, s), .022, (v, k) => { v.y -= .0055 * k; v.x *= 1 + .03 * k; });   // papada
    for (const s of [51, 57]) infla(p, ponto(p, s), .012, (v, k) => { v.z -= .0016 * k; });                       // lábios finos
    infla(p, ponta, .018, (v, k) => { v.y -= .0022 * k; v.x *= 1 + .08 * k; });                                   // nariz
  }
  // abaixo do queixo o pescoço desce na largura do seu ponto mais fino, sem abrir para os ombros
  const N = 48, fino = new Float32Array(N).fill(.09), setor = i => ((Math.atan2(p[i], p[i + 2] + .015) / (2 * Math.PI) + 1) % 1) * N;
  for (let i = 0; i < nv * 3; i += 3) {
    if (PARTE[i / 3] || p[i + 1] > -.115 || p[i + 1] < -.165) continue;
    const k = Math.floor(setor(i)) % N, r = Math.hypot(p[i], p[i + 2] + .015);
    if (r < fino[k] && r > .045) fino[k] = r;
  }
  for (let v = 0; v < 6; v++) { const a = fino.slice(); for (let k = 0; k < N; k++) fino[k] = (a[(k + N - 1) % N] + 2 * a[k] + a[(k + 1) % N]) / 4; }
  for (let i = 0; i < nv * 3; i += 3) {
    const y = p[i + 1];
    if (y > -.11) continue;
    const x = p[i], z = p[i + 2] + .015, r = Math.hypot(x, z), a = setor(i), k = Math.floor(a), t = a - k;
    const alvo = mistura(fino[k % N], fino[(k + 1) % N], t), frente = Math.max(0, z / (r || 1));
    // atrás começa logo; na frente só abaixo do queixo
    const q = suave(-.11 - .028 * frente, -.14 - .022 * frente, y);
    if (r > alvo) { const f = 1 + (alvo / r - 1) * q; p[i] = x * f; p[i + 2] = z * f - .015; }
  }
  return p;
}

function normaisDe(p) {
  const n = new Float32Array(nv * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < nt; t++) {
    const i = TRI[t * 3] * 3, j = TRI[t * 3 + 1] * 3, k = TRI[t * 3 + 2] * 3;
    a.fromArray(p, j); b.fromArray(p, k); c.fromArray(p, i);
    a.sub(c); b.sub(c); a.cross(b);
    for (const o of [i, j, k]) { n[o] += a.x; n[o + 1] += a.y; n[o + 2] += a.z; }
  }
  for (let i = 0; i < nv * 3; i += 3) { const d = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= d; n[i + 1] /= d; n[i + 2] /= d; }
  return n;
}

// sombra das dobras: vértice afundado em relação aos vizinhos fica mais escuro
const vizinhos = Array.from({ length: nv }, () => new Set());
for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const a = TRI[t * 3 + k], b = TRI[t * 3 + (k + 1) % 3]; vizinhos[a].add(b); vizinhos[b].add(a); }
function dobras(p, n) {
  let ao = new Float32Array(nv);
  for (let i = 0; i < nv; i++) {
    let x = 0, y = 0, z = 0, comp = 0;
    for (const j of vizinhos[i]) { x += p[j * 3] - p[i * 3]; y += p[j * 3 + 1] - p[i * 3 + 1]; z += p[j * 3 + 2] - p[i * 3 + 2]; comp += Math.hypot(p[j * 3] - p[i * 3], p[j * 3 + 1] - p[i * 3 + 1], p[j * 3 + 2] - p[i * 3 + 2]); }
    const k = vizinhos[i].size;
    if (k) ao[i] = clamp((x * n[i * 3] + y * n[i * 3 + 1] + z * n[i * 3 + 2]) / (comp || 1), 0, 1);
  }
  for (let vez = 0; vez < 6; vez++) {
    const s = new Float32Array(nv);
    for (let i = 0; i < nv; i++) { let v = ao[i]; for (const j of vizinhos[i]) v += ao[j]; s[i] = v / (vizinhos[i].size + 1); }
    ao = s;
  }
  return ao;
}

// curva y(x) passando por alguns pontos
function curva(pts, x) {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, b] = [pts[i - 1], pts[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0] || 1); }
  return pts[pts.length - 1][1];
}
const ordena = pts => pts.sort((a, b) => a[0] - b[0]);

// expressões: piscar, abrir a boca, sorrir, fechar a cara
function expressoes(p, olhos, ro) {
  const pisca = new Float32Array(nv * 3), boca = new Float32Array(nv * 3), ri = new Float32Array(nv * 3), bravo = new Float32Array(nv * 3);
  for (const [o, c] of olhos.entries()) {
    const ids = o ? [42, 43, 44, 45, 46, 47] : [36, 37, 38, 39, 40, 41];
    const el = k => { const v = ponto(p, k); return [v.x, Math.atan2(v.y - c.y, v.z - c.z)]; };
    const cima = ordena([ids[0], ids[1], ids[2], ids[3]].map(el)), baixo = ordena([ids[3], ids[4], ids[5], ids[0]].map(el));
    const x0 = cima[0][0], x1 = cima[cima.length - 1][0];
    for (let i = 0; i < nv; i++) {
      const x = p[i * 3], dy = p[i * 3 + 1] - c.y, dz = p[i * 3 + 2] - c.z, r = Math.hypot(dy, dz);
      if (dz <= 0 || Math.hypot(x - c.x, dy, dz) > ro * 2.3) continue;
      const e = Math.atan2(dy, dz), eu = curva(cima, x), ei = curva(baixo, x), meio = (eu + ei) / 2, abre = Math.max(0, eu - ei);
      const lado = 1 - suave(0, ro * .6, Math.max(x0 - x, x - x1));
      const d = e > meio ? -abre * .93 * (1 - suave(eu, eu + .7, e)) * lado : abre * .1 * suave(ei - .45, ei, e) * lado;
      if (!d) continue;
      const r2 = Math.max(r, Math.sqrt(Math.max(0, (ro * 1.07) ** 2 - (x - c.x) ** 2)) * (e > meio ? 1 : 0));
      pisca[i * 3 + 1] = r2 * Math.sin(e + d) - dy; pisca[i * 3 + 2] = r2 * Math.cos(e + d) - dz;
    }
  }
  const linha = ordena([[60], [61, 67], [62, 66], [63, 65], [64]].map(g => { const v = ponto(p, g[0]); if (g[1]) v.add(ponto(p, g[1])).multiplyScalar(.5); return [v.x, v.y]; }));
  const eixo = ponto(p, 0).add(ponto(p, 16)).multiplyScalar(.5), cantos = [ponto(p, 48), ponto(p, 54)], queixo = ponto(p, 8), labio = ponto(p, 62);
  const larg = Math.abs(cantos[1].x - cantos[0].x) / 2, ang = .13;
  for (let i = 0; i < nv; i++) {
    const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2];
    const corte = curva(linha, x);
    let w = suave(.0006, -.0014, y - corte) * (1 - suave(larg * .85, larg * 2.1, Math.abs(x))) * suave(eixo.z + .02, labio.z - .045, z) * suave(queixo.y - .03, queixo.y - .006, y);
    if (PARTE[i] === 3 || PARTE[i] === 2) w = 0;
    if (w > 0) {
      const dy = y - eixo.y, dz = z - eixo.z, a = ang * w;
      boca[i * 3 + 1] = dy * Math.cos(a) - dz * Math.sin(a) - dy; boca[i * 3 + 2] = dy * Math.sin(a) + dz * Math.cos(a) - dz;
    }
    for (const c of cantos) {
      const k = Math.exp(-(((x - c.x) ** 2 + (y - c.y) ** 2 + (z - c.z) ** 2) / (.019 * .019)));
      if (k < .01) continue;
      const s = Math.sign(c.x);
      ri[i * 3] += s * .0028 * k; ri[i * 3 + 1] += .0042 * k; ri[i * 3 + 2] -= .0014 * k;
      bravo[i * 3 + 1] -= .0038 * k;
    }
  }
  return [pisca, boca, ri, bravo];
}

// 1 dentro do contorno dos lábios, com a borda esfumada
function dentroLabios(p) {
  const pol = [48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59].map(k => ponto(p, k));
  const z0 = Math.min(...pol.map(v => v.z)) - .012;
  const w = new Float32Array(nv);
  for (let i = 0; i < nv; i++) {
    const x = p[i * 3], y = p[i * 3 + 1];
    if (p[i * 3 + 2] < z0 || PARTE[i]) continue;
    let dentro = false, d = 1;
    for (let a = 0, b = pol.length - 1; a < pol.length; b = a++) {
      const A = pol[a], B = pol[b];
      if ((A.y > y) !== (B.y > y) && x < (B.x - A.x) * (y - A.y) / (B.y - A.y) + A.x) dentro = !dentro;
      const ex = B.x - A.x, ey = B.y - A.y, t = clamp(((x - A.x) * ex + (y - A.y) * ey) / (ex * ex + ey * ey), 0, 1);
      d = Math.min(d, Math.hypot(x - A.x - ex * t, y - A.y - ey * t));
    }
    w[i] = suave(-.0018, .0018, dentro ? d : -d);
  }
  return w;
}

// monta a cabeça de um perfil
export function criaCabeca(pf) {
  pf.rosto ||= sorteiaRosto(pf.mulher || pf.menino);
  const p = posicoes(pf), n = normaisDe(p), tab = fazTabela(p);
  const olhos = CAB.olhos.map((c0, o) => {
    const c = new THREE.Vector3(...c0), d = new THREE.Vector3(), a = o ? 42 : 36;
    for (let k = a; k < a + 6; k++) d.add(ponto(p, k)).sub(ponto(BASE, k));
    return c.add(d.multiplyScalar(1 / 6));
  });
  const ro = CAB.raioOlho * .93;
  const dobra = a => { const s = new Float32Array(NT * 3); for (let i = 0; i < NT; i++) { const j = origem[i] * 3; s[i * 3] = a[j]; s[i * 3 + 1] = a[j + 1]; s[i * 3 + 2] = a[j + 2]; } return new THREE.BufferAttribute(s, 3); };
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', dobra(p)); geo.setAttribute('normal', dobra(n)); geo.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  geo.setIndex(INDICE); geo.addGroup(0, pele.length, 0); geo.addGroup(pele.length, cilios.length, 1);
  geo.morphAttributes.position = expressoes(p, olhos, ro).map(dobra); geo.morphTargetsRelative = true;
  geo.computeBoundingSphere();

  // cor de base de cada vértice: rubor, lábios, dobras, interior da boca
  const ao = dobras(p, n), lab = dentroLabios(p), pontaN = ponto(p, 30), macas = [ponto(p, 3), ponto(p, 13)].map(v => v.set(v.x * .66, pontaN.y + .006, pontaN.z - .032));
  const base = new THREE.Color(pf.pele), batom = base.clone().lerp(new THREE.Color(pf.mulher ? '#9c2338' : '#8c3a3c'), pf.mulher ? .72 : .52);
  const dentro = new THREE.Color('#2a0a0b'), canto = new THREE.Color('#b0645c'), c = new THREE.Color(), tom = new Float32Array(NT * 3);
  for (let i = 0; i < NT; i++) {
    const v = origem[i], x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2], parte = PARTE[v];
    if (parte === 1) c.copy(dentro); else if (parte === 2) c.copy(canto); else if (parte === 3) c.setRGB(.012, .007, .005);
    else {
      c.copy(base);
      const tinge = (q, r, g, b) => { c.r *= 1 + r * q; c.g *= 1 + g * q; c.b *= 1 + b * q; };
      for (const m of macas) tinge(Math.exp(-((x - m.x) ** 2 + (y - m.y) ** 2 + (z - m.z) ** 2) / (.026 * .026)), .06, -.14, -.12);
      tinge(Math.exp(-((x - pontaN.x) ** 2 + (y - pontaN.y) ** 2 + (z - pontaN.z) ** 2) / (.018 * .018)), .07, -.1, -.08);
      c.lerp(batom, lab[v]);
      const s = 1 - clamp(ao[v] * 3.4, 0, .5); c.r *= .3 + .7 * s; c.g *= s; c.b *= s;
      tinge(Math.sin(x * 2311 + y * 927) * Math.sin(z * 1869 - y * 1383), .05, .05, .05);
    }
    tom[i * 3] = c.r; tom[i * 3 + 1] = c.g; tom[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(tom), 3));
  // couro cabeludo: só a pele de fora recebe a sombra dos fios
  const couro = new Uint8Array(NT);
  for (let i = 0; i < NT; i++) couro[i] = PARTE[origem[i]] === 0 && lab[origem[i]] < .5 ? 1 : 0;
  return { geo, tab, olhos, ro, tom, couro };
}

// pintura da pele (cor e relevo): poros, barba por fazer, sardas, pintas e rugas
const W = 1024, H = 512;
const uv = (az, y) => [(.25 + az / (Math.PI * 2)) * W, Math.acos(clamp(y, -1, 1)) / Math.PI * H];
// ponto do rosto em coordenadas "de frente": x lateral, y altura
const pt = (x, y) => uv(Math.asin(clamp(x / Math.sqrt(1 - y * y), -1, 1)), y);
export function pintaRosto(pf) {
  const tela = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const cor = tela(), rel = tela(), c = cor.getContext('2d'), r = rel.getContext('2d');
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); r.fillStyle = '#808080'; r.fillRect(0, 0, W, H);
  const sorte = (a, b) => a + Math.random() * (b - a);
  const mancha = (g, x, y, rx, ry, rgb, alfa) => {
    const [px, py] = pt(x, y), sx = rx * W / (Math.PI * 2), sy = ry * H / Math.PI;
    g.save(); g.translate(px, py); g.scale(sx, sy);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${rgb},${alfa})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
  };
  const linha = (g, pts, larg, estilo) => {
    g.strokeStyle = estilo; g.lineWidth = larg; g.lineCap = g.lineJoin = 'round'; g.beginPath();
    pts.forEach(([x, y], i) => { const [px, py] = pt(x, y); i ? g.lineTo(px, py) : g.moveTo(px, py); });
    g.stroke();
  };
  // poros e variação de tom em toda a pele
  for (let i = 0; i < 30000; i++) {
    const x = Math.random() * W, y = Math.random() * H, q = Math.random();
    c.fillStyle = q < .5 ? 'rgba(130,60,40,.08)' : q < .75 ? 'rgba(190,120,80,.09)' : 'rgba(255,240,230,.18)'; c.fillRect(x, y, sorte(1, 2.6), sorte(1, 2.6));
    r.fillStyle = q < .6 ? 'rgba(40,40,40,.35)' : 'rgba(210,210,210,.25)'; r.fillRect(x, y, 1.6, 1.6);
  }
  for (let i = 0; i < 90; i++) mancha(c, sorte(-.8, .8), sorte(-.6, .55), sorte(.03, .1), sorte(.02, .07), Math.random() < .5 ? '180,80,60' : '150,110,60', sorte(.03, .09));
  for (const s of [-1, 1]) {
    mancha(c, s * .38, .09, .17, .11, '130,70,70', sorte(.05, .14));                                  // em volta dos olhos
    mancha(c, s * .37, -.005, .14, .045, '110,70,110', pf.menino ? .05 : sorte(.08, .28));             // olheira
  }
  // barba rala sombreada
  if (!pf.mulher && !pf.menino) {
    const escuro = pf.cor.map(v => Math.round(Math.pow(v, 1 / 2.2) * 200)).join(',');
    for (let i = 0; i < (pf.barba ? 3600 : 2200); i++) {
      const x = sorte(-.75, .75), y = sorte(-.82, -.24);
      if (Math.abs(x) < .24 && y < -.38 && y > -.55 || x * x + y * y > .98 || Math.abs(x) > .4 && y > -.34) continue;
      const [px, py] = pt(x, y); c.fillStyle = `rgba(${escuro},${sorte(.07, .22)})`; c.fillRect(px, py, 1.5, 2);
    }
  }
  if (Math.random() < .28) for (let i = 0; i < 190; i++) { const x = sorte(-.6, .6), y = sorte(-.24, .06); mancha(c, x, y, sorte(.006, .013), sorte(.006, .011), '140,70,35', sorte(.25, .55)); }
  for (let i = 0; i < (Math.random() < .5 ? 1 : 0) + (Math.random() < .2 ? 2 : 0); i++) { const x = sorte(-.55, .55), y = sorte(-.65, .4); mancha(c, x, y, .016, .014, '60,28,18', .85); mancha(r, x, y, .02, .018, '255,255,255', .8); }
  // rugas de quem já viveu
  if (/Seu|Professor|Dona|Orlando/.test(pf.nome)) {
    for (let k = 0; k < 3; k++) {
      const y = .42 + k * .085, pts = Array.from({ length: 9 }, (_, i) => [-.4 + i * .1, y + Math.sin(i * 1.7 + k) * .008 - ((i - 4) / 4) ** 2 * .03]);
      linha(c, pts, 2.6, 'rgba(100,45,30,.28)'); linha(r, pts, 4, 'rgba(10,10,10,.75)');
    }
    for (const s of [-1, 1]) {
      for (let k = -1; k <= 1; k++) { const pts = [[s * .57, .09 + k * .02], [s * .68, .09 + k * .065]]; linha(c, pts, 2, 'rgba(100,45,30,.35)'); linha(r, pts, 3, 'rgba(10,10,10,.7)'); }
      const sulco = [[s * .19, -.2], [s * .27, -.31], [s * .31, -.45]];                                // bigode chinês
      linha(c, sulco, 3, 'rgba(120,55,40,.3)'); linha(r, sulco, 5, 'rgba(20,20,20,.55)');
    }
  }
  return { cor, rel };
}
