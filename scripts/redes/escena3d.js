// Escena 3D del reel de muestra. window.pintar(t) dibuja el instante t (determinista, fotograma a fotograma).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
const W = 1080, H = 1920;
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
R.setSize(W, H); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping;
document.getElementById("c").appendChild(R.domElement);
const escena = new THREE.Scene(); escena.background = new THREE.Color(0x0b1f33); escena.fog = new THREE.Fog(0x0b1f33, 30, 70);
const cam = new THREE.PerspectiveCamera(34, W / H, 0.1, 200);
const cielo = new THREE.HemisphereLight(0xbfdcff, 0x1b2a22, 1.1); escena.add(cielo);
const sol = new THREE.DirectionalLight(0xffffff, 1.8); sol.position.set(7, 14, 10); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -12, right: 12, top: 14, bottom: -8 }); sol.shadow.bias = -0.0005; escena.add(sol);
const lampara = new THREE.PointLight(0xffb45a, 0, 14, 1.6); lampara.position.set(1.6, 3.2, 0.8); escena.add(lampara);

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.65, ...o });
const poner = (m, p, x, y, z) => { m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
const caja = (p, w, h, d, m, x, y, z, r = 0.08) => poner(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m), p, x, y, z);
const bola = (p, r, m, x, y, z) => poner(new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), m), p, x, y, z);
const cil = (p, r1, r2, h, m, x, y, z) => poner(new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 32), m), p, x, y, z);
const capsula = (p, r, l, m, x, y, z) => poner(new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 8, 24), m), p, x, y, z);

const relleno = new THREE.PointLight(0xfff1e0, 16, 14, 1.6); relleno.position.set(0.3, 2.6, 3.6); escena.add(relleno);

// ---------- suelo, jardín y casa cortada ----------
const mundo = new THREE.Group(); escena.add(mundo);
cil(mundo, 9, 9.4, 0.8, mat(0x2f7d55), 0, -0.6, 0).castShadow = false;
cil(mundo, 9.4, 8.2, 1.2, mat(0x6b4a35), 0, -1.6, 0).castShadow = false;
const pared = mat(0xf3e3c6), suelo = mat(0xb9773f), trasera = mat(0xe9c9a0);
caja(mundo, 7.4, 0.3, 4.6, suelo, 0, 0, 0);
caja(mundo, 7.4, 4.2, 0.25, trasera, 0, 2.25, -2.2);
caja(mundo, 0.3, 4.2, 4.6, pared, -3.55, 2.25, 0);
caja(mundo, 0.3, 4.2, 4.6, pared, 3.55, 2.25, 0);
caja(mundo, 7.6, 0.22, 4.7, pared, 0, 4.45, 0);
// ventana con cristal y marco
caja(mundo, 1.9, 1.6, 0.08, mat(0x8fd0ff, { emissive: 0x2a6f9e, emissiveIntensity: 0.6 }), -1.7, 2.7, -2.03);
for (const [w, h, x, y] of [[2.1, 0.14, -1.7, 3.55], [2.1, 0.14, -1.7, 1.85], [0.14, 1.8, -2.7, 2.7], [0.14, 1.8, -0.7, 2.7], [0.08, 1.6, -1.7, 2.7]])
  caja(mundo, w, h, 0.16, mat(0xffffff), x, y, -1.98, 0.03);
// sofá
const tela = mat(0x0d7a63);
caja(mundo, 3.1, 0.55, 1.3, tela, -0.9, 0.55, -0.5, 0.2);
caja(mundo, 3.1, 1.15, 0.4, tela, -0.9, 1.1, -1.05, 0.2);
for (const x of [-2.55, 0.75]) caja(mundo, 0.4, 0.95, 1.4, tela, x, 0.75, -0.5, 0.18);
// alfombra, mesa, planta, lámpara
cil(mundo, 1.6, 1.6, 0.05, mat(0xc9573f), 0, 0.18, 0.7);
cil(mundo, 0.55, 0.55, 0.12, mat(0x8a5a33), 1.3, 0.75, 0.7); cil(mundo, 0.09, 0.14, 0.6, mat(0x8a5a33), 1.3, 0.45, 0.7);
cil(mundo, 0.3, 0.22, 0.55, mat(0xe07a4f), -3.0, 0.45, 1.2); for (const [x, y, z] of [[0, 1.05, 0], [0.22, 0.9, 0.1], [-0.2, 0.92, -0.05]]) bola(mundo, 0.32, mat(0x43b86a), -3.0 + x, y, 1.2 + z);
cil(mundo, 0.05, 0.05, 2.6, mat(0x333333), 2.6, 1.45, -1.3);
const pantalla = cil(mundo, 0.32, 0.55, 0.6, mat(0xffd48a, { emissive: 0xffa640, emissiveIntensity: 0 }), 2.6, 2.95, -1.3);

