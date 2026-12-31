// Os modelos de cada item: como na vida real, há mais de um tipo de navalha, tesoura, pente...
import * as THREE from 'three';
import { navalha, penteDeMao } from './itens.js';
import { TECNICAS } from './tintura.js';

const mat = (cor, o = {}) => new THREE.MeshStandardMaterial({ color: cor, roughness: .5, ...o });
const aco = mat('#d5dade', { metalness: .92, roughness: .2 }), escuro = mat('#8e949c', { metalness: .8, roughness: .45 });
const preto = mat('#17171b', { roughness: .38 }), dourado = mat('#c9a44a', { metalness: .8, roughness: .3 });
const madeira = mat('#7a4a26'), vinho = mat('#8a1f2a', { roughness: .7 });
const peca = (geo, m, x, y, z, pai) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; pai.add(o); return o; };
const caixa = (w, h, d, m, x, y, z, pai) => peca(new THREE.BoxGeometry(w, h, d), m, x, y, z, pai);
const barra = (r1, r2, h, m, x, y, z, pai, s = 18) => { const o = peca(new THREE.CylinderGeometry(r2, r1, h, s), m, x, y, z, pai); o.rotation.x = Math.PI / 2; return o; };   // deitada no eixo z
const capsula = (r, h, m, x, y, z, pai) => { const o = peca(new THREE.CapsuleGeometry(r, h, 6, 16), m, x, y, z, pai); o.rotation.x = Math.PI / 2; return o; };

// ---------- navalhas ----------
function navalhete() {
  const g = new THREE.Group();
  caixa(.003, .02, .07, aco, 0, .002, -.05, g);
  caixa(.0012, .007, .064, escuro, 0, -.011, -.05, g);                                    // lâmina descartável
  caixa(.0034, .003, .066, preto, 0, .001, -.05, g);
  for (const z of [-.072, -.05, -.028]) peca(new THREE.TorusGeometry(.0035, .0009, 8, 16), escuro, .0018, .006, z, g).rotation.y = Math.PI / 2;
  caixa(.0036, .011, .028, aco, 0, .002, -.004, g);
  for (const s of [-1, 1]) caixa(.0022, .012, .082, aco, s * .0034, -.003, .05, g);
  for (const z of [.02, .045, .07]) for (const s of [-1, 1]) peca(new THREE.CircleGeometry(.0035, 16), preto, s * .0047, -.003, z, g).rotation.y = s * Math.PI / 2;
  return g;
}
function segurancaDupla() {
  const g = new THREE.Group();
  caixa(.044, .004, .022, aco, 0, .004, -.058, g); caixa(.047, .0006, .026, escuro, 0, 0, -.058, g); caixa(.044, .003, .022, aco, 0, -.004, -.058, g);
  for (let i = 0; i < 11; i++) for (const s of [-1, 1]) caixa(.0016, .003, .003, aco, -.02 + i * .004, -.004, -.058 + s * .012, g);
  barra(.004, .004, .016, aco, 0, -.002, -.042, g);
  barra(.0062, .0062, .1, aco, 0, -.002, .016, g);
  for (let i = 0; i < 20; i++) peca(new THREE.TorusGeometry(.0064, .0009, 6, 20), escuro, 0, -.002, -.012 + i * .0038, g);
  barra(.0085, .0072, .012, dourado, 0, -.002, .072, g);
  return g;
}
function kamisori() {
  const g = new THREE.Group();
  const s = new THREE.Shape([[-.094, -.012], [-.088, .016], [-.042, .014], [-.03, .005], [.072, .006], [.074, -.005], [-.03, -.005], [-.044, -.013]].map(([z, y]) => new THREE.Vector2(z, y)));
  const geo = new THREE.ExtrudeGeometry(s, { depth: .002, bevelEnabled: true, bevelThickness: .0008, bevelSize: .0008, bevelSegments: 1 });
  geo.translate(0, 0, -.001); geo.rotateY(-Math.PI / 2);
  peca(geo, aco, 0, 0, 0, g);
  for (let i = 0; i < 22; i++) peca(new THREE.TorusGeometry(.0058, .0017, 6, 16), vinho, 0, 0, -.006 + i * .0036, g).scale.x = .65;
  return g;
}
function navalhaDesbaste() {
  const g = new THREE.Group(), verde = mat('#1f7a68', { roughness: .35 });
  caixa(.007, .018, .075, verde, 0, .003, -.048, g);
  caixa(.0012, .007, .066, aco, 0, -.009, -.048, g);
  for (let i = 0; i < 17; i++) caixa(.008, .014, .0016, verde, .001, -.012, -.08 + i * .004, g);      // pente protetor
  capsula(.0065, .075, verde, 0, 0, .05, g);
  for (let i = 0; i < 5; i++) peca(new THREE.TorusGeometry(.0068, .001, 6, 16), preto, 0, 0, .03 + i * .01, g);
  return g;
}
function eletrico() {
  const g = new THREE.Group(), casco = mat('#22303f', { roughness: .3, metalness: .2 });
  capsula(.02, .085, casco, 0, 0, .048, g).scale.set(1.15, 1, .85);
  caixa(.05, .024, .02, aco, 0, 0, -.026, g);
  for (const x of [-.016, 0, .016]) { barra(.0085, .0085, .012, escuro, x, 0, -.042, g); peca(new THREE.SphereGeometry(.0085, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), aco, x, 0, -.047, g).rotation.x = -Math.PI / 2; }
  caixa(.012, .004, .02, mat('#3a86d8'), 0, .02, .04, g);
  return g;
}

