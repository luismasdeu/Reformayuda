// Reel animado (1080x1920) con HyperFrames: tipografía cinética, iconos animados, subtítulos palabra a palabra.
// Uso: node scripts/redes/reel_hf.mjs <guion.json> <carpeta-de-salida>
// Voz: voz.py (edge-tts, Ximena) con el tiempo de cada palabra; sin voz, tiempos estimados.
// Deja reel.mp4 y portada.jpg. Necesita Node 22, Chrome y ffmpeg (npx hyperframes).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { VISUALES as BASE } from "./visuales.mjs";
import { EXTRA, elegirVisual } from "./visuales_extra.mjs";
import { animarMascota } from "./mascota.mjs";
import { ESCENAS as MEMES, obriPosado, variar } from "./memes_obri.mjs";
const VISUALES = { ...BASE, ...EXTRA };

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, "../..");
const HF = process.env.HYPERFRAMES_VERSION || "0.10.9";
process.env.HYPERFRAMES_NO_TELEMETRY = "1";
const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const limpio = (s = "") => String(s).replace(/\*\*/g, "");
const dur = (f) => parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString());
const r3 = (x) => Math.round(x * 1000) / 1000;

// ---------- iconos (SVG propios, trazo grueso) ----------
const I = {
  casa: `<path d="M20 58 L60 24 L100 58" /><path d="M30 50 V98 H90 V50" /><rect x="52" y="70" width="16" height="28" />`,
  ventana: `<rect x="24" y="20" width="72" height="80" rx="6"/><path d="M60 20 V100 M24 60 H96"/>`,
  euro: `<circle cx="60" cy="60" r="42"/><path d="M78 40 A26 26 0 1 0 78 80 M34 54 H66 M34 66 H62"/>`,
  doc: `<path d="M34 16 H74 L90 32 V104 H34 Z"/><path d="M74 16 V32 H90 M46 52 H78 M46 66 H78 M46 80 H66"/>`,
  reloj: `<circle cx="60" cy="62" r="40"/><path d="M60 38 V62 L78 74"/>`,
  ascensor: `<rect x="30" y="16" width="60" height="88" rx="6"/><path d="M60 16 V104 M44 44 L50 36 L56 44 M64 36 L70 44 L76 36"/>`,
  termo: `<path d="M52 24 A8 8 0 0 1 68 24 V70 A18 18 0 1 1 52 70 Z"/><path d="M60 46 V82"/>`,
  sol: `<circle cx="60" cy="60" r="20"/><path d="M60 14 V28 M60 92 V106 M14 60 H28 M92 60 H106 M27 27 L37 37 M83 83 L93 93 M27 93 L37 83 M83 37 L93 27"/>`,
  edificio: `<rect x="28" y="14" width="64" height="92"/><path d="M42 30 H52 M68 30 H78 M42 48 H52 M68 48 H78 M42 66 H52 M68 66 H78 M54 106 V86 H66 V106"/>`,
  bano: `<path d="M18 62 H102 V72 A26 26 0 0 1 76 98 H44 A26 26 0 0 1 18 72 Z"/><path d="M30 62 V28 A10 10 0 0 1 50 28"/>`,
  alerta: `<path d="M60 16 L106 98 H14 Z"/><path d="M60 46 V70 M60 82 V86"/>`,
  movil: `<rect x="36" y="12" width="48" height="96" rx="10"/><path d="M54 94 H66"/>`,
  check: `<path d="M24 62 L50 88 L98 34"/>`,
  cruz: `<path d="M30 30 L90 90 M90 30 L30 90"/>`,
};
const TEMAS = [
  [/ventan/i, "ventana"], [/ascensor|salvaescal|rampa|accesib|plataforma/i, "ascensor"], [/baño|ducha|bañera/i, "bano"],
  [/placa|solar|renovable/i, "sol"], [/calefac|frío|frio|calor|aisla|aerotermia|calient/i, "termo"],
  [/comunidad|edificio|vecin|fachada|junta/i, "edificio"], [/hacienda|renta|deduc|irpf|€|euros|dinero|devuelv|pag|efectivo/i, "euro"],
  [/certificad|papel|factura|document|bases|presupuesto|licencia|solicit|justific/i, "doc"],
  [/plazo|días|dias|cierra|tarde|antes|fecha|enteras/i, "reloj"], [/telegram|avis|móvil|movil/i, "movil"],
  [/error|cuidado|ojo|pierd|perd|quedas sin/i, "alerta"],
];
function icono(s, i) {
  if (s.marca === "bien") return "check";
  if (s.marca === "mal") return "cruz";
  const t = `${s.texto || ""} ${s.voz || ""}`;
  for (const [re, k] of TEMAS) if (re.test(t)) return k;
  return ["casa", "doc", "euro"][i % 3];
}
const svg = (k, cls = "") => `<svg class="${cls}" viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${(I[k] || I.casa).replace(/<(path|rect|circle)/g, '<$1 pathLength="1"')}</svg>`;

// ---------- voz y tiempos ----------
function estimar(texto, total) {
  const ws = limpio(texto).split(/\s+/).filter(Boolean), pesos = ws.map((w) => w.length + 2), suma = pesos.reduce((a, b) => a + b, 0);
  let t = 0.15; const util = Math.max(total - 0.4, 0.5);
  return ws.map((w, k) => { const d = (util * pesos[k]) / suma, x = { w, ini: t, fin: t + d * 0.9 }; t += d; return x; });
}

