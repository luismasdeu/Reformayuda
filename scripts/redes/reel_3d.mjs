// PRUEBA: reel con animación 3D (three.js) y subtítulos. Uso: node scripts/redes/reel_3d.mjs <guion.json> <carpeta>
// THREE_DIR = carpeta node_modules/three. FOTOS="1.0,5.2" saca solo esos fotogramas (para revisar).
import { createRequire } from "node:module";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.resolve(AQUI, "../..");
const THREE_DIR = path.resolve(process.env.THREE_DIR || path.join(RAIZ, "node_modules", "three"));
const [guionF, salida] = process.argv.slice(2);
const guion = JSON.parse(fs.readFileSync(guionF, "utf8"));
const ESCENA = guion.escena || process.env.ESCENA || "escena2d_gen.js", PLANO = ESCENA.startsWith("escena2d"), GEMINI = (process.env.VOZ_REEL || guion.voz) === "gemini-puck";
fs.mkdirSync(salida, { recursive: true });
const tmp = fs.mkdtempSync(path.join(salida, ".tmp-"));
const FPS = 30, W = 1080, H = 1920;
const dur = (f) => parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString());

let conVoz = false;
try { execFileSync("python3", [path.join(AQUI, GEMINI ? "voz_gemini.py" : "voz.py"), guionF, tmp], { stdio: GEMINI ? ["ignore", "inherit", "inherit"] : "pipe", timeout: 900000 }); conVoz = true; }
catch (e) { if (GEMINI && !process.env.SIN_VOZ) process.exit(1); console.error("Sin voz:", String(e.stderr || e).trim().split("\n").pop().slice(0, 160)); }
const escenas = []; let t = 0;
for (const [i, s] of guion.escenas.entries()) {
  if (!s.amb) s.amb = s.tipo === "cta" ? ["fiesta", "calor"] : /€|euros|deducci|desgrav|renta|ahorr/i.test(s.voz) ? ["monedas", "calor"] : /frío|fría|calefac/i.test(s.voz) ? ["viento"] : i ? [] : ["golpe"];
  const mp3 = path.join(tmp, `e${i}.mp3`), hayVoz = conVoz && fs.existsSync(mp3);
  const n = s.voz.split(/\s+/).length;
  const d = Math.max(hayVoz ? dur(mp3) + (GEMINI ? 0.12 : 0.3) : n / 2.7 + 0.5, s.min || 1.8);
  let pal = hayVoz ? JSON.parse(fs.readFileSync(path.join(tmp, `e${i}.json`), "utf8")) : [];
  if (!pal.length) pal = s.voz.split(/\s+/).map((w, k) => ({ w, ini: 0.1 + k * (d - 0.4) / n, fin: 0.1 + (k + 1) * (d - 0.4) / n }));
  escenas.push({ ...s, a: t, d, pal, mp3: hayVoz ? mp3 : null }); t += d;
}
const total = t;

const fuente = (f) => fs.readFileSync(path.join(RAIZ, "web", "fonts", f)).toString("base64");
const html = `<html><head><meta charset="utf-8"><style>
@font-face{font-family:Bricolage;font-weight:800;src:url(data:font/woff2;base64,${fuente("bricolage-grotesque.woff2")})}
@font-face{font-family:NunitoS;font-weight:800;src:url(data:font/woff2;base64,${fuente("bricolage-grotesque.woff2")})}
@font-face{font-family:Bric;font-weight:800;src:url(data:font/woff2;base64,${fuente("bricolage-grotesque.woff2")})}
body{margin:0;width:${W}px;height:${H}px;overflow:hidden;font-family:Bric;font-weight:800;color:#fff}
#c,#o{position:absolute;inset:0} #o{background:radial-gradient(ellipse at 50% 45%,transparent 55%,rgba(0,0,0,.45))}
.marca{position:absolute;left:60px;top:130px;font-size:38px;opacity:.9}
#tit{position:absolute;left:60px;right:100px;top:215px;font-size:112px;line-height:1.02;letter-spacing:-2px;text-shadow:0 8px 30px rgba(0,0,0,.6);transform-origin:0 50%}
#tit em{font-style:normal;color:#FFC23D}
#sub{position:absolute;left:60px;right:120px;top:1470px;text-align:center;font-size:76px;line-height:1.15;text-transform:uppercase}
#sub span{display:inline-block;margin:0 .1em;padding:0 .12em;border-radius:16px;-webkit-text-stroke:12px #000;paint-order:stroke fill}
#sub span.on{background:#FFC23D;color:#11302A;-webkit-text-stroke:0}
#barra{position:absolute;left:0;top:0;height:12px;background:#FFC23D} #flash{position:absolute;inset:0;background:#fff;opacity:0}
${PLANO ? "#tit{text-transform:uppercase;text-align:center;left:50px;right:50px;font-size:92px;top:215px;-webkit-text-stroke:14px #11302A;paint-order:stroke fill;transform-origin:50% 50%}#o{display:none}" : ""}
</style></head><body><div id="c"></div><div id="o"></div><div id="barra"></div><div class="marca">⌂ @obrayuda</div><div id="tit"></div><div id="sub"></div><div id="flash"></div>
<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<script src="/vendor/gsap-3.14.2.min.js"></script><script type="module" src="/escena.js"></script></body></html>`;

