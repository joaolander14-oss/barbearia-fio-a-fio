// A mão do barbeiro fechando em volta de cada item: os dedos dão a volta no cabo, frasco ou pote.
import * as THREE from 'three';
import { peleBarbeiro, unhaMat, osso } from './maos.js';

const V = a => Array.isArray(a) ? new THREE.Vector3(...a) : a.clone();

function unhaEm(ponta, antes, fora, r, g) {
  const u = new THREE.Mesh(new THREE.SphereGeometry(r * .85, 10, 8), unhaMat);
  u.position.copy(ponta).lerp(antes, .3).addScaledVector(fora, r * .68);
  const z = ponta.clone().sub(antes).normalize(), x = new THREE.Vector3().crossVectors(fora, z).normalize(), y = new THREE.Vector3().crossVectors(z, x);
  u.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  u.scale.set(.8, .36, 1.3); g.add(u);
}
const nos = (g, p, r) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), peleBarbeiro); s.position.copy(p); s.castShadow = true; g.add(s); };
function dedo(g, pontos, raios, centro) {
  for (let i = 0; i < pontos.length - 1; i++) osso(pontos[i], pontos[i + 1], raios[i], raios[i + 1], peleBarbeiro, g);
  const n = pontos.length, fora = pontos[n - 1].clone().sub(centro).normalize();
  unhaEm(pontos[n - 1], pontos[n - 2], fora, raios[n - 1], g);
}
// palma: do punho aos nós dos dedos e à base do polegar
function palma(g, punho, nosDedos, basePolegar) {
  for (const k of nosDedos) osso(punho, k, .0118, .0086, peleBarbeiro, g);
  for (let i = 1; i < nosDedos.length; i++) osso(nosDedos[i - 1], nosDedos[i], .0082, .0082, peleBarbeiro, g);
  const meio = punho.clone(); for (const k of nosDedos) meio.addScaledVector(k, .25); meio.sub(punho).multiplyScalar(.5).add(punho);
  osso(punho, meio, .0178, .0135, peleBarbeiro, g);
  osso(punho, basePolegar, .0155, .0108, peleBarbeiro, g);
  osso(basePolegar, nosDedos[0], .0085, .0075, peleBarbeiro, g);
  nos(g, punho, .0162);
}

// envolve um "cilindro": centro C, eixo A (o indicador fica para o lado +A), N = lado onde fica a palma, raio r
export function pegaCilindro({ C, A, N, r, punho }) {
  const g = new THREE.Group();
  C = V(C); A = V(A).normalize(); N = V(N); N.addScaledVector(A, -N.dot(A)).normalize();
  const T = new THREE.Vector3().crossVectors(A, N);
  const ponto = (ang, raio, off) => C.clone().addScaledVector(A, off).addScaledVector(N, Math.cos(ang) * raio).addScaledVector(T, Math.sin(ang) * raio);
  const falanges = [.031, .023, .019], nosDedos = [];
  for (let i = 0; i < 4; i++) {
    const off = (1.5 - i) * .0142, curto = [.96, 1.04, .98, .82][i];
    // em objetos finos só o indicador aperta; os outros enrolam mais por fora
    const raio = (i ? Math.max(r, .0105 + i * .0012) : r) + .0078;
    let ang = .42;
    const pts = [ponto(ang, raio + .0035, off)];
    let resto = 3.9 - ang;
    for (const f of falanges) { const d = Math.min(resto, f * curto / raio, 1.45); ang += d; resto -= d; pts.push(ponto(ang, raio, off)); }
    nosDedos.push(pts[0]);
    dedo(g, pts, [.0087, .0077, .0069, .006], C);
  }
  const rp = Math.max(r, .006) + .0095;
  const W = ponto(-.1, r + .036, -.004).addScaledVector(V(punho || [0, 0, 0]), .042);
  const base = W.clone().lerp(ponto(-.45, rp + .012, .02), .6);
  const p2 = ponto(-.95, rp + .002, .019), p3 = ponto(-.95 - Math.min(1.3, .03 / rp), rp, .022);
  palma(g, W, nosDedos, base);
  dedo(g, [base, p2, p3], [.0118, .0092, .0074], C);
  g.userData.pulso = W;
  return g;
}

// mão com as juntas dadas uma a uma (usada na tesoura, com os dedos dentro dos anéis)
export function pegaLivre({ punho, dedos, polegar }) {
  const g = new THREE.Group(), W = V(punho);
  const ds = dedos.map(d => d.map(V)), p = polegar.map(V), centro = V([0, -.03, .05]);
  palma(g, W, ds.map(d => d[0]), p[0]);
  for (const d of ds) dedo(g, d, [.0087, .0077, .0069, .006].slice(0, d.length), centro);
  dedo(g, p, [.0118, .0094, .0076], centro);
  g.userData.pulso = W;
  return g;
}

export const MAO_TESOURA = {
  punho: [.052, .012, .132],
  polegar: [[.014, .014, .112], [-.02, .013, .083], [-.026, .002, .06]],
  dedos: [
    [[.03, .03, .072], [.008, .028, .044], [-.004, .014, .028], [-.008, .002, .022]],
    [[.043, .028, .08], [.026, .024, .048], [.012, .006, .042]],
    [[.053, .022, .088], [.037, .016, .06], [.024, -.006, .06], [.016, -.008, .066]],
    [[.059, .014, .098], [.052, .006, .088], [.045, -.006, .09]],
  ],
};

// pegada de cada item, nas medidas do próprio modelo
const P = (C, A, N, r, punho) => ({ C, A, N, r, punho });
const ponta = (z, r, x = 0, y = 0) => P([x, y, z], [0, 0, -1], [1, .3, 0], r, [.3, .1, 1]);       // ferramenta deitada no eixo z
const empe = (y, r, z = 0) => P([0, y, z], [0, 1, 0], [1, 0, .15], r, [.35, -.75, .65]);             // frasco ou pote em pé
const pinca = (x, z, r) => P([x, 0, z], [1, 0, 0], [0, .25, 1], r, [.5, -.2, .9]);                   // peça fina atravessada
export const PEGADAS = {
  navalha: ponta(.028, .007), maquina: ponta(.062, .026), acabamento: ponta(.046, .019), pente: pinca(.062, .014, .006),
  chapinha: ponta(.045, .012), babyliss: ponta(.046, .013), escova: ponta(.072, .009), espanador: ponta(.062, .014), espuma: ponta(.014, .011),
  medidor: pinca(.042, .002, .006), presilha: P([0, 0, .02], [0, 0, -1], [1, .3, 0], .006, [.3, .1, 1]),
  spray: empe(-.012, .035, .02), alcool: empe(-.012, .035, .02), gel: empe(0, .04), tinta: empe(0, .028, .02), tonico: empe(-.012, .033),
  locao: empe(.032, .024), talco: empe(.032, .033), pomada: empe(.018, .04), descolorante: empe(.018, .037), gola: empe(.017, .032),
  cafe: P([.044, .029, 0], [0, 1, 0], [1, 0, .25], .004, [.5, -.6, .65]),
  toalha: P([.018, 0, 0], [1, 0, 0], [0, -.6, .8], .027, [.5, -.7, .5]),
  esponja: P([.006, -.004, 0], [1, 0, 0], [0, -.7, .7], .024, [.5, -.6, .6]),
  espelhoMao: empe(-.052, .009),
  secador: P([0, -.052, .048], [0, .96, .28], [1, 0, .3], .018, [.45, -.7, .55]),
};
