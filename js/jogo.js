// Barbearia Fio a Fio v2 — estados, ferramentas, mãos, bancada, finalização e caderno de cortes.
import * as THREE from 'three';
import { R, P, Soltos } from './cabelo.js';
import { Cliente, novoPerfil, fiosDoPerfil, sorteiaPedido, possivel, descreveCabelo, TAMANHOS, alvos, avaliar, CORTES, FAMILIAS } from './cliente.js';
import { montarSalao, modeloFerramenta, modeloPente, PENTES, GAVETAS, POS } from './salao.js';
import { som, motor, cargaMotor, iniciaSom, alternaSom } from './som.js';
import { mao as criaMaoModelo, antebraco } from './maos.js';
import { criaRetrato } from './retrato.js';
import { CAPAS, GOLAS, estampa, itemExtra, toalhaNoRosto } from './itens.js';
import { naPele } from './rosto.js';
import { CONVERSAS, PAPO, ERRO, PESSOAL, AO_USAR, NOTAS, DESPEDIDA, BANCO, PEDIDO_EXTRA } from './conversa.js';
import { CORTANDO, ESPERA, IRRITADO, NERVOSO } from './falas.js';
import { dizer, calar, falando, temVoz, alternaVoz } from './voz.js';
import { regiao, quantoIrrita, nivel } from './raiva.js';
import { TIPOS, modeloTipo } from './tipos.js';
import { CORES, TECNICAS, pintaFio, notaCor, fraseCor } from './tintura.js';
import { PEGADAS, MAO_TESOURA, pegaCilindro, pegaLivre } from './pegada.js';

const $ = s => document.querySelector(s);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const sorteia = a => a[Math.floor(Math.random() * a.length)];

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.shadowMap.enabled = true;
$('#palco').appendChild(renderer.domElement);
const cena = new THREE.Scene(); cena.background = new THREE.Color('#1a120d');
const camera = new THREE.PerspectiveCamera(55, 1, .03, 30);
const salao = montarSalao(cena);
const soltos = new Soltos(cena);
const retrato = criaRetrato($('#retrato canvas'));

function ajusta() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', ajusta); ajusta();

// ---------- estado ----------
let estado = 'titulo';      // titulo, livre, chegando, corte, bancada, caderno, espelho
let etapa = 'cortar';       // cortar, secar, alcool
let atual = null;
const fila = [];
let jogo = { dinheiro: 20, atendidos: 0, soma: 0, fiado: {}, melhor: {}, treino: null, recentes: [] };
try { Object.assign(jogo, JSON.parse(localStorage.getItem('fioafio2') || '{}')); } catch { /* sem armazenamento */ }
const salva = () => { try { localStorage.setItem('fioafio2', JSON.stringify(jogo)); } catch { /* ignora */ } };

const jogador = { pos: V(.2, 1.62, 1.9), yaw: 0, pitch: -.18 };
const orbita = { ang: 0, el: .28, d: .68 };
const camAlvo = V(), camOlha = V(), olhaAtual = V(0, 1.2, -1);
const teclas = new Set();
const mouse = { x: 0, y: 0, px: 0, py: 0, esq: false, dir: false, dentro: false };
const cabecaPos = () => V(0, 1.28, 0);

// ---------- ferramentas e mãos ----------
const NOMES = {
  tesoura: 'Tesoura', desbaste: 'Desbaste', navalha: 'Navalha', maquina: 'Maquininha', acabamento: 'Acabamento', pente: 'Pente',
  spray: 'Borrifador', secador: 'Secador', gel: 'Gel', tinta: 'Tintura', espanador: 'Espanador', alcool: 'Álcool', tonico: 'Tônico', capa: 'Capas', gola: 'Golas e capas', caderno: 'Caderno de cortes',
  presilha: 'Presilhas', toalha: 'Toalha quente', espuma: 'Espuma e pincel', locao: 'Loção pós-barba', talco: 'Talco', medidor: 'Medidor', espelhoMao: 'Espelho de mão', cafe: 'Cafezinho',
  chapinha: 'Chapinha', babyliss: 'Babyliss', esponja: 'Esponja de twist', pomada: 'Pomada', descolorante: 'Descolorante', escova: 'Escova', radio: 'Rádio', ventilador: 'Ventilador',
};
const DICAS = {
  tesoura: 'corta onde a lâmina passa', desbaste: 'tira só parte dos fios', navalha: 'raspa rente à pele', maquina: 'corta na medida do pente',
  acabamento: 'contorno e desenhos', pente: 'arraste para pentear', spray: 'molha e assenta o cabelo', secador: 'seca e sopra os fios soltos',
  gel: 'deixa o fio em pé', tinta: 'pinta fio a fio', espanador: 'limpa o rosto e a capa', alcool: 'limpa o pezinho', tonico: 'faz o fio voltar', capa: 'escolher a estampa', gola: 'proteger o pescoço', caderno: 'ver todos os cortes',
  presilha: 'clique para prender uma mecha: o que está preso não é cortado', toalha: 'clique: amacia a barba antes da navalha', espuma: 'passe no queixo antes da navalha',
  locao: 'acalma a pele depois da navalha', talco: 'tira os fios grudados no rosto', medidor: 'mostra quantos milímetros faltam', espelhoMao: 'clique para o cliente conferir a nuca', cafe: 'clique para servir: melhora o humor',
  chapinha: 'alisa o fio', babyliss: 'enrola o fio', esponja: 'forma cachinhos fechados', pomada: 'modela sem endurecer', descolorante: 'clareia até o platinado', escova: 'dá volume', radio: 'trocar de estação', ventilador: 'liga e sopra os fios soltos',
};
const TINTAS = [...CORES.map(c => c[0]), '#00c8ff'];   // a última é a cor livre
let ferr = 'tesoura', pente = 4, corTinta = 2, guia = false;

const maoDir = new THREE.Group(); cena.add(maoDir);
const maoEsq = criaMaoModelo(.35, 1); maoEsq.scale.setScalar(1.15); cena.add(maoEsq);
const bracoDir = antebraco(cena), bracoEsq = antebraco(cena);
let modeloMao = null;

function penteNaMaquina(modelo = modeloMao) {
  const m = modelo?.getObjectByName('pente');
  if (!m) return;
  m.clear(); m.visible = pente > 0;
  if (pente > 0) { const g = modeloPente(pente); g.rotation.z = Math.PI; g.position.set(0, -.008, -.054); m.add(g); }
}
function atualizaBancada() {
  for (const it of salao.bancada) it.modelo.visible = it.pente !== undefined ? !(ferr === 'maquina' && it.pente === pente && pente > 0) : it.item !== ferr && it.item !== esq;
}
// itens que ficam em pé na mão (frascos, potes, secador...); os outros apontam a ponta para a cabeça
const EM_PE = ['spray', 'alcool', 'gel', 'tinta', 'tonico', 'locao', 'talco', 'pomada', 'descolorante', 'gola', 'cafe', 'toalha', 'esponja', 'espelhoMao', 'secador'];
const ESCALA = { spray: .72, alcool: .72, secador: .72, maquina: .8, acabamento: .8, toalha: .45, cafe: .6, talco: .55, locao: .55, espelhoMao: .6, gola: .6, medidor: .8 };
let maoFerr = null;
const escolha = JSON.parse(localStorage.getItem('fioafio2_tipos') || '{}');
const tipo = () => TIPOS[ferr]?.[escolha[ferr] || 0] || {};
function trocaTipo(i) {
  const lista = TIPOS[ferr];
  if (!lista) return;
  escolha[ferr] = (i + lista.length) % lista.length;
  localStorage.setItem('fioafio2_tipos', JSON.stringify(escolha));
  trocaFerramenta(ferr); som.clique();
  aviso(`${NOMES[ferr]} · ${tipo().nome}: ${tipo().dica}`, 4);
}
// o tamanho da área de corte acompanha o tipo
function medidas() {
  const t = tipo(), l = t.l || 1;
  if (LINHA_BASE[ferr]) LINHA[ferr] = [LINHA_BASE[ferr][0] * l, LINHA_BASE[ferr][1]];
  if (ferr === 'secador') CIRCULO.secador = .062 * (t.raio || 1);
}
const tipoDe = id => TIPOS[id]?.[escolha[id] || 0] || {};
function empunha(id, modelo) {
  const t = tipoDe(id), s = modelo.scale.x;
  if (id === 'tesoura' || id === 'desbaste') return pegaLivre(MAO_TESOURA);
  const p = { ...PEGADAS[id] };
  if (!p.C) return criaMaoModelo(.9, -1);
  p.C = [...p.C];
  if (t.pega) {
    if (t.pega.eixoZ) { p.C = [0, 0, t.pega.z]; p.A = [0, 0, -1]; p.N = [1, .3, 0]; p.punho = [.3, .1, 1]; }
    else { if (t.pega.x !== undefined) p.C[0] = t.pega.x; if (t.pega.z !== undefined) p.C[2] = t.pega.z; }
    p.r = t.pega.r;
  }
  return pegaCilindro({ ...p, C: p.C.map(v => v * s), r: p.r * s });
}
// monta o item e a mão em volta dele dentro de um grupo
function segura_(id, grupo) {
  grupo.clear();
  let modelo = modeloTipo(id, TIPOS[id] ? tipoDe(id) : null, modeloFerramenta(id)); grupo.add(modelo);
  // na mão vai só a peça usada, pequena o bastante para não tampar o rosto
  if (id === 'presilha') modelo.children[0].children.forEach((c, i) => c.visible = i === 1);
  if (id === 'espuma') { const pincel = modelo.children[0].children.at(-1); grupo.clear(); pincel.position.set(0, 0, 0); pincel.rotation.set(-Math.PI / 2, 0, 0); grupo.add(pincel); modelo = pincel; }
  if (ESCALA[id]) modelo.scale.setScalar(ESCALA[id]);
  if (id === 'espelhoMao') { modelo.rotation.order = 'YXZ'; modelo.rotation.set(Math.PI / 2, Math.PI - .9, 0); }
  if (id === 'maquina') penteNaMaquina(modelo);
  const m = empunha(id, modelo); grupo.add(m);
  return [modelo, m];
}
// a mão direita usa; a esquerda só segura, para trocar depressa
let esq = null, maoFerrEsq = null, pendente = null;
const grupoEsq = new THREE.Group(); cena.add(grupoEsq); grupoEsq.visible = false;
function montaEsq() {
  grupoEsq.clear(); maoFerrEsq = null;
  if (!esq) return;
  maoFerrEsq = segura_(esq, grupoEsq)[1];
  maoFerrEsq.scale.x = -1;   // a mesma pegada, espelhada
}
function trocaFerramenta(id) {
  paraUso();
  if (id === esq) { esq = ferr === id ? null : ferr; montaEsq(); }
  ferr = id;
  medidas();
  [modeloMao, maoFerr] = segura_(id, maoDir);
  maoDir.userData.ferr = null;
  atualizaBancada(); hud();
}
function guardaEsq() { if (!esq) return; aviso(`Guardou: ${NOMES[esq]}`, 2); esq = null; montaEsq(); som.clique(); atualizaBancada(); hud(); }
function trocaMaos() { if (!esq) return aviso('A outra mão está vazia', 2); trocaFerramenta(esq); som.clique(); }
// o jogador pegou um item: vai para a direita, e o que estava nela passa para a esquerda
function pega(id) {
  if (id === ferr) return true;
  if (id === esq) { trocaMaos(); return true; }
  if (dedos.on && (id === 'tesoura' || id === 'desbaste')) { trocaFerramenta(id); return true; }
  if (dedos.on) dedos.on = false;   // os dedos soltam a mecha para segurar outra coisa
  if (!esq) { esq = ferr; montaEsq(); trocaFerramenta(id); return true; }
  pendente = id;
  $('#guardar b').textContent = `Mãos cheias. Para pegar ${NOMES[id]}, qual você guarda?`;
  $('#guardar [data-mao=dir]').textContent = `1 · Guardar ${NOMES[ferr]} (direita)`;
  $('#guardar [data-mao=esq]').textContent = `2 · Guardar ${NOMES[esq]} (esquerda)`;
  $('#guardar').style.display = 'flex';
  return false;
}
function guarda(mao) {
  if (!pendente) return;
  const id = pendente; pendente = null;
  $('#guardar').style.display = 'none';
  if (mao === 'esq') { esq = ferr; montaEsq(); }
  if (mao) { trocaFerramenta(id); som.clique(); }
  if (estado === 'bancada') fechaBancada();
}
// pente de orelha: só perto da orelha do lado dele, mais curto junto dela
function raspaOrelha(hit, lado) {
  const h = atual.cli.cabelo, vel = V(), mat = atual.cli.cabeca.matrixWorld, orelha = V(lado, -.02, 0).normalize();
  let n = 0;
  noMarca(hit.local, i => {
    const d = Math.acos(clamp(h.nor[i * 3] * orelha.x + h.nor[i * 3 + 1] * orelha.y + h.nor[i * 3 + 2] * orelha.z, -1, 1));
    if (d > .8 || Math.random() > .6) return;
    const mm = 1.5 + 4.5 * clamp((d - .3) / .4, 0, 1);
    vel.set(-hit.local.x * .002, .001, -hit.local.z * .002);
    if (h.cortar(i, mm / 1000, soltos, mat, vel)) n++;
  });
  if (n) { couroSujo = true; atual.cortou = true; }
}
function setPente(i) { pente = i; if (ferr !== 'maquina') pega('maquina'); else { penteNaMaquina(); atualizaBancada(); } som.clique(); hud(); }