// ---------- personaje ----------
const yo = new THREE.Group(); yo.position.set(-0.9, 0.82, -0.3); mundo.add(yo);
const piel = mat(0xf2b98f), jersey = mat(0xff6b4a), pelo = mat(0x4a2d1f);
capsula(yo, 0.46, 0.55, jersey, 0, 0.68, 0);
const cabeza = new THREE.Group(); cabeza.position.set(0, 1.72, 0.05); yo.add(cabeza);
bola(cabeza, 0.46, piel, 0, 0, 0); const mel = bola(cabeza, 0.49, pelo, 0, 0.1, -0.09); mel.scale.set(1.02, 0.95, 0.95);
for (const x of [-0.16, 0.16]) bola(cabeza, 0.058, mat(0x1c1c1c), x, 0.0, 0.44);
const boca = poner(new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.026, 10, 24, Math.PI), mat(0x7a2d20)), cabeza, 0, -0.17, 0.46);
const brazos = [-1, 1].map((s) => { const b = new THREE.Group(); b.position.set(s * 0.5, 1.02, 0.05); yo.add(b); capsula(b, 0.14, 0.6, jersey, 0, -0.34, 0); bola(b, 0.12, piel, 0, -0.74, 0); return b; });
for (const x of [-0.25, 0.25]) { const m = capsula(yo, 0.19, 0.7, mat(0x2b4a75), x, 0.08, 0.5); m.rotation.x = Math.PI / 2; capsula(yo, 0.17, 0.5, mat(0x2b4a75), x, -0.3, 1.0); }

// ---------- tejado (dos faldones con tejas) y aislamiento ----------
const tejado = new THREE.Group(); tejado.position.y = 4.55; mundo.add(tejado);
const tejas = [mat(0xd9674a), mat(0xc4563c), mat(0xe2795a)];
const ang = Math.atan2(2.4, 4.0), largo = Math.hypot(4.0, 2.4);
const faldones = [-1, 1].map((s) => {
  const f = new THREE.Group(); f.position.set(s * 2.0, 1.2, 0); f.rotation.z = -s * ang; tejado.add(f);
  caja(f, largo, 0.14, 4.9, mat(0x8d3b2a), 0, 0, 0);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 10; j++)
    caja(f, largo / 9 - 0.03, 0.12, 0.46, tejas[(i * 3 + j) % 3], -largo / 2 + (i + 0.5) * largo / 9, 0.12, -2.25 + j * 0.5, 0.05);
  return f;
});
poner(new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-3.7, 0), new THREE.Vector2(3.7, 0), new THREE.Vector2(0, 2.2)]), { depth: 0.15, bevelEnabled: false }), trasera), tejado, 0, 0, -2.3);
caja(tejado, 0.6, 1.3, 0.6, mat(0xb85b36), 2.3, 1.9, -0.8);
const lana = new THREE.Group(); mundo.add(lana);
const lanaMat = mat(0xffc23d, { roughness: 1, emissive: 0x6a4500, emissiveIntensity: 0.5 });
for (let i = 0; i < 12; i++) caja(lana, 0.57, 0.3, 4.3, lanaMat, -3.19 + i * 0.58, 4.68, 0.05, 0.14);

