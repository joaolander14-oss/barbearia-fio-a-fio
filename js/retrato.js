// O retrato do corte pedido e as fotos do caderno (desenhados num segundo renderizador).
import * as THREE from 'three';
import { Cliente, fiosDoPerfil, alvos, BARBAS } from './cliente.js';
import { aplicaCor } from './tintura.js';

export function criaRetrato(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true });
  r.setPixelRatio(1); r.setSize(480, 528, false);
  const sc = new THREE.Scene(); sc.background = new THREE.Color('#b9834f');
  sc.add(new THREE.HemisphereLight('#fff', '#6a4a30', 2)); const l = new THREE.DirectionalLight('#fff', 1.2); l.position.set(1, 2, 2); sc.add(l);
  const cam = new THREE.PerspectiveCamera(30, 480 / 528, .05, 5);
  let cli = null, ang = .6, el = .08, dist = .84;
  // a: volta em torno da cabeça; e: altura (quase 1,5 = olhando de cima)
  function tira(a, d = .84, e = .08) {
    const y = d < .8 ? 1.285 : 1.26;
    cam.position.set(Math.sin(a) * Math.cos(e) * d, y + Math.sin(e) * d, Math.cos(a) * Math.cos(e) * d); cam.lookAt(0, y, 0);
    r.render(sc, cam);
  }
  const desenha = () => { if (cli) { cli.grupo.visible = true; tira(ang, dist, el); } };
  const VISTAS = { frente: [0, .08], lado: [1.57, .08], outro: [-1.57, .08], tras: [3.14159, .12], cima: [0, 1.45] };

  let arr = null;
  canvas.addEventListener('pointerdown', e => { arr = [e.clientX, e.clientY]; try { canvas.setPointerCapture(e.pointerId); } catch { /* evento sintético */ } });
  canvas.addEventListener('pointermove', e => { if (arr) { gira((e.clientX - arr[0]) * .018, (e.clientY - arr[1]) * .012); arr = [e.clientX, e.clientY]; } });
  canvas.addEventListener('pointerup', () => arr = null);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => { e.preventDefault(); dist = Math.max(.55, Math.min(1.2, dist + Math.sign(e.deltaY) * .05)); desenha(); }, { passive: false });
  function gira(dx, dy = 0) { ang -= dx; el = Math.max(-.35, Math.min(1.45, el + dy)); desenha(); }

  // manequins do caderno: um de cabelo curto e um de cabelo comprido
  const manequins = {}, fotos = new Map();
  function manequim(longo, textura) {
    const k = (longo ? 'longo' : 'curto') + textura;
    if (!manequins[k]) {
      const pf = { nome: 'Manequim', mulher: false, menino: false, pele: '#d9a47c', camisa: '#3b4a5c', cor: [.09, .045, .02], barba: false, textura, tamanho: longo ? 'enorme' : 'medio' };
      const m = new Cliente(pf, fiosDoPerfil(pf)); m.capa.visible = true; m.cabelo.usaCapa(true); m.grupo.visible = false; sc.add(m.grupo);
      manequins[k] = m;
    }
    return manequins[k];
  }

  return {
    monta(at) {
      cli?.descarta();
      const emPe = at.pedido.corte.emPe;
      cli = new Cliente(at.cli.pf, at.fios.map((f, i) => {
        const pe = f.grupo === 0 && emPe ? emPe(f.n) : 0;
        return { ...f, len: at.alvo[i], lift: pe || f.lift, gel: pe ? 1 : 0 };
      }));
      if (at.pedido.cor) aplicaCor(cli.cabelo, at.pedido.cor);
      cli.cabelo.envia(); cli.capa.visible = true; cli.cabelo.usaCapa(true); cli.humor(1);
      sc.add(cli.grupo); ang = at.pedido.corte.desenho ? 1.55 : .6; el = .08; dist = at.pedido.corte.desenho ? .7 : .84; desenha();
    },
    gira,
    vista(nome) { [ang, el] = VISTAS[nome]; desenha(); },
    get angulos() { return [ang, el]; },
    limpa() { cli?.descarta(); cli = null; },
    foto(corte) {
      if (fotos.has(corte.id)) return fotos.get(corte.id);
      const crespo = corte.fam === 'Cachos e Crespos';
      const m = manequim(corte.longo || corte.precisaLongo, crespo ? 'crespo' : 'liso');
      m.cabelo.define(alvos(m.cabelo, { corte, barba: BARBAS[0], risco: false }), corte.emPe);
      m.cabelo.envia(); m.pintarCouro();
      if (cli) cli.grupo.visible = false;
      m.grupo.visible = true; corte.desenho ? tira(1.55, .66) : tira(.75); m.grupo.visible = false;
      const url = canvas.toDataURL('image/jpeg', .85);
      fotos.set(corte.id, url); desenha();
      return url;
    },
    temFoto: id => fotos.has(id),
  };
}
