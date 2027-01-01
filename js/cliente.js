// Clientes: bloco (corpo) + esfera (cabeça) + cabelo, sobrancelha e barba fio a fio. E os cortes pedidos.
import * as THREE from 'three';
import { R, GRUPO, MIN, Cabelo, PERFIL_CAPA, PERFIL_TRONCO, golaZ, achatado, prega } from './cabelo.js';
import { criaCabeca, sorteiaRosto, pintaRosto } from './rosto.js';
import { mao as criaMao } from './maos.js';
import { CAPAS, texturaCapa, golaNoPescoco } from './itens.js';
import { CORTES, FAMILIAS, DE_SALAO } from './cortes.js';
import { sorteiaCor } from './tintura.js';
export { CORTES, FAMILIAS };

const sorteia = a => a[Math.floor(Math.random() * a.length)];
const entre = (a, b) => a + Math.random() * (b - a);
const GR = Math.PI / 180;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mistura = (a, b, t) => a + (b - a) * t;
const suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const PELES = ['#f1c9a5', '#e0ac82', '#c68863', '#a0663f', '#7a4a2c', '#f6d5bd'];
const CORES_CABELO = [
  [.012, .012, .014], [.025, .018, .012], [.07, .035, .016], [.16, .08, .03], [.3, .16, .055],   // preto a castanho claro
  [.55, .38, .14], [.7, .62, .42], [.35, .08, .022], [.33, .33, .34], [.62, .62, .63],            // loiros, ruivo, grisalho e branco
  [.02, .09, .45], [.5, .03, .22],                                                                  // pintados
];
// textura do fio: ondulação, ritmo do cacho, quanto fica em pé e quanto pesa
export const TEXTURAS = {
  liso: { onda: 0, freq: 1.7, lift: 0, gravidade: 1.15, peso: .28 },
  ondulado: { onda: .42, freq: 1.25, lift: .06, gravidade: .8, peso: .27 },
  cacheado: { onda: 1.05, freq: 2.0, lift: .28, gravidade: .38, peso: .27 },
  crespo: { onda: 1.25, freq: 2.55, lift: .62, gravidade: .07, peso: .18 },
};
// comprimento de chegada em metros: [topo, lados]
export const TAMANHOS = { curto: [.052, .032], medio: [.104, .07], comprido: [.155, .135], enorme: [.213, .2] };
export const TAM_NOME = { curto: 'curto', medio: 'médio', comprido: 'comprido', enorme: 'bem comprido' };
function pesado(pares) {
  let r = Math.random() * pares.reduce((t, p) => t + p[1], 0);
  for (const [v, p] of pares) if ((r -= p) <= 0) return v;
  return pares[0][0];
}
const CAMISAS = ['#2f6f8f', '#8f3b2f', '#3d7a48', '#d8a23a', '#54467e', '#c9c9c9', '#2b2b30'];
const NOMES = ['Letícia', 'Dona Neusa', 'Camila', 'Priscila', 'Jéssica', 'Tia Lurdes', 'Rafaela', 'Seu Ananias', 'Tonho da Feira', 'Valdeci', 'Professor Ubiratã', 'Jurandir', 'Zé do Gás', 'Dona Cida', 'Maristela', 'Kauã', 'Seu Orlando', 'Nivaldo', 'Bia', 'Edmilson', 'Juninho do Pão'];
const MULHERES = ['Dona Cida', 'Maristela', 'Bia', 'Letícia', 'Dona Neusa', 'Camila', 'Priscila', 'Jéssica', 'Tia Lurdes', 'Rafaela'];
const MENINOS = ['Kauã', 'Juninho do Pão'];

// linha do cabelo: altura mínima (y da normal) conforme o ângulo a partir da testa
const LINHA = [[0, .66], [30, .64], [48, .50], [62, .34], [72, -.04], [82, .22], [95, .26], [108, .04], [125, -.24], [150, -.38], [180, -.42]];
function linha(az) {
  const a = Math.abs(az) / GR;
  for (let i = 1; i < LINHA.length; i++) if (a <= LINHA[i][0]) {
    const [a0, y0] = LINHA[i - 1], [a1, y1] = LINHA[i];
    return y0 + (y1 - y0) * (a - a0) / (a1 - a0);
  }
  return -.42;
}
const dir = (az, y) => { const h = Math.sqrt(Math.max(0, 1 - y * y)); return [Math.sin(az) * h, y, Math.cos(az) * h]; };

