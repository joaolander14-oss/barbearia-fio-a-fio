// Os 100 cortes. Cada um é uma função: para a raiz de cada fio (direção n na cabeça), quantos mm ele deve ter.
// n = [x, y, z]: x = lado, y = altura, z = frente. o = comprimento de chegada (mm).
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mistura = (a, b, t) => a + (b - a) * t;

// onde o degradê começa (liso embaixo) e onde termina (vira o topo)
const FADES = { baixo: [-.22, .14], medio: [-.04, .36], alto: [.16, .56], navalhado: [.05, .42] };
const FADE_NOME = { baixo: 'degradê baixo', medio: 'degradê médio', alto: 'degradê alto', navalhado: 'degradê navalhado' };

// desenhos: linhas em (ângulo em graus a partir da testa, altura y)
const estrela = (a, y, r) => { const p = []; for (let i = 0; i <= 5; i++) { const g = Math.PI / 2 + i * 4 * Math.PI / 5; p.push([a + Math.cos(g) * r * 75, y + Math.sin(g) * r]); } return p; };
const onda = (a0, a1, y, h) => { const p = []; for (let i = 0; i <= 16; i++) { const a = mistura(a0, a1, i / 16); p.push([a, y + Math.sin(i / 16 * Math.PI * 4) * h]); } return p; };
export const DESENHOS = {
  risca: [[[38, .42], [140, .36]]],
  dupla: [[[40, .46], [138, .40]], [[42, .30], [136, .24]]],
  tripla: [[[40, .50], [128, .46]], [[48, .36], [134, .32]], [[56, .22], [138, .18]]],
  raio: [[[48, .50], [86, .26], [74, .36], [126, .06]]],
  zigzag: [[[40, .26], [58, .46], [76, .26], [94, .46], [112, .26], [130, .46]]],
  ve: [[[46, .50], [92, .12], [138, .48]]],
  ondas: [onda(40, 138, .34, .09)],
  escada: [[[42, .14], [64, .14], [64, .26], [86, .26], [86, .38], [108, .38], [108, .50], [132, .50]]],
  estrela: [estrela(84, .34, .2)],
  cruz: [[[86, .56], [86, .10]], [[64, .38], [108, .38]]],
  seta: [[[44, .32], [128, .32]], [[108, .50], [130, .32], [108, .14]]],
  xis: [[[64, .50], [108, .14]], [[108, .50], [64, .14]]],
  coracao: [[[86, .14], [62, .36], [70, .52], [86, .40], [102, .52], [110, .36], [86, .14]]],
  triangulo: [[[60, .16], [86, .56], [112, .16], [60, .16]]],
  losango: [[[86, .58], [112, .34], [86, .10], [60, .34], [86, .58]]],
  circulo: [Array.from({ length: 17 }, (_, i) => [86 + Math.cos(i / 8 * Math.PI) * 17, .34 + Math.sin(i / 8 * Math.PI) * .22])],
  zeta: [[[62, .52], [112, .52], [62, .16], [112, .16]]],
  teia: [[[44, .56], [130, .12]], [[44, .34], [130, .34]], [[44, .12], [130, .56]], [[68, .46], [86, .52], [104, .46], [110, .34], [104, .22], [86, .16], [68, .22], [62, .34], [68, .46]]],
  lua: [[[104, .52], [80, .52], [66, .34], [80, .16], [104, .16], [84, .34], [104, .52]]],
  relampagos: [[[44, .56], [70, .40], [60, .38], [88, .22]], [[86, .56], [112, .40], [102, .38], [132, .20]]],
  grade: [[[46, .46], [134, .46]], [[46, .24], [134, .24]], [[66, .58], [66, .12]], [[92, .58], [92, .12]], [[118, .58], [118, .12]]],
  chevron: [[[58, .52], [82, .34], [58, .16]], [[84, .52], [108, .34], [84, .16]], [[110, .52], [134, .34], [110, .16]]],
};
const DESENHO_NOME = { coracao: 'um coração', triangulo: 'um triângulo', losango: 'um losango', circulo: 'um círculo', zeta: 'um Z', teia: 'uma teia', lua: 'uma meia-lua', relampagos: 'dois raios', grade: 'uma grade', chevron: 'três setas', risca: 'uma risca', dupla: 'risca dupla', tripla: 'três riscas', raio: 'um raio', zigzag: 'zigue-zague', ve: 'um V', ondas: 'ondas', escada: 'escadinha', estrela: 'uma estrela', cruz: 'uma cruz', seta: 'uma seta', xis: 'um X' };

export function noDesenho(nome, n) {
  if (!nome || n[0] <= .2) return false;
  const az = Math.atan2(n[0], n[2]) * 180 / Math.PI;
  const k = Math.sqrt(1 - n[1] * n[1]) * Math.PI / 180;
  for (const linha of DESENHOS[nome]) for (let i = 1; i < linha.length; i++) {
    const [a0, y0] = linha[i - 1], [a1, y1] = linha[i];
    const bx = (a1 - a0) * k, by = y1 - y0, px = (az - a0) * k, py = n[1] - y0;
    const t = clamp((px * bx + py * by) / (bx * bx + by * by || 1), 0, 1);
    if (Math.hypot(px - bx * t, py - by * t) < .052) return true;
  }
  return false;
}

const espelha = n => [-n[0], n[1], n[2]];
const marcado = (c, n) => noDesenho(c.des, n) || noDesenho(c.des2, espelha(n));

