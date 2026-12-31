// O salão: paredes, espelho, cadeira, bancada com gavetas, banco de espera e os objetos das ferramentas.
import * as THREE from 'three';
import { penteGuia, penteTesoura, penteDeMao, tesoura, navalha, itemExtra } from './itens.js';

const mat = (cor, o = {}) => new THREE.MeshStandardMaterial({ color: cor, roughness: .75, ...o });
function peca(geo, m, x, y, z, pai) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); geo.computeBoundingSphere(); o.castShadow = geo.boundingSphere.radius > .035; o.receiveShadow = true; pai.add(o); return o; }
const caixa = (w, h, d, m, x, y, z, pai) => peca(new THREE.BoxGeometry(w, h, d), m, x, y, z, pai);

// caixa de cantos arredondados
function redonda(w, h, d, r) {
  const e = Math.min(r, w / 2, h / 2, d / 2) * .98, sh = new THREE.Shape();
  const x = w / 2 - e, y = h / 2 - e;
  sh.absarc(x, y, .0001, 0, Math.PI / 2); sh.absarc(-x, y, .0001, Math.PI / 2, Math.PI); sh.absarc(-x, -y, .0001, Math.PI, Math.PI * 1.5); sh.absarc(x, -y, .0001, Math.PI * 1.5, Math.PI * 2);
  const g = new THREE.ExtrudeGeometry(sh, { depth: d - 2 * e, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelSegments: 5, curveSegments: 6 });
  g.translate(0, 0, -(d - 2 * e) / 2);
  return g;
}
const fofa = (w, h, d, r, m, x, y, z, pai) => peca(redonda(w, h, d, r), m, x, y, z, pai);
const giro = (pontos, m, x, y, z, pai, s = 40) => peca(new THREE.LatheGeometry(pontos.map(([a, b]) => new THREE.Vector2(a, b)), s), m, x, y, z, pai);
// frasco com ombro, gargalo e tampa
function frasco(corpo, tampa, raio, alt, x, y, z, pai) {
  giro([[0, 0], [raio * .92, 0], [raio, alt * .05], [raio, alt * .7], [raio * .9, alt * .8], [raio * .42, alt * .9], [raio * .38, alt], [0, alt]], corpo, x, y, z, pai);
  cil(raio * .46, raio * .46, alt * .12, tampa, x, y + alt * 1.04, z, pai, 28);
  for (let i = 0; i < 2; i++) peca(new THREE.TorusGeometry(raio * .46, .0012, 5, 16), tampa, x, y + alt * (1 + i * .06), z, pai).rotation.x = Math.PI / 2;
  cil(raio * 1.012, raio * 1.012, alt * .26, mat('#efe6cf', { roughness: .8 }), x, y + alt * .4, z, pai, 40);
}
const cil = (r1, r2, h, m, x, y, z, pai, s = 36) => peca(new THREE.CylinderGeometry(r1, r2, h, s), m, x, y, z, pai);

function textura(w, h, desenha, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  desenha(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
  return t;
}
const madeira = (base, tabuas, rx, ry) => textura(512, 512, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const lw = w / tabuas;
  for (let i = 0; i < tabuas; i++) {
    g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,230,200'},${Math.random() * .12})`; g.fillRect(i * lw, 0, lw, h);
    g.strokeStyle = 'rgba(0,0,0,.09)';
    for (let k = 0; k < 26; k++) { const x = i * lw + Math.random() * lw; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, h * .3, x - 6, h * .6, x + 2, h); g.stroke(); }
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(i * lw, 0, 2, h);
  }
}, rx, ry);

export function placa(linhas, w, h, fundo = '#efe6cf', tinta = '#5a2a1c') {
  const t = textura(512, Math.round(512 * h / w), (g, W, H) => {
    g.fillStyle = fundo; g.fillRect(0, 0, W, H);
    g.strokeStyle = tinta; g.lineWidth = 8; g.strokeRect(12, 12, W - 24, H - 24);
    g.fillStyle = tinta; g.textAlign = 'center'; g.textBaseline = 'middle';
    const lh = (H - 50) / linhas.length;
    linhas.forEach((l, i) => {
      let tam = Math.min(lh * .82, 90);
      do { g.font = `bold ${tam}px Georgia, serif`; tam -= 2; } while (g.measureText(l).width > W - 60 && tam > 10);
      g.fillText(l, W / 2, 28 + lh * (i + .5));
    });
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .9 }));
}

export function rotulo(texto) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.font = 'bold 30px Segoe UI, sans-serif';
  const w = Math.min(250, g.measureText(texto).width + 24);
  g.fillStyle = 'rgba(20,14,10,.85)'; g.beginPath(); g.roundRect(128 - w / 2, 8, w, 48, 12); g.fill();
  g.fillStyle = '#ffe9c2'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texto, 128, 33, 232);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false }));
  s.scale.set(.17, .0425, 1); s.renderOrder = 10;
  return s;
}

