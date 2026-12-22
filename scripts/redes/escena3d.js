// Escena 3D del reel de muestra. window.pintar(t) dibuja el instante t (determinista, fotograma a fotograma).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
const W = 1080, H = 1920;
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
R.setSize(W, H); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping;
document.getElementById("c").appendChild(R.domElement);
const escena = new THREE.Scene(); escena.background = new THREE.Color(0x0b1f33); escena.fog = new THREE.Fog(0x0b1f33, 30, 70);
escena.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture; escena.environmentIntensity = 0.45;
const cam = new THREE.PerspectiveCamera(34, W / H, 0.1, 200);
const cielo = new THREE.HemisphereLight(0xbfdcff, 0x1b2a22, 0.7); escena.add(cielo);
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

// ---------- texturas y decoración ----------
const lienzo = (w, h, dib) => { const c = document.createElement("canvas"); c.width = w; c.height = h; dib(c.getContext("2d")); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const ruido = (n) => { const x = Math.sin(n * 91.7 + 17.3) * 24634.63; return x - Math.floor(x); };
suelo.map = lienzo(1024, 640, (g) => { for (let f = 0; f < 10; f++) for (let k = -1; k < 4; k++) { const x = k * 340 + (f % 3) * 115, v = ruido(f * 9 + k);
  g.fillStyle = `hsl(28,${48 + v * 10}%,${42 + v * 14}%)`; g.fillRect(x, f * 64, 338, 62);
  g.strokeStyle = "rgba(60,30,10,.25)"; for (let l = 0; l < 5; l++) { g.beginPath(); g.moveTo(x, f * 64 + 8 + l * 12); g.bezierCurveTo(x + 100, f * 64 + l * 14, x + 220, f * 64 + 22 + l * 9, x + 338, f * 64 + 10 + l * 11); g.stroke(); } } });
suelo.color.set(0xffffff); suelo.roughness = 0.45;
trasera.map = lienzo(1024, 600, (g) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, 1024, 600); g.fillStyle = "rgba(160,110,60,.10)"; for (let x = 0; x < 1024; x += 64) g.fillRect(x, 0, 30, 600); });
const blanco = mat(0xffffff, { roughness: 0.4 });
caja(mundo, 6.9, 0.22, 0.08, blanco, 0, 0.27, -2.05, 0.02);
// cortinas y barra
for (const x of [-3.0, -0.42]) for (let k = 0; k < 4; k++) cil(mundo, 0.085, 0.11, 2.1, mat(0xe07a4f, { roughness: 0.9 }), x + k * 0.11, 2.65, -1.9);
cil(mundo, 0.035, 0.035, 3.2, mat(0x333333, { metalness: 0.8, roughness: 0.3 }), -1.7, 3.75, -1.85).rotation.z = Math.PI / 2;
// radiador
for (let k = 0; k < 11; k++) caja(mundo, 0.12, 0.8, 0.16, blanco, -2.45 + k * 0.155, 0.9, -1.98, 0.05);
// cuadros
const cuadro = (x, y, w, h, c) => { caja(mundo, w, h, 0.1, mat(0x6b4a35), x, y, -2.03, 0.03); caja(mundo, w - 0.16, h - 0.16, 0.04, mat(0xfff8ea), x, y, -1.97, 0.01);
  bola(mundo, h * 0.16, mat(c), x - w * 0.12, y + h * 0.08, -1.98).scale.z = 0.2; caja(mundo, w * 0.6, h * 0.16, 0.04, mat(0x0d7a63), x, y - h * 0.22, -1.945, 0.02); };