// ---------- clientes ----------
// cliente sorteado; se for para um corte escolhido, o cabelo precisa dar para ele
function criaCliente(corte) {
  let pf = novoPerfil(), fios = fiosDoPerfil(pf);
  for (let i = 0; corte && i < 14 && !possivel(fios, corte); i++) {
    pf = novoPerfil();
    if (i >= 6) { pf.tamanho = Object.keys(TAMANHOS)[Math.min(3, 1 + Math.floor((i - 6) / 3))]; pf.falha = null; pf.crescido = false; }
    fios = fiosDoPerfil(pf);
  }
  const cli = new Cliente(pf, fios);
  cena.add(cli.grupo);
  return { cli, fios };
}
function sentaNoBanco(c, i) {
  c.cli.grupo.position.set(POS.banco[i].x + .12, -.1, POS.banco[i].z);
  c.cli.grupo.rotation.y = -Math.PI / 2; c.cli.sentado(true); c.cli.capa.visible = false;
}
const LUGARES = POS.banco.length;
function chegaUm() {
  const livre = [...Array(LUGARES).keys()].find(i => !fila.some(c => c.lugar === i));
  if (livre === undefined) return false;
  // nomes diferentes, para dar para escolher sem confusão
  let c = criaCliente();
  for (let i = 0; i < 12 && [...fila.map(f => f.cli.pf.nome), atual?.cli.pf.nome].includes(c.cli.pf.nome); i++) { c.cli.descarta(); c = criaCliente(); }
  c.lugar = livre; sentaNoBanco(c, livre); fila.push(c); fila.sort((a, b) => a.lugar - b.lugar);
  return true;
}
function enche() { while (chegaUm()); }
let tChegada = 14;

let trajeto = null;
function caminha(c, pontos, fim) {
  c.cli.sentado(false); c.cli.grupo.position.y = 0;
  trajeto = { c, pontos: [c.cli.grupo.position.clone().setY(0), ...pontos], i: 0, t: 0, tt: 0, fim };
}
function andaTrajeto(dt) {
  if (!trajeto) return;
  const tr = trajeto, a = tr.pontos[tr.i], b = tr.pontos[tr.i + 1];
  tr.t += dt * 1.25 / Math.max(.01, a.distanceTo(b)); tr.tt += dt;
  const g = tr.c.cli.grupo;
  g.position.lerpVectors(a, b, Math.min(1, tr.t));
  g.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
  tr.c.cli.anda(tr.tt);
  if (tr.t >= 1) { tr.i++; tr.t = 0; if (tr.i >= tr.pontos.length - 1) { trajeto = null; tr.fim(); } }
}

function montaPedido(pedido) {
  atual.pedido = pedido;
  atual.alvo = alvos(atual.cli.cabelo, pedido);
  atual.preco = pedido.corte.preco + pedido.barba.preco + (pedido.risco ? 6 : 0) + (pedido.cor ? TECNICAS.find(t => t.id === pedido.cor.tec).preco : 0);
  retrato.monta(atual);
  const extras = (pedido.barba.id !== 'manter' ? `, ${pedido.barba.nome}` : '') + (pedido.risco ? ' e um risquinho na sobrancelha' : '') + (pedido.cor ? ` e pintar: ${fraseCor(pedido.cor)}` : '');
  atual.extra = pedido.extra ?? null;
  balao(`${sorteiaFala(PESSOAL[atual.cli.pf.nome].oi)} Quero <b>${pedido.corte.nome}</b>${extras}.${atual.extra ? ' ' + PEDIDO_EXTRA[atual.extra] : ''}`);
  tempoBalao = 7;
  $('#pedido').innerHTML = `<b>${atual.cli.pf.nome} quer ficar assim</b><br><i>${descreveCabelo(atual.cli.pf)}</i><br><span>${pedido.corte.nome}</span><small>${pedido.corte.dica}</small>` +
    (atual.cli.pf.barba ? `<small>Barba: ${pedido.barba.nome}</small>` : '') + (pedido.cor ? `<small><b>Cor:</b> ${fraseCor(pedido.cor)} <span style="display:inline-block;width:11px;height:11px;border-radius:3px;background:${CORES[pedido.cor.cor][0]}"></span></small>` : '') + (pedido.risco ? '<small>Risquinho na ponta de uma sobrancelha</small>' : '') + (atual.extra ? `<small><b>Extra:</b> ${PEDIDO_EXTRA[atual.extra]}</small>` : '') + `<small>Capa preferida: ${CAPAS.find(c => c.id === atual.cli.pf.gosto).nome}</small><em>R$ ${atual.preco}</em>`;
}

function chamar(n = 0) {
  if (estado !== 'livre' || !fila[n] || trajeto) return;
  guardaVassoura();
  const treino = CORTES.find(c => c.id === jogo.treino);
  const c = fila.splice(n, 1)[0];
  if (treino && !possivel(c.fios, treino)) aviso(`O cabelo de ${c.cli.pf.nome} não dá para ${treino.nome}`, 4);
  calar(); $('#balao').style.display = 'none'; tempoBalao = 0;
  estado = 'chegando';
  som.porta();
  caminha(c, [V(1.4, 0, .75), V(.7, 0, -.1), V(0, 0, -.05)], () => {
    const { cli, fios } = c;
    cli.grupo.position.set(0, 0, 0); cli.grupo.rotation.y = Math.PI; cli.sentado(true);
    cli.grupo.updateMatrixWorld(true);
    atual = { cli, fios, presilhas: [], espuma: null, tToalha: 0, irrita: 0, raiva: 0, picoRaiva: 0, calmaria: 0, reclamou: 0, estrago: 0, fala: 7, cortou: false, humor: 0, conversas: 0, alcool: false };
    soltos.colisor = { x: 0, y: 1.28, z: 0, capa: false };
    estado = 'corte'; etapa = 'cortar';
    orbita.ang = 0; orbita.el = .28; orbita.d = .68;
    const pedido = sorteiaPedido(cli.pf, fios, jogo.treino, jogo.recentes);
    if (Math.random() < .3 && pedido.corte.f([0, 1, 0], 999) > 25) {
      const onda = cli.cabelo.onda[0] > .3;
      pedido.extra = sorteia([onda ? 'alisar' : 'cachear', 'platinar', 'modelar']);
    }
    montaPedido(pedido);
    jogo.recentes = [pedido.corte.id, ...jogo.recentes].slice(0, 60);
    jogo.treino = null; salva();
    aviso('Capas e golas: na primeira gaveta ou no rolo de papel da bancada', 4);
    const deve = jogo.fiado[cli.pf.nome];
    if (deve && Math.random() < .7) {
      const pago = Math.round(deve * 1.2); jogo.dinheiro += pago; delete jogo.fiado[cli.pf.nome]; salva(); som.moeda();
      aviso(`${cli.pf.nome} acertou o fiado: R$ ${pago} (com juros)`, 4);
    }
    trocaFerramenta('tesoura');
  });
}

// ---------- falas e conversa ----------
let tempoBalao = 0, escolhas = null;
const ditas = [];
function sorteiaFala(lista) {
  const novas = lista.filter(f => !ditas.includes(f)), f = sorteia(novas.length ? novas : lista);
  ditas.push(f); if (ditas.length > 500) ditas.shift();
  return f;
}
// quem: cliente que fala (se não for o da cadeira)
function balao(html, bravo, quem) {
  const cli = quem || atual?.cli;
  const limpo = html.replace(/<[^>]+>/g, '');
  const bl = $('#balao');
  bl.innerHTML = `<small>${cli?.pf.nome || ''}${quem ? ' · no banco' : ''}</small>${html}`; bl.className = bravo ? 'bravo' : ''; bl.style.display = 'block';
  tempoBalao = Math.max(4.5, limpo.length * .075);
  cli?.fala(Math.min(2.6, limpo.length * .045));
  if (cli && dizer(limpo, cli.pf, quem ? 0 : atual?.raiva, () => { cli.fala(0); tempoBalao = Math.min(tempoBalao, 1.6); })) cli.fala(limpo.length * .09);
  else som.fala(!cli?.pf.mulher);
}
let tPapo = 4, toque = null;
// quem espera também puxa assunto
function papoDoBanco(dt) {
  if (!['livre', 'corte', 'bancada'].includes(estado)) return;
  if ((tPapo -= dt) > 0 || tempoBalao > 0 || escolhas || falando() || !fila.length) return;
  tPapo = 2.5 + Math.random() * 5;
  balao(sorteiaFala(ESPERA), false, sorteia(fila).cli);
}
function pergunta(texto, ops) {
  balao(texto); tempoBalao = 30;
  escolhas = ops;
  $('#escolhas').innerHTML = '';
  ops.forEach((op, i) => { const b = document.createElement('button'); b.innerHTML = `<kbd>${i + 1}</kbd> ${op[0]}`; b.onclick = () => responde(i); $('#escolhas').appendChild(b); });
  $('#escolhas').style.display = 'flex';
}
function responde(i) {
  if (!escolhas) return;
  const [, volta, humor] = escolhas[i];
  fechaEscolhas();
  atual.humor += humor; atual.cli.humor(humor); mexeRaiva(humor < 0 ? 18 : humor > 0 ? -12 : 0); balao(volta, humor < 0);
}
function fechaEscolhas() { escolhas = null; $('#escolhas').style.display = 'none'; }

// ---------- irritação ----------
function mexeRaiva(v) {
  if (!atual) return;
  const antes = atual.raiva;
  atual.raiva = clamp(atual.raiva + v, 0, 100); atual.picoRaiva = Math.max(atual.picoRaiva, atual.raiva);
  if (antes < 50 && atual.raiva >= 50) atual.cli.humor(-1);
  if (antes >= 30 && atual.raiva < 30) atual.cli.humor(atual.humor > 0 ? 1 : 0);
  if (atual.raiva >= 100 && !atual.furioso) { atual.furioso = true; atual.humor -= 4; balao(sorteiaFala(NERVOSO), true); som.ruim(); }
}
// a ferramenta encostada num ponto da cabeça
function irrita(local, dt) {
  const reg = regiao(local), q = quantoIrrita(reg, ferr) * (tipo().irrita ?? 1);
  if (!q) return;
  atual.calmaria = 0; atual.onde = `${reg} · ${NOMES[ferr].toLowerCase()}`;
  mexeRaiva(q * dt);
  const agora = performance.now();
  if (atual.raiva > 18 && agora - atual.reclamou > 3600) {
    atual.reclamou = agora;
    balao(sorteiaFala(atual.raiva > 72 && Math.random() < .5 ? NERVOSO : IRRITADO[reg]), true);
  }
}
function barraRaiva(dt) {
  const el = $('#raiva'), mostra = atual && ['corte', 'bancada', 'capas'].includes(estado);
  el.style.display = mostra ? 'block' : 'none';
  if (!mostra) return;
  atual.calmaria += dt;
  if (atual.calmaria > 1.5) { mexeRaiva(-1.6 * dt); if (atual.calmaria > 4) atual.onde = ''; }
  const r = atual.raiva;
  el.querySelector('b').textContent = nivel(r);
  el.querySelector('span').textContent = atual.onde || '';
  const i = el.querySelector('i'); i.style.width = `${r}%`; i.style.background = `hsl(${Math.max(0, 110 - r * 1.3)} 80% 48%)`;
}

// ---------- mira ----------
const raio = new THREE.Raycaster(), ndc = new THREE.Vector2();
function miraEm(x, y) { ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); raio.setFromCamera(ndc, camera); }
function miraCabeca(x, y) {
  if (!atual) return null;
  miraEm(x, y);
  const o = raio.ray.origin, d = raio.ray.direction, c = cabecaPos();
  const t = c.clone().sub(o).dot(d), perto = o.clone().addScaledVector(d, t), dist = perto.distanceTo(c);
  if (dist > R + .09) return null;
  const rr = R + .008;
  const ponto = dist < rr ? o.clone().addScaledVector(d, t - Math.sqrt(rr * rr - dist * dist)) : c.clone().add(perto.sub(c).setLength(rr));
  const local = atual.cli.cabeca.worldToLocal(ponto.clone()).normalize();
  return { ponto, local, dist: ponto.distanceTo(o) };
}
const chao = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), new THREE.MeshBasicMaterial({ visible: false }));
chao.rotation.x = -Math.PI / 2; chao.position.set(0, 0, .9); chao.updateMatrixWorld();
function miraMundo(x, y) {
  miraEm(x, y);
  const obj = [chao];
  if (atual) obj.push(atual.cli.bola, atual.cli.tronco, ...atual.cli.capa.visible ? atual.cli.capa.children : []);
  const h = raio.intersectObjects(obj, false)[0];
  return h ? h.point : null;
}

// ---------- gotas ----------
const NG = 400;
const gotas = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: '#cfeeff', size: .004, transparent: true, opacity: .75 }));
const gp = new Float32Array(NG * 3).fill(-9), gv = new Float32Array(NG * 3), gt = new Float32Array(NG);
gotas.geometry.setAttribute('position', new THREE.BufferAttribute(gp, 3)); gotas.frustumCulled = false; cena.add(gotas);
let gi = 0;
function borrifa(de, para, n, cor) {
  gotas.material.color.set(cor);
  const d = para.clone().sub(de), L = d.length(); d.normalize();
  for (let k = 0; k < n; k++) {
    const i = gi = (gi + 1) % NG;
    gp.set([de.x, de.y, de.z], i * 3);
    gv[i * 3] = (d.x + (Math.random() - .5) * .45) * .012; gv[i * 3 + 1] = (d.y + (Math.random() - .5) * .45) * .012; gv[i * 3 + 2] = (d.z + (Math.random() - .5) * .45) * .012;
    gt[i] = L / .012;
  }
}
function passoGotas() {
  for (let i = 0; i < NG; i++) {
    if (gt[i] <= 0) continue;
    gt[i]--; gp[i * 3] += gv[i * 3]; gp[i * 3 + 1] += gv[i * 3 + 1]; gp[i * 3 + 2] += gv[i * 3 + 2];
    if (gt[i] <= 0) gp[i * 3 + 1] = -9;
  }
  gotas.geometry.attributes.position.needsUpdate = true;
}