function tangente(n, d) {
  const k = d[0] * n[0] + d[1] * n[1] + d[2] * n[2];
  const t = [d[0] - n[0] * k, d[1] - n[1] * k, d[2] - n[2] * k];
  const m = Math.hypot(...t) || 1;
  return t.map(v => v / m);
}
const varia = (c, q = .25) => { const f = 1 + (Math.random() - .5) * 2 * q; return [c[0] * f, c[1] * f, c[2] * f]; };

// ---------- geração do perfil ----------
export function novoPerfil() {
  const nome = sorteia(NOMES), mulher = MULHERES.includes(nome), menino = MENINOS.includes(nome);
  const velho = /Seu|Professor/.test(nome);
  const cor = velho && Math.random() < .75 ? CORES_CABELO[8 + (Math.random() < .4 ? 1 : 0)] : CORES_CABELO[pesado([[0, 22], [1, 20], [2, 18], [3, 12], [4, 8], [5, 7], [6, 3], [7, 5], [8, 2], [9, 1], [10, 1], [11, 1]])];
  const textura = pesado([['liso', 30], ['ondulado', 24], ['cacheado', 24], ['crespo', 22]]);
  const tamanho = pesado(mulher ? [['curto', 8], ['medio', 27], ['comprido', 35], ['enorme', 30]] : [['curto', 30], ['medio', 34], ['comprido', 21], ['enorme', 15]]);
  return {
    nome, mulher, menino, rosto: sorteiaRosto(mulher || menino),
    pele: sorteia(PELES), camisa: sorteia(CAMISAS), cor,
    barba: !mulher && !menino && Math.random() < .55,
    textura, tamanho,
    falha: !mulher && !menino && Math.random() < (velho ? .3 : .06) ? sorteia(['entradas', 'coroa']) : null,
    gosto: sorteia(CAPAS.slice(1)).id,
    crescido: tamanho !== 'curto' && Math.random() < .25,   // corte antigo: lados mais baixos que o topo
  };
}
export const descreveCabelo = pf => `cabelo ${pf.textura}, ${TAM_NOME[pf.tamanho]}${pf.falha ? (pf.falha === 'coroa' ? ', calvo no alto' : ', com entradas') : ''}`;

