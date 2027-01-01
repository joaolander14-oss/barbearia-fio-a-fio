// Cabelo fio a fio: cada fio é uma corrente de P pontos; cada pedaço cortado vira um fio solto com física.
import * as THREE from 'three';
import { raio as raioPele } from './rosto.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const R = 0.13;          // raio da cabeça (m)
export const P = 8;             // pontos por fio preso
const PF = 5;                   // pontos por pedaço solto
export const MIN = 0.0007;      // abaixo disso o fio é considerado raspado
export const GRUPO = { CABELO: 0, SOBRANCELHA: 1, BARBA: 2, BIGODE: 3 };

// ---------- material de fita (cada fio é uma fitinha voltada para a câmera) ----------
export function materialFio() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: `
      attribute vec3 tang; attribute float lado; attribute vec3 cor; attribute float t;
      varying vec3 vT; varying vec3 vV; varying vec3 vC; varying float vt;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position,1.0);
        vec3 T = normalize(mat3(modelViewMatrix) * tang + vec3(1e-6));
        vec3 S = normalize(cross(T, -mv.xyz));
        mv.xyz += S * lado;
        vT = T; vV = -mv.xyz; vC = cor; vt = t;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vT; varying vec3 vV; varying vec3 vC; varying float vt;
      void main(){
        vec3 T = normalize(vT); vec3 V = normalize(vV);
        vec3 L = normalize(vec3(0.35,0.75,0.55));
        float d = sqrt(max(0.0, 1.0 - pow(dot(T,L),2.0)));
        vec3 H = normalize(L+V);
        float s = pow(sqrt(max(0.0, 1.0 - pow(dot(T,H),2.0))), 70.0);
        float raiz = 0.62 + 0.38*smoothstep(0.0,0.7,vt);
        vec3 c = vC * (0.38 + 0.75*d) * raiz + vec3(0.20,0.16,0.11)*s*raiz;
        gl_FragColor = vec4(c,1.0);
        #include <colorspace_fragment>
      }`
  });
}

function fita(n, p) {
  const nv = n * p * 2;
  const g = new THREE.BufferGeometry();
  const at = (nome, tam) => {
    const a = new THREE.BufferAttribute(new Float32Array(nv * tam), tam);
    a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(nome, a); return a.array;
  };
  const pos = at('position', 3), tang = at('tang', 3), lado = at('lado', 1), cor = at('cor', 3), t = at('t', 1);
  const idx = new Uint32Array(n * (p - 1) * 6);
  let k = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < p - 1; j++) {
    const a = (i * p + j) * 2;
    idx[k++] = a; idx[k++] = a + 1; idx[k++] = a + 2;
    idx[k++] = a + 2; idx[k++] = a + 1; idx[k++] = a + 3;
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < p; j++) t[(i * p + j) * 2] = t[(i * p + j) * 2 + 1] = j / (p - 1);
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100);
  return { g, pos, tang, lado, cor };
}

// escreve um fio (pontos em src a partir de o) na fita
function escreve(f, i, p, src, o, largura) {
  for (let j = 0; j < p; j++) {
    const a = o + j * 3;
    const b = j < p - 1 ? a + 3 : a - 3, s = j < p - 1 ? 1 : -1;
    const tx = (src[b] - src[a]) * s, ty = (src[b + 1] - src[a + 1]) * s, tz = (src[b + 2] - src[a + 2]) * s;
    const w = largura * (1 - 0.7 * j / (p - 1));
    const v = (i * p + j) * 2;
    for (let q = 0; q < 2; q++) {
      const u = (v + q) * 3;
      f.pos[u] = src[a]; f.pos[u + 1] = src[a + 1]; f.pos[u + 2] = src[a + 2];
      f.tang[u] = tx; f.tang[u + 1] = ty; f.tang[u + 2] = tz;
      f.lado[v + q] = q ? w : -w;
    }
  }
}