// ---------- uso das ferramentas ----------
let relogioUso = 0, ultimoHit = null, couroSujo = false, usando = false, rodada = 0, ardeu = false, couroT = 0, guiaT = 0;
function paraUso() { usando = false; ultimoHit = null; motor('maquina', false); motor('acabamento', false); motor('secador', false); }
function noPincel(u, a, fn) {
  const h = atual.cli.cabelo, cs = Math.cos(a);
  for (let i = 0; i < h.N; i++) { const i3 = i * 3; if (h.nor[i3] * u.x + h.nor[i3 + 1] * u.y + h.nor[i3 + 2] * u.z > cs) fn(i, h); }
}
function raspa(hit, ang, mm, chance) {
  const h = atual.cli.cabelo, vel = V(), mat = atual.cli.cabeca.matrixWorld;
  const de = ultimoHit ? ultimoHit.local : hit.local;
  const passo_ = LINHA[ferr] ? LINHA[ferr][1] / R * 1.3 : ang * .7;
  const passos = clamp(Math.ceil(de.angleTo(hit.local) / passo_), 1, 16);
  let n = 0;
  for (let p = 1; p <= passos; p++) {
    const u = de.clone().lerp(hit.local, p / passos).normalize();
    noMarca(u, i => {
      if (h.len[i] <= mm / 1000 || Math.random() > chance) return;
      const salto = .0025 + Math.random() * .003;
      vel.set(-u.x * salto, u.y * salto + .0014, -u.z * salto);
      if (h.cortar(i, mm / 1000, soltos, mat, vel)) n++;
    }, ang);
  }
  if (n) { couroSujo = true; atual.cortou = true; cortados += n; }
  return n;
}
const vp = new THREE.Matrix4();
function tesourada(x, y, hit, parte) {
  const cli = atual.cli, h = cli.cabelo, mat = cli.cabeca.matrixWorld;
  vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mat);
  const e = vp.elements, W = innerWidth / 2, H = innerHeight / 2;
  const camLocal = cli.cabeca.worldToLocal(camera.position.clone()).normalize();
  const limite = (hit ? hit.dist : camera.position.distanceTo(cabecaPos())) + .06;
  // a lâmina na tela: um segmento de reta
  const meia = LINHA[ferr][0] * H / (Math.tan(camera.fov * Math.PI / 360) * camera.position.distanceTo(cabecaPos()) || 1);
  const lx = Math.cos(giro) * meia, ly = -Math.sin(giro) * meia, x0 = x - lx, y0 = y - ly, rx = lx * 2, ry = ly * 2, folga = 4;
  const aPonto = (px, py, ax, ay, dx, dy) => { const k = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return [Math.hypot(ax + dx * k - px, ay + dy * k - py), k]; };
  const sx = new Float32Array(P), sy = new Float32Array(P), sw = new Float32Array(P);
  let n = 0; rodada++;
  for (let i = 0; i < h.N; i++) {
    if (h.len[i] < .002) continue;
    if (parte < 1 && ((i * 7 + rodada) % 10) >= parte * 10) continue;
    const frente = h.nor[i * 3] * camLocal.x + h.nor[i * 3 + 1] * camLocal.y + h.nor[i * 3 + 2] * camLocal.z;
    if (frente < -.45 || (frente < -.1 && h.len[i] < .04)) continue;
    const o = i * P * 3, c = h.cur;
    for (let j = 0; j < P; j++) {
      const px = c[o + j * 3], py = c[o + j * 3 + 1], pz = c[o + j * 3 + 2];
      const w = e[3] * px + e[7] * py + e[11] * pz + e[15];
      sw[j] = w;
      sx[j] = ((e[0] * px + e[4] * py + e[8] * pz + e[12]) / w + 1) * W;
      sy[j] = (1 - (e[1] * px + e[5] * py + e[9] * pz + e[13]) / w) * H;
    }
    for (let j = 1; j < P; j++) {
      if (sw[j] > limite) continue;
      const ax = sx[j - 1], ay = sy[j - 1], dx = sx[j] - ax, dy = sy[j] - ay;
      const den = dx * ry - dy * rx;
      let t = den ? ((x0 - ax) * ry - (y0 - ay) * rx) / den : -1;
      const s2 = den ? ((x0 - ax) * dy - (y0 - ay) * dx) / den : -1;
      let pega = t >= 0 && t <= 1 && s2 >= 0 && s2 <= 1;
      if (!pega) {   // fio quase paralelo à lâmina: vale se encostar
        for (const [px, py] of [[x0, y0], [x, y], [x0 + rx, y0 + ry]]) { const [d, k] = aPonto(px, py, ax, ay, dx, dy); if (d < folga) { pega = true; t = k; break; } }
      }
      if (pega) {
        if (h.cortar(i, Math.max((j - 1 + t) * h.len[i] / (P - 1), limiteTesoura(i)), soltos, mat)) n++;
        break;
      }
    }
  }
  if (n) { couroSujo = true; atual.cortou = true; cortados += n; }
  return n;
}

let cortados = 0, carga = 0, somTufo = 0;

// tesoura entre os dedos: os dedos seguram a mecha e a lâmina nunca passa da medida escolhida
const dedos = { on: false, mm: 45 };
const comTesoura = () => ferr === 'tesoura' || ferr === 'desbaste' || (ferr === 'navalha' && tipo().desbaste);
function mudaDedos(d) { if (comMedidor()) medidorNoPedido = false; else if (!dedos.on) alternaDedos(); dedos.mm = clamp(dedos.mm + d, 3, 230); som.ui(); hud(); }
// os dedos ocupam a outra mão inteira: o que estiver nela é guardado
function alternaDedos() {
  dedos.on = !dedos.on; som.clique();
  const guardei = dedos.on && esq ? `Guardou ${NOMES[esq]}. ` : '';
  if (guardei) { esq = null; montaEsq(); atualizaBancada(); }
  aviso(dedos.on ? `${guardei}Entre os dedos: não corta menos que ${dedos.mm} mm` : 'Tesoura solta', 3); hud();
}
// medidor na outra mão: a tesoura para no comprimento pedido (ou na medida escolhida)
let medidorNoPedido = true;
const comMedidor = () => esq === 'medidor' && comTesoura();
const limiteTesoura = i => Math.max(.0012, comMedidor() ? (medidorNoPedido ? atual.alvo[i] : dedos.mm / 1000) : dedos.on ? dedos.mm / 1000 : 0);
function pegaMedidor() {
  if (esq === 'medidor') { if (medidorNoPedido) return guardaEsq(); medidorNoPedido = true; som.ui(); return hud(); }
  dedos.on = false; medidorNoPedido = true; esq = 'medidor'; montaEsq(); som.clique(); atualizaBancada();
  aviso('Medidor na outra mão: a tesoura para no comprimento pedido', 3); hud();
}
function mostraDedos() {
  const el = $('#dedos'), ve = estado === 'corte' && comTesoura();
  el.style.display = ve ? 'flex' : 'none';
  $('#dica').style.bottom = ve ? (innerWidth < 700 ? '265px' : '205px') : '';
  if (!ve) return;
  el.querySelector('.liga').classList.toggle('on', dedos.on);
  el.querySelector('.medidor').classList.toggle('on', esq === 'medidor');
  el.querySelector('b').textContent = comMedidor() && medidorNoPedido ? 'pedido' : `${dedos.mm} mm`;
}
function retorno(dt) {
  somTufo -= dt;
  carga += ((cortados > 0 ? Math.min(1, cortados / 60) : 0) - carga) * Math.min(1, dt * 14);
  if (cortados > 0 && somTufo <= 0) { somTufo = .055; som.tufo(cortados, ferr === 'maquina'); }
  cargaMotor(ferr, carga);
  cortados = 0;
}

// ---------- marcação: onde cada item vai agir ----------
// linha: [meio comprimento, meia largura] em metros; círculo: raio
const LINHA_BASE = { maquina: [.023, .006], acabamento: [.011, .0028], tesoura: [.022, .0022], desbaste: [.022, .0022], navalha: [.019, .0032], pente: [.031, .007], chapinha: [.022, .006], babyliss: [.02, .007], escova: [.027, .012] };
const LINHA = structuredClone(LINHA_BASE);
const CIRCULO = { spray: .062, alcool: .062, secador: .062, tonico: .026, gel: .021, tinta: .022, pomada: .022, esponja: .026, descolorante: .021, presilha: .039, medidor: .016, espuma: .02, locao: .032, talco: .045, espanador: .05, toalha: .062, espelhoMao: .014, cafe: .014 };
const ATRAVESSADA = ['maquina', 'acabamento', 'pente'];   // a lâmina fica de través no cabo
let giro = 0;                                             // ângulo da linha na tela (tecla Q)

const NM = 40;
const geoFaixa = new THREE.BufferGeometry(), geoBorda = new THREE.BufferGeometry();
geoFaixa.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NM + 1) * 2 * 3), 3));
geoBorda.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NM * 3), 3));
geoFaixa.setIndex(Array.from({ length: NM }, (_, i) => { const k = i * 2; return [k, k + 1, k + 2, k + 1, k + 3, k + 2]; }).flat());
const faixa = new THREE.Mesh(geoFaixa, new THREE.MeshBasicMaterial({ color: '#ffd54a', transparent: true, opacity: .3, depthTest: false, side: THREE.DoubleSide }));
const borda = new THREE.LineLoop(geoBorda, new THREE.LineBasicMaterial({ color: '#fff3c4', transparent: true, opacity: .95, depthTest: false }));
const marca = new THREE.Group(); marca.add(faixa, borda); marca.visible = false; cena.add(marca);
for (const o of [faixa, borda]) { o.renderOrder = 8; o.frustumCulled = false; }

const camLado = () => V().setFromMatrixColumn(camera.matrixWorld, 0), camCima = () => V().setFromMatrixColumn(camera.matrixWorld, 1);
const direcaoLinha = () => camLado().multiplyScalar(Math.cos(giro)).addScaledVector(camCima(), Math.sin(giro));
// eixos da linha sobre a cabeça, no espaço dela: t ao longo, w de través
function eixos(u) {
  const q = atual.cli.cabeca.getWorldQuaternion(new THREE.Quaternion()).invert();
  const t = direcaoLinha().applyQuaternion(q);
  t.addScaledVector(u, -t.dot(u)).normalize();
  return [t, V().crossVectors(u, t).normalize()];
}
function desenhaMarca(hit, p) {
  const linha = LINHA[ferr], r = CIRCULO[ferr];
  if (!linha && !r) return;
  let ponto;   // (a ao longo, b de través) em metros -> ponto no mundo
  if (hit) {
    const u = hit.local, [t, w] = eixos(u);
    ponto = (a, b) => { const n = u.clone().multiplyScalar(R).addScaledVector(t, a).addScaledVector(w, b).normalize(); return atual.cli.cabeca.localToWorld(naPele([n.x, n.y, n.z], R, .004, atual.cli.tab)); };
  } else {
    const t = direcaoLinha(), w = V().crossVectors(t, camera.getWorldDirection(V())).normalize();
    ponto = (a, b) => p.clone().addScaledVector(t, a).addScaledVector(w, b);
  }
  const f = geoFaixa.attributes.position, c = geoBorda.attributes.position;
  // contorno: retângulo para as linhas, roda para o resto (os círculos são vazados)
  for (let i = 0; i <= NM; i++) {
    let dentro, fora;
    if (linha) { const a = (i / NM * 2 - 1) * linha[0]; dentro = ponto(a, -linha[1]); fora = ponto(a, linha[1]); }
    else { const g = i / NM * Math.PI * 2, x = Math.cos(g), y = Math.sin(g); dentro = ponto(x * r * .84, y * r * .84); fora = ponto(x * r, y * r); }
    f.setXYZ(i * 2, dentro.x, dentro.y, dentro.z); f.setXYZ(i * 2 + 1, fora.x, fora.y, fora.z);
  }
  for (let i = 0; i < NM; i++) {
    let v;
    if (linha) { const m = NM / 2, a = (i < m ? i / (m - 1) * 2 - 1 : 1 - (i - m) / (m - 1) * 2) * linha[0]; v = ponto(a, i < m ? -linha[1] : linha[1]); }
    else { const g = i / NM * Math.PI * 2; v = ponto(Math.cos(g) * r, Math.sin(g) * r); }
    c.setXYZ(i, v.x, v.y, v.z);
  }
  f.needsUpdate = c.needsUpdate = true;
  faixa.material.opacity = usando ? .55 : .3;
  marca.visible = true;
}
// fios debaixo da marca: em linha ou em círculo
function noMarca(u, fn, angulo) {
  const linha = LINHA[ferr];
  if (!linha) return noPincel(u, angulo, fn);
  const h = atual.cli.cabelo, [t, w] = eixos(u), perto = Math.cos(.6);
  for (let i = 0; i < h.N; i++) {
    const x = h.nor[i * 3], y = h.nor[i * 3 + 1], z = h.nor[i * 3 + 2];
    if (x * u.x + y * u.y + z * u.z < perto) continue;
    if (Math.abs(x * t.x + y * t.y + z * t.z) * R <= linha[0] && Math.abs(x * w.x + y * w.y + z * w.z) * R <= linha[1]) fn(i, h);
  }
}
function giraLinha() {
  giro = (giro + Math.PI / 4) % Math.PI;
  aviso(`Lâmina ${['deitada', 'inclinada para a direita', 'em pé', 'inclinada para a esquerda'][Math.round(giro / (Math.PI / 4)) % 4]}`, 1.5);
}

