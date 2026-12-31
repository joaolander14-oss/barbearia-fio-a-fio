// Objetos detalhados: pentes, tesoura, navalha, itens extras, capas estampadas e golas.
import * as THREE from 'three';

const mat = (cor, o = {}) => new THREE.MeshStandardMaterial({ color: cor, roughness: .6, ...o });
const metal = mat('#cfd4da', { metalness: .9, roughness: .24 });
const fosco = mat('#8e949c', { metalness: .8, roughness: .45 });
const preto = mat('#17171b', { roughness: .38 });
const branco = mat('#f4f1ea', { roughness: .8 });
const dourado = mat('#c9a44a', { metalness: .8, roughness: .3 });
const madeira = mat('#7a4a26', { roughness: .5 });

function peca(geo, m, x, y, z, pai) {
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, z);
  geo.computeBoundingSphere(); o.castShadow = geo.boundingSphere.radius > .03; o.receiveShadow = true;
  pai.add(o); return o;
}
const bola = (r, m, x, y, z, pai) => peca(new THREE.SphereGeometry(r, 14, 10), m, x, y, z, pai);
const cil = (r1, r2, h, m, x, y, z, pai, s = 24) => peca(new THREE.CylinderGeometry(r1, r2, h, s), m, x, y, z, pai);
const giro = (pts, m, x, y, z, pai, s = 36) => peca(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), s), m, x, y, z, pai);
const aro = (r, t, m, x, y, z, pai, arco = Math.PI * 2) => peca(new THREE.TorusGeometry(r, t, 10, 36, arco), m, x, y, z, pai);