// ---------- capa e tronco: superfícies de revolução [raio, altura], relativas ao centro da cabeça ----------
// a mesma forma desenha o pano e segura os fios, então eles escorregam por cima em vez de atravessar
// a mesma lista de pontos vira o desenho e a colisão (curva suave já calculada aqui)
const curva = pts => new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y)).reverse()).getPoints(24).map(v => [v.x, v.y]).reverse();
export const PERFIL_CAPA = curva([[.084, -.128], [.102, -.15], [.16, -.168], [.245, -.205], [.29, -.31], [.312, -.46], [.33, -.55], [.355, -.67]]);
export const PERFIL_TRONCO = curva([[.082, -.158], [.092, -.168], [.112, -.178], [.155, -.2], [.19, -.245], [.188, -.3], [.165, -.42], [.148, -.55], [.15, -.665]]);
const suave = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const golaZ = y => -.014 * suave(-.27, -.175, y);                 // a gola acompanha o pescoço, um pouco para trás
export const achatado = y => .64 + .36 * suave(-.27, -.175, y);           // o tronco é mais fino que largo
// pregas do pano (a = ângulo em volta)
export const prega = (a, y) => 1 + suave(-.19, -.5, y) * (.05 * (Math.sin(a * 11) * .5 + .5) + .022 * (Math.sin(a * 23 + y * 18) * .5 + .5));