const [guionArchivo, salida] = process.argv.slice(2);
if (!guionArchivo || !salida) { console.error("Uso: node scripts/redes/reel_hf.mjs <guion.json> <carpeta>"); process.exit(1); }
const guion = JSON.parse(fs.readFileSync(guionArchivo, "utf8"));
if (!guion.voz || /Elvira/.test(guion.voz)) guion.voz = "es-ES-XimenaNeural";
fs.mkdirSync(salida, { recursive: true });
const proy = path.resolve(salida, ".hf");
fs.rmSync(proy, { recursive: true, force: true });
fs.mkdirSync(path.join(proy, "assets", "fonts"), { recursive: true });
fs.copyFileSync(path.join(RAIZ, "web/fonts/bricolage-grotesque.woff2"), path.join(proy, "assets/fonts/bricolage.woff2"));
fs.copyFileSync(path.join(RAIZ, "web/fonts/nunito-sans.woff2"), path.join(proy, "assets/fonts/nunito.woff2"));
fs.writeFileSync(path.join(proy, "guion.json"), JSON.stringify(guion));
// GSAP local (sin depender de internet al renderizar)
const gsapLocal = path.join(AQUI, "vendor", "gsap-3.14.2.min.js");
if (!fs.existsSync(gsapLocal)) {
  fs.mkdirSync(path.dirname(gsapLocal), { recursive: true });
  const tmpG = fs.mkdtempSync(path.join(proy, ".g-"));
  execFileSync("npm", ["pack", "gsap@3.14.2", "--silent"], { cwd: tmpG });
  execFileSync("tar", ["-xzf", fs.readdirSync(tmpG).find((f) => f.endsWith(".tgz")), "package/dist/gsap.min.js"], { cwd: tmpG });
  fs.copyFileSync(path.join(tmpG, "package/dist/gsap.min.js"), gsapLocal);
  fs.rmSync(tmpG, { recursive: true, force: true });
}
fs.copyFileSync(gsapLocal, path.join(proy, "assets", "gsap.min.js"));
fs.copyFileSync(path.join(AQUI, "vendor", "lottie-5.12.2-svg.min.js"), path.join(proy, "assets", "lottie.min.js"));
// Animaciones Lottie: elegidas en el guion («lottie») o por tema desde docs/redes/lottie/biblioteca.json, sin repetir en el reel
const LOT_DIR = path.join(RAIZ, "docs", "redes", "lottie", "json");
const BIB = fs.existsSync(path.join(RAIZ, "docs/redes/lottie/biblioteca.json")) ? JSON.parse(fs.readFileSync(path.join(RAIZ, "docs/redes/lottie/biblioteca.json"), "utf8")).temas : [];
const lotUsadas = new Set();
const lotScripts = [];
function elegirLottie(s) {
  const disp = (id) => id && fs.existsSync(path.join(LOT_DIR, `${id}.json`)) && !lotUsadas.has(id);
  let id = disp(s.lottie) ? s.lottie : null;
  if (!id && s.lottie !== false) {
    const txt = `${s.texto || ""} ${s.voz || ""}`;
    for (const tm of BIB) if (new RegExp(tm.re, "i").test(txt)) { id = tm.ids.find(disp); if (id) break; }
  }
  if (!id) return null;
  lotUsadas.add(id);
  const datos = JSON.parse(fs.readFileSync(path.join(LOT_DIR, `${id}.json`), "utf8"));
  fs.writeFileSync(path.join(proy, "assets", `lot-${id}.js`), `window.__L=window.__L||{};window.__L["${id}"]=${JSON.stringify(datos)};`);
  lotScripts.push(`assets/lot-${id}.js`);
  return { id, frames: Math.max(1, (datos.op || 60) - (datos.ip || 0)), fr: datos.fr || 30 };
}
let conVoz = false;
try {
  execFileSync("python3", [path.join(AQUI, "voz.py"), path.join(proy, "guion.json"), path.join(proy, "assets")], { stdio: "pipe", timeout: 300000 });
  conVoz = true;
} catch (e) { console.error("Sin voz:", String(e.stderr || e).trim().split("\n").pop().slice(0, 160)); }

// Escena animada para cada parte del guion: la que diga el guion o una elegida por lo que se dice (sin repetir)
// Para que los reels no se parezcan: se evitan los dibujos de los 3 últimos reels publicados y nunca se empieza
// con el mismo dibujo que alguno de los 6 últimos.
const PUBLICADAS = path.join(AQUI, "..", "..", "docs", "redes", "publicadas");
function historial() {
  const aqui = path.resolve(salida || ".");
  let dirs = [];
  try { dirs = fs.readdirSync(PUBLICADAS).filter((d) => /-reel-/.test(d)).sort().reverse(); } catch { /* sin historial */ }
  const listas = [];
  for (const d of dirs) {
    const dir = path.join(PUBLICADAS, d);
    if (path.resolve(dir) === aqui || listas.length >= 12) continue;
    try { listas.push(JSON.parse(fs.readFileSync(path.join(dir, "visuales.json"), "utf8"))); continue; } catch { /* reel antiguo */ }
    try { // reel antiguo sin visuales.json: se reconstruye cómo se eligieron
      const g = JSON.parse(fs.readFileSync(path.join(dir, "spec.json"), "utf8")), u = new Set();
      listas.push(g.escenas.map((s) => { const v = s.visual || elegirVisual(s, u, VISUALES); if (v) u.add(v); return v || null; }));
    } catch { /* sin spec */ }
  }
  // Con la biblioteca grande se puede evitar todo lo de los 12 últimos reels
  return { evitar: new Set(listas.slice(0, 12).flat().filter((v) => v && v !== "movil-comenta" && v !== "telegram")),
           inicios: new Set(listas.slice(0, 6).map((l) => l.find(Boolean)).filter(Boolean)) };
}
// Semilla del reel: cambia el color de fondo y cómo entra Obri de un reel a otro
const semilla = [...(guion.nombre || path.basename(guionArchivo))].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
{
  const usadas = new Set(guion.escenas.map((s) => s.visual).filter(Boolean));
  const { evitar, inicios } = process.env.SIN_HISTORIAL ? { evitar: new Set(), inicios: new Set() } : historial();
  guion.escenas.forEach((s, k) => {
    if (s.visual || s.meme || s.comentario || process.env.SIN_VISUALES) return;
    const v = elegirVisual(s, usadas, VISUALES, evitar, k === 0, inicios, semilla + k);
    if (v) { s.visual = v; usadas.add(v); }
  });
  console.log("Evito (reels anteriores):", [...evitar].join(", ") || "-", "· inicios:", [...inicios].join(", ") || "-");
  console.log("Escenas animadas:", guion.escenas.map((s) => s.visual || "-").join(", "));
  if (salida) try { fs.writeFileSync(path.join(salida, "visuales.json"), JSON.stringify(guion.escenas.map((s) => s.visual || null)) + "\n"); } catch { /* sin carpeta */ }
}
const escenas = [];
let t = 0;
for (const [i, s] of guion.escenas.entries()) {
  const texto = s.voz || limpio(s.texto);
  const mp3 = path.join(proy, "assets", `e${i}.mp3`);
  const ENTRADA = i === 0 ? 0.1 : 0.3;
  let palabras = null, dVoz = 0;
  if (conVoz && fs.existsSync(mp3) && fs.statSync(mp3).size > 1000) {
    dVoz = dur(mp3);
    palabras = JSON.parse(fs.readFileSync(path.join(proy, "assets", `e${i}.json`), "utf8"));
  }
  const d = r3(Math.max(dVoz ? dVoz + ENTRADA + 0.35 : texto.split(/\s+/).length / 2.6 + 0.6, s.tipo === "cta" ? 3 : 1.6));
  if (!palabras || !palabras.length) palabras = estimar(texto, d);
  else palabras = palabras.map((p) => ({ ...p, ini: p.ini + ENTRADA, fin: p.fin + ENTRADA }));
  escenas.push({ s, i, ini: r3(t), d, palabras, audio: dVoz ? `assets/e${i}.mp3` : null, entrada: ENTRADA });
  t += d;
}
const total = r3(t);