// distância da mão até a ponta da lâmina de cada ferramenta
const PONTA = { tesoura: .082, desbaste: .082, navalha: .08, maquina: .072, acabamento: .056, pente: .03, chapinha: .07, babyliss: .075, esponja: .025, pomada: .02, descolorante: .06, escova: .06 };

function usa(dt) {
  if (estado !== 'corte' || !usando) return;
  const hit = miraCabeca(mouse.x, mouse.y);
  const cli = atual.cli, h = cli.cabelo;
  if (hit) irrita(hit.local, dt);
  relogioUso -= dt;
  if (ferr === 'tesoura' || ferr === 'desbaste') {
    if (relogioUso <= 0) { relogioUso = .11; som.tesoura(); tesourada(mouse.x, mouse.y, hit, ferr === 'desbaste' ? tipo().parte || .3 : 1); }
  } else if (ferr === 'maquina' || ferr === 'acabamento') {
    motor(ferr, true);
    if (hit && ferr === 'maquina' && PENTES[pente].orelha) raspaOrelha(hit, PENTES[pente].orelha);
    else if (hit) raspa(hit, ferr === 'maquina' ? .2 : .05, ferr === 'maquina' ? PENTES[pente].mm : .5, ferr === 'maquina' ? .85 : 1);
  } else if (ferr === 'navalha' && tipo().desbaste) {
    if (relogioUso <= 0) { relogioUso = .14; if (tesourada(mouse.x, mouse.y, hit, .22)) som.navalha(); }
  } else if (ferr === 'navalha') {
    if (hit) {
      const eletrica = !!tipo().mm;
      const rosto = hit.local.z > .05 && hit.local.y < -.25;
      const macio = eletrica || !rosto || atual.amaciou || temEspuma(hit.local, .18);
      const n = raspa(hit, .1, tipo().mm || 0, (macio ? .9 : .35) * (tipo().p || 1));
      if (rosto && !eletrica) tiraEspuma(hit.local);
      if (eletrica) motor('acabamento', true);
      if (!eletrica && n && relogioUso <= 0) { relogioUso = .12; som.navalha(); }
      if (n && !macio && (atual.irrita += dt) > .5 && !atual.irritado) { mexeRaiva(12); atual.irritado = true; atual.locao = false; atual.cli.humor(-1); balao('Ai! Raspar a seco arde! Passa espuma ou toalha quente.', true); }
    }
  } else if (ferr === 'pente') {
    if (hit && ultimoHit) {
      const t = hit.local.clone().sub(ultimoHit.local);
      if (t.lengthSq() > 1e-6) {
        t.normalize();
        if (relogioUso <= 0) { relogioUso = .16; som.pente(); }
        noMarca(hit.local, i => {
          const i3 = i * 3, n = [h.nor[i3], h.nor[i3 + 1], h.nor[i3 + 2]];
          const k = t.x * n[0] + t.y * n[1] + t.z * n[2];
          const f = .35 * (tipo().forca || 1), gx = h.groom[i3] * (1 - f) + (t.x - n[0] * k) * f, gy = h.groom[i3 + 1] * (1 - f) + (t.y - n[1] * k) * f, gz = h.groom[i3 + 2] * (1 - f) + (t.z - n[2] * k) * f;
          if (tipo().forca) h.lift[i] = Math.min(.8, h.lift[i] + dt * 1.2);
          const m = Math.hypot(gx, gy, gz) || 1;
          h.groom[i3] = gx / m; h.groom[i3 + 1] = gy / m; h.groom[i3 + 2] = gz / m;
          h.mudouForma(i);
        });
      }
    }
  } else if (ferr === 'spray' || ferr === 'alcool') {
    if (relogioUso <= 0) {
      relogioUso = .2; som.spray();
      const alvo = hit ? hit.ponto : miraMundo(mouse.x, mouse.y);
      if (alvo) borrifa(maoDir.position, alvo, 45, ferr === 'spray' ? '#cfeeff' : '#ffffff');
      if (ferr === 'spray' && hit) noPincel(hit.local, .5, i => { h.molhado[i] = Math.min(1, h.molhado[i] + .34); h.gel[i] = 0; h.pinta(i); h.mudouForma(i); });
      if (ferr === 'alcool' && alvo) {
        tiraSoltos(alvo, .08, .5);
        if (hit) { atual.alcool = true; if (!ardeu) { ardeu = true; balao('Ssss… arde, mas é cheiroso!'); } }
      }
    }
  } else if (FORMA[ferr]) {
    if (hit) {
      noMarca(hit.local, i => { if (h.grupo[i] === 0) FORMA[ferr].faz(h, i, dt); }, FORMA[ferr].raio);
      if (relogioUso <= 0) { relogioUso = .18; ferr === 'descolorante' || ferr === 'pomada' ? som.pente() : ferr === 'escova' || ferr === 'esponja' ? som.pente() : som.spray(); }
    }
  } else if (ferr === 'espuma') {
    if (hit) { ensaboa(hit.local); if (relogioUso <= 0) { relogioUso = .2; som.pente(); } }
  } else if (ferr === 'locao' || ferr === 'talco') {
    if (relogioUso <= 0) {
      relogioUso = .2; som.spray();
      const alvo = hit ? hit.ponto : miraMundo(mouse.x, mouse.y);
      if (alvo) {
        borrifa(maoDir.position, alvo, 40, ferr === 'talco' ? '#ffffff' : '#9fe0e8');
        if (ferr === 'talco') tiraSoltos(alvo, .075, .7);
        else if (hit && !atual.locao) { atual.locao = true; mexeRaiva(-25); balao(atual.irritado ? 'Ufa, parou de arder.' : 'Cheiro bom danado!'); }
      }
    }
  } else if (ferr === 'secador') {
    motor('secador', true);
    const alvo = hit ? hit.ponto : miraMundo(mouse.x, mouse.y);
    const d = raio.ray.direction;
    if (hit) {
      const dl = cli.cabeca.worldToLocal(cli.cabeca.getWorldPosition(V()).add(d));
      noPincel(hit.local, .5 * (tipo().raio || 1), i => {
        h.sopra(i, dl.x * .0016, dl.y * .0016 + .0004, dl.z * .0016);
        if (h.molhado[i] > 0) { h.molhado[i] = Math.max(0, h.molhado[i] - dt * .8); h.pinta(i); h.forma(i); }
      });
    }
    if (alvo) soltos.empurraPerto(alvo, .1, d.x * .009, .006, d.z * .009);
  } else if (ferr === 'espanador') {
    const alvo = miraMundo(mouse.x, mouse.y);
    if (alvo) {
      const fora = alvo.clone().sub(V(0, alvo.y, 0)).setLength(.008);
      if (soltos.empurraPerto(alvo, .055, fora.x, .002, fora.z) && relogioUso <= 0) { relogioUso = .15; som.pente(); }
    }
  } else if (ferr === 'gel') {
    if (hit) noPincel(hit.local, .16, i => { if (!h.gel[i]) { h.gel[i] = 1; h.lift[i] = Math.max(h.lift[i], .78); h.molhado[i] = .25; h.pinta(i); h.mudouForma(i); } });
  } else if (ferr === 'tinta') {
    const c = new THREE.Color(TINTAS[corTinta]);
    if (hit) noPincel(hit.local, .17, i => { if (h.grupo[i] !== 1) pintaFio(h, i, c, tipo().id || 'todo'); });
  } else if (ferr === 'tonico') {
    if (hit) { noPincel(hit.local, .2, i => h.crescer(i, dt * .05)); couroSujo = true; }
  }
  ultimoHit = hit;
}

// ---------- capas e golas ----------
function abreCapas() {
  if (estado !== 'corte') return;
  paraUso(); estado = 'capas'; mostraCapas(); $('#capas').style.display = 'flex'; hud();
}
function fechaCapas() { if (estado !== 'capas') return; estado = 'corte'; $('#capas').style.display = 'none'; hud(); }
function mostraCapas() {
  const c = atual.cli;
  const botao = (pai, html, on, fazer) => { const b = document.createElement('button'); b.innerHTML = html; b.className = on ? 'on' : ''; b.onclick = () => { fazer(); som.abre(); mostraCapas(); }; $(pai).appendChild(b); return b; };
  $('#listaCapas').innerHTML = ''; $('#listaGolas').innerHTML = '';
  for (const k of CAPAS) botao('#listaCapas', `<img src="${estampa(k.id).toDataURL()}" alt="">${k.nome}${k.id === c.pf.gosto ? ' ★' : ''}`, c.capa.visible && c.capaId === k.id, () => vestir(k.id)).className += ' cartao';
  botao('#listaCapas', 'Sem capa', !c.capa.visible, () => vestir(null)).className += ' cartao';
  for (const k of GOLAS) botao('#listaGolas', k.nome, c.golaId === k.id, () => c.vestirGola(k.id));
  botao('#listaGolas', 'Sem gola', !c.golaId, () => c.vestirGola(null));
}
function vestir(id) {
  const c = atual.cli;
  if (id) { c.vestirCapa(id); soltos.colisor.capa = true; soltos.acordaRoupa(); balao(id === c.pf.gosto ? 'Essa capa é a minha preferida!' : 'Agora sim, protegido.'); }
  else { c.capa.visible = false; c.cabelo.usaCapa(false); balao('Tirou a capa? Vai coçar tudo…'); }
  soltos.colisor.capa = !!id;
}

// ---------- finalização: cada ferramenta muda o fio de um jeito ----------
const chega = (v, alvo, k) => v + (alvo - v) * k;
const PLATINA = [.82, .72, .46];
const FORMA = {
  chapinha: { raio: .19, faz(h, i) { h.onda[i] = chega(h.onda[i], 0, .2); h.gravidade[i] = chega(h.gravidade[i], 1.2, .2); h.lift[i] = chega(h.lift[i], .08, .15); h.mudouForma(i); } },
  babyliss: { raio: .17, faz(h, i) { h.onda[i] = chega(h.onda[i], 1.1, .14); h.freq[i] = chega(h.freq[i], 2.2, .2); h.gravidade[i] = chega(h.gravidade[i], .4, .14); h.mudouForma(i); } },
  esponja: { raio: .2, faz(h, i) { h.onda[i] = chega(h.onda[i], .9, .2); h.freq[i] = chega(h.freq[i], 3.1, .25); h.gravidade[i] = chega(h.gravidade[i], .05, .2); h.lift[i] = chega(h.lift[i], .8, .1); h.mudouForma(i); } },
  pomada: { raio: .17, faz(h, i) { h.lift[i] = chega(h.lift[i], .5, .2); h.gravidade[i] = chega(h.gravidade[i], .22, .2); h.pomada ||= new Uint8Array(h.N); h.pomada[i] = 1; h.mudouForma(i); } },
  escova: { raio: .23, faz(h, i) { h.lift[i] = Math.min(.75, h.lift[i] + .025); h.onda[i] *= .985; h.mudouForma(i); } },
  descolorante: { raio: .16, faz(h, i) { for (let k = 0; k < 3; k++) for (const v of [h.tinta, h.tintaP]) v[i * 3 + k] = chega(v[i * 3 + k], PLATINA[k], .09); h.pinta(i); } },
};
// quanto do cabelo que sobrou recebeu o acabamento pedido
function fezExtra(h, tipo) {
  let n = 0, ok = 0;
  for (let i = 0; i < h.N; i++) {
    if (h.grupo[i] !== 0 || h.len[i] < .012) continue;
    n++;
    if (tipo === 'alisar' ? h.onda[i] < .22 : tipo === 'cachear' ? h.onda[i] > .6 : tipo === 'platinar' ? h.tinta[i * 3] > .5 && h.tinta[i * 3 + 1] > .4 : h.pomada?.[i]) ok++;
  }
  return n ? ok / n : 1;
}

// ---------- itens de um clique ----------
const CLIQUE = ['presilha', 'toalha', 'espelhoMao', 'cafe'];
function prendeFios() {
  const h = atual.cli.cabelo;
  h.preso.fill(0);
  for (const p of atual.presilhas) noPincel(p.u, .3, i => { if (h.grupo[i] === 0) h.preso[i] = 1; });
}
function tiraPresilhas() {
  for (const p of atual.presilhas) p.modelo.removeFromParent();
  atual.presilhas = []; prendeFios();
}
function toalhaQuente(liga) {
  atual.tToalha = liga ? 7 : 0;
  if (atual.panoRosto) { atual.panoRosto.removeFromParent(); atual.panoRosto.geometry.dispose(); atual.panoRosto = null; }
  if (liga) { atual.panoRosto = toalhaNoRosto(R); atual.cli.cabeca.add(atual.panoRosto); }
}
function acaoUnica(hit) {
  if (ferr === 'presilha') {
    if (!hit) return;
    const u = hit.local.clone(), velha = atual.presilhas.findIndex(p => p.u.angleTo(u) < .22);
    if (velha >= 0) { atual.presilhas[velha].modelo.removeFromParent(); atual.presilhas.splice(velha, 1); }
    else {
      const modelo = itemExtra('presilha').children[1];
      modelo.position.copy(naPele([u.x, u.y, u.z], R, .016, atual.cli.tab)); modelo.quaternion.setFromUnitVectors(V(0, 1, 0), u); modelo.scale.setScalar(1.25);
      atual.cli.cabeca.add(modelo); atual.presilhas.push({ u, modelo });
    }
    prendeFios(); som.clique();
  } else if (ferr === 'toalha') {
    som.abre(); toalhaQuente(!atual.tToalha);
    if (atual.tToalha) { if (!atual.amaciou) { atual.amaciou = true; atual.humor++; } mexeRaiva(-30); balao('Ahh… que toalha quentinha!'); }
  } else if (ferr === 'espelhoMao') {
    if (atual.viu) return balao('Já vi, já vi.');
    if (!atual.cortou) return balao('Ver o quê? Você ainda nem cortou.');
    atual.viu = true; som.ui();
    const bom = avaliar(atual.cli.cabelo, atual.alvo).nota >= 70;
    if (bom) atual.humor++;
    mexeRaiva(bom ? -10 : 10);
    balao(bom ? 'Opa, a nuca tá ficando boa!' : 'Hmm… atrás ainda não tá do jeito que eu pedi.');
  } else if (ferr === 'cafe') {
    if (atual.cafe) return balao('Mais café eu não durmo hoje.');
    atual.cafe = true; mexeRaiva(-35); atual.humor++; atual.cli.humor(1); som.ui(); balao('Cafezinho! Isso é que é atendimento.');
  }
}