// ---------- ferramentas (modelos 3D) ----------
const metal = mat('#c9ced4', { metalness: .85, roughness: .28 });
const preto = mat('#1b1b1f', { roughness: .45 });
const vermelho = mat('#a3282c', { roughness: .4 });
const osso = mat('#e8dcc0', { roughness: .6 });

export function modeloFerramenta(id) {
  const g = new THREE.Group();
  if (id === 'tesoura' || id === 'desbaste') {
    const t = tesoura(id === 'desbaste'); return t;
  } else if (id === 'maquina' || id === 'acabamento') {
    const k = id === 'maquina' ? 1 : .72;
    fofa(.052 * k, .034 * k, .13 * k, .015 * k, id === 'maquina' ? vermelho : preto, 0, 0, .03, g);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) fofa(.004, .02 * k, .006, .002, preto, s * .0262 * k, 0, (.03 + i * .011) * k, g);
    for (const x of [-.01, .01]) peca(new THREE.SphereGeometry(.0028, 8, 6), metal, x * k, .0172 * k, .058 * k, g);
    cil(.024 * k, .026 * k, .05 * k, id === 'maquina' ? vermelho : preto, 0, 0, .03 + .08 * k, g).rotation.x = Math.PI / 2;
    caixa(.05 * k, .012 * k, .028 * k, metal, 0, -.006, .03 - .075 * k, g);
    for (let i = 0; i < 12; i++) caixa(.0018 * k, .005, .01 * k, metal, (-.022 + i * .004) * k, -.009, .03 - .093 * k, g);
    caixa(.016 * k, .008, .03 * k, metal, 0, .019 * k, .02, g);
    const pente = new THREE.Group(); pente.name = 'pente'; g.add(pente);
    for (let i = 0; i < 9; i++) caixa(.0028, .016, .03, preto, -.024 + i * .006, -.018, .03 - .085 * k, pente);
    pente.visible = false;
  } else if (id === 'navalha') {
    g.add(navalha());
  } else if (id === 'pente') {
    g.add(penteDeMao());
  } else if (id === 'spray' || id === 'alcool') {
    const corpo = id === 'spray' ? mat('#7fc4e8', { transparent: true, opacity: .75, roughness: .15 }) : mat('#e9efe9', { roughness: .3 });
    giro([[0, -.075], [.031, -.075], [.035, -.066], [.035, .02], [.03, .032], [.016, .04], [.015, .05], [0, .05]], corpo, 0, 0, .02, g);
    cil(.014, .02, .03, preto, 0, .05, .02, g);
    caixa(.018, .022, .06, id === 'spray' ? preto : vermelho, 0, .073, .002, g);
    caixa(.006, .03, .008, preto, 0, .045, -.012, g).rotation.x = -.3;
  } else if (id === 'secador') {
    giro([[0, -.07], [.028, -.066], [.031, -.045], [.038, .02], [.039, .05], [.033, .064], [0, .068]], mat('#e6d3a8', { roughness: .28 }), 0, .02, .02, g, 48).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) peca(new THREE.TorusGeometry(.028 - i * .007, .0014, 5, 24), preto, 0, .02, .09, g);
    cil(.022, .028, .04, preto, 0, .02, -.065, g).rotation.x = Math.PI / 2;
    cil(.016, .018, .09, preto, 0, -.045, .045, g).rotation.x = .28;
  } else if (id === 'gel') {
    cil(.04, .037, .055, mat('#2f9e6e', { transparent: true, opacity: .85, roughness: .2 }), 0, 0, 0, g);
    cil(.042, .042, .014, preto, 0, .035, 0, g);
  } else if (id === 'tinta') {
    cil(.026, .03, .1, mat('#7b3fa0', { roughness: .4 }), 0, 0, .02, g);
    cil(.004, .012, .05, osso, 0, .075, .02, g);
  } else if (id === 'tonico') {
    cil(.03, .034, .075, mat('#c8861c', { transparent: true, opacity: .85, roughness: .1 }), 0, -.01, 0, g);
    cil(.012, .012, .04, mat('#c8861c', { roughness: .1 }), 0, .048, 0, g);
    cil(.014, .014, .018, osso, 0, .075, 0, g);
  } else if (id === 'espanador') {
    cil(.011, .016, .09, mat('#7a4a26'), 0, 0, .055, g).rotation.x = Math.PI / 2;
    for (let i = 0; i < 70; i++) {
      const f = cil(.0006, .0012, .05, osso, (Math.random() - .5) * .04, (Math.random() - .5) * .025, -.012, g, 4);
      f.rotation.x = Math.PI / 2 + (Math.random() - .5) * .35; f.rotation.z = (Math.random() - .5) * .35;
    }
  } else if (id === 'capa') {
    caixa(.17, .03, .13, mat('#e9e6df', { roughness: .95 }), 0, 0, 0, g);
    caixa(.17, .006, .018, vermelho, 0, .018, -.04, g);
  } else g.add(itemExtra(id));
  return g;
}