// ---------- calor que se escapa y nieve ----------
const azar = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const calor = Array.from({ length: 90 }, (_, k) => bola(escena, 0.07 + azar(k) * 0.07, new THREE.MeshBasicMaterial({ color: k % 3 ? 0xff8a3d : 0xffd04a, transparent: true, opacity: 0.9 }), 0, 0, 0));
calor.forEach((m) => { m.castShadow = false; });
const nieve = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xffffff, size: 0.09, transparent: true }));
const np = new Float32Array(900 * 3); nieve.geometry.setAttribute("position", new THREE.BufferAttribute(np, 3)); escena.add(nieve);

// ---------- termómetro, monedas, barras, certificado ----------
const termo = new THREE.Group(); escena.add(termo);
cil(termo, 0.26, 0.26, 2.4, mat(0xffffff, { transparent: true, opacity: 0.45, roughness: 0.1 }), 0, 1.45, 0).castShadow = false; bola(termo, 0.45, mat(0xe5322d), 0, 0, 0);
const merc = cil(termo, 0.15, 0.15, 1, mat(0xe5322d, { emissive: 0x801010 }), 0, 0.5, 0);
const oro = mat(0xffc23d, { metalness: 0.55, roughness: 0.3, emissive: 0x4a3200 });
const monedas = Array.from({ length: 36 }, () => cil(escena, 0.3, 0.3, 0.09, oro, 0, -20, 0));
const graf = new THREE.Group(); escena.add(graf);
caja(graf, 5.4, 0.18, 1.6, mat(0x123a2f), 0, -0.1, 0);
const barras = [[0.2, 0x4fb3e8], [0.4, 0x43d17a], [0.6, 0xffc23d]].map(([v, c], i) => { const b = caja(graf, 1.15, 1, 1.0, mat(c, { emissive: c, emissiveIntensity: 0.18 }), -1.7 + i * 1.7, 0.5, 0, 0.12); b.userData.v = v; return b; });
const rotulo = (txt, fondo, color, w, h, px) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d");
  g.fillStyle = fondo; g.beginPath(); g.roundRect(0, 0, w, h, 40); g.fill(); g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `800 ${px}px Bric`; g.fillText(txt, w / 2, h / 2 + 4);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: false, toneMapped: false })); };
const cert = new THREE.Group(); escena.add(cert);
const tarjetaCert = (letra, color, titulo, x) => { const g = new THREE.Group(); g.position.x = x; cert.add(g);
  caja(g, 2.3, 3.1, 0.22, mat(0xffffff), 0, 0, 0, 0.1);
  ["#1b9e4b", "#5cb531", "#c3d600", "#ffe000", "#f9b000", "#ee7203", "#e2001a"].forEach((c, i) => caja(g, 0.7 + i * 0.17, 0.2, 0.1, mat(c), -0.95 + (0.7 + i * 0.17) / 2, 0.55 - i * 0.26, 0.14, 0.04));
  const t = rotulo(titulo, "#11302a", "#fff", 500, 130, 72); t.scale.set(1.8, 0.47, 1); t.position.set(0, 1.12, 0.3); g.add(t);
  const l = rotulo(letra, color, "#fff", 200, 200, 140); l.scale.set(0.85, 0.85, 1); l.position.set(0.55, -0.85, 0.5); g.add(l); return g; };
const antes = tarjetaCert("F", "#ee7203", "ANTES", -1.3), despues = tarjetaCert("B", "#1b9e4b", "DESPUÉS", 1.3);
const pct = [["20 %", "#4fb3e8"], ["40 %", "#43d17a"], ["60 %", "#ffc23d"]].map(([t, c]) => { const s = rotulo(t, c, "#11302a", 300, 150, 100); s.scale.set(1.25, 0.62, 1); graf.add(s); return s; });
const pie = [["vivienda"], ["vivienda"], ["edificio"]].map(([t], i) => { const s = rotulo(t, "#fff4e0", "#11302a", 360, 110, 66); s.scale.set(1.35, 0.41, 1); s.position.set(-1.7 + i * 1.7, -0.55, 0.9); graf.add(s); return s; });