// ---------- espuma ----------
const NE = 700, bolha = new THREE.SphereGeometry(.0055, 8, 6), matEspuma = new THREE.MeshStandardMaterial({ color: '#fbfaf6', roughness: .9 });
const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion();
function ensaboa(u) {
  let e = atual.espuma;
  if (!e) {
    const malha = new THREE.InstancedMesh(bolha, matEspuma, NE); malha.count = 0; malha.frustumCulled = false;
    atual.cli.cabeca.add(malha); e = atual.espuma = { malha, pts: [] };
  }
  for (let k = 0; k < 6 && e.pts.length < NE; k++) {
    const n = V(u.x + (Math.random() - .5) * .2, u.y + (Math.random() - .5) * .2, u.z + (Math.random() - .5) * .2).normalize();
    // só na área da barba, sem cobrir a boca
    if (n.y > -.2 || n.z < .05 || (Math.abs(n.x) < .2 && n.y > -.56 && n.y < -.38) || e.pts.some(p => p.distanceToSquared(n) < .002)) continue;
    e.pts.push(n);
  }
  desenhaEspuma();
}
function desenhaEspuma() {
  const e = atual.espuma;
  e.pts.forEach((n, i) => { const s = .8 + (i % 5) * .12; e.malha.setMatrixAt(i, m4.compose(naPele([n.x, n.y, n.z], R, .002, atual.cli.tab), q0, V(s, s, s))); });
  e.malha.count = e.pts.length; e.malha.instanceMatrix.needsUpdate = true;
}
const temEspuma = (u, ang) => !!atual.espuma && atual.espuma.pts.some(p => p.angleTo(u) < ang);
function tiraEspuma(u) {
  if (!atual.espuma) return;
  const antes = atual.espuma.pts.length;
  atual.espuma.pts = atual.espuma.pts.filter(p => p.angleTo(u) > .14);
  if (atual.espuma.pts.length !== antes) desenhaEspuma();
}
function tiraSoltos(alvo, raio, chance) {
  for (let i = 0; i < soltos.max; i++) if (soltos.estado[i]) { const k = i * 15 + 6; if (Math.hypot(soltos.c[k] - alvo.x, soltos.c[k + 1] - alvo.y, soltos.c[k + 2] - alvo.z) < raio && Math.random() < chance) soltos.remove(i); }
}

// ---------- medidor ----------
function medida() {
  const hit = mouse.dentro && miraCabeca(mouse.x, mouse.y);
  if (!hit) return 'Passe o medidor na cabeça';
  const h = atual.cli.cabelo; let n = 0, tem = 0, quer = 0;
  noPincel(hit.local, .12, i => { if (h.grupo[i] !== 1) { n++; tem += h.len[i]; quer += atual.alvo[i]; } });
  if (!n) return 'Sem fios aqui';
  tem = tem / n * 1000; quer = quer / n * 1000;
  const d = tem - quer;
  return `Aqui: ${tem.toFixed(0)} mm · pedido: ${quer.toFixed(0)} mm · ${Math.abs(d) <= Math.max(3, quer * .25) ? 'no ponto' : d > 0 ? `tirar ${d.toFixed(0)}` : `passou ${(-d).toFixed(0)}`}`;
}

// ---------- guia de medidas (tecla H) ----------
function pintaGuia() {
  if (!atual) return;
  const h = atual.cli.cabelo;
  if (guia) {
    h.guia ||= new Float32Array(h.N * 3);
    for (let i = 0; i < h.N; i++) {
      const t = atual.alvo[i], tol = Math.max(.003, t * .25), d = h.len[i] - t;
      const c = d > tol ? [.75, .04, .03] : d < -tol ? [.02, .2, .9] : [.03, .5, .07];
      h.guia.set(c, i * 3); h.pinta(i);
    }
  } else if (h.guia) { h.guia = null; for (let i = 0; i < h.N; i++) h.pinta(i); }
}

// ---------- vassoura ----------
const vass = salao.vassoura, pa = salao.pa;
const casaVass = V(-2.78, 0, -1.15);
const vassoura = { na: false, cabeca: V(), antes: V(), dir: V(0, 0, -1), somT: 0, recolhidos: 0 };
function guardaVassoura() {
  vassoura.na = false;
  vass.position.copy(casaVass); vass.rotation.set(-.06, .9, -.07);
}
function pegaVassoura() {
  vassoura.na = true;
  const f = V(-Math.sin(jogador.yaw), 0, -Math.cos(jogador.yaw));
  vassoura.cabeca.copy(jogador.pos).addScaledVector(f, .9).setY(0); vassoura.antes.copy(vassoura.cabeca); vassoura.dir.copy(f);
  som.pente(); aviso('Segure o botão esquerdo e arraste para varrer. Leve o cabelo até a pá.', 4);
}
const pertoDaVassoura = () => Math.hypot(jogador.pos.x - casaVass.x, jogador.pos.z - casaVass.z) < 1.3;
guardaVassoura();
function seguraVassoura(dt) {
  if (modeloMao) modeloMao.visible = false;
  const f = V(-Math.sin(jogador.yaw), 0, -Math.cos(jogador.yaw)), lado = V(-f.z, 0, f.x);
  const alvo = jogador.pos.clone().addScaledVector(f, .95).addScaledVector(lado, .2).setY(.04);
  if (mouse.esq) {
    miraEm(mouse.x, mouse.y);
    const o = raio.ray.origin, d = raio.ray.direction;
    const t = d.y < -.05 ? -o.y / d.y : 3;
    alvo.copy(o).addScaledVector(d, t).setY(0);
    const h = alvo.clone().sub(jogador.pos).setY(0), longe = clamp(h.length(), .35, 1.7);
    h.setLength(longe); alvo.set(jogador.pos.x + h.x, 0, jogador.pos.z + h.z);
  }
  alvo.x = clamp(alvo.x, -2.8, 2.3); alvo.z = clamp(alvo.z, -.98, 3.1);
  vassoura.antes.copy(vassoura.cabeca);
  vassoura.cabeca.lerp(alvo, Math.min(1, dt * 16));
  const passoV = vassoura.cabeca.clone().sub(vassoura.antes).setY(0), dist = passoV.length();
  vassoura.somT -= dt;
  if (dist > .0015) {
    passoV.divideScalar(dist);
    // as cerdas ficam atravessadas; ida e volta usam o mesmo lado
    if (mouse.esq) vassoura.dir.lerp(passoV.clone().multiplyScalar(passoV.dot(vassoura.dir) < 0 ? -1 : 1), .5).normalize();
    if (mouse.esq && vassoura.cabeca.y < .02) {
      let n = 0;
      // em passos curtos, para não pular fios num movimento rápido
      const k = Math.max(1, Math.ceil(dist / .04));
      for (let i = 1; i <= k; i++) {
        const q = vassoura.antes.clone().lerp(vassoura.cabeca, i / k);
        n += soltos.vassourada(q.x, q.z, passoV.x, passoV.z, .21);
      }
      if (vassoura.somT <= 0) { vassoura.somT = .16; if (n) som.tufo(Math.min(160, n), false); else som.pente(); }
      const r = soltos.varrer(pa.position, .2);
      if (r) { vassoura.recolhidos += r; aviso(`${vassoura.recolhidos} fios na pá`, 2); som.clique(); }
    }
  }
  if (!mouse.esq) vassoura.dir.copy(f);
  // cabo: do pé das cerdas até as mãos
  const mao = naTela(.2, -.36, -.6), eixo = mao.clone().sub(vassoura.cabeca);
  const comp = Math.min(1.3, eixo.length()); eixo.normalize();
  const x = V(-vassoura.dir.z, 0, vassoura.dir.x); x.addScaledVector(eixo, -x.dot(eixo)).normalize();
  vass.position.copy(vassoura.cabeca);
  vass.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, eixo, V().crossVectors(x, eixo)));
  const g1 = vassoura.cabeca.clone().addScaledVector(eixo, comp), g2 = vassoura.cabeca.clone().addScaledVector(eixo, comp - .3);
  for (const [m, braco, p, sx] of [[maoDir, bracoDir, g1, .42], [maoEsq, bracoEsq, g2, -.3]]) {
    m.position.copy(p); m.quaternion.copy(camera.quaternion); m.rotateY(sx > 0 ? .5 : -.5);
    m.visible = braco.visible = true; m.updateMatrixWorld();
    braco.liga(tmp2.set(0, 0, .04).applyMatrix4(m.matrixWorld), naTela(sx, -.62, -.4));
  }
}

