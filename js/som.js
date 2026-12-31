// Sons sintetizados na hora (nenhum arquivo de áudio).
let ctx, mestre, ruidoBuf, ligado = true;
const continuos = {};

export function iniciaSom() {
  if (ctx) return ctx.resume();
  ctx = new AudioContext();
  mestre = ctx.createGain(); mestre.gain.value = .5; mestre.connect(ctx.destination);
  ruidoBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = ruidoBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  musica();
}
export function alternaSom() { ligado = !ligado; if (mestre) mestre.gain.value = ligado ? .5 : 0; return ligado; }

function ruido(freq, q, dur, vol, tipo = 'bandpass', quando = 0) {
  if (!ctx) return;
  const s = ctx.createBufferSource(); s.buffer = ruidoBuf; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = tipo; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); const t = ctx.currentTime + quando;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(f).connect(g).connect(mestre); s.start(t, Math.random()); s.stop(t + dur);
}
function nota(freq, dur, vol, tipo = 'sine', quando = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator(); o.type = tipo; o.frequency.value = freq;
  const g = ctx.createGain(), t = ctx.currentTime + quando;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(mestre); o.start(t); o.stop(t + dur);
}

let estacao = 0;
export const som = {
  tesoura() { ruido(5200, 3, .05, .5, 'highpass'); ruido(3400, 6, .045, .6, 'bandpass', .06); },
  navalha() { ruido(2600, 1.4, .09, .18); },
  spray() { ruido(6000, .7, .16, .25, 'highpass'); },
  pente() { ruido(1500, 2, .07, .12); },
  // o "crec" dos fios se soltando: mais fios, mais cheio
  tufo(n, seco) { const k = Math.min(1, n / 160); for (let i = 0; i < 2 + k * 5; i++) ruido(1900 + Math.random() * 2600, 2.5, .018 + Math.random() * .025, .1 + k * .28, 'bandpass', i * .012 * Math.random()); if (seco) ruido(700, 1.2, .08, .12 + k * .2, 'lowpass'); },
  estacao(n) { estacao = n; },
  moeda() { nota(988, .12, .3, 'square'); nota(1319, .35, .25, 'square', .09); },
  abre() { ruido(500, 1, .18, .35, 'lowpass'); nota(140, .1, .3, 'triangle', .14); },
  clique() { nota(700, .05, .2, 'triangle'); },
  ui() { nota(520, .08, .15, 'triangle'); nota(780, .1, .12, 'triangle', .06); },
  bom() { [523, 659, 784, 1047].forEach((f, i) => nota(f, .25, .22, 'triangle', i * .09)); },
  ruim() { [330, 277, 220].forEach((f, i) => nota(f, .3, .25, 'sawtooth', i * .14)); },
  fala(grave) { for (let i = 0; i < 6; i++) nota((grave ? 130 : 230) * (1 + Math.random() * .5), .07, .12, 'sawtooth', i * .075); },
  porta() { nota(880, .5, .2); nota(1175, .7, .18, 'sine', .16); },
};

// sons que duram enquanto o botão está apertado
export function motor(qual, on) {
  if (!ctx) return;
  if (!on) { const c = continuos[qual]; if (c) { c.g.gain.setTargetAtTime(0, ctx.currentTime, .05); c.parar(ctx.currentTime + .3); delete continuos[qual]; } return; }
  if (continuos[qual]) return;
  const g = ctx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(1, ctx.currentTime, .04); g.connect(mestre);
  const fontes = [];
  if (qual === 'secador') {
    const s = ctx.createBufferSource(); s.buffer = ruidoBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = .5;
    const v = ctx.createGain(); v.gain.value = .5; s.connect(f).connect(v).connect(g); s.start(); fontes.push(s);
  } else {
    for (const [f, vol] of [[qual === 'maquina' ? 118 : 180, .11], [qual === 'maquina' ? 236 : 362, .05]]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
      const v = ctx.createGain(); v.gain.value = vol; o.connect(v).connect(g); o.start(); fontes.push(o);
    }
  }
  continuos[qual] = { g, fontes, parar: t => fontes.forEach(f => f.stop(t)) };
}

// o motor "sente" o peso do cabelo: o tom cai quando está cortando muito
export function cargaMotor(qual, k) {
  const c = continuos[qual];
  if (c) for (const f of c.fontes) if (f.detune) f.detune.setTargetAtTime(-260 * k, ctx.currentTime, .06);
}

// uma musiquinha própria de violão, em laço
function musica() {
  // três estações no rádio (0 violão, 1 forró, 2 lenta); 3 = desligado
  const radios = [
    { acordes: [[196, 247, 294], [165, 208, 247], [220, 262, 330], [147, 220, 294]], ritmo: [0, 2, 1, 2, 0, 1, 2, 1], dt: .27, tipo: 'triangle' },
    { acordes: [[220, 277, 330], [247, 311, 370], [165, 208, 247], [220, 277, 330]], ritmo: [0, 1, 2, 1, 2, 0, 2, 1], dt: .17, tipo: 'square' },
    { acordes: [[175, 220, 262], [196, 247, 294], [165, 196, 247], [220, 262, 330]], ritmo: [0, 1, 2, 2, 1, 2, 1, 0], dt: .42, tipo: 'sine' },
  ];
  let passo = 0, t = ctx.currentTime + .5;
  setInterval(() => {
    while (t < ctx.currentTime + .4) {
      const r = radios[estacao];
      if (r) {
        const ac = r.acordes[Math.floor(passo / 8) % 4];
        nota(ac[r.ritmo[passo % 8]] * 1.5, r.dt * 1.8, r.tipo === 'square' ? .012 : .035, r.tipo, t - ctx.currentTime);
        if (passo % 4 === 0) nota(ac[0] / 2, .6, .07, 'sine', t - ctx.currentTime);
      }
      passo++; t += r ? r.dt : .3;
    }
  }, 120);
}