// ---------- cámara y guion ----------
const clamp = (v) => Math.min(1, Math.max(0, v));
const suave = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const rebote = (v) => { v = clamp(v); return 1 + 2.7 * (v - 1) ** 3 + 1.7 * (v - 1) ** 2; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// por escena: [cámara inicial, cámara final, mira inicial, mira final]
const PLANOS = [
  [V(9, 8, 24), V(1.2, 3.2, 14.5), V(0, 3.6, 0), V(-0.7, 2.4, 0)],
  [V(1.2, 3.2, 14.5), V(-9, 11, 17), V(-0.7, 2.4, 0), V(0, 5.6, 0)],
  [V(-9, 10, 18), V(6, 9, 20), V(0, 5.6, 0), V(0, 5.8, 0)],
  [V(6, 8, 20), V(-4, 7, 19), V(0, 4.6, 0), V(0, 4.2, 0)],
  [V(2, 14.5, 17), V(-1, 14, 16), V(0, 12.2, 3), V(0, 12.2, 3)],
  [V(-3, 14.5, 16), V(2, 14.5, 15.5), V(0, 12.6, 3), V(0, 12.6, 3)],
  [V(8, 8, 23), V(-3, 6, 20), V(0, 3.8, 0), V(0, 3.8, 0)],
];
let T = [];  // [inicio, duración] de cada escena
window.preparar = async (tiempos) => { T = tiempos; await document.fonts.ready; };
window.pintar = (t) => {
  let i = T.findIndex(([a, d]) => t < a + d); if (i < 0) i = T.length - 1;
  const [a, d] = T[i], u = clamp((t - a) / d), lt = t - a;
  const [p0, p1, m0, m1] = PLANOS[i];
  const k = suave(u * 1.15);
  const entra = 1 - suave(lt / 0.35);  // golpe de cámara al cambiar de escena
  cam.position.lerpVectors(p0, p1, k).addScaledVector(V(0, 0, 1), i ? entra * 2.2 : 0);
  cam.position.x += Math.sin(t * 1.7) * 0.06; cam.position.y += Math.cos(t * 1.3) * 0.05;
  cam.lookAt(V(0, 0, 0).lerpVectors(m0, m1, k));
  // temperatura: 0 = frío, 1 = cálido (cambia al poner el aislamiento)
  const c = i < 3 ? 0 : i === 3 ? suave((lt - 0.7) / 1.0) : 1;
  escena.background.setHex(0x0b1f33).lerp(new THREE.Color(0x0f5c4a), c); escena.fog.color.copy(escena.background);
  cielo.color.setHex(0x9cc4ff).lerp(new THREE.Color(0xfff0d0), c); sol.color.setHex(0xd6e6ff).lerp(new THREE.Color(0xffe2b0), c);
  lampara.intensity = 14 * c; pantalla.material.emissiveIntensity = c;
  // personaje: tiritando o contento
  const tiembla = (1 - c) * Math.sin(t * 34) * 0.035;
  yo.position.x = -0.9 + tiembla; cabeza.rotation.z = tiembla * 1.5; cabeza.rotation.y = Math.sin(t * 1.4) * 0.18;
  cabeza.rotation.x = i === 1 ? -0.45 * suave(lt / 0.6) : 0;
  boca.rotation.z = c > 0.5 ? Math.PI : 0; boca.position.y = c > 0.5 ? -0.13 : -0.2;
  brazos.forEach((b, n) => { const s = n ? 1 : -1;
    b.rotation.z = -s * (1 - c) * 1.35 + s * c * (i === 6 && n ? 2.5 + Math.sin(t * 9) * 0.3 : 0.25); b.rotation.x = -(1 - c) * (n ? 0.55 : 0.95);
    b.position.y = 1.02 - (1 - c) * (n ? 0.2 : 0.02); b.position.z = 0.05 + (1 - c) * (n ? 0.5 : 0.42); });
  // tejado: se abre al poner el aislamiento
  const abre = i === 3 ? suave(lt / 0.5) * (1 - suave((u - 0.72) / 0.22)) : 0;
  faldones.forEach((f, n) => { const s = n ? 1 : -1; f.position.set(s * (2.0 + abre * 1.2), 1.2 + abre * 2.6, 0);
    f.children[0].material.emissive.setHex(0xff2a00); f.children[0].material.emissiveIntensity = i === 1 || i === 2 ? 0.5 + 0.4 * Math.sin(t * 6) : 0; });
  tejas.forEach((m) => { m.emissive.setHex(0xff3300); m.emissiveIntensity = i === 1 || i === 2 ? 0.18 + 0.15 * Math.sin(t * 6) : 0; });
  lana.visible = i >= 3;
  lana.children.forEach((m, n) => { m.position.y = 4.68 + (i === 3 ? (1 - rebote((lt - 0.35 - n * 0.06) / 0.55)) * 5 : 0); m.visible = i > 3 || lt > 0.35 + n * 0.06; });
  // calor: escapa (frío) o se queda rebotando dentro (aislado)
  calor.forEach((m, n) => { const f = (t * (0.28 + azar(n + 5) * 0.2) + azar(n + 9)) % 1;
    const x = (azar(n + 1) - 0.5) * 5.6, z = (azar(n + 2) - 0.5) * 3 + 0.3;
    if (c < 0.5) { m.position.set(x + Math.sin(t * 2 + n) * 0.25, 1 + f * 9, z); m.visible = i <= 3; m.material.opacity = 0.95 * (1 - f * f); }
    else { m.position.set(x + Math.sin(t * 2 + n) * 0.3, 1 + Math.abs(((f * 2) % 2) - 1) * 3.1, z); m.visible = i === 3 || i === 6; m.material.opacity = 0.75; }
    m.scale.setScalar(i === 2 ? 1.6 : 1); });
  for (let n = 0; n < 900; n++) { np[n * 3] = (azar(n) - 0.5) * 30 + Math.sin(t + n) * 0.2; np[n * 3 + 1] = 16 - ((t * (1.2 + azar(n + 3)) + azar(n + 7) * 18) % 18); np[n * 3 + 2] = (azar(n + 11) - 0.5) * 24;
    if (Math.abs(np[n * 3]) < 4.2 && Math.abs(np[n * 3 + 2]) < 3 && np[n * 3 + 1] < 7.5) np[n * 3 + 2] -= 8; }
  nieve.geometry.attributes.position.needsUpdate = true; nieve.material.opacity = 1 - c;
  // termómetro
  termo.visible = i === 2; if (i === 2) { const nivel = 1.9 - suave(lt / d * 1.2) * 1.5; merc.scale.y = nivel; merc.position.y = 0.3 + nivel / 2;
    termo.position.set(1.9, 6.4, 3.4); termo.scale.setScalar(rebote(lt / 0.5) * 0.9); }
  // gráfico 3D (flota delante de la casa, arriba)
  graf.visible = i === 4; cert.visible = i === 5; mundo.visible = !(i === 4 || i === 5);
  calor.forEach((m) => { if (i === 4 || i === 5) m.visible = false; });
  if (graf.visible) { graf.position.set(0, 11.2, 3); graf.scale.setScalar(0.74); graf.rotation.y = Math.sin(t * 0.8) * 0.12;
    barras.forEach((b, n) => { const g = rebote((lt - 0.2 - n * 0.45) / 0.6), h = Math.max(0.02, b.userData.v * 5.6 * g); b.scale.y = h; b.position.y = h / 2;
      pct[n].position.set(b.position.x, h + 0.55, 0.3); pct[n].visible = lt > 0.3 + n * 0.45; }); }
  monedas.forEach((m, n) => { m.visible = i === 4; const f = (lt * (0.45 + azar(n) * 0.35) + azar(n + 4)) % 1;
    m.position.set((azar(n + 2) - 0.5) * 9, 18 - f * 11, (azar(n + 6) - 0.5) * 3 + 0.5); m.rotation.set(t * 4 + n, t * 2 + n, 1.2); });
  if (cert.visible) { cert.position.set(0, 12, 3); cert.scale.setScalar(0.82);
    antes.scale.setScalar(rebote(lt / 0.5)); despues.scale.setScalar(Math.max(0.001, rebote((lt - 0.8) / 0.5)));
    antes.rotation.y = 0.35 + Math.sin(t * 1.6) * 0.12; despues.rotation.y = -0.35 + Math.sin(t * 1.6 + 1) * 0.12; }
  R.render(escena, cam);
  return i;
};
window.listo = true;