// ---------- pentes de mão ----------
const casco = () => mat('#3a1d10', { roughness: .22, metalness: .1 });
function penteCaboFino() {
  const g = new THREE.Group(), m = mat('#141418', { roughness: .3 });
  caixa(.11, .0035, .013, m, -.042, 0, .012, g);
  for (let i = 0; i < 44; i++) caixa(.0012, .0026, .037, m, -.095 + i * .0025, 0, -.013, g);
  const cabo = peca(new THREE.ConeGeometry(.0045, .11, 14), aco, .068, 0, .012, g); cabo.rotation.z = -Math.PI / 2;
  return g;
}
function penteGarfo() {
  const g = new THREE.Group();
  for (let i = 0; i < 8; i++) barra(.0006, .0014, .07, aco, -.028 + i * .008, 0, -.03, g, 8).rotation.x = -Math.PI / 2;
  caixa(.07, .009, .016, preto, 0, 0, .012, g);
  capsula(.008, .055, preto, 0, 0, .052, g);
  return g;
}
function penteLargo() {
  const g = new THREE.Group(), m = mat('#d9a21f', { roughness: .35 });
  caixa(.17, .006, .022, m, 0, 0, .016, g);
  for (let i = 0; i < 17; i++) barra(.0012, .0026, .046, m, -.08 + i * .01, 0, -.018, g, 8).rotation.x = -Math.PI / 2;
  return g;
}

// ---------- escovas ----------
function cerdas(g, x, y, z, nx, ny, comp, m = preto) {
  const c = peca(new THREE.CylinderGeometry(.0005, .0007, comp, 5), m, x + nx * comp / 2, y + ny * comp / 2, z, g);
  c.rotation.z = -Math.atan2(nx, ny);
}
function escovaRedonda() {
  const g = new THREE.Group();
  barra(.011, .011, .11, aco, 0, 0, -.015, g);
  for (let k = 0; k < 17; k++) for (let i = 0; i < 10; i++) { const a = i * .628 + k * .3; cerdas(g, Math.cos(a) * .011, Math.sin(a) * .011, -.064 + k * .0062, Math.cos(a), Math.sin(a), .013); }
  barra(.011, .011, .008, preto, 0, 0, -.073, g);
  capsula(.0085, .055, preto, 0, 0, .075, g);
  return g;
}
function escovaEsqueleto() {
  const g = new THREE.Group(), m = mat('#c9353b', { roughness: .35 });
  for (const x of [-.017, -.0057, .0057, .017]) { capsula(.0028, .1, m, x, 0, -.018, g); for (let k = 0; k < 9; k++) cerdas(g, x, 0, -.064 + k * .0115, 0, 1, .017); }
  for (const z of [-.07, .033]) caixa(.04, .005, .006, m, 0, 0, z, g);
  capsula(.008, .06, m, 0, 0, .072, g);
  return g;
}
function escovaMilitar() {
  const g = new THREE.Group();
  capsula(.024, .05, madeira, 0, 0, .05, g).scale.set(1.15, 1, .6);
  for (let i = 0; i < 9; i++) for (let k = 0; k < 14; k++) cerdas(g, -.02 + i * .005, -.012, .018 + k * .005, 0, -1, .013, escuro);
  return g;
}

const tingir = (g, de, para) => g.traverse(o => { if (o.material && o.material.color.getHexString() === de) o.material = para; });