// monta a função de comprimento a partir da receita
function receita(c) {
  return (n, o) => {
    const [x, y, z] = n;
    const az = Math.abs(Math.atan2(x, z)) * 180 / Math.PI;
    let topo = c.topo ?? o;
    const lados = c.lados ?? topo;
    let nuca = c.nuca ?? lados;
    const forma = c.forma;
    // formato do topo
    if (forma === 'topete') topo = mistura(c.tras ?? topo * .45, topo, suave(.05, .8, z));
    else if (forma === 'cesar') topo = z > .45 ? topo * 1.15 : topo;
    else if (forma === 'francesa') topo = z > .5 && y > .45 ? c.franja : topo;
    else if (forma === 'franja') topo = z > .42 && y > .42 ? c.franja : topo;
    else if (forma === 'quadrado') topo = clamp(topo - (y - .72) * 90, topo * .5, o);
    else if (forma === 'ivy') topo = mistura(topo * .55, topo, suave(.2, .7, z));
    else if (forma === 'penteado') topo = mistura(topo, topo * .7, suave(.2, -.6, z));
    else if (forma === 'assimetrico') topo = mistura(c.curto, topo, suave(-.35, .45, x));
    else if (forma === 'camadas') topo = y > .55 ? c.alto : topo;

    // transição lados → topo
    const f = c.fade ? FADES[c.fade] : null;
    let mm;
    if (forma === 'moicano' || forma === 'falso') {
      const meio = 1 - suave(c.larg, c.larg + (forma === 'falso' ? .28 : .03), Math.abs(x));
      mm = mistura(y < -.1 && z < 0 ? nuca : lados, topo, meio * (c.crista ? suave(-.75, -.5, y) : suave(.1, .5, y)));
    } else {
      const corte = c.linha ?? .48;
      const k = c.disc ? (y > corte ? 1 : 0) : suave(corte - .14, corte + .14, y);
      const embaixo = z < -.45 && az > 125 ? nuca : lados;
      mm = mistura(embaixo, topo, k);
    }
    if (f && y < f[1] && !((forma === 'moicano') && Math.abs(x) < c.larg + .03)) {
      const t = suave(f[0], f[1], y);
      const base = c.fade === 'navalhado' ? 0 : .7;
      // em degraus, como se faz com os pentes
      const alvo = Math.max(mm > 3 ? Math.min(mm, c.lados ?? mm) : mm, 3);
      const degraus = [base, 3, 6, 10, 13, 19, 25].filter(v => v < alvo).concat(alvo);
      mm = Math.min(mm, degraus[Math.min(degraus.length - 1, Math.floor(t * degraus.length))]);
    }
    // acabamento da nuca
    if (c.pontaNuca === 'V' && z < -.5 && y < -.05 && y < -.36 + Math.abs(x) * .7) mm = 0;
    if (c.pontaNuca === 'M' && z < -.5 && y < -.2 + Math.abs(Math.abs(x) - .28) * .55 - .12) mm = 0;
    if (c.pontaNuca === 'reta' && z < -.4 && y < -.24) mm = 0;
    if (c.rabinho && z < -.75 && y < -.1 && Math.abs(x) < .16) mm = c.rabinho;
    if (c.mullet && z < -.1 && y < .1) mm = c.mullet;
    if (c.coroa && y > c.coroa) mm = 0;
    if (c.entradas && z > .35 && y > .5 && Math.abs(x) > .22 && Math.abs(x) < .7) mm = 0;
    if (c.tonsura && y > .55 && y < .9) mm = 0;
    if (c.redemoinho && z < 0) { const d = Math.hypot(x, y - .82, z + .57); if (d < .5) mm = Math.min(mm, Math.floor(d / .1) % 2 ? mm : .7); }
    if (c.listras && y > .3) mm = Math.floor((x + 1) / .2) % 2 ? mm : c.listras;
    if (c.xadrez && y > .3) mm = (Math.floor((x + 1) / .27) + Math.floor((z + 1) / .27)) % 2 ? mm : c.xadrez;
    if (marcado(c, n)) mm = 0;
    return mm;
  };
}

const lista = [];
const familia = (fam, itens) => itens.forEach(([id, nome, r]) => lista.push({ id, nome, fam, r }));