cuadro(0.55, 3.25, 0.95, 0.75, 0xffc23d); cuadro(1.55, 2.75, 0.6, 0.75, 0xe07a4f);
// estantería con libros
for (const y of [1.55, 2.35]) caja(mundo, 1.25, 0.09, 0.45, mat(0x8a5a33), 2.75, y, -1.9, 0.02);
[0x0d7a63, 0xffc23d, 0xe5322d, 0x4fb3e8, 0xfff4e0, 0x43b86a].forEach((c, k) => { caja(mundo, 0.13, 0.45 + ruido(k) * 0.18, 0.32, mat(c), 2.3 + k * 0.16, 1.85 + ruido(k) * 0.09, -1.9, 0.02); });
bola(mundo, 0.17, mat(0x43b86a), 3.0, 2.56, -1.9); cil(mundo, 0.11, 0.08, 0.17, mat(0xe07a4f), 3.0, 2.46, -1.9);
// cojines
for (const [x, c] of [[-2.1, 0xffc23d], [0.35, 0xfff4e0]]) { const q = caja(mundo, 0.62, 0.55, 0.26, mat(c, { roughness: 0.95 }), x, 1.12, -0.72, 0.13); q.rotation.set(-0.2, 0, x < 0 ? 0.18 : -0.18); }
// exterior: pinos nevados, casas vecinas y luna
const pino = (x, z, e) => { const g = new THREE.Group(); g.position.set(x, -0.2, z); g.scale.setScalar(e); mundo.add(g); cil(g, 0.16, 0.2, 0.7, mat(0x6b4a35), 0, 0.35, 0);
  [[1.0, 1.0], [0.78, 1.65], [0.54, 2.25]].forEach(([r, y]) => { poner(new THREE.Mesh(new THREE.ConeGeometry(r, 1.1, 24), mat(0x1f6b4a)), g, 0, y, 0); poner(new THREE.Mesh(new THREE.ConeGeometry(r * 0.45, 0.45, 24), mat(0xf4fbff)), g, 0, y + 0.35, 0); }); };
pino(-5.6, -2.5, 1.35); pino(-6.9, 0.8, 0.9); pino(5.7, -2.8, 1.5); pino(6.8, 1.2, 0.85); pino(-3.6, -6, 1.1); pino(3.9, -6.4, 1.0);
const barrio = new THREE.Group(); escena.add(barrio);
for (let k = 0; k < 9; k++) { const x = -20 + k * 5 + ruido(k) * 2, h = 1.6 + ruido(k + 3) * 2, z = -16 - ruido(k + 7) * 6;
  caja(barrio, 2.2, h, 1.6, mat(0x24415c), x, h / 2 - 1.6, z); poner(new THREE.Mesh(new THREE.ConeGeometry(1.8, 1.2, 4), mat(0x3b2f4a)), barrio, x, h - 1.0, z).rotation.y = Math.PI / 4;
  for (const dx of [-0.5, 0.5]) caja(barrio, 0.4, 0.5, 0.05, new THREE.MeshBasicMaterial({ color: 0xffd48a }), x + dx, h - 2.3, z + 0.83, 0.02); }
const luna = bola(escena, 1.1, new THREE.MeshBasicMaterial({ color: 0xfff6d8, fog: false }), 8, 17, -30); luna.castShadow = false;
const brillo = lienzo(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.35, "rgba(255,255,255,.55)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });

// ---------- Obri, la mascota, en 3D ----------
const obri = new THREE.Group(); escena.add(obri);
const cuerpo = new THREE.Group(); obri.add(cuerpo);
const crema = mat(0xfff0d6, { roughness: 0.5 }), tinta = mat(0x11302a, { roughness: 0.35 }), coral = mat(0xf25c40, { roughness: 0.42 }), amarillo = mat(0xffc23d, { roughness: 0.22, metalness: 0.1 });
caja(cuerpo, 1.8, 1.65, 1.2, crema, 0, 1.08, 0, 0.28);
caja(cuerpo, 1.6, 0.26, 1.24, mat(0xe07a4f), 0, 0.5, 0, 0.08);
for (const x of [-0.45, 0, 0.45]) caja(cuerpo, 0.03, 0.2, 0.04, mat(0xb85b36), x, 0.5, 0.62, 0.01);
const tri = new THREE.Shape([new THREE.Vector2(-1.14, 0), new THREE.Vector2(1.14, 0), new THREE.Vector2(0, 1.04)]);
poner(new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 1.22, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.09, bevelSegments: 5 }), coral), cuerpo, 0, 1.72, -0.61);
const casco = new THREE.Group(); casco.position.y = 2.6; cuerpo.add(casco);
poner(new THREE.Mesh(new THREE.SphereGeometry(0.55, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), amarillo), casco, 0, 0.04, 0);
cil(casco, 0.7, 0.72, 0.11, amarillo, 0, 0.04, 0); caja(casco, 0.17, 0.26, 0.9, mat(0xf2b21f, { roughness: 0.25 }), 0, 0.47, 0, 0.08);
const ojos = [-0.3, 0.3].map((x) => { const g = new THREE.Group(); g.position.set(x, 1.3, 0.6); cuerpo.add(g);
  bola(g, 0.22, blanco, 0, 0, 0).scale.set(0.95, 1.1, 0.45); const pu = new THREE.Group(); g.add(pu);
  bola(pu, 0.115, tinta, 0, -0.02, 0.09).scale.z = 0.5; bola(pu, 0.036, new THREE.MeshBasicMaterial({ color: 0xffffff }), 0.04, 0.03, 0.155); g.userData.pu = pu; return g; });