// ---------- HTML ----------
const tl = [];   // líneas de JS del timeline (tiempos absolutos)
const sfx = [];  // [tipo, segundo]
let html = "";
// Escena de meme: dibujo a pantalla completa con Obri en grande y el texto arriba y abajo, al estilo de los memes
function escenaMeme(e) {
  const { s, i, ini, d } = e, id = `s${i}`, p = `m${i}-`, M = MEMES[s.meme];
  // Variante: si el guion no la trae, sale del texto, así dos reels con el mismo meme no tienen el mismo dibujo
  const v = s.variante ?? [...String(s.texto) + (guion.titulo || "")].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 997 + 1;
  const V = variar(s.meme, v, p);
  const sc = (M.escala || 1.75) * 1.05 * V.mul, tx = 540 - 150 * sc + V.dx, ty = (M.suelo ? M.suelo + 15 : 1400) - 350 * sc;
  const fondo = V.fondo;
  const trozos = String(s.texto).split(/(\*\*[^*]+\*\*)/).flatMap((tro) => limpio(tro).split(/\s+/).filter(Boolean).map((w) => ({ w, fuerte: tro.startsWith("**") })));
  const largo = limpio(s.texto).length > 40;
  html += `<div id="${id}" class="clip escena" data-start="${ini}" data-duration="${d}" data-track-index="1" style="z-index:${2 + i}"><div class="capa" id="${id}-capa">
  <svg class="meme-svg" viewBox="0 0 1080 1920"><g id="${p}fondo">${fondo}</g></svg>
  <div class="meme-obri" id="${p}obri" style="left:${r3(tx)}px;top:${r3(ty)}px;width:${r3(300 * sc)}px;height:${r3(350 * sc)}px"><svg viewBox="0 0 300 350" width="100%" height="100%" style="overflow:visible">${obriPosado(s.meme, p, V.extra)}</svg></div>
  ${M.delante ? `<svg class="meme-svg" viewBox="0 0 1080 1920">${M.delante}</svg>` : ""}
  <div class="meme-t arriba ${largo ? "largo" : ""}">${trozos.map((w, k) => `<span id="${id}-w${k}" class="${w.fuerte ? "fuerte" : ""}">${esc(w.w)}</span>`).join(" ")}</div>
  ${s.abajo ? `<div class="meme-t abajo" id="${id}-ab">${esc(limpio(s.abajo))}</div>` : ""}
  </div></div>\n`;
  const a = ini, O = `#${p}obri`;
  if (i > 0) { tl.push(`tl.fromTo("#${id}-capa",{scale:1.3,opacity:0},{scale:1,opacity:1,duration:0.35,ease:"expo.out"},${r3(a)});`); sfx.push(["whoosh", r3(Math.max(a - 0.12, 0))]); }
  trozos.forEach((w, k) => tl.push(w.fuerte ? `tl.fromTo("#${id}-w${k}",{scale:1.8,opacity:0},{scale:1,opacity:1,duration:0.3,ease:"expo.out"},${r3(a + 0.05 + k * 0.06)});`
    : `tl.fromTo("#${id}-w${k}",{opacity:0,y:20},{opacity:1,y:0,duration:0.18,ease:"power3.out"},${r3(a + 0.05 + k * 0.06)});`));
  // Obri entra de golpe y luego hace su gesto todo el rato
  tl.push(`tl.fromTo("${O}",{scale:0.2,opacity:0},{scale:1,opacity:1,transformOrigin:"50% 100%",duration:0.5,ease:"back.out(1.9)"},${r3(a + 0.12)});`);
  sfx.push(["pop", r3(a + 0.2)]);
  const b = r3(a + 0.65), resto = Math.max(d - 0.75, 0.4), veces = (x) => Math.max(1, Math.floor(resto / x));
  const brazo = (k, v) => `tl.to("#${p}o-${k}",{attr:{transform:"rotate(${v})"},duration:0.3,ease:"sine.inOut",repeat:${veces(0.3)},yoyo:true},${b});`;
  const anim = {
    congelado: [`tl.to("${O}",{x:5,duration:0.05,ease:"none",repeat:${veces(0.05)},yoyo:true},${b});`, `tl.fromTo("#${p}fondo",{y:-30},{y:40,duration:${r3(d)},ease:"none"},${r3(a)});`],
    impacto: [`tl.fromTo("${O}",{scale:1},{scale:1.12,transformOrigin:"50% 55%",duration:0.12,ease:"power2.out",repeat:3,yoyo:true},${b});`, `tl.fromTo("#${id}-capa",{x:-12},{x:12,duration:0.05,repeat:7,yoyo:true,ease:"none"},${b});`, `tl.fromTo("#${p}fondo",{rotation:0},{rotation:18,svgOrigin:"540 1000",duration:${r3(d)},ease:"none"},${r3(a)});`],
    fiesta: [`tl.to("${O}",{y:-40,duration:0.25,ease:"power2.out",repeat:${veces(0.25)},yoyo:true},${b});`, brazo("le", 50), brazo("re", -50), `tl.fromTo("#${p}fondo",{y:-60},{y:60,duration:${r3(d)},ease:"none"},${r3(a)});`],
    brindis: [brazo("rs", -100), `tl.to("${O}",{rotation:-3,transformOrigin:"50% 100%",duration:0.6,ease:"sine.inOut",repeat:${veces(0.6)},yoyo:true},${b});`],
    llora: [`tl.fromTo("#${p}o-encima",{scaleY:0},{scaleY:1,transformOrigin:"50% 0%",duration:0.6,ease:"power1.out"},${b});`, `tl.to("${O}",{y:8,duration:0.18,ease:"sine.inOut",repeat:${veces(0.18)},yoyo:true},${b});`, `tl.fromTo("#${p}fondo",{y:-50},{y:50,duration:${r3(d)},ease:"none"},${r3(a)});`],
    lupa: [brazo("rs", -40), `tl.to("#${p}o-pupilas",{x:6,duration:0.4,ease:"sine.inOut",repeat:${veces(0.4)},yoyo:true},${b});`],
    espera: [`tl.to("#${id} .aguja",{attr:{transform:"rotate(1440)"},duration:${r3(d)},ease:"none"},${r3(a)});`, `tl.to("${O}",{scaleY:0.97,transformOrigin:"50% 100%",duration:0.8,ease:"sine.inOut",repeat:${veces(0.8)},yoyo:true},${b});`, `tl.fromTo("#${p}o-encima text",{y:0,opacity:1},{y:-40,opacity:0,duration:1.2,repeat:${veces(1.2)},ease:"none"},${b});`],
    papeleo: [`tl.to("${O}",{x:6,duration:0.06,ease:"none",repeat:${veces(0.06)},yoyo:true},${b});`, `tl.fromTo("#${id} .papel",{y:-700,opacity:0},{y:0,opacity:1,duration:0.45,ease:"bounce.out",stagger:0.12},${r3(a + 0.1)});`],
    pantalla: [`tl.to("${O}",{x:6,duration:0.06,ease:"none",repeat:${veces(0.06)},yoyo:true},${b});`, `tl.fromTo("#${id} .aviso",{opacity:0},{opacity:1,duration:0.08,repeat:4,yoyo:true},${r3(a + 0.3)});`],
    telediario: [`tl.fromTo("#${id} .parpadeo",{opacity:1},{opacity:0.25,duration:0.35,repeat:${veces(0.35)},yoyo:true,ease:"steps(1)"},${b});`, brazo("rs", -95)],
    boletines: [`tl.fromTo("#${id} .papel",{scale:0,opacity:0},{scale:1,opacity:1,transformOrigin:"50% 50%",duration:0.35,ease:"back.out(2)",stagger:0.1},${r3(a + 0.1)});`, `tl.to("#${p}o-pupilas",{x:-7,duration:0.25,ease:"sine.inOut",repeat:${veces(0.25)},yoyo:true},${b});`],
  };
  tl.push(...(anim[s.meme] || []));
  if (s.abajo) {
    const at = r3(a + Math.min(Math.max(d * 0.45, 0.9), d - 0.6));
    tl.push(`tl.fromTo("#${id}-ab",{scale:2,opacity:0},{scale:1,opacity:1,duration:0.3,ease:"expo.out"},${at});`);
    sfx.push(["golpe", at]);
  }
  if (e.audio) html += `<audio id="${id}-voz" class="clip" src="${e.audio}" data-start="${r3(ini + e.entrada)}" data-volume="1" data-track-index="5"></audio>\n`;
}
// Tres gamas de la marca (verde, azul petróleo, verde noche); cada reel usa una según su semilla
const GAMAS = [{ fondo: "#0D7A63", b1: "#16C79A", b2: "#0B4F40" }, { fondo: "#155E75", b1: "#2BB3C8", b2: "#0C3B4D" }, { fondo: "#1F4D3A", b1: "#7CC96B", b2: "#0E2B20" }];
const GAMA = GAMAS[semilla % GAMAS.length];
const fondoColor = (s) => s.tipo === "golpe" ? "#D9472B" : s.tipo === "cta" ? "#FFC23D" : s.marca === "mal" ? "#3A1D1A" : GAMA.fondo;
for (const e of escenas) {
  const { s, i, ini, d } = e, id = `s${i}`, fin = r3(ini + d);
  // Obri que pasea abajo: se esconde en las escenas de meme (allí Obri es el protagonista, en grande)
  tl.push(`tl.set("#obri-x",{autoAlpha:${s.meme && MEMES[s.meme] ? 0 : 1}},${r3(ini)});`);
  if (s.meme && MEMES[s.meme]) { escenaMeme(e); continue; }
  const claro = s.tipo === "cta";
  html += `<div id="${id}" class="clip escena ${claro ? "claro" : ""} ${s.tipo === "golpe" ? "calido" : s.marca === "mal" ? "oscuro" : ""}" data-start="${ini}" data-duration="${d}" data-track-index="1" style="z-index:${2 + i}">
  <div class="capa" id="${id}-capa">
  <div class="fondo" id="${id}-fondo" style="background:${fondoColor(s)}"></div>
  <div class="blob b1" id="${id}-b1"></div><div class="blob b2" id="${id}-b2"></div>
  ${s.visual && VISUALES[s.visual] ? "" : `<div class="deco" id="${id}-deco">${svg(icono(s, i), "deco-svg")}</div>`}`;
  const a = ini;
  // Transición de entrada distinta según la escena (nunca la misma dos veces seguidas)
  const tipoTr = i === 0 ? "nada" : s.tipo === "golpe" ? "flood" : s.tipo === "cta" ? "subida" : ["whip", "zoom", "whipv"][i % 3];
  if (tipoTr === "flood") tl.push(`tl.fromTo("#${id}-capa",{clipPath:"circle(0% at 50% 45%)"},{clipPath:"circle(150% at 50% 45%)",duration:0.42,ease:"power2.inOut"},${r3(a)});`);
  else if (tipoTr === "whip") tl.push(`tl.fromTo("#${id}-capa",{x:1080},{x:0,duration:0.32,ease:"expo.out"},${r3(a)});`);
  else if (tipoTr === "whipv") tl.push(`tl.fromTo("#${id}-capa",{y:-1920},{y:0,duration:0.34,ease:"expo.out"},${r3(a)});`);
  else if (tipoTr === "zoom") tl.push(`tl.fromTo("#${id}-capa",{scale:1.25,opacity:0},{scale:1,opacity:1,duration:0.38,ease:"expo.out"},${r3(a)});`);
  else if (tipoTr === "subida") tl.push(`tl.fromTo("#${id}-capa",{y:1920},{y:0,duration:0.45,ease:"expo.out"},${r3(a)});`);
  // Fondo vivo: manchas de luz que se desplazan despacio durante toda la escena
  tl.push(`tl.fromTo("#${id}-b1",{x:-120,y:0},{x:160,y:240,duration:${d},ease:"none"},${r3(a)});`);
  tl.push(`tl.fromTo("#${id}-b2",{x:100,y:0},{x:-180,y:-200,duration:${d},ease:"none"},${r3(a)});`);
  // Con escena animada no hay icono de fondo: nada debe asomar detrás del dibujo
  if (!(s.visual && VISUALES[s.visual])) tl.push(`tl.fromTo("#${id}-deco",{scale:0.7,rotation:-10,opacity:0},{scale:1,rotation:0,opacity:0.12,duration:0.9,ease:"expo.out"},${r3(a)});`);
  if (!(s.visual && VISUALES[s.visual])) tl.push(`tl.fromTo("#${id}-deco",{y:0},{y:-60,duration:${d},ease:"none"},${r3(a)});`);
  if (i > 0) sfx.push(["whoosh", r3(Math.max(a - 0.12, 0))]);
  // Visual a medida (escena animada que cuenta lo que se dice): tiene prioridad sobre Lottie
  const vis = s.visual && VISUALES[s.visual];
  if (vis) {
    const en = (re, frac) => { const p = e.palabras.find((w) => re.test(w.w)); return r3(ini + (p ? p.ini : d * frac)); };
    const r = vis({ id: `${id}v`, a: ini, d, en, palabra: s.palabra, s });
    const pos = s.tipo === "cta" ? "vis-cta" : (s.tipo === "pregunta" || s.tipo === "golpe") ? "vis-abajo" : "vis-arriba";
    html += `<svg class="vis ${pos}" viewBox="0 0 900 620" preserveAspectRatio="xMidYMid meet">${r.svg}</svg>`;
    tl.push(...r.tl);
    (r.sfx || []).forEach((x) => sfx.push(x));
  }
  const lot = vis || s.comentario ? null : s.tipo === "cta" ? elegirLottie({ ...s, lottie: s.lottie || "54661" }) : elegirLottie(s);
  if (lot) {
    const pos = s.tipo === "cta" ? "lot-cta" : (s.tipo === "pregunta" || s.tipo === "golpe") ? "lot-abajo" : "lot-arriba";
    html += `<div class="lot ${pos}" id="${id}-lot"></div>`;
    tl.push(`(()=>{const an=lottie.loadAnimation({container:document.querySelector("#${id}-lot"),renderer:"svg",loop:false,autoplay:false,animationData:window.__L["${lot.id}"],rendererSettings:{preserveAspectRatio:"xMidYMid meet"}});const o={t:0};tl.fromTo(o,{t:0},{t:${d},duration:${d},ease:"none",onUpdate:()=>{const f=(o.t*${lot.fr})%${lot.frames};an.goToAndStop(f,true)}},${r3(a)});})();`);
    tl.push(`tl.fromTo("#${id}-lot",{scale:0.6,opacity:0,y:60},{scale:1,opacity:1,y:0,duration:0.55,ease:"back.out(1.5)"},${r3(a + 0.15)});`);
    sfx.push(["pop", r3(a + 0.18)]);
  }
  e.lot = lot || (vis ? { visual: true } : null);
  if (s.tipo === "pregunta" || s.tipo === "golpe") {
    const palabrasTit = String(s.texto).split(/(\*\*[^*]+\*\*)/).flatMap((tro) => {
      const fuerte = tro.startsWith("**");
      return limpio(tro).split(/\s+/).filter(Boolean).map((w) => ({ w, fuerte }));
    });
    const largo = limpio(s.texto).length > 55;
    html += `<div class="titulo ${s.tipo} ${largo ? "largo" : ""} ${e.lot ? "con-lottie" : ""}" id="${id}-tit">${s.banner ? `<div class="banner" id="${id}-ban">${esc(s.banner)}</div>` : ""}${palabrasTit.map((p, k) => `<span id="${id}-w${k}" class="${p.fuerte ? "fuerte" : ""}">${esc(p.w)}</span>`).join(" ")}</div>`;
    if (s.banner) tl.push(`tl.fromTo("#${id}-ban",{y:-40,opacity:0},{y:0,opacity:1,duration:0.4,ease:"back.out(1.6)"},${r3(a + 0.05)});`);
    palabrasTit.forEach((p, k) => {
      const at = r3(a + (i === 0 ? 0.02 + k * 0.045 : 0.12 + k * (s.tipo === "golpe" ? 0.07 : 0.09)));
      if (p.fuerte) tl.push(`tl.fromTo("#${id}-w${k}",{scale:1.8,opacity:0},{scale:1,opacity:1,duration:0.35,ease:"expo.out"},${at});`);
      else tl.push(`tl.fromTo("#${id}-w${k}",{opacity:0},{opacity:1,duration:0.16,ease:"power3.out"},${at});`);
    });
    if (s.tipo === "golpe") { tl.push(`tl.fromTo("#${id}-tit",{scale:1.12},{scale:1,duration:0.6,ease:"power4.out"},${r3(a + 0.1)});`); sfx.push(["golpe", r3(a + 0.15)]); }
  } else if (s.tipo === "cta") {
    html += s.comentario
      ? `<div class="burbuja" id="${id}-bur">💬</div><div class="cta-caja comentario" id="${id}-caja"><div class="cta-t">${String(s.texto).split(/(\*\*[^*]+\*\*)/).map((t) => t.startsWith("**") ? `<b>${esc(limpio(t))}</b>` : esc(t)).join("")}</div>
      <div class="pildora" id="${id}-pil" style="font-size:50px"><span>💬 Te leo en comentarios</span></div></div>`
      : `<div class="cta-caja" id="${id}-caja"><div class="cta-t">${esc(limpio(s.texto)).replace(new RegExp(esc(s.palabra || "AYUDA"), "g"), `<b>${esc(s.palabra || "AYUDA")}</b>`)}</div>
      <div class="pildora" id="${id}-pil">${svg("movil", "mini")}<span>${esc(s.palabra || "AYUDA")}</span></div></div>`;
    if (s.comentario) tl.push(`tl.fromTo("#${id}-bur",{scale:0,rotation:-25},{scale:1,rotation:0,duration:0.6,ease:"back.out(2.2)"},${r3(a + 0.05)});`, `tl.to("#${id}-bur",{y:-24,duration:0.5,ease:"sine.inOut",repeat:${Math.max(1, Math.floor((d - 0.7) / 0.5))},yoyo:true},${r3(a + 0.7)});`);
    tl.push(`tl.fromTo("#${id}-caja",{y:80,opacity:0},{y:0,opacity:1,duration:0.6,ease:"expo.out"},${r3(a + 0.1)});`);
    tl.push(`tl.fromTo("#${id}-pil",{scale:0.4,opacity:0},{scale:1,opacity:1,duration:0.5,ease:"back.out(2)"},${r3(a + 0.45)});`);
  } else {
    // punto / cifra: icono grande arriba + texto
    const k = icono(s, i);
    const color = s.marca === "mal" ? "#FF6B4A" : s.marca === "bien" ? "#43D17A" : "#FFC23D";
    if (!e.lot || (s.n && !e.lot.visual)) html += `<div class="icono-caja ${e.lot ? "con-lot" : ""}" id="${id}-ico" style="color:${color}">${s.n ? `<div class="numero">${esc(s.n)}</div>` : svg(k)}</div>`;
    if (s.veredicto) html += `<div class="sello ${/mito|falso/i.test(s.veredicto) ? "mito" : "verdad"}" id="${id}-sello">${esc(s.veredicto.toUpperCase())}</div>`;
    if (s.tipo === "cifra") html += `<div class="cifra" id="${id}-cif">${esc(s.cifra || "")}</div>`;
    if (!e.lot || s.tipo === "cifra") html += `<div class="texto" id="${id}-txt">${esc(limpio(s.tipo === "cifra" ? (s.pie || s.texto) : s.texto))}</div>`;
    if (!e.lot || (s.n && !e.lot.visual)) tl.push(`tl.fromTo("#${id}-ico",{scale:0.3,opacity:0,rotation:-20},{scale:1,opacity:1,rotation:0,duration:0.55,ease:"back.out(1.7)"},${r3(a + 0.08)});`);
    if (!e.lot) tl.push(`tl.fromTo("#${id}-ico svg [pathLength]",{strokeDasharray:1,strokeDashoffset:1},{strokeDashoffset:0,duration:0.7,ease:"power2.inOut",stagger:0.08},${r3(a + 0.1)});`);
    sfx.push(["pop", r3(a + 0.12)]);
    if (s.tipo === "cifra") {
      const m = String(s.cifra || "").match(/(\d{1,3}(?:\.\d{3})+|\d+)/);
      if (m) {
        const objetivo = parseInt(m[1].replace(/\./g, ""), 10), antes = esc(String(s.cifra).slice(0, m.index)), despues = esc(String(s.cifra).slice(m.index + m[1].length));
        tl.push(`(()=>{const o={v:0},el=document.querySelector("#${id}-cif");tl.fromTo(o,{v:0},{v:${objetivo},duration:0.9,ease:"power2.out",onUpdate:()=>{el.textContent=${JSON.stringify(antes)}+Math.round(o.v).toLocaleString("es-ES")+${JSON.stringify(despues)}}},${r3(a + 0.25)});})();`);
        sfx.push(["ding", r3(a + 1.15)]);
      }
    }
    if (s.veredicto) tl.push(`tl.fromTo("#${id}-sello",{scale:2.4,opacity:0,rotation:-20},{scale:1,opacity:1,rotation:-8,duration:0.32,ease:"power4.out"},${r3(a + Math.min(1.2, d * 0.4))});`);
    if (s.tipo === "cifra") tl.push(`tl.fromTo("#${id}-cif",{scale:0.5,opacity:0},{scale:1,opacity:1,duration:0.5,ease:"expo.out"},${r3(a + 0.25)});`);
    if (!e.lot || s.tipo === "cifra") tl.push(`tl.fromTo("#${id}-txt",{opacity:0},{opacity:1,duration:0.25,ease:"power3.out"},${r3(a + 0.3)});`);
  }
  html += `</div></div>\n`;
  // subtítulos (no en pregunta/golpe, que ya son texto gigante)
  if (!["pregunta", "golpe", "cta"].includes(s.tipo)) {
    const ws = e.palabras; const grupos = []; let g = [];
    ws.forEach((p, k) => { const pausa = k > 0 && p.ini - ws[k - 1].fin > 0.2; if (g.length && (g.length >= 3 || pausa)) { grupos.push(g); g = []; } g.push(k); });
    if (g.length) grupos.push(g);
    grupos.forEach((gr, gi) => {
      const gIni = r3(ini + Math.max(ws[gr[0]].ini - 0.05, 0.1));
      const gFin = r3(Math.min(fin, ini + (gi + 1 < grupos.length ? ws[grupos[gi + 1][0]].ini - 0.02 : d - 0.05)));
      if (gFin - gIni < 0.08) return;
      const gid = `${id}-g${gi}`;
      html += `<div id="${gid}" class="clip sub ${claro ? "osc" : ""} ${e.lot && s.tipo !== "cifra" ? "sub-lot" : ""}" data-start="${gIni}" data-duration="${r3(gFin - gIni)}" data-track-index="2" style="z-index:50">${gr.map((k) => `<span id="${gid}-${k}">${esc(limpio(ws[k].w))}</span>`).join(" ")}</div>\n`;
      tl.push(`tl.fromTo("#${gid}",{y:24,opacity:0},{y:0,opacity:1,duration:0.14,ease:"power3.out"},${gIni});`);
      gr.forEach((k) => tl.push(`tl.fromTo("#${gid}-${k}",{color:"#FFFFFF",scale:1},{color:"#FFC23D",scale:1.08,duration:0.08},${r3(ini + ws[k].ini)});tl.to("#${gid}-${k}",{color:"#FFFFFF",scale:1,duration:0.08},${r3(ini + Math.max(ws[k].fin, ws[k].ini + 0.1))});`));
    });
  }
  if (e.audio) html += `<audio id="${id}-voz" class="clip" src="${e.audio}" data-start="${r3(ini + e.entrada)}" data-volume="1" data-track-index="5"></audio>\n`;
}
// Efectos de sonido hechos con ffmpeg (sin repetir el mismo whoosh dos veces seguidas)
const FX = {
  whoosh: [["-f", "lavfi", "-i", "anoisesrc=d=0.45:c=pink:a=0.6"], "highpass=f=600,lowpass=f=6500,afade=t=in:d=0.2,afade=t=out:st=0.2:d=0.25,volume=0.22"],
  whoosh2: [["-f", "lavfi", "-i", "anoisesrc=d=0.35:c=white:a=0.5"], "bandpass=f=3000:w=2600,afade=t=in:d=0.12,afade=t=out:st=0.12:d=0.22,volume=0.16"],
  pop: [["-f", "lavfi", "-i", "sine=f=880:d=0.09"], "afade=t=out:st=0.01:d=0.08,volume=0.22"],
  ding: [["-f", "lavfi", "-i", "sine=f=1318:d=0.5"], "afade=t=out:st=0.02:d=0.48,volume=0.18"],
  golpe: [["-f", "lavfi", "-i", "sine=f=55:d=0.6"], "afade=t=out:st=0.05:d=0.55,volume=1.1"],
};
let ultimoWhoosh = "whoosh2";
sfx.forEach(([tipo, seg], k) => {
  let f = tipo;
  if (tipo === "whoosh") { f = ultimoWhoosh === "whoosh" ? "whoosh2" : "whoosh"; ultimoWhoosh = f; }
  const dest = path.join(proy, "assets", `fx-${f}.wav`);
  if (!fs.existsSync(dest)) execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...FX[f][0], "-af", FX[f][1], "-ar", "44100", "-ac", "2", dest]);
  html += `<audio id="fx${k}" class="clip" src="assets/fx-${f}.wav" data-start="${seg}" data-volume="1" data-track-index="6"></audio>\n`;
});
html += `<div id="barra" class="clip" data-start="0" data-duration="${total}" data-track-index="3" style="z-index:90"><div id="barra-in"></div></div>
<div id="logo" class="clip" data-start="0" data-duration="${total}" data-track-index="4" style="z-index:91">${svg("casa", "logo-svg")}<span>@obrayuda</span></div>\n`;
tl.push(`tl.fromTo("#barra-in",{scaleX:0},{scaleX:1,duration:${total},ease:"none"},0);`);
// Modo noticia («Última hora»): destello rojo al empezar, rótulo que se desplaza abajo y pastilla EN DIRECTO
if (guion.noticia) {
  const frase = esc(limpio(guion.rotulo || "NUEVA AYUDA PARA OBRAS · OBRAYUDA.ES"));
  html += `<div id="flash" class="clip" data-start="0" data-duration="0.8" data-track-index="8" style="z-index:95"></div>
<div id="vivo" class="clip" data-start="0" data-duration="${total}" data-track-index="8" style="z-index:93"><span id="vivo-p"></span>EN DIRECTO</div>
<div id="rotulo" class="clip" data-start="0" data-duration="${total}" data-track-index="8" style="z-index:94"><div class="rot-et">ÚLTIMA HORA</div><div class="rot-v"><div id="rot-in">${(frase + " &nbsp;•&nbsp; ").repeat(6)}</div></div></div>\n`;
  tl.push(`tl.fromTo("#flash",{opacity:0.95},{opacity:0,duration:0.7,ease:"power2.out"},0);`);
  tl.push(`tl.fromTo("#vivo-p",{opacity:1},{opacity:0.15,duration:0.5,repeat:${Math.floor(total / 0.5)},yoyo:true},0);`);
  tl.push(`tl.fromTo("#rotulo",{y:140},{y:0,duration:0.5,ease:"expo.out"},0.2);`);
  tl.push(`tl.fromTo("#rot-in",{x:0},{x:${-Math.round(total * 170)},duration:${total},ease:"none"},0);`);
  sfx.push(["golpe", 0.05]);
}
// Mascota (Obri): pasea por la franja de abajo, nunca está quieta y reacciona a cada escena
if (!process.env.SIN_MASCOTA && guion.mascota !== false) {
  const m = animarMascota(escenas, total, r3, semilla);
  html += m.html;
  tl.push(...m.tl);
}