const P_ = (num, mm) => ({ num, mm, nome: `pente ${num} · ${String(mm).replace('.', ',')} mm` });
export const PENTES = [
  { num: '0', nome: 'sem pente', mm: .7 },
  P_('½', 1.5), P_('1', 3), P_('1½', 4.5), P_('2', 6), P_('3', 10), P_('4', 13), P_('5', 16), P_('6', 19), P_('7', 22), P_('8', 25), P_('10', 32), P_('12', 38),
  // pentes de orelha: inclinados, só cortam em volta da orelha daquele lado (lado do cliente)
  { num: 'E', nome: 'orelha esquerda · 1,5 a 6 mm', mm: 6, orelha: 1 },
  { num: 'D', nome: 'orelha direita · 1,5 a 6 mm', mm: 6, orelha: -1 },
];

export const modeloPente = i => penteGuia(i, PENTES[i]);
// a tesoura de desbaste tem a própria fileira, com dois pentes mais compridos
export const PENTES_DESBASTE = [{ num: '0', nome: 'sem pente', mm: 0 }, ...PENTES.slice(1, 13), P_('14', 45), P_('16', 50)];
export const modeloPenteTesoura = i => penteTesoura(i, PENTES_DESBASTE[i]);

// o que fica em cima do pano: [id, nome, x, z, ajuste]
const EM_CIMA = [
  ['maquina', 'Maquininha', -.15, -1.19, m => { m.position.y = .02; }],
  ['acabamento', 'Acabamento', -.01, -1.19, m => { m.position.y = .015; }],
  ['tesoura', 'Tesoura', .12, -1.19, m => { m.position.y = .008; }],
  ['desbaste', 'Desbaste', .24, -1.19, m => { m.position.y = .008; }],
  ['navalha', 'Navalha', .36, -1.19, m => { m.rotation.z = Math.PI / 2; m.position.y = .008; }],
  ['pente', 'Pente', .56, -1.17, m => { m.position.y = .006; }],
  ['espanador', 'Espanador', .76, -1.21, m => { m.position.y = .018; }],
  ['spray', 'Borrifador', -.56, -1.4, m => { m.position.y = .076; }],
  ['alcool', 'Álcool', -.4, -1.41, m => { m.position.y = .076; }],
  ['secador', 'Secador', .42, -1.4, m => { m.rotation.z = Math.PI / 2; m.rotation.y = -.9; m.position.y = .04; }],
  ['caderno', 'Caderno de cortes', .72, -1.41, () => {}],
  ['presilha', 'Presilhas', -.8, -1.39, m => { m.position.y = .007; }],
  ['toalha', 'Toalha quente', -.67, -1.42, m => { m.position.y = .028; m.rotation.y = 1.2; }],
  ['espuma', 'Espuma e pincel', -.26, -1.39, m => { m.position.y = .022; }],
  ['locao', 'Loção pós-barba', -.12, -1.42, () => {}],
  ['talco', 'Talco', 0, -1.39, () => {}],
  ['medidor', 'Medidor', .13, -1.36, m => { m.position.y = .004; m.rotation.y = .2; }],
  ['espelhoMao', 'Espelho de mão', .25, -1.41, m => { m.position.y = .009; m.rotation.y = -.5; }],
  ['cafe', 'Cafezinho', .58, -1.39, () => {}],
  ['gola', 'Golas e capas', .87, -1.37, () => {}],
];

export const GAVETAS = [
  { nome: 'CAPA', itens: [['capa', 'Capas'], ['gola', 'Golas']] },
  { nome: 'COR E FORMA', itens: [['gel', 'Gel'], ['tinta', 'Tintura']] },
  { nome: 'MILAGRES', itens: [['tonico', 'Tônico']] },
];

export const POS = {
  cadeira: new THREE.Vector3(0, 0, 0),
  porta: new THREE.Vector3(1.3, 0, 3.1),
  banco: [-.06, .55, 1.16, 1.77].map(z => new THREE.Vector3(2.4, 0, z)),
  chamar: new THREE.Vector3(1.6, 0, .85),
  espelhoZ: -1.55,
};