// ---------- mãos em cena ----------
const tmp = V(), tmp2 = V();
const naTela = (x, y, z) => V(x * Math.min(1.3, camera.aspect), y, z).applyMatrix4(camera.matrixWorld);
// a mão de verdade nunca fica parada: respiração, tremor fino, pulso que gira com o movimento
let relogioMao = 0;
const antesMao = V(), velMao = V();
const onda = (t, a, b, c) => Math.sin(t * a) * .55 + Math.sin(t * b + 1.7) * .3 + Math.sin(t * c + 4.1) * .15;
function mexeMao(dt) {
  relogioMao += dt;
  const t = relogioMao, nervoso = atual ? clamp((atual.raiva - 40) / 60, 0, 1) : 0;
  const forca = 1 + nervoso * 2.2 + (usando ? .5 : 0);
  // tremor fino (8 a 12 vezes por segundo) e o balanço lento da respiração
  maoDir.position.x += onda(t, 61, 47, 73) * .00045 * forca + Math.sin(t * 1.3) * .0009;
  maoDir.position.y += onda(t, 53, 67, 41) * .00045 * forca + Math.sin(t * 1.9) * .0016;
  // para onde a mão está indo, na visão do barbeiro: o pulso deita para o lado do movimento
  const agora = camera.worldToLocal(maoDir.position.clone());
  const v = agora.clone().sub(antesMao).divideScalar(Math.max(dt, .008));
  antesMao.copy(agora);
  if (v.length() < 3) velMao.lerp(v, Math.min(1, dt * 9));
  let rx = onda(t, 9, 14, 23) * .012 * forca + clamp(velMao.y * .7, -.3, .3) + Math.sin(t * 1.1) * .02;
  let ry = onda(t, 11, 17, 29) * .012 * forca - clamp(velMao.x * .55, -.3, .3);
  let rz = Math.sin(t * .8) * .05 + onda(t, 57, 43, 31) * .008 * forca - clamp(velMao.x * .9, -.45, .45);
  if (usando) {
    if (ferr === 'tesoura' || ferr === 'desbaste') { rz += Math.sin(t * 11) * .07; rx += Math.sin(t * 22) * .025; }
    else if (ferr === 'navalha' && !tipo().mm) rx += Math.sin(t * 10) * .16;            // raspadas curtas, só o pulso
    else if (ferr === 'pente' || ferr === 'escova') { rx += Math.sin(t * 7) * .12; rz += Math.sin(t * 3.5) * .08; }
    else if (ferr === 'spray' || ferr === 'alcool') { const q = Math.max(0, Math.sin(t * 31)); rx += q * .06; maoDir.position.y += q * .0012; }
    else if (ferr === 'secador') { ry += Math.sin(t * 4.2) * .22; rz += Math.sin(t * 5.5) * .07; }
    else if (ferr === 'maquina' || ferr === 'acabamento' || tipo().mm) { rz += Math.sin(t * 190) * .012; maoDir.position.y += Math.sin(t * 205) * .0004; }
    else if (EM_PE.includes(ferr)) rz += Math.sin(t * 8) * .09;
    else { rz += Math.sin(t * 6) * .1; ry += Math.cos(t * 6) * .08; }
  }
  maoDir.rotateX(rx); maoDir.rotateY(ry); maoDir.rotateZ(rz);
  if (maoEsq.visible) { maoEsq.position.y += Math.sin(t * 1.9 + 2) * .0006 + onda(t, 49, 59, 37) * .0002 * forca; maoEsq.rotateZ(onda(t, 8, 13, 19) * .006 * forca); }
}
function mostraEsq(hit) {
  const naMedida = hit && comMedidor();
  if (naMedida) {
    // o medidor encosta ao lado de onde a tesoura está cortando
    const d = raio.ray.direction, lado = V().crossVectors(d, camera.up).normalize();
    grupoEsq.position.copy(hit.ponto).addScaledVector(d, -.035).addScaledVector(lado, -.055);
    grupoEsq.up.copy(d).negate();
    grupoEsq.lookAt(grupoEsq.position.clone().addScaledVector(lado, -1).addScaledVector(d, -.4));
  } else {
    grupoEsq.position.copy(V(-.17, -.13, -.38).applyMatrix4(camera.matrixWorld));
    grupoEsq.quaternion.copy(camera.quaternion); grupoEsq.rotateY(-.5);
  }
  grupoEsq.position.y += Math.sin(relogioMao * 1.9 + 2) * .0015;
  grupoEsq.rotateZ(onda(relogioMao, 8, 13, 19) * .02);
  grupoEsq.visible = bracoEsq.visible = true;
  grupoEsq.updateMatrixWorld();
  const p = maoFerrEsq?.userData.pulso || V(.02, -.035, .085);
  bracoEsq.liga(tmp2.set(-p.x, p.y, p.z).applyMatrix4(grupoEsq.matrixWorld), naTela(-.34, -.44, -.5));
}
function posicionaMaos(dt = .016) {
  maoDir.visible = maoEsq.visible = bracoDir.visible = bracoEsq.visible = marca.visible = grupoEsq.visible = false;
  if (modeloMao) modeloMao.visible = true;
  if (estado === 'livre' && vassoura.na) { seguraVassoura(dt); return; }
  if (estado === 'livre') {
    maoDir.position.copy(V(.15, -.13, -.36).applyMatrix4(camera.matrixWorld));
    maoDir.quaternion.copy(camera.quaternion); maoDir.rotateY(.5);
    maoDir.visible = bracoDir.visible = true;
    if (esq) mostraEsq(null);
  } else if (estado === 'corte' && mouse.dentro) {
    const hit = miraCabeca(mouse.x, mouse.y);
    const longe = { spray: .17, alcool: .17, secador: .2, locao: .15, talco: .15, cafe: .1, espelhoMao: .18, toalha: .08 }[ferr] || .012;
    const d = raio.ray.direction;
    const p = hit ? hit.ponto.clone().addScaledVector(d, -longe - (usando ? 0 : .025))
      : raio.ray.origin.clone().addScaledVector(d, camera.position.distanceTo(cabecaPos()) - .08);
    const lado = V().crossVectors(d, camera.up).normalize(), cima = V().crossVectors(lado, d).normalize();
    const ponta = EM_PE.includes(ferr) ? 0 : PONTA[ferr] * (tipo().escala || 1) || 0, alvo = p.clone();
    const linha = LINHA[ferr], eixo = direcaoLinha();
    let frente = d.clone().multiplyScalar(.4).addScaledVector(lado, -.82).addScaledVector(cima, .42);
    // de través: o cabo sai perpendicular à linha; ao longo: o cabo segue a linha
    if (linha) frente = ATRAVESSADA.includes(ferr)
      ? V().crossVectors(eixo, d).negate().multiplyScalar(.9).addScaledVector(d, .45)
      // o cabo sai por baixo/direita: a ponta aponta para cima/esquerda
      : eixo.clone().multiplyScalar(eixo.dot(cima) - eixo.dot(lado) < 0 ? -.9 : .9).addScaledVector(d, .45);
    if (linha && ATRAVESSADA.includes(ferr) && frente.dot(cima) < 0) frente.addScaledVector(cima, -2 * frente.dot(cima));
    frente.normalize();
    const meio = linha && !ATRAVESSADA.includes(ferr) ? linha[0] : 0;
    if (ponta) alvo.addScaledVector(frente, -ponta + meio).addScaledVector(d, longe - .006);
    else alvo.addScaledVector(lado, longe > .1 ? .07 : .02);
    const base = maoDir.userData.base ||= V();
    if (maoDir.userData.ferr !== ferr || base.distanceTo(alvo) > .15) base.copy(alvo);
    else base.lerp(alvo, .55);
    maoDir.position.copy(base);
    maoDir.userData.ferr = ferr;
    if (EM_PE.includes(ferr)) {
      // em pé, com o bico virado para a cabeça e um pouco inclinado na hora de usar
      const rumo = d.clone().addScaledVector(lado, -.75).normalize(), z = rumo.clone().addScaledVector(cima, -rumo.dot(cima)).normalize().negate();
      maoDir.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(cima, z).normalize(), cima, z));
      maoDir.rotateX(usando ? -.3 : -.08);
    } else {
      maoDir.up.copy(d).negate();
      maoDir.lookAt(maoDir.position.clone().sub(frente));
      if (ferr === 'navalha' && !tipo().mm) maoDir.rotateZ(Math.PI / 2);
    }
    maoDir.visible = bracoDir.visible = true;
    desenhaMarca(hit, p);
    if (usando && carga > .05) maoDir.position.addScaledVector(lado, (Math.random() - .5) * .0022 * carga).addScaledVector(cima, (Math.random() - .5) * .0022 * carga);
    if (ferr === 'tesoura' || ferr === 'desbaste') modeloMao.userData.abre(usando ? Math.abs(Math.sin(performance.now() / 45)) * .3 : .22);
    if ((ferr === 'maquina' || ferr === 'acabamento') && usando) maoDir.position.x += Math.sin(performance.now() / 8) * .0008;
    const comDedos = dedos.on && comTesoura(), mmDedos = dedos.mm;
    // a outra mão segura o segundo item; vazia, segura a cabeça do lado oposto ao da ferramenta
    if (esq) mostraEsq(hit);
    else if (['tesoura', 'desbaste', 'maquina', 'acabamento', 'navalha', 'pente', 'presilha', 'medidor', 'espuma', 'chapinha', 'babyliss', 'esponja', 'pomada', 'descolorante', 'escova'].includes(ferr)) {
      // sempre a esquerda; sobe quando a ferramenta vai para o lado dela
      const s = -1, alto = mouse.x < innerWidth * .46 ? 2.4 : .7;
      const fora = V().setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(s * .8).add(V(0, alto, 0)).normalize();
      const dedos = d.clone().addScaledVector(fora, -d.dot(fora)).normalize();
      const z = dedos.clone().negate(), x = V().crossVectors(fora, z).normalize();
      maoEsq.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, fora, z));
      maoEsq.position.copy(cabecaPos()).addScaledVector(fora, R + .032).addScaledVector(dedos, -.015);
      // entre os dedos: a mecha fica presa na medida escolhida, perto de onde a lâmina passa
      if (comDedos && hit) maoEsq.position.copy(hit.ponto).addScaledVector(hit.ponto.clone().sub(cabecaPos()).normalize(), mmDedos / 1000 + .012).addScaledVector(dedos, -.05);
      maoEsq.visible = bracoEsq.visible = true;
      maoEsq.updateMatrixWorld();
      bracoEsq.liga(tmp2.set(0, 0, .03).applyMatrix4(maoEsq.matrixWorld), naTela(s * .4, -.42, -.52));
    }
  }
  if (maoDir.visible) {
    mexeMao(dt);
    maoDir.updateMatrixWorld();
    bracoDir.liga(tmp.copy(maoFerr?.userData.pulso || V(.02, -.035, .085)).applyMatrix4(maoDir.matrixWorld), naTela(.34, -.44, -.5));
  }
}

// ---------- bancada ----------
let estacao = 0, ventando = false, relogioVento = 0, panX = 0;
let sobre = null;
function abreBancada() { if (estado !== 'corte' || etapa !== 'cortar') return; paraUso(); estado = 'bancada'; hud(); }
function fechaBancada() {
  estado = 'corte'; sobre = null;
  salao.gavetas.forEach(g => { g.aberta = false; g.itens.forEach(i => i.rotulo.visible = false); });
  salao.bancada.forEach(i => i.rotulo.visible = false);
  $('#dica').textContent = ''; hud();
}
function miraBancada() {
  miraEm(mouse.x, mouse.y);
  const objs = salao.bancada.map(i => i.alvo);
  for (const g of salao.gavetas) { objs.push(...g.puxadores); if (g.aberta) objs.push(...g.itens.map(i => i.alvo)); }
  const hits = raio.intersectObjects(objs, false);
  return (hits.find(h => h.object.userData.item || h.object.userData.pente !== undefined) || hits[0])?.object.userData || null;
}
function escolhe(d) {
  if (!d) return;
  if (d.pente !== undefined) { setPente(d.pente); if (!pendente) fechaBancada(); }
  else if (d.item === 'caderno') { fechaBancada(); abreCaderno(); }
  else if (d.item === 'capa' || d.item === 'gola') { fechaBancada(); abreCapas(); }
  else if (d.item === 'radio') { estacao = (estacao + 1) % 4; som.estacao(estacao); som.clique(); aviso(['Rádio: violão', 'Rádio: forró', 'Rádio: seresta', 'Rádio desligado'][estacao], 2); }
  else if (d.item === 'ventilador') { ventando = !ventando; motor('secador', false); som.clique(); aviso(ventando ? 'Ventilador ligado' : 'Ventilador desligado', 2); if (ventando) balao('Ô, que ventinho bom!'); }
  else if (d.item) { som.ui(); if (pega(d.item)) fechaBancada(); }
  else {
    const g = salao.gavetas[d.gaveta], abrir = !g.aberta;
    salao.gavetas.forEach(x => { x.aberta = false; x.itens.forEach(i => i.rotulo.visible = false); });
    g.aberta = abrir; g.itens.forEach(i => i.rotulo.visible = abrir);
    som.abre();
  }
}
function animaGavetas(dt) { for (const g of salao.gavetas) g.grupo.position.z += ((g.aberta ? g.z0 + .41 : g.z0) - g.grupo.position.z) * Math.min(1, dt * 10); }

// ---------- caderno de cortes ----------
let familiaAberta = FAMILIAS[0], antesDoCaderno = 'livre', filaFotos = [];
function abreCaderno() {
  if (!['livre', 'corte'].includes(estado) || etapa !== 'cortar') return;
  paraUso(); antesDoCaderno = estado; estado = 'caderno';
  $('#caderno').style.display = 'flex'; mostraFamilia(familiaAberta); hud();
}
function fechaCaderno() { if (estado !== 'caderno') return; estado = antesDoCaderno; $('#caderno').style.display = 'none'; hud(); }
function mostraFamilia(fam) {
  familiaAberta = fam;
  $('#abas').innerHTML = '';
  for (const f of FAMILIAS) { const b = document.createElement('button'); b.textContent = `${f} (${CORTES.filter(c => c.fam === f).length})`; b.className = f === fam ? 'on' : ''; b.onclick = () => mostraFamilia(f); $('#abas').appendChild(b); }
  const g = $('#cartoes'); g.innerHTML = ''; filaFotos = [];
  for (const c of CORTES.filter(c => c.fam === fam)) {
    const b = document.createElement('button'); b.className = 'cartao';
    const nota = jogo.melhor[c.id];
    b.innerHTML = `<img alt=""><b>${c.nome}</b><small>${c.dica}</small><i>R$ ${c.preco}${nota !== undefined ? ` · melhor nota ${nota}${nota >= 70 ? ' ✓' : ''}` : ''}</i>`;
    if (atual && !possivel(atual.fios, c)) { b.classList.add('nao'); b.insertAdjacentHTML('beforeend', '<em>não dá no cabelo de quem está na cadeira</em>'); }
    b.onclick = () => pedeCorte(c);
    g.appendChild(b); filaFotos.push([b.querySelector('img'), c]);
  }
  $('#contagem').textContent = `${Object.values(jogo.melhor).filter(n => n >= 70).length} de ${CORTES.length} cortes dominados`;
}
function pedeCorte(c) {
  fechaCaderno();
  if (atual && estado === 'corte' && !atual.cortou && possivel(atual.fios, c)) montaPedido({ ...atual.pedido, corte: c });
  else { jogo.treino = c.id; salva(); aviso(`O próximo cliente vai pedir: ${c.nome}`, 4); }
}

