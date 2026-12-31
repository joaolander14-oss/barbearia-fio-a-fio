// Mãos: palma, três falanges por dedo com nós, unhas, polegar, e antebraço com manga.
import * as THREE from 'three';

export const peleBarbeiro = new THREE.MeshStandardMaterial({ color: '#b97f55', roughness: .62 });
export const unhaMat = new THREE.MeshStandardMaterial({ color: '#d8a48c', roughness: .28 });
const manga = new THREE.MeshStandardMaterial({ color: '#23262d', roughness: .85 });
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const EIXO = V(0, 1, 0);

// falange: cilindro afilado com nó arredondado na ponta
export function osso(a, b, ra, rb, m, pai) {
  const d = b.clone().sub(a), L = d.length();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(rb, ra, L, 16, 2, true), m);
  c.position.copy(a).addScaledVector(d, .5); c.quaternion.setFromUnitVectors(EIXO, d.normalize()); c.castShadow = true; pai.add(c);
  for (const [p, r] of [[a, ra * 1.05], [b, rb]]) { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 7), m); s.position.copy(p); pai.add(s); }
}
function dedo(pontos, raios, m, pai) {
  for (let i = 0; i < pontos.length - 1; i++) osso(pontos[i], pontos[i + 1], raios[i], raios[i + 1], m, pai);
  const fim = pontos[pontos.length - 1], antes = pontos[pontos.length - 2];
  const u = new THREE.Mesh(new THREE.SphereGeometry(raios[raios.length - 1] * .82, 8, 6), unhaMat);
  u.position.copy(fim).lerp(antes, .25); u.position.y += raios[raios.length - 1] * .68;
  u.scale.set(.8, .34, 1.25); u.lookAt(u.position.clone().add(fim.clone().sub(antes))); pai.add(u);
}

// dedos apontam para -z, palma virada para -y. curva = quanto os dedos fecham
export function mao(curva, polegar = 1, m = peleBarbeiro) {
  const g = new THREE.Group();
  const palma = new THREE.Mesh(new THREE.SphereGeometry(1, 19, 13), m);
  palma.scale.set(.0255, .0115, .031); palma.position.z = .002; palma.castShadow = true; g.add(palma);
  const monte = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), m);
  monte.scale.set(.011, .0095, .019); monte.position.set(.014 * polegar, -.004, .008); g.add(monte);
  osso(V(0, 0, .012), V(0, 0, .042), .0165, .0158, m, g);                       // pulso
  for (let i = 0; i < 4; i++) {
    const x = -.0172 + i * .0115, comp = [.92, 1, .96, .78][i];
    const a = V(x, .001, -.021);
    const b = a.clone().add(V(x * .03, -.009 * curva, -.0185 * comp));
    const c = b.clone().add(V(x * .02, -.013 * curva, (-.0145 + .008 * curva) * comp));
    const d = c.clone().add(V(x * .01, -.012 * curva, (-.0115 + .011 * curva) * comp));
    dedo([a, b, c, d], [.0064, .0057, .0051, .0043], m, g);
  }
  const p0 = V(.017 * polegar, -.004, .012), p1 = V(.033 * polegar, -.008, -.006);
  const p2 = V(.037 * polegar, -.01 - .012 * curva, -.022), p3 = V(.033 * polegar, -.013 - .017 * curva, -.036);
  dedo([p0, p1, p2, p3], [.0098, .0082, .0067, .0053], m, g);
  return g;
}

export function antebraco(cena) {
  const g = new THREE.Group(); cena.add(g);
  // do cotovelo (-.5) ao pulso (+.5)
  const perfil = [[.0285, -.5], [.0275, -.3], [.0245, -.05], [.0195, .22], [.0158, .42], [.0162, .5]].map(([r, y]) => new THREE.Vector2(r, y));
  const a = new THREE.Mesh(new THREE.LatheGeometry(perfil, 32), peleBarbeiro); a.castShadow = true; g.add(a);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(.029, .034, .6, 32, 1, true), manga); m.position.y = -.21; g.add(m);
  for (const [y, r] of [[.09, .029], [.065, .0302]]) { const barra = new THREE.Mesh(new THREE.TorusGeometry(r, .0028, 6, 24), manga); barra.position.y = y; barra.rotation.x = Math.PI / 2; barra.scale.z = 2.2; g.add(barra); }
  g.liga = (pulso, cotovelo) => {
    const d = pulso.clone().sub(cotovelo), L = d.length();
    g.position.copy(pulso).addScaledVector(d, -.5); g.scale.set(1.12, L, 1.12);
    g.quaternion.setFromUnitVectors(EIXO, d.normalize());
  };
  return g;
}