const fora = [0, 0, 0];
// ponto (x,y,z) no espaço da cabeça; se estiver dentro, devolve em `fora` o lugar na superfície
export function dentroDoPano(x, y, z, capa, folga) {
  const P_ = capa ? PERFIL_CAPA : PERFIL_TRONCO, topo = P_[0][1];
  if (y >= topo + folga * .5 || y < P_[P_.length - 1][1]) return false;
  const cz = golaZ(y), ez = capa ? 1 : achatado(y), zz = (z - cz) / ez;
  const h = Math.hypot(x, zz);
  if (h > .38) return false;
  const F = capa ? prega(Math.atan2(-x, -zz), y) : 1 + .03 * suave(-.26, -.4, y), hn = h / F;
  let i = 1;
  while (i < P_.length - 1 && y < P_[i][1]) i++;
  const [r0, y0] = P_[i - 1], [r1, y1] = P_[i], rs = r0 + (r1 - r0) * Math.max(0, Math.min(1, (y - y0) / (y1 - y0)));
  if (hn >= rs + folga) return false;
  // ponto mais próximo do perfil (empurrado para fora pela folga): é isso que faz escorregar
  let melhor = 1e9, bh = rs + folga, by = y;
  for (let k = Math.max(1, i - 5); k < Math.min(P_.length, i + 6); k++) {
    const ax = P_[k - 1][0] + folga, ay = P_[k - 1][1] + folga * .5, ex = P_[k][0] + folga - ax, ey = P_[k][1] + folga * .5 - ay;
    const t = Math.max(0, Math.min(1, ((hn - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)));
    const px = ax + ex * t, py = ay + ey * t, d = (hn - px) ** 2 + (y - py) ** 2;
    if (d < melhor) { melhor = d; bh = px; by = py; }
  }
  const q = bh * F / (h || 1e-6);
  fora[0] = h < 1e-6 ? bh * F : x * q; fora[1] = by; fora[2] = golaZ(by) + zz * q * ez;
  return true;
}

// ---------- colisão no espaço da cabeça (cabeça + capa/tronco) ----------
function empurra(a, o, folga, tab, capa) {
  let x = a[o], y = a[o + 1], z = a[o + 2];
  const d = Math.sqrt(x * x + y * y + z * z), m = d < R * 1.3 ? R * raioPele(x / (d || 1), y / (d || 1), z / (d || 1), tab) + folga : 0;
  if (d < m) { const s = m / (d || 1e-6); x *= s; y *= s; z *= s; }
  if (y < -.12 && dentroDoPano(x, y, z, capa, folga + .0035)) { x = fora[0]; y = fora[1]; z = fora[2]; }
  a[o] = x; a[o + 1] = y; a[o + 2] = z;
}
// o meio de cada pedaço também não pode furar o pano
function empurraMeio(a, q, capa) {
  const b = q - 3, y = (a[q + 1] + a[b + 1]) / 2;
  if (y > -.12) return;
  const x = (a[q] + a[b]) / 2, z = (a[q + 2] + a[b + 2]) / 2;
  if (!dentroDoPano(x, y, z, capa, .004)) return;
  a[q] += (fora[0] - x) * 1.6; a[q + 1] += (fora[1] - y) * 1.6; a[q + 2] += (fora[2] - z) * 1.6;
}

// ---------- fios presos na cabeça ----------
export class Cabelo {
  // fios: [{n:[x,y,z], len, grupo, groom:[x,y,z], lift, cor:[r,g,b], larg}]
  constructor(fios, tab) {
    this.tab = tab; this.capa = false;
    const N = this.N = fios.length;
    this.raiz = new Float32Array(N * 3); this.nor = new Float32Array(N * 3);
    this.groom = new Float32Array(N * 3); this.lift = new Float32Array(N);
    this.len = new Float32Array(N); this.orig = new Float32Array(N);
    this.grupo = new Uint8Array(N); this.base = new Float32Array(N * 3); this.tinta = new Float32Array(N * 3); this.tintaP = new Float32Array(N * 3);
    this.larg = new Float32Array(N); this.fase = new Float32Array(N); this.onda = new Float32Array(N);
    this.molhado = new Float32Array(N); this.gel = new Uint8Array(N); this.fora = new Uint8Array(N);
    this.freq = new Float32Array(N); this.gravidade = new Float32Array(N); this.preso = new Uint8Array(N);
    this.cur = new Float32Array(N * P * 3); this.prev = new Float32Array(N * P * 3); this.alvo = new Float32Array(N * P * 3);
    this.ativo = new Uint8Array(N); this.lista = [];
    this.f = fita(N, P);
    this.mesh = new THREE.Mesh(this.f.g, materialFio());
    this.f.g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), .65);   // fora da tela, não desenha
    fios.forEach((s, i) => {
      const i3 = i * 3;
      for (let k = 0; k < 3; k++) {
        this.nor[i3 + k] = s.n[k]; this.raiz[i3 + k] = s.n[k] * (R * raioPele(s.n[0], s.n[1], s.n[2], tab) - 0.0004);
        this.groom[i3 + k] = s.groom[k]; this.base[i3 + k] = this.tinta[i3 + k] = this.tintaP[i3 + k] = s.cor[k];
      }
      this.len[i] = this.orig[i] = s.len; this.lift[i] = s.lift; this.gel[i] = s.gel || 0; this.grupo[i] = s.grupo; this.fora[i] = s.fora || 0;
      this.larg[i] = s.larg; this.fase[i] = Math.random() * 6.28; this.onda[i] = s.onda || 0;
      this.freq[i] = s.freq || 1.7; this.gravidade[i] = s.gravidade ?? 1;
      this.forma(i); this.cur.set(this.alvo.subarray(i * P * 3, (i + 1) * P * 3), i * P * 3);
      this.prev.set(this.cur.subarray(i * P * 3, (i + 1) * P * 3), i * P * 3);
      this.pinta(i); this.desenha(i);
    });
    this.sujo = true;
  }
  // calcula a forma de repouso do fio (penteado + peso + ondulação)
  forma(i) {
    const i3 = i * 3, o = i * P * 3, a = this.alvo, L = this.len[i], seg = L / (P - 1);
    const nx = this.nor[i3], ny = this.nor[i3 + 1], nz = this.nor[i3 + 2];
    const molha = this.molhado[i], gel = this.gel[i];
    let lf = gel ? Math.max(this.lift[i], 0.0) : this.lift[i] * (1 - 0.7 * molha);
    let dx = nx * lf + this.groom[i3] * (1 - lf), dy = ny * lf + this.groom[i3 + 1] * (1 - lf), dz = nz * lf + this.groom[i3 + 2] * (1 - lf);
    let m = Math.hypot(dx, dy, dz) || 1; dx /= m; dy /= m; dz /= m;
    const peso = gel ? 0.01 : Math.min(0.55, (L / 0.16) * (0.34 + 0.5 * molha)) * Math.min(1, this.gravidade[i] + molha * 0.6);
    const onda = this.onda[i] * (1 - 0.8 * molha) * (gel ? 0.3 : 1);
    a[o] = this.raiz[i3]; a[o + 1] = this.raiz[i3 + 1]; a[o + 2] = this.raiz[i3 + 2];
    // dois eixos perpendiculares ao fio: a ondulação gira em volta dele
    let ux = -dz, uy = 0, uz = dx, mu = Math.hypot(ux, uz);
    if (mu < 0.05) { ux = 1; uz = 0; mu = 1; }
    ux /= mu; uz /= mu;
    const vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux;
    for (let j = 1; j < P; j++) {
      const q = o + j * 3, b = q - 3;
      dy -= peso;
      m = Math.hypot(dx, dy, dz) || 1; dx /= m; dy /= m; dz /= m;
      const ang = this.fase[i] + j * this.freq[i], c = Math.cos(ang) * onda, sn = Math.sin(ang) * onda;
      let sx = dx + ux * c + vx * sn, sy = dy + uy * c + vy * sn, sz = dz + uz * c + vz * sn;
      m = Math.hypot(sx, sy, sz) || 1;
      a[q] = a[b] + sx / m * seg; a[q + 1] = a[b + 1] + sy / m * seg; a[q + 2] = a[b + 2] + sz / m * seg;
      const livreX = a[q], livreY = a[q + 1], livreZ = a[q + 2];
      empurra(a, q, 0.0015 + 0.004 * (j / P) * Math.min(1, L / 0.03), this.tab, this.capa);
      empurraMeio(a, q, this.capa);
      // cabelo comprido não cai na frente do rosto: abre para os lados
      if (this.grupo[i] === GRUPO.CABELO && L > 0.07 && !gel && a[q + 2] > 0.045 && a[q + 1] < 0.05 && a[q + 1] > -0.2 && Math.abs(a[q]) < 0.092)
        a[q] = (this.raiz[i3] < 0 ? -1 : 1) * (0.092 + 0.012 * Math.sin(this.fase[i]));
      const bateu = a[q] !== livreX || a[q + 1] !== livreY || a[q + 2] !== livreZ;
      const ex = a[q] - a[b], ey = a[q + 1] - a[b + 1], ez = a[q + 2] - a[b + 2], e = Math.hypot(ex, ey, ez) || 1;
      a[q] = a[b] + ex / e * seg; a[q + 1] = a[b + 1] + ey / e * seg; a[q + 2] = a[b + 2] + ez / e * seg;
      empurra(a, q, 0.0008, this.tab, this.capa);
      empurraMeio(a, q, this.capa);
      if (bateu) { dx = ex / e; dy = ey / e; dz = ez / e; }
    }
  }
  // vestiu ou tirou a capa: os fios se acomodam por cima da nova forma
  usaCapa(v) {
    if (this.capa === v) return;
    this.capa = v;
    for (let i = 0; i < this.N; i++) if (this.len[i] > .02) {
      this.forma(i);
      const o = i * P * 3; this.cur.set(this.alvo.subarray(o, o + P * 3), o); this.prev.set(this.alvo.subarray(o, o + P * 3), o);
      this.desenha(i);
    }
  }
  // define os comprimentos de uma vez (usado nas fotos do caderno)
  define(comp, emPe) {
    this.liftBase ||= this.lift.slice();
    for (let i = 0; i < this.N; i++) {
      const pe = this.grupo[i] === 0 && emPe && emPe([this.nor[i * 3], this.nor[i * 3 + 1], this.nor[i * 3 + 2]]);
      this.gel[i] = pe ? 1 : 0; this.lift[i] = pe || this.liftBase[i];
      this.len[i] = comp[i]; this.forma(i);
      const o = i * P * 3; this.cur.set(this.alvo.subarray(o, o + P * 3), o); this.prev.set(this.alvo.subarray(o, o + P * 3), o);
      this.desenha(i);
    }
    this.lista.length = 0; this.ativo.fill(0);
  }
  pinta(i) {
    const e = 1 - 0.42 * this.molhado[i];
    const cor = this.guia || this.tinta;
    const ponta = this.guia || this.tintaP, parte = this.len[i] / (this.orig[i] || 1);
    for (let j = 0; j < P * 2; j++) {
      const u = (i * P * 2 + j) * 3;
      // a cor da ponta começa no meio do comprimento original: cortar a ponta leva a cor junto
      let k = clamp(((j >> 1) / (P - 1) * parte - .35) / .35, 0, 1); k = k * k * (3 - 2 * k);
      for (let c = 0; c < 3; c++) this.f.cor[u + c] = (cor[i * 3 + c] + (ponta[i * 3 + c] - cor[i * 3 + c]) * k) * e;
    }
    this.sujoCor = true;
  }
  desenha(i) {
    escreve(this.f, i, P, this.cur, i * P * 3, this.len[i] < MIN ? 0 : this.larg[i] * (this.gel[i] ? 1.15 : 1));
    this.sujo = true;
  }
  acorda(i) { if (!this.ativo[i]) { this.ativo[i] = 1; this.lista.push(i); } }
  // reamostra a corrente atual entre os comprimentos a..b em n pontos
  amostra(i, a, b, n, out) {
    const o = i * P * 3, c = this.cur, seg = this.len[i] / (P - 1) || 1e-6;
    for (let k = 0; k < n; k++) {
      const s = (a + (b - a) * k / (n - 1)) / seg;
      const j = Math.min(P - 2, Math.floor(s)), f = s - j, q = o + j * 3;
      for (let e = 0; e < 3; e++) out[k * 3 + e] = c[q + e] + (c[q + 3 + e] - c[q + e]) * f;
    }
  }
  // corta o fio i no comprimento novo; devolve true se algo caiu
  cortar(i, novo, soltos, matriz, vel) {
    if (this.preso[i]) return false;
    const L = this.len[i];
    if (L < MIN || novo >= L - 0.0006) return false;
    if (novo < MIN) novo = 0;
    if (soltos) {
      this.amostra(i, novo, L, PF, tmpF);
      soltos.solta(tmpF, matriz, (novo + L) / 2 > this.orig[i] * .55 ? this.tintaP : this.tinta, i * 3, this.larg[i], vel, 1 - 0.42 * this.molhado[i]);
    }
    if (novo) { this.amostra(i, 0, novo, P, tmpP); this.len[i] = novo; this.cur.set(tmpP, i * P * 3); }
    else this.len[i] = 0;
    this.prev.set(this.cur.subarray(i * P * 3, (i + 1) * P * 3), i * P * 3);
    this.forma(i); this.acorda(i); this.desenha(i); this.pinta(i);
    return true;
  }
  crescer(i, quanto) {
    if (this.len[i] >= this.orig[i]) return;
    this.len[i] = Math.min(this.orig[i], Math.max(this.len[i], 0) + quanto);
    this.forma(i);
    this.cur.set(this.alvo.subarray(i * P * 3, (i + 1) * P * 3), i * P * 3);
    this.prev.set(this.cur.subarray(i * P * 3, (i + 1) * P * 3), i * P * 3);
    this.desenha(i);
  }
  mudouForma(i) { this.forma(i); this.acorda(i); }
  // vento/empurrão local (espaço da cabeça)
  sopra(i, vx, vy, vz) {
    if (this.len[i] < MIN) return;
    const o = i * P * 3;
    for (let j = 1; j < P; j++) {
      const q = o + j * 3, f = j / P * Math.min(1.4, this.len[i] / 0.05) * (1 - 0.6 * this.molhado[i]) * (this.gel[i] ? 0.1 : 1);
      const r = 0.6 + Math.random() * 0.8;
      this.cur[q] += vx * f * r; this.cur[q + 1] += vy * f * r; this.cur[q + 2] += vz * f * r;
    }
    this.acorda(i);
  }
  passo() {
    const c = this.cur, p = this.prev, a = this.alvo;
    const nova = [];
    for (const i of this.lista) {
      const o = i * P * 3, L = this.len[i], seg = L / (P - 1);
      let mov = 0;
      const k = 0.10 + (this.gel[i] ? 0.4 : 0) + 0.25 * Math.max(0, 1 - L / 0.05);
      for (let j = 1; j < P; j++) {
        const q = o + j * 3;
        for (let e = 0; e < 3; e++) {
          const v = (c[q + e] - p[q + e]) * 0.82; p[q + e] = c[q + e];
          c[q + e] += v + (a[q + e] - c[q + e]) * k * (1 - 0.5 * j / P);
        }
        if (L > 0.02) c[q + 1] -= 0.0006;
        const b = q - 3, dx = c[q] - c[b], dy = c[q + 1] - c[b + 1], dz = c[q + 2] - c[b + 2], d = Math.hypot(dx, dy, dz) || 1;
        c[q] = c[b] + dx / d * seg; c[q + 1] = c[b + 1] + dy / d * seg; c[q + 2] = c[b + 2] + dz / d * seg;
        empurra(c, q, 0.0008, this.tab, this.capa);
        empurraMeio(c, q, this.capa);
        mov = Math.max(mov, Math.abs(c[q] - p[q]) + Math.abs(c[q + 1] - p[q + 1]) + Math.abs(c[q + 2] - p[q + 2]));
      }
      this.desenha(i);
      if (mov > 0.00012) nova.push(i); else this.ativo[i] = 0;
    }
    this.lista = nova;
  }
  envia() {
    const at = this.f.g.attributes;
    if (this.sujo) { at.position.needsUpdate = at.tang.needsUpdate = at.lado.needsUpdate = true; this.sujo = false; }
    if (this.sujoCor) { at.cor.needsUpdate = true; this.sujoCor = false; }
  }
  descarta() { this.f.g.dispose(); this.mesh.material.dispose(); this.mesh.removeFromParent(); }
}
const tmpP = new Float32Array(P * 3), tmpF = new Float32Array(PF * 3), v3 = new THREE.Vector3();