// ---------- finalização e entrega ----------
let segura = 0, soltouEspaco = true;
function proximaEtapa() {
  if (estado !== 'corte') return;
  paraUso(); fechaEscolhas();
  tiraPresilhas(); toalhaQuente(false);
  esq = null; dedos.on = false; pendente = null; $('#guardar').style.display = 'none'; montaEsq();
  if (etapa === 'cortar') { etapa = 'secar'; guia = false; pintaGuia(); trocaFerramenta('secador'); balao('Sopra esses cabelinhos aí.'); }
  else if (etapa === 'secar') { etapa = 'alcool'; trocaFerramenta('alcool'); balao('Agora o álcool no pezinho.'); }
  else entrega();
  hud();
}
let tResultado = 0;
function entrega() {
  paraUso(); fechaEscolhas();
  const c = atual.cli, notas = avaliar(c.cabelo, atual.alvo), sujo = soltos.noCliente();
  const descontos = [];
  const cor = atual.pedido.cor;
  if (cor) {
    notas.cor = notaCor(c.cabelo, cor);
    notas.nota = Math.round(notas.nota * .7 + notas.cor * .3);
  }
  const d1 = Math.min(12, Math.round(sujo.cabeca / 120)); if (d1) descontos.push([`Fios grudados no rosto (${sujo.cabeca})`, d1]);
  const d2 = c.capa.visible ? Math.min(5, Math.round(sujo.roupa / 600)) : 10;
  if (d2) descontos.push([c.capa.visible ? 'Capa cheia de cabelo' : 'Cortou sem capa', d2]);
  if (!atual.alcool) descontos.push(['Sem álcool no pezinho', 3]);
  if (!c.golaId) descontos.push(['Cabelo descendo pelo pescoço (sem gola)', 4]);
  if (atual.picoRaiva >= 70) descontos.push(['Deixou o cliente furioso', 8]); else if (atual.picoRaiva >= 45) descontos.push(['Cliente irritado', 4]);
  if (atual.irritado && !atual.locao) descontos.push(['Pele irritada, sem loção', 4]);
  if (atual.espuma?.pts.length > 25) descontos.push(['Sobrou espuma no rosto', 3]);
  const feito = atual.extra ? fezExtra(c.cabelo, atual.extra) : 0;
  if (atual.extra && feito < .45) descontos.push(['Faltou o acabamento extra', 5]);
  const nota = clamp(notas.nota - descontos.reduce((s, d) => s + d[1], 0), 0, 100);
  const base = nota >= 90 ? Math.round(atual.preco * 1.3) : nota >= 70 ? atual.preco : nota >= 50 ? Math.round(atual.preco / 2) : 0;
  const gorjeta = base ? Math.max(0, atual.humor) * 3 + (c.capa.visible && c.capaId === c.pf.gosto ? 3 : 0) + (feito >= .45 ? 8 : 0) : 0;
  atual.pago = base + gorjeta; atual.nota = nota;
  atual.fiado = atual.pago > 0 && Math.random() < .18;
  jogo.atendidos++; jogo.soma += nota;
  jogo.melhor[atual.pedido.corte.id] = Math.max(nota, jogo.melhor[atual.pedido.corte.id] || 0);
  const fala = sorteiaFala(NOTAS.find(([min]) => nota >= min)[1]);
  c.humor(nota >= 70 ? 1 : nota >= 50 ? 0 : -1);
  estado = 'espelho'; tResultado = 1.8;
  balao(fala, nota < 50); tempoBalao = 30;
  nota >= 70 ? som.bom() : som.ruim();
  $('#resultado .corpo').innerHTML = `<h2>Nota ${nota}</h2>
    <p class="fala">“${fala}”</p>
    <table>${['cabelo', 'desenho', 'cor', 'barba', 'sobrancelha'].filter(k => k in notas).map(k => `<tr><td>${k}</td><td>${notas[k]}</td></tr>`).join('')}
    ${descontos.map(d => `<tr class="menos"><td>${d[0]}</td><td>−${d[1]}</td></tr>`).join('')}
    ${gorjeta ? `<tr><td>Gorjeta do bom atendimento</td><td>R$ ${gorjeta}</td></tr>` : ''}
    <tr class="total"><td>Pagamento</td><td>R$ ${atual.pago}</td></tr></table>
    ${atual.fiado ? '<p class="fala">“Ô… anota no caderninho pra mim?”</p>' : ''}`;
  $('#btProximo').textContent = atual.fiado ? 'Anotar no fiado' : 'Receber e dispensar (espaço)';
  $('#btNao').style.display = atual.fiado ? '' : 'none';
  salva(); hud();
}
function volta() { if (estado !== 'espelho') return; jogo.atendidos--; jogo.soma -= atual.nota; salva(); estado = 'corte'; etapa = 'cortar'; $('#resultado').style.display = 'none'; hud(); }
function despede(aceitaFiado = true) {
  if (estado !== 'espelho') return;
  if (atual.fiado && aceitaFiado) { jogo.fiado[atual.cli.pf.nome] = (jogo.fiado[atual.cli.pf.nome] || 0) + atual.pago; aviso('Anotado no caderninho', 3); }
  else { const v = atual.fiado ? Math.round(atual.pago * .7) : atual.pago; jogo.dinheiro += v; if (v) som.moeda(); if (atual.fiado) aviso(`Pagou resmungando: R$ ${v}`, 3); }
  salva();
  $('#resultado').style.display = 'none'; $('#balao').style.display = 'none';
  balao(sorteiaFala(DESPEDIDA)); tempoBalao = 2.5;
  const c = { cli: atual.cli };
  atual.cli.treme(0, 0); tChegada = 8;
  soltos.colisor = null; soltos.soltaDoCliente();
  tiraPresilhas(); toalhaQuente(false); atual.espuma?.malha.removeFromParent(); c.cli.vestirGola(null);
  c.cli.capa.visible = false; c.cli.cabelo.guia = null;
  retrato.limpa(); $('#retrato').classList.remove('grande');
  atual = null; etapa = 'cortar'; estado = 'livre';
  jogador.pos.set(.9, 1.62, 1.5); jogador.yaw = .35; jogador.pitch = -.3;
  caminha(c, [V(.75, 0, 0), V(.75, 0, 1), V(POS.porta.x, 0, POS.porta.z)], () => { c.cli.descarta(); som.porta(); enche(); hud(); });
  hud();
}

// ---------- interface ----------
function hud() {
  const media = jogo.atendidos ? Math.round(jogo.soma / jogo.atendidos) : 0;
  const fiado = Object.values(jogo.fiado).reduce((a, b) => a + b, 0);
  $('#caixa').innerHTML = `R$ ${jogo.dinheiro} <small>· ${jogo.atendidos} atendidos${jogo.atendidos ? ` · média ${media}` : ''}${fiado ? ` · fiado R$ ${fiado}` : ''}</small>`;
  $('#retrato').style.display = estado === 'corte' ? 'block' : 'none';
  $('#naMao').style.display = estado === 'corte' && etapa === 'cortar' ? 'flex' : 'none';
  const outra = dedos.on && comTesoura() ? 'dedos na mecha' : esq ? NOMES[esq] : 'vazia';
  $('#naMao').innerHTML = `<small>direita</small> <b>${ferr === 'maquina' ? PENTES[pente].nome : NOMES[ferr]}</b> <span>${DICAS[ferr]}</span> <button data-a="troca" title="G">⇄</button> <small>esquerda</small> <b>${outra}</b>${esq ? ' <button data-a="guarda" title="Shift+G">guardar</button>' : ''} <kbd>E</kbd> bancada`;
  $('#naMao [data-a=troca]').onclick = trocaMaos;
  if (esq) $('#naMao [data-a=guarda]').onclick = guardaEsq;
  $('#tintas').style.display = estado === 'corte' && ferr === 'tinta' ? 'flex' : 'none';
  mostraTipos();
  mostraDedos();
  [...$('#tintas').children].forEach((b, i) => b.classList.toggle('on', i === corTinta));
  const t = {
    livre: '<kbd>W A S D</kbd> anda · arraste para olhar · <kbd>E</kbd> chama ou pega a vassoura · <kbd>C</kbd> caderno de cortes · <kbd>V</kbd> voz · <kbd>M</kbd> som',
    corte: {
      cortar: '<kbd>botão do mouse</kbd> corta · <kbd>A D</kbd> rodeia · <kbd>W S</kbd> altura · <kbd>roda</kbd> aproxima · <kbd>botão direito</kbd> gira o retrato · <kbd>R</kbd> amplia · <kbd>Q</kbd> gira a lâmina · <kbd>Z X</kbd> troca de pente · <kbd>T</kbd> tipo do item · <kbd>F</kbd> entre os dedos · <kbd>B</kbd> medidor · <kbd>G</kbd> troca de mão · <kbd>H</kbd> guia · <kbd>segure espaço</kbd> corte pronto',
      secar: '<kbd>segure o botão</kbd> sopra os fios soltos · <kbd>A D</kbd> rodeia · <kbd>espaço</kbd> está bom',
      alcool: '<kbd>botão do mouse</kbd> álcool no pezinho e na nuca · <kbd>A D</kbd> rodeia · <kbd>espaço</kbd> olhar no espelho',
    }[etapa],
    capas: 'escolha a capa e a gola · <kbd>E</kbd> volta',
    bancada: 'clique no que quiser pegar: pentes, ferramentas, caderno ou uma gaveta · <kbd>E</kbd> volta',
  }[estado] || '';
  $('#teclas').innerHTML = t;
}
function mostraTipos() {
  const el = $('#tipos'), lista = estado === 'corte' && TIPOS[ferr];
  el.style.bottom = ferr === 'tinta' ? (innerWidth < 700 ? '200px' : '156px') : '';
  el.style.display = lista ? 'flex' : 'none';
  if (!lista) return;
  if (el.dataset.ferr !== ferr) {
    el.dataset.ferr = ferr; el.textContent = '';
    lista.forEach((t, i) => { const b = document.createElement('button'); b.textContent = t.nome; b.title = t.dica; b.onclick = () => trocaTipo(i); el.appendChild(b); });
    const d = document.createElement('small'); el.appendChild(d);
  }
  const i = escolha[ferr] || 0;
  el.querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === i));
  el.querySelector('small').textContent = `T troca · ${lista[i].dica}`;
}
$('#dedos .liga').onclick = alternaDedos;
$('#dedos .medidor').onclick = pegaMedidor;
for (const b of document.querySelectorAll('#guardar button')) b.onclick = () => guarda(b.dataset.mao);
for (const b of document.querySelectorAll('#dedos [data-d]')) b.onclick = () => mudaDedos(+b.dataset.d);
TINTAS.forEach((c, i) => { if (i === CORES.length) { const l = document.createElement('input'); l.type = 'color'; l.value = c; l.title = 'qualquer cor'; l.oninput = () => { TINTAS[i] = l.value; corTinta = i; hud(); }; l.onclick = () => { corTinta = i; hud(); }; $('#tintas').appendChild(l); return; } const b = document.createElement('button'); b.title = CORES[i][1]; b.style.background = c; b.onclick = () => { corTinta = i; hud(); }; $('#tintas').appendChild(b); });
$('#btVolta').onclick = volta;
$('#btProximo').onclick = () => despede(true);
$('#btNao').onclick = () => despede(false);
$('#btFecha').onclick = fechaCaderno;
$('#btFechaCapas').onclick = fechaCapas;
const amplia = () => $('#retrato').classList.toggle('grande');
for (const b of document.querySelectorAll('#vistas [data-v]')) b.onclick = () => retrato.vista(b.dataset.v);
$('#btAmplia').onclick = amplia;

// ---------- entrada ----------
const tela = renderer.domElement;
tela.addEventListener('contextmenu', e => e.preventDefault());
tela.addEventListener('pointerdown', e => {
  iniciaSom();
  mouse.x = mouse.px = e.clientX; mouse.y = mouse.py = e.clientY; mouse.dentro = true;
  try { tela.setPointerCapture(e.pointerId); } catch { /* evento sintético */ }
  if (e.button === 2) { mouse.dir = true; return; }
  if (e.button !== 0) return;
  mouse.esq = true;
  if (estado === 'livre' && !vassoura.na) {
    miraEm(mouse.x, mouse.y);
    const hit = raio.intersectObject(vass, true)[0];
    if (hit && hit.distance < 2.6) pegaVassoura();
  }
  if (estado === 'livre' && !vassoura.na && !trajeto) {
    miraEm(mouse.x, mouse.y);
    const n = fila.findIndex(c => raio.intersectObjects([c.cli.bola, c.cli.tronco], false).some(h => h.distance < 3.5));
    if (n >= 0) toque = { x: e.clientX, y: e.clientY, c: fila[n] };   // só chama se soltar sem arrastar
  }
  if (estado === 'corte') { atual.reagiu ||= {}; if (!atual.reagiu[ferr] && AO_USAR[ferr] && !escolhas && Math.random() < .75) { atual.reagiu[ferr] = true; balao(sorteiaFala(AO_USAR[ferr])); } }
  if (estado === 'corte' && CLIQUE.includes(ferr)) { const h = miraCabeca(mouse.x, mouse.y); if (h) irrita(h.local, .7); acaoUnica(h); }
  else if (estado === 'corte') { usando = true; relogioUso = 0; ultimoHit = null; }
  else if (estado === 'bancada') escolhe(miraBancada());
});
tela.addEventListener('pointermove', e => {
  mouse.x = e.clientX; mouse.y = e.clientY; mouse.dentro = true;
  const dx = e.clientX - mouse.px, dy = e.clientY - mouse.py; mouse.px = e.clientX; mouse.py = e.clientY;
  if (estado === 'livre' && (mouse.dir || mouse.esq && !vassoura.na)) { jogador.yaw += dx * .0045; jogador.pitch = clamp(jogador.pitch + dy * .0045, -1.2, 1); }
  if (estado === 'corte' && mouse.dir) retrato.gira(dx * .02, dy * .015);
});
addEventListener('pointerup', e => {
  if (toque && e.button === 0 && Math.hypot(e.clientX - toque.x, e.clientY - toque.y) < 7) chamar(fila.indexOf(toque.c));
  toque = null;
  if (e.button === 2) mouse.dir = false; else { mouse.esq = false; paraUso(); } });