export function fiosDoPerfil(pf) {
  const fios = [];
  const coroa = dir(Math.PI, .82);
  // cabelo: distribuição em espiral áurea para cobrir por igual
  const M = 17000, GA = Math.PI * (3 - Math.sqrt(5));
  const risca = Math.random() < .5 ? -1 : 1;
  for (let i = 0; i < M; i++) {
    const y = 1 - 2 * (i + .5) / M, az = Math.atan2(Math.sin(i * GA), Math.cos(i * GA));
    const ly = linha(az);
    if (y < ly + (Math.random() - .5) * .05) continue;
    const n = dir(az + entre(-.02, .02), clamp(y + entre(-.008, .008), -1, 1));
    if (pf.falha === 'coroa' && Math.hypot(n[0], n[1] - .93, n[2] + .25) < .48 + entre(-.04, .04)) continue;
    if (pf.falha === 'entradas' && n[2] > .35 && n[1] > .48 && Math.abs(n[0]) > .24 + entre(-.04, .04) && Math.abs(n[0]) < .72) continue;
    // redemoinho: um leve giro em volta da coroa, para não abrir uma "estrela" no alto
    const giro = .8 * suave(.6, .98, n[0] * coroa[0] + n[1] * coroa[1] + n[2] * coroa[2]);
    let d = [n[0] - coroa[0] + giro * (coroa[1] * n[2] - coroa[2] * n[1]) * 2, n[1] - coroa[1] - .25, n[2] - coroa[2] + giro * (coroa[0] * n[1] - coroa[1] * n[0]) * 2];
    const frente = suave(.0, .55, n[2]) * suave(.35, .7, n[1]);
    d = [d[0] * (1 - frente) + risca * frente * 1.6, d[1] * (1 - frente) + .1 * frente, d[2] * (1 - frente) - .35 * frente];
    const topo = suave(.35, .85, n[1]);
    const tx = TEXTURAS[pf.textura], [cTopo, cLados] = TAMANHOS[pf.tamanho];
    let len = mistura(cLados, cTopo, suave(.2, .7, n[1])) * entre(.93, 1.07);
    if (pf.crescido && n[1] < .42) len *= .55;
    if (Math.abs(az) < 85 * GR && n[1] < .3) len *= .7;       // costeletas
    fios.push({
      n, len, grupo: GRUPO.CABELO, groom: tangente(n, d), cor: varia(pf.cor),
      lift: tx.lift + (pf.textura === 'liso' ? .1 : .14) + .16 * topo + entre(0, .1),
      larg: .00055, onda: tx.onda * entre(.75, 1.2), freq: tx.freq * entre(.9, 1.1), gravidade: tx.gravidade,
    });
  }
  // contorno crescido: penugem fora da linha (nuca, costeletas, em volta da orelha e um pouco na testa).
  // É o que o pezinho tira. Em cabelo comprido de mulher fica escondido, então não entra.
  if (!pf.mulher || pf.tamanho === 'curto') {
    const fase = entre(0, 6.28);
    for (let i = 0; i < 2800; i++) {
      const g = entre(-180, 180), a = Math.abs(g), az = g * GR;
      const fundo = a < 45 ? .07 : a < 100 ? .13 : .26;
      const y = linha(az) - .02 - Math.random() ** 1.3 * fundo;
      if (Math.random() > (a < 45 ? .2 : a < 100 ? .65 : 1) * (.6 + .4 * Math.sin(g * .21 + y * 38 + fase))) continue;
      const n = dir(az, y);
      if (Math.hypot(Math.abs(n[0]) - 1, n[1] + .02, n[2]) < .3) continue;   // orelha
      fios.push({ n, len: entre(.006, .017), grupo: GRUPO.CABELO, fora: 1, groom: tangente(n, [entre(-.4, .4), -1, 0]), cor: varia(pf.cor), lift: entre(.15, .35), larg: .0005, onda: .12 });
    }
  }
  // sobrancelhas
  for (const lado of [-1, 1]) for (let i = 0; i < 260; i++) {
    const u = Math.random(), az = lado * (7 + u * 27) * GR;
    const y = .265 + Math.sin(u * Math.PI) * .045 - u * .012 + entre(-.022, .022) * (1 - u * .4);
    const n = dir(az, y);
    fios.push({ n, len: entre(.006, .010), grupo: GRUPO.SOBRANCELHA, groom: tangente(n, [lado, .12 - u * .5, 0]), lift: .12, cor: varia(pf.cor.map(c => c * .75)), larg: .00042, onda: 0 });
  }
  if (pf.barba) {
    const comp = entre(.012, .04);
    for (let i = 0; i < 4200; i++) {
      const az = entre(-84, 84) * GR, y = entre(-.86, -.22);
      const a = Math.abs(az) / GR;
      const teto = a < 25 ? -.56 : -.56 + (a - 25) / 59 * .54; // bochecha sobe perto da costeleta
      if (y > teto) continue;
      const n = dir(az, y);
      const queixo = suave(-.45, -.8, y) * suave(60, 0, a);
      fios.push({ n, len: comp * (.5 + .8 * queixo) * entre(.8, 1.2), grupo: GRUPO.BARBA, groom: tangente(n, [n[0] * .2, -1, 0]), lift: .3, cor: varia(pf.cor.map(c => c * .9)), larg: .00045, onda: .2 });
    }
    for (let i = 0; i < 520; i++) {
      const az = entre(-24, 24) * GR, y = entre(-.37, -.29) - Math.abs(az) * .14;
      const n = dir(az, y);
      fios.push({ n, len: entre(.010, .020), grupo: GRUPO.BIGODE, groom: tangente(n, [Math.sign(az), -.55, 0]), lift: .2, cor: varia(pf.cor.map(c => c * .9)), larg: .00045, onda: .08 });
    }
  }
  return fios;
}

// ---------- modelo 3D ----------
const observador = new THREE.Vector3(0, 1.5, 1), alvoOlho = new THREE.Vector3();
const irises = {};
function texturaIris(cor) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const g = cv.getContext('2d');
  // na calota, a altura da textura é a distância até o centro do olho
  g.fillStyle = cor; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 220; i++) { g.strokeStyle = Math.random() < .5 ? 'rgba(255,225,160,.35)' : 'rgba(0,0,0,.4)'; const x = Math.random() * 256; g.beginPath(); g.moveTo(x, 35); g.lineTo(x + (Math.random() - .5) * 8, 40 + Math.random() * 70); g.stroke(); }
  g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 104, 256, 24);
  g.fillStyle = '#050303'; g.fillRect(0, 0, 256, 46);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const mat = (cor, o = {}) => new THREE.MeshStandardMaterial({ color: cor, roughness: .75, ...o });