// ---------- fios cortados (espaço do mundo) ----------
export class Soltos {
  constructor(cena, max = 22000) {
    this.max = max; this.prox = 0;
    this.c = new Float32Array(max * PF * 3); this.p = new Float32Array(max * PF * 3);
    this.seg = new Float32Array(max); this.larg = new Float32Array(max);
    this.estado = new Uint8Array(max);   // 0 vazio, 1 caindo, 2 parado
    this.calmo = new Uint8Array(max); this.onde = new Uint8Array(max); // 1 cabeça, 2 capa/roupa, 3 chão
    this.vivos = new Set();
    this.f = fita(max, PF);
    this.mesh = new THREE.Mesh(this.f.g, materialFio()); this.mesh.frustumCulled = false; cena.add(this.mesh);
    this.colisor = null; // {x,y,z, capa}
  }
  solta(pts, matriz, cor, ci, larg, vel, escuro) {
    const i = this.prox; this.prox = (this.prox + 1) % this.max;
    const o = i * PF * 3;
    const vx = (vel ? vel.x : 0) + (Math.random() - .5) * .004, vy = (vel ? vel.y : 0) + Math.random() * .003, vz = (vel ? vel.z : 0) + (Math.random() - .5) * .004;
    let L = 0;
    for (let k = 0; k < PF; k++) {
      v3.set(pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]).applyMatrix4(matriz);
      const q = o + k * 3;
      this.c[q] = v3.x; this.c[q + 1] = v3.y; this.c[q + 2] = v3.z;
      this.p[q] = v3.x - vx; this.p[q + 1] = v3.y - vy; this.p[q + 2] = v3.z - vz;
      if (k) L += Math.hypot(this.c[q] - this.c[q - 3], this.c[q + 1] - this.c[q - 2], this.c[q + 2] - this.c[q - 1]);
    }
    this.seg[i] = L / (PF - 1); this.larg[i] = larg; this.estado[i] = 1; this.calmo[i] = 0; this.onde[i] = 0;
    for (let v = 0; v < PF * 2; v++) {
      const u = (i * PF * 2 + v) * 3;
      this.f.cor[u] = cor[ci] * escuro; this.f.cor[u + 1] = cor[ci + 1] * escuro; this.f.cor[u + 2] = cor[ci + 2] * escuro;
    }
    this.vivos.add(i); this.sujoCor = true;
  }
  passo() {
    const c = this.c, p = this.p, col = this.colisor;
    for (const i of this.vivos) {
      const o = i * PF * 3, seg = this.seg[i];
      let mov = 0, onde = 0;
      for (let k = 0; k < PF; k++) {
        const q = o + k * 3;
        const vx = (c[q] - p[q]) * 0.93, vy = (c[q + 1] - p[q + 1]) * 0.93, vz = (c[q + 2] - p[q + 2]) * 0.93;
        p[q] = c[q]; p[q + 1] = c[q + 1]; p[q + 2] = c[q + 2];
        c[q] += vx; c[q + 1] += vy - 0.0014; c[q + 2] += vz;
      }
      for (let it = 0; it < 2; it++) for (let k = 1; k < PF; k++) {
        const q = o + k * 3, b = q - 3;
        const dx = c[q] - c[b], dy = c[q + 1] - c[b + 1], dz = c[q + 2] - c[b + 2], d = Math.hypot(dx, dy, dz) || 1e-6, s = (d - seg) / d * 0.5;
        c[b] += dx * s; c[b + 1] += dy * s; c[b + 2] += dz * s; c[q] -= dx * s; c[q + 1] -= dy * s; c[q + 2] -= dz * s;
      }
      for (let k = 0; k < PF; k++) {
        const q = o + k * 3;
        let toca = 0;
        if (col) {
          const dx = c[q] - col.x, dy = c[q + 1] - col.y, dz = c[q + 2] - col.z, d = Math.hypot(dx, dy, dz);
          if (d < R + 0.002) { const s = (R + 0.002) / (d || 1e-6); c[q] = col.x + dx * s; c[q + 1] = col.y + dy * s; c[q + 2] = col.z + dz * s; toca = 1; }
          else if (!col.capa && c[q + 1] < 0.695 && c[q + 1] > 0.63 && Math.abs(dx) < 0.17 && dz < 0 && dz > -0.34) { c[q + 1] = 0.695; toca = 2; }
          // o cliente está virado para o espelho: x e z do mundo são o contrário dos da cabeça
          else if (dy < -.12 && dentroDoPano(-dx, dy, -dz, col.capa, .004)) { c[q] = col.x - fora[0]; c[q + 1] = col.y + fora[1]; c[q + 2] = col.z - fora[2]; toca = 2; }
        }
        if (c[q + 1] < 0.003) { c[q + 1] = 0.003; toca = 3; }
        if (toca) {
          onde = toca;
          const at = toca === 3 ? 0.5 : toca === 1 ? 0.55 : !col.capa ? (i % 3 ? 0.22 : 0.75) : (i % 11 ? 0.04 : 0.8);   // no pano liso quase tudo escorrega
          p[q] += (c[q] - p[q]) * at; p[q + 1] += (c[q + 1] - p[q + 1]) * at; p[q + 2] += (c[q + 2] - p[q + 2]) * at;
        }
        mov = Math.max(mov, Math.abs(c[q] - p[q]) + Math.abs(c[q + 1] - p[q + 1]) + Math.abs(c[q + 2] - p[q + 2]));
      }
      // o meio de cada pedaço também não atravessa o pano
      if (col && c[o + 1] < col.y - .11) for (let k = 1; k < PF; k++) for (const t of [.33, .67]) {
        const q = o + k * 3, b = q - 3;
        const x = c[b] + (c[q] - c[b]) * t - col.x, y = c[b + 1] + (c[q + 1] - c[b + 1]) * t - col.y, z = c[b + 2] + (c[q + 2] - c[b + 2]) * t - col.z;
        if (y > -.12 || !dentroDoPano(-x, y, -z, col.capa, .004)) continue;
        const mx = -fora[0] - x, my = fora[1] - y, mz = -fora[2] - z;
        for (const e of [b, q]) { c[e] += mx; c[e + 1] += my; c[e + 2] += mz; p[e] += mx * .9; p[e + 1] += my * .9; p[e + 2] += mz * .9; }
        onde = 2;
      }
      this.onde[i] = onde;
      escreve(this.f, i, PF, c, o, this.larg[i]); this.sujo = true;
      // repousa quando quase parado e apoiado em algo
      if (onde && mov < (onde === 3 ? 0.0012 : 0.0019)) { if (++this.calmo[i] > 12) { this.estado[i] = 2; this.vivos.delete(i); } }
      else this.calmo[i] = 0;
    }
  }
  acorda(i, vx, vy, vz) {
    if (!this.estado[i]) return;
    const o = i * PF * 3;
    for (let k = 0; k < PF; k++) { const q = o + k * 3; this.p[q] = this.c[q] - vx - (Math.random() - .5) * .003; this.p[q + 1] = this.c[q + 1] - vy; this.p[q + 2] = this.c[q + 2] - vz - (Math.random() - .5) * .003; }
    this.estado[i] = 1; this.calmo[i] = 0; this.onde[i] = 0; this.vivos.add(i);
  }
  // empurra os fios soltos perto de um ponto; devolve quantos
  empurraPerto(pt, raio, vx, vy, vz) {
    let n = 0;
    for (let i = 0; i < this.max; i++) {
      if (!this.estado[i]) continue;
      const q = i * PF * 3 + 6;
      const dx = this.c[q] - pt.x, dy = this.c[q + 1] - pt.y, dz = this.c[q + 2] - pt.z;
      if (dx * dx + dy * dy + dz * dz < raio * raio) { this.acorda(i, vx, vy, vz); n++; }
    }
    return n;
  }
  // quantos ainda estão grudados no cliente
  noCliente() { let a = 0, b = 0; for (let i = 0; i < this.max; i++) if (this.estado[i] === 2) { if (this.onde[i] === 1) a++; else if (this.onde[i] === 2) b++; } return { cabeca: a, roupa: b }; }
  soltaDoCliente() { for (let i = 0; i < this.max; i++) if (this.estado[i] && this.onde[i] !== 3) this.acorda(i, 0, 0, 0); }
  remove(i) { this.estado[i] = 0; this.vivos.delete(i); const v = i * PF * 2; this.f.lado.fill(0, v, v + PF * 2); this.sujo = true; }
  // a vassoura empurra o que está no chão: (fx, fz) é o sentido do movimento, `meia` a meia largura
  vassourada(cx, cz, fx, fz, meia) {
    let n = 0;
    for (let i = 0; i < this.max; i++) {
      if (!this.estado[i]) continue;
      const o = i * PF * 3, m = o + 6;
      if (this.c[m + 1] > 0.05) continue;
      const dx = this.c[m] - cx, dz = this.c[m + 2] - cz, lado = -dx * fz + dz * fx, frente = dx * fx + dz * fz;
      if (Math.abs(lado) > meia || frente < -0.1 || frente > 0.05) continue;
      // vai para a frente das cerdas, juntando um montinho
      const anda = 0.05 - frente + Math.random() * 0.025, torce = (Math.random() - .5) * 0.006;
      for (let k = 0; k < PF; k++) {
        const q = o + k * 3, x = fx * anda - fz * torce, z = fz * anda + fx * torce;
        this.c[q] += x; this.p[q] += x; this.c[q + 2] += z; this.p[q + 2] += z;
      }
      escreve(this.f, i, PF, this.c, o, this.larg[i]); this.sujo = true; n++;
    }
    return n;
  }
  // a forma mudou (vestiu a capa): o que estava pousado na roupa volta a cair
  acordaRoupa() { for (let i = 0; i < this.max; i++) if (this.estado[i] === 2 && this.onde[i] !== 3) { this.estado[i] = 1; this.calmo[i] = 0; this.vivos.add(i); } }
  varrer(pt, raio) {
    let n = 0;
    for (let i = 0; i < this.max; i++) {
      if (!this.estado[i]) continue;
      const q = i * PF * 3 + 6;
      if (this.c[q + 1] < 0.03 && (!pt || Math.hypot(this.c[q] - pt.x, this.c[q + 2] - pt.z) < raio)) { this.remove(i); n++; }
    }
    return n;
  }
  get total() { let n = 0; for (let i = 0; i < this.max; i++) if (this.estado[i]) n++; return n; }
  envia() {
    const at = this.f.g.attributes;
    if (this.sujo) { at.position.needsUpdate = at.tang.needsUpdate = at.lado.needsUpdate = true; this.sujo = false; }
    if (this.sujoCor) { at.cor.needsUpdate = true; this.sujoCor = false; }
  }
}
