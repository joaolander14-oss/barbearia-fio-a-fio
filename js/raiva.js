// A irritação de quem está na cadeira: depende de onde você mexe e do que está usando.
const SENSIVEL = { 'olho': 5, 'nariz': 4, 'boca': 3.5, 'orelha': 3, 'pescoço': 2.2, 'nuca': 1.5, 'bochecha': 1.5, 'testa': 1.2, 'cabeça': .7 };
const INCOMODO = {
  navalha: 3, chapinha: 2.2, babyliss: 2.2, alcool: 2.2, descolorante: 1.8, desbaste: 1.4, tesoura: 1.2, acabamento: 1, spray: 1, tinta: 1, presilha: 1,
  secador: .9, esponja: .9, maquina: .8, talco: .8, pente: .7, escova: .6, tonico: .6, gel: .5, pomada: .5, medidor: .5, espuma: .4, espanador: .3, locao: .2,
};
// ponto na cabeça (direção a partir do centro) -> nome da região
export function regiao({ x, y, z }) {
  const ax = Math.abs(x);
  if (y < -.72) return z > -.3 ? 'pescoço' : 'nuca';
  if (z < -.45 && y < -.2) return 'nuca';
  if (ax > .78 && y > -.45 && y < .25 && Math.abs(z) < .55) return 'orelha';
  if (z > .76 && y > -.07 && y < .2 && ax > .12 && ax < .62) return 'olho';
  if (z > .85 && ax < .22 && y > -.34 && y <= .06) return 'nariz';
  if (z > .72 && ax < .36 && y > -.66 && y <= -.34) return 'boca';
  if (z > .45 && y <= .06) return 'bochecha';
  if (z > .6 && y >= .2 && y < .65) return 'testa';
  return 'cabeça';
}
// quanto sobe por segundo de ferramenta encostada (0 = não incomoda)
export const quantoIrrita = (reg, ferr) => Math.max(0, SENSIVEL[reg] * (INCOMODO[ferr] ?? .6) - .7) * 2.4;
export const nivel = r => r < 20 ? 'Calmo' : r < 45 ? 'Incomodado' : r < 70 ? 'Irritado' : r < 100 ? 'Nervoso' : 'FURIOSO';