const CSS = `
@font-face{font-family:"Bricolage";src:url("assets/fonts/bricolage.woff2")}
@font-face{font-family:"NunitoS";src:url("assets/fonts/nunito.woff2")}
@font-face{font-family:"B";src:url("assets/fonts/bricolage.woff2")}
@font-face{font-family:"N";src:url("assets/fonts/nunito.woff2")}
#root{background:#0A5E4C;overflow:hidden;font-family:"Bricolage",sans-serif;color:#fff}
.escena{position:absolute;inset:0;overflow:hidden}
.meme-svg{position:absolute;inset:0;width:1080px;height:1920px}
.meme-obri{position:absolute}
.meme-t{position:absolute;left:70px;right:70px;text-align:center;font:800 100px/1.04 "Bricolage";color:#fff;-webkit-text-stroke:11px #11302A;paint-order:stroke fill;word-spacing:4px}
.meme-t span{display:inline-block}.meme-t .fuerte{color:#FFC23D}
.meme-t.arriba{top:250px}.meme-t.arriba.largo{font-size:84px}
.meme-t.abajo{top:1420px;font-size:88px;color:#FFC23D}
.capa{position:absolute;inset:0;overflow:hidden}
.lot{position:absolute;left:0;right:0;margin:auto}
.vis{position:absolute;left:0;right:0;margin:auto;width:1080px;overflow:visible}
.vis-arriba{top:190px;height:760px}
.vis-abajo{top:960px;height:600px}\n#obri{position:absolute;left:24px;top:1180px;width:325px;height:388px}\n#obri-x,#obri svg{width:100%;height:100%;overflow:visible}\n.vis.vis-abajo{left:315px;right:auto;margin:0;width:745px}
.vis-cta{top:230px;height:440px}
.lot-arriba{top:230px;width:700px;height:560px}
.lot-abajo{top:1110px;width:640px;height:460px}
.lot-cta{top:200px;width:560px;height:420px}
.icono-caja.con-lot{top:800px;height:150px}
.icono-caja.con-lot .numero{width:140px;height:140px;font-size:96px}
.fondo{position:absolute;inset:0}
.blob{position:absolute;width:900px;height:900px;border-radius:50%;filter:blur(120px);opacity:.45}
.b1{left:-300px;top:-200px;background:${GAMA.b1}}.b2{right:-350px;bottom:-250px;background:${GAMA.b2}}
.claro .b1{background:#FFE08A}.claro .b2{background:#F2A91E}
.calido .b1{background:#F2795A}.calido .b2{background:#A8321C}
.oscuro .b1{background:#6B2A22}.oscuro .b2{background:#1E0E0C}
.escena .fondo::after{content:"";position:absolute;inset:0;background:radial-gradient(circle at 80% 12%,rgba(255,255,255,.18),transparent 55%),radial-gradient(circle at 10% 95%,rgba(0,0,0,.28),transparent 60%)}
.deco{position:absolute;right:-140px;bottom:120px;width:760px;height:760px;color:#fff}
.deco-svg{width:100%;height:100%}
.claro .deco{color:#11302A}
.titulo{position:absolute;left:90px;right:110px;top:380px;font-weight:800;font-size:150px;line-height:1.0;letter-spacing:-3px}
.titulo.largo{font-size:126px}
.titulo span{display:inline-block}
.titulo.con-lottie{top:300px;font-size:124px}.titulo.con-lottie.largo{font-size:108px}
.titulo.golpe.con-lottie{top:330px;font-size:140px}.titulo.golpe.con-lottie.largo{font-size:118px}
.titulo .fuerte{color:#FFC23D}
.titulo.golpe{top:480px;font-size:164px}.titulo.golpe.largo{font-size:136px}.titulo.golpe .fuerte{color:#11302A}
.banner{display:table;background:#E5322D;color:#fff;font:800 48px "NunitoS",sans-serif;letter-spacing:2px;padding:14px 30px;border-radius:14px;margin-bottom:30px}
.icono-caja{position:absolute;left:0;right:0;top:330px;height:330px;display:flex;justify-content:center}
.icono-caja svg{width:330px;height:330px}
.numero{width:300px;height:300px;border-radius:50%;background:#FFC23D;color:#11302A;font:800 210px "Bricolage";display:flex;align-items:center;justify-content:center}
.texto{position:absolute;left:110px;right:130px;top:740px;text-align:center;font:800 76px/1.08 "Bricolage";letter-spacing:-1px}
.cifra{position:absolute;left:0;right:0;top:640px;text-align:center;font:800 200px/1 "Bricolage";color:#FFC23D;letter-spacing:-6px;white-space:nowrap}
.cifra ~ .texto{top:880px;font-size:62px}
.sello{position:absolute;left:0;right:0;margin:auto;top:420px;width:max-content;font:800 150px "Bricolage";padding:6px 40px;border:14px solid;border-radius:28px;background:rgba(0,0,0,.35)}
.sello.mito{color:#FF5A4F;border-color:#FF5A4F}.sello.verdad{color:#43D17A;border-color:#43D17A}
.cta-caja{position:absolute;left:96px;right:150px;top:660px;background:#fff;color:#11302A;border-radius:44px;padding:60px 56px;box-shadow:0 24px 60px rgba(0,0,0,.25)}
.cta-caja.comentario{top:520px}
.burbuja{position:absolute;left:0;right:0;top:220px;text-align:center;font-size:230px;line-height:1}
.cta-t{font:800 92px/1.04 "Bricolage";letter-spacing:-2px}.cta-t b{color:#0D7A63}
.pildora{margin-top:40px;display:inline-flex;gap:18px;align-items:center;background:#11302A;color:#FFC23D;border-radius:80px;padding:22px 44px;font:800 64px "NunitoS"}
.mini{width:64px;height:64px}
.marca-final{position:absolute;left:96px;top:1190px;color:#11302A;font:800 46px "NunitoS"}
.sub{position:absolute;left:90px;right:150px;top:1080px;text-align:center;font:800 92px/1.08 "Bricolage";text-transform:uppercase}
.sub.sub-lot{top:990px;font-size:100px}
.sub span{display:inline-block;margin:0 3px;-webkit-text-stroke:14px #000;paint-order:stroke fill;color:#fff}
.sub.osc span{-webkit-text-stroke:12px #fff;color:#11302A}
#barra{position:absolute;left:0;top:0;width:1080px;height:12px;background:rgba(255,255,255,.25)}
#barra-in{width:100%;height:100%;background:#FFC23D;transform-origin:0 50%}
#logo{position:absolute;left:96px;top:150px;display:flex;align-items:center;gap:16px;font:800 40px "NunitoS";color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.4)}
.logo-svg{width:60px;height:60px;stroke-width:9}
#flash{position:absolute;inset:0;background:#E5322D}
#vivo{position:absolute;right:70px;top:146px;display:flex;align-items:center;gap:12px;background:#E5322D;color:#fff;font:800 34px "NunitoS";padding:10px 22px;border-radius:12px}
#vivo-p{width:18px;height:18px;border-radius:50%;background:#fff}
#rotulo{position:absolute;left:0;right:0;top:1592px;height:78px;display:flex;background:#11302A;border-top:5px solid #FFC23D}
.rot-et{flex:none;background:#E5322D;color:#fff;font:800 38px/78px "Bricolage";padding:0 26px}
.rot-v{flex:1;overflow:hidden;white-space:nowrap;color:#fff;font:800 38px/74px "NunitoS"}
#rot-in{display:inline-block}
`;
const doc = `<!doctype html><html><head><meta charset="utf-8"><script src="assets/gsap.min.js"></script><script src="assets/lottie.min.js"></script>${lotScripts.map((f) => `<script src="${f}"></script>`).join("")}<style>${CSS}</style></head><body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="1080" data-height="1920">
${html}</div>
<script>
const tl = gsap.timeline({ paused: true });
${tl.join("\n")}
window.__timelines["main"] = tl;
</script></body></html>`;
fs.writeFileSync(path.join(proy, "index.html"), doc);

const hf = (...args) => execFileSync("npx", ["-y", `hyperframes@${HF}`, ...args], { cwd: proy, stdio: ["ignore", "pipe", "pipe"], timeout: 900000, env: process.env }).toString();
try { hf("lint"); } catch (e) { console.error("lint:", String(e.stdout || e).slice(-1500)); }
hf("render", "--quality", process.env.HF_CALIDAD || "delivery", "--crf", process.env.HF_CRF || "12", "--fps", process.env.HF_FPS || "60", "--page-motion-blur", "off", "-o", path.resolve(salida, "reel.mp4"));
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", "1.2", "-i", path.join(salida, "reel.mp4"), "-frames:v", "1", "-q:v", "3", path.join(salida, "portada.jpg")]);
if (!process.env.HF_CONSERVAR) fs.rmSync(proy, { recursive: true, force: true });
console.log(`Reel listo: ${path.join(salida, "reel.mp4")} · ${total.toFixed(1)} s · voz ${conVoz ? "sí" : "no"} · HyperFrames ${HF}`);