const nav = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const pag = await nav.newPage({ viewport: { width: W, height: H } });
pag.on("pageerror", (e) => { console.error("Error en la escena:", e.message); process.exit(1); });
await pag.route("http://reel.local/**", (r) => {
  const u = new URL(r.request().url()).pathname;
  if (u === "/") return r.fulfill({ contentType: "text/html", body: html });
  const f = u === "/escena.js" ? path.join(AQUI, ESCENA) : u.startsWith("/three/") ? path.join(THREE_DIR, u.slice(7)) : path.join(AQUI, u.slice(1));
  if (!path.resolve(f).startsWith(AQUI) && !path.resolve(f).startsWith(THREE_DIR)) return r.abort();
  return r.fulfill({ contentType: "text/javascript", body: fs.readFileSync(f) });
});
await pag.goto("http://reel.local/");
await pag.waitForFunction(() => window.listo);
const elegidos = await pag.evaluate(([x, g]) => window.preparar(x, g), [escenas.map((e) => [e.a, e.d]), escenas.map((e) => ({ tipo: e.tipo, texto: e.texto, voz: e.voz, palabra: e.palabra, visual: e.visual, pal: e.pal }))]);
if (elegidos) console.log("Dibujos:", elegidos.join(", "));

const marca = (s) => s.replace(/\*\*(.+?)\*\*/g, "<em>$1</em>");
const fotograma = (t) => pag.evaluate(({ t, esc, total, PLANO }) => {
  const i = window.pintar(t), s = esc[i], lt = t - s.a;
  const k = Math.min(1, lt / 0.25), tit = document.getElementById("tit");
  tit.innerHTML = s.titulo; if (PLANO) tit.style.fontSize = tit.textContent.length > 58 ? "74px" : tit.textContent.length > 40 ? "82px" : "92px"; tit.style.transform = `scale(${1 + 0.25 * (1 - k) ** 2})`; tit.style.opacity = i ? k : 1;
  let g = []; const grupos = [];
  for (const p of s.pal) { g.push(p); if (g.length === 3 || /[.,?!]$/.test(p.w)) { grupos.push(g); g = []; } }
  if (g.length) grupos.push(g);
  const actual = [...grupos].reverse().find((x) => x[0].ini <= lt) || grupos[0];
  const activa = [...actual].reverse().find((p) => p.ini <= lt);
  document.getElementById("sub").innerHTML = actual.map((p) => `<span class="${p === activa ? "on" : ""}">${p.w}</span>`).join("");
  document.getElementById("sub").style.top = PLANO ? "1550px" : i === 4 || i === 5 ? "1110px" : "500px";
  document.getElementById("barra").style.width = `${100 * t / total}%`;
  document.getElementById("flash").style.opacity = i ? Math.max(0, 0.45 - lt * 3) : 0;
}, { t, PLANO, esc: escenas.map((e) => ({ a: e.a, pal: e.pal, titulo: marca(e.texto) })), total });

if (process.env.FOTOS) {
  for (const [k, x] of process.env.FOTOS.split(",").entries()) {
    const [i, f] = x.split(":").map(Number); await fotograma(escenas[i].a + escenas[i].d * f);
    await pag.screenshot({ path: path.join(salida, `foto${String(k).padStart(2, "0")}.jpg`), quality: 85, type: "jpeg" });
  }
  await nav.close(); console.log("Fotos listas"); process.exit(0);
}

// vídeo sin sonido, fotograma a fotograma
const mudo = path.join(tmp, "mudo.mp4");
const sonidos = await pag.evaluate(() => window.sonidos || []);
const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", mudo], { stdio: ["pipe", "inherit", "inherit"] });
const nf = Math.round(total * FPS), t0 = Date.now();
for (let n = 0; n < nf; n++) {
  await fotograma(n / FPS);
  const img = await pag.screenshot({ type: "jpeg", quality: 90 });
  if (!ff.stdin.write(img)) await new Promise((ok) => ff.stdin.once("drain", ok));
  if (n % 100 === 0) console.error(`${n}/${nf} fotogramas · ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
ff.stdin.end(); await new Promise((ok) => ff.on("close", ok));
await nav.close();

// sonido: voz + ambiente sintetizado (sonido.py); la música se agacha cuando habla la voz
const datos = path.join(tmp, "amb.json"), fx = path.join(tmp, "fx.wav");
fs.writeFileSync(datos, JSON.stringify({ total, pops: sonidos, escenas: escenas.map((e) => ({ a: e.a, d: e.d, amb: e.amb || [] })) }));
execFileSync("python3", [path.join(AQUI, "sonido.py"), datos, fx], { stdio: "inherit" });
const conVozF = escenas.filter((e) => e.mp3);
const entradas = ["-i", mudo, "-i", fx, "-i", path.join(tmp, "fx-musica.wav")];
conVozF.forEach((e) => entradas.push("-i", e.mp3));
const filtros = conVozF.map((e, k) => { const ms = Math.round((e.a + 0.1) * 1000); return `[${k + 3}:a]aresample=44100,adelay=${ms}|${ms}[v${k}]`; });
if (conVozF.length) filtros.push(`${conVozF.map((_, k) => `[v${k}]`).join("")}amix=inputs=${conVozF.length}:normalize=0,volume=1.45,apad,atrim=0:${total.toFixed(2)},asplit=2[voz][guia]`, "[2:a][guia]sidechaincompress=threshold=0.04:ratio=5:attack=20:release=300[mus]", "[voz][mus][1:a]amix=inputs=3:normalize=0,apad,atrim=0:" + total.toFixed(2) + ",alimiter=limit=0.95[a]");
else filtros.push(`[1:a][2:a]amix=inputs=2:normalize=0,apad,atrim=0:${total.toFixed(2)}[a]`);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...entradas, "-filter_complex", filtros.join(";"),
  "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", path.join(salida, "reel.mp4")]);
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`Reel listo: ${total.toFixed(1)} s · voz ${conVoz ? "sí" : "no"}`);