familia('Raspados', [
  ['careca', 'Careca lisinha', { topo: 0 }],
  ['maq1', 'Máquina 1 em tudo', { topo: 3 }],
  ['maq2', 'Máquina 2 em tudo', { topo: 6 }],
  ['maq3', 'Máquina 3 em tudo', { topo: 10 }],
  ['maq4', 'Máquina 4 em tudo', { topo: 13 }],
  ['maq6', 'Máquina 6 em tudo', { topo: 19 }],
  ['maq8', 'Máquina 8 em tudo', { topo: 25 }],
  ['calvo', 'Coroa de sábio', { topo: 25, coroa: .68 }],
  ['frade', 'Tonsura de frade', { topo: 25, tonsura: true }],
]);
familia('Militares', [
  ['militar', 'Militar clássico', { topo: 25, lados: 3 }],
  ['recruta', 'Recruta', { topo: 6, lados: .7 }],
  ['jarhead', 'Fuzileiro', { topo: 19, lados: 0, disc: true, linha: .58 }],
  ['tampa', 'Tampa de panela', { topo: 13, lados: 0, disc: true, linha: .74 }],
  ['escovinha', 'Escovinha', { topo: 13, lados: 6 }],
  ['reco', 'Reco navalhado', { topo: 10, lados: 3, fade: 'navalhado' }],
  ['flat', 'Flat top', { topo: 32, lados: 3, forma: 'quadrado' }],
  ['flatalto', 'Flat top alto', { topo: 55, lados: 6, forma: 'quadrado', fade: 'alto' }],
  ['sargento', 'Sargento', { topo: 19, lados: 3, fade: 'medio' }],
]);
familia('Degradês', [
  ['degbaixo', 'Degradê baixo', { topo: 30, lados: 13, fade: 'baixo' }],
  ['degrade', 'Degradê médio', { topo: 30, lados: 13, fade: 'medio' }],
  ['degalto', 'Degradê alto', { topo: 30, lados: 13, fade: 'alto' }],
  ['degnav', 'Degradê navalhado', { topo: 30, lados: 10, fade: 'navalhado' }],
  ['degsombra', 'Sombreado', { topo: 13, fade: 'baixo' }],
  ['americano', 'Americano', { topo: 45, lados: 13, fade: 'medio' }],
  ['degcesar', 'César degradê', { topo: 16, lados: 10, forma: 'cesar', fade: 'medio' }],
  ['degv', 'Degradê com nuca em V', { topo: 40, lados: 19, fade: 'baixo', pontaNuca: 'V' }],
  ['degreta', 'Degradê com nuca reta', { topo: 50, lados: 19, fade: 'baixo', pontaNuca: 'reta' }],
  ['degsocial', 'Social degradê', { topo: 55, lados: 25, fade: 'medio' }],
  ['degbloco', 'Bloco alto', { topo: 60, lados: 10, forma: 'quadrado', fade: 'alto' }],
  ['degburst', 'Degradê com rabinho', { topo: 30, lados: 10, fade: 'medio', rabinho: 55 }],
  ['degpompa', 'Degradê com topete', { topo: 80, tras: 30, lados: 13, forma: 'topete', fade: 'medio' }],
  ['degbuzz', 'Careca degradê', { topo: 6, fade: 'medio' }],
  ['degentradas', 'Degradê com entradas', { topo: 25, lados: 10, fade: 'baixo', entradas: true }],
]);
familia('Moicanos', [
  ['moicano', 'Moicano', { topo: 70, lados: .7, forma: 'moicano', larg: .28, crista: true }],
  ['moicanofino', 'Moicano navalha', { topo: 80, lados: 0, forma: 'moicano', larg: .14, crista: true }],
  ['moicanolargo', 'Moicano largo', { topo: 60, lados: 3, forma: 'moicano', larg: .45, crista: true }],
  ['moicanocurto', 'Moicaninho', { topo: 25, lados: 3, forma: 'moicano', larg: .26 }],
  ['falso', 'Falso moicano', { topo: 55, lados: 10, forma: 'falso', larg: .18 }],
  ['falsofade', 'Falso moicano degradê', { topo: 45, lados: 13, forma: 'falso', larg: .2, fade: 'medio' }],
  ['crista', 'Crista de galo', { topo: 100, lados: 3, forma: 'moicano', larg: .12 }],
  ['jogador', 'Corte de jogador', { topo: 40, lados: 3, forma: 'falso', larg: .26, fade: 'alto' }],
  ['motoqueiro', 'Motoqueiro', { topo: 50, lados: 0, nuca: 45, forma: 'moicano', larg: .3, crista: true }],
  ['moicanolistra', 'Moicano listrado', { topo: 55, lados: 3, forma: 'moicano', larg: .34, listras: 6 }],
  ['moicanorabo', 'Moicano com rabicho', { topo: 65, lados: 3, forma: 'moicano', larg: .26, rabinho: 90 }],
  ['moicanoraio', 'Moicano com raio', { topo: 70, lados: 6, forma: 'moicano', larg: .26, des: 'raio' }],
]);
familia('Sociais', [
  ['social', 'Social na tesoura', { topo: 40, lados: 19 }],
  ['sociallongo', 'Social cheio', { topo: 70, lados: 45 }],
  ['executivo', 'Executivo', { topo: 55, lados: 19, forma: 'penteado' }],
  ['undercut', 'Undercut', { topo: 90, lados: 6, disc: true, linha: .5 }],
  ['underraspado', 'Undercut raspado', { topo: 90, lados: 0, disc: true, linha: .42 }],
  ['underlongo', 'Undercut jogado', { topo: 100, lados: 10, disc: true, linha: .62, forma: 'assimetrico', curto: 45 }],
  ['ivy', 'Universitário', { topo: 35, lados: 13, forma: 'ivy' }],
  ['cesar', 'César', { topo: 19, lados: 10, forma: 'cesar' }],
  ['caesarlongo', 'Imperador', { topo: 32, lados: 6, forma: 'cesar' }],
  ['mullet', 'Mullet', { topo: 40, lados: 13, mullet: 100 }],
  ['mulletfade', 'Mullet moderno', { topo: 50, lados: 13, fade: 'medio', mullet: 80 }],
  ['camadas', 'Repicado', { topo: 45, alto: 75, lados: 45, forma: 'camadas' }],
]);
familia('Franjas', [
  ['tigela', 'Tigelinha', { topo: 50, lados: 1, disc: true, linha: .34 }],
  ['tigelaalta', 'Cuia alta', { topo: 45, lados: 3, disc: true, linha: .55 }],
  ['tigelacheia', 'Cogumelo', { topo: 80, lados: 6, disc: true, linha: .24 }],
  ['franja', 'Franja reta curta', { topo: 45, franja: 25, lados: 19, forma: 'franja' }],
  ['francesa', 'Crop francês', { topo: 30, franja: 19, lados: 6, forma: 'francesa', fade: 'medio' }],
  ['cropalto', 'Crop alto', { topo: 40, franja: 30, lados: 10, forma: 'francesa', fade: 'alto' }],
  ['franjalonga', 'Franjão', { topo: 30, franja: 100, lados: 19, forma: 'franja' }],
  ['emo', 'Franja de lado', { topo: 100, curto: 30, lados: 25, forma: 'assimetrico' }],
]);
familia('Topetes', [
  ['topete', 'Topete', { topo: 85, tras: 40, lados: 19, forma: 'topete' }],
  ['pompadour', 'Pompadour', { topo: 105, tras: 55, lados: 25, forma: 'topete' }],
  ['quiff', 'Topetinho', { topo: 55, tras: 25, lados: 10, forma: 'topete' }],
  ['rockabilly', 'Rockabilly', { topo: 100, tras: 45, lados: 13, disc: true, linha: .5, forma: 'topete' }],
  ['topeterasp', 'Topete navalhado', { topo: 70, tras: 25, lados: 10, fade: 'navalhado', forma: 'topete' }],
  ['topetev', 'Topete com nuca em V', { topo: 75, tras: 40, lados: 19, forma: 'topete', pontaNuca: 'V' }],
  ['topetedupla', 'Topete com risca dupla', { topo: 80, tras: 30, lados: 6, forma: 'topete', des: 'dupla' }],
]);
familia('Desenhos', [
  ['risca', 'Risca na lateral', { topo: 35, lados: 6, des: 'risca' }],
  ['dupla', 'Risca dupla', { topo: 30, lados: 6, des: 'dupla' }],
  ['tripla', 'Três riscas', { topo: 25, lados: 6, des: 'tripla' }],
  ['raio', 'Raio', { topo: 30, lados: 6, des: 'raio' }],
  ['zigzag', 'Zigue-zague', { topo: 25, lados: 6, des: 'zigzag' }],
  ['vlado', 'V na lateral', { topo: 30, lados: 6, des: 've' }],
  ['ondas', 'Ondas do mar', { topo: 20, lados: 6, des: 'ondas' }],
  ['escada', 'Escadinha', { topo: 25, lados: 6, des: 'escada' }],
  ['estrela', 'Estrela', { topo: 13, lados: 6, des: 'estrela' }],
  ['cruz', 'Cruz', { topo: 19, lados: 6, des: 'cruz' }],
  ['seta', 'Flecha', { topo: 30, lados: 6, des: 'seta' }],
  ['xis', 'X marcado', { topo: 13, lados: 6, des: 'xis' }],
  ['redemoinho', 'Redemoinho na coroa', { topo: 19, lados: 6, redemoinho: true }],
  ['xadrez', 'Tabuleiro', { topo: 19, lados: 3, xadrez: 3 }],
]);
familia('Longos', [
  ['pontas', 'Só as pontas', { menos: 60 }],
  ['aparo', 'Aparar 3 cm', { menos: 30 }],
  ['chanel', 'Chanel curtinho', { topo: 100 }],
  ['chanellongo', 'Chanel no ombro', { topo: 140 }],
  ['chanelbico', 'Chanel de bico', { topo: 150, lados: 140, nuca: 70, linha: .2 }],
  ['joaozinho', 'Joãozinho', { topo: 45, lados: 25 }],
  ['pixie', 'Pixie', { topo: 70, franja: 90, lados: 19, nuca: 13, forma: 'franja' }],
  ['franjinha', 'Longo com franjinha', { franja: 45, forma: 'franja' }],
  ['cortininha', 'Franja cortininha', { franja: 90, forma: 'franja' }],
  ['repicadolongo', 'Repicado longo', { topo: 170, alto: 110, forma: 'camadas' }],
  ['assim', 'Chanel assimétrico', { topo: 160, curto: 70, forma: 'assimetrico' }],
  ['sidecut', 'Lateral raspada', { topo: 180, curto: 3, forma: 'assimetrico' }],
  ['underlong', 'Nuca raspada', { topo: 150, lados: 150, nuca: 3, linha: .1 }],
  ['lobo', 'Corte lobo', { topo: 90, lados: 110, mullet: 170 }],
]);

