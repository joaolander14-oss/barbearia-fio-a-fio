// Coloração: as cores, as técnicas e o pedido de cor. Cada fio tem a cor da raiz (tinta) e a da ponta (tintaP).
import * as THREE from 'three';

export const CORES = [
  ['#e8e4d8', 'platinado'], ['#d9b257', 'loiro dourado'], ['#c9a06a', 'loiro mel'], ['#8a5a33', 'castanho claro'], ['#4a2a18', 'chocolate'], ['#111113', 'preto azulado'],
  ['#9a3b16', 'acobreado'], ['#b5341f', 'vermelho'], ['#6e0f2a', 'vinho'], ['#d63384', 'rosa choque'], ['#f2a7c3', 'rosa bebê'], ['#6b3fa0', 'roxo'], ['#b79ce0', 'lilás'],
  ['#2563c9', 'azul'], ['#1fa7a0', 'turquesa'], ['#27a35a', 'verde'], ['#f2c418', 'amarelo'], ['#e8701a', 'laranja'], ['#9aa3ad', 'cinza prata'],
];
export const TECNICAS = [
  { id: 'todo', nome: 'Cabelo todo', dica: 'pinta da raiz à ponta', preco: 25, frase: 'o cabelo todo' },
  { id: 'raiz', nome: 'Só a raiz', dica: 'retoque: a ponta fica como está', preco: 18, frase: 'só a raiz' },
  { id: 'pontas', nome: 'Pontas (ombré)', dica: 'a cor começa no meio e desce', preco: 30, frase: 'ombré nas pontas' },
  { id: 'mechas', nome: 'Mechas', dica: 'faixas inteiras, o resto não pega', preco: 35, frase: 'mechas' },
  { id: 'luzes', nome: 'Luzes', dica: 'poucos fios, um tom mais claro', preco: 32, frase: 'luzes' },
  { id: 'arco', nome: 'Arco-íris', dica: 'uma cor em cada lado da cabeça', preco: 45, frase: 'arco-íris' },
];

const branco = new THREE.Color('#ffffff'), tmp = new THREE.Color(), natural = new THREE.Color();
// em que ponta do fio a técnica pinta: [raiz, ponta]; null = este fio não entra
function alvoDoFio(h, i, tec, cor) {
  const x = h.nor[i * 3], y = h.nor[i * 3 + 1], z = h.nor[i * 3 + 2];
  if (tec === 'mechas' && (Math.floor((Math.atan2(x, z) + 3.2) * 4) + Math.floor((y + 1) * 3)) % 3) return null;
  if (tec === 'luzes') { if ((i * 7919) % 6) return null; cor = tmp.copy(cor).lerp(branco, .3); }
  if (tec === 'arco') cor = tmp.setHSL((Math.atan2(x, z) / (Math.PI * 2) + 1) % 1, .75, .45);
  return { cor, raiz: tec !== 'pontas', ponta: tec !== 'raiz' };
}
export function pintaFio(h, i, cor, tec, forca = .25) {
  const a = alvoDoFio(h, i, tec, cor);
  if (!a) return;
  for (const [usa, v] of [[a.raiz, h.tinta], [a.ponta, h.tintaP]]) if (usa) {
    v[i * 3] += (a.cor.r - v[i * 3]) * forca; v[i * 3 + 1] += (a.cor.g - v[i * 3 + 1]) * forca; v[i * 3 + 2] += (a.cor.b - v[i * 3 + 2]) * forca;
  }
  h.pinta(i);
}
// aplica o pedido de uma vez (usado no retrato)
export function aplicaCor(h, pedido) {
  const cor = new THREE.Color(CORES[pedido.cor][0]);
  for (let i = 0; i < h.N; i++) if (h.grupo[i] === 0) pintaFio(h, i, cor, pedido.tec, 1);
}
// 0 a 100: os fios que deviam mudar estão na cor, e os outros ficaram como eram
export function notaCor(h, pedido) {
  const cor = new THREE.Color(CORES[pedido.cor][0]);
  const perto = (v, i, c) => Math.hypot(v[i * 3] - c.r, v[i * 3 + 1] - c.g, v[i * 3 + 2] - c.b) < .2;
  let n = 0, ok = 0, fora = 0, estragou = 0;
  for (let i = 0; i < h.N; i++) {
    if (h.grupo[i] !== 0 || h.fora[i] || h.len[i] < .004) continue;
    const a = alvoDoFio(h, i, pedido.tec, cor);
    const base = natural.setRGB(h.base[i * 3], h.base[i * 3 + 1], h.base[i * 3 + 2]);
    if (a) { n++; if ((!a.raiz || perto(h.tinta, i, a.cor)) && (!a.ponta || perto(h.tintaP, i, a.cor))) ok++; }
    else { fora++; if (!perto(h.tinta, i, base) || !perto(h.tintaP, i, base)) estragou++; }
  }
  return Math.round(Math.max(0, (n ? ok / n : 1) - (fora ? .6 * estragou / fora : 0)) * 100);
}
export const fraseCor = p => `${TECNICAS.find(t => t.id === p.tec).frase}${p.tec === 'arco' ? '' : ` em ${CORES[p.cor][1]}`}`;
export function sorteiaCor(pf, rnd = Math.random) {
  if (rnd() > (pf.mulher ? .45 : .12)) return null;
  const curto = pf.tamanho === 'curto';
  const lista = TECNICAS.filter(t => !(curto && t.id === 'pontas') && (t.id !== 'arco' || rnd() < .2));
  const tec = lista[Math.floor(rnd() * lista.length)].id;
  return { tec, cor: Math.floor(rnd() * CORES.length) };
}