// cada tipo: l = tamanho da área de corte, irrita = o quanto incomoda, p = chance de cortar, mm = altura que fica
export const TIPOS = {
  tinta: TECNICAS,
  navalha: [
    { nome: 'Clássica', dica: 'aço carbono, cabo dobrável', m: navalha },
    { nome: 'Navalhete', dica: 'lâmina descartável, irrita um pouco menos', m: navalhete, irrita: .8 },
    { nome: 'De segurança', dica: 'duas lâminas com proteção: mais mansa e mais lenta', m: segurancaDupla, irrita: .4, p: .6, l: 1.1, pega: { r: .0075, z: .032 } },
    { nome: 'Kamisori', dica: 'japonesa de uma peça: estreita e precisa', m: kamisori, l: .65, pega: { r: .006, z: .026 } },
    { nome: 'De desbaste', dica: 'com pente: tira volume sem raspar', m: navalhaDesbaste, desbaste: true, irrita: .6, pega: { r: .0085, z: .045 } },
    { nome: 'Elétrica', dica: 'três telas: quase não irrita, deixa uma sombra', m: eletrico, irrita: .2, mm: .5, l: 1.3, pega: { r: .022, z: .05 } },
  ],
  tesoura: [
    { nome: 'Reta', dica: 'a de todo dia' },
    { nome: 'Fio navalha', dica: 'japonesa, dourada, um pouco mais comprida', escala: 1.08, l: 1.15, cor: '#e0c270' },
    { nome: 'Curva', dica: 'ponta curvada para contornar', curva: 3.2, l: .85 },
    { nome: 'Longa 7 pol', dica: 'pega uma mecha maior de uma vez', escala: 1.24, l: 1.4, irrita: 1.15 },
  ],
  desbaste: [
    { nome: '30 dentes', dica: 'tira volume na medida', parte: .3 },
    { nome: '15 dentes', dica: 'tira bem pouco, para acertar', parte: .16, cor: '#9fc4e8' },
    { nome: '40 dentes', dica: 'tira quase metade', parte: .48, escala: 1.12, cor: '#e0c270' },
  ],
  maquina: [
    { nome: 'Clássica', dica: 'vermelha, motor forte' },
    { nome: 'Sem fio', dica: 'cromada e silenciosa: irrita menos', corpo: '#aab2bb', irrita: .7 },
    { nome: 'De alavanca', dica: 'preta e dourada, passa mais largo', corpo: '#1a1a1e', l: 1.2 },
  ],
  pente: [
    { nome: 'Carbono', dica: 'fino de um lado, grosso do outro', m: penteDeMao },
    { nome: 'Cabo fino', dica: 'para repartir mechas', m: penteCaboFino, l: .7, pega: { x: .045, z: .012, r: .005 } },
    { nome: 'Garfo', dica: 'levanta cabelo crespo', m: penteGarfo, l: .9, forca: 1.6, pega: { eixoZ: true, z: .05, r: .009 } },
    { nome: 'Largo', dica: 'desembaraça sem puxar', m: penteLargo, l: 1.35, irrita: .4, pega: { x: .06, z: .016, r: .007 } },
  ],
  escova: [
    { nome: 'Raquete', dica: 'alisa e dá volume' },
    { nome: 'Redonda', dica: 'para modelar com o secador', m: escovaRedonda, pega: { r: .0095, z: .075 } },
    { nome: 'Esqueleto', dica: 'vazada, passa mais ar', m: escovaEsqueleto, l: 1.15, pega: { r: .009, z: .072 } },
    { nome: 'Militar', dica: 'sem cabo, na palma da mão', m: escovaMilitar, l: 1.2, pega: { r: .022, z: .05 } },
  ],
  secador: [
    { nome: 'Profissional', dica: 'vento normal' },
    { nome: 'Com difusor', dica: 'vento espalhado, para cachos', difusor: true, raio: 1.6, irrita: .6 },
    { nome: 'Com bico', dica: 'vento concentrado', bico: true, raio: .6, irrita: 1.3 },
  ],
};

// monta o modelo do tipo escolhido a partir do modelo básico
export function modeloTipo(id, t, basico) {
  let g = basico;
  if (t?.m && !(id === 'navalha' && t.m === navalha) && !(id === 'pente' && t.m === penteDeMao)) { g = new THREE.Group(); g.add(t.m()); }
  if (!t) return g;
  if (t.escala) g.children.forEach(c => c.scale.z *= t.escala);
  if (t.cor) tingir(g, 'cfd4da', mat(t.cor, { metalness: .9, roughness: .22 }));
  if (t.corpo) tingir(g, 'a3282c', mat(t.corpo, { metalness: t.corpo === '#aab2bb' ? .85 : .15, roughness: .3 }));
  if (t.curva) g.traverse(o => {
    if (!o.isMesh) return;
    o.geometry = o.geometry.clone();
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z < 0) p.setX(i, p.getX(i) - z * z * t.curva); }
    o.geometry.computeVertexNormals();
  });
  if (t.difusor) {
    peca(new THREE.CylinderGeometry(.062, .03, .034, 32, 1, true), mat('#24242a', { side: THREE.DoubleSide }), 0, .02, -.098, g).rotation.x = -Math.PI / 2;
    barra(.06, .06, .004, preto, 0, .02, -.113, g, 32);
    for (let i = 0; i < 14; i++) { const a = i * .898, r = i < 4 ? .018 : .045; barra(.003, .003, .022, preto, Math.cos(a) * r, .02 + Math.sin(a) * r, -.124, g, 8); }
  }
  if (t.bico) { const b = peca(new THREE.CylinderGeometry(.008, .028, .045, 24, 1, true), mat('#24242a', { side: THREE.DoubleSide }), 0, .02, -.1, g); b.rotation.x = -Math.PI / 2; b.scale.x = 1.7; b.scale.z = .5; }
  return g;
}