function peca(geo, m, x, y, z, pai) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); geo.computeBoundingSphere(); o.castShadow = geo.boundingSphere.radius > .035; o.receiveShadow = true; pai.add(o); return o; }
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// membro afilado entre dois pontos, com as pontas arredondadas
function membro(a, b, ra, rb, m, pai) {
  const d = b.clone().sub(a), L = d.length();
  const g = new THREE.Group(); g.position.copy(a); g.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); pai.add(g);
  peca(new THREE.CylinderGeometry(rb, ra, L, 24, 4, true), m, 0, L / 2, 0, g);
  peca(new THREE.SphereGeometry(ra, 14, 9), m, 0, 0, 0, g);
  peca(new THREE.SphereGeometry(rb, 14, 9), m, 0, L, 0, g);
  return g;
}
// tecido: um torno com pregas em volta
function torno(pontos, segmentos, prega) {
  const geo = new THREE.LatheGeometry(pontos.map(([r, y]) => new THREE.Vector2(r, y)), segmentos);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), k = prega(a, y);
    p.setXYZ(i, x * k, y, z * k);
  }
  geo.computeVertexNormals();
  return geo;
}
export class Cliente {
  constructor(perfil, fios) {
    this.pf = perfil;
    this.grupo = new THREE.Group();          // origem = chão, sob o cliente
    const corpo = this.corpo = new THREE.Group(); this.grupo.add(corpo);
    const cab = this.busto = new THREE.Group(); this.grupo.add(cab);
    const cran = this.cabeca = new THREE.Group(); this.grupo.add(cran);
    const camisa = mat(perfil.camisa, { roughness: .9, side: THREE.DoubleSide }), calca = mat('#2c3444', { roughness: .9 });
    const pele = mat(perfil.pele, { roughness: .6 }), sombra = mat(new THREE.Color(perfil.pele).multiplyScalar(.72), { roughness: .7 });
    const sapato = mat('#1a1614', { roughness: .35 }), botao = mat('#ece6d8', { roughness: .4 });

    // tronco com ombros, cintura e gola
    const tronco = torno([[.001, -.667], ...[...PERFIL_TRONCO].reverse(), [.05, -.168]], 56,
      (a, y) => 1 + .022 * Math.sin(a * 9 + y * 30) * suave(-.3, -.5, y) + .01 * Math.sin(a * 17 - y * 55));
    { // o tronco é achatado, mas a gola fica redonda em volta do pescoço
      const p = tronco.attributes.position;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, p.getZ(i) * achatado(y) + golaZ(y)); }
      tronco.computeVertexNormals();
    }
    this.tronco = peca(tronco, camisa, 0, 0, 0, cab);
    for (let i = 0; i < 4; i++) peca(new THREE.SphereGeometry(.006, 8, 6), botao, 0, -.25 - i * .085, (.188 - i * .009) * .64 + .004, cab).scale.z = .45;
    peca(new THREE.CylinderGeometry(.153, .153, .032, 48, 1, true), mat('#3a2416', { side: THREE.DoubleSide, roughness: .5 }), 0, -.648, 0, cab).scale.z = .66;
    peca(new THREE.BoxGeometry(.032, .028, .008), mat('#c9a44a', { metalness: .8, roughness: .3 }), 0, -.648, .103, cab);
    // braços e mãos
    for (const s of [-1, 1]) {
      const ombro = V3(s * .166, -.262, 0), cotovelo = V3(s * .228, -.445, -.005), pulso = V3(s * .232, -.585, .055);
      membro(ombro, cotovelo, .044, .036, camisa, cab);
      membro(cotovelo, cotovelo.clone().lerp(pulso, .25), .04, .036, camisa, cab);
      membro(cotovelo.clone().lerp(pulso, .2), pulso, .033, .02, pele, cab);
      const m = criaMao(.45, -s, pele); m.scale.setScalar(1.15);
      m.position.copy(pulso).add(V3(0, -.03, .014)); m.rotation.set(-1.15, 0, s * .12); cab.add(m);
      (this.maos ||= []).push(m);
    }
    // pernas e sapatos
    this.pernas = new THREE.Group(); cab.add(this.pernas);
    for (const s of [-1, 1]) {
      const c = new THREE.Group(); c.position.set(s * .085, -.66, 0); this.pernas.add(c);
      membro(V3(0, 0, 0), V3(0, -.29, 0), .074, .052, calca, c);
      const j = new THREE.Group(); j.position.y = -.29; c.add(j);
      membro(V3(0, 0, 0), V3(0, -.27, 0), .052, .038, calca, j);
      const pe = peca(new THREE.CapsuleGeometry(.047, .11, 8, 24), sapato, 0, -.306, .04, j); pe.rotation.x = Math.PI / 2; pe.scale.set(1.05, 1, .7);
      peca(new THREE.BoxGeometry(.1, .012, .2), mat('#4a3a2c'), 0, -.34, .04, j);
    }

    // cabeça realista, única por pessoa
    const rosto3d = criaCabeca(perfil); this.tab = rosto3d.tab; this.tom = rosto3d.tom; this.couro = rosto3d.couro;
    const pintura = pintaRosto(perfil);
    const mapa = new THREE.CanvasTexture(pintura.cor); mapa.colorSpace = THREE.SRGBColorSpace; mapa.anisotropy = 8; mapa.wrapS = THREE.RepeatWrapping;
    const relevo = new THREE.CanvasTexture(pintura.rel); relevo.anisotropy = 8; relevo.wrapS = THREE.RepeatWrapping;
    this.texturas = [mapa, relevo];
    this.bola = peca(rosto3d.geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: mapa, bumpMap: relevo, bumpScale: 1.1, roughness: .52, side: THREE.DoubleSide }), 0, 0, 0, cran);
    const cilio = new THREE.MeshBasicMaterial({ color: '#140c08', transparent: true, opacity: perfil.mulher ? .38 : .18, side: THREE.DoubleSide, depthWrite: false });
    this.bola.material = [this.bola.material, cilio];
    // o mouse mira numa cópia sem as expressões, que é bem mais leve de testar
    const semExp = new THREE.BufferGeometry(); semExp.setAttribute('position', rosto3d.geo.attributes.position); semExp.setIndex(rosto3d.geo.index); semExp.boundingSphere = rosto3d.geo.boundingSphere;
    const alvoMira = new THREE.Mesh(semExp, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    this.bola.raycast = (rc, saida) => { alvoMira.matrixWorld = this.bola.matrixWorld; const de = saida.length; alvoMira.raycast(rc, saida); for (let i = de; i < saida.length; i++) saida[i].object = this.bola; };

    // olhos com íris e córnea; as pálpebras são da própria malha
    const branco = mat('#c9c0b6', { roughness: .22 });
    const irisMat = new THREE.MeshStandardMaterial({ map: texturaIris(sorteia(['#5a3418', '#2e1a0e', '#4a2a12', '#5d7a3c', '#3c6a96', '#8a5f28'])), roughness: .15, transparent: true });
    this.texturas.push(irisMat.map);
    const cornea = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .1, roughness: .02, clearcoat: 1, clearcoatRoughness: 0, depthWrite: false });
    this.olhos = [];
    const ro = rosto3d.ro;
    for (const [i, centro] of rosto3d.olhos.entries()) {
      const s = Math.sign(centro.x) || (i ? 1 : -1);
      const o = new THREE.Group(); o.position.copy(centro); cran.add(o);
      const globo = new THREE.Group(); o.add(globo);
      peca(new THREE.SphereGeometry(ro, 32, 24), branco, 0, 0, 0, globo);
      peca(new THREE.SphereGeometry(ro * 1.008, 40, 12, 0, Math.PI * 2, 0, .43), irisMat, 0, 0, 0, globo).rotation.x = Math.PI / 2;
      peca(new THREE.SphereGeometry(ro * .5, 20, 14), cornea, 0, 0, ro * .56, globo);
      this.olhos.push({ grupo: o, globo, s });
    }
    this.humor(0);

    // capa com dobras
    this.capa = new THREE.Group(); this.capa.visible = false; cab.add(this.capa);
    const pano = mat('#e9e6df', { side: THREE.DoubleSide, roughness: .86 });
    const capa = torno([...PERFIL_CAPA].reverse(), 160, prega);
    { const p = capa.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - golaZ(p.getY(i))); capa.computeVertexNormals(); }   // o pano é girado meia volta
    this.pano = peca(capa, pano, 0, 0, 0, this.capa); this.pano.rotation.y = Math.PI;
    this.capaId = 'branca'; this.golaId = null; this.gola = null;
    peca(new THREE.TorusGeometry(.087, .0075, 8, 48), mat('#b3342c', { roughness: .6 }), 0, -.132, -.014, this.capa).rotation.x = Math.PI / 2;
    peca(new THREE.SphereGeometry(.009, 9, 7), mat('#c9ced4', { metalness: .9, roughness: .25 }), 0, -.132, -.106, this.capa);

    // cabelo
    this.cabelo = new Cabelo(fios || fiosDoPerfil(perfil), this.tab);
    cran.add(this.cabelo.mesh);
    this.cabeca.position.y = this.busto.position.y = 1.28;
    this.prepararCouro();
    this.pintarCouro();
  }
  vestirCapa(id) {
    this.capaId = id; this.capa.visible = true; this.cabelo.usaCapa(true);
    this.pano.material.map = texturaCapa(id); this.pano.material.color.set('#ffffff'); this.pano.material.needsUpdate = true;
  }
  vestirGola(id) {
    if (this.gola) { this.gola.removeFromParent(); this.gola.traverse(o => o.geometry?.dispose()); this.gola = null; }
    this.golaId = id;
    if (id) { this.gola = golaNoPescoco(id); this.busto.add(this.gola); }
  }
  // irritado: balança a cabeça; furioso: o corpo treme
  treme(t, raiva) {
    const h = Math.max(0, (raiva - 30) / 70);
    for (const [i, m] of (this.maos || []).entries()) {
      m.rotation.x = -1.15 + Math.sin(t * 23 + i * 2) * .14 * h;
      m.rotation.y = Math.sin(t * 19 + i) * .12 * h;
    }
    const c = Math.max(0, (raiva - 45) / 55), b = Math.max(0, (raiva - 65) / 35);
    this.cabeca.rotation.y = Math.sin(t * 13) * .09 * c * (.6 + .4 * Math.sin(t * 2.3));
    this.cabeca.rotation.z = Math.sin(t * 9.5) * .022 * c;
    this.grupo.position.x = Math.sin(t * 41) * .005 * b;
    this.grupo.position.z = Math.sin(t * 33 + 1) * .004 * b;
  }
  humor(h) { // -1 bravo, 0 neutro, 1 feliz
    this.humorAtual = h;
    const m = this.bola.morphTargetInfluences; m[2] = Math.max(0, h); m[3] = Math.max(0, -h);
  }
  piscar(dt) {
    this.relogio = (this.relogio ?? 1 + Math.random() * 3) - dt;
    const f = this.relogio < 0 ? Math.sin(Math.min(1, -this.relogio / .16) * Math.PI) : 0;
    if (this.relogio < -.16) this.relogio = 2 + Math.random() * 4;
    this.bola.morphTargetInfluences[0] = .17 + .83 * f;   // em repouso a pálpebra cobre um pouco a íris
    // o olhar passeia e de vez em quando procura o barbeiro
    this.tOlhar = (this.tOlhar ?? 0) - dt;
    if (this.tOlhar <= 0) { this.tOlhar = .5 + Math.random() * 2.2; this.segue = Math.random() < .65; this.desvio = [(Math.random() - .5) * .35, (Math.random() - .5) * .16]; }
    if (observador) {
      alvoOlho.copy(observador); this.cabeca.worldToLocal(alvoOlho);
      for (const o of this.olhos) {
        const d = alvoOlho.clone().sub(o.grupo.position), longe = d.z < .1;
        const yaw = this.segue && !longe ? clamp(Math.atan2(d.x, d.z), -.34, .34) : this.desvio[0];
        const pit = this.segue && !longe ? clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -.2, .22) : this.desvio[1];
        o.globo.rotation.y += (yaw - o.globo.rotation.y) * Math.min(1, dt * 18); o.globo.rotation.x += (pit - o.globo.rotation.x) * Math.min(1, dt * 18);
      }
    }
    // boca abrindo enquanto fala
    this.falando = Math.max(0, (this.falando || 0) - dt);
    const abre = this.falando > 0 ? Math.abs(Math.sin(this.falando * 13) * Math.sin(this.falando * 5.3 + 1)) : 0;
    this.bola.morphTargetInfluences[1] = abre * .75;
  }
  olhaPara(p) { observador.copy(p); }
  fala(s) { this.falando = s; }
  // cada vértice da cabeça "enxerga" os fios mais próximos para escurecer o couro cabeludo
  prepararCouro() {
    const pos = this.bola.geometry.attributes.position, h = this.cabelo;
    const cel = new Map(), chave = (x, y, z) => ((x + 16) * 32 + (y + 16)) * 32 + (z + 16);
    const S = 11;
    for (let i = 0; i < h.N; i++) {
      if (h.grupo[i] === GRUPO.SOBRANCELHA) continue;
      const k = chave(Math.round(h.nor[i * 3] * S), Math.round(h.nor[i * 3 + 1] * S), Math.round(h.nor[i * 3 + 2] * S));
      if (!cel.has(k)) cel.set(k, []);
      cel.get(k).push(i);
    }
    this.viz = [];
    const d3 = [0, 0, 0], di = [0, 0, 0];
    for (let v = 0; v < pos.count; v++) {
      const m = Math.hypot(pos.getX(v), pos.getY(v), pos.getZ(v));
      const x = pos.getX(v) / m, y = pos.getY(v) / m, z = pos.getZ(v) / m;
      if (!this.couro[v]) { this.viz.push([]); continue; }
      // os três mais próximos
      d3.fill(9); di.fill(-1);
      const cx = Math.round(x * S), cy = Math.round(y * S), cz = Math.round(z * S);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let e = -1; e <= 1; e++) {
        const l = cel.get(chave(cx + a, cy + b, cz + e));
        if (l) for (const i of l) {
          const d = (h.nor[i * 3] - x) ** 2 + (h.nor[i * 3 + 1] - y) ** 2 + (h.nor[i * 3 + 2] - z) ** 2;
          if (d >= .008 || d >= d3[2]) continue;
          let k = 2;
          while (k > 0 && d < d3[k - 1]) { d3[k] = d3[k - 1]; di[k] = di[k - 1]; k--; }
          d3[k] = d; di[k] = i;
        }
      }
      this.viz.push(di.filter(i => i >= 0));
    }
  }
  pintarCouro() {
    const at = this.bola.geometry.attributes.color, h = this.cabelo, a = at.array, t = this.tom;
    const pelo = new THREE.Color().setRGB(...this.pf.cor);
    for (let v = 0; v < at.count; v++) {
      const l = this.viz[v];
      let q = 0;
      for (const i of l) if (h.len[i] >= MIN) q++;
      const k = q ? .66 * q / l.length : 0, o = v * 3;
      a[o] = t[o] + (pelo.r - t[o]) * k; a[o + 1] = t[o + 1] + (pelo.g - t[o + 1]) * k; a[o + 2] = t[o + 2] + (pelo.b - t[o + 2]) * k;
    }
    at.needsUpdate = true;
  }
  sentado(s) {
    this.pernas.children.forEach(p => { p.rotation.x = s ? -Math.PI / 2 : 0; p.children[p.children.length - 1].rotation.x = s ? Math.PI / 2 : 0; });
  }
  anda(t) { this.pernas.children.forEach((p, i) => { p.rotation.x = Math.sin(t * 9 + i * Math.PI) * .45; p.children[p.children.length - 1].rotation.x = 0; }); }
  descarta() { this.texturas.forEach(t => t.dispose()); this.cabelo.descarta(); this.grupo.removeFromParent(); this.grupo.traverse(o => o.geometry?.dispose()); }
}