familia('Raspados', [
  ['maq1sombra', 'Máquina 1 com topo 2', { topo: 6, lados: 3 }],
  ['barbeiro', 'Máquina 3 com lados 1', { topo: 10, lados: 3 }],
  ['maq4zero', 'Máquina 4 com lados no zero', { topo: 13, lados: .7 }],
  ['maq6baixa', 'Máquina 6 com lados 2', { topo: 19, lados: 6 }],
  ['maq8media', 'Máquina 8 com lados 4', { topo: 25, lados: 13 }],
  ['capacete', 'Capacete', { topo: 19, lados: 10 }],
  ['ferradura', 'Ferradura', { topo: 13, coroa: .55 }],
  ['coroacurta', 'Coroa aparada', { topo: 6, coroa: .72 }],
  ['coroacheia', 'Coroa cheia', { topo: 45, coroa: .66 }],
  ['entradasraspa', 'Raspado com entradas', { topo: 10, entradas: true }],
]);
familia('Militares', [
  ['marinheiro', 'Marinheiro', { topo: 32, lados: .7, disc: true, linha: .62 }],
  ['paraquedista', 'Paraquedista', { topo: 13, lados: 0, fade: 'alto' }],
  ['tenente', 'Tenente', { topo: 25, lados: 10, fade: 'baixo', pontaNuca: 'reta' }],
  ['capitao', 'Capitão', { topo: 32, lados: 6, forma: 'ivy', fade: 'medio' }],
  ['flatbaixo', 'Flat top baixo', { topo: 19, lados: 0, forma: 'quadrado', fade: 'navalhado' }],
  ['flatpista', 'Pista de pouso', { topo: 32, lados: .7, forma: 'quadrado', coroa: .86 }],
  ['bombeiro', 'Bombeiro', { topo: 19, lados: 6, fade: 'baixo' }],
  ['ferradurareta', 'Ferradura militar', { topo: 25, lados: 3, coroa: .8 }],
]);
familia('Degradês', [
  ['dg19baixo', 'Degradê baixo curto', { topo: 19, lados: 10, fade: 'baixo' }],
  ['dg19alto', 'Degradê alto curto', { topo: 19, lados: 10, fade: 'alto' }],
  ['dg19nav', 'Navalhado curto', { topo: 19, lados: 6, fade: 'navalhado' }],
  ['dg45baixo', 'Degradê baixo médio', { topo: 45, lados: 25, fade: 'baixo' }],
  ['dg45alto', 'Degradê alto médio', { topo: 45, lados: 19, fade: 'alto' }],
  ['dg45nav', 'Navalhado médio', { topo: 45, lados: 13, fade: 'navalhado' }],
  ['dg70baixo', 'Degradê baixo volumoso', { topo: 70, lados: 25, fade: 'baixo' }],
  ['dg70medio', 'Degradê médio volumoso', { topo: 70, lados: 25, fade: 'medio' }],
  ['dg70alto', 'Degradê alto volumoso', { topo: 70, lados: 19, fade: 'alto' }],
  ['dgv', 'Degradê alto com nuca em V', { topo: 25, lados: 10, fade: 'alto', pontaNuca: 'V' }],
  ['dgm', 'Degradê baixo com nuca em M', { topo: 45, lados: 19, fade: 'baixo', pontaNuca: 'M' }],
  ['dgreto', 'Degradê alto com nuca reta', { topo: 40, lados: 13, fade: 'alto', pontaNuca: 'reta' }],
  ['dgrabo', 'Degradê alto com rabicho', { topo: 45, lados: 10, fade: 'alto', rabinho: 100 }],
  ['dgivy', 'Universitário degradê', { topo: 40, lados: 13, forma: 'ivy', fade: 'baixo' }],
  ['dgpent', 'Penteado degradê', { topo: 65, lados: 19, forma: 'penteado', fade: 'medio' }],
  ['dgassim', 'Degradê assimétrico', { topo: 70, curto: 13, lados: 13, forma: 'assimetrico', fade: 'medio' }],
]);
familia('Moicanos', [
  ['moi40', 'Moicano baixo', { topo: 40, lados: .7, forma: 'moicano', larg: .28, crista: true }],
  ['moi55v', 'Moicano com nuca em V', { topo: 55, lados: 6, forma: 'moicano', larg: .3, crista: true, pontaNuca: 'V' }],
  ['moi100largo', 'Juba', { topo: 100, lados: 10, forma: 'moicano', larg: .5, crista: true }],
  ['moifrontal', 'Moicano só na frente', { topo: 70, lados: 3, forma: 'moicano', larg: .26, coroa: .93 }],
  ['falsoalto', 'Falso moicano alto', { topo: 80, lados: 19, forma: 'falso', larg: .2 }],
  ['falsonav', 'Falso moicano navalhado', { topo: 50, lados: 10, forma: 'falso', larg: .16, fade: 'navalhado' }],
  ['moidupla', 'Moicano com risca dupla', { topo: 60, lados: 6, forma: 'moicano', larg: .26, des: 'dupla', des2: 'dupla' }],
  ['moiestrela', 'Moicano estrelado', { topo: 60, lados: 6, forma: 'moicano', larg: .26, des: 'estrela', des2: 'estrela' }],
  ['moixadrez', 'Moicano quadriculado', { topo: 45, lados: 3, forma: 'moicano', larg: .4, xadrez: 3 }],
  ['moiteia', 'Moicano aranha', { topo: 70, lados: 6, forma: 'moicano', larg: .24, des: 'teia', des2: 'teia' }],
  ['moimullet', 'Moicano mullet', { topo: 55, lados: 6, forma: 'moicano', larg: .28, mullet: 90 }],
  ['moisoldado', 'Moicano militar', { topo: 13, lados: 0, forma: 'moicano', larg: .3 }],
]);
familia('Sociais', [
  ['soc32', 'Social de escritório', { topo: 32, lados: 25 }],
  ['soc55', 'Social clássico cheio', { topo: 55, lados: 32 }],
  ['soc85', 'Social de galã', { topo: 85, lados: 55 }],
  ['soccurto13', 'Social bem curto', { topo: 25, lados: 19, pontaNuca: 'reta' }],
  ['pentadoalto', 'Penteado para trás', { topo: 95, lados: 45, forma: 'penteado' }],
  ['penteadocurto', 'Repartido curto', { topo: 38, lados: 13, forma: 'penteado' }],
  ['under60', 'Undercut curto', { topo: 60, lados: 3, disc: true, linha: .55 }],
  ['under130', 'Undercut comprido', { topo: 130, lados: 10, disc: true, linha: .5 }],
  ['underalto', 'Coque samurai raspado', { topo: 150, lados: .7, disc: true, linha: .72 }],
  ['ivylongo', 'Universitário cheio', { topo: 60, lados: 25, forma: 'ivy' }],
  ['mulletcurto', 'Mullet curto', { topo: 30, lados: 13, mullet: 60 }],
  ['mulletlongo', 'Mullet de rodeio', { topo: 45, lados: 10, mullet: 140 }],
  ['camadascurtas', 'Repicado curto', { topo: 32, alto: 55, lados: 25, forma: 'camadas' }],
  ['camadasmedias', 'Surfista', { topo: 80, alto: 100, lados: 70, forma: 'camadas' }],
]);
familia('Franjas', [
  ['tig25', 'Tigela curta', { topo: 25, lados: 3, disc: true, linha: .42 }],
  ['tig100', 'Cogumelo gigante', { topo: 110, lados: 10, disc: true, linha: .3 }],
  ['fr10', 'Franja micro', { topo: 30, franja: 10, lados: 13, forma: 'franja' }],
  ['fr60', 'Franja média', { topo: 55, franja: 60, lados: 25, forma: 'franja' }],
  ['fr80nav', 'Franjão navalhado', { topo: 40, franja: 80, lados: 10, forma: 'franja', fade: 'navalhado' }],
  ['cropbaixo', 'Crop baixo', { topo: 25, franja: 13, lados: 10, forma: 'francesa', fade: 'baixo' }],
  ['cropnav', 'Crop navalhado', { topo: 45, franja: 25, lados: 6, forma: 'francesa', fade: 'navalhado' }],
  ['lado60', 'Franja lateral curta', { topo: 60, curto: 19, lados: 13, forma: 'assimetrico' }],
  ['lado130', 'Franja lateral comprida', { topo: 130, curto: 50, lados: 45, forma: 'assimetrico' }],
  ['frraio', 'Crop com raio', { topo: 30, franja: 19, lados: 6, forma: 'francesa', des: 'raio' }],
]);
familia('Topetes', [
  ['top50', 'Topetezinho', { topo: 45, tras: 19, lados: 6, forma: 'topete' }],
  ['top95', 'Topete Elvis', { topo: 120, tras: 70, lados: 45, forma: 'topete' }],
  ['topbaixo', 'Topete degradê baixo', { topo: 75, tras: 35, lados: 19, forma: 'topete', fade: 'baixo' }],
  ['topalto', 'Topete degradê alto', { topo: 85, tras: 35, lados: 13, forma: 'topete', fade: 'alto' }],
  ['topdisc', 'Topete desconectado', { topo: 90, tras: 50, lados: 3, forma: 'topete', disc: true, linha: .56 }],
  ['toprisca', 'Topete com risca', { topo: 70, tras: 30, lados: 10, forma: 'topete', des: 'risca' }],
  ['topraio', 'Topete com raios', { topo: 75, tras: 30, lados: 6, forma: 'topete', des: 'relampagos', des2: 'raio' }],
  ['topm', 'Topete com nuca em M', { topo: 65, tras: 30, lados: 13, forma: 'topete', pontaNuca: 'M' }],
]);
familia('Cachos e Crespos', [
  ['black', 'Black power', { topo: 90, lados: 90 }],
  ['blackbaixo', 'Black aparado', { topo: 50, lados: 50 }],
  ['blackmini', 'Black baixinho', { topo: 28, lados: 28 }],
  ['blackgigante', 'Black gigante', { topo: 130, lados: 120 }],
  ['blackfade', 'Black com degradê', { topo: 85, lados: 45, fade: 'medio' }],
  ['esponja', 'Twist na esponja', { topo: 35, lados: 3, fade: 'medio' }],
  ['nudred', 'Nudred', { topo: 22, lados: 3, fade: 'baixo' }],
  ['frohawk', 'Afro moicano', { topo: 75, lados: 10, forma: 'falso', larg: .26 }],
  ['hiTop', 'Hi-top', { topo: 90, lados: 3, forma: 'quadrado', fade: 'alto' }],
  ['hiTopbaixo', 'Hi-top baixo', { topo: 50, lados: 6, forma: 'quadrado', fade: 'medio' }],
  ['hiTopraio', 'Hi-top com raio', { topo: 70, lados: 6, forma: 'quadrado', des: 'raio' }],
  ['cachotopo', 'Cachos no topo', { topo: 80, lados: 6, disc: true, linha: .52 }],
  ['cachofranja', 'Cachos na testa', { topo: 50, franja: 80, lados: 13, forma: 'franja', fade: 'medio' }],
  ['cacholado', 'Cachos de lado', { topo: 95, curto: 25, lados: 19, forma: 'assimetrico', fade: 'baixo' }],
  ['cachorepicado', 'Cacho repicado', { topo: 70, alto: 100, lados: 55, forma: 'camadas' }],
  ['cacholongo', 'Cachos no ombro', { topo: 150, lados: 130 }],
]);
familia('Desenhos', [
  ['coracao', 'Coração', { topo: 25, lados: 6, des: 'coracao' }],
  ['triangulo', 'Triângulo', { topo: 19, lados: 6, des: 'triangulo' }],
  ['losango', 'Losango', { topo: 25, lados: 6, des: 'losango' }],
  ['circulo', 'Alvo redondo', { topo: 19, lados: 6, des: 'circulo' }],
  ['zeta', 'Letra Z', { topo: 30, lados: 6, des: 'zeta' }],
  ['teia', 'Teia de aranha', { topo: 25, lados: 6, des: 'teia' }],
  ['lua', 'Meia-lua', { topo: 30, lados: 6, des: 'lua' }],
  ['relampagos', 'Tempestade', { topo: 32, lados: 6, des: 'relampagos' }],
  ['grade', 'Grade', { topo: 19, lados: 6, des: 'grade' }],
  ['chevron', 'Três setas', { topo: 25, lados: 6, des: 'chevron' }],
  ['riscadois', 'Risca dos dois lados', { topo: 40, lados: 10, des: 'risca', des2: 'risca' }],
  ['raiodois', 'Raio dos dois lados', { topo: 45, lados: 10, des: 'raio', des2: 'raio' }],
  ['estreladois', 'Constelação', { topo: 19, lados: 6, des: 'estrela', des2: 'estrela' }],
  ['coracaoraio', 'Amor e trovão', { topo: 25, lados: 6, des: 'coracao', des2: 'raio' }],
  ['luaestrela', 'Noite estrelada', { topo: 25, lados: 6, des: 'lua', des2: 'estrela' }],
  ['ondasdois', 'Maré cheia', { topo: 25, lados: 6, des: 'ondas', des2: 'ondas' }],
  ['zigdois', 'Serrote', { topo: 19, lados: 6, des: 'zigzag', des2: 'zigzag' }],
  ['setaxis', 'Pirata', { topo: 13, lados: 6, des: 'xis', des2: 'seta' }],
  ['listrado', 'Zebra', { topo: 25, lados: 6, listras: 3 }],
  ['listradogrande', 'Zebra com degradê', { topo: 45, lados: 10, listras: 10, fade: 'medio' }],
  ['xadrezalto', 'Tabuleiro alto', { topo: 40, lados: 6, xadrez: 10 }],
  ['redemoinhofade', 'Redemoinho degradê', { topo: 32, lados: 13, redemoinho: true, fade: 'medio' }],
]);
familia('Longos', [
  ['aparo1', 'Aparar 1,5 cm', { menos: 15 }],
  ['aparo2', 'Aparar 2 cm', { menos: 20 }],
  ['tira45', 'Tirar 4,5 cm', { menos: 45 }],
  ['tira9', 'Tirar 9 cm', { menos: 90 }],
  ['tira12', 'Tirar um palmo', { menos: 120 }],
  ['chanel8', 'Chanel na orelha', { topo: 80 }],
  ['chanel12', 'Chanel no queixo', { topo: 120 }],
  ['chanel17', 'Longo médio', { topo: 170 }],
  ['bicolongo', 'Bico comprido', { topo: 180, lados: 170, nuca: 90, linha: .2 }],
  ['inverso', 'Chanel invertido', { topo: 130, lados: 70, nuca: 150, linha: .2 }],
  ['vlongo', 'Longo em camadas curtas', { topo: 170, alto: 80, forma: 'camadas' }],
  ['franjalonga2', 'Longo com franjão', { franja: 100, forma: 'franja' }],
  ['franjamicro', 'Longo com franja micro', { franja: 20, forma: 'franja' }],
  ['pixiecurto', 'Pixie curtinho', { topo: 45, franja: 60, lados: 13, nuca: 6, forma: 'franja' }],
  ['sidemedio', 'Lateral baixa', { topo: 150, curto: 19, forma: 'assimetrico' }],
  ['nucalonga', 'Nuca raspada curta', { topo: 100, lados: 100, nuca: .7, linha: 0 }],
]);