tela.addEventListener('pointerleave', () => mouse.dentro = false);
tela.addEventListener('wheel', e => { orbita.d = clamp(orbita.d + Math.sign(e.deltaY) * .06, .34, 1.3); }, { passive: true });
addEventListener('keydown', e => {
  const k = e.code;
  teclas.add(k);
  if (k === 'Space') e.preventDefault();
  if (e.repeat) return;
  if (k === 'KeyM') { const l = alternaSom(); alternaVoz(l); }
  if (k === 'KeyV') aviso(alternaVoz() ? (temVoz() ? 'Voz ligada' : 'Este aparelho não tem voz em português') : 'Voz desligada', 3);
  if (k === 'KeyQ' && estado === 'corte') giraLinha();
  if (pendente) { if (k === 'Digit1') guarda('dir'); else if (k === 'Digit2') guarda('esq'); else if (k === 'KeyE' || k === 'Escape') guarda(null); return; }
  if (k === 'KeyG' && estado === 'corte' && etapa === 'cortar') e.shiftKey ? guardaEsq() : trocaMaos();
  if (k === 'KeyB' && estado === 'corte' && comTesoura()) pegaMedidor();
  if (k === 'KeyF' && estado === 'corte' && comTesoura()) alternaDedos();
  if ((k === 'Minus' || k === 'Equal') && estado === 'corte' && comTesoura()) mudaDedos((k === 'Equal' ? 1 : -1) * (e.shiftKey ? 10 : 1));
  if (k === 'KeyT' && estado === 'corte') trocaTipo((escolha[ferr] || 0) + 1);
  if ((k === 'KeyZ' || k === 'KeyX') && estado === 'corte' && etapa === 'cortar') setPente(clamp(pente + (k === 'KeyX' ? 1 : -1), 0, PENTES.length - 1));
  if (k === 'KeyR' && estado === 'corte') amplia();
  if (k === 'KeyE') { if (estado === 'capas') fechaCapas(); else if (estado === 'corte') abreBancada(); else if (estado === 'bancada') fechaBancada(); else if (estado === 'livre') { if (pertoDoBanco() && !trajeto) chamar(olhado()); else if (vassoura.na) { guardaVassoura(); som.clique(); } else if (pertoDaVassoura()) pegaVassoura(); } }
  if (k === 'KeyC') { if (estado === 'caderno') fechaCaderno(); else abreCaderno(); }
  if (k === 'Escape') { if (estado === 'capas') fechaCapas(); else if (estado === 'bancada') fechaBancada(); else fechaCaderno(); }
  if (k === 'KeyH' && estado === 'corte' && etapa === 'cortar') { guia = !guia; pintaGuia(); aviso(guia ? 'Guia: vermelho sobra · verde no ponto · azul passou' : 'Guia desligada', 3); }
  if (k === 'Space') {
    soltouEspaco = false;
    if (estado === 'corte' && etapa !== 'cortar') { proximaEtapa(); segura = -1; }
    else if (estado === 'espelho' && tResultado <= 0) despede(true);
  }
  if (k.startsWith('Digit')) {
    const i = +k.slice(5) - 1;
    if (escolhas && i >= 0 && i < escolhas.length) responde(i);
    else if (estado === 'livre' && pertoDoBanco()) { if (i >= 0) chamar(i); }
    else if (estado === 'corte' && etapa === 'cortar') { const n = PENTES.findIndex(p => p.num === k.slice(5)); if (n >= 0) setPente(n); }
  }
});
addEventListener('keyup', e => { teclas.delete(e.code); if (e.code === 'Space') { soltouEspaco = true; segura = 0; e.preventDefault(); } });
addEventListener('blur', () => { teclas.clear(); mouse.esq = mouse.dir = false; segura = 0; paraUso(); });

// quem você está olhando no banco (ou o primeiro)
function olhado() {
  let melhor = 0, cos = -2;
  const f = camera.getWorldDirection(V());
  fila.forEach((c, i) => { const d = c.cli.cabeca.getWorldPosition(V()).sub(camera.position).normalize().dot(f); if (d > cos) { cos = d; melhor = i; } });
  return melhor;
}
let painelFila = '';
function mostraFila() {
  const el = $('#espera'), mostra = estado === 'livre' && !trajeto && !vassoura.na && pertoDoBanco() && fila.length;
  el.style.display = mostra ? 'block' : 'none';
  if (!mostra) return;
  const chave = fila.map(c => c.cli.pf.nome).join();
  if (chave === painelFila) return;
  painelFila = chave;
  el.innerHTML = '<b>Quem é o próximo?</b>';
  fila.forEach((c, i) => { const bt = document.createElement('button'); bt.innerHTML = `<kbd>${i + 1}</kbd> ${c.cli.pf.nome}<small>${descreveCabelo(c.cli.pf)}</small>`; bt.onclick = () => chamar(i); el.appendChild(bt); });
}
const pertoDoBanco = () => Math.hypot(jogador.pos.x - POS.chamar.x, jogador.pos.z - POS.chamar.z) < 1.25;
let tAviso = 0;
function aviso(t, s) { $('#aviso').textContent = t; tAviso = s; }

// ---------- laço ----------
function passo(dt) {
  if (estado === 'livre') {
    const fx = -Math.sin(jogador.yaw), fz = -Math.cos(jogador.yaw);
    let mx = 0, mz = 0;
    if (teclas.has('KeyW')) { mx += fx; mz += fz; } if (teclas.has('KeyS')) { mx -= fx; mz -= fz; }
    if (teclas.has('KeyD')) { mx -= fz; mz += fx; } if (teclas.has('KeyA')) { mx += fz; mz -= fx; }
    const m = Math.hypot(mx, mz);
    if (m) {
      const nx = clamp(jogador.pos.x + mx / m * dt * 1.7, -2.7, 2.15), nz = clamp(jogador.pos.z + mz / m * dt * 1.7, -.85, 3.1);
      if (Math.hypot(nx, nz) > .55) { jogador.pos.x = nx; jogador.pos.z = nz; }
    }
    camAlvo.copy(jogador.pos);
    camOlha.set(fx * Math.cos(jogador.pitch), Math.sin(jogador.pitch), fz * Math.cos(jogador.pitch)).add(jogador.pos);
    $('#dica').textContent = trajeto ? '' : pertoDoBanco() ? 'Escolha: tecla 1 a 4, clique na pessoa ou E para quem está olhando' : vassoura.na ? 'botão esquerdo varre · botão direito olha · E guarda a vassoura' : pertoDaVassoura() ? 'E — pegar a vassoura' : 'Vá até o banco e chame o próximo';
  } else if (estado === 'chegando') {
    camAlvo.set(.35, 1.65, 1.5); camOlha.set(0, 1.1, 0); $('#dica').textContent = '';
  } else if (estado === 'corte') {
    const v2 = 1.9 * dt;
    if (teclas.has('KeyA')) orbita.ang -= v2; if (teclas.has('KeyD')) orbita.ang += v2;
    if (teclas.has('KeyW')) orbita.el = clamp(orbita.el + v2 * .7, -.35, 1.35); if (teclas.has('KeyS')) orbita.el = clamp(orbita.el - v2 * .7, -.35, 1.35);
    const c = cabecaPos(), ce = Math.cos(orbita.el);
    camAlvo.set(c.x + Math.sin(orbita.ang) * ce * orbita.d, c.y + Math.sin(orbita.el) * orbita.d, c.z + Math.cos(orbita.ang) * ce * orbita.d);
    camOlha.set(c.x, c.y - .02, c.z);
    $('#dica').textContent = ferr === 'medidor' || esq === 'medidor' ? medida() : '';
    if (atual.tToalha > 0 && (atual.tToalha -= dt) <= 0) toalhaQuente(false);
    // segurar espaço: corte pronto
    if (etapa === 'cortar' && teclas.has('Space') && !soltouEspaco && segura >= 0) { segura += dt; if (segura >= 1) { segura = -1; proximaEtapa(); } }
    atual.fala -= dt;
    if (etapa === 'cortar' && atual.fala <= 0 && !escolhas) {
      atual.fala = 6.5 + Math.random() * 4;
      let estrago = 0; const h = atual.cli.cabelo;
      for (let i = 0; i < h.N; i++) if (atual.alvo[i] - h.len[i] > Math.max(.006, atual.alvo[i] * .4)) estrago++;
      if (estrago > atual.estrago + 150) { atual.estrago = estrago; mexeRaiva(20); atual.cli.humor(-1); balao(sorteiaFala(ERRO), true); }
      else if (atual.conversas < 2 && Math.random() < .65) { atual.conversas++; const [q, a, b] = sorteiaFala(CONVERSAS); pergunta(q, [a, b]); }
      else if (tempoBalao <= 0) {
        const q = Math.random();
        if (q < .3 && fila.length) balao(sorteiaFala(ESPERA), false, sorteia(fila).cli);
        else balao(sorteiaFala(q < .82 ? CORTANDO : q < .9 ? PESSOAL[atual.cli.pf.nome].papo : PAPO), atual.raiva > 70);
      }
    }
    guiaT -= dt;
    if (guia && guiaT <= 0) { guiaT = .2; pintaGuia(); }
  } else if (estado === 'bancada') {
    const longe = Math.max(1, 1.7 / camera.aspect);
    // mouse perto das bordas: olha para os aparadores
    const borda = mouse.x / innerWidth * 2 - 1;
    if (Math.abs(borda) > .7) panX = clamp(panX + Math.sign(borda) * (Math.abs(borda) - .7) * 4 * dt, -.95, .95);
    camAlvo.set(panX, .85 + .9 * longe, -1.18 + .83 * longe); camOlha.set(panX, .85, -1.18);
    const antes = sobre;
    sobre = miraBancada();
    if (sobre !== antes) for (const i of salao.bancada) i.rotulo.visible = !!sobre && i.alvo.userData === sobre;
    tela.style.cursor = sobre ? 'pointer' : 'default';
    $('#dica').textContent = !sobre ? '' : sobre.pente !== undefined ? PENTES[sobre.pente].nome : sobre.item ? `${NOMES[sobre.item]} — ${DICAS[sobre.item]}` : `Gaveta: ${GAVETAS[sobre.gaveta].nome}`;
  } else if (estado === 'espelho') {
    camAlvo.set(.34, 1.56, .82); camOlha.set(.05, 1.3, -.8);
    $('#dica').textContent = '';
    if (tResultado > 0) { tResultado -= dt; if (tResultado <= 0) $('#resultado').style.display = 'flex'; }
  }
  if (estado !== 'bancada') tela.style.cursor = estado === 'corte' ? 'crosshair' : 'grab';
  $('#progresso').style.display = segura > .08 ? 'block' : 'none';
  $('#progresso i').style.width = `${clamp(segura, 0, 1) * 100}%`;

  salao.anima(performance.now() / 1000, ventando);
  relogioVento -= dt;
  if (ventando && relogioVento <= 0) { relogioVento = .09; soltos.empurraPerto(V((Math.random() - .5) * 2, .03, Math.random() * 1.6 - .8), .45, -.012, .002, .004); if (atual) soltos.empurraPerto(cabecaPos(), .17, -.004, .001, .001); }
  andaTrajeto(dt);
  const perto = estado === 'livre' || (estado === 'corte' && camera.position.distanceTo(camAlvo) < .25);
  const k = 1 - Math.pow(perto ? 1e-7 : .0005, dt);
  camera.position.lerp(camAlvo, k); olhaAtual.lerp(camOlha, k);
  camera.lookAt(olhaAtual); camera.updateMatrixWorld();

  posicionaMaos(dt);
  usa(dt);
  retorno(dt);
  // tremor leve enquanto a lâmina trabalha
  if (carga > .08) { camera.position.x += (Math.random() - .5) * .0009 * carga; camera.position.y += (Math.random() - .5) * .0009 * carga; camera.updateMatrixWorld(); }
  animaGavetas(dt);
  if (atual) { atual.cli.cabelo.passo(); atual.cli.piscar(dt); }
  atual?.cli.olhaPara(camera.position);
  for (const c of fila) c.cli.piscar(dt);
  if (atual) atual.cli.treme(performance.now() / 1000, atual.raiva);
  if (estado !== 'titulo') {
    // com lugar vago, de tempos em tempos chega mais alguém
    if (fila.length < LUGARES && !trajeto && (tChegada -= dt) <= 0) { if (chegaUm()) som.porta(); tChegada = 18; }
    papoDoBanco(dt);
  }
  barraRaiva(dt); mostraFila();
  if (trajeto) trajeto.c.cli.piscar(dt);
  soltos.passo();
  passoGotas();
  couroT -= dt;
  if (couroSujo && couroT <= 0 && atual) { atual.cli.pintarCouro(); couroSujo = false; couroT = .15; }
  if (tempoBalao > 0) { tempoBalao -= dt; if (tempoBalao <= 0) { $('#balao').style.display = 'none'; fechaEscolhas(); } }
  if (tAviso > 0) { tAviso -= dt; if (tAviso <= 0) $('#aviso').textContent = ''; }
}
function desenha() {
  if (atual) atual.cli.cabelo.envia();
  for (const c of fila) c.cli.cabelo.envia();
  soltos.envia();
  salao.espelho.render(renderer, camera);
  renderer.render(cena, camera);
}
// uma foto do caderno por quadro, para não travar
function revelaFoto() {
  if (estado !== 'caderno' || !filaFotos.length) return;
  const [img, c] = filaFotos.shift();
  img.src = retrato.foto(c);
}

let antes = performance.now(), acumulado = 0;
renderer.setAnimationLoop(agora => {
  acumulado += Math.min(.1, Math.max(0, (agora - antes) / 1000)); antes = agora;
  let n = 0;
  while (acumulado >= 1 / 60 && n < 3) { passo(1 / 60); acumulado -= 1 / 60; n++; }
  if (n === 3) acumulado = 0;
  revelaFoto();
  if (n && estado !== 'caderno') desenha();
});

enche();
camera.position.copy(jogador.pos); trocaFerramenta('tesoura');
$('#btJogar').onclick = () => { iniciaSom(); $('#titulo').style.display = 'none'; estado = 'livre'; hud(); };

// acesso para testes
window.FIO = {
  trocaTipo, TIPOS, get mao() { return maoDir; },
  get estado() { return estado; }, get etapa() { return etapa; }, get atual() { return atual; }, get fila() { return fila; }, get jogo() { return jogo; },
  soltos, vassoura, pegaVassoura, guardaVassoura, orbita, jogador, camera, renderer, salao,
  anda(s) { for (let i = 0; i < s * 60; i++) passo(1 / 60); desenha(); },
  pega, guarda, trocaMaos, guardaEsq, pegaMedidor, alternaDedos, get esq() { return esq; }, get ferr() { return ferr; },
  passo, desenha, revelaFoto, retrato, chamar, trocaFerramenta, setPente, abreBancada, fechaBancada, abreCapas, fechaCapas, acaoUnica, proximaEtapa, despede, escolhe, raspa, tesourada, miraCabeca, abreCaderno, giraLinha, fechaCaderno, mostraFamilia, pedeCorte, responde,
};