// ---------- cortes e barbas ----------
export const BARBAS = [
  { id: 'manter', nome: 'não mexe na barba', preco: 0, f: (g, n, o) => o },
  { id: 'feita', nome: 'barba feita na navalha', preco: 12, f: () => 0 },
  { id: 'aparada', nome: 'barba aparada em 6 mm', preco: 15, f: (g, n, o) => Math.min(o, 6) },
  { id: 'bigode', nome: 'só o bigode', preco: 14, f: (g, n, o) => g === GRUPO.BIGODE ? o : 0 },
  { id: 'cavanhaque', nome: 'cavanhaque', preco: 18, f: (g, n, o) => g === GRUPO.BIGODE || (Math.abs(n[0]) < .34 && n[1] < -.5) ? o : 0 },
];

// dá para fazer este corte neste cabelo? (não falta comprimento e sobra o que cortar)
export function possivel(fios, corte) {
  let total = 0, falta = 0, muda = 0;
  // cortes de cacho e crespo só em quem tem cacho
  if (corte.fam === 'Cachos e Crespos') {
    const f = fios.find(f => f.grupo === GRUPO.CABELO);
    if (!f || f.onda < .7) return false;
  }
  for (let i = 0; i < fios.length; i += 9) {
    const f = fios[i];
    if (f.grupo !== GRUPO.CABELO || f.fora) continue;
    total++;
    const o = f.len * 1000, quer = corte.f(f.n, 999), real = clamp(corte.f(f.n, o), 0, o);
    if (quer < 900 && !corte.menos && quer > o * 1.08 + 4) falta++;
    if (o - real > Math.max(4, o * .1)) muda++;
  }
  // "longo" no nome só para quem tem cabelo comprido
  if (/^Longo/.test(corte.nome) && !fios.some(f => f.grupo === GRUPO.CABELO && f.len > .13)) return false;
  if (corte.menos) return fios.some(f => f.grupo === 0 && f.len * 1000 > corte.menos + 90);
  // cortes só de franja mexem em pouca gente
  return falta / total < .09 && muda / total > (corte.dica.startsWith('franja') ? .04 : .12);
}