const cejas = [-0.3, 0.3].map((x) => caja(cuerpo, 0.3, 0.065, 0.07, tinta, x, 1.63, 0.63, 0.03));
for (const x of [-0.6, 0.6]) bola(cuerpo, 0.13, mat(0xff9c8a), x, 0.99, 0.58).scale.set(1.15, 0.7, 0.3);
const curva = (ang) => { const m = poner(new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.038, 12, 32, ang), tinta), cuerpo, 0, 1.0, 0.63); return m; };
const sonrisa = curva(Math.PI); sonrisa.rotation.z = Math.PI;
const pena = curva(Math.PI); pena.position.y = 0.84;
const oh = bola(cuerpo, 0.15, tinta, 0, 0.9, 0.6); oh.scale.set(0.9, 1.15, 0.4);
const brazos = [-1, 1].map((s) => { const b = new THREE.Group(); b.position.set(s * 0.92, 1.15, 0.2); cuerpo.add(b);
  capsula(b, 0.085, 0.62, tinta, 0, -0.36, 0); bola(b, 0.19, blanco, 0, -0.8, 0); bola(b, 0.075, blanco, -s * 0.14, -0.7, 0.07); return b; });
for (const x of [-0.42, 0.42]) { capsula(obri, 0.09, 0.3, tinta, x, 0.27, 0); bola(obri, 0.26, tinta, x * 1.12, 0.11, 0.12).scale.set(1, 0.5, 1.35); }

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
const calor = Array.from({ length: 80 }, (_, k) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: brillo, color: k % 3 ? 0xff6a1f : 0xffc23d, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.userData.t = 0.28 + azar(k) * 0.34; escena.add(m); return m; });
const nieve = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xffffff, size: 0.16, map: brillo, transparent: true, depthWrite: false }));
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
  lampara.intensity = 12 * c; barrio.visible = !(i === 4 || i === 5); luna.visible = barrio.visible;
  escena.environmentIntensity = 0.1 + 0.3 * c; relleno.color.setHex(0x7fa8ff).lerp(new THREE.Color(0xfff1e0), c); relleno.intensity = 11 + 5 * c; sol.intensity = 0.9 + 0.8 * c; pantalla.material.emissiveIntensity = c;
  // Obri: sitio y gesto de cada escena
  const flota = i === 4 || i === 5;
  const sitio = i === 4 ? V(-1.35, 8.9, 3.6) : i === 5 ? V(1.3, 8.9, 3.6) : V(-0.55, 0.17, 1.15);
  obri.position.copy(sitio); obri.scale.setScalar((flota ? 0.6 : 0.95) * (i === 6 || flota ? Math.max(0.001, rebote(lt / 0.45)) : 1));
  const tiembla = (1 - c) * Math.sin(t * 34) * 0.035;
  obri.position.x += tiembla;
  const salto = i === 3 && lt > 1.7 ? Math.abs(Math.sin((lt - 1.7) * 6)) * 0.35 * Math.exp(-(lt - 1.7)) : i === 6 ? Math.abs(Math.sin(t * 5)) * 0.12 : 0;
  obri.position.y += salto;
  cuerpo.scale.set(1 + Math.sin(t * 3.2) * 0.008, 1 - Math.sin(t * 3.2) * 0.012, 1);
  obri.rotation.y = Math.sin(t * 1.1) * 0.14 + (i === 4 ? 0.28 : i === 5 ? -0.28 : 0);
  cuerpo.rotation.x = i === 1 ? -0.2 * suave(lt / 0.5) : 0; cuerpo.rotation.z = tiembla * 0.8;
  const frio = c < 0.5, sorpresa = i === 2 || i === 1;
  // brazos: [giro lateral, hacia delante] de cada uno
  let p = [[-0.25, 0], [0.25, 0]];
  if (i === 0) p = [[1.45, 0.85], [-1.45, 0.55]];
  else if (i === 1) p = [[-0.3, 0], [2.75, 0]];
  else if (i === 2) p = [[-2.3 - Math.sin(t * 8) * 0.12, 0], [2.3 + Math.sin(t * 8) * 0.12, 0]];
  else if (i === 3) p = lt < 1.6 ? [[1.3, 0.7], [-1.3, 0.5]] : [[-2.6, 0], [2.6, 0]];
  else if (i === 4) p = [[-0.3, 0], [2.45 + Math.sin(t * 4) * 0.08, 0]];
  else if (i === 5) p = [[-2.45 - Math.sin(t * 4) * 0.08, 0], [0.3, 0]];
  else if (i === 6) p = [[-0.4, 0], [2.6 + Math.sin(t * 10) * 0.28, 0]];
  brazos.forEach((b, n) => { b.rotation.z = p[n][0]; b.rotation.x = -p[n][1] * 0.6; b.position.z = 0.2 + p[n][1] * 0.75; b.position.y = p[n][1] ? (n ? 0.7 : 0.9) : 1.15; });
  const feliz = !frio && !sorpresa;
  sonrisa.visible = feliz; pena.visible = frio && !sorpresa; oh.visible = sorpresa; oh.scale.y = 1.15 + (i === 2 ? Math.sin(t * 9) * 0.15 : 0);
  cejas.forEach((q, n) => { const s = n ? 1 : -1; q.position.y = sorpresa ? 1.69 : 1.62; q.rotation.z = frio && !sorpresa ? -s * 0.3 : 0; });
  const parpadeo = (t % 2.7) < 0.12 ? 0.12 : 1;
  ojos.forEach((o) => { o.scale.y = parpadeo; o.userData.pu.position.set(i === 4 ? 0.04 : i === 5 ? -0.04 : 0, i === 1 || i === 2 || flota ? 0.07 : 0, 0); });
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
    if (c < 0.5) { m.position.set(x + Math.sin(t * 2 + n) * 0.25, 1 + f * 9, z); m.visible = i <= 3; m.material.opacity = 0.7 * (1 - f * f); }
    else { m.position.set(x + Math.sin(t * 2 + n) * 0.3, 1 + Math.abs(((f * 2) % 2) - 1) * 3.1, z); m.visible = i === 3 || i === 6; m.material.opacity = 0.45; }
    m.scale.setScalar(m.userData.t * (i === 2 ? 1.25 : 0.8)); });
  for (let n = 0; n < 900; n++) { np[n * 3] = (azar(n) - 0.5) * 30 + Math.sin(t + n) * 0.2; np[n * 3 + 1] = 16 - ((t * (1.2 + azar(n + 3)) + azar(n + 7) * 18) % 18); np[n * 3 + 2] = (azar(n + 11) - 0.5) * 24;
    if (Math.abs(np[n * 3]) < 4.2 && Math.abs(np[n * 3 + 2]) < 3 && np[n * 3 + 1] < 7.5) np[n * 3 + 2] -= 8; }
  nieve.geometry.attributes.position.needsUpdate = true; nieve.material.opacity = 1 - c;
  // termómetro
  termo.visible = i === 2; if (i === 2) { const nivel = 1.9 - suave(lt / d * 1.2) * 1.5; merc.scale.y = nivel; merc.position.y = 0.3 + nivel / 2;
    termo.position.set(1.9, 6.4, 3.4); termo.scale.setScalar(rebote(lt / 0.5) * 0.9); }
  // gráfico 3D (flota delante de la casa, arriba)
  graf.visible = i === 4; cert.visible = i === 5; mundo.visible = !(i === 4 || i === 5);
  calor.forEach((m) => { if (i === 4 || i === 5) m.visible = false; });
  if (graf.visible) { graf.position.set(0, 12.25, 3); graf.scale.setScalar(0.62); graf.rotation.y = Math.sin(t * 0.8) * 0.12;
    barras.forEach((b, n) => { const g = rebote((lt - 0.2 - n * 0.45) / 0.6), h = Math.max(0.02, b.userData.v * 5.6 * g); b.scale.y = h; b.position.y = h / 2;
      pct[n].position.set(b.position.x, h + 0.55, 0.3); pct[n].visible = lt > 0.3 + n * 0.45; }); }
  monedas.forEach((m, n) => { m.visible = i === 4; const f = (lt * (0.45 + azar(n) * 0.35) + azar(n + 4)) % 1;
    m.position.set((azar(n + 2) - 0.5) * 9, 18 - f * 11, (azar(n + 6) - 0.5) * 3 + 0.5); m.rotation.set(t * 4 + n, t * 2 + n, 1.2); });
  if (cert.visible) { cert.position.set(0, 12.9, 3); cert.scale.setScalar(0.76);
    antes.scale.setScalar(rebote(lt / 0.5)); despues.scale.setScalar(Math.max(0.001, rebote((lt - 0.8) / 0.5)));
    antes.rotation.y = 0.35 + Math.sin(t * 1.6) * 0.12; despues.rotation.y = -0.35 + Math.sin(t * 1.6 + 1) * 0.12; }
  R.render(escena, cam);
  return i;
};
window.listo = true;