// degradês combinados com o estilo de cima e um acabamento
const ESTILOS = [
  ['soc', 'Social', { topo: 40, lados: 16 }], ['crop', 'Crop', { topo: 30, franja: 19, lados: 8, forma: 'francesa' }], ['top', 'Topete', { topo: 85, tras: 35, lados: 16, forma: 'topete' }],
  ['pen', 'Penteado', { topo: 65, lados: 16, forma: 'penteado' }], ['uni', 'Universitário', { topo: 40, lados: 16, forma: 'ivy' }], ['ret', 'Topo reto', { topo: 45, lados: 10, forma: 'quadrado' }],
  ['fra', 'Franjado', { topo: 45, franja: 65, lados: 16, forma: 'franja' }], ['lad', 'De lado', { topo: 75, curto: 19, lados: 16, forma: 'assimetrico' }],
];
const FINAIS = [['', '', {}], ['v', ' com nuca em V', { pontaNuca: 'V' }], ['re', ' com nuca reta', { pontaNuca: 'reta' }], ['ri', ' com risca', { des: 'risca' }], ['ra', ' com raio', { des: 'raio' }]];
for (const [fade, fam] of [['baixo', 'Estilo + degradê baixo'], ['medio', 'Estilo + degradê médio'], ['alto', 'Estilo + degradê alto'], ['navalhado', 'Estilo + navalhado']])
  familia(fam, ESTILOS.flatMap(([a, nome, r]) => FINAIS.map(([b, sufixo, extra]) => [`x${fade}${a}${b}`, `${nome} ${fade === 'navalhado' ? 'navalhado' : 'degradê ' + (fade === 'medio' ? 'médio' : fade)}${sufixo}`, { ...r, ...extra, fade }])));