// chapa recortada: pontos no plano, com espessura e bordas chanfradas
function chapa(pontos, esp, bisel) {
  const s = new THREE.Shape(pontos.map(([a, b]) => new THREE.Vector2(a, b)));
  const g = new THREE.ExtrudeGeometry(s, { depth: esp, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -esp / 2);
  return g;
}
const deitada = (pts, esp, bisel) => chapa(pts, esp, bisel).rotateX(Math.PI / 2);   // pontos = (x, z)
const emPe = (pts, esp, bisel) => chapa(pts, esp, bisel).rotateY(-Math.PI / 2);     // pontos = (z, y)

function etiqueta(texto, fundo, tinta, w, h) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = fundo; g.fillRect(0, 0, 128, 128); g.fillStyle = tinta;
  g.font = `bold ${texto.length > 2 ? 34 : 96}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texto, 64, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .5 }));
}

// ---------- pentes da maquininha ----------
export const COR_PENTE = ['#17171b', '#8a8f98', '#c9353b', '#e2719a', '#2f6fc9', '#2f9e5a', '#d9a21f', '#18a3a8', '#7b3fa8', '#7a4a2a', '#d8661f', '#23367a', '#8fbf2f', '#e8e4da', '#3a3d45'];
export function penteGuia(i, { num, mm, orelha }) {
  const g = new THREE.Group();
  if (!i) { // só a lâmina
    peca(deitada([[-.023, -.004], [.023, -.004], [.021, .012], [-.021, .012]], .004, .0007), metal, 0, .004, 0, g);
    for (let k = 0; k < 19; k++) peca(deitada([[-.0008, 0], [.0008, 0], [.00025, -.012], [-.00025, -.012]], .0016, .0002), metal, -.0216 + k * .0024, .0045, -.004, g);
    for (const x of [-.011, .011]) { cil(.0028, .0028, .0016, fosco, x, .0072, .005, g, 16); peca(new THREE.BoxGeometry(.004, .0004, .0007), preto, x, .0082, .005, g); }
    return g;
  }
  const h = .009 + mm * .00092, cor = mat(COR_PENTE[i], { roughness: .32 });
  // dentes: perfil inclinado, ponta arredondada e costas curvas
  const perfil = [[-.024, .002], [-.0225, .006], [-.013, h * .72 + .004], [-.0075, h + .004], [-.0035, h + .0045], [.001, h * .9 + .004], [.008, h * .55 + .005], [.017, h * .22 + .005], [.021, .007], [.021, .002], [.012, .004], [-.014, .004]];
  const dente = emPe(perfil, .0017, .00045);
  // nos pentes de orelha os dentes vão ficando mais altos de um lado para o outro
  for (let k = 0; k < 13; k++) peca(dente, cor, -.0264 + k * .0044, 0, 0, g).scale.y = orelha ? .45 + (orelha > 0 ? k : 12 - k) * .085 : 1;
  // travessas, laterais de encaixe e presilha
  peca(deitada([[-.0285, .012], [.0285, .012], [.027, .023], [-.027, .023]], .0042, .0007), cor, 0, .0035, 0, g);
  peca(new THREE.CylinderGeometry(.0022, .0022, .056, 12).rotateZ(Math.PI / 2), cor, 0, .0045, -.017, g);
  for (const s of [-1, 1]) {
    peca(emPe([[-.019, 0], [.024, 0], [.024, .011], [.013, .012], [.002, .007], [-.019, .006]], .0022, .0006), cor, s * .0292, 0, 0, g);
    bola(.0017, cor, s * .0306, .0065, .016, g);
  }
  peca(deitada([[-.007, .021], [.007, .021], [.0055, .033], [-.0055, .033]], .0022, .0006), cor, 0, .005, 0, g);
  for (let k = 0; k < 3; k++) peca(new THREE.BoxGeometry(.009, .0008, .0012), cor, 0, .0068, .025 + k * .0028, g);
  const n = etiqueta(num, '#f4efe0', '#1c120c', .0095, .0095); n.rotation.x = -Math.PI / 2; n.position.set(0, .0064, .0175); g.add(n);
  return g;
}

// ---------- pente que encaixa na tesoura de desbaste ----------
export function penteTesoura(i, { num, mm }) {
  const g = new THREE.Group();
  if (!i) return g;
  const cor = mat(COR_PENTE[i], { roughness: .32 }), h = .006 + mm * .00045;
  peca(new THREE.BoxGeometry(.012, .005, .082), cor, 0, .004, -.044, g);
  for (let k = 0; k < 15; k++) peca(new THREE.BoxGeometry(.009, .002, .0022), cor, .0095, .003, -.008 - k * .0052, g);
  for (let k = 0; k < 15; k++) peca(new THREE.BoxGeometry(.0022, h, .0022), cor, 0, -.006 - h / 2, -.008 - k * .0052, g);
  peca(new THREE.BoxGeometry(.014, .002, .014), cor, 0, -.003, -.004, g);
  const n = etiqueta(num, '#f4efe0', '#1c120c', .01, .01); n.rotation.x = -Math.PI / 2; n.position.set(0, -.0015, -.004); g.add(n);
  return g;
}

// ---------- pente de mão: metade fino, metade grosso ----------
export function penteDeMao() {
  const g = new THREE.Group(), pts = [[-.099, .012], [-.099, -.006], [-.097, -.037]];
  let x = -.095;
  const dente = (passo, larg, fim) => { pts.push([x, -.011], [x + passo - larg, -.011], [x + passo - larg * .9, fim], [x + passo - larg * .5, fim - .0015], [x + passo - larg * .1, fim]); x += passo; };
  for (let i = 0; i < 34; i++) dente(.0027, .0012, -.0385);
  for (let i = 0; i < 20; i++) dente(.0047, .0022, -.0385);
  pts.push([x, -.011], [x + .002, -.037], [x + .0045, -.006], [x + .0045, .012], [x, .018], [-.095, .018]);
  const casco = mat('#3a1d10', { roughness: .22, metalness: .1 });
  peca(deitada(pts, .0032, .0006), casco, .001, 0, 0, g);
  peca(new THREE.CapsuleGeometry(.0032, .186, 6, 16).rotateZ(Math.PI / 2), casco, 0, 0, .014, g);
  for (let i = 0; i < 2; i++) peca(new THREE.BoxGeometry(.16, .0006, .0009), dourado, 0, .0034, .004 + i * .004, g);
  return g;
}

// ---------- tesoura e navalha ----------
export function tesoura(desbaste) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const b = new THREE.Group(); b.userData.lado = s; g.add(b);
    peca(deitada([[0, .006], [-s * .0065, .002], [-s * .0058, -.03], [-s * .002, -.078], [0, -.09], [s * .0012, -.06], [s * .0015, 0]], .0022, .0008), metal, 0, s * .0016, 0, b);
    if (desbaste && s > 0) for (let i = 0; i < 22; i++) peca(new THREE.BoxGeometry(.0034, .0018, .0014), metal, -.0064 + i * .00012, .0016, -.008 - i * .0029, b);
    const haste = new THREE.CatmullRomCurve3([[0, 0, .004], [s * .006, 0, .022], [s * .015, 0, .036], [s * .02, 0, .044]].map(p => new THREE.Vector3(...p)));
    peca(new THREE.TubeGeometry(haste, 20, .0028, 10), metal, 0, 0, 0, b);
    const anel = aro(.0165, .0038, desbaste ? preto : metal, s * .023, 0, .06, b); anel.rotation.x = Math.PI / 2; anel.scale.y = 1.12;
    if (s > 0) { const apoio = new THREE.CatmullRomCurve3([[.035, 0, .07], [.043, 0, .078], [.047, 0, .088]].map(p => new THREE.Vector3(...p))); peca(new THREE.TubeGeometry(apoio, 12, .0022, 8), metal, 0, 0, 0, b); bola(.0026, metal, .047, 0, .088, b); }
  }
  cil(.0055, .0055, .008, dourado, 0, 0, 0, g, 24);
  peca(new THREE.BoxGeometry(.008, .0012, .0014), preto, 0, .0045, 0, g);
  g.userData.abre = v => g.children.forEach(c => { if (c.userData.lado) c.rotation.y = c.userData.lado * v; });
  g.userData.abre(.2);
  return g;
}
export function navalha() {
  const g = new THREE.Group();
  peca(emPe([[-.092, -.012], [-.088, .012], [-.06, .014], [-.014, .011], [0, .004], [.012, .012], [.02, .011], [.006, -.001], [-.01, -.008], [-.05, -.014]], .0016, .0006), metal, 0, 0, 0, g);
  peca(emPe([[-.09, -.004], [-.016, -.003], [-.016, .0075], [-.088, .008]], .0032, .0003), fosco, 0, .001, 0, g);
  const cabo = new THREE.Group(); cabo.rotation.x = .2; cabo.position.y = -.008; g.add(cabo);
  for (const s of [-1, 1]) peca(emPe([[-.004, -.005], [.03, -.009], [.08, -.008], [.1, -.002], [.096, .006], [.06, .006], [.02, .008], [-.004, .007]], .0022, .001), preto, s * .0038, 0, 0, cabo);
  for (const z of [.002, .052, .09]) cil(.0024, .0024, .013, dourado, 0, 0, z, cabo, 12).rotation.z = Math.PI / 2;
  return g;
}

// ---------- itens novos ----------
export function itemExtra(id) {
  const g = new THREE.Group();
  if (id === 'presilha') {
    for (const [x, cor] of [[-.026, '#c9353b'], [0, '#2f6fc9'], [.026, '#d9a21f']]) {
      const m = mat(cor, { roughness: .3 }), p = new THREE.Group(); p.position.x = x; p.rotation.y = x * 4; g.add(p);
      for (const s of [-1, 1]) {
        peca(deitada([[-.004, .03], [.004, .03], [.0065, .004], [.0025, -.044], [0, -.048], [-.0025, -.044], [-.0065, .004]], .002, .0006), m, 0, s * .004, 0, p);
        for (let k = 0; k < 7; k++) peca(new THREE.ConeGeometry(.0011, .004, 6), m, 0, s * .0018, -.006 - k * .0055, p).rotation.x = s > 0 ? Math.PI : 0;
      }
      cil(.0032, .0032, .012, metal, 0, 0, .005, p, 12).rotation.z = Math.PI / 2;
    }
  } else if (id === 'medidor') {
    peca(deitada([[-.055, -.013], [.055, -.013], [.055, .013], [-.055, .013]], .004, .001), mat('#e0b22a', { roughness: .35 }), 0, 0, 0, g);
    for (let i = 0; i <= 40; i++) peca(new THREE.BoxGeometry(.0006, .0006, i % 10 ? (i % 5 ? .004 : .006) : .009), preto, -.05 + i * .0025, .0034, -.01 + (i % 10 ? (i % 5 ? .001 : .002) : .0035), g);
    const visor = etiqueta('mm', '#9fc6a4', '#10251a', .03, .012); visor.rotation.x = -Math.PI / 2; visor.position.set(.012, .0042, .006); g.add(visor);
    peca(deitada([[-.004, -.022], [.004, -.022], [.004, .016], [-.004, .016]], .006, .001), metal, -.052, 0, 0, g);
    for (const x of [-.025, -.012]) cil(.0042, .0042, .002, x < -.02 ? preto : metal, x, .004, .006, g, 16);
  } else if (id === 'toalha') {
    const pano = mat('#f1ece0', { roughness: 1 }), listra = mat('#2f6fc9', { roughness: 1 });
    cil(.026, .026, .105, pano, 0, 0, 0, g, 32).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) {
      for (let k = 1; k <= 3; k++) aro(k * .0072, .0022, pano, s * .053, 0, 0, g).rotation.y = Math.PI / 2;
      aro(.026, .0016, listra, s * .032, 0, 0, g).rotation.y = Math.PI / 2;
    }
  } else if (id === 'espuma') {
    giro([[0, -.02], [.022, -.02], [.034, .004], [.038, .022], [.034, .022], [.03, .006], [0, -.008]], mat('#e8e4da', { roughness: .15 }), -.018, .002, 0, g);
    for (let i = 0; i < 40; i++) { const a = i * 2.4, r = .028 * Math.sqrt(i / 40); bola(.006 + (i % 3) * .0012, branco, -.018 + Math.cos(a) * r, .014 + (1 - r / .028) * .009, Math.sin(a) * r, g); }
    const p = new THREE.Group(); p.position.set(.035, .012, 0); p.rotation.z = -.25; g.add(p);
    giro([[0, -.028], [.012, -.028], [.013, -.02], [.008, -.008], [.011, .004], [.0105, .008], [0, .008]], madeira, 0, 0, 0, p);
    aro(.0108, .0014, metal, 0, .008, 0, p).rotation.x = Math.PI / 2;
    for (let i = 0; i < 90; i++) { const a = i * 2.4, r = .009 * Math.sqrt(i / 90); cil(.00025, .0007, .026, mat('#d8c7a0'), Math.cos(a) * r * 1.4, .02 - r, Math.sin(a) * r * 1.4, p, 4).rotation.set(Math.sin(a) * r * 30, 0, -Math.cos(a) * r * 30); }
  } else if (id === 'locao') {
    const vidro = mat('#2f9fb0', { transparent: true, opacity: .8, roughness: .06 });
    peca(deitada([[-.022, -.013], [.022, -.013], [.022, .013], [-.022, .013]], .07, .006), vidro, 0, .035, 0, g);
    cil(.008, .01, .014, vidro, 0, .083, 0, g); cil(.012, .012, .02, dourado, 0, .099, 0, g);
    const r = etiqueta('PÓS', '#f3e8c8', '#5a2a1c', .032, .036); r.position.set(0, .036, .0198); g.add(r);
  } else if (id === 'talco') {
    giro([[0, 0], [.03, 0], [.033, .004], [.033, .06], [.028, .068], [.012, .072], [.012, .08], [0, .082]], mat('#e79ab0', { roughness: .35 }), 0, 0, 0, g);
    for (let i = 0; i < 9; i++) bola(.0014, preto, Math.cos(i * 2.4) * .007 * Math.sqrt(i / 9), .0825, Math.sin(i * 2.4) * .007 * Math.sqrt(i / 9), g);
    for (const y of [.008, .056]) aro(.0335, .0014, dourado, 0, y, 0, g).rotation.x = Math.PI / 2;
    const r = etiqueta('TALCO', '#fff4f0', '#8a2a4a', .034, .028); r.position.set(0, .033, .0336); g.add(r);
  } else if (id === 'espelhoMao') {
    const moldura = mat('#5a1f1a', { roughness: .3 });
    cil(.05, .05, .008, moldura, 0, 0, -.03, g, 48);
    aro(.049, .0045, dourado, 0, .004, -.03, g).rotation.x = Math.PI / 2;
    cil(.045, .045, .002, mat('#dfeef2', { metalness: 1, roughness: .05 }), 0, .0045, -.03, g, 48);
    peca(new THREE.CapsuleGeometry(.008, .06, 6, 16).rotateX(Math.PI / 2), moldura, 0, 0, .052, g);
    for (const z of [.022, .086]) aro(.0085, .0018, dourado, 0, 0, z, g);
  } else if (id === 'cafe') {
    const louca = mat('#f6f2ea', { roughness: .18 });
    giro([[0, 0], [.04, .001], [.048, .008], [.046, .009], [.036, .004], [0, .004]], louca, 0, 0, 0, g, 48);
    giro([[0, .006], [.019, .006], [.026, .02], [.028, .048], [.025, .048], [.023, .022], [0, .014]], louca, 0, 0, 0, g, 48);
    aro(.0125, .0032, louca, .03, .029, 0, g);
    cil(.0243, .0243, .001, mat('#3a1c0c', { roughness: .1 }), 0, .043, 0, g, 40);
    aro(.0266, .0008, dourado, 0, .048, 0, g).rotation.x = Math.PI / 2;
  } else if (id === 'gola') {
    for (let i = 0; i < 5; i++) aro(.03 - i * .0005, .0035, branco, 0, i * .0062 + .004, 0, g).rotation.x = Math.PI / 2;
    cil(.012, .012, .034, mat('#b9925c'), 0, .017, 0, g);
    peca(deitada([[0, .027], [.042, .03], [.042, .034], [0, .0335]], .03, .0004), branco, 0, .018, 0, g);
  }
  else if (id === 'chapinha' || id === 'babyliss') {
    const corpo = mat(id === 'chapinha' ? '#5a2a7a' : '#1d5a6a', { roughness: .25 });
    if (id === 'chapinha') for (const s of [-1, 1]) {
      const b = new THREE.Group(); b.rotation.x = s * .09; b.position.y = s * .006; g.add(b);
      peca(deitada([[-.011, .075], [.011, .075], [.013, -.06], [.008, -.075], [-.008, -.075], [-.013, -.06]], .006, .002), corpo, 0, 0, 0, b);
      peca(new THREE.BoxGeometry(.018, .0015, .075), metal, 0, -s * .0045, -.03, b);
    } else {
      cil(.008, .01, .1, metal, 0, 0, -.05, g).rotation.x = Math.PI / 2;
      peca(new THREE.CapsuleGeometry(.013, .06, 6, 16).rotateX(Math.PI / 2), corpo, 0, 0, .045, g);
      peca(deitada([[-.004, .012], [.004, .012], [.003, -.095], [-.003, -.095]], .002, .001), metal, 0, .012, 0, g);
      bola(.009, preto, 0, 0, -.102, g);
    }
    cil(.003, .003, .03, preto, 0, 0, .095, g, 8).rotation.x = Math.PI / 2;
  } else if (id === 'esponja') {
    const esp = mat('#2a2a30', { roughness: 1 });
    peca(new THREE.BoxGeometry(.085, .032, .055), esp, 0, 0, 0, g);
    for (let i = 0; i < 8; i++) for (let k = 0; k < 5; k++) bola(.0052, mat('#15151a', { roughness: 1 }), -.037 + i * .0105, .016, -.022 + k * .011, g);
    peca(new THREE.BoxGeometry(.085, .008, .055), mat('#e0b22a'), 0, -.02, 0, g);
  } else if (id === 'pomada') {
    giro([[0, 0], [.036, 0], [.04, .004], [.04, .03], [.036, .034], [0, .034]], mat('#14141a', { roughness: .25 }), 0, 0, 0, g);
    cil(.035, .035, .006, mat('#c9353b', { roughness: .3 }), 0, .037, 0, g);
    const r = etiqueta('POMADA', '#14141a', '#f3dfa8', .045, .045); r.rotation.x = -Math.PI / 2; r.position.y = .0405; g.add(r);
  } else if (id === 'descolorante') {
    giro([[0, 0], [.032, 0], [.038, .03], [.04, .036], [.036, .036], [.03, .008], [0, .006]], mat('#7a3fb0', { roughness: .4 }), 0, 0, 0, g);
    cil(.031, .028, .006, mat('#dfe8ff', { roughness: .7 }), 0, .022, 0, g);
    const p = new THREE.Group(); p.position.set(.008, .045, .01); p.rotation.set(-.5, 0, -.5); g.add(p);
    cil(.0045, .006, .09, preto, 0, .03, 0, p, 10);
    peca(new THREE.BoxGeometry(.03, .026, .005), mat('#dfe8ff'), 0, -.028, 0, p);
  } else if (id === 'escova') {
    peca(deitada([[-.019, .04], [.019, .04], [.021, -.045], [.012, -.06], [-.012, -.06], [-.021, -.045]], .012, .004), madeira, 0, 0, 0, g);
    peca(new THREE.CapsuleGeometry(.009, .05, 6, 14).rotateX(Math.PI / 2), madeira, 0, 0, .072, g);
    for (let i = 0; i < 6; i++) for (let k = 0; k < 14; k++) cil(.0004, .0006, .018, preto, -.015 + i * .006, .018, -.05 + k * .0066, g, 4);
  } else if (id === 'radio') {
    peca(deitada([[-.085, -.03], [.085, -.03], [.085, .03], [-.085, .03]], .085, .01), mat('#8a3a22', { roughness: .4 }), 0, .055, 0, g);
    for (let i = 0; i < 7; i++) peca(new THREE.BoxGeometry(.07, .004, .002), preto, -.035, .028 + i * .009, .042, g);
    const d = etiqueta('FM', '#f3e3b0', '#5a2a1c', .05, .03); d.position.set(.042, .068, .0415); g.add(d);
    for (const x of [.028, .058]) cil(.01, .01, .012, dourado, x, .033, .044, g).rotation.x = Math.PI / 2;
    cil(.0015, .0015, .14, metal, .06, .15, -.01, g, 8).rotation.z = -.35;
  } else if (id === 'ventilador') {
    giro([[0, 0], [.055, 0], [.05, .012], [.012, .02], [.008, .075], [0, .078]], mat('#2f7d6a', { roughness: .3 }), 0, 0, 0, g);
    cil(.018, .022, .045, mat('#2f7d6a', { roughness: .3 }), 0, .11, -.012, g).rotation.x = Math.PI / 2;
    const helice = new THREE.Group(); helice.name = 'helice'; helice.position.set(0, .11, .018); g.add(helice);
    for (let i = 0; i < 4; i++) { const p = new THREE.Group(); p.rotation.z = i * Math.PI / 2; helice.add(p); peca(new THREE.SphereGeometry(.022, 14, 8), metal, 0, .026, 0, p).scale.set(.8, 1.2, .08); }
    for (const r of [.025, .042, .056]) aro(r, .0012, metal, 0, .11, .034, g);
    for (let i = 0; i < 8; i++) peca(new THREE.BoxGeometry(.114, .0014, .0014), metal, 0, .11, .034, g).rotation.z = i * Math.PI / 8;
  }
  return g;
}

// ---------- capas estampadas ----------
export const CAPAS = [
  { id: 'branca', nome: 'Branca', fundo: '#e9e6df' },
  { id: 'preta', nome: 'Preta da casa', fundo: '#1c1a1e' },
  { id: 'listras', nome: 'Listras de barbearia', fundo: '#f1ede2' },
  { id: 'xadrez', nome: 'Xadrez', fundo: '#8f2f2a' },
  { id: 'bolinhas', nome: 'Bolinhas', fundo: '#1f4f86' },
  { id: 'bigodes', nome: 'Bigodes', fundo: '#e7d9b4' },
  { id: 'tesouras', nome: 'Tesouras', fundo: '#2f5d50' },
  { id: 'estrelas', nome: 'Céu estrelado', fundo: '#151a44' },
  { id: 'camuflada', nome: 'Camuflada', fundo: '#5d6b3a' },
  { id: 'oncinha', nome: 'Oncinha', fundo: '#d9a441' },
  { id: 'dino', nome: 'Dinossauros', fundo: '#8fd06a' },
  { id: 'futebol', nome: 'Futebol', fundo: '#2f8a3e' },
  { id: 'flores', nome: 'Flores', fundo: '#f0b8c8' },
  { id: 'arcoiris', nome: 'Arco-íris', fundo: '#ffffff' },
];
export const GOLAS = [
  { id: 'papel', nome: 'Gola de papel' },
  { id: 'silicone', nome: 'Gola de silicone' },
  { id: 'toalha', nome: 'Toalha no pescoço' },
];

const circulo = (c, x, y, r, cor) => { c.fillStyle = cor; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
const elipse = (c, x, y, a, b, cor, giro = 0) => { c.fillStyle = cor; c.beginPath(); c.ellipse(x, y, a, b, giro, 0, Math.PI * 2); c.fill(); };
// repete um desenho em fileiras alternadas
function espalha(passoX, passoY, desenha) {
  let n = 0;
  for (let j = 0; j * passoY < 512 + passoY; j++) for (let i = 0; i * passoX < 1024; i++) desenha(i * passoX + (j % 2) * passoX / 2, j * passoY + passoY / 3, n++);
}
function sorte(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }

const DESENHO = {
  preta(c) {
    c.strokeStyle = '#d8a23a'; c.lineWidth = 6; for (const y of [440, 462]) { c.beginPath(); c.moveTo(0, y); c.lineTo(1024, y); c.stroke(); }
    c.fillStyle = '#f3dfa8'; c.textAlign = 'center'; c.font = 'bold 54px Georgia, serif'; c.fillText('FIO A FIO', 512, 300); c.font = '26px Georgia, serif'; c.fillText('·  SALÃO  ·', 512, 342);
  },
  listras(c) { c.save(); for (let x = -600; x < 1100; x += 96) { for (const [d, cor] of [[0, '#b3342c'], [40, '#21467e']]) { c.fillStyle = cor; c.beginPath(); c.moveTo(x + d, 0); c.lineTo(x + d + 26, 0); c.lineTo(x + d + 538, 512); c.lineTo(x + d + 512, 512); c.fill(); } } c.restore(); },
  xadrez(c) { for (let x = 0; x < 1024; x += 64) { c.fillStyle = 'rgba(10,8,8,.45)'; c.fillRect(x, 0, 32, 512); c.fillStyle = '#e8d7a0'; c.fillRect(x + 46, 0, 3, 512); } for (let y = 0; y < 512; y += 64) { c.fillStyle = 'rgba(10,8,8,.45)'; c.fillRect(0, y, 1024, 32); c.fillStyle = '#e8d7a0'; c.fillRect(0, y + 46, 1024, 3); } },
  bolinhas(c) { espalha(78, 70, (x, y) => circulo(c, x, y, 17, '#f4efe0')); },
  bigodes(c) { c.fillStyle = '#3a2113'; espalha(128, 96, (x, y) => { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + s * 14, y - 18, x + s * 34, y - 6, x + s * 40, y - 14); c.bezierCurveTo(x + s * 42, y + 10, x + s * 16, y + 20, x, y + 6); c.fill(); } }); },
  tesouras(c) { c.strokeStyle = '#f0e6c8'; c.lineWidth = 6; c.lineCap = 'round'; espalha(128, 112, (x, y, n) => { c.save(); c.translate(x, y); c.rotate(n * 1.3); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 22, -30); c.lineTo(-s * 10, 14); c.stroke(); c.beginPath(); c.arc(-s * 16, 24, 11, 0, 7); c.stroke(); } c.restore(); }); },
  estrelas(c) { const r = sorte(7); for (let i = 0; i < 500; i++) circulo(c, r() * 1024, r() * 512, r() * 2, '#cfd8ff'); espalha(170, 130, (x, y, n) => { c.fillStyle = '#ffd24a'; c.beginPath(); const R = 18 + n % 3 * 6; for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, q = k % 2 ? R * .45 : R; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); }); circulo(c, 700, 150, 46, '#f4efd0'); circulo(c, 720, 138, 42, '#151a44'); },
  camuflada(c) { const r = sorte(31); for (let i = 0; i < 260; i++) { const x = r() * 1024, y = r() * 512, cor = ['#3d4a26', '#8a8456', '#2a2417'][i % 3]; for (let k = 0; k < 5; k++) elipse(c, x + (r() - .5) * 60, y + (r() - .5) * 36, 14 + r() * 24, 8 + r() * 14, cor, r() * 3); } },
  oncinha(c) { const r = sorte(11); espalha(72, 60, (x, y) => { x += (r() - .5) * 26; y += (r() - .5) * 22; elipse(c, x, y, 13, 10, '#b97a1f', r() * 3); c.strokeStyle = '#24160a'; c.lineWidth = 8; for (let k = 0; k < 3; k++) { const a = k * 2.1 + r(); c.beginPath(); c.arc(x, y, 17, a, a + 1.2); c.stroke(); } }); },
  dino(c) { espalha(170, 140, (x, y, n) => { const cor = ['#2f7d4a', '#7b4fa8', '#d8661f'][n % 3]; elipse(c, x, y, 32, 21, cor); c.strokeStyle = cor; c.lineWidth = 15; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 20, y - 8); c.quadraticCurveTo(x + 42, y - 18, x + 42, y - 40); c.stroke(); elipse(c, x + 48, y - 43, 14, 10, cor); c.beginPath(); c.moveTo(x - 24, y); c.quadraticCurveTo(x - 50, y + 4, x - 60, y - 16); c.stroke(); for (const d of [-14, 14]) c.fillRect(x + d - 6, y + 10, 12, 24); circulo(c, x + 52, y - 46, 3, '#ffffff'); for (let k = 0; k < 4; k++) circulo(c, x - 18 + k * 11, y - 20 - (k % 2) * 3, 6, cor); }); },
  futebol(c) { c.fillStyle = 'rgba(255,255,255,.08)'; for (let x = 0; x < 1024; x += 128) c.fillRect(x, 0, 64, 512); espalha(146, 128, (x, y) => { circulo(c, x, y, 30, '#f4f4f0'); c.fillStyle = '#16161a'; const pent = (px, py, r) => { c.beginPath(); for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; c.lineTo(px + Math.cos(a) * r, py + Math.sin(a) * r); } c.fill(); }; pent(x, y, 10); for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; pent(x + Math.cos(a) * 24, y + Math.sin(a) * 24, 6); } }); },
  flores(c) { espalha(104, 92, (x, y, n) => { const cor = ['#ffffff', '#b3305a', '#f2c23a'][n % 3]; for (let k = 0; k < 6; k++) elipse(c, x + Math.cos(k) * 16, y + Math.sin(k * 1.047) * 16, 13, 8, cor, k * 1.047); circulo(c, x, y, 8, '#6a3a1a'); elipse(c, x + 36, y + 24, 14, 6, '#3f8a4a', .6); }); },
  arcoiris(c) { ['#e2463f', '#f08a2a', '#f4cf34', '#4ab35a', '#3a86d8', '#4a52b8', '#8a4ab0'].forEach((cor, i) => { c.fillStyle = cor; c.fillRect(0, i * 512 / 7, 1024, 512 / 7 + 1); }); },
};

const telas = {};
export function estampa(id) {
  if (!telas[id]) {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512;
    const c = cv.getContext('2d');
    c.fillStyle = CAPAS.find(k => k.id === id).fundo; c.fillRect(0, 0, 1024, 512);
    DESENHO[id]?.(c);
    telas[id] = cv;
  }
  return telas[id];
}
const texturas = {};
export function texturaCapa(id) {
  if (!texturas[id]) { texturas[id] = new THREE.CanvasTexture(estampa(id)); texturas[id].colorSpace = THREE.SRGBColorSpace; texturas[id].anisotropy = 8; }
  return texturas[id];
}

// gola no pescoço, no espaço da cabeça do cliente
export function golaNoPescoco(id) {
  const g = new THREE.Group();
  const anel = (pts, m, franze = 0, n = 96) => {
    const geo = new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), n);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 1 + franze * Math.sin(Math.atan2(p.getX(i), p.getZ(i)) * 30 + p.getY(i) * 500); p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); }
    geo.computeVertexNormals();
    const o = peca(geo, m, 0, 0, -.01, g); m.side = THREE.DoubleSide; return o;
  };
  if (id === 'papel') anel([[.075, -.15], [.064, -.137], [.056, -.122], [.0525, -.105]], mat('#fbf8f0', { roughness: 1 }), .03);
  else if (id === 'silicone') {
    const m = mat('#b3342c', { roughness: .35 });
    anel([[.118, -.165], [.098, -.146], [.066, -.135], [.055, -.118], [.053, -.108]], m);
    for (const [r, y] of [[.098, -.146], [.116, -.163]]) aro(r, .0028, m, 0, y, -.01, g).rotation.x = Math.PI / 2;
  } else {
    const m = mat('#f1ece0', { roughness: 1 });
    anel([[.092, -.155], [.08, -.138], [.064, -.128], [.054, -.112]], m, .012);
    for (const [r, y] of [[.066, -.133], [.058, -.118]]) aro(r, .008, m, 0, y, -.01, g).rotation.x = Math.PI / 2;
  }
  g.scale.set(1.5, 1, 1.5);                     // em volta do pescoço de verdade
  return g;
}

// toalha quente enrolada no queixo
export function toalhaNoRosto(R) {
  const geo = new THREE.LatheGeometry([[.9, -.86], [1.1, -.74], [1.17, -.56], [1.12, -.42], [1.17, -.36], [1.1, -.3]].map(([a, b]) => new THREE.Vector2(a * R, b * R)), 64, -2.1, 4.2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1 + .025 * Math.sin(Math.atan2(p.getX(i), p.getZ(i)) * 13 + p.getY(i) * 260); p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat('#f1ece0', { roughness: 1, side: THREE.DoubleSide }));
}