export function montarSalao(cena) {
  const g = new THREE.Group(); cena.add(g);
  const tabuaParede = mat('#ffffff', { map: madeira('#5f8f86', 12, 2, 1) });
  const piso = peca(new THREE.PlaneGeometry(6, 5), mat('#ffffff', { map: madeira('#8a5a38', 9, 2, 2), roughness: .55 }), 0, 0, .9, g);
  piso.rotation.x = -Math.PI / 2; piso.castShadow = false;
  const parede = (w, x, z, ry) => { const p = peca(new THREE.PlaneGeometry(w, 3), tabuaParede, x, 1.5, z, g); p.rotation.y = ry; p.castShadow = false; return p; };
  parede(6, 0, -1.56, 0); parede(6, 0, 3.4, Math.PI); parede(5, -3, .9, Math.PI / 2); parede(5, 3, .9, -Math.PI / 2);
  const teto = peca(new THREE.PlaneGeometry(6, 5), mat('#4a3526'), 0, 3, .9, g); teto.rotation.x = Math.PI / 2; teto.castShadow = false;
  for (let z = -1; z < 3.4; z += 1.1) caixa(6, .1, .12, mat('#3a2718'), 0, 2.95, z, g);

  // moldura do espelho (sem nada atrás do plano do espelho)
  const moldura = mat('#4a2a14', { roughness: .5 });
  const Z = POS.espelhoZ;
  caixa(2.12, .07, .03, moldura, 0, 2.11, Z + .015, g); caixa(2.12, .07, .03, moldura, 0, .97, Z + .015, g);
  for (const s of [-1, 1]) caixa(.07, 1.2, .03, moldura, s * 1.06, 1.54, Z + .015, g);

  // cartazes
  const poe = (p, x, y, z, ry = 0) => { p.position.set(x, y, z); p.rotation.y = ry; g.add(p); };
  poe(placa(['CORTE', 'a partir de R$ 15'], .62, .42), 1.5, 1.95, -1.55);
  poe(placa(['NOTA 90: gorjeta', 'NOTA 70: paga', 'NOTA 50: paga metade', 'ABAIXO: não paga'], .62, .56), 1.5, 1.35, -1.55);
  poe(placa(['CARECA · MILITAR', 'DEGRADÊ · MOICANO', 'SOCIAL · TIGELINHA', 'BARBA · RISQUINHO'], .72, .52, '#d9c9a0'), -1.55, 1.75, -1.55);
  poe(placa(['SALÃO', 'FIO A FIO'], 1.5, .55, '#5a1f1a', '#f3dfa8'), -2.99, 2.25, .9, Math.PI / 2);
  poe(placa(['FIADO SÓ', 'NO DIA 32'], .6, .4), 2.99, 1.9, .85, -Math.PI / 2);

  // porta
  caixa(.9, 2.1, .04, mat('#ffffff', { map: madeira('#6e4224', 5, 1, 1) }), 1.3, 1.05, 3.38, g);
  peca(new THREE.SphereGeometry(.035, 8, 6), metal, 1.0, 1.05, 3.34, g);

  // banco de espera
  const mb = mat('#ffffff', { map: madeira('#7b4b28', 3, 1, 1) });
  caixa(.45, .07, 2.3, mb, 2.6, .44, .85, g);
  caixa(.05, .4, 2.3, mb, 2.86, .75, .85, g);
  for (const z of [-.2, .85, 1.9]) for (const x of [2.45, 2.78]) caixa(.05, .42, .05, preto, x, .21, z, g);

  // cadeira de barbeiro: base cromada, pistão, estofado em gomos
  const couro = mat('#7c1f24', { roughness: .36 }), friso = mat('#d8a23a', { metalness: .7, roughness: .3 });
  giro([[0, 0], [.3, 0], [.305, .012], [.27, .03], [.16, .045], [.11, .075], [.085, .09], [0, .09]], metal, 0, 0, 0, g, 64);
  giro([[.07, .09], [.072, .2], [.055, .215], [.055, .4], [.064, .41], [.064, .44], [.09, .455], [0, .46]], metal, 0, 0, 0, g);
  cil(.008, .008, .2, metal, .15, .25, .02, g, 16).rotation.z = 1.15; peca(new THREE.SphereGeometry(.022, 12, 8), preto, .245, .292, .02, g);
  fofa(.47, .055, .45, .02, metal, 0, .473, 0, g);
  fofa(.45, .075, .43, .03, couro, 0, .532, -.004, g);
  for (const x of [-.115, 0, .115]) fofa(.1, .022, .39, .01, couro, x, .566, -.01, g);
  fofa(.44, .52, .075, .032, couro, 0, .84, .23, g);
  for (const x of [-.11, 0, .11]) fofa(.096, .44, .035, .016, couro, x, .83, .19, g);
  for (const x of [-.055, .055]) for (const y of [.68, .8, .92]) peca(new THREE.SphereGeometry(.008, 8, 6), friso, x, y, .17, g);
  for (const s of [-1, 1]) {
    fofa(.085, .05, .4, .022, couro, s * .283, .735, -.005, g);
    peca(new THREE.TorusGeometry(.085, .013, 7, 24, Math.PI), metal, s * .283, .63, -.02, g).rotation.set(Math.PI, Math.PI / 2, 0);
    cil(.014, .014, .17, metal, s * .283, .65, .13, g, 16);
  }
  // apoio dos pés em grade
  for (const z of [-.27, -.39]) cil(.011, .011, .36, metal, 0, .28, z, g, 16).rotation.z = Math.PI / 2;
  for (let i = 0; i < 6; i++) cil(.006, .006, .12, metal, -.15 + i * .06, .28, -.33, g, 10).rotation.x = Math.PI / 2;
  for (const x of [-.09, .09]) cil(.012, .012, .3, metal, x, .27, -.14, g, 16).rotation.x = Math.PI / 2 - .05;

  // bancada: pano com as ferramentas em cima e três gavetas embaixo
  const mm = mat('#ffffff', { map: madeira('#80502c', 6, 1, 1), roughness: .5 });
  const escuro = mat('#2b1a0f');
  const T = .9; // altura do tampo
  caixa(2.3, .05, .46, mm, 0, T - .025, -1.31, g);
  for (const s of [-1, 1]) caixa(.07, .85, .42, mm, s * 1.11, .425, -1.32, g);
  caixa(2.2, .03, .4, escuro, 0, .56, -1.33, g);
  caixa(2.2, .34, .02, escuro, 0, .71, -1.52, g);
  const pano = mat('#c9bc92', { roughness: 1 });
  caixa(1.82, .004, .27, pano, -.03, T + .002, -1.205, g);

  const bancada = [];
  const poeItem = (dados, nome, x, z, modelo, larg, fundo = .15) => {
    const it = new THREE.Group(); it.position.set(x, T + .004, z); g.add(it); it.add(modelo);
    const r = rotulo(nome); r.position.set(0, .12, .02); r.visible = false; it.add(r);
    const alvo = new THREE.Mesh(new THREE.BoxGeometry(larg, .09, fundo), new THREE.MeshBasicMaterial({ visible: false }));
    alvo.position.y = .045; it.add(alvo); alvo.userData = dados;
    bancada.push({ ...dados, grupo: it, modelo, rotulo: r, alvo });
  };
  for (const [id, nome, x, z, ajusta] of EM_CIMA) {
    let m;
    if (id === 'caderno') {
      m = new THREE.Group();
      caixa(.2, .035, .15, mat('#6b1f1f'), 0, .018, 0, m); caixa(.19, .026, .145, mat('#efe6cf'), .008, .018, 0, m);
      caixa(.2, .006, .15, mat('#6b1f1f'), 0, .037, 0, m);
      const p = placa(['CADERNO', '511 CORTES'], .15, .09, '#d9a94a', '#3a1208'); p.rotation.x = -Math.PI / 2; p.position.y = .041; m.add(p);
    } else m = modeloFerramenta(id);
    ajusta(m);
    poeItem({ item: id }, nome, x, z, m, id === 'caderno' ? .2 : id === 'pente' ? .2 : .11, id === 'spray' || id === 'alcool' ? .09 : .17);
  }

  // aparadores dos lados: finalização à esquerda, rádio e ventilador à direita
  for (const s of [-1, 1]) {
    caixa(.56, .04, .42, mm, s * 1.47, T - .02, -1.31, g);
    for (const x of [-.24, .24]) for (const z of [-.17, .17]) caixa(.035, T - .04, .035, escuro, s * 1.47 + x, (T - .04) / 2, -1.31 + z, g);
    caixa(.5, .025, .36, mm, s * 1.47, .35, -1.31, g);
  }
  [['chapinha', 'Chapinha', -1.33, -1.22, .012], ['babyliss', 'Babyliss', -1.45, -1.22, .014], ['escova', 'Escova', -1.58, -1.22, .008], ['descolorante', 'Descolorante', -1.69, -1.39, 0],
    ['esponja', 'Esponja de twist', -1.33, -1.41, .025], ['pomada', 'Pomada', -1.49, -1.41, 0], ['radio', 'Rádio', 1.38, -1.37, 0], ['ventilador', 'Ventilador', 1.62, -1.3, 0]]
    .forEach(([id, nome, x, z, y]) => { const m = modeloFerramenta(id); m.position.y = y; if (id === 'ventilador') m.rotation.y = -.5; poeItem({ item: id }, nome, x, z, m, id === 'radio' ? .18 : .11, id === 'radio' || id === 'ventilador' ? .14 : .16); });

  const gavetas = GAVETAS.map((def, i) => {
    const gv = new THREE.Group(); const x = -.72 + i * .72; gv.position.set(x, .71, -1.3); g.add(gv);
    caixa(.66, .02, .38, mm, 0, -.11, 0, gv);
    for (const s of [-1, 1]) caixa(.015, .1, .38, mm, s * .323, -.06, 0, gv);
    caixa(.66, .1, .015, mm, 0, -.06, -.19, gv);
    const frente = caixa(.69, .27, .035, mm, 0, .005, .205, gv);
    caixa(.66, .015, .37, mat('#35503f', { roughness: .95 }), 0, -.098, 0, gv);
    const puxa = caixa(.18, .022, .025, metal, 0, .05, .235, gv);
    const p = placa([def.nome], .3, .06); p.position.set(0, -.04, .224); gv.add(p);
    const itens = def.itens.map(([id, nome], k) => {
      const it = new THREE.Group(); gv.add(it);
      it.position.set((k - (def.itens.length - 1) / 2) * .2, -.06, 0);
      const m = modeloFerramenta(id); m.scale.setScalar(.85); it.add(m);
      const r = rotulo(nome); r.position.set(0, .085, .03); r.visible = false; it.add(r);
      const alvo = new THREE.Mesh(new THREE.BoxGeometry(.19, .12, .2), new THREE.MeshBasicMaterial({ visible: false })); it.add(alvo);
      alvo.userData = { item: id, gaveta: i };
      return { id, nome, grupo: it, modelo: m, rotulo: r, alvo };
    });
    frente.userData = puxa.userData = p.userData = { gaveta: i };
    return { grupo: gv, puxadores: [frente, puxa, p], itens, z0: -1.3, aberta: false };
  });

  // fileira de baixo: uma gaveta de pentes da maquininha e outra do desbaste
  for (const [titulo, chave, lista, faz, x] of [['PENTES DA MÁQUINA', 'pente', PENTES, modeloPente, -.37], ['PENTES DO DESBASTE', 'penteD', PENTES_DESBASTE, modeloPenteTesoura, .37]]) {
    const i = gavetas.length, gv = new THREE.Group(); gv.position.set(x, .41, -1.3); g.add(gv);
    caixa(.68, .02, .38, mm, 0, -.11, 0, gv);
    for (const s of [-1, 1]) caixa(.015, .1, .38, mm, s * .333, -.06, 0, gv);
    caixa(.68, .1, .015, mm, 0, -.06, -.19, gv);
    const frente = caixa(.71, .11, .035, mm, 0, -.075, .205, gv);
    caixa(.68, .015, .37, mat('#35503f', { roughness: .95 }), 0, -.098, 0, gv);
    const puxa = caixa(.18, .018, .025, metal, 0, -.04, .235, gv);
    const p = placa([titulo], .42, .06); p.position.set(0, -.092, .224); gv.add(p);
    const itens = lista.map((def, k) => {
      const fundo = k < 8, it = new THREE.Group(); gv.add(it);
      it.position.set(-.287 + (fundo ? k : k - 8 + .5) * .082, -.075, fundo ? -.085 : .075);
      const m = faz(k); it.add(m);
      if (chave === 'penteD') { if (k) { m.rotation.z = Math.PI / 2; m.position.set(-.01, .006, .045); } else m.add(peca(new THREE.BoxGeometry(.03, .004, .06), metal, 0, .004, 0, m)); }
      else m.scale.setScalar(.95);
      const alvo = new THREE.Mesh(new THREE.BoxGeometry(.075, .07, .12), new THREE.MeshBasicMaterial({ visible: false })); alvo.position.y = .02; it.add(alvo);
      alvo.userData = { [chave]: k, gaveta: i };
      const tag = new THREE.Mesh(new THREE.PlaneGeometry(.03, .03), new THREE.MeshBasicMaterial({ map: textura(128, 128, (c, w, h) => {
        c.fillStyle = '#f4efe0'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a1a10'; c.font = 'bold 84px Georgia, serif';
        c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(def.num, w / 2, h / 2 + 4);
      }) }));
      tag.rotation.x = -Math.PI / 2; tag.position.set(0, .0, .065); it.add(tag);
      return { [chave]: k, nome: def.nome, grupo: it, modelo: m, rotulo: new THREE.Group(), alvo };
    });
    frente.userData = puxa.userData = p.userData = { gaveta: i };
    gavetas.push({ nome: titulo, grupo: gv, puxadores: [frente, puxa, p], itens, z0: -1.3, aberta: false });
  }

  // enfeites nas pontas e toalha na prateleira
  const vidro = c => mat(c, { transparent: true, opacity: .7, roughness: .1 });
  [['#8fd0e0', -1.03, .2], ['#d9a441', -.93, .14], ['#c2474a', .99, .13], ['#f0f0ec', 1.07, .19]].forEach(([c, x, h]) => {
    frasco(vidro(c), preto, .036, h, x, T, -1.44, g);
  });
  for (let i = 0; i < 3; i++) fofa(.3 - i * .012, .026, .22, .012, mat(i === 1 ? '#c9d8d4' : '#e8dcc0', { roughness: 1 }), -.75, .589 + i * .025, -1.3, g);

  // vassoura de palha: a origem é o pé das cerdas, o cabo sobe no eixo Y
  const vass = new THREE.Group(); g.add(vass);
  const palha = mat('#c9a23f', { roughness: .95 }), madeiraV = mat('#8a5a38', { roughness: .55 });
  cil(.015, .016, 1.27, madeiraV, 0, .77, 0, vass, 14); peca(new THREE.SphereGeometry(.019, 12, 8), madeiraV, 0, 1.41, 0, vass);
  caixa(.4, .055, .075, madeiraV, 0, .12, 0, vass); caixa(.41, .012, .082, mat('#b3342c'), 0, .09, 0, vass);
  for (let i = 0; i < 44; i++) for (let k = 0; k < 4; k++) {
    const x = -.192 + i * .0089, z = -.027 + k * .018;
    const c = cil(.0022, .0032, .095, palha, x * 1.03, .045, z * 1.3, vass, 4); c.rotation.set(-z * 3.2 + (Math.random() - .5) * .14, 0, x * .45 + (Math.random() - .5) * .14); c.castShadow = false;
  }
  // pá de lixo no chão: o cabelo empurrado para cima dela é recolhido
  const pa = new THREE.Group(); pa.position.set(-2.25, 0, .55); g.add(pa);
  const lata = mat('#7d868e', { metalness: .7, roughness: .4 });
  caixa(.46, .006, .42, lata, 0, .004, 0, pa);
  caixa(.012, .1, .42, lata, -.23, .05, 0, pa); for (const s_ of [-1, 1]) caixa(.46, .07, .012, lata, 0, .035, s_ * .21, pa);
  cil(.011, .011, .7, lata, -.24, .42, 0, pa, 10); caixa(.035, .03, .16, mat('#b3342c'), -.24, .78, 0, pa);

  // poste de barbeiro girando na parede
  const poste = new THREE.Group(); poste.position.set(-2.9, 1.6, -.6); g.add(poste);
  const listras = textura(64, 256, (c, w, h) => { c.fillStyle = '#f4f1ea'; c.fillRect(0, 0, w, h); for (let i = -2; i < 8; i++) for (const [d, cor] of [[0, '#b3342c'], [32, '#21467e']]) { c.fillStyle = cor; c.beginPath(); c.moveTo(0, i * 64 + d); c.lineTo(w, i * 64 + d + 64); c.lineTo(w, i * 64 + d + 80); c.lineTo(0, i * 64 + d + 16); c.fill(); } });
  cil(.07, .07, .52, mat('#ffffff', { map: listras, roughness: .2 }), 0, 0, 0, poste);
  for (const y of [-.3, .3]) giro([[0, -.04], [.085, -.04], [.085, .01], [.05, .05], [0, .06]], metal, 0, y, 0, poste);
  // relógio de parede
  const relogio = new THREE.Group(); relogio.position.set(2.96, 2.3, -.4); relogio.rotation.y = -Math.PI / 2; g.add(relogio);
  cil(.2, .2, .05, mat('#4a2a14'), 0, 0, 0, relogio, 48).rotation.x = Math.PI / 2;
  cil(.17, .17, .008, mat('#f4efe0'), 0, 0, .028, relogio, 48).rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) caixa(.008, .03, .004, preto, Math.sin(i * Math.PI / 6) * .14, Math.cos(i * Math.PI / 6) * .14, .036, relogio).rotation.z = -i * Math.PI / 6;
  const ponteiros = [[.085, .012], [.13, .007]].map(([c, l]) => { const p = new THREE.Group(); p.position.z = .042; relogio.add(p); caixa(l, c, .004, preto, 0, c / 2, 0, p); return p; });
  // planta, bebedouro de barro e revistas
  const vaso = new THREE.Group(); vaso.position.set(-2.6, 0, 2.6); g.add(vaso);
  giro([[0, 0], [.14, 0], [.2, .34], [.22, .36], [0, .36]], mat('#a3522c', { roughness: .9 }), 0, 0, 0, vaso);
  const folha = mat('#2f7d3a', { roughness: .7, side: THREE.DoubleSide });
  for (let i = 0; i < 46; i++) { const a = i * 2.4, h = .45 + (i % 9) * .075, r = .05 + (i % 5) * .045; const f = peca(new THREE.SphereGeometry(.09, 10, 6), folha, Math.cos(a) * r, h, Math.sin(a) * r, vaso); f.scale.set(.45, .08, 1.15); f.rotation.set(-.6, -a, 0); }
  const filtro = new THREE.Group(); filtro.position.set(2.7, 0, -1.1); g.add(filtro);
  caixa(.36, .7, .36, mm, 0, .35, 0, filtro);
  giro([[0, 0], [.13, 0], [.15, .05], [.14, .2], [.12, .23], [.14, .26], [.13, .42], [.08, .46], [.03, .47], [0, .47]], mat('#b86a3c', { roughness: .95 }), 0, .7, 0, filtro);
  cil(.012, .012, .07, metal, 0, .76, .17, filtro).rotation.x = Math.PI / 2;
  ['#c9353b', '#2f6fc9', '#d9a21f', '#2f9e5a', '#7b3fa8'].forEach((c, i) => fofa(.2, .012, .27, .003, mat(c), 2.58, .485 + i * .013, 1.75, g).rotation.y = (i % 3 - 1) * .18);

  // luzes
  cena.add(new THREE.HemisphereLight('#fff3df', '#5a3a28', 1.25));
  const sol = new THREE.DirectionalLight('#ffe2b8', 1.5);
  sol.position.set(1.6, 2.8, 1.4); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -3.5, right: 3.5, top: 3.5, bottom: -3.5 }); sol.shadow.bias = -.0008; sol.shadow.normalBias = .01;
  cena.add(sol);
  const lamp = new THREE.PointLight('#ffcf8a', 2.2, 7, 1.6); lamp.position.set(0, 2.5, .5); cena.add(lamp);
  cil(.004, .004, .45, preto, 0, 2.78, .5, g);
  peca(new THREE.SphereGeometry(.05, 9, 7), new THREE.MeshBasicMaterial({ color: '#fff0c0' }), 0, 2.52, .5, g).castShadow = false;

  // o que se mexe sozinho
  const anima = (t, ventando) => {
    listras.offset.y = t * .35;
    const d = new Date(); ponteiros[0].rotation.z = -(d.getHours() % 12 + d.getMinutes() / 60) * Math.PI / 6; ponteiros[1].rotation.z = -d.getMinutes() * Math.PI / 30;
    const h = bancada.find(i => i.item === 'ventilador')?.modelo.getObjectByName('helice');
    if (h && ventando) h.rotation.z += .7;
  };
  return { gavetas, bancada, anima, vassoura: vass, pa, espelho: criarEspelho(cena) };
}