export function sorteiaPedido(pf, fios, corteId, recentes = []) {
  let corte = corteId && CORTES.find(c => c.id === corteId);
  if (!corte || !possivel(fios, corte)) {
    const cabem = CORTES.filter(c => possivel(fios, c));
    const novos = cabem.filter(c => !recentes.includes(c.id));
    // sorteia primeiro a família, para um grupo grande não dominar
    let base = novos.length ? novos : cabem;
    // mulher pede mais corte de salão; homem, mais corte de barbearia (de vez em quando trocam)
    const preferidos = base.filter(c => DE_SALAO.has(c.fam) === !!pf.mulher);
    if (preferidos.length && Math.random() < (pf.mulher ? .8 : .92)) base = preferidos;
    const fam = sorteia([...new Set(base.map(c => c.fam))]);
    corte = sorteia(base.filter(c => c.fam === fam));
  }
  const barba = pf.barba ? sorteia(BARBAS) : BARBAS[0];
  const risco = !pf.mulher && Math.random() < .1;
  return { corte, barba, risco, cor: sorteiaCor(pf) };
}

// comprimento desejado (em metros) de cada fio
export function alvos(cabelo, pedido) {
  const t = new Float32Array(cabelo.N);
  t.desenho = new Uint8Array(cabelo.N);
  for (let i = 0; i < cabelo.N; i++) {
    const n = [cabelo.nor[i * 3], cabelo.nor[i * 3 + 1], cabelo.nor[i * 3 + 2]];
    const g = cabelo.grupo[i], o = cabelo.orig[i] * 1000;
    let mm = o;
    if (cabelo.fora[i]) mm = 0;   // pezinho: fora da linha sai tudo
    else if (g === GRUPO.CABELO) { mm = pedido.corte.f(n, o); if (pedido.corte.marca(n)) t.desenho[i] = 1; }
    else if (g === GRUPO.SOBRANCELHA) mm = pedido.risco && n[0] > .36 && n[0] < .43 ? 0 : o;
    else mm = pedido.barba.f(g, n, o);
    t[i] = clamp(mm, 0, o) / 1000;
  }
  return t;
}