// ---------- salão ----------
const FRANJAS = [['', '', null], ['m', ' com franja micro', 22], ['c', ' com franja curta', 45], ['r', ' com franja cortininha', 90]];
const comFranja = (r, f) => !f ? r : { ...r, franja: f, forma: r.forma || 'franja' };
const PONTAS = [
  ['reto', '', mm => ({ topo: mm })], ['cam', ' em camadas', mm => ({ topo: mm, alto: Math.round(mm * .65), forma: 'camadas' })],
  ['bico', ' de bico', mm => ({ topo: mm + 15, lados: mm + 5, nuca: Math.round(mm * .55), linha: .2 })], ['inv', ' invertido', mm => ({ topo: mm, lados: Math.round(mm * .6), nuca: mm + 20, linha: .2 })],
  ['ass', ' assimétrico', mm => ({ topo: mm + 10, curto: Math.round(mm * .5), forma: 'assimetrico' })],
];
for (const [mm, fam, nome] of [[90, 'Chanel curto', 'Chanel curto'], [115, 'Chanel no queixo', 'Chanel no queixo'], [135, 'Long bob', 'Long bob'], [160, 'Médios', 'Corte médio'], [185, 'Longos de salão', 'Corte no ombro']])
  familia(fam, PONTAS.flatMap(([a, sufixo, faz]) => FRANJAS.filter(([, , f]) => !f || a !== 'cam').map(([b, sf, f]) => [`s${mm}${a}${b}`, `${nome}${sufixo}${sf}`, comFranja(faz(mm), f)])));