// ---------- espelho de verdade (câmera virtual refletida) ----------
function criarEspelho(cena) {
  const alvo = new THREE.WebGLRenderTarget(1024, 560, { samples: 4 });
  alvo.texture.colorSpace = THREE.SRGBColorSpace;
  const matriz = new THREE.Matrix4();
  const m = new THREE.ShaderMaterial({
    uniforms: { t: { value: alvo.texture }, m: { value: matriz } },
    vertexShader: `uniform mat4 m; varying vec4 u; void main(){ u = m*modelMatrix*vec4(position,1.0); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `uniform sampler2D t; varying vec4 u; void main(){ vec3 c = texture2DProj(t,u).rgb*vec3(.9,.94,.95); gl_FragColor = vec4(c,1.0); #include <colorspace_fragment>
    }`.replace('#include', '\n#include'),
  });
  const plano = new THREE.Mesh(new THREE.PlaneGeometry(2.06, 1.08), m);
  plano.position.set(0, 1.54, POS.espelhoZ + .002); cena.add(plano);
  const cam = new THREE.PerspectiveCamera();
  const dirv = new THREE.Vector3(), pos = new THREE.Vector3();
  return {
    render(renderer, camera) {
      camera.getWorldPosition(pos); camera.getWorldDirection(dirv);
      const Z = POS.espelhoZ;
      if (pos.z < Z) return;
      cam.position.set(pos.x, pos.y, 2 * Z - pos.z);
      cam.up.set(0, 1, 0);
      cam.lookAt(cam.position.x + dirv.x, cam.position.y + dirv.y, cam.position.z - dirv.z);
      cam.fov = camera.fov; cam.aspect = camera.aspect; cam.near = .05; cam.far = 30; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      matriz.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      plano.visible = false;
      // o reflexo reaproveita as sombras já calculadas
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(alvo); renderer.render(cena, cam); renderer.setRenderTarget(null);
      renderer.shadowMap.autoUpdate = true;
      plano.visible = true;
    }
  };
}