export function avaliar(cabelo, alvo) {
  const partes = {};
  let riscos = 0, riscados = 0, pez = 0, limpos = 0;
  for (let i = 0; i < cabelo.N; i++) {
    if (cabelo.fora[i]) { pez++; if (cabelo.len[i] < .0025) limpos++; continue; }
    if (alvo.desenho?.[i]) { riscos++; if (cabelo.len[i] < .0016) riscados++; }
    const nome = cabelo.grupo[i] === 0 ? 'cabelo' : cabelo.grupo[i] === 1 ? 'sobrancelha' : 'barba';
    const p = partes[nome] ||= { precisa: 0, certo: 0, falta: 0, fora: 0, manter: 0, estragou: 0 };
    const o = cabelo.orig[i], t = alvo[i], c = cabelo.len[i];
    const tol = Math.max(.003, Math.min(t * .3, (o - t) * .5));
    if (o - t > .004) {
      p.precisa++;
      p.falta += o - t; p.fora += Math.min(o - t, Math.abs(c - t));
      const e = Math.abs(c - t);
      p.certo += e <= tol ? 1 : e <= Math.min(tol * 2.2, (o - t) * .75) ? .5 : 0;
    } else {
      p.manter++;
      if (t - c > tol) p.estragou += Math.min(1, (t - c) / Math.max(t, .004));
    }
  }
  const saida = {};
  let soma = 0, peso = 0;
  for (const [nome, p] of Object.entries(partes)) {
    let nota = 100;
    if (p.precisa) nota = 100 * (.65 * p.certo / p.precisa + .35 * (1 - p.fora / (p.falta || 1)));
    const total = p.precisa + p.manter;
    nota = nota * (p.precisa / total) + 100 * (p.manter / total) * (p.precisa ? p.certo / p.precisa : 1);
    nota -= 180 * p.estragou / total;
    nota = clamp(nota, 0, 100);
    saida[nome] = Math.round(nota);
    const w = nome === 'cabelo' ? 3 : nome === 'barba' ? (p.precisa || p.estragou ? 1.4 : .3) : (p.estragou > 3 || p.precisa ? 1 : .15);
    soma += nota * w; peso += w;
  }
  // o desenho conta à parte: é fino, sumiria no meio do resto
  if (riscos) { saida.desenho = Math.round(100 * riscados / riscos); soma += saida.desenho * 1.2; peso += 1.2; }
  if (pez) { saida.pezinho = Math.round(100 * limpos / pez); soma += saida.pezinho * 1.2; peso += 1.2; }
  saida.nota = Math.round(soma / peso);
  return saida;
}