familia('Longos de salão', [15, 30, 45, 60, 90].flatMap(menos => FRANJAS.slice(1).map(([b, sf, f]) => [`ap${menos}${b}`, `Aparar ${String(menos / 10).replace('.', ',')} cm${sf}`, { menos, franja: f }])));
familia('Curtos femininos', [['pix', 'Pixie', 70], ['joa', 'Joãozinho', 48], ['boy', 'Curtinho repicado', 32]].flatMap(([a, nome, topo]) =>
  [[6, ' rente'], [13, ''], [25, ' cheio']].flatMap(([lados, sl]) => [['', '', null], ['f', ' com franja', topo + 20], ['l', ' com franja longa', topo + 45]].map(([b, sf, f]) =>
    [`f${a}${lados}${b}`, `${nome}${sl}${sf}`, comFranja({ topo, lados }, f)]))));

export const DE_SALAO = new Set(['Longos', 'Chanel curto', 'Chanel no queixo', 'Long bob', 'Médios', 'Longos de salão', 'Curtos femininos']);
const COMPRIDAS = new Set([...DE_SALAO].filter(f => f !== 'Curtos femininos'));
const vistos = new Set();
export const CORTES = lista.filter(c => { const chave = [c.id, c.nome, JSON.stringify(c.r, Object.keys(c.r).sort())]; if (chave.some(k => vistos.has(k))) return false; chave.forEach(k => vistos.add(k)); return true; }).map(c => {
  const r = c.r, longo = COMPRIDAS.has(c.fam);
  const f = r.menos ? (n, o) => r.franja && n[2] > .42 && n[1] > .42 ? Math.min(r.franja, o - r.menos) : o - r.menos : receita(r);
  const partes = [];
  if (r.menos) partes.push(`tirar ${r.menos / 10} cm com a tesoura${r.franja ? `, franja ${r.franja} mm` : ''}`);
  else {
    if (r.topo === 0) partes.push('tudo na navalha');
    else if (r.topo === .7) partes.push('máquina sem pente');
    else if (r.topo) partes.push(r.lados === undefined && !r.fade ? `tudo com ${r.topo} mm` : `topo ${r.topo} mm`);
    if (r.franja) partes.push(`franja ${r.franja} mm`);
    if (r.lados !== undefined && r.lados !== r.topo) partes.push(r.lados === 0 ? 'lados na navalha' : r.lados < 1 ? 'lados sem pente' : `lados ${r.lados} mm`);
    if (r.nuca !== undefined) partes.push(`nuca ${r.nuca} mm`);
    if (r.fade) partes.push(FADE_NOME[r.fade]);
    if (r.disc) partes.push('divisão marcada');
    if (r.forma === 'topete') partes.push(`alto na frente, ${r.tras} mm atrás`);
    if (r.forma === 'quadrado') partes.push('topo reto');
    if (r.forma === 'assimetrico') partes.push(`um lado com ${r.curto} mm`);
    if (r.mullet) partes.push(`atrás ${r.mullet} mm`);
    if (r.rabinho) partes.push(`rabicho de ${r.rabinho} mm`);
    if (r.pontaNuca) partes.push(`nuca em ${r.pontaNuca === 'reta' ? 'linha reta' : r.pontaNuca}`);
    if (r.coroa) partes.push('topo na navalha');
    if (r.tonsura) partes.push('anel raspado no alto');
    if (r.entradas) partes.push('entradas marcadas');
    if (r.redemoinho) partes.push('anéis raspados atrás');
    if (r.listras) partes.push('listras no topo');
    if (r.xadrez) partes.push('quadrados no topo');
    if (r.des && r.des2) partes.push(r.des === r.des2 ? `${DESENHO_NOME[r.des]} dos dois lados` : `${DESENHO_NOME[r.des]} de um lado e ${DESENHO_NOME[r.des2]} do outro`);
    else if (r.des) partes.push(`${DESENHO_NOME[r.des]} num lado só`);
  }
  const trabalho = (r.fade ? 10 : 0) + (r.des ? 14 : 0) + (r.forma ? 8 : 0) + (r.disc ? 4 : 0) + (r.pontaNuca || r.rabinho || r.mullet ? 6 : 0) + (r.lados !== undefined ? 6 : 0) + (r.xadrez || r.listras || r.redemoinho ? 14 : 0);
  // o que fica em pé com gel na foto (devolve quanto o fio levanta)
  const emPe = r.crista ? n => Math.abs(n[0]) < r.larg + .03 && n[1] > .05 ? .92 : 0
    : r.forma === 'topete' ? n => n[2] > .3 && n[1] > .5 ? .62 : 0
    : r.forma === 'quadrado' ? n => n[1] > .55 ? .7 : 0
    : r.forma === 'moicano' || r.forma === 'falso' ? n => Math.abs(n[0]) < r.larg + .05 && n[1] > .3 ? .6 : 0 : null;
  return { id: c.id, nome: c.nome, fam: c.fam, emPe, precisaLongo: Math.max(r.topo || 0, r.franja || 0, r.tras || 0, r.mullet || 0, r.rabinho || 0, r.alto || 0) > 100, desenho: r.des || null, marca: n => marcado(r, n), menos: r.menos || 0, longo, preco: (longo ? 35 : 15) + trabalho, dica: partes.join(' · '), f };
});
export const FAMILIAS = [...new Set(CORTES.map(c => c.fam))];

